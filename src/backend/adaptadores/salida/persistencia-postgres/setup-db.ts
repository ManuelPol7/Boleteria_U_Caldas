import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool } from 'pg';

function resolverRutaEsquemaSQL(): string {
  const rutaLocal = path.join(__dirname, 'esquema.sql');
  if (existsSync(rutaLocal)) {
    return rutaLocal;
  }
  return path.resolve(
    process.cwd(),
    'src/backend/adaptadores/salida/persistencia-postgres/esquema.sql'
  );
}

export async function aplicarEsquemaPostgres(pool: Pool): Promise<void> {
  const rutaEsquema = resolverRutaEsquemaSQL();
  const sqlEsquema = await readFile(rutaEsquema, 'utf-8');

  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    await cliente.query(sqlEsquema);
    await cliente.query('COMMIT');
  } catch (error) {
    try {
      await cliente.query('ROLLBACK');
    } catch {
      // Se conserva el error original de inicialización del esquema.
    }
    throw error;
  } finally {
    cliente.release();
  }
}

async function ejecutarDesdeCLI(): Promise<void> {
  const urlBaseDatos = process.env.DATABASE_URL?.trim();
  if (!urlBaseDatos) {
    console.error(
      'Error de configuración: la variable de entorno DATABASE_URL es obligatoria para ejecutar db:setup.'
    );
    process.exit(1);
  }

  const pool = new Pool({ connectionString: urlBaseDatos });
  try {
    await aplicarEsquemaPostgres(pool);
    console.log(
      'Esquema PostgreSQL aplicado correctamente (tablas eventos, localidades, compradores y reservas listas).'
    );
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  ejecutarDesdeCLI().catch((error: unknown) => {
    const detalle = error instanceof Error ? error.message : String(error);
    console.error(`Fallo al inicializar el esquema en PostgreSQL: ${detalle}`);
    process.exit(1);
  });
}
