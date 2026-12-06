export type JsonSchema = Record<string, unknown>;

export const SCHEMA_ANALISIS_CV: JsonSchema = {
  type: 'object',
  properties: {
    puntaje: {
      type: 'integer',
      description: 'Puntaje entero de afinidad entre 0 y 100.',
    },
    resumen_experiencia: {
      type: 'string',
      description:
        'Hasta 3 oraciones con la experiencia y formación relevantes detectadas.',
    },
    justificacion: {
      type: 'string',
      description:
        'Hasta 3 oraciones explicando el puntaje: qué requisitos cumple y cuáles no.',
    },
  },
  required: ['puntaje', 'resumen_experiencia', 'justificacion'],
  additionalProperties: false,
};

export const SCHEMA_RESUMEN_VACANTE: JsonSchema = {
  type: 'object',
  properties: {
    top: {
      type: 'array',
      description:
        'Lista de hasta 3 candidatos seleccionados ordenados por posición.',
      items: {
        type: 'object',
        properties: {
          posicion: {
            type: 'integer',
            description: 'Posición en el ranking (1, 2 o 3).',
          },
          postulacion_id: {
            type: 'integer',
            description: 'ID exacto de la postulación enviada.',
          },
          motivo: {
            type: 'string',
            description:
              'Motivo breve (1 a 2 oraciones) de por qué ocupa esa posición.',
          },
        },
        required: ['posicion', 'postulacion_id', 'motivo'],
        additionalProperties: false,
      },
    },
    comparacion: {
      type: 'string',
      description:
        'Hasta 4 oraciones comparando fortalezas y diferencias entre los seleccionados.',
    },
    recomendacion: {
      type: 'string',
      description:
        'Hasta 3 oraciones sugiriendo a quién entrevistar primero, aclarando que la decisión es de la empresa.',
    },
  },
  required: ['top', 'comparacion', 'recomendacion'],
  additionalProperties: false,
};