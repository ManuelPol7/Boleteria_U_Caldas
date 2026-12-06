import {
  PuertoPasarelaPago,
  ResultadoCobroPasarela,
  ResultadoReembolso,
  SolicitudCobroPasarela,
  SolicitudReembolso,
  SolicitudReembolsoPasarela,
} from '../../../nucleo/puertos/salida/puerto-pasarela-pago';

/**
 * Enrutador de pasarelas (ADR-006, S-09): delega nuevos cobros en la pasarela activa de `.env`
 * y enruta cada reembolso al adaptador cuyo `pasarelaId` coincide con el del pago original.
 */
export class CatalogoPasarelas implements PuertoPasarelaPago {
  private readonly pasarelaActiva: PuertoPasarelaPago;
  private readonly pasarelasPorId: ReadonlyMap<string, PuertoPasarelaPago>;

  public constructor(
    pasarelaActivaId: string,
    pasarelas: readonly PuertoPasarelaPago[]
  ) {
    const mapa = new Map<string, PuertoPasarelaPago>();
    for (const pasarela of pasarelas) {
      mapa.set(pasarela.obtenerPasarelaId(), pasarela);
    }

    const activa = mapa.get(pasarelaActivaId.trim());
    if (activa === undefined) {
      throw new Error(
        `No existe un adaptador registrado en CatalogoPasarelas para "${pasarelaActivaId}".`
      );
    }

    this.pasarelaActiva = activa;
    this.pasarelasPorId = mapa;
  }

  public obtenerPasarelaId(): string {
    return this.pasarelaActiva.obtenerPasarelaId();
  }

  public iniciarCobro(solicitud: SolicitudCobroPasarela): Promise<ResultadoCobroPasarela> {
    return this.pasarelaActiva.iniciarCobro(solicitud);
  }

  public solicitarReembolso(solicitud: SolicitudReembolsoPasarela): Promise<void> {
    const pasarelaOriginal = this.pasarelasPorId.get(solicitud.pasarelaId.trim());
    if (pasarelaOriginal === undefined) {
      throw new Error(
        `No se encontró pasarela registrada para reembolsar "${solicitud.pasarelaId}".`
      );
    }
    return pasarelaOriginal.solicitarReembolso(solicitud);
  }

  public reembolsar(solicitud: SolicitudReembolso): Promise<ResultadoReembolso> {
    const pasarelaOriginal = this.pasarelasPorId.get(solicitud.pasarelaId.trim());
    if (pasarelaOriginal === undefined) {
      return Promise.resolve({
        exito: false,
        mensaje: `No se encontró pasarela registrada para reembolsar "${solicitud.pasarelaId}".`,
      });
    }
    return pasarelaOriginal.reembolsar(solicitud);
  }
}
