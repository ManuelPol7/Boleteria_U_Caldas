import { Evento } from '../../dominio/evento';

/** Contrato segregado de lectura pública de cartelera (ISP). */
export interface LectorEventosPublicados {
  /** Lista únicamente eventos en estado 'publicado' preservando el orden de sus localidades. */
  listarEventosPublicados(): Promise<Evento[]>;
}

/** Contrato segregado de lectura administrativa de eventos (ISP). */
export interface LectorEventosAdministracion {
  /** Lista todos los eventos en cualquier estado, con sus localidades en orden de registro. */
  listarTodosLosEventos(): Promise<Evento[]>;
}

/** Contrato segregado para obtener y bloquear un evento antes de actualizar o reservar (ISP). */
export interface BloqueadorEventoParaActualizar {
  buscarEventoPorIdParaActualizar(id: number): Promise<Evento | null>;
}

/** Puerto secundario de persistencia de eventos para gestión completa y consultas. */
export interface RepositorioEventos
  extends LectorEventosPublicados,
    LectorEventosAdministracion,
    BloqueadorEventoParaActualizar {
  /** Obtiene un evento y sus localidades sin adquirir bloqueos de escritura. */
  buscarEventoPorId(id: number): Promise<Evento | null>;

  guardarEvento(evento: Evento): Promise<Evento>;
  actualizarEstadoEvento(evento: Evento): Promise<Evento>;
}
