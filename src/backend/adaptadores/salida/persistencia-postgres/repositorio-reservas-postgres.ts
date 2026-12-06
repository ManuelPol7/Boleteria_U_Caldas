import { randomBytes } from 'node:crypto';
import { Comprador } from '../../../nucleo/dominio/comprador';
import { ErrorDominio } from '../../../nucleo/dominio/errores';
import { Reserva } from '../../../nucleo/dominio/reserva';
import {
  ContextoReservaParaPago,
  DesgloseReservasLocalidad,
  RepositorioReservasParaPago,
  ReservaGuardadaResultado,
  ResumenCompradorEvento,
} from '../../../nucleo/puertos/salida/repositorio-reservas';
import { GestorTransaccionesPostgres } from './gestor-transacciones-postgres';
import {
  FilaEventoSQL,
  FilaLocalidadSQL,
  mapearFilasAEvento,
} from './mapeador-evento';
import {
  FilaCompradorSQL,
  mapearCompradorAParametrosUpsert,
  mapearFilaAComprador,
} from './mapeador-comprador';
import {
  FilaReservaSQL,
  mapearFilaAReserva,
  mapearReservaAParametrosInsert,
} from './mapeador-reserva';

interface FilaOcupacionLocalidadSQL {
  localidad_id: number;
  boletas_ocupadas: string | number;
}

interface FilaDesgloseLocalidadSQL {
  localidad_id: number;
  boletas_pagadas: string | number;
  reservas_vigentes: string | number;
  boletas_en_reservas_vigentes: string | number;
}

interface FilaConteoOcupacionSQL {
  boletas_ocupadas: string | number;
}

interface FilaResumenCompradorSQL {
  boletas_acumuladas: string | number;
  ya_uso_descuento: boolean;
}

interface FilaReservaParaBloqueoSQL {
  id: number;
  evento_id: number;
  localidad_id: number;
}

interface FilaCorreoCompradorSQL {
  correo: string;
}

const MAX_INTENTOS_CODIGO_RESERVA = 3;
const MAX_ID_ENTERO_POSTGRES = 2147483647;

function generarCodigoReservaUnico(): string {
  return `RES-${randomBytes(6).toString('hex').toUpperCase()}`;
}

function esColisionCodigoUnico(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const detalle = error as { code?: string; constraint?: string };
  return detalle.code === '23505' && (detalle.constraint?.includes('codigo') ?? false);
}

/** Adaptador PostgreSQL para ocupación de localidades y persistencia transaccional de reservas. */
export class RepositorioReservasPostgres implements RepositorioReservasParaPago {
  private readonly gestorTransacciones: GestorTransaccionesPostgres;

  public constructor(gestorTransacciones: GestorTransaccionesPostgres) {
    this.gestorTransacciones = gestorTransacciones;
  }

  public async buscarPorDocumentoYCodigo(
    documento: string,
    codigo: string
  ): Promise<Reserva | null> {
    const documentoNormalizado = typeof documento === 'string' ? documento.trim() : '';
    const codigoNormalizado = typeof codigo === 'string' ? codigo.trim().toUpperCase() : '';
    if (documentoNormalizado.length === 0 || codigoNormalizado.length === 0) {
      return null;
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaReservaSQL>(
      `SELECT
         r.id,
         r.codigo,
         r.evento_id,
         r.localidad_id,
         r.comprador_id,
         r.cantidad_boletas,
         r.valor_total_cop,
         r.descuento_aplicado_cop,
         r.fecha_creacion,
         r.expira_en,
         r.estado
       FROM reservas r
       INNER JOIN compradores c ON c.id = r.comprador_id
       WHERE c.documento = $1
         AND UPPER(r.codigo) = $2`,
      [documentoNormalizado, codigoNormalizado]
    );

    const filaReserva = resultado.rows[0];
    return filaReserva === undefined ? null : mapearFilaAReserva(filaReserva);
  }

  public async listarPorDocumentoYCorreo(
    documento: string,
    correo: string
  ): Promise<Reserva[]> {
    const documentoNormalizado = typeof documento === 'string' ? documento.trim() : '';
    const correoNormalizado = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
    if (documentoNormalizado.length === 0 || correoNormalizado.length === 0) {
      return [];
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaReservaSQL>(
      `SELECT
         r.id,
         r.codigo,
         r.evento_id,
         r.localidad_id,
         r.comprador_id,
         r.cantidad_boletas,
         r.valor_total_cop,
         r.descuento_aplicado_cop,
         r.fecha_creacion,
         r.expira_en,
         r.estado
       FROM reservas r
       INNER JOIN compradores c ON c.id = r.comprador_id
       WHERE c.documento = $1
         AND LOWER(c.correo) = $2
       ORDER BY r.fecha_creacion DESC, r.id DESC`,
      [documentoNormalizado, correoNormalizado]
    );

    return resultado.rows.map((fila) => mapearFilaAReserva(fila));
  }

  public async buscarReservaPorCodigoParaPago(codigo: string): Promise<Reserva | null> {
    const contexto = await this.buscarContextoReservaPorCodigoParaPago(codigo);
    return contexto === null ? null : contexto.reserva;
  }

  public async buscarContextoReservaPorCodigoParaPago(
    codigo: string
  ): Promise<ContextoReservaParaPago | null> {
    if (!this.gestorTransacciones.estaEnTransaccion()) {
      throw new Error(
        'La búsqueda con bloqueo de fila (FOR UPDATE) requiere una transacción activa.'
      );
    }
    if (typeof codigo !== 'string' || codigo.trim().length === 0) {
      return null;
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultadoReferencia = await ejecutor.query<FilaReservaParaBloqueoSQL>(
      `SELECT id, evento_id, localidad_id
       FROM reservas
       WHERE codigo = $1`,
      [codigo]
    );
    const filaReferencia = resultadoReferencia.rows[0];
    if (filaReferencia === undefined) {
      return null;
    }

    return this.bloquearContextoReservaPorReferencia(filaReferencia);
  }

  public async buscarContextoReservaPorIdParaConfirmacion(
    reservaId: number
  ): Promise<ContextoReservaParaPago | null> {
    if (!this.gestorTransacciones.estaEnTransaccion()) {
      throw new Error(
        'La búsqueda con bloqueo de fila (FOR UPDATE) requiere una transacción activa.'
      );
    }
    if (!Number.isInteger(reservaId) || reservaId <= 0) {
      return null;
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultadoReferencia = await ejecutor.query<FilaReservaParaBloqueoSQL>(
      `SELECT id, evento_id, localidad_id
       FROM reservas
       WHERE id = $1`,
      [reservaId]
    );
    const filaReferencia = resultadoReferencia.rows[0];
    if (filaReferencia === undefined) {
      return null;
    }

    return this.bloquearContextoReservaPorReferencia(filaReferencia);
  }

  public async consultarResumenCompradorExcluyendoReserva(
    reservaId: number,
    ahora: Date
  ): Promise<ResumenCompradorEvento> {
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<{
      boletas_acumuladas: string | number;
      ya_uso_descuento: boolean;
    }>(
      `SELECT
         COALESCE(SUM(r.cantidad_boletas), 0) AS boletas_acumuladas,
         COALESCE(BOOL_OR(r.descuento_aplicado_cop > 0), FALSE) AS ya_uso_descuento
       FROM reservas objetivo
       JOIN reservas r
         ON r.evento_id = objetivo.evento_id
        AND r.comprador_id = objetivo.comprador_id
       WHERE objetivo.id = $1
         AND r.id <> objetivo.id
         AND (
           r.estado = 'pagada'
           OR (r.estado = 'vigente' AND r.expira_en > $2)
         )`,
      [reservaId, ahora]
    );

    const fila = resultado.rows[0];
    return {
      boletasAcumuladas: Number(fila?.boletas_acumuladas ?? 0),
      yaUsoDescuento: Boolean(fila?.ya_uso_descuento ?? false),
    };
  }

  private async bloquearContextoReservaPorReferencia(
    filaReferencia: FilaReservaParaBloqueoSQL
  ): Promise<ContextoReservaParaPago | null> {
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();

    const resultadoEvento = await ejecutor.query<FilaEventoSQL>(
      `SELECT id, nombre, fecha, hora_inicio, lugar, estado
       FROM eventos
       WHERE id = $1
       FOR UPDATE`,
      [filaReferencia.evento_id]
    );
    const filaEvento = resultadoEvento.rows[0];
    if (filaEvento === undefined) {
      return null;
    }

    const resultadoLocalidades = await ejecutor.query<FilaLocalidadSQL>(
      `SELECT id, evento_id, nombre, aforo, precio_cop
       FROM localidades
       WHERE evento_id = $1
       ORDER BY id ASC
       FOR UPDATE`,
      [filaReferencia.evento_id]
    );

    const resultadoReserva = await ejecutor.query<FilaReservaSQL>(
      `SELECT
         id,
         codigo,
         evento_id,
         localidad_id,
         comprador_id,
         cantidad_boletas,
         valor_total_cop,
         descuento_aplicado_cop,
         fecha_creacion,
         expira_en,
         estado
       FROM reservas
       WHERE id = $1
       FOR UPDATE`,
      [filaReferencia.id]
    );

    const filaReserva = resultadoReserva.rows[0];
    if (filaReserva === undefined) {
      return null;
    }

    return {
      evento: mapearFilasAEvento(filaEvento, resultadoLocalidades.rows),
      reserva: mapearFilaAReserva(filaReserva),
    };
  }

  public async actualizarEstadoReserva(reserva: Reserva): Promise<Reserva> {
    if (reserva.id === null) {
      throw new ErrorDominio('La reserva que se actualizará no cuenta con identificador persistido.');
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaReservaSQL>(
      `UPDATE reservas
       SET estado = $1
       WHERE id = $2
       RETURNING
         id,
         codigo,
         evento_id,
         localidad_id,
         comprador_id,
         cantidad_boletas,
         valor_total_cop,
         descuento_aplicado_cop,
         fecha_creacion,
         expira_en,
         estado`,
      [reserva.estado, reserva.id]
    );

    const filaReserva = resultado.rows[0];
    if (filaReserva === undefined) {
      throw new Error('No fue posible actualizar la reserva porque no existe en PostgreSQL.');
    }
    return mapearFilaAReserva(filaReserva);
  }

  public async obtenerReservasActivasPorEvento(eventoId: number): Promise<Reserva[]> {
    if (!this.gestorTransacciones.estaEnTransaccion()) {
      throw new Error('La búsqueda de reservas para cancelar requiere una transacción activa.');
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaReservaSQL>(
      `SELECT
         id,
         codigo,
         evento_id,
         localidad_id,
         comprador_id,
         cantidad_boletas,
         valor_total_cop,
         descuento_aplicado_cop,
         fecha_creacion,
         expira_en,
         estado
       FROM reservas
       WHERE evento_id = $1
         AND estado IN ('vigente', 'pagada')
       ORDER BY id ASC
       FOR UPDATE`,
      [eventoId]
    );

    return resultado.rows.map((fila) => mapearFilaAReserva(fila));
  }

  public async cancelarReservasMasivamente(reservaIds: readonly number[]): Promise<number> {
    if (!this.gestorTransacciones.estaEnTransaccion()) {
      throw new Error('La cancelación masiva de reservas requiere una transacción activa.');
    }
    if (reservaIds.length === 0) {
      return 0;
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query(
      `UPDATE reservas
       SET estado = 'cancelada'
       WHERE id = ANY($1::int[])
         AND estado IN ('vigente', 'pagada')`,
      [[...reservaIds]]
    );

    return resultado.rowCount ?? 0;
  }

  public async obtenerCorreoCompradorPorReserva(reservaId: number): Promise<string | null> {
    if (!Number.isInteger(reservaId) || reservaId <= 0 || reservaId > MAX_ID_ENTERO_POSTGRES) {
      return null;
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaCorreoCompradorSQL>(
      `SELECT c.correo
       FROM reservas r
       INNER JOIN compradores c ON c.id = r.comprador_id
       WHERE r.id = $1`,
      [reservaId]
    );
    const fila = resultado.rows[0];
    return fila === undefined ? null : fila.correo;
  }

  public async contarBoletasOcupadasPorLocalidades(
    localidadIds: readonly number[],
    ahora: Date
  ): Promise<Map<number, number>> {
    const ocupacion = new Map<number, number>();
    if (localidadIds.length === 0) {
      return ocupacion;
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaOcupacionLocalidadSQL>(
      `SELECT localidad_id, COALESCE(SUM(cantidad_boletas), 0) AS boletas_ocupadas
       FROM reservas
       WHERE localidad_id = ANY($1::int[])
         AND (estado = 'pagada' OR (estado = 'vigente' AND expira_en > $2))
       GROUP BY localidad_id`,
      [[...localidadIds], ahora]
    );

    for (const fila of resultado.rows) {
      ocupacion.set(Number(fila.localidad_id), Number(fila.boletas_ocupadas));
    }

    return ocupacion;
  }

  public async contarDesgloseReservasPorLocalidades(
    localidadIds: readonly number[],
    ahora: Date
  ): Promise<Map<number, DesgloseReservasLocalidad>> {
    const desglose = new Map<number, DesgloseReservasLocalidad>();
    if (localidadIds.length === 0) {
      return desglose;
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaDesgloseLocalidadSQL>(
      `SELECT
         localidad_id,
         COALESCE(SUM(cantidad_boletas) FILTER (WHERE estado = 'pagada'), 0)
           AS boletas_pagadas,
         COUNT(*) FILTER (WHERE estado = 'vigente' AND expira_en > $2)
           AS reservas_vigentes,
         COALESCE(
           SUM(cantidad_boletas) FILTER (WHERE estado = 'vigente' AND expira_en > $2),
           0
         ) AS boletas_en_reservas_vigentes
       FROM reservas
       WHERE localidad_id = ANY($1::int[])
       GROUP BY localidad_id`,
      [[...localidadIds], ahora]
    );

    for (const fila of resultado.rows) {
      desglose.set(Number(fila.localidad_id), {
        boletasPagadas: Number(fila.boletas_pagadas),
        reservasVigentes: Number(fila.reservas_vigentes),
        boletasEnReservasVigentes: Number(fila.boletas_en_reservas_vigentes),
      });
    }

    return desglose;
  }

  public async vencerReservasExpiradasPorEvento(eventoId: number, ahora: Date): Promise<number> {
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query(
      `UPDATE reservas
       SET estado = 'vencida'
       WHERE evento_id = $1
         AND estado = 'vigente'
         AND expira_en <= $2`,
      [eventoId, ahora]
    );

    return resultado.rowCount ?? 0;
  }

  public async contarBoletasOcupadasEnLocalidad(
    localidadId: number,
    ahora: Date
  ): Promise<number> {
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaConteoOcupacionSQL>(
      `SELECT COALESCE(SUM(cantidad_boletas), 0) AS boletas_ocupadas
       FROM reservas
       WHERE localidad_id = $1
         AND (estado = 'pagada' OR (estado = 'vigente' AND expira_en > $2))`,
      [localidadId, ahora]
    );

    const fila = resultado.rows[0];
    return fila === undefined ? 0 : Number(fila.boletas_ocupadas);
  }

  public async consultarResumenCompradorEnEvento(
    eventoId: number,
    documento: string,
    ahora: Date
  ): Promise<ResumenCompradorEvento> {
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const resultado = await ejecutor.query<FilaResumenCompradorSQL>(
      `SELECT
         COALESCE(SUM(r.cantidad_boletas), 0) AS boletas_acumuladas,
         COALESCE(BOOL_OR(r.descuento_aplicado_cop > 0), FALSE) AS ya_uso_descuento
       FROM reservas r
       INNER JOIN compradores c ON c.id = r.comprador_id
       WHERE r.evento_id = $1
         AND c.documento = $2
         AND (r.estado = 'pagada' OR (r.estado = 'vigente' AND r.expira_en > $3))`,
      [eventoId, documento, ahora]
    );

    const fila = resultado.rows[0];
    return {
      boletasAcumuladas: fila === undefined ? 0 : Number(fila.boletas_acumuladas),
      yaUsoDescuento: fila === undefined ? false : Boolean(fila.ya_uso_descuento),
    };
  }

  public async guardarCompradorYReserva(
    comprador: Comprador,
    reserva: Reserva
  ): Promise<ReservaGuardadaResultado> {
    if (!this.gestorTransacciones.estaEnTransaccion()) {
      throw new Error('El registro de comprador y reserva requiere una transacción activa.');
    }

    const ejecutor = this.gestorTransacciones.obtenerEjecutor();
    const paramsComprador = mapearCompradorAParametrosUpsert(comprador);

    const resultadoComprador = await ejecutor.query<FilaCompradorSQL>(
      `INSERT INTO compradores (documento, correo, celular, tipo_publico, consentimiento_datos)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (documento) DO UPDATE
         SET correo = EXCLUDED.correo,
             celular = EXCLUDED.celular,
             tipo_publico = EXCLUDED.tipo_publico,
             consentimiento_datos = EXCLUDED.consentimiento_datos
       RETURNING id, documento, correo, celular, tipo_publico, consentimiento_datos`,
      [
        paramsComprador.documento,
        paramsComprador.correo,
        paramsComprador.celular,
        paramsComprador.tipoPublico,
        paramsComprador.consentimientoDatos,
      ]
    );

    const filaComprador = resultadoComprador.rows[0];
    if (filaComprador === undefined) {
      throw new Error('No fue posible obtener la fila persistida del comprador en PostgreSQL.');
    }
    const compradorPersistido = mapearFilaAComprador(filaComprador);
    if (compradorPersistido.id === null) {
      throw new Error('El comprador persistido no cuenta con identificador asignado.');
    }

    let filaReservaGuardada: FilaReservaSQL | undefined;
    for (let intento = 1; intento <= MAX_INTENTOS_CODIGO_RESERVA; intento += 1) {
      const codigo = generarCodigoReservaUnico();
      const paramsReserva = mapearReservaAParametrosInsert(
        reserva,
        compradorPersistido.id,
        codigo
      );

      await ejecutor.query('SAVEPOINT sp_insert_reserva');
      try {
        const resultadoReserva = await ejecutor.query<FilaReservaSQL>(
          `INSERT INTO reservas (
             codigo,
             evento_id,
             localidad_id,
             comprador_id,
             cantidad_boletas,
             valor_total_cop,
             descuento_aplicado_cop,
             fecha_creacion,
             expira_en,
             estado
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING
             id,
             codigo,
             evento_id,
             localidad_id,
             comprador_id,
             cantidad_boletas,
             valor_total_cop,
             descuento_aplicado_cop,
             fecha_creacion,
             expira_en,
             estado`,
          [
            paramsReserva.codigo,
            paramsReserva.eventoId,
            paramsReserva.localidadId,
            paramsReserva.compradorId,
            paramsReserva.cantidadBoletas,
            paramsReserva.valorTotalCOP,
            paramsReserva.descuentoAplicadoCOP,
            paramsReserva.fechaCreacion,
            paramsReserva.expiraEn,
            paramsReserva.estado,
          ]
        );
        await ejecutor.query('RELEASE SAVEPOINT sp_insert_reserva');
        filaReservaGuardada = resultadoReserva.rows[0];
        break;
      } catch (error: unknown) {
        await ejecutor.query('ROLLBACK TO SAVEPOINT sp_insert_reserva');
        await ejecutor.query('RELEASE SAVEPOINT sp_insert_reserva');
        if (!esColisionCodigoUnico(error) || intento === MAX_INTENTOS_CODIGO_RESERVA) {
          throw error;
        }
      }
    }

    if (filaReservaGuardada === undefined) {
      throw new Error('No fue posible obtener la fila insertada de la reserva en PostgreSQL.');
    }

    return {
      comprador: compradorPersistido,
      reserva: mapearFilaAReserva(filaReservaGuardada),
    };
  }
}
