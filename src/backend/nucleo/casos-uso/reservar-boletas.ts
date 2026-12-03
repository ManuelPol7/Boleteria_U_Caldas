import { Comprador, DatosContactoValidados } from '../dominio/comprador';
import {
  ErrorDominio,
  ErrorEventoNoEncontrado,
  ErrorLocalidadNoEncontrada,
} from '../dominio/errores';
import { ResolvedorPoliticaDescuento } from '../dominio/politica-descuento';
import { Reserva } from '../dominio/reserva';
import {
  PuertoReservarBoletas,
  ReservaCreadaSalidaDTO,
  ReservarBoletasEntradaDTO,
} from '../puertos/entrada/puerto-reservar-boletas';
import { GestorTransacciones } from '../puertos/salida/gestor-transacciones';
import { PuertoReloj } from '../puertos/salida/puerto-reloj';
import { PuertoSIA } from '../puertos/salida/puerto-sia';
import { BloqueadorEventoParaActualizar } from '../puertos/salida/repositorio-eventos';
import {
  EscrituraReservas,
  ReservaGuardadaResultado,
} from '../puertos/salida/repositorio-reservas';

export interface DependenciasReservarBoletas {
  readonly puertoSIA: PuertoSIA;
  readonly bloqueadorEventos: BloqueadorEventoParaActualizar;
  readonly escrituraReservas: EscrituraReservas;
  readonly gestorTransacciones: GestorTransacciones;
  readonly reloj: PuertoReloj;
  readonly resolvedorPoliticaDescuento: ResolvedorPoliticaDescuento;
}

interface SolicitudValidadaReserva {
  readonly eventoId: number;
  readonly localidadId: number;
  readonly cantidadBoletas: number;
  readonly datosComprador: DatosContactoValidados;
}

function validarIdentificadorPositivo(
  valor: number,
  mensajeTipoInvalido: string,
  errorNoEncontrado: () => ErrorDominio
): number {
  if (typeof valor !== 'number' || Number.isNaN(valor)) {
    throw new ErrorDominio(mensajeTipoInvalido);
  }
  if (!Number.isInteger(valor) || valor <= 0) {
    throw errorNoEncontrado();
  }
  return valor;
}

/** Caso de uso CU-04: consulta al SIA fuera de bloqueo, bloquea en orden canónico y aparta 10 minutos. */
export class ReservarBoletasUseCase implements PuertoReservarBoletas {
  private readonly puertoSIA: PuertoSIA;
  private readonly bloqueadorEventos: BloqueadorEventoParaActualizar;
  private readonly escrituraReservas: EscrituraReservas;
  private readonly gestorTransacciones: GestorTransacciones;
  private readonly reloj: PuertoReloj;
  private readonly resolvedorPoliticaDescuento: ResolvedorPoliticaDescuento;

  public constructor(dependencias: DependenciasReservarBoletas) {
    this.puertoSIA = dependencias.puertoSIA;
    this.bloqueadorEventos = dependencias.bloqueadorEventos;
    this.escrituraReservas = dependencias.escrituraReservas;
    this.gestorTransacciones = dependencias.gestorTransacciones;
    this.reloj = dependencias.reloj;
    this.resolvedorPoliticaDescuento = dependencias.resolvedorPoliticaDescuento;
  }

  public async reservarBoletas(
    comando: ReservarBoletasEntradaDTO
  ): Promise<ReservaCreadaSalidaDTO> {
    const solicitud = this.validarEntrada(comando);

    // Consulta externa fuera de la transacción de base de datos (ADR-005, ADR-006).
    const tipoPublico = await this.puertoSIA.consultarVinculoPorDocumento(
      solicitud.datosComprador.documento
    );

    const comprador = Comprador.crearNuevo({
      ...solicitud.datosComprador,
      tipoPublico,
    });

    const resultado = await this.ejecutarReservaTransaccional(solicitud, comprador);
    return this.mapearASalidaDTO(resultado.guardada, resultado.localidadNombre);
  }

  private validarEntrada(comando: ReservarBoletasEntradaDTO): SolicitudValidadaReserva {
    if (!comando || typeof comando !== 'object') {
      throw new ErrorDominio('Los datos de la solicitud de reserva son obligatorios.');
    }

    const eventoId = validarIdentificadorPositivo(
      comando.eventoId,
      'El identificador del evento es obligatorio y debe ser numérico.',
      () => new ErrorEventoNoEncontrado()
    );
    const localidadId = validarIdentificadorPositivo(
      comando.localidadId,
      'El identificador de la localidad es obligatorio y debe ser numérico.',
      () => new ErrorLocalidadNoEncontrada()
    );

    Reserva.validarCantidadBoletas(comando.cantidadBoletas);

    const datosComprador = Comprador.validarDatosContactoYConsentimiento({
      documento: comando.documento,
      correo: comando.correo,
      celular: comando.celular,
      consentimientoDatos: comando.consentimientoDatos,
    });

    return {
      eventoId,
      localidadId,
      cantidadBoletas: comando.cantidadBoletas,
      datosComprador,
    };
  }

  private async ejecutarReservaTransaccional(
    solicitud: SolicitudValidadaReserva,
    comprador: Comprador
  ): Promise<{ guardada: ReservaGuardadaResultado; localidadNombre: string }> {
    return this.gestorTransacciones.ejecutarEnTransaccion(async () => {
      const evento = await this.bloqueadorEventos.buscarEventoPorIdParaActualizar(
        solicitud.eventoId
      );

      if (evento === null) {
        throw new ErrorEventoNoEncontrado();
      }

      const ahora = this.reloj.ahora();
      evento.validarHabilitadoParaReservar(ahora);
      evento.buscarLocalidadPorId(solicitud.localidadId);

      await this.escrituraReservas.vencerReservasExpiradasPorEvento(solicitud.eventoId, ahora);

      const boletasOcupadas = await this.escrituraReservas.contarBoletasOcupadasEnLocalidad(
        solicitud.localidadId,
        ahora
      );

      const localidad = evento.validarCupoDisponible(
        solicitud.localidadId,
        boletasOcupadas,
        solicitud.cantidadBoletas
      );

      const resumenComprador = await this.escrituraReservas.consultarResumenCompradorEnEvento(
        solicitud.eventoId,
        comprador.documento,
        ahora
      );

      evento.validarTopeBoletasComprador(
        resumenComprador.boletasAcumuladas,
        solicitud.cantidadBoletas
      );

      const puedeAplicarDescuento = evento.compradorPuedeAplicarDescuento(
        resumenComprador.yaUsoDescuento
      );
      const politicaDescuento = this.resolvedorPoliticaDescuento.resolver(
        comprador.tipoPublico,
        puedeAplicarDescuento
      );

      const nuevaReserva = Reserva.crearVigente(
        {
          eventoId: solicitud.eventoId,
          localidadId: solicitud.localidadId,
          precioUnitarioCOP: localidad.precioCOP,
          cantidadBoletas: solicitud.cantidadBoletas,
          politicaDescuento,
        },
        ahora
      );

      const guardada = await this.escrituraReservas.guardarCompradorYReserva(
        comprador,
        nuevaReserva
      );

      return {
        guardada,
        localidadNombre: localidad.nombre,
      };
    });
  }

  private mapearASalidaDTO(
    guardada: ReservaGuardadaResultado,
    localidadNombre: string
  ): ReservaCreadaSalidaDTO {
    const { comprador, reserva } = guardada;
    if (reserva.id === null || reserva.codigo === null) {
      throw new Error('La reserva persistida no cuenta con identificador o código asignado.');
    }

    return {
      id: reserva.id,
      codigo: reserva.codigo,
      eventoId: reserva.eventoId,
      localidadId: reserva.localidadId,
      localidadNombre,
      documento: comprador.documento,
      tipoPublico: comprador.tipoPublico,
      cantidadBoletas: reserva.cantidadBoletas,
      valorTotalCOP: reserva.valorTotalCOP,
      descuentoAplicadoCOP: reserva.descuentoAplicadoCOP,
      fechaCreacion: reserva.fechaCreacion.toISOString(),
      expiraEn: reserva.expiraEn.toISOString(),
      estado: reserva.estado,
    };
  }
}
