import { BadGatewayException, GatewayTimeoutException, HttpException, HttpStatus, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { IA_MAX_RETRIES, IA_MAX_TOKENS, IA_MODELO_DEFAULT, IA_TIMEOUT_MS } from './constants/ia.constants.js';
import { AnalizarCVParams, ContenidoIa, GenerarJsonParams, GenerarJsonResultado, RespuestaAnalisisRaw, RespuestaResumenRaw, ResultadoAnalisisCV, ResultadoResumenVacante, ResumirVacanteParams, TopCandidatoIA } from './interfaces/ia.interfaces.js';
import { construirMensajeVacante, SYSTEM_INSTRUCTION_ANALISIS_CV, VERSION_PROMPT_ANALISIS } from './prompts/analisis-cv.prompt.js';
import { construirMensajeResumenVacante, SYSTEM_INSTRUCTION_RESUMEN_VACANTE, VERSION_PROMPT_RESUMEN } from './prompts/resumen-vacante.prompt.js';
import { SCHEMA_ANALISIS_CV, SCHEMA_RESUMEN_VACANTE } from './schemas/ia.schemas.js';


@Injectable()
export class IaService {
  private readonly logger = new Logger(IaService.name);
  private readonly client: Anthropic | null;
  private readonly modelo: string;

  constructor() {
    const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
    this.modelo = process.env.ANTHROPIC_MODEL?.trim() || IA_MODELO_DEFAULT;

    if (!apiKey) {
      this.client = null;
      this.logger.warn(
        'ANTHROPIC_API_KEY no configurada. La app inicia sin funcionalidad de IA.',
      );
      return;
    }

    this.client = new Anthropic({
      apiKey,
      timeout: IA_TIMEOUT_MS,
      maxRetries: IA_MAX_RETRIES,
    });
  }


  async generarJson<T>({
    systemInstruction,
    contenido,
    schema,
  }: GenerarJsonParams): Promise<GenerarJsonResultado<T>> {
    if (!this.client) {
      throw new ServiceUnavailableException('IA no configurada');
    }

    try {
      const response = await this.client.messages.create({
        model: this.modelo,
        max_tokens: IA_MAX_TOKENS,
        system: systemInstruction,
        messages: [{ role: 'user', content: contenido }],
        output_config: {
          effort: 'low',
          format: { type: 'json_schema', schema },
        },
      });

      // 'max_tokens' = JSON cortado; 'refusal' = el modelo se negó a responder
      if (response.stop_reason !== 'end_turn') {
        this.logger.warn(`stop_reason inesperado: ${response.stop_reason}`);
        throw new BadGatewayException('La IA devolvió una respuesta inválida.');
      }

      const bloqueTexto = response.content.find((b) => b.type === 'text');
      const rawText = bloqueTexto?.type === 'text' ? bloqueTexto.text.trim() : undefined;
      if (!rawText) {
        throw new BadGatewayException('La IA devolvió una respuesta inválida.');
      }

      try {
        const data = JSON.parse(rawText) as T;
        return { data, modelo: this.modelo };
      } catch {
        this.logger.warn(`JSON inválido recibido de Claude: ${rawText}`);
        throw new BadGatewayException('La IA devolvió una respuesta inválida.');
      }
    } catch (error) {
      throw this.traducirError(error);
    }
  }


  async analizarCv({
    pdf,
    vacante,
  }: AnalizarCVParams): Promise<ResultadoAnalisisCV> {
    const contenido: ContenidoIa = [
      {
        type: 'document',
        source: {
          type: 'base64',
          media_type: 'application/pdf',
          data: pdf.toString('base64'),
        },
      },
      { type: 'text', text: construirMensajeVacante(vacante) },
    ];

    const { data, modelo } = await this.generarJson<RespuestaAnalisisRaw>({
      systemInstruction: SYSTEM_INSTRUCTION_ANALISIS_CV,
      contenido,
      schema: SCHEMA_ANALISIS_CV,
    });

    if (!this.esAnalisisValido(data)) {
      this.logger.warn(
        `Estructura de análisis inválida: ${JSON.stringify(data)}`,
      );
      throw new BadGatewayException('La IA devolvió una respuesta inválida.');
    }

    return {
      puntaje: data.puntaje,
      resumen_experiencia: data.resumen_experiencia.trim(),
      justificacion: data.justificacion.trim(),
      modelo,
      version_prompt: VERSION_PROMPT_ANALISIS,
    };
  }


  async resumirVacante({
    vacante,
    candidatos,
  }: ResumirVacanteParams): Promise<ResultadoResumenVacante> {
    const { data, modelo } = await this.generarJson<RespuestaResumenRaw>({
      systemInstruction: SYSTEM_INSTRUCTION_RESUMEN_VACANTE,
      contenido: construirMensajeResumenVacante(vacante, candidatos),
      schema: SCHEMA_RESUMEN_VACANTE,
    });

    const idsPermitidos = new Set(candidatos.map((c) => c.postulacion_id));
    const maxTop = Math.min(3, candidatos.length);

    if (!this.esResumenValido(data, idsPermitidos, maxTop)) {
      this.logger.warn(
        `Estructura de resumen inválida: ${JSON.stringify(data)}`,
      );
      throw new BadGatewayException('La IA devolvió una respuesta inválida.');
    }

    const topOrdenado = [...data.top]
      .sort((a, b) => a.posicion - b.posicion)
      .map((item, idx) => ({
        posicion: idx + 1,
        postulacion_id: item.postulacion_id,
        motivo: item.motivo.trim(),
      }));

    return {
      top: topOrdenado,
      comparacion: data.comparacion.trim(),
      recomendacion: data.recomendacion.trim(),
      modelo,
      version_prompt: VERSION_PROMPT_RESUMEN,
    };
  }


  private esResumenValido(
    data: unknown,
    idsPermitidos: Set<number>,
    maxTop: number,
  ): data is {
    top: TopCandidatoIA[];
    comparacion: string;
    recomendacion: string;
  } {
    if (!data || typeof data !== 'object') {
      return false;
    }

    const obj = data as RespuestaResumenRaw;
    if (
      !Array.isArray(obj.top) ||
      obj.top.length === 0 ||
      obj.top.length > maxTop
    ) {
      return false;
    }

    const comparacionValida =
      typeof obj.comparacion === 'string' && obj.comparacion.trim().length > 0;
    const recomendacionValida =
      typeof obj.recomendacion === 'string' &&
      obj.recomendacion.trim().length > 0;

    if (!comparacionValida || !recomendacionValida) {
      return false;
    }

    const idsVistos = new Set<number>();

    for (const item of obj.top) {
      if (!item || typeof item !== 'object') return false;
      const { posicion, postulacion_id, motivo } = item as Record<
        string,
        unknown
      >;

      if (
        typeof posicion !== 'number' ||
        !Number.isInteger(posicion) ||
        posicion < 1
      ) {
        return false;
      }

      if (
        typeof postulacion_id !== 'number' ||
        !Number.isInteger(postulacion_id) ||
        !idsPermitidos.has(postulacion_id) ||
        idsVistos.has(postulacion_id)
      ) {
        return false;
      }

      if (typeof motivo !== 'string' || motivo.trim().length === 0) {
        return false;
      }

      idsVistos.add(postulacion_id);
    }

    return true;
  }


  private esAnalisisValido(
    data: unknown,
  ): data is {
    puntaje: number;
    resumen_experiencia: string;
    justificacion: string;
  } {
    if (!data || typeof data !== 'object') {
      return false;
    }

    const obj = data as RespuestaAnalisisRaw;
    const puntajeValido =
      typeof obj.puntaje === 'number' &&
      Number.isInteger(obj.puntaje) &&
      obj.puntaje >= 0 &&
      obj.puntaje <= 100;

    const resumenValido =
      typeof obj.resumen_experiencia === 'string' &&
      obj.resumen_experiencia.trim().length > 0;

    const justificacionValida =
      typeof obj.justificacion === 'string' &&
      obj.justificacion.trim().length > 0;

    return puntajeValido && resumenValido && justificacionValida;
  }


  private traducirError(error: unknown): HttpException {
    if (error instanceof HttpException) {
      return error;
    }

    this.logger.error(
      `Error al consultar Claude: ${error instanceof Error ? error.message : String(error)}`,
      error instanceof Error ? error.stack : undefined,
    );

    if (
      error instanceof Anthropic.APIConnectionTimeoutError ||
      (error instanceof Error && error.name === 'AbortError')
    ) {
      return new GatewayTimeoutException('La IA tardó demasiado en responder.');
    }

    if (error instanceof Anthropic.APIConnectionError) {
      return new BadGatewayException('No se pudo conectar con la IA.');
    }

    if (error instanceof Anthropic.APIError) {
      switch (error.status) {
        case 429:
          return new HttpException(
            'Se alcanzó el límite de consultas de la IA. Reintentá en un minuto.',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        case 529:
          return new ServiceUnavailableException('La IA está saturada en este momento.');
        case 402:
          return new ServiceUnavailableException('La cuenta de IA no tiene saldo.');
        case 401:
        case 403:
          return new ServiceUnavailableException('IA no configurada');
        case 400:
          return new BadGatewayException('La IA rechazó la consulta.');
      }
    }

    return new BadGatewayException('Error al consultar la IA.');
  }
}