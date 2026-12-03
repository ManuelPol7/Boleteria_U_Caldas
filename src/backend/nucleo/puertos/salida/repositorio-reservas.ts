import { Comprador } from '../../dominio/comprador';
import { Reserva } from '../../dominio/reserva';

export interface ResumenCompradorEvento {
  readonly boletasAcumuladas: number;
  readonly yaUsoDescuento: boolean;
}

export interface ReservaGuardadaResultado {
  readonly comprador: Comprador;
  readonly reserva: Reserva;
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
export interface RepositorioReservas extends ConsultaOcupacionReservas, EscrituraReservas {}
