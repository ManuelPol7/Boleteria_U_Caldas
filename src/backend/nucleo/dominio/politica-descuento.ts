import { TipoPublico } from './comprador';
import { ErrorDominio } from './errores';

/** Contrato polimórfico (OCP) para calcular descuento y valor a pagar por boleta según vínculo. */
export interface PoliticaDescuento {
  readonly tipoPublico: TipoPublico;
  calcularDescuentoBoletaCOP(precioUnitarioCOP: number): number;
  calcularValorAPagarBoletaCOP(precioUnitarioCOP: number): number;
}

/** Abstracción (DIP) para resolver la política de descuento aplicable al vínculo del comprador. */
export interface ResolvedorPoliticaDescuento {
  resolver(tipoPublico: TipoPublico, puedeAplicarDescuento: boolean): PoliticaDescuento;
}

function validarPrecioUnitarioCOP(precioUnitarioCOP: number): void {
  if (
    typeof precioUnitarioCOP !== 'number' ||
    !Number.isInteger(precioUnitarioCOP) ||
    precioUnitarioCOP <= 0
  ) {
    throw new ErrorDominio('El precio unitario en COP debe ser un entero estrictamente mayor que 0.');
  }
}

/** Plantilla base para políticas basadas en porcentaje entero aplicable a 1 boleta. */
export abstract class PoliticaDescuentoBase implements PoliticaDescuento {
  public abstract readonly tipoPublico: TipoPublico;
  protected abstract readonly porcentajeDescuento: number;

  public calcularDescuentoBoletaCOP(precioUnitarioCOP: number): number {
    validarPrecioUnitarioCOP(precioUnitarioCOP);
    return Math.round((precioUnitarioCOP * this.porcentajeDescuento) / 100);
  }

  public calcularValorAPagarBoletaCOP(precioUnitarioCOP: number): number {
    return precioUnitarioCOP - this.calcularDescuentoBoletaCOP(precioUnitarioCOP);
  }
}

/** Política del 50 % de descuento para estudiante activo verificado en el SIA (OB-04). */
export class PoliticaDescuentoEstudiante extends PoliticaDescuentoBase {
  public readonly tipoPublico: TipoPublico = 'ESTUDIANTE';
  protected readonly porcentajeDescuento = 50;
}

/** Política del 30 % de descuento para egresado verificado en el SIA (OB-04). */
export class PoliticaDescuentoEgresado extends PoliticaDescuentoBase {
  public readonly tipoPublico: TipoPublico = 'EGRESADO';
  protected readonly porcentajeDescuento = 30;
}

/** Política de tarifa plena (0 % de descuento) para público externo o cupo de beneficio agotado. */
export class PoliticaSinDescuento extends PoliticaDescuentoBase {
  public readonly tipoPublico: TipoPublico = 'EXTERNO';
  protected readonly porcentajeDescuento = 0;
}

/** Política compuesta para doble vínculo (S-02): selecciona automáticamente el mayor descuento. */
export class PoliticaDescuentoDobleVinculo implements PoliticaDescuento {
  public readonly tipoPublico: TipoPublico = 'AMBOS';
  private readonly politicasAplicables: readonly PoliticaDescuento[];

  public constructor(politicasAplicables: readonly PoliticaDescuento[]) {
    if (!Array.isArray(politicasAplicables) || politicasAplicables.length === 0) {
      throw new ErrorDominio(
        'La política de doble vínculo requiere al menos una política de descuento aplicable.'
      );
    }
    this.politicasAplicables = [...politicasAplicables];
  }

  public calcularDescuentoBoletaCOP(precioUnitarioCOP: number): number {
    validarPrecioUnitarioCOP(precioUnitarioCOP);
    return Math.max(
      ...this.politicasAplicables.map((politica) =>
        politica.calcularDescuentoBoletaCOP(precioUnitarioCOP)
      )
    );
  }

  public calcularValorAPagarBoletaCOP(precioUnitarioCOP: number): number {
    return precioUnitarioCOP - this.calcularDescuentoBoletaCOP(precioUnitarioCOP);
  }
}

/** Registro extensible por composición (OCP/DIP) para resolver políticas sin condicionales por tipo. */
export class RegistroPoliticasDescuento implements ResolvedorPoliticaDescuento {
  private readonly politicasPorTipo: ReadonlyMap<TipoPublico, PoliticaDescuento>;
  private readonly politicaSinDescuento: PoliticaDescuento;

  public constructor(
    politicas: readonly PoliticaDescuento[],
    politicaSinDescuento: PoliticaDescuento
  ) {
    if (!Array.isArray(politicas) || politicas.length === 0) {
      throw new ErrorDominio('Se requiere al menos una política de descuento registrada.');
    }
    const mapa = new Map<TipoPublico, PoliticaDescuento>();
    for (const politica of politicas) {
      mapa.set(politica.tipoPublico, politica);
    }
    this.politicasPorTipo = mapa;
    this.politicaSinDescuento = politicaSinDescuento;
  }

  public resolver(tipoPublico: TipoPublico, puedeAplicarDescuento: boolean): PoliticaDescuento {
    if (!puedeAplicarDescuento) {
      return this.politicaSinDescuento;
    }

    const politica = this.politicasPorTipo.get(tipoPublico);
    if (politica === undefined) {
      throw new ErrorDominio('El tipo de público del comprador no es válido.');
    }

    return politica;
  }
}

/** Fábrica de composición por defecto con todas las políticas del reglamento universitario. */
export function crearRegistroPoliticasDescuentoPorDefecto(): ResolvedorPoliticaDescuento {
  const estudiante = new PoliticaDescuentoEstudiante();
  const egresado = new PoliticaDescuentoEgresado();
  const dobleVinculo = new PoliticaDescuentoDobleVinculo([estudiante, egresado]);
  const sinDescuento = new PoliticaSinDescuento();

  return new RegistroPoliticasDescuento(
    [estudiante, egresado, dobleVinculo, sinDescuento],
    sinDescuento
  );
}
