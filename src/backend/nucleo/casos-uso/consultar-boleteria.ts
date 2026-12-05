import { Boleta } from '../dominio/boleta';
import { Comprador } from '../dominio/comprador';
import { Evento } from '../dominio/evento';
import { ErrorDominio } from '../dominio/errores';
import { Pago } from '../dominio/pago';
import { Reserva } from '../dominio/reserva';
import {
  BoletaConsultadaDTO,
  ConsultarCarteleraEntradaDTO,
  ConsultarCarteleraSalidaDTO,
  ConsultarReservaEntradaDTO,
  ConsultarReservaSalidaDTO,
  EventoCarteleraSalidaDTO,
  ReservaConsultadaDTO,
  LocalidadCarteleraSalidaDTO,
  PuertoConsultaBoleteria,
} from '../puertos/entrada/puerto-consulta-boleteria';
import { PuertoGeneradorQR } from '../puertos/salida/puerto-generador-qr';
import { RepositorioPagosYBoletas } from '../puertos/salida/repositorio-pagos-y-boletas';
import { PuertoReloj } from '../puertos/salida/puerto-reloj';
import { RepositorioEventos } from '../puertos/salida/repositorio-eventos';
import {
  RepositorioReservas,
  RepositorioReservasParaPago,
} from '../puertos/salida/repositorio-reservas';

export interface DependenciasConsultarBoleteria {
  repositorioEventos: RepositorioEventos;
  repositorioReservas: RepositorioReservas &
    Pick<RepositorioReservasParaPago, 'obtenerCorreoCompradorPorReserva'>;
  reloj: PuertoReloj;
  repositorioPagosYBoletas?: RepositorioPagosYBoletas;
  generadorQR?: PuertoGeneradorQR;
}

const MENSAJE_CARTELERA_VACIA = 'No hay eventos publicados disponibles en este momento.';
const MENSAJE_SIN_RESERVAS = 'No se encontraron reservas asociadas a los datos ingresados.';
const MENSAJE_CRITERIOS_INVALIDOS =
  'Debe ingresar el número de documento acompañado del código de reserva o de un correo electrónico válido.';

/** Caso de uso para consultar la cartelera pública de eventos publicados y cupo vigente. */
export class ConsultarBoleteriaUseCase implements PuertoConsultaBoleteria {
  private readonly repositorioEventos: RepositorioEventos;
  private readonly repositorioReservas: DependenciasConsultarBoleteria['repositorioReservas'];
  private readonly reloj: PuertoReloj;
  private readonly repositorioPagosYBoletas: RepositorioPagosYBoletas | undefined;
  private readonly generadorQR: PuertoGeneradorQR | undefined;

  public constructor(dependencias: DependenciasConsultarBoleteria) {
    this.repositorioEventos = dependencias.repositorioEventos;
    this.repositorioReservas = dependencias.repositorioReservas;
    this.reloj = dependencias.reloj;
    this.repositorioPagosYBoletas = dependencias.repositorioPagosYBoletas;
    this.generadorQR = dependencias.generadorQR;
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

  public async consultarReservasComprador(
    consulta: ConsultarReservaEntradaDTO
  ): Promise<ConsultarReservaSalidaDTO> {
    if (!consulta || typeof consulta !== 'object') {
      throw new ErrorDominio(MENSAJE_CRITERIOS_INVALIDOS);
    }

    const criterios = Comprador.normalizarCriteriosConsulta({
      documento: consulta.documento,
      correo: consulta.correo,
    });
    const codigoReserva =
      typeof consulta.codigoReserva === 'string'
        ? consulta.codigoReserva.trim().toUpperCase()
        : '';
    const correo = criterios.correo ?? '';
    const correoProporcionado = correo.length > 0;
    const correoValido = correoProporcionado && Comprador.esCorreoValido(correo);

    if (criterios.documento.length === 0 || (codigoReserva.length === 0 && !correoValido)) {
      throw new ErrorDominio(MENSAJE_CRITERIOS_INVALIDOS);
    }

    const reservas = await this.buscarReservasPorCriterios(
      criterios.documento,
      codigoReserva,
      correo,
      correoProporcionado
    );
    if (reservas.length === 0) {
      return this.crearResultadoSinReservas();
    }

    return this.mapearReservasConsultadas(reservas, criterios.documento);
  }

  private async buscarReservasPorCriterios(
    documento: string,
    codigoReserva: string,
    correo: string,
    correoProporcionado: boolean
  ): Promise<Reserva[]> {
    if (codigoReserva.length > 0) {
      const buscarPorDocumentoYCodigo = this.repositorioReservas.buscarPorDocumentoYCodigo;
      if (buscarPorDocumentoYCodigo === undefined) {
        throw new Error('El repositorio de reservas no implementa la búsqueda por documento y código.');
      }

      const reserva = await buscarPorDocumentoYCodigo.call(
        this.repositorioReservas,
        documento,
        codigoReserva
      );
      if (reserva === null) {
        return [];
      }
      if (!correoProporcionado) {
        return [reserva];
      }

      const listarPorDocumentoYCorreo = this.repositorioReservas.listarPorDocumentoYCorreo;
      if (listarPorDocumentoYCorreo === undefined) {
        throw new Error('El repositorio de reservas no implementa la búsqueda por documento y correo.');
      }

      const reservasPorCorreo = await listarPorDocumentoYCorreo.call(
        this.repositorioReservas,
        documento,
        correo
      );
      return reservasPorCorreo.some((item) => item.id === reserva.id) ? [reserva] : [];
    }

    const listarPorDocumentoYCorreo = this.repositorioReservas.listarPorDocumentoYCorreo;
    if (listarPorDocumentoYCorreo === undefined) {
      throw new Error('El repositorio de reservas no implementa la búsqueda por documento y correo.');
    }

    return listarPorDocumentoYCorreo.call(this.repositorioReservas, documento, correo);
  }

  private crearResultadoSinReservas(): ConsultarReservaSalidaDTO {
    return {
      encontrado: false,
      mensaje: MENSAJE_SIN_RESERVAS,
      comprador: null,
      reservas: [],
    };
  }

  private async mapearReservasConsultadas(
    reservas: readonly Reserva[],
    documento: string
  ): Promise<ConsultarReservaSalidaDTO> {
    const reservaIds = reservas.map((reserva) => {
      if (reserva.id === null || reserva.codigo === null) {
        throw new Error('La reserva consultada no cuenta con identificadores persistidos.');
      }
      return reserva.id;
    });
    const primeraReservaId = reservaIds[0];
    if (primeraReservaId === undefined) {
      throw new Error('Se requiere al menos una reserva para construir el resultado de consulta.');
    }

    const repositorioPagosYBoletas = this.repositorioPagosYBoletas;
    if (repositorioPagosYBoletas === undefined) {
      throw new Error('El repositorio de pagos y boletas no está configurado para la consulta.');
    }

    const listarPagosPorReservas = repositorioPagosYBoletas.listarPagosPorReservas;
    if (listarPagosPorReservas === undefined) {
      throw new Error('El repositorio de pagos no implementa la lectura por reservas.');
    }
    const listarBoletasPorReservas = repositorioPagosYBoletas.listarBoletasPorReservas;
    if (listarBoletasPorReservas === undefined) {
      throw new Error('El repositorio de boletas no implementa la lectura por reservas.');
    }

    const [pagos, boletas] = await Promise.all([
      listarPagosPorReservas.call(repositorioPagosYBoletas, reservaIds),
      listarBoletasPorReservas.call(repositorioPagosYBoletas, reservaIds),
    ]);

    const correoComprador = await this.repositorioReservas.obtenerCorreoCompradorPorReserva(
      primeraReservaId
    );
    if (correoComprador === null) {
      throw new Error('No fue posible obtener el correo del comprador de la reserva consultada.');
    }

    const eventoIds = [...new Set(reservas.map((reserva) => reserva.eventoId))];
    const eventos = await Promise.all(
      eventoIds.map((eventoId) => this.repositorioEventos.buscarEventoPorId(eventoId))
    );
    const eventosPorId = new Map<number, Evento>();
    for (const evento of eventos) {
      if (evento === null || evento.id === null) {
        throw new Error('No fue posible obtener el evento asociado a una reserva consultada.');
      }
      eventosPorId.set(evento.id, evento);
    }

    const pagosPorReserva = this.agruparPorReserva(pagos);
    const boletasPorReserva = this.agruparPorReserva(boletas);
    const ahora = this.reloj.ahora();
    const reservasDTO = await Promise.all(
      reservas.map(async (reserva) => {
        if (reserva.id === null || reserva.codigo === null) {
          throw new Error('La reserva consultada no cuenta con identificadores persistidos.');
        }

        const evento = eventosPorId.get(reserva.eventoId);
        if (evento === undefined) {
          throw new Error('No fue posible obtener el evento asociado a una reserva consultada.');
        }

        const pagosReserva = pagosPorReserva.get(reserva.id) ?? [];
        const boletasReserva = boletasPorReserva.get(reserva.id) ?? [];
        const habilitacionPago = reserva.evaluarHabilitacionPago(
          ahora,
          evento,
          pagosReserva.some((pago) => pago.estado === 'pendiente'),
          pagosReserva.some((pago) => pago.estado === 'aprobado')
        );
        const boletasDTO = await this.mapearBoletasConsultadas(boletasReserva);
        const ultimoPago = pagosReserva
          .slice()
          .sort(
            (primero, segundo) =>
              segundo.fechaRegistro.getTime() - primero.fechaRegistro.getTime() ||
              (segundo.id ?? 0) - (primero.id ?? 0)
          )[0];

        return {
          codigo: reserva.codigo,
          estado: habilitacionPago.estadoEfectivo,
          evento: {
            nombre: evento.nombre,
            fecha: evento.fecha,
            horaInicio: evento.horaInicio,
            lugar: evento.lugar,
            estado: evento.estado,
          },
          localidad: evento.buscarLocalidadPorId(reserva.localidadId).nombre,
          cantidadBoletas: reserva.cantidadBoletas,
          descuentoAplicadoCOP: reserva.descuentoAplicadoCOP,
          valorTotalCOP: reserva.valorTotalCOP,
          expiraEn: reserva.expiraEn.toISOString(),
          fechaCreacion: reserva.fechaCreacion.toISOString(),
          ultimoPago:
            ultimoPago === undefined
              ? null
              : { estado: ultimoPago.estado, montoCOP: ultimoPago.montoCOP },
          ventaCerrada: habilitacionPago.ventaCerrada,
          puedeIniciarPago: habilitacionPago.puedeIniciarPago,
          motivoPagoDeshabilitado: habilitacionPago.motivoPagoDeshabilitado,
          boletas: boletasDTO,
        } satisfies ReservaConsultadaDTO;
      })
    );

    return {
      encontrado: true,
      mensaje: null,
      comprador: {
        documento,
        correoEnmascarado: Comprador.enmascararCorreo(correoComprador),
      },
      reservas: reservasDTO,
    };
  }

  private async mapearBoletasConsultadas(
    boletas: readonly Boleta[]
  ): Promise<BoletaConsultadaDTO[]> {
    const generadorQR = this.generadorQR;
    const requiereQR = boletas.some((boleta) => boleta.estado === 'emitida');
    if (requiereQR && generadorQR === undefined) {
      throw new Error('El generador QR no está configurado para consultar boletas emitidas.');
    }

    return Promise.all(boletas.map(async (boleta) => {
      let qrDataUrl: string | null = null;
      if (boleta.estado === 'emitida') {
        if (generadorQR === undefined) {
          throw new Error('El generador QR no está configurado para consultar boletas emitidas.');
        }
        qrDataUrl = await generadorQR.generarImagenQR(boleta.codigoUnico);
      }

      return {
        codigoUnico: boleta.codigoUnico,
        precioPagadoCOP: boleta.precioPagadoCOP,
        esTarifaPreferencial: boleta.esTarifaPreferencial,
        estado: boleta.estado,
        qrDataUrl,
      };
    }));
  }

  private agruparPorReserva<T extends { readonly reservaId: number }>(
    elementos: readonly T[]
  ): Map<number, T[]> {
    const agrupados = new Map<number, T[]>();
    for (const elemento of elementos) {
      const grupo = agrupados.get(elemento.reservaId) ?? [];
      grupo.push(elemento);
      agrupados.set(elemento.reservaId, grupo);
    }
    return agrupados;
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
