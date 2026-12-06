import { appendFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import {
  NotificacionCancelacion,
  NotificacionBoletasEmitidasDTO,
  NotificacionReembolsoDTO,
  PuertoMensajeria,
} from '../../../nucleo/puertos/salida/puerto-mensajeria';

export class AdaptadorMensajeriaArchivo implements PuertoMensajeria {
  public constructor(private readonly rutaArchivo: string) {}

  public async enviarBoletasEmitidas(
    notificacion: NotificacionBoletasEmitidasDTO
  ): Promise<void> {
    await mkdir(dirname(this.rutaArchivo), { recursive: true });
    await appendFile(
      this.rutaArchivo,
      `${JSON.stringify(notificacion)}${'\n'}`,
      'utf8'
    );
  }

  public async enviarNotificacionReembolso(
    notificacion: NotificacionReembolsoDTO
  ): Promise<void> {
    await mkdir(dirname(this.rutaArchivo), { recursive: true });
    await appendFile(
      this.rutaArchivo,
      `${JSON.stringify({ tipo: 'reembolso_automatico', ...notificacion })}${'\n'}`,
      'utf8'
    );
  }

  public async enviarNotificacionCancelacionEvento(
    notificacion: NotificacionCancelacion
  ): Promise<void> {
    await mkdir(dirname(this.rutaArchivo), { recursive: true });
    await appendFile(
      this.rutaArchivo,
      `${JSON.stringify({ tipo: 'cancelacion_evento', ...notificacion })}${'\n'}`,
      'utf8'
    );
  }
}
