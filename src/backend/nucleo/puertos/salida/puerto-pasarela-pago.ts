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
export interface SolicitudReembolsoPasarela {
  readonly pasarelaId: string;
  readonly referenciaExterna: string;
  readonly montoCOP: number;
}

/** Puerto secundario para iniciar cobros sin acoplar el núcleo a una pasarela concreta. */
export interface PuertoPasarelaPago {
  obtenerPasarelaId(): string;
  iniciarCobro(solicitud: SolicitudCobroPasarela): Promise<ResultadoCobroPasarela>;
  solicitarReembolso(solicitud: SolicitudReembolsoPasarela): Promise<void>;
}
