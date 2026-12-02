import { ErrorDominio } from '../../../nucleo/dominio/errores';
import { EstadoEvento, Evento } from '../../../nucleo/dominio/evento';
import { Localidad } from '../../../nucleo/dominio/localidad';

export interface FilaEventoSQL {
  id: number;
  nombre: string;
  fecha: string;
  hora_inicio: string;
  lugar: string;
  estado: string;
}

export interface FilaLocalidadSQL {
  id: number;
  evento_id: number;
  nombre: string;
  aforo: number;
  precio_cop: number;
}

export interface ParametrosActualizacionEstadoEventoSQL {
  readonly id: number;
  readonly estado: EstadoEvento;
}

function esEstadoEvento(valor: string): valor is EstadoEvento {
  return valor === 'borrador' || valor === 'publicado' || valor === 'cancelado';
}

export function mapearFilaALocalidad(fila: FilaLocalidadSQL): Localidad {
  return Localidad.reconstruir({
    id: Number(fila.id),
    nombre: fila.nombre,
    aforo: Number(fila.aforo),
    precioCOP: Number(fila.precio_cop),
  });
}

export function mapearFilasAEvento(
  filaEvento: FilaEventoSQL,
  filasLocalidades: readonly FilaLocalidadSQL[]
): Evento {
  if (!esEstadoEvento(filaEvento.estado)) {
    throw new ErrorDominio(`Estado de evento desconocido en persistencia: ${filaEvento.estado}`);
  }

  const localidades = filasLocalidades.map((fila) => mapearFilaALocalidad(fila));

  return Evento.reconstruir({
    id: Number(filaEvento.id),
    nombre: filaEvento.nombre,
    fecha: filaEvento.fecha,
    horaInicio: filaEvento.hora_inicio,
    lugar: filaEvento.lugar,
    estado: filaEvento.estado,
    localidades,
  });
}

export function mapearEventoAParametrosActualizacionEstado(
  evento: Evento
): ParametrosActualizacionEstadoEventoSQL {
  if (evento.id === null) {
    throw new Error(
      'No se puede actualizar en PostgreSQL el estado de un evento sin identificador persistido.'
    );
  }

  return {
    id: evento.id,
    estado: evento.estado,
  };
}

/** Reconstruye múltiples eventos agrupando sus localidades en el orden recibido de PostgreSQL. */
export function mapearFilasAEventos(
  filasEventos: readonly FilaEventoSQL[],
  filasLocalidades: readonly FilaLocalidadSQL[]
): Evento[] {
  const localidadesPorEvento = new Map<number, FilaLocalidadSQL[]>();

  for (const filaLocalidad of filasLocalidades) {
    const eventoId = Number(filaLocalidad.evento_id);
    const lista = localidadesPorEvento.get(eventoId);
    if (lista === undefined) {
      localidadesPorEvento.set(eventoId, [filaLocalidad]);
    } else {
      lista.push(filaLocalidad);
    }
  }

  return filasEventos.map((filaEvento) => {
    const eventoId = Number(filaEvento.id);
    const localidadesEvento = localidadesPorEvento.get(eventoId) ?? [];
    return mapearFilasAEvento(filaEvento, localidadesEvento);
  });
}
