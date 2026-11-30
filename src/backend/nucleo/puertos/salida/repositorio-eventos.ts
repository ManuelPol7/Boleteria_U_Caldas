import { Evento } from '../../dominio/evento';

export interface RepositorioEventos {
  guardarEvento(evento: Evento): Promise<Evento>;
}
