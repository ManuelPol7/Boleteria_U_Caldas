import { AsyncLocalStorage } from 'node:async_hooks';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { GestorTransacciones } from '../../../nucleo/puertos/salida/gestor-transacciones';

export interface EjecutorSQLPostgres {
  query<R extends QueryResultRow = QueryResultRow>(
    textoSQL: string,
    valores?: unknown[]
  ): Promise<QueryResult<R>>;
}

export class GestorTransaccionesPostgres implements GestorTransacciones {
  private readonly contextoCliente = new AsyncLocalStorage<PoolClient>();
  private readonly pool: Pool;

  public constructor(pool: Pool) {
    this.pool = pool;
  }

  public async ejecutarEnTransaccion<T>(operacion: () => Promise<T>): Promise<T> {
    const clienteExistente = this.contextoCliente.getStore();
    if (clienteExistente !== undefined) {
      return operacion();
    }

    const cliente = await this.pool.connect();
    try {
      await cliente.query('BEGIN');
      const resultado = await this.contextoCliente.run(cliente, operacion);
      await cliente.query('COMMIT');
      return resultado;
    } catch (error) {
      try {
        await cliente.query('ROLLBACK');
      } catch {
        // Se preserva la excepción original que causó el aborto de la transacción.
      }
      throw error;
    } finally {
      cliente.release();
    }
  }

  public obtenerEjecutor(): EjecutorSQLPostgres {
    return this.contextoCliente.getStore() ?? this.pool;
  }

  public estaEnTransaccion(): boolean {
    return this.contextoCliente.getStore() !== undefined;
  }
}
