import { Evento } from '../../../nucleo/dominio/evento';
import { RepositorioEventos } from '../../../nucleo/puertos/salida/repositorio-eventos';
import { GestorTransaccionesPostgres } from './gestor-transacciones-postgres';
import {
  FilaEventoSQL,
  FilaLocalidadSQL,
  mapearFilasAEvento,
  mapearFilasAEventos,
} from './mapeador-evento';

export class RepositorioEventosPostgres implements RepositorioEventos {
  private readonly gestorTransacciones: GestorTransaccionesPostgres;

  public constructor(gestorTransacciones: GestorTransaccionesPostgres) {
    this.gestorTransacciones = gestorTransacciones;
  }

  public async guardarEvento(evento: Evento): Promise<Evento> {
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();

    const resultadoEvento = await ejecutor.query<FilaEventoSQL>(
      `INSERT INTO eventos (nombre, fecha, hora_inicio, lugar, estado)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, nombre, fecha, hora_inicio, lugar, estado`,
      [evento.nombre, evento.fecha, evento.horaInicio, evento.lugar, evento.estado]
    );

    const filaEvento = resultadoEvento.rows[0];
    if (filaEvento === undefined) {
      throw new Error('No fue posible obtener la fila insertada del evento en PostgreSQL.');
    }

    const filasLocalidades: FilaLocalidadSQL[] = [];
    for (const localidad of evento.localidades) {
      const resultadoLocalidad = await ejecutor.query<FilaLocalidadSQL>(
        `INSERT INTO localidades (evento_id, nombre, aforo, precio_cop)
         VALUES ($1, $2, $3, $4)
         RETURNING id, evento_id, nombre, aforo, precio_cop`,
        [filaEvento.id, localidad.nombre, localidad.aforo, localidad.precioCOP]
      );

      const filaLocalidad = resultadoLocalidad.rows[0];
      if (filaLocalidad === undefined) {
        throw new Error('No fue posible obtener la fila insertada de la localidad en PostgreSQL.');
      }
      filasLocalidades.push(filaLocalidad);
    }

    return mapearFilasAEvento(filaEvento, filasLocalidades);
  }

  public async listarEventosPublicados(): Promise<Evento[]> {
    const ejecutor = this.gestorTransacciones.obtenerEjecutor();

    const resultadoEventos = await ejecutor.query<FilaEventoSQL>(
      `SELECT id, nombre, fecha, hora_inicio, lugar, estado
       FROM eventos
       WHERE estado = $1
       ORDER BY fecha ASC, hora_inicio ASC, id ASC`,
      ['publicado']
    );

    if (resultadoEventos.rows.length === 0) {
      return [];
    }

    const eventoIds = resultadoEventos.rows.map((fila) => Number(fila.id));
    const resultadoLocalidades = await ejecutor.query<FilaLocalidadSQL>(
      `SELECT id, evento_id, nombre, aforo, precio_cop
       FROM localidades
       WHERE evento_id = ANY($1::int[])
       ORDER BY evento_id ASC, id ASC`,
      [eventoIds]
    );

    return mapearFilasAEventos(resultadoEventos.rows, resultadoLocalidades.rows);
  }
}
