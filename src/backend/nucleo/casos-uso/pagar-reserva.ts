import { Boleta } from '../dominio/boleta';
import { ErrorConflictoDominio, ErrorDominio, ErrorEventoNoEncontrado } from '../dominio/errores';
import { Pago } from '../dominio/pago';
import { Reserva } from '../dominio/reserva';
import {
  BoletaEmitidaDTO,
  ObtenerResumenPagoReservaEntradaDTO,
  PagoReservaSalidaDTO,
  PagarReservaEntradaDTO,
  PuertoPagarReserva,
  ResumenPagoReservaSalidaDTO,
} from '../puertos/entrada/puerto-pagar-reserva';
import { GestorTransacciones } from '../puertos/salida/gestor-transacciones';
import { PuertoGeneradorCodigo, PuertoGeneradorQR } from '../puertos/salida/puerto-generador-qr';
import { PuertoMensajeria } from '../puertos/salida/puerto-mensajeria';
import { PuertoPasarelaPago } from '../puertos/salida/puerto-pasarela-pago';
import { PuertoReloj } from '../puertos/salida/puerto-reloj';
import { BloqueadorEventoParaActualizar } from '../puertos/salida/repositorio-eventos';
import { RepositorioPagosYBoletas } from '../puertos/salida/repositorio-pagos-y-boletas';
import { RepositorioReservasParaPago } from '../puertos/salida/repositorio-reservas';

export interface DependenciasPagarReserva {
  readonly bloqueadorReservas: RepositorioReservasParaPago;
  readonly bloqueadorEventos: BloqueadorEventoParaActualizar;
  readonly repositorioPagosYBoletas: RepositorioPagosYBoletas;
  readonly gestorTransacciones: GestorTransacciones;
  readonly reloj: PuertoReloj;
  readonly pasarelaPago: PuertoPasarelaPago;
  readonly mensajeria: PuertoMensajeria;
  readonly generadorCodigo: PuertoGeneradorCodigo;
  readonly generadorQR: PuertoGeneradorQR;
}

export class PagarReservaUseCase implements PuertoPagarReserva {
  public constructor(private readonly dependencias: DependenciasPagarReserva) {}

  public async obtenerResumenPagoReserva(
    consulta: ObtenerResumenPagoReservaEntradaDTO
  ): Promise<ResumenPagoReservaSalidaDTO> {
    this.validarCodigoReserva(consulta?.codigoReserva);

    return this.dependencias.gestorTransacciones.ejecutarEnTransaccion(async () => {
      const reserva = await this.dependencias.bloqueadorReservas
        .buscarReservaPorCodigoParaPago(consulta.codigoReserva);

      if (reserva === null) {
        throw new ErrorConflictoDominio('La reserva indicada no existe.');
      }

      const ahora = this.dependencias.reloj.ahora();
      if (reserva.estaExpirada(ahora)) {
        reserva.marcarComoVencida();
        await this.dependencias.bloqueadorReservas.actualizarEstadoReserva(reserva);
      }

      return {
        codigoReserva: reserva.codigo as string,
        cantidadBoletas: reserva.cantidadBoletas,
        valorTotalCOP: reserva.valorTotalCOP,
        descuentoAplicadoCOP: reserva.descuentoAplicadoCOP,
        expiraEn: reserva.expiraEn.toISOString(),
        estadoReserva: reserva.estado,
      };
    });
  }

  public async pagarReserva(comando: PagarReservaEntradaDTO): Promise<PagoReservaSalidaDTO> {
    this.validarCodigoReserva(comando?.codigoReserva);

    const intento = await this.dependencias.gestorTransacciones.ejecutarEnTransaccion(async () => {
      const reserva = await this.dependencias.bloqueadorReservas
        .buscarReservaPorCodigoParaPago(comando.codigoReserva);

      if (reserva === null) {
        throw new ErrorConflictoDominio('La reserva indicada no existe.');
      }
      if (reserva.id === null) {
        throw new ErrorDominio('La reserva persistida no cuenta con identificador.');
      }

      const evento = await this.dependencias.bloqueadorEventos
        .buscarEventoPorIdParaActualizar(reserva.eventoId);
      if (evento === null) {
        throw new ErrorEventoNoEncontrado();
      }

      const ahora = this.dependencias.reloj.ahora();
      const pagos = await this.dependencias.repositorioPagosYBoletas
        .listarPagosPorReservaParaActualizar(reserva.id);
      const existePagoPendiente = pagos.some((pago) => pago.estado === 'pendiente');

      reserva.validarElegibleParaIniciarPago(ahora, evento, existePagoPendiente);

      const pagoPendiente = Pago.crearPendiente({
        reservaId: reserva.id,
        pasarelaId: this.dependencias.pasarelaPago.obtenerPasarelaId(),
        montoCOP: reserva.valorTotalCOP,
        fechaRegistro: ahora,
      });

      const pagoGuardado = await this.dependencias.repositorioPagosYBoletas
        .guardarPagoPendiente(pagoPendiente);

      return { reserva, pago: pagoGuardado };
    });

    const resultado = await this.dependencias.pasarelaPago.iniciarCobro({
      codigoReserva: intento.reserva.codigo as string,
      montoCOP: intento.reserva.valorTotalCOP,
      resultadoSimulado: comando.opcionSimulada,
    });

    if (resultado.estado === 'aprobado') {
      intento.pago.aprobar(resultado.referenciaExterna);
      intento.reserva.marcarComoPagada();

      const boletas = await this.generarBoletasEmitidas(intento.reserva);
      const boletasDTO = await this.generarBoletasEmitidasDTO(boletas);
      const guardado = await this.dependencias.gestorTransacciones
        .ejecutarEnTransaccion(async () =>
          this.dependencias.repositorioPagosYBoletas
            .guardarPagoAprobadoYBoletas(intento.pago, boletas)
        );

      const correoComprador = await this.dependencias.bloqueadorReservas
        .obtenerCorreoCompradorPorReserva(intento.reserva.id as number);
      if (correoComprador !== null) {
        await this.dependencias.mensajeria.enviarBoletasEmitidas({
          correoComprador,
          boletas: boletasDTO.map((boleta) => ({
            codigoUnico: boleta.codigoUnico,
            qrDataUrl: boleta.qrDataUrl,
          })),
        });
      }

      return {
        estadoPago: guardado.pago.estado,
        pasarelaId: guardado.pago.pasarelaId,
        referenciaExterna: guardado.pago.referenciaExterna,
        expiraEn: intento.reserva.expiraEn.toISOString(),
        boletas: boletasDTO,
      };
    }

    if (resultado.estado === 'rechazado') {
      intento.pago.rechazar(resultado.referenciaExterna);
      await this.dependencias.repositorioPagosYBoletas.actualizarPagoRechazado(intento.pago);

      return {
        estadoPago: 'rechazado',
        pasarelaId: resultado.pasarelaId,
        referenciaExterna: resultado.referenciaExterna,
        expiraEn: intento.reserva.expiraEn.toISOString(),
        boletas: [],
      };
    }

    intento.pago.guardarReferenciaPendiente(resultado.referenciaExterna);
    await this.dependencias.repositorioPagosYBoletas
      .actualizarReferenciaPagoPendiente(intento.pago);

    return {
      estadoPago: 'pendiente',
      pasarelaId: resultado.pasarelaId,
      referenciaExterna: resultado.referenciaExterna,
      expiraEn: intento.reserva.expiraEn.toISOString(),
      boletas: [],
    };
  }

  private validarCodigoReserva(codigoReserva: unknown): asserts codigoReserva is string {
    if (typeof codigoReserva !== 'string' || codigoReserva.trim().length === 0) {
      throw new ErrorDominio('El código de la reserva es obligatorio.');
    }
  }

  private async generarBoletasEmitidas(reserva: Reserva): Promise<Boleta[]> {
    if (reserva.id === null) {
      throw new ErrorDominio('La reserva persistida no cuenta con identificador.');
    }

    const precios = this.distribuirPreciosCOP(
      reserva.valorTotalCOP,
      reserva.descuentoAplicadoCOP,
      reserva.cantidadBoletas,
      reserva.tieneDescuentoAplicado()
    );

    const boletas: Boleta[] = [];
    for (let indice = 0; indice < reserva.cantidadBoletas; indice += 1) {
      const codigoUnico = this.dependencias.generadorCodigo.generarCodigoUnicoBoleta();
      boletas.push(Boleta.crearEmitida({
        reservaId: reserva.id,
        codigoUnico,
        precioPagadoCOP: precios[indice],
        esTarifaPreferencial: reserva.tieneDescuentoAplicado() && indice === 0,
      }));
    }
    return boletas;
  }

  private distribuirPreciosCOP(
    valorTotalCOP: number,
    descuentoAplicadoCOP: number,
    cantidadBoletas: number,
    tieneDescuento: boolean
  ): number[] {
    Reserva.validarCantidadBoletas(cantidadBoletas);

    const precioBase = Math.floor(valorTotalCOP / cantidadBoletas);
    const precios = new Array<number>(cantidadBoletas).fill(precioBase);
    const resto = valorTotalCOP - precioBase * cantidadBoletas;
    if (resto > 0) {
      precios[cantidadBoletas - 1] += resto;
    }

    if (tieneDescuento) {
      precios[0] = Math.max(1, precios[0] - descuentoAplicadoCOP);
      const totalRestante = valorTotalCOP - precios[0];
      const precioRestante = Math.floor(totalRestante / (cantidadBoletas - 1));
      const restoRestante = totalRestante - precioRestante * (cantidadBoletas - 1);
      for (let indice = 1; indice < cantidadBoletas; indice += 1) {
        precios[indice] = precioRestante + (indice === cantidadBoletas - 1 ? restoRestante : 0);
      }
    }

    return precios;
  }

  private async generarBoletasEmitidasDTO(
    boletas: readonly Boleta[]
  ): Promise<BoletaEmitidaDTO[]> {
    const boletasDTO: BoletaEmitidaDTO[] = [];
    for (const boleta of boletas) {
      const qrDataUrl = await this.dependencias.generadorQR
        .generarImagenQR(boleta.codigoUnico);
      boletasDTO.push({
        codigoUnico: boleta.codigoUnico,
        qrDataUrl,
        precioPagadoCOP: boleta.precioPagadoCOP,
        esTarifaPreferencial: boleta.esTarifaPreferencial,
        estado: boleta.estado,
      });
    }
    return boletasDTO;
  }
}