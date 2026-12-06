import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { AvisosService } from '../avisos/avisos.service.js';
import { EstadoEquipo, FiltrosEquiposDto } from './dto/filtro-equipos.dto.js';
import {
  EquipoListItemEntity,
  EquipoDetalleEntity,
  EquipoConRelacionesPrisma,
} from './entities/equipo.entity.js';
import { HorometroHelper } from '../common/helpers/horometro.helper.js';
import { CreateEquipoDto, UpdateEquipoDto } from './dto/index.js';
import { ImagesService } from '../images/images.service.js';

@Injectable()
export class EquiposService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly avisosService: AvisosService,
    private readonly imagesService: ImagesService,
  ) {}

  private readonly defaultInclude = {
    categoria: true,
    maquina: true,
    aditamento: true,
  } satisfies Prisma.EquipoInclude;

  // MÉTODOS PÚBLICOS (para catálogo)
  async findOneCatalogo(id: number) {
    const equipo = await this.prisma.equipo.findFirst({
      where: {
        id,
        activo: true,
        estado: 'disponible' as any,
      },
      include: this.defaultInclude,
    });

    if (!equipo)
      throw new NotFoundException(
        `El equipo con ID ${id} no fue encontrado o no está disponible`,
      );

    return equipo;
  }

  async findManyCatalogo(
    extraWhere: Prisma.EquipoWhereInput = {},
    orderBy: Prisma.EquipoOrderByWithRelationInput = { id: 'desc' },
  ) {
    return this.prisma.equipo.findMany({
      where: {
        ...extraWhere,
        activo: true,
        estado: 'disponible' as any,
      },
      include: this.defaultInclude,
      orderBy,
    });
  }

  // MÉTODOS PRIVADOS de lectura

  private buildWhereClause(filtros: FiltrosEquiposDto): Prisma.EquipoWhereInput {
    const { search, tipo, estado, categoriaId, activo = true } = filtros;

    const where: Prisma.EquipoWhereInput = { activo };

    if (estado) where.estado = estado as any;
    if (categoriaId) where.id_categoria = categoriaId;

    if (tipo === 'maquina') {
      where.maquina = { isNot: null };
    } else if (tipo === 'aditamento') {
      where.aditamento = { isNot: null };
    }

    if (search && search.trim() !== '') {
      const term = search.trim();
      where.OR = [
        { codigo_interno: { contains: term, mode: 'insensitive' } },
        { marca: { contains: term, mode: 'insensitive' } },
        { categoria: { nombre: { contains: term, mode: 'insensitive' } } },
        { maquina: { modelo: { contains: term, mode: 'insensitive' } } },
      ];
    }

    return where;
  }

  async findAllPrivado(filtros: FiltrosEquiposDto) {
    const page = filtros.page ?? 1;
    const limit = filtros.limit ?? 10;
    const skip = (page - 1) * limit;
    const where = this.buildWhereClause(filtros);

    const [equipos, total] = await this.prisma.$transaction([
      this.prisma.equipo.findMany({
        where,
        include: this.defaultInclude,
        orderBy: { codigo_interno: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.equipo.count({ where }),
    ]);

    return {
      data: equipos.map(
        (eq) =>
          new EquipoListItemEntity(eq as unknown as EquipoConRelacionesPrisma),
      ),
      meta: { total, page, limit },
    };
  }

  async findOnePrivado(id: number): Promise<EquipoDetalleEntity> {
    const equipo = await this.prisma.equipo.findUnique({
      where: { id },
      include: this.defaultInclude,
    });

    if (!equipo) throw new NotFoundException(`El equipo con ID ${id} no existe`);

    return new EquipoDetalleEntity(
      equipo as unknown as EquipoConRelacionesPrisma,
    );
  }

  async findAllCategorias() {
    return this.prisma.categoria.findMany({
      select: { id: true, nombre: true, descripcion: true },
      orderBy: { nombre: 'asc' },
    });
  }

  // REGLAS DE DOMINIO PRIVADAS (SRP / DRY para Alta y Edición)

  /** Verifica que el codigo_interno no exista (insensible a mayúsculas) */
  private async validarCodigoInternoUnico(
    codigoInterno: string,
    excludeId?: number,
  ): Promise<void> {
    const existente = await this.prisma.equipo.findFirst({
      where: {
        codigo_interno: {
          equals: codigoInterno,
          mode: 'insensitive',
        },
        ...(excludeId !== undefined && { id: { not: excludeId } }),
      },
    });

    if (existente)
      throw new ConflictException(
        `Ya existe un equipo registrado con el código interno ${codigoInterno}`,
      );
  }

  /** Verifica que la categoría exista en la base de datos. Sino, lanza 400 */
  private async validarCategoriaExiste(categoriaId: number): Promise<void> {
    const categoria = await this.prisma.categoria.findUnique({
      where: { id: categoriaId },
    });

    if (!categoria)
      throw new BadRequestException(`La categoría con ID ${categoriaId} no existe`);
  }

  /** Impide que un aditamento reciba campos exclusivos de máquina */
  private validarSinCamposDeMaquinaEnAditamento(campos: {
    modelo?: string;
    anio?: number;
    nSerie?: string;
    horasMotorActual?: number;
    certificacion_vence_el?: string | null;
  }): void {
    const tieneCamposMaquina = Object.values(campos).some(
      (valor) => valor !== undefined,
    );

    if (tieneCamposMaquina) {
      throw new BadRequestException(
        'Un aditamento no puede incluir campos exclusivos de máquina (modelo, anio, nSerie, horasMotorActual, certificacion_vence_el)',
      );
    }
  }

  // ALTA Y EDICIÓN DE EQUIPOS (POST Y PATCH)

  /** POST /api/equipos
   * Crea atómicamente el registro en 'equipos' y en su subtipo ('maquinas' o 'aditamentos')
   */
  async create(dto: CreateEquipoDto): Promise<EquipoDetalleEntity> {
    if (dto.tipo === 'aditamento') {
      this.validarSinCamposDeMaquinaEnAditamento({
        modelo: dto.modelo,
        anio: dto.anio,
        nSerie: dto.nSerie,
        horasMotorActual: dto.horasMotorActual,
      });
    }

    await this.validarCodigoInternoUnico(dto.codigoInterno);
    await this.validarCategoriaExiste(dto.categoriaId);

    const nuevoEquipo = await this.prisma.equipo.create({
      data: {
        codigo_interno: dto.codigoInterno,
        id_categoria: dto.categoriaId,
        marca: dto.marca,
        ubicacion: dto.ubicacion,
        descripcion: dto.descripcion,
        estado: 'disponible',
        activo: true,
        ...(dto.tipo === 'maquina'
          ? {
              maquina: {
                create: {
                  modelo: dto.modelo!,
                  anio: dto.anio!,
                  n_serie: dto.nSerie!,
                  horas_motor_actual: dto.horasMotorActual!,
                  horas_actualizadas_en: new Date(),
                },
              },
            }
          : {
              aditamento: {
                create: {},
              },
            }),
      },
      include: this.defaultInclude,
    });

    return new EquipoDetalleEntity(
      nuevoEquipo as unknown as EquipoConRelacionesPrisma,
    );
  }

  /**
   * PATCH /api/equipos/:id
   * Actualización parcial atómica de equipos y su subtipo
   */
  async update(
    id: number,
    dto: UpdateEquipoDto,
    usuarioId: number,
  ): Promise<EquipoDetalleEntity> {
    const equipoActual = await this.prisma.equipo.findUnique({
      where: { id },
      include: this.defaultInclude,
    });

    if (!equipoActual)
      throw new NotFoundException(`El equipo con ID ${id} no existe`);
    if (!equipoActual.activo)
      throw new ConflictException(
        `No se puede modificar el equipo con ID ${id} porque está dado de baja`,
      );

    const esMaquina = Boolean(equipoActual.maquina);

    if (!esMaquina) {
      this.validarSinCamposDeMaquinaEnAditamento({
        modelo: dto.modelo,
        anio: dto.anio,
        nSerie: dto.nSerie,
        certificacion_vence_el: dto.certificacion_vence_el,
      });
    }

    if (dto.codigoInterno !== undefined) {
      await this.validarCodigoInternoUnico(dto.codigoInterno, id);
    }

    if (dto.categoriaId !== undefined) {
      await this.validarCategoriaExiste(dto.categoriaId);
    }

    const nuevaCertificacion =
      dto.certificacion_vence_el !== undefined
        ? dto.certificacion_vence_el
          ? new Date(dto.certificacion_vence_el)
          : null
        : undefined;

    const fechaAnteriorStr = equipoActual.maquina?.certificacion_vence_el
      ? equipoActual.maquina.certificacion_vence_el.toISOString().slice(0, 10)
      : null;

    const fechaNuevaStr =
      nuevaCertificacion !== undefined
        ? nuevaCertificacion
          ? nuevaCertificacion.toISOString().slice(0, 10)
          : null
        : fechaAnteriorStr;

    const cambioCertificacion =
      esMaquina &&
      nuevaCertificacion !== undefined &&
      fechaAnteriorStr !== fechaNuevaStr;

    const tieneCambiosEnMaquina =
      esMaquina &&
      (dto.modelo !== undefined ||
        dto.anio !== undefined ||
        dto.nSerie !== undefined ||
        nuevaCertificacion !== undefined);

    const equipoActualizado = await this.prisma.$transaction(async (tx) => {
      const actualizado = await tx.equipo.update({
        where: { id },
        data: {
          ...(dto.codigoInterno !== undefined && {
            codigo_interno: dto.codigoInterno,
          }),
          ...(dto.categoriaId !== undefined && {
            id_categoria: dto.categoriaId,
          }),
          ...(dto.marca !== undefined && { marca: dto.marca }),
          ...(dto.ubicacion !== undefined && { ubicacion: dto.ubicacion }),
          ...(dto.descripcion !== undefined && {
            descripcion: dto.descripcion,
          }),
          ...(tieneCambiosEnMaquina && {
            maquina: {
              update: {
                ...(dto.modelo !== undefined && { modelo: dto.modelo }),
                ...(dto.anio !== undefined && { anio: dto.anio }),
                ...(dto.nSerie !== undefined && { n_serie: dto.nSerie }),
                ...(nuevaCertificacion !== undefined && {
                  certificacion_vence_el: nuevaCertificacion,
                }),
              },
            },
          }),
        },
        include: this.defaultInclude,
      });

      if (cambioCertificacion) {
        await this.avisosService.procesarCambioCertificacion(
          id,
          usuarioId,
          tx,
        );
      }

      return actualizado;
    });

    if (cambioCertificacion) {
      await this.avisosService.notificarPendientes(id);
    }

    return new EquipoDetalleEntity(
      equipoActualizado as unknown as EquipoConRelacionesPrisma,
    );
  }

  // Actualiza el horómetro del equipo y evalúa avisos preventivos
  async actualizarHoras(
    id: number,
    nuevasHoras: number,
  ): Promise<EquipoDetalleEntity> {
    const equipo = await this.obtenerEquipoActivoOrThrow(id);

    const esMaquina = Boolean(equipo.maquina);
    if (!esMaquina) {
      throw new BadRequestException(
        'No se pueden registrar horas de motor en un aditamento',
      );
    }

    const horasActuales = equipo.maquina?.horas_motor_actual ?? 0;

    HorometroHelper.validarNuevasHoras(nuevasHoras, horasActuales);

    await HorometroHelper.actualizarHorasConcurrenciaSegura(
      this.prisma,
      id,
      nuevasHoras,
    );
    await this.avisosService.evaluarMaquina(id);
    await this.avisosService.notificarPendientes(id);

    return this.findOnePrivado(id);
  }

  /**
   * Cambia el estado del equipo. Validado por DTO en el controlador
   */
  async cambiarEstado(
    id: number,
    nuevoEstado: EstadoEquipo,
  ): Promise<EquipoDetalleEntity> {
    const equipo = await this.obtenerEquipoActivoOrThrow(id);

    this.validarTransicionEstado(equipo.estado, nuevoEstado);

    await this.prisma.equipo.update({
      where: { id },
      data: { estado: nuevoEstado as any },
    });

    return this.findOnePrivado(id);
  }

  /**
   * PATCH /api/equipos/:id/foto
   * Sube la foto a Cloudinary y guarda la URL. Reemplaza a la anterior
   */
  async subirFoto(
    id: number,
    foto: Express.Multer.File,
  ): Promise<EquipoDetalleEntity> {
    await this.obtenerEquipoActivoOrThrow(id);

    const fotoUrl = await this.imagesService.subir(foto, 'equipos');

    await this.prisma.equipo.update({
      where: { id },
      data: { foto_url: fotoUrl },
    });

    return this.findOnePrivado(id);
  }

  /**
   * Baja lógica del equipo, impidiendo futuras modificaciones
   */
  async darDeBaja(id: number): Promise<void> {
    await this.obtenerEquipoActivoOrThrow(id);

    await this.prisma.equipo.update({
      where: { id },
      data: { activo: false },
    });
  }

  /**
   * Centraliza la invariante de que un equipo debe existir y estar activo para recibir cualquier operación que no sea de mera lectura
   */
  private async obtenerEquipoActivoOrThrow(id: number) {
    const equipo = await this.prisma.equipo.findUnique({
      where: { id },
      include: this.defaultInclude,
    });

    if (!equipo)
      throw new NotFoundException(`El equipo con ID ${id} no fue encontrado`);

    if (!equipo.activo)
      throw new ConflictException(
        `El equipo con ID ${id} está dado de baja y no admite modificaciones`,
      );

    return equipo;
  }

  private validarTransicionEstado(
    estadoActual: string,
    nuevoEstado: string,
  ): void {
    // TODO: Implementar reglas de transición cuando existan los módulos de Alquiler y Taller.
    // Por ahora se permiten todas las transiciones.
    return;
  }
}