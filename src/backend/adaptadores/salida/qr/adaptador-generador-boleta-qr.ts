import { randomBytes } from 'node:crypto';
import QRCode from 'qrcode';
import {
  PuertoGeneradorCodigo,
  PuertoGeneradorQR,
} from '../../../nucleo/puertos/salida/puerto-generador-qr';

export class AdaptadorGeneradorBoletaQR
  implements PuertoGeneradorCodigo, PuertoGeneradorQR
{
  public generarCodigoUnicoBoleta(): string {
    return randomBytes(16).toString('hex');
  }

  public async generarImagenQR(codigoUnico: string): Promise<string> {
    return QRCode.toDataURL(codigoUnico);
  }
}
