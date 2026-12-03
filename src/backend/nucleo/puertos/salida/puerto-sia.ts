import { TipoPublico } from '../../dominio/comprador';

/** Puerto secundario para consultar el vínculo académico en el SIA con tipos puros del dominio (EAC-05). */
export interface PuertoSIA {
  consultarVinculoPorDocumento(documento: string): Promise<TipoPublico>;
}
