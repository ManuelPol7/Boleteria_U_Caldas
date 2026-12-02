// Cliente fetch tipado hacia el backend Fastify (T-12).
// Los tipos replican exactamente los DTO de
// src/backend/nucleo/puertos/entrada/puerto-gestion-eventos.ts
// y src/backend/adaptadores/salida/reloj/control-reloj-demo.ts.

export interface LocalidadEntradaDTO {
  nombre: string;
  aforo: number;
  precioCOP: number;
}

export interface RegistrarEventoEntradaDTO {
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  localidades: LocalidadEntradaDTO[];
}

export type EstadoEvento = 'borrador' | 'publicado' | 'cancelado';

export interface LocalidadSalidaDTO {
  id: number;
  nombre: string;
  aforo: number;
  precioCOP: number;
}

export interface EventoRegistradoSalidaDTO {
  id: number;
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  estado: EstadoEvento;
  localidades: LocalidadSalidaDTO[];
}

export interface PublicarEventoEntradaDTO {
  eventoId: number | string;
}

export interface EventoPublicadoSalidaDTO {
  id: number;
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  estado: EstadoEvento;
  localidades: LocalidadSalidaDTO[];
}

export interface EstadoRelojDemo {
  modo: 'controlable';
  ahoraISO: string;
  fechaHoraBogota: string;
}

interface RespuestaErrorAPI {
  mensaje: string;
}

const URL_BASE_API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export class ErrorAPI extends Error {
  public readonly status: number;

  public constructor(mensaje: string, status: number) {
    super(mensaje);
    this.name = 'ErrorAPI';
    this.status = status;
  }
}

async function manejarRespuesta<T>(respuesta: Response): Promise<T> {
  const cuerpo: unknown = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const mensaje =
      (cuerpo as RespuestaErrorAPI | null)?.mensaje ??
      `Error ${respuesta.status} al comunicarse con el servidor.`;
    throw new ErrorAPI(mensaje, respuesta.status);
  }

  return cuerpo as T;
}

export async function registrarEventoEnBorrador(
  comando: RegistrarEventoEntradaDTO
): Promise<EventoRegistradoSalidaDTO> {
  const respuesta = await fetch(`${URL_BASE_API}/api/organizador/eventos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(comando),
  });
  return manejarRespuesta<EventoRegistradoSalidaDTO>(respuesta);
}

export async function publicarEvento(
  eventoId: number | string
): Promise<EventoPublicadoSalidaDTO> {
  const idCodificado = encodeURIComponent(String(eventoId).trim());
  const respuesta = await fetch(
    `${URL_BASE_API}/api/organizador/eventos/${idCodificado}/publicar`,
    {
      method: 'POST',
    }
  );
  return manejarRespuesta<EventoPublicadoSalidaDTO>(respuesta);
}

export async function obtenerEstadoRelojDemo(): Promise<EstadoRelojDemo> {
  const respuesta = await fetch(`${URL_BASE_API}/api/demo/reloj`);
  return manejarRespuesta<EstadoRelojDemo>(respuesta);
}

export async function fijarFechaHoraRelojDemo(fechaHora: string): Promise<EstadoRelojDemo> {
  const respuesta = await fetch(`${URL_BASE_API}/api/demo/reloj`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fechaHora }),
  });
  return manejarRespuesta<EstadoRelojDemo>(respuesta);
}

export async function adelantarMinutosRelojDemo(
  adelantarMinutos: number
): Promise<EstadoRelojDemo> {
  const respuesta = await fetch(`${URL_BASE_API}/api/demo/reloj`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adelantarMinutos }),
  });
  return manejarRespuesta<EstadoRelojDemo>(respuesta);
}
