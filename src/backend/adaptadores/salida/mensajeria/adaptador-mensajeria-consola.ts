import {
  NotificacionCancelacion,
  NotificacionBoletasEmitidasDTO,
  NotificacionReembolsoDTO,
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

  public async enviarNotificacionReembolso(
    notificacion: NotificacionReembolsoDTO
  ): Promise<void> {
    console.log(
      'Reembolso automático:',
      JSON.stringify(notificacion, null, 2)
    );
  }

  public async enviarNotificacionCancelacionEvento(
    notificacion: NotificacionCancelacion
  ): Promise<void> {
    console.log(
      'Cancelación de evento:',
      JSON.stringify(notificacion, null, 2)
    );
  }
}
