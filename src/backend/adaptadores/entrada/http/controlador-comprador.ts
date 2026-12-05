import { FastifyInstance } from 'fastify';
import {
  ConsultarReservaEntradaDTO,
  PuertoConsultaBoleteria,
} from '../../../nucleo/puertos/entrada/puerto-consulta-boleteria';
import {
  PuertoReservarBoletas,
  ReservarBoletasEntradaDTO,
} from '../../../nucleo/puertos/entrada/puerto-reservar-boletas';
import {
  PagarReservaEntradaDTO,
  PuertoPagarReserva,
} from '../../../nucleo/puertos/entrada/puerto-pagar-reserva';
import {
  TRADUCTOR_ERRORES_HTTP_POR_DEFECTO,
  TraductorErroresHTTP,
} from './traductor-errores-http';

const esquemaReservarBoletas = {
  body: {
    type: 'object',
    required: [
      'eventoId',
      'localidadId',
      'documento',
      'correo',
      'celular',
      'cantidadBoletas',
      'consentimientoDatos',
    ],
    additionalProperties: false,
    properties: {
      eventoId: { type: 'number' },
      localidadId: { type: 'number' },
      documento: { type: 'string' },
      correo: { type: 'string' },
      celular: { type: 'string' },
      cantidadBoletas: { type: 'number' },
      consentimientoDatos: { type: 'boolean' },
    },
  },
} as const;

const esquemaPagarReserva = {
  params: {
    type: 'object',
    required: ['codigo'],
    additionalProperties: false,
    properties: {
      codigo: { type: 'string', minLength: 1 },
    },
  },
  body: {
    type: 'object',
    additionalProperties: false,
    properties: {
      opcionSimulada: {
        type: 'string',
        enum: ['aprobado', 'rechazado', 'pendiente'],
      },
    },
  },
} as const;

const esquemaConsultarReservas = {
  body: {
    type: 'object',
    required: ['documento'],
    additionalProperties: false,
    properties: {
      documento: { type: 'string' },
      codigoReserva: { type: 'string' },
      correo: { type: 'string' },
    },
  },
} as const;

/** Adaptador HTTP primario para las rutas públicas y transaccionales del comprador. */
export class ControladorHTTPComprador {
  private readonly consultaBoleteria: PuertoConsultaBoleteria;
  private readonly reservarBoletas: PuertoReservarBoletas;
  private readonly pagarReserva: PuertoPagarReserva;
  private readonly traductorErrores: TraductorErroresHTTP;

  public constructor(
    consultaBoleteria: PuertoConsultaBoleteria,
    reservarBoletas: PuertoReservarBoletas,
    pagarReserva: PuertoPagarReserva,
    traductorErrores: TraductorErroresHTTP = TRADUCTOR_ERRORES_HTTP_POR_DEFECTO
  ) {
    this.consultaBoleteria = consultaBoleteria;
    this.reservarBoletas = reservarBoletas;
    this.pagarReserva = pagarReserva;
    this.traductorErrores = traductorErrores;
  }

  public registrarRutas(servidor: FastifyInstance): void {
    servidor.get('/api/cartelera', async (_solicitud, respuesta) => {
      const cartelera = await this.consultaBoleteria.consultarCartelera({});
      return respuesta.code(200).send(cartelera);
    });

    servidor.post<{ Body: ConsultarReservaEntradaDTO }>(
      '/api/reservas/consulta',
      {
        schema: esquemaConsultarReservas,
        attachValidation: true,
      },
      async (solicitud, respuesta) => {
        if (solicitud.validationError) {
          return respuesta.code(400).send({
            mensaje: 'Formato de solicitud inválido: verifique el documento y los criterios de consulta.',
          });
        }

        try {
          const resultado = await this.consultaBoleteria.consultarReservasComprador(
            solicitud.body
          );
          if (!resultado.encontrado) {
            if (resultado.mensaje === null) {
              throw new Error('La consulta sin resultados debe incluir un mensaje.');
            }
            const traduccion = this.traductorErrores.traducirNoEncontrado(resultado.mensaje);
            return respuesta.code(traduccion.statusCode).send({ mensaje: traduccion.mensaje });
          }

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

    servidor.post<{ Body: ReservarBoletasEntradaDTO }>(
      '/api/reservas',
      {
        schema: esquemaReservarBoletas,
        attachValidation: true,
      },
      async (solicitud, respuesta) => {
        if (solicitud.validationError) {
          return respuesta.code(400).send({
            mensaje:
              'Formato de solicitud inválido: verifique los campos requeridos para reservar boletas.',
          });
        }

        try {
          const reservaCreada = await this.reservarBoletas.reservarBoletas(solicitud.body);
          return respuesta.code(201).send(reservaCreada);
        } catch (error: unknown) {
          const traduccion = this.traductorErrores.traducir(error);
          if (traduccion !== null) {
            return respuesta.code(traduccion.statusCode).send({ mensaje: traduccion.mensaje });
          }
          throw error;
        }
      }
    );

    servidor.get<{ Params: { codigo: string } }>(
      '/api/reservas/:codigo/resumen-pago',
      async (solicitud, respuesta) => {
        try {
          const resumen = await this.pagarReserva.obtenerResumenPagoReserva({
            codigoReserva: solicitud.params.codigo,
          });
          return respuesta.code(200).send(resumen);
        } catch (error: unknown) {
          const traduccion = this.traductorErrores.traducir(error);
          if (traduccion !== null) {
            return respuesta.code(traduccion.statusCode).send({ mensaje: traduccion.mensaje });
          }
          throw error;
        }
      }
    );

    servidor.post<{
      Params: { codigo: string };
      Body: PagarReservaEntradaDTO;
    }>(
      '/api/reservas/:codigo/pagos',
      {
        schema: esquemaPagarReserva,
        attachValidation: true,
      },
      async (solicitud, respuesta) => {
        if (solicitud.validationError) {
          return respuesta.code(400).send({
            mensaje: 'Formato de solicitud inválido: verifique el código y la opción simulada.',
          });
        }

        try {
          const pago = await this.pagarReserva.pagarReserva({
            codigoReserva: solicitud.params.codigo,
            opcionSimulada: solicitud.body?.opcionSimulada,
          });

          if (pago.estadoPago === 'aprobado') {
            return respuesta.code(200).send(pago);
          }
          if (pago.estadoPago === 'pendiente') {
            return respuesta.code(202).send(pago);
          }
          return respuesta.code(402).send(pago);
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
