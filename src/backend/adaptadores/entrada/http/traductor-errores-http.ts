export interface RespuestaErrorHTTP {
  readonly statusCode: number;
  readonly mensaje: string;
}

/** Traductor extensible (OCP/LSP) de errores del dominio a códigos HTTP sin acoplarse a sus clases. */
export class TraductorErroresHTTP {
  private readonly codigosPorNombreError: ReadonlyMap<string, number>;

  public constructor(mapeoCodigos: ReadonlyArray<readonly [string, number]>) {
    this.codigosPorNombreError = new Map<string, number>(mapeoCodigos);
  }

  public traducir(error: unknown): RespuestaErrorHTTP | null {
    if (!(error instanceof Error)) {
      return null;
    }

    const statusCode = this.codigosPorNombreError.get(error.name);
    if (statusCode === undefined) {
      return null;
    }

    return {
      statusCode,
      mensaje: error.message,
    };
  }

  public traducirNoEncontrado(mensaje: string): RespuestaErrorHTTP {
    return {
      statusCode: 404,
      mensaje,
    };
  }
}

export const TRADUCTOR_ERRORES_HTTP_POR_DEFECTO = new TraductorErroresHTTP([
  ['ErrorEventoNoEncontrado', 404],
  ['ErrorLocalidadNoEncontrada', 404],
  ['ErrorPagoNoEncontrado', 404],
  ['ErrorConflictoDominio', 409],
  ['ErrorDominio', 400],
]);
