import { Evento } from '../../dominio/evento';

export interface RepositorioEventos {
  guardarEvento(evento: Evento): Promise<Evento>;
  /** Lista únicamente eventos en estado 'publicado' preservando el orden de sus localidades. */
  listarEventosPublicados(): Promise<Evento[]>;
}
