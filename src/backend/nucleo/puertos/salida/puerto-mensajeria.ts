import { MotivoReembolsoAutomatico } from '../../dominio/reserva';

export interface BoletaNotificacionDTO {
  readonly codigoUnico: string;
  readonly qrDataUrl: string;
}

export interface NotificacionBoletasEmitidasDTO {
  readonly correoComprador: string;
  readonly boletas: readonly BoletaNotificacionDTO[];
}

export interface NotificacionReembolsoDTO {
  readonly correoComprador: string;
  readonly codigoReserva: string;
  readonly montoCOP: number;
  readonly pasarelaId: string;
  readonly motivo: MotivoReembolsoAutomatico;
}

export interface NotificacionCancelacion {
  readonly eventoId: number;
  readonly nombreEvento: string;
  readonly fechaEvento: string;
  readonly horaInicioEvento: string;
  readonly lugarEvento: string;
  readonly codigoReserva: string;
  readonly cantidadBoletas: number;
  readonly correoComprador: string;
  readonly huboReembolso: boolean;
  readonly montoReembolsadoCOP: number;
}

/** Puerto secundario para notificar al comprador boletas emitidas y reembolsos. */
export interface PuertoMensajeria {
  enviarBoletasEmitidas(notificacion: NotificacionBoletasEmitidasDTO): Promise<void>;
  enviarNotificacionReembolso(notificacion: NotificacionReembolsoDTO): Promise<void>;
  enviarNotificacionCancelacionEvento(notificacion: NotificacionCancelacion): Promise<void>;
}
