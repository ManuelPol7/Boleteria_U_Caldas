import { FastifyInstance } from 'fastify';
import { PuertoConsultaBoleteria } from '../../../nucleo/puertos/entrada/puerto-consulta-boleteria';
import {
  PuertoReservarBoletas,
  ReservarBoletasEntradaDTO,
} from '../../../nucleo/puertos/entrada/puerto-reservar-boletas';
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

/** Adaptador HTTP primario para las rutas públicas y transaccionales del comprador. */
export class ControladorHTTPComprador {
  private readonly consultaBoleteria: PuertoConsultaBoleteria;
  private readonly reservarBoletas: PuertoReservarBoletas;
  private readonly traductorErrores: TraductorErroresHTTP;

  public constructor(
    consultaBoleteria: PuertoConsultaBoleteria,
    reservarBoletas: PuertoReservarBoletas,
    traductorErrores: TraductorErroresHTTP = TRADUCTOR_ERRORES_HTTP_POR_DEFECTO
  ) {
    this.consultaBoleteria = consultaBoleteria;
    this.reservarBoletas = reservarBoletas;
    this.traductorErrores = traductorErrores;
  }

  public registrarRutas(servidor: FastifyInstance): void {
    servidor.get('/api/cartelera', async (_solicitud, respuesta) => {
      const cartelera = await this.consultaBoleteria.consultarCartelera({});
      return respuesta.code(200).send(cartelera);
    });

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
  }
}
