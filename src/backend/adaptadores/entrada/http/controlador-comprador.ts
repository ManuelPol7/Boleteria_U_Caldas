import { FastifyInstance } from 'fastify';
import { PuertoConsultaBoleteria } from '../../../nucleo/puertos/entrada/puerto-consulta-boleteria';

/** Adaptador HTTP primario para las rutas públicas del comprador. */
export class ControladorHTTPComprador {
  private readonly consultaBoleteria: PuertoConsultaBoleteria;

  public constructor(consultaBoleteria: PuertoConsultaBoleteria) {
    this.consultaBoleteria = consultaBoleteria;
  }

  public registrarRutas(servidor: FastifyInstance): void {
    servidor.get('/api/cartelera', async (_solicitud, respuesta) => {
      const cartelera = await this.consultaBoleteria.consultarCartelera({});
      return respuesta.code(200).send(cartelera);
    });
  }
}
