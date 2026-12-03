export interface BoletaNotificacionDTO {
  readonly codigoUnico: string;
  readonly qrDataUrl: string;
}

export interface NotificacionBoletasEmitidasDTO {
  readonly correoComprador: string;
  readonly boletas: readonly BoletaNotificacionDTO[];
}

/** Puerto secundario para notificar al comprador las boletas emitidas. */
export interface PuertoMensajeria {
  enviarBoletasEmitidas(notificacion: NotificacionBoletasEmitidasDTO): Promise<void>;
}
