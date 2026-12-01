import { Evento } from '../../dominio/evento';

export interface RepositorioEventos {
  guardarEvento(evento: Evento): Promise<Evento>;
  buscarEventoPorIdParaActualizar(id: number): Promise<Evento | null>;
  actualizarEstadoEvento(evento: Evento): Promise<Evento>;
}
