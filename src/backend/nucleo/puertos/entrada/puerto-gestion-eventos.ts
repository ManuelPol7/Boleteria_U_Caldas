import { EstadoEvento } from '../../dominio/evento';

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

export interface PuertoGestionEventos {
  registrarEventoEnBorrador(
    comando: RegistrarEventoEntradaDTO
  ): Promise<EventoRegistradoSalidaDTO>;

  publicarEvento(
    comando: PublicarEventoEntradaDTO
  ): Promise<EventoPublicadoSalidaDTO>;
}
