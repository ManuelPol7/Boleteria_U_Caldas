import { Boleta } from '../dominio/boleta';
import { ErrorDominio, ErrorPagoNoEncontrado } from '../dominio/errores';
import { MotivoReembolsoAutomatico, Reserva } from '../dominio/reserva';
import {
  ConfirmarPagoAsincronoDTO,
  EstadoNotificadoPasarela,
  PuertoConfirmarPagoAsincrono,
  ResultadoConfirmacionAsincronaDTO,
} from '../puertos/entrada/puerto-confirmar-pago-asincrono';
import { BoletaEmitidaDTO } from '../puertos/entrada/puerto-pagar-reserva';
import { GestorTransacciones } from '../puertos/salida/gestor-transacciones';
import { PuertoGeneradorCodigo, PuertoGeneradorQR } from '../puertos/salida/puerto-generador-qr';
import { PuertoMensajeria } from '../puertos/salida/puerto-mensajeria';
import { PuertoPasarelaPago } from '../puertos/salida/puerto-pasarela-pago';
import { PuertoReloj } from '../puertos/salida/puerto-reloj';
import { RepositorioPagosYBoletas } from '../puertos/salida/repositorio-pagos-y-boletas';
import { RepositorioReservasParaPago } from '../puertos/salida/repositorio-reservas';

export interface DependenciasConfirmarPagoAsincrono {
  readonly repositorioPagosYBoletas: RepositorioPagosYBoletas;
  readonly repositorioReservas: RepositorioReservasParaPago;
  readonly gestorTransacciones: GestorTransacciones;
  readonly reloj: PuertoReloj;
  readonly pasarelaPago: PuertoPasarelaPago;
  readonly mensajeria: PuertoMensajeria;
  readonly generadorCodigo: PuertoGeneradorCodigo;
  readonly generadorQR: PuertoGeneradorQR;
}

type ResultadoTransaccion =
  | {
      readonly tipo: 'idempotente';
      readonly codigoReserva: string;
      readonly pasarelaId: string;
      readonly referenciaExterna: string;
      readonly estadoPago: ResultadoConfirmacionAsincronaDTO['estadoPago'];
      readonly estadoReserva: ResultadoConfirmacionAsincronaDTO['estadoReserva'];
      readonly boletas: readonly Boleta[];
    }
  | {
      readonly tipo: 'rechazado';
      readonly codigoReserva: string;
      readonly pasarelaId: string;
      readonly referenciaExterna: string;
      readonly estadoReserva: ResultadoConfirmacionAsincronaDTO['estadoReserva'];
    }
  | {
      readonly tipo: 'aprobado';
      readonly codigoReserva: string;
      readonly pasarelaId: string;
      readonly referenciaExterna: string;
      readonly estadoReserva: ResultadoConfirmacionAsincronaDTO['estadoReserva'];
      readonly boletas: readonly Boleta[];
      readonly correoComprador: string | null;
    }
  | {
      readonly tipo: 'reembolsado';
      readonly codigoReserva: string;
      readonly pasarelaId: string;
      readonly referenciaExterna: string;
      readonly estadoReserva: ResultadoConfirmacionAsincronaDTO['estadoReserva'];
      readonly montoCOP: number;
      readonly motivo: MotivoReembolsoAutomatico;
      readonly correoComprador: string | null;
    };

export class ConfirmarPagoAsincronoUseCase implements PuertoConfirmarPagoAsincrono {
  public constructor(private readonly dependencias: DependenciasConfirmarPagoAsincrono) {}

  public async confirmarPagoAsincrono(
    comando: ConfirmarPagoAsincronoDTO
  ): Promise<ResultadoConfirmacionAsincronaDTO> {
    const { pasarelaId, referenciaExterna, estadoNotificado } = this.validarComando(comando);

    const resultadoTx = await this.dependencias.gestorTransacciones.ejecutarEnTransaccion(
      async (): Promise<ResultadoTransaccion> => {
        const pagoInicial = await this.dependencias.repositorioPagosYBoletas
          .buscarPagoPorPasarelaYReferencia(pasarelaId, referenciaExterna);
        if (pagoInicial === null) {
          throw new ErrorPagoNoEncontrado();
        }

        const contexto = await this.dependencias.repositorioReservas
          .buscarContextoReservaPorIdParaConfirmacion(pagoInicial.reservaId);
        if (contexto === null) {
          throw new ErrorPagoNoEncontrado();
        }

        const pago = await this.dependencias.repositorioPagosYBoletas
          .buscarPagoPorPasarelaYReferenciaParaActualizar(pasarelaId, referenciaExterna);
        if (pago === null || !pago.perteneceAPasarela(pasarelaId)) {
          throw new ErrorPagoNoEncontrado();
        }

        const { evento, reserva } = contexto;
        const codigoReserva = reserva.codigo as string;

        if (pago.estaResuelto()) {
          const boletas = pago.estado === 'aprobado' && reserva.id !== null
            ? await this.dependencias.repositorioPagosYBoletas.listarBoletasPorReserva(reserva.id)
            : [];
          return {
            tipo: 'idempotente',
            codigoReserva,
            pasarelaId: pago.pasarelaId,
            referenciaExterna,
            estadoPago: pago.estado,
            estadoReserva: reserva.estado,
            boletas,
          };
        }

        const ahora = this.dependencias.reloj.ahora();

        if (estadoNotificado === 'rechazado') {
          pago.confirmarRechazoAsincrono();
          reserva.registrarRechazoAsincrono(ahora);
          await this.dependencias.repositorioPagosYBoletas.actualizarPagoRechazado(pago);
          await this.dependencias.repositorioReservas.actualizarEstadoReserva(reserva);
          return {
            tipo: 'rechazado',
            codigoReserva,
            pasarelaId: pago.pasarelaId,
            referenciaExterna,
            estadoReserva: reserva.estado,
          };
        }

        if (reserva.id === null) {
          throw new ErrorDominio('La reserva persistida no cuenta con identificador.');
        }

        const boletasOcupadasEnLocalidad = await this.dependencias.repositorioReservas
          .contarBoletasOcupadasEnLocalidad(reserva.localidadId, ahora);
        const resumenComprador = await this.dependencias.repositorioReservas
          .consultarResumenCompradorExcluyendoReserva(reserva.id, ahora);

        const decision = reserva.evaluarConfirmacionAprobada(ahora, evento, {
          boletasOcupadasEnLocalidad,
          boletasAcumuladasComprador: resumenComprador.boletasAcumuladas,
          yaUsoDescuentoComprador: resumenComprador.yaUsoDescuento,
        });

        const correoComprador = await this.dependencias.repositorioReservas
          .obtenerCorreoCompradorPorReserva(reserva.id);

        if (decision.accion === 'pagar') {
          pago.confirmarAprobacionAsincrona();
          reserva.confirmarPagoAsincrono();
          const boletas = this.generarBoletasEmitidas(reserva);
          await this.dependencias.repositorioPagosYBoletas
            .guardarPagoAprobadoYBoletas(pago, boletas);
          return {
            tipo: 'aprobado',
            codigoReserva,
            pasarelaId: pago.pasarelaId,
            referenciaExterna,
            estadoReserva: reserva.estado,
            boletas,
            correoComprador,
          };
        }

        pago.confirmarAprobacionAsincrona();
        pago.marcarReembolsado();
        reserva.registrarReembolsoAutomatico();
        await this.dependencias.repositorioPagosYBoletas.actualizarPagoReembolsado(pago);
        await this.dependencias.repositorioReservas.actualizarEstadoReserva(reserva);

        return {
          tipo: 'reembolsado',
          codigoReserva,
          pasarelaId: pago.pasarelaId,
          referenciaExterna,
          estadoReserva: reserva.estado,
          montoCOP: pago.montoCOP,
          motivo: decision.motivo,
          correoComprador,
        };
      }
    );

    if (resultadoTx.tipo === 'idempotente') {
      const boletasEmitidas = await this.generarBoletasEmitidasDTO(resultadoTx.boletas);
      return {
        codigoReserva: resultadoTx.codigoReserva,
        pasarelaId: resultadoTx.pasarelaId,
        referenciaExterna: resultadoTx.referenciaExterna,
        estadoPago: resultadoTx.estadoPago,
        estadoReserva: resultadoTx.estadoReserva,
        idempotente: true,
        reembolsoEjecutado: false,
        boletasEmitidas,
      };
    }

    if (resultadoTx.tipo === 'rechazado') {
      return {
        codigoReserva: resultadoTx.codigoReserva,
        pasarelaId: resultadoTx.pasarelaId,
        referenciaExterna: resultadoTx.referenciaExterna,
        estadoPago: 'rechazado',
        estadoReserva: resultadoTx.estadoReserva,
        idempotente: false,
        reembolsoEjecutado: false,
        boletasEmitidas: [],
      };
    }

    if (resultadoTx.tipo === 'aprobado') {
      const boletasEmitidas = await this.generarBoletasEmitidasDTO(resultadoTx.boletas);
      if (resultadoTx.correoComprador !== null) {
        await this.dependencias.mensajeria.enviarBoletasEmitidas({
          correoComprador: resultadoTx.correoComprador,
          boletas: boletasEmitidas.map((boleta) => ({
            codigoUnico: boleta.codigoUnico,
            qrDataUrl: boleta.qrDataUrl,
          })),
        });
      }
      return {
        codigoReserva: resultadoTx.codigoReserva,
        pasarelaId: resultadoTx.pasarelaId,
        referenciaExterna: resultadoTx.referenciaExterna,
        estadoPago: 'aprobado',
        estadoReserva: resultadoTx.estadoReserva,
        idempotente: false,
        reembolsoEjecutado: false,
        boletasEmitidas,
      };
    }

    await this.dependencias.pasarelaPago.solicitarReembolso({
      pasarelaId: resultadoTx.pasarelaId,
      referenciaExterna: resultadoTx.referenciaExterna,
      montoCOP: resultadoTx.montoCOP,
    });

    if (resultadoTx.correoComprador !== null) {
      await this.dependencias.mensajeria.enviarNotificacionReembolso({
        correoComprador: resultadoTx.correoComprador,
        codigoReserva: resultadoTx.codigoReserva,
        montoCOP: resultadoTx.montoCOP,
        pasarelaId: resultadoTx.pasarelaId,
        motivo: resultadoTx.motivo,
      });
    }

    return {
      codigoReserva: resultadoTx.codigoReserva,
      pasarelaId: resultadoTx.pasarelaId,
      referenciaExterna: resultadoTx.referenciaExterna,
      estadoPago: 'reembolsado',
      estadoReserva: resultadoTx.estadoReserva,
      idempotente: false,
      reembolsoEjecutado: true,
      motivoReembolso: resultadoTx.motivo,
      boletasEmitidas: [],
    };
  }

  private validarComando(comando: ConfirmarPagoAsincronoDTO): {
    pasarelaId: string;
    referenciaExterna: string;
    estadoNotificado: EstadoNotificadoPasarela;
  } {
    if (!comando || typeof comando !== 'object') {
      throw new ErrorDominio('Los datos de confirmación asíncrona son obligatorios.');
    }
    const pasarelaId = typeof comando.pasarelaId === 'string' ? comando.pasarelaId.trim() : '';
    if (pasarelaId.length === 0) {
      throw new ErrorDominio('El identificador de la pasarela es obligatorio.');
    }
    const referenciaExterna =
      typeof comando.referenciaExterna === 'string' ? comando.referenciaExterna.trim() : '';
    if (referenciaExterna.length === 0) {
      throw new ErrorDominio('La referencia externa del pago es obligatoria.');
    }
    if (comando.estadoNotificado !== 'aprobado' && comando.estadoNotificado !== 'rechazado') {
      throw new ErrorDominio('El estado notificado por la pasarela debe ser aprobado o rechazado.');
    }
    return { pasarelaId, referenciaExterna, estadoNotificado: comando.estadoNotificado };
  }

  private generarBoletasEmitidas(reserva: Reserva): Boleta[] {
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
      boletas.push(
        Boleta.crearEmitida({
          reservaId: reserva.id,
          codigoUnico,
          precioPagadoCOP: precios[indice],
          esTarifaPreferencial: reserva.tieneDescuentoAplicado() && indice === 0,
        })
      );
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

    const descuentoEfectivoCOP = tieneDescuento ? descuentoAplicadoCOP : 0;
    const totalSinDescuentoCOP = valorTotalCOP + descuentoEfectivoCOP;
    const precioPlenoUnitario = Math.floor(totalSinDescuentoCOP / cantidadBoletas);
    const precios = new Array<number>(cantidadBoletas).fill(precioPlenoUnitario);
    const resto = totalSinDescuentoCOP - precioPlenoUnitario * cantidadBoletas;
    if (resto > 0) {
      precios[cantidadBoletas - 1] += resto;
    }

    if (tieneDescuento) {
      precios[0] -= descuentoAplicadoCOP;
      if (precios[0] <= 0) {
        throw new ErrorDominio(
          'El precio pagado de la boleta con tarifa preferencial debe ser mayor que cero.'
        );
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
