import { Pool, PoolClient } from 'pg';

interface FilaIdentificador {
  id: number;
}

interface EventoSemilla {
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  estado: 'borrador' | 'publicado' | 'cancelado';
  localidades: readonly {
    nombre: string;
    aforo: number;
    precioCOP: number;
  }[];
}

async function insertarEvento(
  cliente: PoolClient,
  evento: EventoSemilla
): Promise<{ eventoId: number; localidades: Map<string, number> }> {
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

  const localidades = new Map<string, number>();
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
    localidades.set(localidad.nombre, localidadId);
  }

  return { eventoId, localidades };
}

async function insertarComprador(
  cliente: PoolClient,
  datos: {
    documento: string;
    correo: string;
    celular: string;
  }
): Promise<number> {
  const resultado = await cliente.query<FilaIdentificador>(
    `INSERT INTO compradores
       (documento, correo, celular, tipo_publico, consentimiento_datos)
     VALUES ($1, $2, $3, 'EXTERNO', TRUE)
     ON CONFLICT (documento) DO UPDATE
       SET correo = EXCLUDED.correo,
           celular = EXCLUDED.celular,
           tipo_publico = 'EXTERNO',
           consentimiento_datos = TRUE
     RETURNING id`,
    [datos.documento, datos.correo, datos.celular]
  );
  const compradorId = resultado.rows[0]?.id;
  if (compradorId === undefined) {
    throw new Error(`No se pudo sembrar el comprador "${datos.documento}".`);
  }
  return compradorId;
}

async function insertarReserva(
  cliente: PoolClient,
  datos: {
    codigo: string;
    eventoId: number;
    localidadId: number;
    compradorId: number;
    cantidadBoletas: number;
    valorTotalCOP: number;
    fechaCreacion: string;
    expiraEn: string;
    estado: 'vigente' | 'pagada' | 'vencida' | 'cancelada';
  }
): Promise<void> {
  await cliente.query(
    `INSERT INTO reservas
       (codigo, evento_id, localidad_id, comprador_id, cantidad_boletas,
        valor_total_cop, descuento_aplicado_cop, fecha_creacion, expira_en, estado)
     VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8, $9)`,
    [
      datos.codigo,
      datos.eventoId,
      datos.localidadId,
      datos.compradorId,
      datos.cantidadBoletas,
      datos.valorTotalCOP,
      datos.fechaCreacion,
      datos.expiraEn,
      datos.estado,
    ]
  );
}

async function sembrarDatosCompletos(cliente: PoolClient): Promise<void> {
  await cliente.query(
    `TRUNCATE TABLE boletas, pagos, reservas, compradores, localidades, eventos
     RESTART IDENTITY CASCADE`
  );

  const conferencia = await insertarEvento(cliente, {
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

  await insertarEvento(cliente, {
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

  const plateaId = concierto.localidades.get('Platea');
  if (plateaId === undefined) {
    throw new Error('No se pudo obtener la localidad Platea del concierto.');
  }

  const compradorAna = await insertarComprador(cliente, {
    documento: '1053789012',
    correo: 'ana.gomez@ucaldas.edu.co',
    celular: '3105550101',
  });

  await insertarReserva(cliente, {
    codigo: 'RES-CU08-PAGADA-4A',
    eventoId: concierto.eventoId,
    localidadId: plateaId,
    compradorId: compradorAna,
    cantidadBoletas: 4,
    valorTotalCOP: 120000,
    fechaCreacion: '2026-12-01 09:00:00-05',
    expiraEn: '2026-12-01 09:10:00-05',
    estado: 'pagada',
  });

  await insertarReserva(cliente, {
    codigo: 'RES-CU08-PAGADA-4B',
    eventoId: concierto.eventoId,
    localidadId: plateaId,
    compradorId: compradorAna,
    cantidadBoletas: 4,
    valorTotalCOP: 120000,
    fechaCreacion: '2026-12-01 09:10:00-05',
    expiraEn: '2026-12-01 09:20:00-05',
    estado: 'pagada',
  });

  await insertarReserva(cliente, {
    codigo: 'RES-CU08-PAGADA-2',
    eventoId: concierto.eventoId,
    localidadId: plateaId,
    compradorId: compradorAna,
    cantidadBoletas: 2,
    valorTotalCOP: 60000,
    fechaCreacion: '2026-12-01 09:20:00-05',
    expiraEn: '2026-12-01 09:30:00-05',
    estado: 'pagada',
  });

  await insertarReserva(cliente, {
    codigo: 'RES-CU08-VIGENTE-4',
    eventoId: concierto.eventoId,
    localidadId: plateaId,
    compradorId: compradorAna,
    cantidadBoletas: 4,
    valorTotalCOP: 120000,
    fechaCreacion: '2026-12-01 10:10:00-05',
    expiraEn: '2026-12-01 10:20:00-05',
    estado: 'vigente',
  });

  await insertarReserva(cliente, {
    codigo: 'RES-CU08-EXPIRADA-3',
    eventoId: concierto.eventoId,
    localidadId: plateaId,
    compradorId: compradorAna,
    cantidadBoletas: 3,
    valorTotalCOP: 90000,
    fechaCreacion: '2026-12-01 10:00:00-05',
    expiraEn: '2026-12-01 10:10:00-05',
    estado: 'vigente',
  });

  await insertarReserva(cliente, {
    codigo: 'RES-CU08-CANCELADA-2',
    eventoId: concierto.eventoId,
    localidadId: plateaId,
    compradorId: compradorAna,
    cantidadBoletas: 2,
    valorTotalCOP: 60000,
    fechaCreacion: '2026-12-01 09:30:00-05',
    expiraEn: '2026-12-01 09:40:00-05',
    estado: 'cancelada',
  });

  await insertarReserva(cliente, {
    codigo: 'RES-CU08-VENCIDA-1',
    eventoId: concierto.eventoId,
    localidadId: plateaId,
    compradorId: compradorAna,
    cantidadBoletas: 1,
    valorTotalCOP: 30000,
    fechaCreacion: '2026-12-01 09:40:00-05',
    expiraEn: '2026-12-01 09:50:00-05',
    estado: 'vencida',
  });

  const foroId = await cliente.query<FilaIdentificador>(
    `SELECT id FROM eventos WHERE nombre = 'Foro de Literatura'`
  );
  const foroEventoId = foroId.rows[0]?.id;
  const foroLocalidad = await cliente.query<FilaIdentificador>(
    `SELECT id FROM localidades WHERE evento_id = $1 AND nombre = 'Unica'`,
    [foroEventoId]
  );
  const foroLocalidadId = foroLocalidad.rows[0]?.id;
  if (foroEventoId === undefined || foroLocalidadId === undefined) {
    throw new Error('No se pudo obtener Foro de Literatura para sembrar la reserva pagada.');
  }
  await insertarReserva(cliente, {
    codigo: 'RES-CU08-FORO-PAGADA-4',
    eventoId: foroEventoId,
    localidadId: foroLocalidadId,
    compradorId: compradorAna,
    cantidadBoletas: 4,
    valorTotalCOP: 40000,
    fechaCreacion: '2026-12-10 17:30:00-05',
    expiraEn: '2026-12-10 17:40:00-05',
    estado: 'pagada',
  });

  const festivalLocalidadId = festival.localidades.get('Unica');
  if (festivalLocalidadId !== undefined) {
    await insertarReserva(cliente, {
      codigo: 'RES-CU08-JAZZ-CANCELADA-4',
      eventoId: festival.eventoId,
      localidadId: festivalLocalidadId,
      compradorId: compradorAna,
      cantidadBoletas: 4,
      valorTotalCOP: 80000,
      fechaCreacion: '2026-12-01 09:00:00-05',
      expiraEn: '2026-12-01 09:10:00-05',
      estado: 'cancelada',
    });
  }

  const muestraLocalidadId = muestra.localidades.get('Platea');
  if (muestraLocalidadId === undefined) {
    throw new Error('No se pudo obtener Platea de Muestra Escenica.');
  }
  await insertarReserva(cliente, {
    codigo: 'RES-CU08-MUESTRA-VIGENTE-4',
    eventoId: muestra.eventoId,
    localidadId: muestraLocalidadId,
    compradorId: compradorAna,
    cantidadBoletas: 4,
    valorTotalCOP: 100000,
    fechaCreacion: '2026-12-18 18:50:00-05',
    expiraEn: '2026-12-18 19:00:00-05',
    estado: 'vigente',
  });

  void conferencia;
  console.log('Datos completos de CU-08 sembrados.');
  console.log('Reloj recomendado para la fotografia principal: 2026-12-01 10:15');
  console.log('Reloj recomendado para EAC-03: 2026-12-18 18:50 y luego 2026-12-18 19:00');
}

async function ejecutar(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL es obligatoria para ejecutar el sembrador CU-08.');
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');

    if (process.argv.includes('--empty')) {
      await cliente.query(
        `TRUNCATE TABLE boletas, pagos, reservas, compradores, localidades, eventos
         RESTART IDENTITY CASCADE`
      );
      console.log('Base dejada sin eventos ni reservas para validar la lista vacia.');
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
  console.error(`Fallo al sembrar datos CU-08: ${detalle}`);
  process.exit(1);
});
