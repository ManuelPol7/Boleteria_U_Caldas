import { ErrorConflictoDominio, ErrorDominio } from './errores';
import { PoliticaDescuento } from './politica-descuento';
import { Evento } from './evento';

/** Ciclo de vida de la reserva temporal de boletas (Glosario, 01-logica.md). */
export type EstadoReserva = 'vigente' | 'pagada' | 'vencida' | 'cancelada';

export type MotivoPagoDeshabilitado =
  | 'pagada'
  | 'cancelada'
  | 'vencida'
  | 'evento_no_publicado'
  | 'venta_cerrada'
  | 'pago_pendiente'
  | 'pago_aprobado';

export interface EvaluacionHabilitacionPago {
  readonly estadoEfectivo: EstadoReserva;
  readonly ventaCerrada: boolean;
  readonly puedeIniciarPago: boolean;
  readonly motivoPagoDeshabilitado: MotivoPagoDeshabilitado | null;
}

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
  readonly politicaDescuento: PoliticaDescuento;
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
  readonly politicaDescuento: PoliticaDescuento;
}

export type MotivoReembolsoAutomatico =
  | 'evento_cancelado'
  | 'evento_iniciado'
  | 'sin_cupo'
  | 'tope_comprador';

export interface ContextoConfirmacionAprobada {
  readonly boletasOcupadasEnLocalidad: number;
  readonly boletasAcumuladasComprador: number;
  readonly yaUsoDescuentoComprador: boolean;
}

export type ResultadoConfirmacionAprobada =
  | { readonly accion: 'pagar' }
  | { readonly accion: 'reembolsar'; readonly motivo: MotivoReembolsoAutomatico };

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

    const { politicaDescuento } = parametros;
    if (
      !politicaDescuento ||
      typeof politicaDescuento.calcularDescuentoBoletaCOP !== 'function' ||
      typeof politicaDescuento.calcularValorAPagarBoletaCOP !== 'function'
    ) {
      throw new ErrorDominio('Se requiere una política de descuento válida para liquidar la reserva.');
    }

    const descuentoAplicadoCOP = politicaDescuento.calcularDescuentoBoletaCOP(
      parametros.precioUnitarioCOP
    );
    const valorBoletaConBeneficioCOP = politicaDescuento.calcularValorAPagarBoletaCOP(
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
      politicaDescuento: datos.politicaDescuento,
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

  /** Obtiene el estado aplicable en este instante sin modificar la reserva persistida. */
  public estadoEfectivo(ahora: Date): EstadoReserva {
    return this.estaExpirada(ahora) ? 'vencida' : this._estado;
  }

  /** Evalúa si se puede iniciar un pago sin mutar la reserva ni depender del estado del pago previo. */
  public evaluarHabilitacionPago(
    ahora: Date,
    evento: Evento,
    existePagoPendiente: boolean,
    existePagoAprobado: boolean
  ): EvaluacionHabilitacionPago {
    validarFechaInstante(
      ahora,
      'Se requiere una fecha y hora actual válida para evaluar la habilitación del pago.'
    );
    if (!(evento instanceof Evento)) {
      throw new ErrorDominio('Se requiere el evento asociado a la reserva para evaluar el pago.');
    }
    if (typeof existePagoPendiente !== 'boolean' || typeof existePagoAprobado !== 'boolean') {
      throw new ErrorDominio(
        'Se requiere indicar si existe un pago pendiente y aprobado para evaluar el pago.'
      );
    }

    const estadoEfectivo = this.estadoEfectivo(ahora);
    const ventaCerrada = evento.estaVentaCerrada(ahora);
    let motivoPagoDeshabilitado: MotivoPagoDeshabilitado | null = null;

    if (estadoEfectivo === 'pagada') {
      motivoPagoDeshabilitado = 'pagada';
    } else if (estadoEfectivo === 'cancelada') {
      motivoPagoDeshabilitado = 'cancelada';
    } else if (estadoEfectivo === 'vencida') {
      motivoPagoDeshabilitado = 'vencida';
    } else if (!evento.estaPublicado()) {
      motivoPagoDeshabilitado = 'evento_no_publicado';
    } else if (ventaCerrada) {
      motivoPagoDeshabilitado = 'venta_cerrada';
    } else if (existePagoPendiente) {
      motivoPagoDeshabilitado = 'pago_pendiente';
    } else if (existePagoAprobado) {
      motivoPagoDeshabilitado = 'pago_aprobado';
    }

    return {
      estadoEfectivo,
      ventaCerrada,
      puedeIniciarPago: motivoPagoDeshabilitado === null,
      motivoPagoDeshabilitado,
    };
  }

  public tieneDescuentoAplicado(): boolean {
    return this.descuentoAplicadoCOP > 0;
  }

  public validarElegibleParaIniciarPago(
    ahora: Date,
    evento: Evento,
    existePagoPendiente: boolean
  ): void {
    validarFechaInstante(
      ahora,
      'Se requiere una fecha y hora actual válida para iniciar el pago de la reserva.'
    );
    if (!(evento instanceof Evento)) {
      throw new ErrorDominio('Se requiere el evento asociado a la reserva para pagar.');
    }
    if (typeof existePagoPendiente !== 'boolean') {
      throw new ErrorDominio(
        'Se requiere indicar si existe un pago pendiente para iniciar el pago.'
      );
    }

    if (this._estado === 'pagada') {
      throw new ErrorConflictoDominio('La reserva ya fue pagada.');
    }
    if (this._estado !== 'vigente') {
      throw new ErrorConflictoDominio('La reserva no está vigente para iniciar el pago.');
    }
    if (this.estaExpirada(ahora)) {
      this.marcarComoVencida();
      throw new ErrorConflictoDominio('La reserva venció antes de iniciar el pago.');
    }
    if (!evento.estaPublicado()) {
      throw new ErrorConflictoDominio('El evento no está habilitado para pagos.');
    }
    if (evento.estaVentaCerrada(ahora)) {
      throw new ErrorConflictoDominio('La venta está cerrada por inicio del evento.');
    }
    if (existePagoPendiente) {
      throw new ErrorConflictoDominio(
        'La reserva tiene un pago pendiente y no admite nuevos intentos.'
      );
    }
  }

  public marcarComoPagada(): void {
    if (this._estado !== 'vigente') {
      throw new ErrorConflictoDominio(
        'Solo una reserva vigente puede pasar al estado pagada.'
      );
    }
    this._estado = 'pagada';
  }

  public marcarComoVencida(): void {
    if (this._estado !== 'vigente') {
      throw new ErrorConflictoDominio(
        'Solo una reserva vigente puede pasar al estado vencida.'
      );
    }
    this._estado = 'vencida';
  }

  public cancelar(): void {
    if (this._estado === 'vigente' || this._estado === 'pagada') {
      this._estado = 'cancelada';
    }
  }

  public estaCancelada(): boolean {
    return this._estado === 'cancelada';
  }

  /**
   * Rechazo asíncrono (CU-06): conserva 'vigente' mientras no expire, pasa a 'vencida' si ya expiró
   * y preserva 'cancelada' y 'vencida' sin cambios.
   */
  public registrarRechazoAsincrono(ahora: Date): void {
    if (this._estado === 'vigente' && this.estaExpirada(ahora)) {
      this.marcarComoVencida();
    }
  }

  /**
   * Evalúa (sin mutar) qué hacer con una confirmación asíncrona 'aprobado' (CU-06, RN-02, EAC-02).
   * `contexto` debe excluir las boletas de esta misma reserva cuando esta ya expiró o venció.
   */
  public evaluarConfirmacionAprobada(
    ahora: Date,
    evento: Evento,
    contexto: ContextoConfirmacionAprobada
  ): ResultadoConfirmacionAprobada {
    validarFechaInstante(
      ahora,
      'Se requiere una fecha y hora actual válida para evaluar la confirmación del pago.'
    );
    if (!(evento instanceof Evento)) {
      throw new ErrorDominio('Se requiere el evento asociado a la reserva para confirmar el pago.');
    }

    if (this._estado === 'cancelada' || !evento.estaPublicado()) {
      return { accion: 'reembolsar', motivo: 'evento_cancelado' };
    }
    if (this._estado === 'pagada') {
      throw new ErrorConflictoDominio('La reserva ya fue pagada.');
    }
    if (evento.estaVentaCerrada(ahora)) {
      return { accion: 'reembolsar', motivo: 'evento_iniciado' };
    }
    if (this._estado === 'vigente' && !this.estaExpirada(ahora)) {
      return { accion: 'pagar' };
    }

    const localidad = evento.buscarLocalidadPorId(this.localidadId);
    if (localidad.calcularCupoDisponible(contexto.boletasOcupadasEnLocalidad) < this.cantidadBoletas) {
      return { accion: 'reembolsar', motivo: 'sin_cupo' };
    }

    const superaTopeBoletas =
      contexto.boletasAcumuladasComprador + this.cantidadBoletas >
      Evento.MAX_BOLETAS_POR_COMPRADOR_EVENTO;
    const superaTopeDescuento =
      this.tieneDescuentoAplicado() && contexto.yaUsoDescuentoComprador;
    if (superaTopeBoletas || superaTopeDescuento) {
      return { accion: 'reembolsar', motivo: 'tope_comprador' };
    }

    return { accion: 'pagar' };
  }

  /** Confirma el pago: 'vigente' o 'vencida' (reactivación tardía) pasan a 'pagada'. */
  public confirmarPagoAsincrono(): void {
    if (this._estado !== 'vigente' && this._estado !== 'vencida') {
      throw new ErrorConflictoDominio(
        'Solo una reserva vigente o vencida puede confirmarse como pagada de forma asíncrona.'
      );
    }
    this._estado = 'pagada';
  }

  /** Tras un reembolso automático: 'vigente' queda 'vencida'; 'vencida' y 'cancelada' se preservan. */
  public registrarReembolsoAutomatico(): void {
    if (this._estado === 'vigente') {
      this._estado = 'vencida';
    }
  }
}
