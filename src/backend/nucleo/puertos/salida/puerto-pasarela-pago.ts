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

/** Puerto secundario para iniciar cobros sin acoplar el núcleo a una pasarela concreta. */
export interface PuertoPasarelaPago {
  obtenerPasarelaId(): string;
  iniciarCobro(solicitud: SolicitudCobroPasarela): Promise<ResultadoCobroPasarela>;
}
