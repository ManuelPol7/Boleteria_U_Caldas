import { Comprador } from '../dominio/comprador';
import {
  ErrorDominio,
  ErrorEventoNoEncontrado,
  ErrorLocalidadNoEncontrada,
} from '../dominio/errores';
import { Reserva } from '../dominio/reserva';
import {
  PuertoReservarBoletas,
  ReservaCreadaSalidaDTO,
  ReservarBoletasEntradaDTO,
} from '../puertos/entrada/puerto-reservar-boletas';
import { GestorTransacciones } from '../puertos/salida/gestor-transacciones';
import { PuertoReloj } from '../puertos/salida/puerto-reloj';
import { PuertoSIA } from '../puertos/salida/puerto-sia';
import { RepositorioEventos } from '../puertos/salida/repositorio-eventos';
import { RepositorioReservas } from '../puertos/salida/repositorio-reservas';

const MAX_ID_ENTERO_POSTGRES = 2147483647;

export interface DependenciasReservarBoletas {
  readonly puertoSIA: PuertoSIA;
  readonly repositorioEventos: RepositorioEventos;
  readonly repositorioReservas: RepositorioReservas;
  readonly gestorTransacciones: GestorTransacciones;
  readonly reloj: PuertoReloj;
}

function validarIdentificadorEntero(
  valor: number,
  mensajeTipoInvalido: string,
  errorNoEncontrado: () => ErrorDominio
): number {
  if (typeof valor !== 'number' || Number.isNaN(valor)) {
    throw new ErrorDominio(mensajeTipoInvalido);
  }
  if (!Number.isInteger(valor) || valor <= 0 || valor > MAX_ID_ENTERO_POSTGRES) {
    throw errorNoEncontrado();
  }
  return valor;
}

/** Caso de uso CU-04: consulta al SIA fuera de bloqueo, bloquea en orden canónico y aparta 10 minutos. */
export class ReservarBoletasUseCase implements PuertoReservarBoletas {
  private readonly puertoSIA: PuertoSIA;
  private readonly repositorioEventos: RepositorioEventos;
  private readonly repositorioReservas: RepositorioReservas;
  private readonly gestorTransacciones: GestorTransacciones;
  private readonly reloj: PuertoReloj;

  public constructor(dependencias: DependenciasReservarBoletas) {
    this.puertoSIA = dependencias.puertoSIA;
    this.repositorioEventos = dependencias.repositorioEventos;
    this.repositorioReservas = dependencias.repositorioReservas;
    this.gestorTransacciones = dependencias.gestorTransacciones;
    this.reloj = dependencias.reloj;
  }

  public async reservarBoletas(
    comando: ReservarBoletasEntradaDTO
  ): Promise<ReservaCreadaSalidaDTO> {
    if (!comando || typeof comando !== 'object') {
      throw new ErrorDominio('Los datos de la solicitud de reserva son obligatorios.');
    }

    const eventoId = validarIdentificadorEntero(
      comando.eventoId,
      'El identificador del evento es obligatorio y debe ser numérico.',
      () => new ErrorEventoNoEncontrado()
    );
    const localidadId = validarIdentificadorEntero(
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

    // Consulta externa fuera de la transacción de base de datos (ADR-005, ADR-006).
    const tipoPublico = await this.puertoSIA.consultarVinculoPorDocumento(
      datosComprador.documento
    );

    const comprador = Comprador.crearNuevo({
      ...datosComprador,
      tipoPublico,
    });

    const resultado = await this.gestorTransacciones.ejecutarEnTransaccion(async () => {
      const evento = await this.repositorioEventos.buscarEventoYLocalidadParaActualizar(
        eventoId,
        localidadId
      );

      if (evento === null) {
        throw new ErrorEventoNoEncontrado();
      }

      const ahora = this.reloj.ahora();
      evento.validarHabilitadoParaReservar(ahora);
      evento.buscarLocalidadPorId(localidadId);

      await this.repositorioReservas.vencerReservasExpiradasPorEvento(eventoId, ahora);

      const boletasOcupadas = await this.repositorioReservas.contarBoletasOcupadasEnLocalidad(
        localidadId,
        ahora
      );

      const localidad = evento.validarCupoDisponible(
        localidadId,
        boletasOcupadas,
        comando.cantidadBoletas
      );

      const resumenComprador = await this.repositorioReservas.consultarResumenCompradorEnEvento(
        eventoId,
        comprador.documento,
        ahora
      );

      evento.validarTopeBoletasComprador(
        resumenComprador.boletasAcumuladas,
        comando.cantidadBoletas
      );

      const puedeAplicarDescuento = evento.compradorPuedeAplicarDescuento(
        resumenComprador.yaUsoDescuento
      );

      const nuevaReserva = Reserva.crearVigente(
        {
          eventoId,
          localidadId,
          precioUnitarioCOP: localidad.precioCOP,
          cantidadBoletas: comando.cantidadBoletas,
          tipoPublico: comprador.tipoPublico,
          puedeAplicarDescuento,
        },
        ahora
      );

      const guardada = await this.repositorioReservas.guardarCompradorYReserva(
        comprador,
        nuevaReserva
      );

      return {
        guardada,
        localidadNombre: localidad.nombre,
      };
    });

    const { comprador: compradorPersistido, reserva: reservaPersistida } = resultado.guardada;
    if (reservaPersistida.id === null || reservaPersistida.codigo === null) {
      throw new Error('La reserva persistida no cuenta con identificador o código asignado.');
    }

    return {
      id: reservaPersistida.id,
      codigo: reservaPersistida.codigo,
      eventoId: reservaPersistida.eventoId,
      localidadId: reservaPersistida.localidadId,
      localidadNombre: resultado.localidadNombre,
      documento: compradorPersistido.documento,
      tipoPublico: compradorPersistido.tipoPublico,
      cantidadBoletas: reservaPersistida.cantidadBoletas,
      valorTotalCOP: reservaPersistida.valorTotalCOP,
      descuentoAplicadoCOP: reservaPersistida.descuentoAplicadoCOP,
      fechaCreacion: reservaPersistida.fechaCreacion.toISOString(),
      expiraEn: reservaPersistida.expiraEn.toISOString(),
      estado: reservaPersistida.estado,
    };
  }
}
