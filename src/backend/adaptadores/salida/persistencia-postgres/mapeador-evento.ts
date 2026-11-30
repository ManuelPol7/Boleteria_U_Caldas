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
  filasLocalidades: FilaLocalidadSQL[]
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
