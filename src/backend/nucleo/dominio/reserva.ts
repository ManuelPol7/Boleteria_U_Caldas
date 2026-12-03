import { TipoPublico, TIPOS_PUBLICO_VALIDOS } from './comprador';
import { ErrorDominio } from './errores';
import {
  PoliticaDescuento,
  REGISTRO_POLITICAS_DESCUENTO_POR_DEFECTO,
} from './politica-descuento';

/** Ciclo de vida de la reserva temporal de boletas (Glosario, 01-logica.md). */
export type EstadoReserva = 'vigente' | 'pagada' | 'vencida' | 'cancelada';

export const ESTADOS_RESERVA_VALIDOS: readonly EstadoReserva[] = [
  'vigente',
  'pagada',
  'vencida',
  'cancelada',
];

export const MIN_BOLETAS_POR_RESERVA = 1;
export const MAX_BOLETAS_POR_RESERVA = 4;
export const DURACION_VIGENCIA_MINUTOS = 10;
export const DURACION_VIGENCIA_MS = DURACION_VIGENCIA_MINUTOS * 60 * 1000;

export interface ParametrosLiquidacionReserva {
  readonly precioUnitarioCOP: number;
  readonly cantidadBoletas: number;
  readonly tipoPublico: TipoPublico;
  readonly puedeAplicarDescuento: boolean;
  readonly politicaDescuento?: PoliticaDescuento;
}

export interface ResultadoLiquidacionReserva {
  readonly descuentoAplicadoCOP: number;
  readonly valorTotalCOP: number;
}

export interface DatosNuevaReservaVigente {
  readonly eventoId: number;
  readonly localidadId: number;
  readonly precioUnitarioCOP: number;
  readonly cantidadBoletas: number;
  readonly tipoPublico: TipoPublico;
  readonly puedeAplicarDescuento: boolean;
}

export interface DatosReservaPersistida {
  readonly id: number;
  readonly codigo: string;
  readonly eventoId: number;
  readonly localidadId: number;
  readonly compradorId: number;
  readonly cantidadBoletas: number;
  readonly valorTotalCOP: number;
  readonly descuentoAplicadoCOP: number;
  readonly fechaCreacion: Date;
  readonly expiraEn: Date;
  readonly estado: EstadoReserva;
}

function validarFechaInstante(fecha: Date, mensajeError: string): void {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) {
    throw new ErrorDominio(mensajeError);
  }
}

function clonarFechaConDesfase(base: Date, milisegundos: number): Date {
  // Evita instanciar el reloj directamente dentro del núcleo (RT-05, ADR-005).
  const resultado = structuredClone(base);
  resultado.setTime(base.getTime() + milisegundos);
  return resultado;
}

function validarEnteroPositivo(valor: number, mensajeError: string): void {
  if (typeof valor !== 'number' || !Number.isInteger(valor) || valor <= 0) {
    throw new ErrorDominio(mensajeError);
  }
}

/** Entidad de dominio Reserva con apartado de 10 minutos y liquidación en COP (RN-02, ADR-005). */
export class Reserva {
  public readonly id: number | null;
  public readonly codigo: string | null;
  public readonly eventoId: number;
  public readonly localidadId: number;
  public readonly compradorId: number | null;
  public readonly cantidadBoletas: number;
  public readonly valorTotalCOP: number;
  public readonly descuentoAplicadoCOP: number;
  public readonly fechaCreacion: Date;
  public readonly expiraEn: Date;
  private _estado: EstadoReserva;

  private constructor(datos: {
    id: number | null;
    codigo: string | null;
    eventoId: number;
    localidadId: number;
    compradorId: number | null;
    cantidadBoletas: number;
    valorTotalCOP: number;
    descuentoAplicadoCOP: number;
    fechaCreacion: Date;
    expiraEn: Date;
    estado: EstadoReserva;
  }) {
    if (datos.id !== null) {
      validarEnteroPositivo(
        datos.id,
        'El identificador de la reserva persistida debe ser un entero positivo.'
      );
    }

    if (datos.codigo !== null) {
      if (typeof datos.codigo !== 'string' || datos.codigo.trim().length === 0) {
        throw new ErrorDominio('El código de la reserva no puede estar vacío.');
      }
    }

    validarEnteroPositivo(datos.eventoId, 'El identificador del evento de la reserva no es válido.');
    validarEnteroPositivo(
      datos.localidadId,
      'El identificador de la localidad de la reserva no es válido.'
    );

    if (datos.compradorId !== null) {
      validarEnteroPositivo(
        datos.compradorId,
        'El identificador del comprador de la reserva debe ser un entero positivo.'
      );
    }

    Reserva.validarCantidadBoletas(datos.cantidadBoletas);

    if (
      typeof datos.valorTotalCOP !== 'number' ||
      !Number.isInteger(datos.valorTotalCOP) ||
      datos.valorTotalCOP < 0
    ) {
      throw new ErrorDominio('El valor total en COP debe ser un entero mayor o igual a 0.');
    }

    if (
      typeof datos.descuentoAplicadoCOP !== 'number' ||
      !Number.isInteger(datos.descuentoAplicadoCOP) ||
      datos.descuentoAplicadoCOP < 0
    ) {
      throw new ErrorDominio('El descuento aplicado en COP debe ser un entero mayor o igual a 0.');
    }

    validarFechaInstante(datos.fechaCreacion, 'La fecha de creación de la reserva no es válida.');
    validarFechaInstante(datos.expiraEn, 'La fecha de expiración de la reserva no es válida.');

    if (datos.expiraEn.getTime() <= datos.fechaCreacion.getTime()) {
      throw new ErrorDominio(
        'La fecha de expiración de la reserva debe ser posterior a la fecha de creación.'
      );
    }

    if (!ESTADOS_RESERVA_VALIDOS.includes(datos.estado)) {
      throw new ErrorDominio('El estado de la reserva no es válido.');
    }

    this.id = datos.id;
    this.codigo = datos.codigo === null ? null : datos.codigo.trim();
    this.eventoId = datos.eventoId;
    this.localidadId = datos.localidadId;
    this.compradorId = datos.compradorId;
    this.cantidadBoletas = datos.cantidadBoletas;
    this.valorTotalCOP = datos.valorTotalCOP;
    this.descuentoAplicadoCOP = datos.descuentoAplicadoCOP;
    this.fechaCreacion = clonarFechaConDesfase(datos.fechaCreacion, 0);
    this.expiraEn = clonarFechaConDesfase(datos.expiraEn, 0);
    this._estado = datos.estado;

    Object.defineProperties(this, {
      id: { writable: false, configurable: false },
      codigo: { writable: false, configurable: false },
      eventoId: { writable: false, configurable: false },
      localidadId: { writable: false, configurable: false },
      compradorId: { writable: false, configurable: false },
      cantidadBoletas: { writable: false, configurable: false },
      valorTotalCOP: { writable: false, configurable: false },
      descuentoAplicadoCOP: { writable: false, configurable: false },
      fechaCreacion: { writable: false, configurable: false },
      expiraEn: { writable: false, configurable: false },
    });
    Object.seal(this);
  }

  public static validarCantidadBoletas(cantidadBoletas: number): void {
    if (
      typeof cantidadBoletas !== 'number' ||
      !Number.isInteger(cantidadBoletas) ||
      cantidadBoletas < MIN_BOLETAS_POR_RESERVA ||
      cantidadBoletas > MAX_BOLETAS_POR_RESERVA
    ) {
      throw new ErrorDominio('La cantidad de boletas por reserva debe estar entre 1 y 4.');
    }
  }

  /** Liquida en COP el total y el descuento aplicado a máximo 1 boleta por evento (OB-04, EAC-05). */
  public static calcularLiquidacionCOP(
    parametros: ParametrosLiquidacionReserva
  ): ResultadoLiquidacionReserva {
    if (!parametros || typeof parametros !== 'object') {
      throw new ErrorDominio('Se requieren los parámetros de liquidación en COP.');
    }

    validarEnteroPositivo(
      parametros.precioUnitarioCOP,
      'El precio unitario en COP debe ser un entero estrictamente mayor que 0.'
    );
    Reserva.validarCantidadBoletas(parametros.cantidadBoletas);

    if (!TIPOS_PUBLICO_VALIDOS.includes(parametros.tipoPublico)) {
      throw new ErrorDominio('El tipo de público del comprador no es válido.');
    }

    const politica =
      parametros.politicaDescuento ??
      REGISTRO_POLITICAS_DESCUENTO_POR_DEFECTO.resolver(
        parametros.tipoPublico,
        parametros.puedeAplicarDescuento
      );

    const descuentoAplicadoCOP = politica.calcularDescuentoBoletaCOP(parametros.precioUnitarioCOP);
    const valorBoletaConBeneficioCOP = politica.calcularValorAPagarBoletaCOP(
      parametros.precioUnitarioCOP
    );
    const valorTotalCOP =
      valorBoletaConBeneficioCOP + (parametros.cantidadBoletas - 1) * parametros.precioUnitarioCOP;

    return {
      descuentoAplicadoCOP,
      valorTotalCOP,
    };
  }

  public static crearVigente(datos: DatosNuevaReservaVigente, ahora: Date): Reserva {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio('Los datos para crear la reserva son obligatorios.');
    }

    validarFechaInstante(ahora, 'Se requiere una fecha y hora actual válida para crear la reserva.');

    const liquidacion = Reserva.calcularLiquidacionCOP({
      precioUnitarioCOP: datos.precioUnitarioCOP,
      cantidadBoletas: datos.cantidadBoletas,
      tipoPublico: datos.tipoPublico,
      puedeAplicarDescuento: datos.puedeAplicarDescuento,
    });

    const fechaCreacion = clonarFechaConDesfase(ahora, 0);
    const expiraEn = clonarFechaConDesfase(ahora, DURACION_VIGENCIA_MS);

    return new Reserva({
      id: null,
      codigo: null,
      eventoId: datos.eventoId,
      localidadId: datos.localidadId,
      compradorId: null,
      cantidadBoletas: datos.cantidadBoletas,
      valorTotalCOP: liquidacion.valorTotalCOP,
      descuentoAplicadoCOP: liquidacion.descuentoAplicadoCOP,
      fechaCreacion,
      expiraEn,
      estado: 'vigente',
    });
  }

  public static reconstruir(datos: DatosReservaPersistida): Reserva {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio('Los datos de la reserva persistida son obligatorios.');
    }

    if (typeof datos.id !== 'number') {
      throw new ErrorDominio('El identificador de la reserva persistida debe ser un entero positivo.');
    }
    if (typeof datos.codigo !== 'string' || datos.codigo.trim().length === 0) {
      throw new ErrorDominio('El código de la reserva persistida es obligatorio.');
    }
    if (typeof datos.compradorId !== 'number') {
      throw new ErrorDominio(
        'El identificador del comprador de la reserva debe ser un entero positivo.'
      );
    }

    return new Reserva({
      id: datos.id,
      codigo: datos.codigo,
      eventoId: datos.eventoId,
      localidadId: datos.localidadId,
      compradorId: datos.compradorId,
      cantidadBoletas: datos.cantidadBoletas,
      valorTotalCOP: datos.valorTotalCOP,
      descuentoAplicadoCOP: datos.descuentoAplicadoCOP,
      fechaCreacion: datos.fechaCreacion,
      expiraEn: datos.expiraEn,
      estado: datos.estado,
    });
  }

  public get estado(): EstadoReserva {
    return this._estado;
  }

  public estaExpirada(ahora: Date): boolean {
    validarFechaInstante(
      ahora,
      'Se requiere una fecha y hora actual válida para evaluar la expiración de la reserva.'
    );
    return this._estado === 'vigente' && this.expiraEn.getTime() <= ahora.getTime();
  }

  public tieneDescuentoAplicado(): boolean {
    return this.descuentoAplicadoCOP > 0;
  }
}
