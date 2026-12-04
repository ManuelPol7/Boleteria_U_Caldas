import { Boleta, EstadoBoleta, ESTADOS_BOLETA_VALIDOS } from '../../../nucleo/dominio/boleta';
import { ErrorDominio } from '../../../nucleo/dominio/errores';
import { EstadoPago, ESTADOS_PAGO_VALIDOS, Pago } from '../../../nucleo/dominio/pago';

export interface FilaPagoSQL {
  id: number;
  reserva_id: number;
  pasarela_id: string;
  referencia_externa: string | null;
  monto_cop: number;
  estado: string;
  fecha_registro: Date | string;
}

export interface FilaBoletaSQL {
  id: number;
  reserva_id: number;
  codigo_unico: string;
  precio_pagado_cop: number;
  es_tarifa_preferencial: boolean;
  estado: string;
}

export interface ParametrosInsertPagoSQL {
  readonly reservaId: number;
  readonly pasarelaId: string;
  readonly referenciaExterna: string | null;
  readonly montoCOP: number;
  readonly estado: EstadoPago;
  readonly fechaRegistro: Date;
}

export interface ParametrosActualizarPagoSQL {
  readonly id: number;
  readonly referenciaExterna: string;
  readonly estado: EstadoPago;
}

export interface ParametrosBusquedaPagoPorReferenciaSQL {
  readonly pasarelaId: string;
  readonly referenciaExterna: string;
}

export function mapearParametrosBusquedaPagoPorReferencia(
  pasarelaId: string,
  referenciaExterna: string
): ParametrosBusquedaPagoPorReferenciaSQL {
  return {
    pasarelaId: pasarelaId.trim(),
    referenciaExterna: referenciaExterna.trim(),
  };
}

export interface ParametrosInsertBoletaSQL {
  readonly reservaId: number;
  readonly codigoUnico: string;
  readonly precioPagadoCOP: number;
  readonly esTarifaPreferencial: boolean;
  readonly estado: EstadoBoleta;
}

function convertirAFecha(valor: Date | string): Date {
  if (valor instanceof Date) {
    return valor;
  }
  return new Date(valor);
}

function esEstadoPagoValido(valor: string): valor is EstadoPago {
  return (ESTADOS_PAGO_VALIDOS as readonly string[]).includes(valor);
}

function esEstadoBoletaValido(valor: string): valor is EstadoBoleta {
  return (ESTADOS_BOLETA_VALIDOS as readonly string[]).includes(valor);
}

/** Reconstruye un Pago a partir de una fila de PostgreSQL. */
export function mapearFilaAPago(fila: FilaPagoSQL): Pago {
  if (!esEstadoPagoValido(fila.estado)) {
    throw new ErrorDominio(`Estado de pago desconocido en persistencia: ${fila.estado}`);
  }

  return Pago.reconstruir({
    id: Number(fila.id),
    reservaId: Number(fila.reserva_id),
    pasarelaId: fila.pasarela_id,
    referenciaExterna: fila.referencia_externa,
    montoCOP: Number(fila.monto_cop),
    estado: fila.estado,
    fechaRegistro: convertirAFecha(fila.fecha_registro),
  });
}

/** Reconstruye una Boleta a partir de una fila de PostgreSQL. */
export function mapearFilaABoleta(fila: FilaBoletaSQL): Boleta {
  if (!esEstadoBoletaValido(fila.estado)) {
    throw new ErrorDominio(`Estado de boleta desconocido en persistencia: ${fila.estado}`);
  }

  return Boleta.reconstruir({
    id: Number(fila.id),
    reservaId: Number(fila.reserva_id),
    codigoUnico: fila.codigo_unico,
    precioPagadoCOP: Number(fila.precio_pagado_cop),
    esTarifaPreferencial: Boolean(fila.es_tarifa_preferencial),
    estado: fila.estado,
  });
}

/** Convierte una entidad Pago en parámetros explícitos para su INSERT pendiente. */
export function mapearPagoAParametrosInsert(pago: Pago): ParametrosInsertPagoSQL {
  return {
    reservaId: pago.reservaId,
    pasarelaId: pago.pasarelaId,
    referenciaExterna: pago.referenciaExterna,
    montoCOP: pago.montoCOP,
    estado: pago.estado,
    fechaRegistro: pago.fechaRegistro,
  };
}

/** Convierte una transición persistida de Pago en parámetros explícitos de UPDATE. */
export function mapearPagoAParametrosActualizar(
  pago: Pago
): ParametrosActualizarPagoSQL {
  if (pago.id === null) {
    throw new ErrorDominio('El pago persistido no cuenta con identificador.');
  }
  if (pago.referenciaExterna === null) {
    throw new ErrorDominio('La referencia externa del pago es obligatoria para actualizarlo.');
  }

  return {
    id: pago.id,
    referenciaExterna: pago.referenciaExterna,
    estado: pago.estado,
  };
}

/** Convierte una entidad Boleta en parámetros explícitos para su INSERT. */
export function mapearBoletaAParametrosInsert(
  boleta: Boleta
): ParametrosInsertBoletaSQL {
  return {
    reservaId: boleta.reservaId,
    codigoUnico: boleta.codigoUnico,
    precioPagadoCOP: boleta.precioPagadoCOP,
    esTarifaPreferencial: boleta.esTarifaPreferencial,
    estado: boleta.estado,
  };
}
