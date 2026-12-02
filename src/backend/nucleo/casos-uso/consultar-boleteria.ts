import { Evento } from '../dominio/evento';
import {
  ConsultarCarteleraEntradaDTO,
  ConsultarCarteleraSalidaDTO,
  EventoCarteleraSalidaDTO,
  LocalidadCarteleraSalidaDTO,
  PuertoConsultaBoleteria,
} from '../puertos/entrada/puerto-consulta-boleteria';
import { PuertoReloj } from '../puertos/salida/puerto-reloj';
import { RepositorioEventos } from '../puertos/salida/repositorio-eventos';
import { RepositorioReservas } from '../puertos/salida/repositorio-reservas';

export interface DependenciasConsultarBoleteria {
  repositorioEventos: RepositorioEventos;
  repositorioReservas: RepositorioReservas;
  reloj: PuertoReloj;
}

const MENSAJE_CARTELERA_VACIA = 'No hay eventos publicados disponibles en este momento.';

/** Caso de uso para consultar la cartelera pública de eventos publicados y cupo vigente. */
export class ConsultarBoleteriaUseCase implements PuertoConsultaBoleteria {
  private readonly repositorioEventos: RepositorioEventos;
  private readonly repositorioReservas: RepositorioReservas;
  private readonly reloj: PuertoReloj;

  public constructor(dependencias: DependenciasConsultarBoleteria) {
    this.repositorioEventos = dependencias.repositorioEventos;
    this.repositorioReservas = dependencias.repositorioReservas;
    this.reloj = dependencias.reloj;
  }

  public async consultarCartelera(
    _consulta: ConsultarCarteleraEntradaDTO
  ): Promise<ConsultarCarteleraSalidaDTO> {
    const ahora = this.reloj.ahora();
    const eventos = await this.repositorioEventos.listarEventosPublicados();
    const eventosPublicados = eventos.filter((evento) => evento.estado === 'publicado');

    if (eventosPublicados.length === 0) {
      return {
        eventos: [],
        mensaje: MENSAJE_CARTELERA_VACIA,
      };
    }

    const eventosOrdenados = [...eventosPublicados].sort(Evento.compararCronologicamente);
    const localidadIds = this.extraerIdsLocalidades(eventosOrdenados);

    const ocupacionPorLocalidad =
      localidadIds.length > 0
        ? await this.repositorioReservas.contarBoletasOcupadasPorLocalidades(localidadIds, ahora)
        : new Map<number, number>();

    const eventosSalida = eventosOrdenados.map((evento) =>
      this.mapearEventoACarteleraDTO(evento, ahora, ocupacionPorLocalidad)
    );

    return {
      eventos: eventosSalida,
      mensaje: null,
    };
  }

  private extraerIdsLocalidades(eventos: readonly Evento[]): number[] {
    const ids: number[] = [];

    for (const evento of eventos) {
      if (evento.id === null) {
        throw new Error('El evento publicado no cuenta con identificador asignado.');
      }
      for (const localidad of evento.localidades) {
        if (localidad.id === null) {
          throw new Error('La localidad del evento publicado no cuenta con identificador asignado.');
        }
        ids.push(localidad.id);
      }
    }

    return ids;
  }

  private mapearEventoACarteleraDTO(
    evento: Evento,
    ahora: Date,
    ocupacionPorLocalidad: ReadonlyMap<number, number>
  ): EventoCarteleraSalidaDTO {
    if (evento.id === null) {
      throw new Error('El evento publicado no cuenta con identificador asignado.');
    }

    const ventaCerrada = evento.estaVentaCerrada(ahora);
    const localidades: LocalidadCarteleraSalidaDTO[] = evento.localidades.map((localidad) => {
      if (localidad.id === null) {
        throw new Error('La localidad del evento publicado no cuenta con identificador asignado.');
      }

      const boletasOcupadas = ocupacionPorLocalidad.get(localidad.id) ?? 0;

      return {
        id: localidad.id,
        nombre: localidad.nombre,
        precioCOP: localidad.precioCOP,
        cupoDisponible: localidad.calcularCupoDisponible(boletasOcupadas),
        agotada: localidad.estaAgotada(boletasOcupadas),
      };
    });

    return {
      id: evento.id,
      nombre: evento.nombre,
      fecha: evento.fecha,
      horaInicio: evento.horaInicio,
      lugar: evento.lugar,
      estado: evento.estado,
      ventaCerrada,
      estadoComercial: ventaCerrada ? 'Venta cerrada' : 'Disponible',
      localidades,
    };
  }
}
