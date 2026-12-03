import { TipoPublico } from '../../../nucleo/dominio/comprador';
import { PuertoSIA } from '../../../nucleo/puertos/salida/puerto-sia';
import { DATOS_SEMILLA_SIA, RegistroExternoSIA } from './datos-semilla-sia';

/** Traduce registros simulados del SIA hacia TipoPublico sin filtrar esquemas externos al núcleo (EAC-05). */
export class AdaptadorSIASimulado implements PuertoSIA {
  private readonly registrosPorDocumento: ReadonlyMap<string, RegistroExternoSIA>;

  public constructor(registros: readonly RegistroExternoSIA[] = DATOS_SEMILLA_SIA) {
    const mapa = new Map<string, RegistroExternoSIA>();
    for (const registro of registros) {
      const clave = registro.numeroIdentificacion.trim();
      if (clave.length > 0) {
        mapa.set(clave, registro);
      }
    }
    this.registrosPorDocumento = mapa;
  }

  public async consultarVinculoPorDocumento(documento: string): Promise<TipoPublico> {
    const registro = this.registrosPorDocumento.get(documento.trim());
    if (registro === undefined) {
      return 'EXTERNO';
    }

    if (registro.esEstudianteActivo && registro.esEgresadoRegistrado) {
      return 'AMBOS';
    }

    if (registro.esEstudianteActivo) {
      return 'ESTUDIANTE';
    }

    if (registro.esEgresadoRegistrado) {
      return 'EGRESADO';
    }

    return 'EXTERNO';
  }
}
