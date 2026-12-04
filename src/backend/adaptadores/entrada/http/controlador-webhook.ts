import { FastifyInstance } from 'fastify';
import {
  EstadoNotificadoPasarela,
  PuertoConfirmarPagoAsincrono,
} from '../../../nucleo/puertos/entrada/puerto-confirmar-pago-asincrono';
import {
  TRADUCTOR_ERRORES_HTTP_POR_DEFECTO,
  TraductorErroresHTTP,
} from './traductor-errores-http';

interface CuerpoWebhookPago {
  referenciaExterna: string;
  estado: EstadoNotificadoPasarela;
}

const esquemaWebhookPago = {
  params: {
    type: 'object',
    required: ['pasarelaId'],
    additionalProperties: false,
    properties: {
      pasarelaId: { type: 'string', minLength: 1 },
    },
  },
  body: {
    type: 'object',
    required: ['referenciaExterna', 'estado'],
    additionalProperties: false,
    properties: {
      referenciaExterna: { type: 'string', minLength: 1 },
      estado: {
        type: 'string',
        enum: ['aprobado', 'rechazado'],
      },
    },
  },
} as const;

/** Adaptador HTTP primario para recibir confirmaciones asíncronas (webhooks) de pasarelas. */
export class ControladorWebhookPasarela {
  public constructor(
    private readonly confirmarPagoAsincrono: PuertoConfirmarPagoAsincrono,
    private readonly traductorErrores: TraductorErroresHTTP = TRADUCTOR_ERRORES_HTTP_POR_DEFECTO
  ) {}

  public registrarRutas(servidor: FastifyInstance): void {
    servidor.post<{
      Params: { pasarelaId: string };
      Body: CuerpoWebhookPago;
    }>(
      '/api/webhooks/pagos/:pasarelaId',
      {
        schema: esquemaWebhookPago,
        attachValidation: true,
      },
      async (solicitud, respuesta) => {
        if (solicitud.validationError) {
          return respuesta.code(400).send({
            mensaje:
              'Formato de notificación inválido: indique referenciaExterna y estado (aprobado o rechazado).',
          });
        }

        try {
          const resultado = await this.confirmarPagoAsincrono.confirmarPagoAsincrono({
            pasarelaId: solicitud.params.pasarelaId,
            referenciaExterna: solicitud.body.referenciaExterna,
            estadoNotificado: solicitud.body.estado,
          });
          return respuesta.code(200).send(resultado);
        } catch (error: unknown) {
          const traduccion = this.traductorErrores.traducir(error);
          if (traduccion !== null) {
            return respuesta.code(traduccion.statusCode).send({ mensaje: traduccion.mensaje });
          }
          throw error;
        }
      }
    );
  }
}
