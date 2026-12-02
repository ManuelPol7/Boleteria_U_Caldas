import { Evento } from '../../dominio/evento';

export interface RepositorioEventos {
  guardarEvento(evento: Evento): Promise<Evento>;
  buscarEventoPorIdParaActualizar(id: number): Promise<Evento | null>;
  actualizarEstadoEvento(evento: Evento): Promise<Evento>;
  /** Lista únicamente eventos en estado 'publicado' preservando el orden de sus localidades. */
  listarEventosPublicados(): Promise<Evento[]>;
  /** Busca y bloquea en orden canónico el evento y sus localidades dentro de una transacción activa. */
  buscarEventoYLocalidadParaActualizar(eventoId: number, localidadId: number): Promise<Evento | null>;
}
