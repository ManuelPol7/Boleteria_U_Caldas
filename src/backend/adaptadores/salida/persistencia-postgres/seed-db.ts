import { Pool, PoolClient } from 'pg';
import { TipoPublico } from '../../../nucleo/dominio/comprador';
import { AdaptadorGeneradorBoletaQR } from '../qr/adaptador-generador-boleta-qr';
import { AdaptadorSIASimulado } from '../sia/adaptador-sia-simulado';

/**
 * Sembrador reproducible de datos de demostración (RT-08, ADR-004, SOP-01).
 * Es idempotente: vacía las tablas con TRUNCATE ... RESTART IDENTITY dentro de una
 * única transacción y vuelve a insertar siempre el mismo conjunto de datos.
 */

interface FilaIdentificador {
  id: number;
}

type EstadoEventoSemilla = 'borrador' | 'publicado' | 'cancelado';
type EstadoReservaSemilla = 'vigente' | 'pagada' | 'vencida' | 'cancelada';
type EstadoPagoSemilla = 'aprobado' | 'reembolsado';
type PasarelaSemilla = 'pasarela_a' | 'pasarela_b';

interface EventoSemilla {
  readonly nombre: string;
  readonly fecha: string;
  readonly horaInicio: string;
  readonly lugar: string;
  readonly estado: EstadoEventoSemilla;
  readonly localidades: readonly {
    readonly nombre: string;
    readonly aforo: number;
    readonly precioCOP: number;
  }[];
}

interface EventoSembrado {
  readonly eventoId: number;
  readonly localidades: ReadonlyMap<string, { id: number; precioCOP: number }>;
}

interface CompradorSemilla {
  readonly documento: string;
  readonly correo: string;
  readonly celular: string;
}

interface CompradorSembrado {
  readonly id: number;
  readonly documento: string;
  readonly tipoPublico: TipoPublico;
}

interface PagoSemilla {
  readonly pasarelaId: PasarelaSemilla;
  readonly referenciaExterna: string;
  readonly estado: EstadoPagoSemilla;
}

interface ReservaSemilla {
  readonly codigo: string;
  readonly evento: EventoSembrado;
  readonly nombreLocalidad: string;
  readonly comprador: CompradorSembrado;
  readonly cantidadBoletas: number;
  readonly fechaCreacion: string;
  readonly estado: EstadoReservaSemilla;
  readonly pago?: PagoSemilla;
}

const MINUTOS_VIGENCIA_RESERVA = 10;
const MINUTOS_REGISTRO_PAGO = 2;

const PORCENTAJE_DESCUENTO: Readonly<Record<TipoPublico, number>> = {
  ESTUDIANTE: 0.5,
  EGRESADO: 0.3,
  AMBOS: 0.5,
  EXTERNO: 0,
};

const sia = new AdaptadorSIASimulado();
const generadorCodigo = new AdaptadorGeneradorBoletaQR();

function sumarMinutos(instante: string, minutos: number): Date {
  return new Date(new Date(instante).getTime() + minutos * 60_000);
}

async function vaciarTablas(cliente: PoolClient): Promise<void> {
  await cliente.query(
    `TRUNCATE TABLE boletas, pagos, reservas, compradores, localidades, eventos
     RESTART IDENTITY CASCADE`
  );
}

async function insertarEvento(cliente: PoolClient, evento: EventoSemilla): Promise<EventoSembrado> {
  const resultadoEvento = await cliente.query<FilaIdentificador>(
    `INSERT INTO eventos (nombre, fecha, hora_inicio, lugar, estado)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [evento.nombre, evento.fecha, evento.horaInicio, evento.lugar, evento.estado]
  );
  const eventoId = resultadoEvento.rows[0]?.id;
  if (eventoId === undefined) {
    throw new Error(`No se pudo sembrar el evento "${evento.nombre}".`);
  }

  const localidades = new Map<string, { id: number; precioCOP: number }>();
  for (const localidad of evento.localidades) {
    const resultadoLocalidad = await cliente.query<FilaIdentificador>(
      `INSERT INTO localidades (evento_id, nombre, aforo, precio_cop)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [eventoId, localidad.nombre, localidad.aforo, localidad.precioCOP]
    );
    const localidadId = resultadoLocalidad.rows[0]?.id;
    if (localidadId === undefined) {
      throw new Error(
        `No se pudo sembrar la localidad "${localidad.nombre}" del evento "${evento.nombre}".`
      );
    }
    localidades.set(localidad.nombre, { id: localidadId, precioCOP: localidad.precioCOP });
  }

  return { eventoId, localidades };
}

/** El tipo de público se obtiene del SIA simulado para que la base sea coherente con EAC-05. */
async function insertarComprador(
  cliente: PoolClient,
  datos: CompradorSemilla
): Promise<CompradorSembrado> {
  const tipoPublico = await sia.consultarVinculoPorDocumento(datos.documento);
  const resultado = await cliente.query<FilaIdentificador>(
    `INSERT INTO compradores
       (documento, correo, celular, tipo_publico, consentimiento_datos)
     VALUES ($1, $2, $3, $4, TRUE)
     RETURNING id`,
    [datos.documento, datos.correo, datos.celular, tipoPublico]
  );
  const compradorId = resultado.rows[0]?.id;
  if (compradorId === undefined) {
    throw new Error(`No se pudo sembrar el comprador "${datos.documento}".`);
  }
  return { id: compradorId, documento: datos.documento, tipoPublico };
}

/** Descuento sobre máximo 1 boleta por reserva (RN-02), redondeado a pesos enteros. */
function calcularDescuentoCOP(tipoPublico: TipoPublico, precioCOP: number): number {
  return Math.round(precioCOP * PORCENTAJE_DESCUENTO[tipoPublico]);
}

async function insertarReserva(cliente: PoolClient, datos: ReservaSemilla): Promise<void> {
  const localidad = datos.evento.localidades.get(datos.nombreLocalidad);
  if (localidad === undefined) {
    throw new Error(`Localidad "${datos.nombreLocalidad}" inexistente para ${datos.codigo}.`);
  }

  const descuentoCOP = calcularDescuentoCOP(datos.comprador.tipoPublico, localidad.precioCOP);
  const valorTotalCOP = datos.cantidadBoletas * localidad.precioCOP - descuentoCOP;
  const expiraEn = sumarMinutos(datos.fechaCreacion, MINUTOS_VIGENCIA_RESERVA);

  const resultado = await cliente.query<FilaIdentificador>(
    `INSERT INTO reservas
       (codigo, evento_id, localidad_id, comprador_id, cantidad_boletas,
        valor_total_cop, descuento_aplicado_cop, fecha_creacion, expira_en, estado)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id`,
    [
      datos.codigo,
      datos.evento.eventoId,
      localidad.id,
      datos.comprador.id,
      datos.cantidadBoletas,
      valorTotalCOP,
      descuentoCOP,
      datos.fechaCreacion,
      expiraEn,
      datos.estado,
    ]
  );
  const reservaId = resultado.rows[0]?.id;
  if (reservaId === undefined) {
    throw new Error(`No se pudo sembrar la reserva "${datos.codigo}".`);
  }

  if (datos.pago === undefined) {
    return;
  }

  await cliente.query(
    `INSERT INTO pagos
       (reserva_id, pasarela_id, referencia_externa, monto_cop, estado, fecha_registro)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      reservaId,
      datos.pago.pasarelaId,
      datos.pago.referenciaExterna,
      valorTotalCOP,
      datos.pago.estado,
      sumarMinutos(datos.fechaCreacion, MINUTOS_REGISTRO_PAGO),
    ]
  );

  const estadoBoleta = datos.pago.estado === 'aprobado' ? 'emitida' : 'anulada';
  for (let indice = 0; indice < datos.cantidadBoletas; indice += 1) {
    const esTarifaPreferencial = indice === 0 && descuentoCOP > 0;
    await cliente.query(
      `INSERT INTO boletas
         (reserva_id, codigo_unico, precio_pagado_cop, es_tarifa_preferencial, estado)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        reservaId,
        generadorCodigo.generarCodigoUnicoBoleta(),
        esTarifaPreferencial ? localidad.precioCOP - descuentoCOP : localidad.precioCOP,
        esTarifaPreferencial,
        estadoBoleta,
      ]
    );
  }
}

async function sembrarEventos(cliente: PoolClient) {
  await insertarEvento(cliente, {
    nombre: 'Conferencia de Patrimonio Cultural',
    fecha: '2026-12-22',
    horaInicio: '18:00',
    lugar: 'Auditorio Tulio Gomez Estrada',
    estado: 'borrador',
    localidades: [{ nombre: 'General', aforo: 120, precioCOP: 10000 }],
  });

  const concierto = await insertarEvento(cliente, {
    nombre: 'Concierto Sinfonico U. de Caldas',
    fecha: '2026-12-15',
    horaInicio: '19:00',
    lugar: 'Teatro 8 de Junio',
    estado: 'publicado',
    localidades: [
      { nombre: 'Platea', aforo: 100, precioCOP: 30000 },
      { nombre: 'General', aforo: 250, precioCOP: 15000 },
    ],
  });

  const festival = await insertarEvento(cliente, {
    nombre: 'Festival de Jazz',
    fecha: '2026-12-18',
    horaInicio: '20:00',
    lugar: 'Plaza Principal',
    estado: 'cancelado',
    localidades: [{ nombre: 'Unica', aforo: 300, precioCOP: 20000 }],
  });

  await insertarEvento(cliente, {
    nombre: 'Recital de Cuerdas',
    fecha: '2026-12-18',
    horaInicio: '19:00',
    lugar: 'Sala Carlos Pinzon',
    estado: 'borrador',
    localidades: [{ nombre: 'General', aforo: 40, precioCOP: 10000 }],
  });

  await insertarEvento(cliente, {
    nombre: 'Recital de Piano',
    fecha: '2026-12-18',
    horaInicio: '19:00',
    lugar: 'Sala Carlos Pinzon',
    estado: 'publicado',
    localidades: [{ nombre: 'General', aforo: 40, precioCOP: 10000 }],
  });

  await insertarEvento(cliente, {
    nombre: 'Recital de Guitarra',
    fecha: '2026-12-19',
    horaInicio: '17:00',
    lugar: 'Sala Carlos Pinzon',
    estado: 'publicado',
    localidades: [{ nombre: 'General', aforo: 10, precioCOP: 15000 }],
  });

  const foro = await insertarEvento(cliente, {
    nombre: 'Foro de Literatura',
    fecha: '2026-12-10',
    horaInicio: '18:00',
    lugar: 'Auditorio Tulio Gomez Estrada',
    estado: 'publicado',
    localidades: [{ nombre: 'Unica', aforo: 60, precioCOP: 10000 }],
  });

  const muestra = await insertarEvento(cliente, {
    nombre: 'Muestra Escenica',
    fecha: '2026-12-18',
    horaInicio: '19:05',
    lugar: 'Teatro 8 de Junio',
    estado: 'publicado',
    localidades: [{ nombre: 'Platea', aforo: 50, precioCOP: 25000 }],
  });

  return { concierto, festival, foro, muestra };
}

async function sembrarCompradores(cliente: PoolClient) {
  return {
    // Vínculos registrados en el SIA simulado (datos-semilla-sia.ts).
    estudiante: await insertarComprador(cliente, {
      documento: '1053789012',
      correo: 'estudiante@ucaldas.edu.co',
      celular: '3109876543',
    }),
    egresado: await insertarComprador(cliente, {
      documento: '1053654321',
      correo: 'egresado@alumni.ucaldas.edu.co',
      celular: '3124567890',
    }),
    dobleVinculo: await insertarComprador(cliente, {
      documento: '1053999888',
      correo: 'doble.vinculo@ucaldas.edu.co',
      celular: '3156789012',
    }),
    estudiante2: await insertarComprador(cliente, {
      documento: '1053111222',
      correo: 'mateo.londono@ucaldas.edu.co',
      celular: '3001112222',
    }),
    // Documentos ausentes del SIA: el adaptador los clasifica como EXTERNO (0 %).
    externoAna: await insertarComprador(cliente, {
      documento: '1098765432',
      correo: 'ana.gomez@correo.com',
      celular: '3105550101',
    }),
    externoCarlos: await insertarComprador(cliente, {
      documento: '79123456',
      correo: 'carlos.mejia@correo.com',
      celular: '3205550202',
    }),
  };
}

async function sembrarDatosCompletos(cliente: PoolClient): Promise<void> {
  await vaciarTablas(cliente);

  const { concierto, festival, foro, muestra } = await sembrarEventos(cliente);
  const c = await sembrarCompradores(cliente);

  // Concierto / Platea: 10 boletas pagadas (4 + 4 + 2), 1 reserva vigente de 4 hasta 10:20,
  // 1 vigente ya expirada a las 10:10 y otras canceladas/vencidas que no ocupan cupo (CU-08).
  const reservas: ReservaSemilla[] = [
    {
      codigo: 'RES-CU08-PAGADA-4A',
      evento: concierto,
      nombreLocalidad: 'Platea',
      comprador: c.externoAna,
      cantidadBoletas: 4,
      fechaCreacion: '2026-12-01T09:00:00-05:00',
      estado: 'pagada',
      pago: { pasarelaId: 'pasarela_a', referenciaExterna: 'SEED-A-0001', estado: 'aprobado' },
    },
    {
      codigo: 'RES-CU08-PAGADA-4B',
      evento: concierto,
      nombreLocalidad: 'Platea',
      comprador: c.externoCarlos,
      cantidadBoletas: 4,
      fechaCreacion: '2026-12-01T09:10:00-05:00',
      estado: 'pagada',
      pago: { pasarelaId: 'pasarela_b', referenciaExterna: 'SEED-B-0001', estado: 'aprobado' },
    },
    {
      codigo: 'RES-CU08-PAGADA-2',
      evento: concierto,
      nombreLocalidad: 'Platea',
      comprador: c.estudiante,
      cantidadBoletas: 2,
      fechaCreacion: '2026-12-01T09:20:00-05:00',
      estado: 'pagada',
      pago: { pasarelaId: 'pasarela_a', referenciaExterna: 'SEED-A-0002', estado: 'aprobado' },
    },
    {
      codigo: 'RES-CU08-CANCELADA-2',
      evento: concierto,
      nombreLocalidad: 'Platea',
      comprador: c.externoAna,
      cantidadBoletas: 2,
      fechaCreacion: '2026-12-01T09:30:00-05:00',
      estado: 'cancelada',
    },
    {
      codigo: 'RES-CU08-VENCIDA-1',
      evento: concierto,
      nombreLocalidad: 'Platea',
      comprador: c.externoCarlos,
      cantidadBoletas: 1,
      fechaCreacion: '2026-12-01T09:40:00-05:00',
      estado: 'vencida',
    },
    {
      codigo: 'RES-CU08-EXPIRADA-3',
      evento: concierto,
      nombreLocalidad: 'Platea',
      comprador: c.dobleVinculo,
      cantidadBoletas: 3,
      fechaCreacion: '2026-12-01T10:00:00-05:00',
      estado: 'vigente',
    },
    {
      codigo: 'RES-CU08-VIGENTE-4',
      evento: concierto,
      nombreLocalidad: 'Platea',
      comprador: c.egresado,
      cantidadBoletas: 4,
      fechaCreacion: '2026-12-01T10:10:00-05:00',
      estado: 'vigente',
    },
    {
      codigo: 'RES-CU08-FORO-PAGADA-4',
      evento: foro,
      nombreLocalidad: 'Unica',
      comprador: c.estudiante,
      cantidadBoletas: 4,
      fechaCreacion: '2026-12-10T17:30:00-05:00',
      estado: 'pagada',
      pago: { pasarelaId: 'pasarela_b', referenciaExterna: 'SEED-B-0002', estado: 'aprobado' },
    },
    {
      // Evento cancelado (CU-09): reserva cancelada, pago reembolsado y boletas anuladas.
      codigo: 'RES-CU08-JAZZ-CANCELADA-4',
      evento: festival,
      nombreLocalidad: 'Unica',
      comprador: c.externoAna,
      cantidadBoletas: 4,
      fechaCreacion: '2026-12-01T09:00:00-05:00',
      estado: 'cancelada',
      pago: { pasarelaId: 'pasarela_b', referenciaExterna: 'SEED-B-0003', estado: 'reembolsado' },
    },
    {
      codigo: 'RES-CU08-MUESTRA-VIGENTE-4',
      evento: muestra,
      nombreLocalidad: 'Platea',
      comprador: c.estudiante2,
      cantidadBoletas: 4,
      fechaCreacion: '2026-12-18T18:50:00-05:00',
      estado: 'vigente',
    },
  ];

  for (const reserva of reservas) {
    await insertarReserva(cliente, reserva);
  }

  console.log('Datos de demostración sembrados: 8 eventos, 6 compradores, 10 reservas.');
  console.log('Reloj recomendado para la fotografía principal: 2026-12-01 10:15');
  console.log('Reloj recomendado para EAC-03: 2026-12-18 18:50 y luego 2026-12-18 19:00');
}

async function ejecutar(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL es obligatoria para ejecutar el sembrador.');
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');

    if (process.argv.includes('--empty')) {
      await vaciarTablas(cliente);
      console.log('Base dejada sin eventos ni reservas para validar la lista vacía.');
    } else {
      await sembrarDatosCompletos(cliente);
    }

    await cliente.query('COMMIT');
  } catch (error: unknown) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
    await pool.end();
  }
}

ejecutar().catch((error: unknown) => {
  const detalle = error instanceof Error ? error.message : String(error);
  console.error(`Fallo al sembrar datos de demostración: ${detalle}`);
  process.exit(1);
});
