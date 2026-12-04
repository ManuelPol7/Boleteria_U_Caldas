import { EstadoPago } from '../../dominio/pago';
import { EstadoReserva, MotivoReembolsoAutomatico } from '../../dominio/reserva';
import { BoletaEmitidaDTO } from './puerto-pagar-reserva';

export type EstadoNotificadoPasarela = 'aprobado' | 'rechazado';

export interface ConfirmarPagoAsincronoDTO {
  readonly pasarelaId: string;
  readonly referenciaExterna: string;
  readonly estadoNotificado: EstadoNotificadoPasarela;
}

export interface ResultadoConfirmacionAsincronaDTO {
  readonly codigoReserva: string;
  readonly pasarelaId: string;
  readonly referenciaExterna: string;
  readonly estadoPago: EstadoPago;
  readonly estadoReserva: EstadoReserva;
  /** true cuando el pago ya estaba resuelto y la notificación se ignoró sin cambios. */
  readonly idempotente: boolean;
  readonly reembolsoEjecutado: boolean;
  readonly motivoReembolso?: MotivoReembolsoAutomatico;
  readonly boletasEmitidas: readonly BoletaEmitidaDTO[];
}

/** Puerto primario del caso de uso CU-06 Procesar confirmación asíncrona de pago. */
export interface PuertoConfirmarPagoAsincrono {
  confirmarPagoAsincrono(
    comando: ConfirmarPagoAsincronoDTO
  ): Promise<ResultadoConfirmacionAsincronaDTO>;
}
