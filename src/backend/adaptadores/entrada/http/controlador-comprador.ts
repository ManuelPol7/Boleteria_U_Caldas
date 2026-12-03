import { FastifyInstance } from 'fastify';
import { PuertoConsultaBoleteria } from '../../../nucleo/puertos/entrada/puerto-consulta-boleteria';
import {
  PuertoReservarBoletas,
  ReservarBoletasEntradaDTO,
} from '../../../nucleo/puertos/entrada/puerto-reservar-boletas';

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

  public constructor(
    consultaBoleteria: PuertoConsultaBoleteria,
    reservarBoletas: PuertoReservarBoletas
  ) {
    this.consultaBoleteria = consultaBoleteria;
    this.reservarBoletas = reservarBoletas;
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
          if (error instanceof Error) {
            if (
              error.name === 'ErrorEventoNoEncontrado' ||
              error.name === 'ErrorLocalidadNoEncontrada'
            ) {
              return respuesta.code(404).send({ mensaje: error.message });
            }
            if (error.name === 'ErrorConflictoDominio') {
              return respuesta.code(409).send({ mensaje: error.message });
            }
            if (error.name === 'ErrorDominio') {
              return respuesta.code(400).send({ mensaje: error.message });
            }
          }
          throw error;
        }
      }
    );
  }
}
