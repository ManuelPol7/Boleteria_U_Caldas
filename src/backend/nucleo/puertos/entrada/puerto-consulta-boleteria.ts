import { EstadoEvento } from '../../dominio/evento';
import { EstadoBoleta } from '../../dominio/boleta';
import { EstadoPago } from '../../dominio/pago';
import { EstadoReserva, MotivoPagoDeshabilitado } from '../../dominio/reserva';

/** DTO de entrada para consultar la cartelera pública (sin credenciales ni datos personales). */
export interface ConsultarCarteleraEntradaDTO {}

export type EstadoComercialEvento = 'Disponible' | 'Venta cerrada';

/** DTO de salida para cada localidad dentro de un evento publicado en cartelera. */
export interface LocalidadCarteleraSalidaDTO {
  id: number;
  nombre: string;
  precioCOP: number;
  cupoDisponible: number;
  agotada: boolean;
}

/** DTO de salida para cada evento publicado visible en la cartelera pública. */
export interface EventoCarteleraSalidaDTO {
  id: number;
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  estado: EstadoEvento;
  ventaCerrada: boolean;
  estadoComercial: EstadoComercialEvento;
  localidades: LocalidadCarteleraSalidaDTO[];
}

/** DTO de salida con el listado ordenado de eventos publicados y mensaje informativo si está vacía. */
export interface ConsultarCarteleraSalidaDTO {
  eventos: EventoCarteleraSalidaDTO[];
  mensaje: string | null;
}

export interface ConsultarReservaEntradaDTO {
  readonly documento: string;
  readonly codigoReserva?: string;
  readonly correo?: string;
}

export interface BoletaConsultadaDTO {
  readonly codigoUnico: string;
  readonly precioPagadoCOP: number;
  readonly esTarifaPreferencial: boolean;
  readonly estado: EstadoBoleta;
  readonly qrDataUrl: string | null;
}

export interface EventoReservaConsultadaDTO {
  readonly nombre: string;
  readonly fecha: string;
  readonly horaInicio: string;
  readonly lugar: string;
  readonly estado: EstadoEvento;
}

export interface UltimoPagoConsultadoDTO {
  readonly estado: EstadoPago;
  readonly montoCOP: number;
}

export interface ReservaConsultadaDTO {
  readonly codigo: string;
  readonly estado: EstadoReserva;
  readonly evento: EventoReservaConsultadaDTO;
  readonly localidad: string;
  readonly cantidadBoletas: number;
  readonly descuentoAplicadoCOP: number;
  readonly valorTotalCOP: number;
  readonly expiraEn: string;
  readonly fechaCreacion: string;
  readonly ultimoPago: UltimoPagoConsultadoDTO | null;
  readonly ventaCerrada: boolean;
  readonly puedeIniciarPago: boolean;
  readonly motivoPagoDeshabilitado: MotivoPagoDeshabilitado | null;
  readonly boletas: readonly BoletaConsultadaDTO[];
}

export interface CompradorConsultadoDTO {
  readonly documento: string;
  readonly correoEnmascarado: string;
}

export interface ConsultarReservaSalidaDTO {
  readonly encontrado: boolean;
  readonly mensaje: string | null;
  readonly comprador: CompradorConsultadoDTO | null;
  readonly reservas: readonly ReservaConsultadaDTO[];
}

/** Puerto primario de consulta pública de la cartelera de boletería. */
export interface PuertoConsultaBoleteria {
  consultarCartelera(
    consulta: ConsultarCarteleraEntradaDTO
  ): Promise<ConsultarCarteleraSalidaDTO>;

  /** Se vuelve obligatorio al implementar la consulta de reservas en T-06. */
  consultarReservasComprador?(
    consulta: ConsultarReservaEntradaDTO
  ): Promise<ConsultarReservaSalidaDTO>;
}
