import { Comprador } from '../../dominio/comprador';
import { Evento } from '../../dominio/evento';
import { Reserva } from '../../dominio/reserva';

export interface ResumenCompradorEvento {
  readonly boletasAcumuladas: number;
  readonly yaUsoDescuento: boolean;
}

export interface ReservaGuardadaResultado {
  readonly comprador: Comprador;
  readonly reserva: Reserva;
}

export interface ContextoReservaParaPago {
  readonly evento: Evento;
  readonly reserva: Reserva;
}

/** Contrato transaccional para localizar y bloquear una reserva antes de cobrarla (ISP). */
export interface BloqueadorReservaParaPago {
  /**
   * Busca una reserva por su código y bloquea la fila para iniciar un pago.
   * La implementación debe respetar el orden canónico de bloqueos definido por ADR-005.
   */
  buscarReservaPorCodigoParaPago(codigo: string): Promise<Reserva | null>;

  /**
   * Busca y bloquea en orden canónico evento -> localidades -> reserva para iniciar un pago,
   * retornando ambos agregados sin re-bloquear el evento posteriormente.
   */
  buscarContextoReservaPorCodigoParaPago(
    codigo: string
  ): Promise<ContextoReservaParaPago | null>;

  /** Persiste una transición de estado realizada sobre una reserva bloqueada. */
  actualizarEstadoReserva(reserva: Reserva): Promise<Reserva>;

  /**
   * Busca y bloquea en orden canónico evento -> localidades -> reserva a partir del id de la
   * reserva (confirmación asíncrona de CU-06, EAC-02). Retorna null si no existe.
   */
  buscarContextoReservaPorIdParaConfirmacion(
    reservaId: number
  ): Promise<ContextoReservaParaPago | null>;

  /**
   * Boletas acumuladas y uso de descuento del comprador de la reserva en su evento, EXCLUYENDO
   * la propia reserva (tope de 4 boletas y 1 descuento, RN-02).
   */
  consultarResumenCompradorExcluyendoReserva(
    reservaId: number,
    ahora: Date
  ): Promise<ResumenCompradorEvento>;

  /** Obtiene el correo del comprador asociado a una reserva para notificar sus boletas. */
  obtenerCorreoCompradorPorReserva(reservaId: number): Promise<string | null>;
}

/** Contrato segregado de solo lectura para ocupación en cartelera (ISP). */
export interface ConsultaOcupacionReservas {
  /**
   * Retorna el total de boletas ocupadas por cada identificador de localidad,
   * sumando únicamente reservas 'pagada' y reservas 'vigente' con expiraEn > ahora.
   */
  contarBoletasOcupadasPorLocalidades(
    localidadIds: readonly number[],
    ahora: Date
  ): Promise<Map<number, number>>;
}

/** Desglose de ocupación de una localidad separando boletas pagadas de reservas vigentes. */
export interface DesgloseReservasLocalidad {
  readonly boletasPagadas: number;
  readonly reservasVigentes: number;
  readonly boletasEnReservasVigentes: number;
}

/** Contrato segregado de solo lectura para el desglose administrativo de ocupación (ISP). */
export interface ConsultaDesgloseReservas {
  /**
   * Retorna, por cada identificador de localidad, el desglose entre boletas 'pagada'
   * y reservas 'vigente' (no expiradas), para la consulta administrativa de eventos.
   */
  contarDesgloseReservasPorLocalidades(
    localidadIds: readonly number[],
    ahora: Date
  ): Promise<Map<number, DesgloseReservasLocalidad>>;
}

/** Contrato transaccional para cancelar reservas de un evento publicado (ISP). */
export interface CancelacionMasivaReservas {
  /** Obtiene y bloquea las reservas 'vigente' o 'pagada' del evento. */
  obtenerReservasActivasPorEvento(eventoId: number): Promise<Reserva[]>;

  /** Cambia a 'cancelada' las reservas identificadas y retorna el total actualizado. */
  cancelarReservasMasivamente(reservaIds: readonly number[]): Promise<number>;
}

/** Contrato segregado transaccional de reservas para vencimiento, validación y registro (ISP). */
export interface EscrituraReservas {
  /** Marca como 'vencida' toda reserva 'vigente' del evento cuyo expiraEn <= ahora. */
  vencerReservasExpiradasPorEvento(eventoId: number, ahora: Date): Promise<number>;

  /** Retorna el total de boletas ocupadas (pagadas o vigentes no expiradas) en una localidad. */
  contarBoletasOcupadasEnLocalidad(localidadId: number, ahora: Date): Promise<number>;

  /** Consulta boletas acumuladas y si el comprador ya usó su descuento en el evento. */
  consultarResumenCompradorEnEvento(
    eventoId: number,
    documento: string,
    ahora: Date
  ): Promise<ResumenCompradorEvento>;

  /** Persiste o actualiza al comprador y registra la reserva vigente asignando su código único. */
  guardarCompradorYReserva(
    comprador: Comprador,
    reserva: Reserva
  ): Promise<ReservaGuardadaResultado>;
}

/** Puerto secundario para consultar ocupación y persistir reservas con control transaccional. */
export interface RepositorioReservas
  extends ConsultaOcupacionReservas,
  ConsultaDesgloseReservas,
  CancelacionMasivaReservas,
  EscrituraReservas {
  buscarPorDocumentoYCodigo(
    documento: string,
    codigo: string
  ): Promise<Reserva | null>;

  /**
   * Lista las reservas del titular en orden descendente de fecha de creación.
   */
  listarPorDocumentoYCorreo(
    documento: string,
    correo: string
  ): Promise<Reserva[]>;
}

/** Puerto compuesto que agrega el bloqueo requerido por el flujo de pago (ISP). */
export interface RepositorioReservasParaPago
  extends RepositorioReservas,
    BloqueadorReservaParaPago {}
