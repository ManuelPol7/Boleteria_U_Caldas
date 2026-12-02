import { RepositorioReservas } from '../../../nucleo/puertos/salida/repositorio-reservas';
import { GestorTransaccionesPostgres } from './gestor-transacciones-postgres';

interface FilaOcupacionLocalidadSQL {
  localidad_id: number;
  boletas_ocupadas: string | number;
}

/** Adaptador PostgreSQL para consultar boletas ocupadas por localidad en tiempo vigente. */
export class RepositorioReservasPostgres implements RepositorioReservas {
  private readonly gestorTransacciones: GestorTransaccionesPostgres;

  public constructor(gestorTransacciones: GestorTransaccionesPostgres) {
    this.gestorTransacciones = gestorTransacciones;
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
}
