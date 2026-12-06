import { ErrorDominio, ErrorEventoNoEncontrado } from '../dominio/errores';
import { Evento } from '../dominio/evento';
import { Localidad } from '../dominio/localidad';
import { Reserva } from '../dominio/reserva';
import {
  CancelarEventoEntradaDTO,
  CancelarEventoSalidaDTO,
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
import { PuertoMensajeria } from '../puertos/salida/puerto-mensajeria';
import { PuertoPasarelaPago } from '../puertos/salida/puerto-pasarela-pago';
import { PuertoReloj } from '../puertos/salida/puerto-reloj';
import { RepositorioEventos } from '../puertos/salida/repositorio-eventos';
import {
  ConsultaPagosYBoletasParaCancelacion,
  PagoConReserva,
  RepositorioPagosYBoletas,
} from '../puertos/salida/repositorio-pagos-y-boletas';
import {
  DesgloseReservasLocalidad,
  RepositorioReservas,
  RepositorioReservasParaPago,
} from '../puertos/salida/repositorio-reservas';

const MAX_ID_ENTERO_POSTGRES = 2147483647;
const PATRON_ENTERO_POSITIVO = /^\d+$/;

export interface DependenciasGestionEventos {
  repositorioEventos: RepositorioEventos;
  repositorioReservas: RepositorioReservas &
    Pick<RepositorioReservasParaPago, 'obtenerCorreoCompradorPorReserva'>;
  repositorioPagosYBoletas: RepositorioPagosYBoletas &
    ConsultaPagosYBoletasParaCancelacion;
  gestorTransacciones: GestorTransacciones;
  reloj: PuertoReloj;
  pasarelasPorId: ReadonlyMap<string, PuertoPasarelaPago>;
  mensajeria: PuertoMensajeria;
}

interface ResultadoCancelacionTransaccional {
  readonly evento: Evento;
  readonly reservas: readonly Reserva[];
  readonly pagosAprobados: readonly PagoConReserva[];
}

export class GestionEventosUseCase implements PuertoGestionEventos {
  private readonly repositorioEventos: RepositorioEventos;
  private readonly repositorioReservas: DependenciasGestionEventos['repositorioReservas'];
  private readonly repositorioPagosYBoletas: DependenciasGestionEventos['repositorioPagosYBoletas'];
  private readonly gestorTransacciones: GestorTransacciones;
  private readonly reloj: PuertoReloj;
  private readonly pasarelasPorId: ReadonlyMap<string, PuertoPasarelaPago>;
  private readonly mensajeria: PuertoMensajeria;

  public constructor(dependencias: DependenciasGestionEventos) {
    this.repositorioEventos = dependencias.repositorioEventos;
    this.repositorioReservas = dependencias.repositorioReservas;
    this.repositorioPagosYBoletas = dependencias.repositorioPagosYBoletas;
    this.gestorTransacciones = dependencias.gestorTransacciones;
    this.reloj = dependencias.reloj;
    this.pasarelasPorId = dependencias.pasarelasPorId;
    this.mensajeria = dependencias.mensajeria;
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

  public async cancelarEvento(
    comando: CancelarEventoEntradaDTO
  ): Promise<CancelarEventoSalidaDTO> {
    if (!comando || typeof comando !== 'object') {
      throw new ErrorDominio('El identificador del evento a cancelar es obligatorio.');
    }

    const eventoId = this.resolverIdentificadorEvento(comando.eventoId, 'cancelar');
    const resultadoTransaccional =
      await this.gestorTransacciones.ejecutarEnTransaccion<ResultadoCancelacionTransaccional>(
        async () => {
          const evento = await this.repositorioEventos.buscarEventoPorIdParaActualizar(eventoId);
          if (evento === null) {
            throw new ErrorEventoNoEncontrado();
          }

          evento.cancelar();
          const ahora = this.reloj.ahora();
          // T-14: resuelve primero las reservas 'vigente' cuyo expiraEn ya venció pero que
          // nadie había tocado todavía, para no cancelarlas ni notificarlas como si estuvieran
          // activas (mismo criterio de vencimiento perezoso que ya aplican CU-04 y CU-06).
          await this.repositorioReservas.vencerReservasExpiradasPorEvento(eventoId, ahora);
          const reservas = await this.repositorioReservas.obtenerReservasActivasPorEvento(eventoId);
          const reservasVigentes = reservas.filter((reserva) => reserva.estado === 'vigente');
          const reservasPagadas = reservas.filter((reserva) => reserva.estado === 'pagada');
          const reservasAfectadas = [...reservasVigentes, ...reservasPagadas];
          const reservaIds = reservasAfectadas.map((reserva) =>
            this.obtenerIdPersistido(reserva.id, 'La reserva')
          );
          const reservaPagadaIds = reservasPagadas.map((reserva) =>
            this.obtenerIdPersistido(reserva.id, 'La reserva')
          );

          const pagosAprobados =
            reservaPagadaIds.length === 0
              ? []
              : await this.repositorioPagosYBoletas.obtenerPagosAprobadosPorReservas(
                  reservaPagadaIds
                );
          const boletasEmitidas =
            reservaPagadaIds.length === 0
              ? []
              : await this.repositorioPagosYBoletas.obtenerBoletasEmitidasPorReservas(
                  reservaPagadaIds
                );

          for (const reserva of reservasAfectadas) {
            reserva.cancelar();
          }

          const eventoActualizado = await this.repositorioEventos.actualizarEstadoEvento(evento);
          const reservasActualizadas =
            reservaIds.length === 0
              ? 0
              : await this.repositorioReservas.cancelarReservasMasivamente(reservaIds);
          if (reservasActualizadas !== reservaIds.length) {
            throw new Error(
              `Se esperaban cancelar ${reservaIds.length} reservas, pero se actualizaron ${reservasActualizadas}.`
            );
          }

          if (boletasEmitidas.length > 0) {
            const boletasAnuladas =
              await this.repositorioPagosYBoletas.anularBoletasPorReservas(reservaPagadaIds);
            if (boletasAnuladas !== boletasEmitidas.length) {
              throw new Error(
                `Se esperaban anular ${boletasEmitidas.length} boletas, pero se actualizaron ${boletasAnuladas}.`
              );
            }
          }

          if (pagosAprobados.length > 0) {
            const pagoIds = pagosAprobados.map((pago) => pago.pagoId);
            const pagosActualizados =
              await this.repositorioPagosYBoletas.marcarPagosComoReembolsados(pagoIds);
            if (pagosActualizados !== pagosAprobados.length) {
              throw new Error(
                `Se esperaban marcar ${pagosAprobados.length} pagos como reembolsados, pero se actualizaron ${pagosActualizados}.`
              );
            }
          }

          return {
            evento: eventoActualizado,
            reservas: reservasAfectadas,
            pagosAprobados,
          };
        }
      );

    const montoReembolsadoPorReserva = new Map<number, number>();
    let reembolsosEjecutados = 0;
    for (const pago of resultadoTransaccional.pagosAprobados) {
      const pasarela = this.pasarelasPorId.get(pago.pasarelaId);
      if (pasarela === undefined) {
        throw new Error(
          `No se encontró una pasarela registrada para el pago ${pago.pagoId} (${pago.pasarelaId}).`
        );
      }
      if (pago.referenciaExterna === null) {
        throw new Error(`El pago ${pago.pagoId} no tiene referencia externa para reembolsarse.`);
      }

      const resultadoReembolso = await pasarela.reembolsar({
        pasarelaId: pago.pasarelaId,
        referenciaExterna: pago.referenciaExterna,
        montoCOP: pago.montoCOP,
      });
      if (!resultadoReembolso.exito) {
        throw new Error(
          `No se pudo reembolsar el pago ${pago.pagoId}: ${resultadoReembolso.mensaje}`
        );
      }

      const montoAcumulado = montoReembolsadoPorReserva.get(pago.reservaId) ?? 0;
      montoReembolsadoPorReserva.set(pago.reservaId, montoAcumulado + pago.montoCOP);
      reembolsosEjecutados += 1;
    }

    let notificacionesEnviadas = 0;
    for (const reserva of resultadoTransaccional.reservas) {
      const reservaId = this.obtenerIdPersistido(reserva.id, 'La reserva');
      if (reserva.codigo === null) {
        throw new Error(`La reserva ${reservaId} no cuenta con código para notificar.`);
      }
      const correoComprador =
        await this.repositorioReservas.obtenerCorreoCompradorPorReserva(reservaId);
      if (correoComprador === null) {
        throw new Error(`No se encontró el correo del comprador de la reserva ${reservaId}.`);
      }

      const montoReembolsadoCOP = montoReembolsadoPorReserva.get(reservaId) ?? 0;
      await this.mensajeria.enviarNotificacionCancelacionEvento({
        eventoId: this.obtenerIdPersistido(resultadoTransaccional.evento.id, 'El evento'),
        nombreEvento: resultadoTransaccional.evento.nombre,
        fechaEvento: resultadoTransaccional.evento.fecha,
        horaInicioEvento: resultadoTransaccional.evento.horaInicio,
        lugarEvento: resultadoTransaccional.evento.lugar,
        codigoReserva: reserva.codigo,
        cantidadBoletas: reserva.cantidadBoletas,
        correoComprador,
        huboReembolso: montoReembolsadoCOP > 0,
        montoReembolsadoCOP,
      });
      notificacionesEnviadas += 1;
    }

    return {
      id: this.obtenerIdPersistido(resultadoTransaccional.evento.id, 'El evento'),
      nombre: resultadoTransaccional.evento.nombre,
      estado: resultadoTransaccional.evento.estado,
      reservasCanceladas: resultadoTransaccional.reservas.length,
      reembolsosEjecutados,
      notificacionesEnviadas,
    };
  }

  private resolverIdentificadorEvento(
    identificador: number | string,
    accion: 'publicar' | 'cancelar' = 'publicar'
  ): number {
    if (typeof identificador === 'number') {
      if (Number.isNaN(identificador)) {
        throw new ErrorDominio(`El identificador del evento a ${accion} no es válido.`);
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
        throw new ErrorDominio(`El identificador del evento a ${accion} es obligatorio.`);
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

    throw new ErrorDominio(`El identificador del evento a ${accion} es obligatorio.`);
  }

  private obtenerIdPersistido(id: number | null, entidad: string): number {
    if (id === null) {
      throw new Error(`${entidad} persistida sin identificador asignado.`);
    }
    return id;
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
