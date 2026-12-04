import { FastifyInstance } from 'fastify';
import {
  PuertoGestionEventos,
  RegistrarEventoEntradaDTO,
} from '../../../nucleo/puertos/entrada/puerto-gestion-eventos';

const esquemaRegistroEvento = {
  body: {
    type: 'object',
    required: ['nombre', 'fecha', 'horaInicio', 'lugar', 'localidades'],
    additionalProperties: false,
    properties: {
      nombre: { type: 'string' },
      fecha: { type: 'string' },
      horaInicio: { type: 'string' },
      lugar: { type: 'string' },
      localidades: {
        type: 'array',
        items: {
          type: 'object',
          required: ['nombre', 'aforo', 'precioCOP'],
          additionalProperties: false,
          properties: {
            nombre: { type: 'string' },
            aforo: { type: 'number' },
            precioCOP: { type: 'number' },
          },
        },
      },
    },
  },
} as const;

interface ParametrosRutaEvento {
  id: string;
}

const esquemaPublicarEvento = {
  params: {
    type: 'object',
    required: ['id'],
    properties: {
      id: { type: 'string', minLength: 1 },
    },
  },
} as const;

export class ControladorHTTPOrganizador {
  private readonly gestionEventos: PuertoGestionEventos;

  public constructor(gestionEventos: PuertoGestionEventos) {
    this.gestionEventos = gestionEventos;
  }

  public registrarRutas(servidor: FastifyInstance): void {
    servidor.get('/api/organizador/eventos', async (_solicitud, respuesta) => {
      const resultado = await this.gestionEventos.consultarEventosAdministracion({});
      return respuesta.code(200).send(resultado);
    });

    servidor.post<{ Body: RegistrarEventoEntradaDTO }>(
      '/api/organizador/eventos',
      {
        schema: esquemaRegistroEvento,
        attachValidation: true,
      },
      async (solicitud, respuesta) => {
        if (solicitud.validationError) {
          return respuesta.code(400).send({
            mensaje:
              'Formato de solicitud inválido: verifique los datos básicos del evento y la estructura de sus localidades.',
          });
        }

        try {
          const resultado = await this.gestionEventos.registrarEventoEnBorrador(solicitud.body);
          return respuesta.code(201).send(resultado);
        } catch (error: unknown) {
          if (error instanceof Error && error.name === 'ErrorDominio') {
            return respuesta.code(400).send({ mensaje: error.message });
          }
          throw error;
        }
      }
    );

    servidor.post<{ Params: ParametrosRutaEvento }>(
      '/api/organizador/eventos/:id/publicar',
      {
        schema: esquemaPublicarEvento,
        attachValidation: true,
      },
      async (solicitud, respuesta) => {
        if (solicitud.validationError) {
          return respuesta.code(400).send({
            mensaje: 'El identificador del evento a publicar es obligatorio.',
          });
        }

        try {
          const resultado = await this.gestionEventos.publicarEvento({
            eventoId: solicitud.params.id,
          });
          return respuesta.code(200).send(resultado);
        } catch (error: unknown) {
          if (error instanceof Error && error.name === 'ErrorEventoNoEncontrado') {
            return respuesta.code(404).send({ mensaje: error.message });
          }
          if (error instanceof Error && error.name === 'ErrorDominio') {
            return respuesta.code(409).send({ mensaje: error.message });
          }
          throw error;
        }
      }
    );
  }
}
