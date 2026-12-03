import { Boleta } from '../../dominio/boleta';
import { Pago } from '../../dominio/pago';

export interface ResultadoPagoYBoletasGuardados {
  readonly pago: Pago;
  readonly boletas: readonly Boleta[];
}

/** Contrato de lectura y escritura de pagos y boletas dentro de una transacción (ISP). */
export interface RepositorioPagosYBoletas {
  /** Obtiene y bloquea todos los pagos de una reserva para impedir intentos simultáneos. */
  listarPagosPorReservaParaActualizar(reservaId: number): Promise<Pago[]>;

  /** Registra el único intento pendiente después de validar la reserva bloqueada. */
  guardarPagoPendiente(pago: Pago): Promise<Pago>;

  /** Persiste la referencia externa conservando el pago en estado 'pendiente'. */
  actualizarReferenciaPagoPendiente(pago: Pago): Promise<Pago>;

  /** Registra el resultado rechazado y conserva la reserva vigente para reintentar. */
  actualizarPagoRechazado(pago: Pago): Promise<Pago>;

  /** Confirma el pago y sus boletas en una única operación transaccional. */
  guardarPagoAprobadoYBoletas(
    pago: Pago,
    boletas: readonly Boleta[]
  ): Promise<ResultadoPagoYBoletasGuardados>;

  /** Consulta las boletas emitidas asociadas a una reserva. */
  listarBoletasPorReserva(reservaId: number): Promise<Boleta[]>;
}
