import {
  PuertoPasarelaPago,
  ResultadoCobroPasarela,
  ResultadoReembolso,
  SolicitudCobroPasarela,
  SolicitudReembolso,
  SolicitudReembolsoPasarela,
} from '../../../nucleo/puertos/salida/puerto-pasarela-pago';

export class AdaptadorPasarelaB implements PuertoPasarelaPago {
  private secuenciaReferencia = 0;

  public obtenerPasarelaId(): string {
    return 'pasarela_b';
  }

  public async iniciarCobro(
    solicitud: SolicitudCobroPasarela
  ): Promise<ResultadoCobroPasarela> {
    this.secuenciaReferencia += 1;

    return {
      estado: solicitud.resultadoSimulado ?? 'aprobado',
      pasarelaId: this.obtenerPasarelaId(),
      referenciaExterna: `sim-pasarela_b-${this.secuenciaReferencia}`,
    };
  }

  public async solicitarReembolso(solicitud: SolicitudReembolsoPasarela): Promise<void> {
    if (solicitud.pasarelaId !== this.obtenerPasarelaId()) {
      throw new Error(
        `AdaptadorPasarelaB no puede reembolsar un pago de la pasarela "${solicitud.pasarelaId}".`
      );
    }
    console.log(
      `[pasarela_b] Reembolso simulado ejecutado: referencia=${solicitud.referenciaExterna}, montoCOP=${solicitud.montoCOP}`
    );
  }

  public async reembolsar(solicitud: SolicitudReembolso): Promise<ResultadoReembolso> {
    if (solicitud.pasarelaId !== this.obtenerPasarelaId()) {
      return {
        exito: false,
        mensaje: `AdaptadorPasarelaB no puede reembolsar un pago de la pasarela "${solicitud.pasarelaId}".`,
      };
    }

    await this.solicitarReembolso(solicitud);
    return { exito: true, mensaje: 'Reembolso simulado ejecutado.' };
  }
}
