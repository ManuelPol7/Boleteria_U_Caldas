import { EstadoBoleta } from '../../dominio/boleta';
import { EstadoPago } from '../../dominio/pago';
import { EstadoReserva } from '../../dominio/reserva';

export type ResultadoPagoSimulado = 'aprobado' | 'rechazado' | 'pendiente';

export interface ObtenerResumenPagoReservaEntradaDTO {
  readonly codigoReserva: string;
}

export interface ResumenPagoReservaSalidaDTO {
  readonly codigoReserva: string;
  readonly cantidadBoletas: number;
  readonly valorTotalCOP: number;
  readonly descuentoAplicadoCOP: number;
  readonly expiraEn: string;
  readonly estadoReserva: EstadoReserva;
}

export interface PagarReservaEntradaDTO {
  readonly codigoReserva: string;
  readonly opcionSimulada?: ResultadoPagoSimulado;
}

export interface BoletaEmitidaDTO {
  readonly codigoUnico: string;
  readonly qrDataUrl: string;
  readonly precioPagadoCOP: number;
  readonly esTarifaPreferencial: boolean;
  readonly estado: EstadoBoleta;
}

export interface PagoReservaSalidaDTO {
  readonly estadoPago: EstadoPago;
  readonly pasarelaId: string;
  readonly referenciaExterna: string | null;
  readonly expiraEn: string;
  readonly boletas: readonly BoletaEmitidaDTO[];
}

/** Puerto primario del caso de uso CU-05 Pagar una reserva. */
export interface PuertoPagarReserva {
  obtenerResumenPagoReserva(
    consulta: ObtenerResumenPagoReservaEntradaDTO
  ): Promise<ResumenPagoReservaSalidaDTO>;

  pagarReserva(comando: PagarReservaEntradaDTO): Promise<PagoReservaSalidaDTO>;
}
