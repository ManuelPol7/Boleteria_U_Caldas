import { appendFile } from 'node:fs/promises';
import {
  NotificacionBoletasEmitidasDTO,
  PuertoMensajeria,
} from '../../../nucleo/puertos/salida/puerto-mensajeria';

export class AdaptadorMensajeriaArchivo implements PuertoMensajeria {
  public constructor(private readonly rutaArchivo: string) {}

  public async enviarBoletasEmitidas(
    notificacion: NotificacionBoletasEmitidasDTO
  ): Promise<void> {
    await appendFile(
      this.rutaArchivo,
      `${JSON.stringify(notificacion)}${'\n'}`,
      'utf8'
    );
  }
}
