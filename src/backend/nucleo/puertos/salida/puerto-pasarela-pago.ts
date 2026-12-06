export type EstadoCobroPasarela = 'aprobado' | 'rechazado' | 'pendiente';

export interface SolicitudCobroPasarela {
  readonly codigoReserva: string;
  readonly montoCOP: number;
  readonly resultadoSimulado?: EstadoCobroPasarela;
}

export interface ResultadoCobroPasarela {
  readonly estado: EstadoCobroPasarela;
  readonly pasarelaId: string;
  readonly referenciaExterna: string;
}

/** Reembolso íntegro por el medio de pago original, identificado por pasarelaId (S-09, ADR-006). */
export interface SolicitudReembolso {
  readonly pasarelaId: string;
  readonly referenciaExterna: string;
  readonly montoCOP: number;
}

export type SolicitudReembolsoPasarela = SolicitudReembolso;

export interface ResultadoReembolso {
  readonly exito: boolean;
  readonly mensaje: string;
}

/** Puerto secundario para iniciar cobros sin acoplar el núcleo a una pasarela concreta. */
export interface PuertoPasarelaPago {
  obtenerPasarelaId(): string;
  iniciarCobro(solicitud: SolicitudCobroPasarela): Promise<ResultadoCobroPasarela>;
  solicitarReembolso(solicitud: SolicitudReembolsoPasarela): Promise<void>;
  reembolsar(solicitud: SolicitudReembolso): Promise<ResultadoReembolso>;
}
