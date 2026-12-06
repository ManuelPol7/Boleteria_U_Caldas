import { Boleta } from '../../../nucleo/dominio/boleta';
import { Pago } from '../../../nucleo/dominio/pago';
import {
  ConsultaPagosYBoletasParaCancelacion,
  PagoConReserva,
  RepositorioPagosYBoletas,
  ResultadoPagoYBoletasGuardados,
} from '../../../nucleo/puertos/salida/repositorio-pagos-y-boletas';
import { GestorTransaccionesPostgres } from './gestor-transacciones-postgres';
import {
  FilaBoletaSQL,
  FilaPagoSQL,
  mapearBoletaAParametrosInsert,
  mapearFilaABoleta,
  mapearFilaAPago,
  mapearPagoAParametrosActualizar,
  mapearPagoAParametrosInsert,
  mapearParametrosBusquedaPagoPorReferencia,
} from './mapeador-pago-boleta';

interface FilaReservaParaBloqueoSQL {
  id: number;
  evento_id: number;
  localidad_id: number;
}

interface FilaIdSQL {
  id: number;
}

const COLUMNAS_PAGO = `
  id,
  reserva_id,
  pasarela_id,
  referencia_externa,
  monto_cop,
  estado,
  fecha_registro`;

const COLUMNAS_BOLETA = `
  id,
  reserva_id,
  codigo_unico,
  precio_pagado_cop,
  es_tarifa_preferencial,
  estado`;

/** Adaptador PostgreSQL transaccional para pagos y boletas. */
export class RepositorioPagosYBoletasPostgres
  implements RepositorioPagosYBoletas, ConsultaPagosYBoletasParaCancelacion
{
  private readonly gestorTransacciones: GestorTransaccionesPostgres;

  public constructor(gestorTransacciones: GestorTransaccionesPostgres) {
    this.gestorTransacciones = gestorTransacciones;
  }

  public async listarPagosPorReservas(reservaIds: readonly number[]): Promise<Pago[]> {
    if (reservaIds.length === 0) {
      return [];
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaPagoSQL>(
      `SELECT ${COLUMNAS_PAGO}
       FROM pagos
       WHERE reserva_id = ANY($1::int[])
       ORDER BY reserva_id ASC, fecha_registro ASC, id ASC`,
      [[...reservaIds]]
    );

    return resultado.rows.map((fila) => mapearFilaAPago(fila));
  }

  public async listarBoletasPorReservas(reservaIds: readonly number[]): Promise<Boleta[]> {
    if (reservaIds.length === 0) {
      return [];
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaBoletaSQL>(
      `SELECT ${COLUMNAS_BOLETA}
       FROM boletas
       WHERE reserva_id = ANY($1::int[])
       ORDER BY reserva_id ASC, id ASC`,
      [[...reservaIds]]
    );

    return resultado.rows.map((fila) => mapearFilaABoleta(fila));
  }

  public async listarPagosPorReservaParaActualizar(reservaId: number): Promise<Pago[]> {
    this.exigirTransaccion('El bloqueo de pagos requiere una transacción activa.');
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaPagoSQL>(
      `SELECT ${COLUMNAS_PAGO}
       FROM pagos
       WHERE reserva_id = $1
       ORDER BY id ASC
       FOR UPDATE`,
      [reservaId]
    );

    return resultado.rows.map((fila) => mapearFilaAPago(fila));
  }

  public async guardarPagoPendiente(pago: Pago): Promise<Pago> {
    this.exigirTransaccion('El registro de un pago pendiente requiere una transacción activa.');
    if (pago.estado !== 'pendiente' || pago.id !== null) {
      throw new Error('Solo se puede insertar un pago nuevo en estado pendiente.');
    }

    const parametros = mapearPagoAParametrosInsert(pago);
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaPagoSQL>(
      `INSERT INTO pagos (
         reserva_id,
         pasarela_id,
         referencia_externa,
         monto_cop,
         estado,
         fecha_registro
       )
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${COLUMNAS_PAGO}`,
      [
        parametros.reservaId,
        parametros.pasarelaId,
        parametros.referenciaExterna,
        parametros.montoCOP,
        parametros.estado,
        parametros.fechaRegistro,
      ]
    );

    const fila = resultado.rows[0];
    if (fila === undefined) {
      throw new Error('No fue posible obtener el pago pendiente insertado en PostgreSQL.');
    }
    return mapearFilaAPago(fila);
  }

  public async actualizarReferenciaPagoPendiente(pago: Pago): Promise<Pago> {
    if (pago.estado !== 'pendiente') {
      throw new Error('Solo se puede actualizar la referencia de un pago pendiente.');
    }
    return this.actualizarPago(pago);
  }

  public async actualizarPagoRechazado(pago: Pago): Promise<Pago> {
    if (pago.estado !== 'rechazado') {
      throw new Error('Solo se puede registrar como rechazado un pago rechazado.');
    }
    return this.actualizarPago(pago);
  }

  public async guardarPagoAprobadoYBoletas(
    pago: Pago,
    boletas: readonly Boleta[]
  ): Promise<ResultadoPagoYBoletasGuardados> {
    this.exigirTransaccion('La aprobación y emisión de boletas requiere una transacción activa.');
    if (pago.estado !== 'aprobado') {
      throw new Error('Solo se pueden guardar boletas junto con un pago aprobado.');
    }
    if (pago.id === null) {
      throw new Error('El pago aprobado no cuenta con identificador persistido.');
    }
    if (boletas.some((boleta) => boleta.reservaId !== pago.reservaId)) {
      throw new Error('Las boletas deben pertenecer a la reserva del pago aprobado.');
    }

    await this.bloquearCadenaReservaYPago(pago);
    const pagoPersistido = await this.actualizarPago(pago);
    await this.marcarReservaComoPagada(pago.reservaId);

    const boletasGuardadas: Boleta[] = [];
    for (const boleta of boletas) {
      const parametros = mapearBoletaAParametrosInsert(boleta);
      const ejecutor = this.gestorTransacciones.obtenerEjecutor();
      const resultado = await ejecutor.query<FilaBoletaSQL>(
        `INSERT INTO boletas (
           reserva_id,
           codigo_unico,
           precio_pagado_cop,
           es_tarifa_preferencial,
           estado
         )
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ${COLUMNAS_BOLETA}`,
        [
          parametros.reservaId,
          parametros.codigoUnico,
          parametros.precioPagadoCOP,
          parametros.esTarifaPreferencial,
          parametros.estado,
        ]
      );

      const fila = resultado.rows[0];
      if (fila === undefined) {
        throw new Error('No fue posible obtener una boleta insertada en PostgreSQL.');
      }
      boletasGuardadas.push(mapearFilaABoleta(fila));
    }

    return { pago: pagoPersistido, boletas: boletasGuardadas };
  }

  public async listarBoletasPorReserva(reservaId: number): Promise<Boleta[]> {
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaBoletaSQL>(
      `SELECT ${COLUMNAS_BOLETA}
       FROM boletas
       WHERE reserva_id = $1
       ORDER BY id ASC`,
      [reservaId]
    );

    return resultado.rows.map((fila) => mapearFilaABoleta(fila));
  }

  public async obtenerPagosAprobadosPorReservas(
    reservaIds: readonly number[]
  ): Promise<PagoConReserva[]> {
    this.exigirTransaccion('La consulta de pagos para cancelación requiere una transacción activa.');
    if (reservaIds.length === 0) {
      return [];
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<{
      pago_id: number;
      reserva_id: number;
      monto_cop: number;
      pasarela_id: string;
      referencia_externa: string | null;
    }>(
      `SELECT
         id AS pago_id,
         reserva_id,
         monto_cop,
         pasarela_id,
         referencia_externa
       FROM pagos
       WHERE reserva_id = ANY($1::int[])
         AND estado = 'aprobado'
       ORDER BY reserva_id ASC, id ASC
       FOR UPDATE`,
      [[...reservaIds]]
    );

    return resultado.rows.map((fila) => ({
      pagoId: Number(fila.pago_id),
      reservaId: Number(fila.reserva_id),
      montoCOP: Number(fila.monto_cop),
      pasarelaId: fila.pasarela_id,
      referenciaExterna: fila.referencia_externa,
    }));
  }

  public async obtenerBoletasEmitidasPorReservas(
    reservaIds: readonly number[]
  ): Promise<Boleta[]> {
    this.exigirTransaccion('La consulta de boletas para cancelación requiere una transacción activa.');
    if (reservaIds.length === 0) {
      return [];
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaBoletaSQL>(
      `SELECT ${COLUMNAS_BOLETA}
       FROM boletas
       WHERE reserva_id = ANY($1::int[])
         AND estado = 'emitida'
       ORDER BY reserva_id ASC, id ASC
       FOR UPDATE`,
      [[...reservaIds]]
    );

    return resultado.rows.map((fila) => mapearFilaABoleta(fila));
  }

  public async marcarPagosComoReembolsados(pagoIds: readonly number[]): Promise<number> {
    this.exigirTransaccion('La actualización de pagos para cancelación requiere una transacción activa.');
    if (pagoIds.length === 0) {
      return 0;
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query(
      `UPDATE pagos
       SET estado = 'reembolsado'
       WHERE id = ANY($1::int[])
         AND estado = 'aprobado'`,
      [[...pagoIds]]
    );

    return resultado.rowCount ?? 0;
  }

  public async anularBoletasPorReservas(reservaIds: readonly number[]): Promise<number> {
    this.exigirTransaccion('La actualización de boletas para cancelación requiere una transacción activa.');
    if (reservaIds.length === 0) {
      return 0;
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query(
      `UPDATE boletas
       SET estado = 'anulada'
       WHERE reserva_id = ANY($1::int[])
         AND estado = 'emitida'`,
      [[...reservaIds]]
    );

    return resultado.rowCount ?? 0;
  }

  public async buscarPagoPorPasarelaYReferencia(
    pasarelaId: string,
    referenciaExterna: string
  ): Promise<Pago | null> {
    const parametros = mapearParametrosBusquedaPagoPorReferencia(pasarelaId, referenciaExterna);
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaPagoSQL>(
      `SELECT ${COLUMNAS_PAGO}
       FROM pagos
       WHERE pasarela_id = $1
         AND referencia_externa = $2`,
      [parametros.pasarelaId, parametros.referenciaExterna]
    );

    const fila = resultado.rows[0];
    return fila === undefined ? null : mapearFilaAPago(fila);
  }

  public async buscarPagoPorPasarelaYReferenciaParaActualizar(
    pasarelaId: string,
    referenciaExterna: string
  ): Promise<Pago | null> {
    if (!this.gestorTransacciones.estaEnTransaccion()) {
      throw new Error(
        'La búsqueda de pago con bloqueo de fila (FOR UPDATE) requiere una transacción activa.'
      );
    }

    const parametros = mapearParametrosBusquedaPagoPorReferencia(pasarelaId, referenciaExterna);
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaPagoSQL>(
      `SELECT ${COLUMNAS_PAGO}
       FROM pagos
       WHERE pasarela_id = $1
         AND referencia_externa = $2
       FOR UPDATE`,
      [parametros.pasarelaId, parametros.referenciaExterna]
    );

    const fila = resultado.rows[0];
    return fila === undefined ? null : mapearFilaAPago(fila);
  }

  public async actualizarPagoReembolsado(pago: Pago): Promise<Pago> {
    return this.actualizarPago(pago);
  }

  private async actualizarPago(pago: Pago): Promise<Pago> {
    const parametros = mapearPagoAParametrosActualizar(pago);
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaPagoSQL>(
      `UPDATE pagos
       SET referencia_externa = $1,
           estado = $2
       WHERE id = $3
         AND estado = 'pendiente'
       RETURNING ${COLUMNAS_PAGO}`,
      [parametros.referenciaExterna, parametros.estado, parametros.id]
    );

    const fila = resultado.rows[0];
    if (fila === undefined) {
      throw new Error('No fue posible actualizar el pago porque no existe en PostgreSQL.');
    }
    return mapearFilaAPago(fila);
  }

  private async bloquearCadenaReservaYPago(pago: Pago): Promise<void> {
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultadoReserva = await ejecutor.query<FilaReservaParaBloqueoSQL>(
      `SELECT id, evento_id, localidad_id
       FROM reservas
       WHERE id = $1`,
      [pago.reservaId]
    );
    const filaReserva = resultadoReserva.rows[0];
    if (filaReserva === undefined) {
      throw new Error('No fue posible encontrar la reserva del pago en PostgreSQL.');
    }

    const resultadoEvento = await ejecutor.query<FilaIdSQL>(
      `SELECT id
       FROM eventos
       WHERE id = $1
       FOR UPDATE`,
      [filaReserva.evento_id]
    );
    if (resultadoEvento.rows[0] === undefined) {
      throw new Error('No fue posible bloquear el evento asociado al pago.');
    }

    await ejecutor.query<FilaIdSQL>(
      `SELECT id
       FROM localidades
       WHERE evento_id = $1
       ORDER BY id ASC
       FOR UPDATE`,
      [filaReserva.evento_id]
    );

    const reservaBloqueada = await ejecutor.query<FilaIdSQL>(
      `SELECT id
       FROM reservas
       WHERE id = $1
       FOR UPDATE`,
      [pago.reservaId]
    );
    if (reservaBloqueada.rows[0] === undefined) {
      throw new Error('No fue posible bloquear la reserva asociada al pago.');
    }

    const pagoBloqueado = await ejecutor.query<FilaIdSQL>(
      `SELECT id
       FROM pagos
       WHERE id = $1 AND reserva_id = $2
       FOR UPDATE`,
      [pago.id, pago.reservaId]
    );
    if (pagoBloqueado.rows[0] === undefined) {
      throw new Error('No fue posible bloquear el pago pendiente en PostgreSQL.');
    }
  }

  private async marcarReservaComoPagada(reservaId: number): Promise<void> {
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaIdSQL>(
      `UPDATE reservas
       SET estado = 'pagada'
       WHERE id = $1
       RETURNING id`,
      [reservaId]
    );
    if (resultado.rows[0] === undefined) {
      throw new Error('No fue posible marcar como pagada la reserva en PostgreSQL.');
    }
  }

  private exigirTransaccion(mensaje: string): void {
    if (!this.gestorTransacciones.estaEnTransaccion()) {
      throw new Error(mensaje);
    }
  }
}
