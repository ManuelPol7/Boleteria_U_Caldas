import { ErrorDominio } from './errores';

/** Clasificación académica consultada al SIA (Glosario, S-02). */
export type TipoPublico = 'ESTUDIANTE' | 'EGRESADO' | 'AMBOS' | 'EXTERNO';

export const TIPOS_PUBLICO_VALIDOS: readonly TipoPublico[] = [
  'ESTUDIANTE',
  'EGRESADO',
  'AMBOS',
  'EXTERNO',
];

const PATRON_CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PATRON_CELULAR_VALIDO = /^\+?[\d\s-]{7,15}$/;
const MIN_DIGITOS_CELULAR = 7;

export interface DatosContactoComprador {
  readonly documento: string;
  readonly correo: string;
  readonly celular: string;
  readonly consentimientoDatos: boolean;
}

export interface DatosContactoValidados {
  readonly documento: string;
  readonly correo: string;
  readonly celular: string;
  readonly consentimientoDatos: true;
}

export interface DatosNuevoComprador extends DatosContactoComprador {
  readonly tipoPublico: TipoPublico;
}

export interface DatosCompradorPersistido extends DatosNuevoComprador {
  readonly id: number;
}

export interface CriteriosConsultaComprador {
  readonly documento: string;
  readonly correo?: string;
}

export interface CriteriosConsultaCompradorNormalizados {
  readonly documento: string;
  readonly correo?: string;
}

function contarDigitos(texto: string): number {
  let conteo = 0;
  for (const caracter of texto) {
    if (caracter >= '0' && caracter <= '9') {
      conteo += 1;
    }
  }
  return conteo;
}

/** Entidad de dominio Comprador con minimización y consentimiento Ley 1581 de 2012 (RN-04, S-10). */
export class Comprador {
  public readonly id: number | null;
  public readonly documento: string;
  public readonly correo: string;
  public readonly celular: string;
  public readonly tipoPublico: TipoPublico;
  public readonly consentimientoDatos: boolean;

  private constructor(datos: {
    id: number | null;
    documento: string;
    correo: string;
    celular: string;
    tipoPublico: TipoPublico;
    consentimientoDatos: boolean;
  }) {
    if (datos.id !== null && (!Number.isInteger(datos.id) || datos.id <= 0)) {
      throw new ErrorDominio(
        'El identificador del comprador persistido debe ser un entero positivo.'
      );
    }

    const validados = Comprador.validarDatosContactoYConsentimiento({
      documento: datos.documento,
      correo: datos.correo,
      celular: datos.celular,
      consentimientoDatos: datos.consentimientoDatos,
    });

    if (!TIPOS_PUBLICO_VALIDOS.includes(datos.tipoPublico)) {
      throw new ErrorDominio('El tipo de público del comprador no es válido.');
    }

    this.id = datos.id;
    this.documento = validados.documento;
    this.correo = validados.correo;
    this.celular = validados.celular;
    this.tipoPublico = datos.tipoPublico;
    this.consentimientoDatos = validados.consentimientoDatos;
    Object.freeze(this);
  }

  /** Valida documento, correo, celular y autorización previa de datos antes de persistir o consultar SIA. */
  public static validarDatosContactoYConsentimiento(
    datos: DatosContactoComprador
  ): DatosContactoValidados {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio('El documento, correo válido y celular son obligatorios.');
    }

    const documentoLimpio = typeof datos.documento === 'string' ? datos.documento.trim() : '';
    const correoLimpio = typeof datos.correo === 'string' ? datos.correo.trim() : '';
    const celularLimpio = typeof datos.celular === 'string' ? datos.celular.trim() : '';

    if (
      documentoLimpio.length === 0 ||
      correoLimpio.length === 0 ||
      !Comprador.esCorreoValido(correoLimpio) ||
      celularLimpio.length === 0 ||
      !PATRON_CELULAR_VALIDO.test(celularLimpio) ||
      contarDigitos(celularLimpio) < MIN_DIGITOS_CELULAR
    ) {
      throw new ErrorDominio('El documento, correo válido y celular son obligatorios.');
    }

    if (datos.consentimientoDatos !== true) {
      throw new ErrorDominio('La aceptación de la política de datos es obligatoria.');
    }

    return {
      documento: documentoLimpio,
      correo: correoLimpio,
      celular: celularLimpio,
      consentimientoDatos: true,
    };
  }

  public static crearNuevo(datos: DatosNuevoComprador): Comprador {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio('El documento, correo válido y celular son obligatorios.');
    }

    return new Comprador({
      id: null,
      documento: datos.documento,
      correo: datos.correo,
      celular: datos.celular,
      tipoPublico: datos.tipoPublico,
      consentimientoDatos: datos.consentimientoDatos,
    });
  }

  public static reconstruir(datos: DatosCompradorPersistido): Comprador {
    if (!datos || typeof datos !== 'object') {
      throw new ErrorDominio(
        'El identificador del comprador persistido debe ser un entero positivo.'
      );
    }

    return new Comprador({
      id: datos.id,
      documento: datos.documento,
      correo: datos.correo,
      celular: datos.celular,
      tipoPublico: datos.tipoPublico,
      consentimientoDatos: datos.consentimientoDatos,
    });
  }

  public static esCorreoValido(correo: string): boolean {
    return typeof correo === 'string' && PATRON_CORREO_VALIDO.test(correo.trim());
  }

  public static enmascararCorreo(correo: string): string {
    const correoLimpio = typeof correo === 'string' ? correo.trim() : '';
    if (!Comprador.esCorreoValido(correoLimpio)) {
      throw new ErrorDominio('Se requiere un correo válido para proteger los datos del comprador.');
    }

    const [usuario, dominio] = correoLimpio.split('@');
    const inicialUsuario = Array.from(usuario ?? '')[0] ?? '';
    return `${inicialUsuario}***@${dominio ?? ''}`;
  }

  /** Normaliza los datos usados para localizar reservas sin alterar el comprador persistido. */
  public static normalizarCriteriosConsulta(
    criterios: CriteriosConsultaComprador
  ): CriteriosConsultaCompradorNormalizados {
    if (!criterios || typeof criterios !== 'object') {
      throw new ErrorDominio('Se requieren criterios válidos para consultar las reservas.');
    }

    const documento =
      typeof criterios.documento === 'string' ? criterios.documento.trim() : '';
    const correo =
      typeof criterios.correo === 'string'
        ? criterios.correo.trim().toLowerCase()
        : undefined;

    return correo === undefined ? { documento } : { documento, correo };
  }

  /** Devuelve la inicial del usuario y el dominio, ocultando el resto del correo. */
  public correoEnmascarado(): string {
    return Comprador.enmascararCorreo(this.correo);
  }
}
