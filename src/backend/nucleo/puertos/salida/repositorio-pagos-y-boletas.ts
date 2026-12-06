import { Boleta } from '../../dominio/boleta';
import { Pago } from '../../dominio/pago';

export interface ResultadoPagoYBoletasGuardados {
  readonly pago: Pago;
  readonly boletas: readonly Boleta[];
}

export interface PagoConReserva {
  readonly pagoId: number;
  readonly reservaId: number;
  readonly montoCOP: number;
  readonly pasarelaId: string;
  readonly referenciaExterna: string | null;
}

/** Contrato segregado para consultar y actualizar pagos y boletas durante CU-09 (ISP). */
export interface ConsultaPagosYBoletasParaCancelacion {
  obtenerPagosAprobadosPorReservas(
    reservaIds: readonly number[]
  ): Promise<PagoConReserva[]>;

  obtenerBoletasEmitidasPorReservas(reservaIds: readonly number[]): Promise<Boleta[]>;

  marcarPagosComoReembolsados(pagoIds: readonly number[]): Promise<number>;

  anularBoletasPorReservas(reservaIds: readonly number[]): Promise<number>;
}

/** Contrato de lectura y escritura de pagos y boletas dentro de una transacción (ISP). */
export interface RepositorioPagosYBoletas {
  listarPagosPorReservas(reservaIds: readonly number[]): Promise<Pago[]>;

  listarBoletasPorReservas(reservaIds: readonly number[]): Promise<Boleta[]>;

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

  /**
   * Localiza un pago por (pasarelaId, referenciaExterna) sin bloquear, para resolver su reserva
   * antes de tomar los bloqueos en orden canónico (CU-06, ADR-005). Retorna null si no existe.
   */
  buscarPagoPorPasarelaYReferencia(
    pasarelaId: string,
    referenciaExterna: string
  ): Promise<Pago | null>;

  /** Obtiene y bloquea el pago por (pasarelaId, referenciaExterna) con la cadena ya bloqueada. */
  buscarPagoPorPasarelaYReferenciaParaActualizar(
    pasarelaId: string,
    referenciaExterna: string
  ): Promise<Pago | null>;

  /** Persiste la transición aprobado → reembolsado de un pago. */
  actualizarPagoReembolsado(pago: Pago): Promise<Pago>;
}
