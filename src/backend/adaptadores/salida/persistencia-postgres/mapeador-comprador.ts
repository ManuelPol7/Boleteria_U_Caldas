import { Comprador, TipoPublico, TIPOS_PUBLICO_VALIDOS } from '../../../nucleo/dominio/comprador';
import { ErrorDominio } from '../../../nucleo/dominio/errores';

export interface FilaCompradorSQL {
  id: number;
  documento: string;
  correo: string;
  celular: string;
  tipo_publico: string;
  consentimiento_datos: boolean;
}

export interface ParametrosUpsertCompradorSQL {
  readonly documento: string;
  readonly correo: string;
  readonly celular: string;
  readonly tipoPublico: TipoPublico;
  readonly consentimientoDatos: boolean;
}

function esTipoPublicoValido(valor: string): valor is TipoPublico {
  return (TIPOS_PUBLICO_VALIDOS as readonly string[]).includes(valor);
}

/** Reconstruye la entidad de dominio Comprador a partir de una fila de PostgreSQL. */
export function mapearFilaAComprador(fila: FilaCompradorSQL): Comprador {
  if (!esTipoPublicoValido(fila.tipo_publico)) {
    throw new ErrorDominio(`Tipo de público desconocido en persistencia: ${fila.tipo_publico}`);
  }

  return Comprador.reconstruir({
    id: Number(fila.id),
    documento: fila.documento,
    correo: fila.correo,
    celular: fila.celular,
    tipoPublico: fila.tipo_publico,
    consentimientoDatos: Boolean(fila.consentimiento_datos),
  });
}

/** Convierte una entidad Comprador en parámetros SQL ordenados para UPSERT. */
export function mapearCompradorAParametrosUpsert(
  comprador: Comprador
): ParametrosUpsertCompradorSQL {
  return {
    documento: comprador.documento,
    correo: comprador.correo,
    celular: comprador.celular,
    tipoPublico: comprador.tipoPublico,
    consentimientoDatos: comprador.consentimientoDatos,
  };
}
