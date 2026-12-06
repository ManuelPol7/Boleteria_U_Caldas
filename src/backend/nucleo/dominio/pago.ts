import { ErrorConflictoDominio, ErrorDominio } from './errores';

export type EstadoPago =
  | 'pendiente'
  | 'aprobado'
  | 'rechazado'
  | 'reembolsado';

export const ESTADOS_PAGO_VALIDOS: readonly EstadoPago[] = [
  'pendiente',
  'aprobado',
  'rechazado',
  'reembolsado',
];

export interface DatosNuevoPagoPendiente {
  readonly reservaId: number;
  readonly pasarelaId: string;
  readonly montoCOP: number;
  readonly fechaRegistro: Date;
}

export interface DatosPagoPersistido extends DatosNuevoPagoPendiente {
  readonly id: number;
  readonly referenciaExterna: string | null;
  readonly estado: EstadoPago;
}

export class Pago {
  public readonly id: number | null;
  public readonly reservaId: number;
  public readonly pasarelaId: string;
  public readonly montoCOP: number;
  public readonly fechaRegistro: Date;
  private _referenciaExterna: string | null;
  private _estado: EstadoPago;

  private constructor(datos: {
    id: number | null;
    reservaId: number;
    pasarelaId: string;
    referenciaExterna: string | null;
    montoCOP: number;
    estado: EstadoPago;
    fechaRegistro: Date;
  }) {
    if (datos.id !== null && (!Number.isInteger(datos.id) || datos.id <= 0)) {
      throw new ErrorDominio('El identificador persistido del pago debe ser un entero positivo.');
    }
    if (!Number.isInteger(datos.reservaId) || datos.reservaId <= 0) {
      throw new ErrorDominio('El identificador de la reserva del pago no es válido.');
    }

    const pasarelaLimpia = typeof datos.pasarelaId === 'string'
      ? datos.pasarelaId.trim()
      : '';
    if (pasarelaLimpia.length === 0) {
      throw new ErrorDominio('El identificador de la pasarela del pago no puede estar vacío.');
    }
    if (
      typeof datos.montoCOP !== 'number'
      || !Number.isInteger(datos.montoCOP)
      || datos.montoCOP <= 0
    ) {
      throw new ErrorDominio('El monto del pago debe ser un entero en COP estrictamente mayor que 0.');
    }
    if (!ESTADOS_PAGO_VALIDOS.includes(datos.estado)) {
      throw new ErrorDominio('El estado del pago no es válido.');
    }
    if (!(datos.fechaRegistro instanceof Date) || Number.isNaN(datos.fechaRegistro.getTime())) {
      throw new ErrorDominio('La fecha de registro del pago no es válida.');
    }
    if (
      datos.referenciaExterna !== null
      && (typeof datos.referenciaExterna !== 'string' || datos.referenciaExterna.trim().length === 0)
    ) {
      throw new ErrorDominio('La referencia externa del pago no puede estar vacía.');
    }

    this.id = datos.id;
    this.reservaId = datos.reservaId;
    this.pasarelaId = pasarelaLimpia;
    this._referenciaExterna = datos.referenciaExterna?.trim() ?? null;
    this.montoCOP = datos.montoCOP;
    this._estado = datos.estado;
    this.fechaRegistro = structuredClone(datos.fechaRegistro);
    Object.defineProperties(this, {
      id: { writable: false, configurable: false },
      reservaId: { writable: false, configurable: false },
      pasarelaId: { writable: false, configurable: false },
      montoCOP: { writable: false, configurable: false },
      fechaRegistro: { writable: false, configurable: false },
    });
    Object.seal(this);
  }

  public static crearPendiente(datos: DatosNuevoPagoPendiente): Pago {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio('Los datos del pago pendiente son obligatorios.');
    }
    return new Pago({
      id: null,
      reservaId: datos.reservaId,
      pasarelaId: datos.pasarelaId,
      referenciaExterna: null,
      montoCOP: datos.montoCOP,
      estado: 'pendiente',
      fechaRegistro: datos.fechaRegistro,
    });
  }

  public static reconstruir(datos: DatosPagoPersistido): Pago {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio('Los datos persistidos del pago son obligatorios.');
    }
    return new Pago({
      id: datos.id,
      reservaId: datos.reservaId,
      pasarelaId: datos.pasarelaId,
      referenciaExterna: datos.referenciaExterna,
      montoCOP: datos.montoCOP,
      estado: datos.estado,
      fechaRegistro: datos.fechaRegistro,
    });
  }

  public get estado(): EstadoPago {
    return this._estado;
  }

  public get referenciaExterna(): string | null {
    return this._referenciaExterna;
  }

  public guardarReferenciaPendiente(referenciaExterna: string): void {
    if (this._estado !== 'pendiente') {
      throw new ErrorConflictoDominio(
        'Solo un pago pendiente puede registrar una referencia externa.'
      );
    }
    if (typeof referenciaExterna !== 'string' || referenciaExterna.trim().length === 0) {
      throw new ErrorDominio('La referencia externa del pago no puede estar vacía.');
    }
    this._referenciaExterna = referenciaExterna.trim();
  }

  public aprobar(referenciaExterna: string): void {
    this.validarTransicionDesdePendiente(referenciaExterna);
    this._referenciaExterna = referenciaExterna.trim();
    this._estado = 'aprobado';
  }

  public rechazar(referenciaExterna: string): void {
    this.validarTransicionDesdePendiente(referenciaExterna);
    this._referenciaExterna = referenciaExterna.trim();
    this._estado = 'rechazado';
  }

  /** Verifica que el pago fue cobrado por la pasarela indicada (S-09). */
  public perteneceAPasarela(pasarelaId: string): boolean {
    return typeof pasarelaId === 'string' && this.pasarelaId === pasarelaId.trim();
  }

  /** Un pago ya resuelto (no pendiente) debe atenderse de forma idempotente (CU-06). */
  public estaResuelto(): boolean {
    return this._estado !== 'pendiente';
  }

  /** Confirmación asíncrona 'aprobado' sobre un pago pendiente con referencia ya registrada. */
  public confirmarAprobacionAsincrona(): void {
    this.aprobar(this.exigirReferenciaRegistrada());
  }

  /** Confirmación asíncrona 'rechazado' sobre un pago pendiente con referencia ya registrada. */
  public confirmarRechazoAsincrono(): void {
    this.rechazar(this.exigirReferenciaRegistrada());
  }

  /** Cadena pendiente → aprobado → reembolsado (01-logica.md). */
  public marcarComoReembolsado(): void {
    if (this._estado !== 'aprobado') {
      throw new ErrorConflictoDominio(
        'Solo un pago aprobado puede pasar al estado reembolsado.'
      );
    }
    this._estado = 'reembolsado';
  }

  public marcarReembolsado(): void {
    this.marcarComoReembolsado();
  }

  private exigirReferenciaRegistrada(): string {
    if (this._referenciaExterna === null) {
      throw new ErrorDominio(
        'El pago no tiene referencia externa registrada para confirmarse de forma asíncrona.'
      );
    }
    return this._referenciaExterna;
  }

  private validarTransicionDesdePendiente(referenciaExterna: string): void {
    if (this._estado !== 'pendiente') {
      throw new ErrorConflictoDominio(
        'Solo un pago pendiente puede pasar a aprobado o rechazado.'
      );
    }
    if (typeof referenciaExterna !== 'string' || referenciaExterna.trim().length === 0) {
      throw new ErrorDominio('La referencia externa del pago no puede estar vacía.');
    }
  }
}
