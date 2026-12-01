export interface EstadoRelojDemo {
  modo: 'controlable';
  ahoraISO: string;
  fechaHoraBogota: string;
}

export interface ControlRelojDemo {
  obtenerEstado(): EstadoRelojDemo;
  fijarFechaHora(fechaHora: string): EstadoRelojDemo;
  adelantarMinutos(minutos: number): EstadoRelojDemo;
}
