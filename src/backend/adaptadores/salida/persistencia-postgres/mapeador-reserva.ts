import { ErrorDominio } from '../../../nucleo/dominio/errores';
import {
  EstadoReserva,
  ESTADOS_RESERVA_VALIDOS,
  Reserva,
} from '../../../nucleo/dominio/reserva';

export interface FilaReservaSQL {
  id: number;
  codigo: string;
  evento_id: number;
  localidad_id: number;
  comprador_id: number;
  cantidad_boletas: number;
  valor_total_cop: number;
  descuento_aplicado_cop: number;
  fecha_creacion: Date | string;
  expira_en: Date | string;
  estado: string;
}

export interface ParametrosInsertReservaSQL {
  readonly codigo: string;
  readonly eventoId: number;
  readonly localidadId: number;
  readonly compradorId: number;
  readonly cantidadBoletas: number;
  readonly valorTotalCOP: number;
  readonly descuentoAplicadoCOP: number;
  readonly fechaCreacion: Date;
  readonly expiraEn: Date;
  readonly estado: EstadoReserva;
}

function esEstadoReservaValido(valor: string): valor is EstadoReserva {
  return (ESTADOS_RESERVA_VALIDOS as readonly string[]).includes(valor);
}

function convertirAFecha(valor: Date | string): Date {
  if (valor instanceof Date) {
    return valor;
  }
  return new Date(valor);
}

/** Reconstruye la entidad de dominio Reserva a partir de una fila de PostgreSQL. */
export function mapearFilaAReserva(fila: FilaReservaSQL): Reserva {
  if (!esEstadoReservaValido(fila.estado)) {
    throw new ErrorDominio(`Estado de reserva desconocido en persistencia: ${fila.estado}`);
  }

  return Reserva.reconstruir({
    id: Number(fila.id),
    codigo: fila.codigo,
    eventoId: Number(fila.evento_id),
    localidadId: Number(fila.localidad_id),
    compradorId: Number(fila.comprador_id),
    cantidadBoletas: Number(fila.cantidad_boletas),
    valorTotalCOP: Number(fila.valor_total_cop),
    descuentoAplicadoCOP: Number(fila.descuento_aplicado_cop),
    fechaCreacion: convertirAFecha(fila.fecha_creacion),
    expiraEn: convertirAFecha(fila.expira_en),
    estado: fila.estado,
  });
}

/** Convierte una entidad Reserva y las claves resueltas en parámetros SQL para INSERT. */
export function mapearReservaAParametrosInsert(
  reserva: Reserva,
  compradorId: number,
  codigo: string
): ParametrosInsertReservaSQL {
  return {
    codigo,
    eventoId: reserva.eventoId,
    localidadId: reserva.localidadId,
    compradorId,
    cantidadBoletas: reserva.cantidadBoletas,
    valorTotalCOP: reserva.valorTotalCOP,
    descuentoAplicadoCOP: reserva.descuentoAplicadoCOP,
    fechaCreacion: reserva.fechaCreacion,
    expiraEn: reserva.expiraEn,
    estado: reserva.estado,
  };
}
