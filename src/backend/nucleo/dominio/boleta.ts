import { ErrorConflictoDominio, ErrorDominio } from './errores';

export type EstadoBoleta = 'emitida' | 'anulada';

export const ESTADOS_BOLETA_VALIDOS: readonly EstadoBoleta[] = ['emitida', 'anulada'];

export interface DatosNuevaBoletaEmitida {
  readonly reservaId: number;
  readonly codigoUnico: string;
  readonly precioPagadoCOP: number;
  readonly esTarifaPreferencial: boolean;
}

export interface DatosBoletaPersistida extends DatosNuevaBoletaEmitida {
  readonly id: number;
  readonly estado: EstadoBoleta;
}

export class Boleta {
  public readonly id: number | null;
  public readonly reservaId: number;
  public readonly codigoUnico: string;
  public readonly precioPagadoCOP: number;
  public readonly esTarifaPreferencial: boolean;
  private _estado: EstadoBoleta;

  private constructor(datos: {
    id: number | null;
    reservaId: number;
    codigoUnico: string;
    precioPagadoCOP: number;
    esTarifaPreferencial: boolean;
    estado: EstadoBoleta;
  }) {
    if (datos.id !== null && (!Number.isInteger(datos.id) || datos.id <= 0)) {
      throw new ErrorDominio('El identificador persistido de la boleta debe ser un entero positivo.');
    }
    if (!Number.isInteger(datos.reservaId) || datos.reservaId <= 0) {
      throw new ErrorDominio('El identificador de la reserva de la boleta no es válido.');
    }
    const codigoLimpio = typeof datos.codigoUnico === 'string'
      ? datos.codigoUnico.trim()
      : '';
    if (codigoLimpio.length === 0) {
      throw new ErrorDominio('El código único de la boleta no puede estar vacío.');
    }
    if (
      typeof datos.precioPagadoCOP !== 'number'
      || !Number.isInteger(datos.precioPagadoCOP)
      || datos.precioPagadoCOP <= 0
    ) {
      throw new ErrorDominio(
        'El precio pagado de la boleta debe ser un entero en COP estrictamente mayor que 0.'
      );
    }
    if (typeof datos.esTarifaPreferencial !== 'boolean') {
      throw new ErrorDominio('La indicación de tarifa preferencial de la boleta no es válida.');
    }
    if (!ESTADOS_BOLETA_VALIDOS.includes(datos.estado)) {
      throw new ErrorDominio('El estado de la boleta no es válido.');
    }

    this.id = datos.id;
    this.reservaId = datos.reservaId;
    this.codigoUnico = codigoLimpio;
    this.precioPagadoCOP = datos.precioPagadoCOP;
    this.esTarifaPreferencial = datos.esTarifaPreferencial;
    this._estado = datos.estado;
    Object.defineProperties(this, {
      id: { writable: false, configurable: false },
      reservaId: { writable: false, configurable: false },
      codigoUnico: { writable: false, configurable: false },
      precioPagadoCOP: { writable: false, configurable: false },
      esTarifaPreferencial: { writable: false, configurable: false },
    });
    Object.seal(this);
  }

  public static crearEmitida(datos: DatosNuevaBoletaEmitida): Boleta {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio('Los datos de la boleta emitida son obligatorios.');
    }
    return new Boleta({
      id: null,
      reservaId: datos.reservaId,
      codigoUnico: datos.codigoUnico,
      precioPagadoCOP: datos.precioPagadoCOP,
      esTarifaPreferencial: datos.esTarifaPreferencial,
      estado: 'emitida',
    });
  }

  public static reconstruir(datos: DatosBoletaPersistida): Boleta {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio('Los datos persistidos de la boleta son obligatorios.');
    }
    return new Boleta({
      id: datos.id,
      reservaId: datos.reservaId,
      codigoUnico: datos.codigoUnico,
      precioPagadoCOP: datos.precioPagadoCOP,
      esTarifaPreferencial: datos.esTarifaPreferencial,
      estado: datos.estado,
    });
  }

  public get estado(): EstadoBoleta {
    return this._estado;
  }

  public anular(): void {
    if (this._estado !== 'emitida') {
      throw new ErrorConflictoDominio('Solo una boleta emitida puede pasar al estado anulada.');
    }
    this._estado = 'anulada';
  }
}
