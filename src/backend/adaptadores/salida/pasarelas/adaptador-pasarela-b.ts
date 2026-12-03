import {
  PuertoPasarelaPago,
  ResultadoCobroPasarela,
  SolicitudCobroPasarela,
} from '../../../nucleo/puertos/salida/puerto-pasarela-pago';

export class AdaptadorPasarelaB implements PuertoPasarelaPago {
  private secuenciaReferencia = 0;

  public obtenerPasarelaId(): string {
    return 'pasarela-b';
  }

  public async iniciarCobro(
    solicitud: SolicitudCobroPasarela
  ): Promise<ResultadoCobroPasarela> {
    this.secuenciaReferencia += 1;

    return {
      estado: solicitud.resultadoSimulado ?? 'aprobado',
      pasarelaId: this.obtenerPasarelaId(),
      referenciaExterna: `sim-pasarela-b-${this.secuenciaReferencia}`,
    };
  }
}
