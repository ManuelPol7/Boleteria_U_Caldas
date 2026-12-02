import { EstadoEvento } from '../../dominio/evento';

/** DTO de entrada para consultar la cartelera pública (sin credenciales ni datos personales). */
export interface ConsultarCarteleraEntradaDTO {}

export type EstadoComercialEvento = 'Disponible' | 'Venta cerrada';

/** DTO de salida para cada localidad dentro de un evento publicado en cartelera. */
export interface LocalidadCarteleraSalidaDTO {
  id: number;
  nombre: string;
  precioCOP: number;
  cupoDisponible: number;
  agotada: boolean;
}

/** DTO de salida para cada evento publicado visible en la cartelera pública. */
export interface EventoCarteleraSalidaDTO {
  id: number;
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  estado: EstadoEvento;
  ventaCerrada: boolean;
  estadoComercial: EstadoComercialEvento;
  localidades: LocalidadCarteleraSalidaDTO[];
}

/** DTO de salida con el listado ordenado de eventos publicados y mensaje informativo si está vacía. */
export interface ConsultarCarteleraSalidaDTO {
  eventos: EventoCarteleraSalidaDTO[];
  mensaje: string | null;
}

/** Puerto primario de consulta pública de la cartelera de boletería. */
export interface PuertoConsultaBoleteria {
  consultarCartelera(
    consulta: ConsultarCarteleraEntradaDTO
  ): Promise<ConsultarCarteleraSalidaDTO>;
}
