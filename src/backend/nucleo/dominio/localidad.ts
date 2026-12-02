import { ErrorDominio } from './errores';

export interface DatosNuevaLocalidad {
  readonly nombre: string;
  readonly aforo: number;
  readonly precioCOP: number;
}

export interface DatosLocalidadPersistida extends DatosNuevaLocalidad {
  readonly id: number;
}

export class Localidad {
  public readonly id: number | null;
  public readonly nombre: string;
  public readonly aforo: number;
  public readonly precioCOP: number;

  private constructor(datos: {
    id: number | null;
    nombre: string;
    aforo: number;
    precioCOP: number;
  }) {
    if (datos.id !== null && (!Number.isInteger(datos.id) || datos.id <= 0)) {
      throw new ErrorDominio(
        'El identificador de la localidad persistida debe ser un entero positivo.'
      );
    }

    const nombreLimpio = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
    if (nombreLimpio.length === 0) {
      throw new ErrorDominio(
        'Cada localidad debe tener nombre no vacío y un aforo entero estrictamente mayor que 0.'
      );
    }

    if (typeof datos.aforo !== 'number' || !Number.isInteger(datos.aforo) || datos.aforo <= 0) {
      throw new ErrorDominio(
        'Cada localidad debe tener nombre no vacío y un aforo entero estrictamente mayor que 0.'
      );
    }

    if (
      typeof datos.precioCOP !== 'number' ||
      !Number.isInteger(datos.precioCOP) ||
      datos.precioCOP <= 0
    ) {
      throw new ErrorDominio(
        'El precio en COP de cada localidad debe ser un número entero estrictamente mayor que 0.'
      );
    }

    this.id = datos.id;
    this.nombre = nombreLimpio;
    this.aforo = datos.aforo;
    this.precioCOP = datos.precioCOP;
    Object.freeze(this);
  }

  public static crearNueva(datos: DatosNuevaLocalidad): Localidad {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio(
        'Cada localidad debe tener nombre no vacío y un aforo entero estrictamente mayor que 0.'
      );
    }

    return new Localidad({
      id: null,
      nombre: datos.nombre,
      aforo: datos.aforo,
      precioCOP: datos.precioCOP,
    });
  }

  public static reconstruir(datos: DatosLocalidadPersistida): Localidad {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio(
        'El identificador de la localidad persistida debe ser un entero positivo.'
      );
    }

    return new Localidad({
      id: datos.id,
      nombre: datos.nombre,
      aforo: datos.aforo,
      precioCOP: datos.precioCOP,
    });
  }

  public obtenerNombreNormalizado(): string {
    return this.nombre.toLowerCase();
  }

  /** Calcula el cupo disponible sin permitir valores negativos tras descontar ocupación. */
  public calcularCupoDisponible(boletasOcupadas: number): number {
    if (
      typeof boletasOcupadas !== 'number' ||
      !Number.isInteger(boletasOcupadas) ||
      boletasOcupadas < 0
    ) {
      throw new ErrorDominio(
        'La cantidad de boletas ocupadas debe ser un número entero mayor o igual a 0.'
      );
    }

    return Math.max(0, this.aforo - boletasOcupadas);
  }

  /** Indica si la localidad quedó sin cupo disponible (agotada). */
  public estaAgotada(boletasOcupadas: number): boolean {
    return this.calcularCupoDisponible(boletasOcupadas) === 0;
  }

  public esIgualA(otra: Localidad): boolean {
    return (
      this.id === otra.id &&
      this.nombre === otra.nombre &&
      this.aforo === otra.aforo &&
      this.precioCOP === otra.precioCOP
    );
  }
}
