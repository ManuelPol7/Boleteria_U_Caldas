import { PuertoReloj } from '../../../nucleo/puertos/salida/puerto-reloj';

export class AdaptadorRelojSistema implements PuertoReloj {
  public ahora(): Date {
    return new Date();
  }
}
