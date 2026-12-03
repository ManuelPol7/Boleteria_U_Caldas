import {
  NotificacionBoletasEmitidasDTO,
  PuertoMensajeria,
} from '../../../nucleo/puertos/salida/puerto-mensajeria';

export class AdaptadorMensajeriaConsola implements PuertoMensajeria {
  public async enviarBoletasEmitidas(
    notificacion: NotificacionBoletasEmitidasDTO
  ): Promise<void> {
    console.log(
      'Boletas emitidas:',
      JSON.stringify(notificacion, null, 2)
    );
  }
}
