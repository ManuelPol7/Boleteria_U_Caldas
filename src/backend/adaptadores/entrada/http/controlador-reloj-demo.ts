import { FastifyInstance } from 'fastify';
import { ControlRelojDemo } from '../../salida/reloj/control-reloj-demo';

interface CuerpoAjusteRelojDemo {
  fechaHora?: string;
  adelantarMinutos?: number;
}

const esquemaAjusteRelojDemo = {
  body: {
    type: 'object',
    additionalProperties: false,
    properties: {
      fechaHora: { type: 'string' },
      adelantarMinutos: { type: 'number' },
    },
  },
} as const;

export class ControladorRelojDemo {
  private readonly controlReloj: ControlRelojDemo;

  public constructor(controlReloj: ControlRelojDemo) {
    this.controlReloj = controlReloj;
  }

  public registrarRutas(servidor: FastifyInstance): void {
    servidor.get('/api/demo/reloj', async (_solicitud, respuesta) => {
      return respuesta.code(200).send(this.controlReloj.obtenerEstado());
    });

    servidor.post<{ Body: CuerpoAjusteRelojDemo }>(
      '/api/demo/reloj',
      {
        schema: esquemaAjusteRelojDemo,
        attachValidation: true,
      },
      async (solicitud, respuesta) => {
        if (solicitud.validationError || !solicitud.body) {
          return respuesta.code(400).send({
            mensaje: 'Debe enviar "fechaHora" (texto) o "adelantarMinutos" (número) en JSON.',
          });
        }

        const { fechaHora, adelantarMinutos } = solicitud.body;
        try {
          if (fechaHora !== undefined) {
            const nuevoEstado = this.controlReloj.fijarFechaHora(fechaHora);
            return respuesta.code(200).send(nuevoEstado);
          }

          if (adelantarMinutos !== undefined) {
            const nuevoEstado = this.controlReloj.adelantarMinutos(adelantarMinutos);
            return respuesta.code(200).send(nuevoEstado);
          }

          return respuesta.code(400).send({
            mensaje: 'Debe especificar "fechaHora" o "adelantarMinutos" para ajustar el reloj.',
          });
        } catch (error: unknown) {
          const detalle =
            error instanceof Error ? error.message : 'Error al ajustar el reloj controlable.';
          return respuesta.code(400).send({ mensaje: detalle });
        }
      }
    );
  }
}
