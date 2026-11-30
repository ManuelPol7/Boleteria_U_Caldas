import { ErrorDominio } from '../dominio/errores';
import { Evento } from '../dominio/evento';
import { Localidad } from '../dominio/localidad';
import {
  EventoRegistradoSalidaDTO,
  LocalidadSalidaDTO,
  PuertoGestionEventos,
  RegistrarEventoEntradaDTO,
} from '../puertos/entrada/puerto-gestion-eventos';
import { GestorTransacciones } from '../puertos/salida/gestor-transacciones';
import { PuertoReloj } from '../puertos/salida/puerto-reloj';
import { RepositorioEventos } from '../puertos/salida/repositorio-eventos';

export interface DependenciasGestionEventos {
  repositorioEventos: RepositorioEventos;
  gestorTransacciones: GestorTransacciones;
  reloj: PuertoReloj;
}

export class GestionEventosUseCase implements PuertoGestionEventos {
  private readonly repositorioEventos: RepositorioEventos;
  private readonly gestorTransacciones: GestorTransacciones;
  private readonly reloj: PuertoReloj;

  public constructor(dependencias: DependenciasGestionEventos) {
    this.repositorioEventos = dependencias.repositorioEventos;
    this.gestorTransacciones = dependencias.gestorTransacciones;
    this.reloj = dependencias.reloj;
  }

  public async registrarEventoEnBorrador(
    comando: RegistrarEventoEntradaDTO
  ): Promise<EventoRegistradoSalidaDTO> {
    if (!comando || typeof comando !== 'object') {
      throw new ErrorDominio(
        'Los datos básicos del evento (nombre, fecha, hora de inicio y lugar) son obligatorios.'
      );
    }

    if (!Array.isArray(comando.localidades) || comando.localidades.length === 0) {
      throw new ErrorDominio('El evento debe tener al menos una localidad.');
    }

    const localidades = comando.localidades.map((item) =>
      Localidad.crearNueva({
        nombre: item.nombre,
        aforo: item.aforo,
        precioCOP: item.precioCOP,
      })
    );

    const ahora = this.reloj.ahora();

    const nuevoEvento = Evento.crearBorrador(
      {
        nombre: comando.nombre,
        fecha: comando.fecha,
        horaInicio: comando.horaInicio,
        lugar: comando.lugar,
        localidades,
      },
      ahora
    );

    const eventoPersistido = await this.gestorTransacciones.ejecutarEnTransaccion(async () =>
      this.repositorioEventos.guardarEvento(nuevoEvento)
    );

    return this.mapearASalidaDTO(eventoPersistido);
  }

  private mapearASalidaDTO(evento: Evento): EventoRegistradoSalidaDTO {
    if (evento.id === null) {
      throw new Error('El evento persistido no cuenta con identificador asignado.');
    }

    const localidadesSalida: LocalidadSalidaDTO[] = evento.localidades.map((localidad) => {
      if (localidad.id === null) {
        throw new Error('La localidad persistida no cuenta con identificador asignado.');
      }
      return {
        id: localidad.id,
        nombre: localidad.nombre,
        aforo: localidad.aforo,
        precioCOP: localidad.precioCOP,
      };
    });

    return {
      id: evento.id,
      nombre: evento.nombre,
      fecha: evento.fecha,
      horaInicio: evento.horaInicio,
      lugar: evento.lugar,
      estado: evento.estado,
      localidades: localidadesSalida,
    };
  }
}
