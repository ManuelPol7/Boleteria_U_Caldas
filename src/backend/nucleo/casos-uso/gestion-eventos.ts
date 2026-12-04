import { ErrorDominio, ErrorEventoNoEncontrado } from '../dominio/errores';
import { Evento } from '../dominio/evento';
import { Localidad } from '../dominio/localidad';
import {
  ConsultarEventosAdministracionEntradaDTO,
  ConsultarEventosAdministracionSalidaDTO,
  EventoAdministracionSalidaDTO,
  EventoPublicadoSalidaDTO,
  EventoRegistradoSalidaDTO,
  LocalidadAdministracionSalidaDTO,
  LocalidadSalidaDTO,
  PublicarEventoEntradaDTO,
  PuertoGestionEventos,
  RegistrarEventoEntradaDTO,
} from '../puertos/entrada/puerto-gestion-eventos';
import { GestorTransacciones } from '../puertos/salida/gestor-transacciones';
import { PuertoReloj } from '../puertos/salida/puerto-reloj';
import { RepositorioEventos } from '../puertos/salida/repositorio-eventos';
import {
  DesgloseReservasLocalidad,
  RepositorioReservas,
} from '../puertos/salida/repositorio-reservas';

const MAX_ID_ENTERO_POSTGRES = 2147483647;
const PATRON_ENTERO_POSITIVO = /^\d+$/;

export interface DependenciasGestionEventos {
  repositorioEventos: RepositorioEventos;
  repositorioReservas: RepositorioReservas;
  gestorTransacciones: GestorTransacciones;
  reloj: PuertoReloj;
}

export class GestionEventosUseCase implements PuertoGestionEventos {
  private readonly repositorioEventos: RepositorioEventos;
  private readonly repositorioReservas: RepositorioReservas;
  private readonly gestorTransacciones: GestorTransacciones;
  private readonly reloj: PuertoReloj;

  public constructor(dependencias: DependenciasGestionEventos) {
    this.repositorioEventos = dependencias.repositorioEventos;
    this.repositorioReservas = dependencias.repositorioReservas;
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

  public async publicarEvento(
    comando: PublicarEventoEntradaDTO
  ): Promise<EventoPublicadoSalidaDTO> {
    if (!comando || typeof comando !== 'object') {
      throw new ErrorDominio('El identificador del evento a publicar es obligatorio.');
    }

    const eventoId = this.resolverIdentificadorEvento(comando.eventoId);

    const eventoActualizado = await this.gestorTransacciones.ejecutarEnTransaccion(async () => {
      const eventoExistente =
        await this.repositorioEventos.buscarEventoPorIdParaActualizar(eventoId);

      if (eventoExistente === null) {
        throw new ErrorEventoNoEncontrado();
      }

      const ahora = this.reloj.ahora();
      eventoExistente.publicar(ahora);

      return this.repositorioEventos.actualizarEstadoEvento(eventoExistente);
    });

    return this.mapearASalidaDTO(eventoActualizado);
  }

  public async consultarEventosAdministracion(
    _consulta: ConsultarEventosAdministracionEntradaDTO
  ): Promise<ConsultarEventosAdministracionSalidaDTO> {
    const ahora = this.reloj.ahora();
    const eventos = await this.repositorioEventos.listarTodosLosEventos();

    if (eventos.length === 0) {
      return { eventos: [], mensaje: 'No hay eventos registrados.' };
    }

    const eventosOrdenados = [...eventos].sort(Evento.compararCronologicamente);

    const localidadIds = eventosOrdenados.flatMap((evento) =>
      evento.localidades.map((localidad) => this.obtenerIdLocalidadPersistida(localidad))
    );

    const desgloseParaLocalidades =
      await this.repositorioReservas.contarDesgloseReservasPorLocalidades(localidadIds, ahora);

    return {
      eventos: eventosOrdenados.map((evento) =>
        this.mapearAEventoAdministracionSalidaDTO(evento, desgloseParaLocalidades)
      ),
    };
  }

  private resolverIdentificadorEvento(identificador: number | string): number {
    if (typeof identificador === 'number') {
      if (Number.isNaN(identificador)) {
        throw new ErrorDominio('El identificador del evento a publicar no es válido.');
      }
      if (
        !Number.isInteger(identificador) ||
        identificador <= 0 ||
        identificador > MAX_ID_ENTERO_POSTGRES
      ) {
        throw new ErrorEventoNoEncontrado();
      }
      return identificador;
    }

    if (typeof identificador === 'string') {
      const texto = identificador.trim();
      if (texto.length === 0) {
        throw new ErrorDominio('El identificador del evento a publicar es obligatorio.');
      }
      if (!PATRON_ENTERO_POSITIVO.test(texto)) {
        throw new ErrorEventoNoEncontrado();
      }
      const numero = Number(texto);
      if (!Number.isSafeInteger(numero) || numero <= 0 || numero > MAX_ID_ENTERO_POSTGRES) {
        throw new ErrorEventoNoEncontrado();
      }
      return numero;
    }

    throw new ErrorDominio('El identificador del evento a publicar es obligatorio.');
  }

  private mapearAEventoAdministracionSalidaDTO(
    evento: Evento,
    desgloseParaLocalidades: ReadonlyMap<number, DesgloseReservasLocalidad>
  ): EventoAdministracionSalidaDTO {
    if (evento.id === null) {
      throw new Error('El evento persistido no cuenta con identificador asignado.');
    }

    const localidadesSalida: LocalidadAdministracionSalidaDTO[] = evento.localidades.map(
      (localidad) => {
        const localidadId = this.obtenerIdLocalidadPersistida(localidad);
        const desglose = desgloseParaLocalidades.get(localidadId);
        return {
          id: localidadId,
          nombre: localidad.nombre,
          aforo: localidad.aforo,
          boletasPagadas: desglose?.boletasPagadas ?? 0,
          reservasVigentes: desglose?.reservasVigentes ?? 0,
          boletasEnReservasVigentes: desglose?.boletasEnReservasVigentes ?? 0,
        };
      }
    );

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

  private obtenerIdLocalidadPersistida(localidad: Localidad): number {
    if (localidad.id === null) {
      throw new Error('La localidad persistida no cuenta con identificador asignado.');
    }
    return localidad.id;
  }

  private mapearASalidaDTO(
    evento: Evento
  ): EventoRegistradoSalidaDTO & EventoPublicadoSalidaDTO {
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
