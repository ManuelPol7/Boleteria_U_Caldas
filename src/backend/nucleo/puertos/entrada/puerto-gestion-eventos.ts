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

export interface CancelarEventoEntradaDTO {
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

export interface CancelarEventoSalidaDTO {
  id: number;
  nombre: string;
  estado: EstadoEvento;
  reservasCanceladas: number;
  reembolsosEjecutados: number;
  notificacionesEnviadas: number;
}

/** Entrada de la consulta administrativa de eventos: sin parámetros (CU-08). */
export type ConsultarEventosAdministracionEntradaDTO = Record<string, never>;

/** Desglose por localidad para la consulta administrativa, sin datos del comprador (RN-04). */
export interface LocalidadAdministracionSalidaDTO {
  id: number;
  nombre: string;
  aforo: number;
  boletasPagadas: number;
  reservasVigentes: number;
  boletasEnReservasVigentes: number;
}

/** Evento (en cualquier estado) proyectado para la consulta administrativa (CU-08). */
export interface EventoAdministracionSalidaDTO {
  id: number;
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  estado: EstadoEvento;
  localidades: LocalidadAdministracionSalidaDTO[];
}

export interface ConsultarEventosAdministracionSalidaDTO {
  eventos: EventoAdministracionSalidaDTO[];
  mensaje?: string;
}

export interface PuertoGestionEventos {
  registrarEventoEnBorrador(
    comando: RegistrarEventoEntradaDTO
  ): Promise<EventoRegistradoSalidaDTO>;

  publicarEvento(
    comando: PublicarEventoEntradaDTO
  ): Promise<EventoPublicadoSalidaDTO>;

  cancelarEvento(
    comando: CancelarEventoEntradaDTO
  ): Promise<CancelarEventoSalidaDTO>;

  consultarEventosAdministracion(
    consulta: ConsultarEventosAdministracionEntradaDTO
  ): Promise<ConsultarEventosAdministracionSalidaDTO>;
}
