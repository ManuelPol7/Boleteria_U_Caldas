import { ContenedorComposicion } from './configuracion/contenedor';

async function iniciarServidor(): Promise<void> {
  const { servidor, configuracion } = await ContenedorComposicion.construir(process.env);

  const cerrarOrdenadamente = async (senal: string): Promise<void> => {
    servidor.log.info(`Recibida señal ${senal}; cerrando servidor HTTP y conexiones PostgreSQL...`);
    await servidor.close();
    process.exit(0);
  };

  process.once('SIGINT', () => {
    void cerrarOrdenadamente('SIGINT');
  });
  process.once('SIGTERM', () => {
    void cerrarOrdenadamente('SIGTERM');
  });

  await servidor.listen({
    port: configuracion.puerto,
    host: '0.0.0.0',
  });

  servidor.log.info(
    `API Backend activa en http://localhost:${configuracion.puerto} (MODO_RELOJ=${configuracion.modoReloj})`
  );
}

if (require.main === module) {
  iniciarServidor().catch((error: unknown) => {
    const detalle = error instanceof Error ? error.message : String(error);
    console.error(`No fue posible iniciar el servidor backend: ${detalle}`);
    process.exit(1);
  });
}
