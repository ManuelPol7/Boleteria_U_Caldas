import { TipoPublico } from '../../dominio/comprador';
import { EstadoReserva } from '../../dominio/reserva';

export interface ReservarBoletasEntradaDTO {
  readonly eventoId: number;
  readonly localidadId: number;
  readonly documento: string;
  readonly correo: string;
  readonly celular: string;
  readonly cantidadBoletas: number;
  readonly consentimientoDatos: boolean;
}

export interface ReservaCreadaSalidaDTO {
  readonly id: number;
  readonly codigo: string;
  readonly eventoId: number;
  readonly localidadId: number;
  readonly localidadNombre: string;
  readonly documento: string;
  readonly tipoPublico: TipoPublico;
  readonly cantidadBoletas: number;
  readonly valorTotalCOP: number;
  readonly descuentoAplicadoCOP: number;
  readonly fechaCreacion: string;
  readonly expiraEn: string;
  readonly estado: EstadoReserva;
}

/** Puerto primario del caso de uso CU-04 Reservar boletas. */
export interface PuertoReservarBoletas {
  reservarBoletas(comando: ReservarBoletasEntradaDTO): Promise<ReservaCreadaSalidaDTO>;
}
