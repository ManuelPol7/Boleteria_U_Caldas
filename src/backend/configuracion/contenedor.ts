import cors from '@fastify/cors';
import Fastify, { FastifyInstance } from 'fastify';
import { Pool } from 'pg';
import { ControladorHTTPComprador } from '../adaptadores/entrada/http/controlador-comprador';
import { ControladorHTTPOrganizador } from '../adaptadores/entrada/http/controlador-organizador';
import { ControladorRelojDemo } from '../adaptadores/entrada/http/controlador-reloj-demo';
import { ControladorWebhookPasarela } from '../adaptadores/entrada/http/controlador-webhook';
import { TRADUCTOR_ERRORES_HTTP_POR_DEFECTO } from '../adaptadores/entrada/http/traductor-errores-http';
import { GestorTransaccionesPostgres } from '../adaptadores/salida/persistencia-postgres/gestor-transacciones-postgres';
import { RepositorioEventosPostgres } from '../adaptadores/salida/persistencia-postgres/repositorio-eventos-postgres';
import { RepositorioPagosYBoletasPostgres } from '../adaptadores/salida/persistencia-postgres/repositorio-pagos-y-boletas-postgres';
import { RepositorioReservasPostgres } from '../adaptadores/salida/persistencia-postgres/repositorio-reservas-postgres';
import { AdaptadorMensajeriaArchivo } from '../adaptadores/salida/mensajeria/adaptador-mensajeria-archivo';
import { AdaptadorMensajeriaConsola } from '../adaptadores/salida/mensajeria/adaptador-mensajeria-consola';
import { AdaptadorPasarelaA } from '../adaptadores/salida/pasarelas/adaptador-pasarela-a';
import { AdaptadorPasarelaB } from '../adaptadores/salida/pasarelas/adaptador-pasarela-b';
import { CatalogoPasarelas } from '../adaptadores/salida/pasarelas/catalogo-pasarelas';
import { AdaptadorGeneradorBoletaQR } from '../adaptadores/salida/qr/adaptador-generador-boleta-qr';
import { AdaptadorRelojControlable } from '../adaptadores/salida/reloj/adaptador-reloj-controlable';
import { AdaptadorRelojSistema } from '../adaptadores/salida/reloj/adaptador-reloj-sistema';
import { ControlRelojDemo } from '../adaptadores/salida/reloj/control-reloj-demo';
import { AdaptadorSIASimulado } from '../adaptadores/salida/sia/adaptador-sia-simulado';
import { ConfirmarPagoAsincronoUseCase } from '../nucleo/casos-uso/confirmar-pago-asincrono';
import { ConsultarBoleteriaUseCase } from '../nucleo/casos-uso/consultar-boleteria';
import { GestionEventosUseCase } from '../nucleo/casos-uso/gestion-eventos';
import { PagarReservaUseCase } from '../nucleo/casos-uso/pagar-reserva';
import { ReservarBoletasUseCase } from '../nucleo/casos-uso/reservar-boletas';
import {
  PoliticaDescuentoDobleVinculo,
  PoliticaDescuentoEgresado,
  PoliticaDescuentoEstudiante,
  PoliticaSinDescuento,
  RegistroPoliticasDescuento,
  ResolvedorPoliticaDescuento,
} from '../nucleo/dominio/politica-descuento';
import { PuertoConfirmarPagoAsincrono } from '../nucleo/puertos/entrada/puerto-confirmar-pago-asincrono';
import { PuertoConsultaBoleteria } from '../nucleo/puertos/entrada/puerto-consulta-boleteria';
import { PuertoGestionEventos } from '../nucleo/puertos/entrada/puerto-gestion-eventos';
import { PuertoPagarReserva } from '../nucleo/puertos/entrada/puerto-pagar-reserva';
import { PuertoReservarBoletas } from '../nucleo/puertos/entrada/puerto-reservar-boletas';
import { PuertoMensajeria } from '../nucleo/puertos/salida/puerto-mensajeria';
import { PuertoPasarelaPago } from '../nucleo/puertos/salida/puerto-pasarela-pago';
import { PuertoReloj } from '../nucleo/puertos/salida/puerto-reloj';
import {
  PuertoGeneradorCodigo,
  PuertoGeneradorQR,
} from '../nucleo/puertos/salida/puerto-generador-qr';

export type ModoRelojConfig = 'sistema' | 'controlable';
export type PasarelaActivaConfig = 'pasarela_a' | 'pasarela_b';
export type MensajeriaActivaConfig = 'consola' | 'archivo';

export interface ConfiguracionAplicacion {
  puerto: number;
  databaseUrl: string;
  modoReloj: ModoRelojConfig;
  pasarelaActiva: PasarelaActivaConfig;
  mensajeriaActiva: MensajeriaActivaConfig;
  rutaArchivoMensajeria: string;
}

export interface AplicacionEnsamblada {
  servidor: FastifyInstance;
  configuracion: ConfiguracionAplicacion;
  pool: Pool;
}

const MODOS_RELOJ_VALIDOS: readonly ModoRelojConfig[] = ['sistema', 'controlable'];
const PASARELAS_VALIDAS: readonly PasarelaActivaConfig[] = ['pasarela_a', 'pasarela_b'];
const MENSAJERIAS_VALIDAS: readonly MensajeriaActivaConfig[] = ['consola', 'archivo'];

function esValorPermitido<T extends string>(
  valor: string,
  permitidos: readonly T[]
): valor is T {
  return (permitidos as readonly string[]).includes(valor);
}

export class ContenedorComposicion {
  public static leerYValidarConfiguracion(
    entorno: NodeJS.ProcessEnv = process.env
  ): ConfiguracionAplicacion {
    const puertoTexto = (entorno.PORT ?? '3000').trim();
    const puerto = Number(puertoTexto);
    if (!Number.isInteger(puerto) || puerto < 1 || puerto > 65535) {
      throw new Error(
        `Configuración inválida en .env: PORT="${puertoTexto}" debe ser un entero entre 1 y 65535.`
      );
    }

    const databaseUrl = (entorno.DATABASE_URL ?? '').trim();
    if (databaseUrl.length === 0) {
      throw new Error(
        'Configuración inválida en .env: DATABASE_URL es obligatoria (ejemplo: postgresql://usuario:clave@localhost:5432/boleteria_db).'
      );
    }

    const modoRelojTexto = (entorno.MODO_RELOJ ?? 'sistema').trim();
    if (!esValorPermitido(modoRelojTexto, MODOS_RELOJ_VALIDOS)) {
      throw new Error(
        `Configuración inválida en .env: MODO_RELOJ="${modoRelojTexto}". Valores permitidos: ${MODOS_RELOJ_VALIDOS.join(' | ')}.`
      );
    }

    const pasarelaTexto = (entorno.PASARELA_ACTIVA ?? 'pasarela_a').trim();
    if (!esValorPermitido(pasarelaTexto, PASARELAS_VALIDAS)) {
      throw new Error(
        `Configuración inválida en .env: PASARELA_ACTIVA="${pasarelaTexto}". Valores permitidos: ${PASARELAS_VALIDAS.join(' | ')}.`
      );
    }

    const mensajeriaTexto = (entorno.MENSAJERIA_ACTIVA ?? 'consola').trim();
    if (!esValorPermitido(mensajeriaTexto, MENSAJERIAS_VALIDAS)) {
      throw new Error(
        `Configuración inválida en .env: MENSAJERIA_ACTIVA="${mensajeriaTexto}". Valores permitidos: ${MENSAJERIAS_VALIDAS.join(' | ')}.`
      );
    }

    const rutaArchivoMensajeria = (entorno.RUTA_ARCHIVO_MENSAJERIA ?? './mensajeria.log').trim();
    if (mensajeriaTexto === 'archivo' && rutaArchivoMensajeria.length === 0) {
      throw new Error(
        'Configuración inválida en .env: RUTA_ARCHIVO_MENSAJERIA no puede estar vacía cuando MENSAJERIA_ACTIVA=archivo.'
      );
    }

    return {
      puerto,
      databaseUrl,
      modoReloj: modoRelojTexto,
      pasarelaActiva: pasarelaTexto,
      mensajeriaActiva: mensajeriaTexto,
      rutaArchivoMensajeria,
    };
  }

  public static async construir(
    entorno: NodeJS.ProcessEnv = process.env
  ): Promise<AplicacionEnsamblada> {
    const configuracion = ContenedorComposicion.leerYValidarConfiguracion(entorno);

    const pool = new Pool({ connectionString: configuracion.databaseUrl });
    const gestorTransacciones = new GestorTransaccionesPostgres(pool);
    const repositorioEventos = new RepositorioEventosPostgres(gestorTransacciones);
    const repositorioReservas = new RepositorioReservasPostgres(gestorTransacciones);
    const repositorioPagosYBoletas = new RepositorioPagosYBoletasPostgres(gestorTransacciones);
    const adaptadoresPasarela: PuertoPasarelaPago[] = [
      new AdaptadorPasarelaA(),
      new AdaptadorPasarelaB(),
    ];
    const pasarelasPorId = new Map<string, PuertoPasarelaPago>();
    for (const pasarela of adaptadoresPasarela) {
      pasarelasPorId.set(pasarela.obtenerPasarelaId(), pasarela);
    }
    const pasarelaPago: PuertoPasarelaPago = new CatalogoPasarelas(
      configuracion.pasarelaActiva,
      adaptadoresPasarela
    );
    const mensajeria: PuertoMensajeria =
      configuracion.mensajeriaActiva === 'consola'
        ? new AdaptadorMensajeriaConsola()
        : new AdaptadorMensajeriaArchivo(configuracion.rutaArchivoMensajeria);
    const puertoSIA = new AdaptadorSIASimulado();
    const generadorBoletaQR = new AdaptadorGeneradorBoletaQR();
    const generadorCodigo: PuertoGeneradorCodigo = generadorBoletaQR;
    const generadorQR: PuertoGeneradorQR = generadorBoletaQR;

    let reloj: PuertoReloj;
    let controlRelojDemo: ControlRelojDemo | null = null;

    if (configuracion.modoReloj === 'controlable') {
      const relojControlable = new AdaptadorRelojControlable();
      reloj = relojControlable;
      controlRelojDemo = relojControlable;
    } else {
      reloj = new AdaptadorRelojSistema();
    }

    const gestionEventosUseCase: PuertoGestionEventos = new GestionEventosUseCase({
      repositorioEventos,
      repositorioReservas,
      repositorioPagosYBoletas,
      gestorTransacciones,
      reloj,
      pasarelasPorId,
      mensajeria,
    });
    const consultarBoleteriaUseCase: PuertoConsultaBoleteria = new ConsultarBoleteriaUseCase({
      repositorioEventos,
      repositorioReservas,
      reloj,
      repositorioPagosYBoletas,
      generadorQR,
    });
    const politicaEstudiante = new PoliticaDescuentoEstudiante();
    const politicaEgresado = new PoliticaDescuentoEgresado();
    const politicaDobleVinculo = new PoliticaDescuentoDobleVinculo([
      politicaEstudiante,
      politicaEgresado,
    ]);
    const politicaSinDescuento = new PoliticaSinDescuento();
    const resolvedorPoliticaDescuento: ResolvedorPoliticaDescuento = new RegistroPoliticasDescuento(
      [politicaEstudiante, politicaEgresado, politicaDobleVinculo, politicaSinDescuento],
      politicaSinDescuento
    );

    const reservarBoletasUseCase: PuertoReservarBoletas = new ReservarBoletasUseCase({
      puertoSIA,
      bloqueadorEventos: repositorioEventos,
      escrituraReservas: repositorioReservas,
      gestorTransacciones,
      reloj,
      resolvedorPoliticaDescuento,
    });

    const pagarReservaUseCase: PuertoPagarReserva = new PagarReservaUseCase({
      bloqueadorReservas: repositorioReservas,
      repositorioPagosYBoletas,
      gestorTransacciones,
      reloj,
      pasarelaPago,
      mensajeria,
      generadorCodigo,
      generadorQR,
    });

    const confirmarPagoAsincronoUseCase: PuertoConfirmarPagoAsincrono =
      new ConfirmarPagoAsincronoUseCase({
        repositorioPagosYBoletas,
        repositorioReservas,
        gestorTransacciones,
        reloj,
        pasarelaPago,
        mensajeria,
        generadorCodigo,
        generadorQR,
      });

    const servidor = Fastify({ logger: true });
    await servidor.register(cors, {
      origin: true,
      methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    });

    servidor.setNotFoundHandler((solicitud, respuesta) => {
      return respuesta.code(404).send({
        mensaje: `Operación o ruta no disponible (${solicitud.method} ${solicitud.url}).`,
      });
    });

    servidor.setErrorHandler((error: Error & { statusCode?: number }, _solicitud, respuesta) => {
      if (error.statusCode !== undefined && error.statusCode >= 400 && error.statusCode < 500) {
        return respuesta.code(error.statusCode).send({
          mensaje: 'Solicitud HTTP mal formada o cuerpo JSON inválido.',
        });
      }

      servidor.log.error(error);
      return respuesta.code(500).send({
        mensaje: 'Error interno del servidor al procesar la solicitud.',
      });
    });

    const controladorOrganizador = new ControladorHTTPOrganizador(gestionEventosUseCase);
    controladorOrganizador.registrarRutas(servidor);

    const controladorComprador = new ControladorHTTPComprador(
      consultarBoleteriaUseCase,
      reservarBoletasUseCase,
      pagarReservaUseCase,
      TRADUCTOR_ERRORES_HTTP_POR_DEFECTO
    );
    controladorComprador.registrarRutas(servidor);

    const controladorWebhook = new ControladorWebhookPasarela(
      confirmarPagoAsincronoUseCase,
      TRADUCTOR_ERRORES_HTTP_POR_DEFECTO
    );
    controladorWebhook.registrarRutas(servidor);

    if (controlRelojDemo !== null) {
      const controladorReloj = new ControladorRelojDemo(controlRelojDemo);
      controladorReloj.registrarRutas(servidor);
    }

    servidor.addHook('onClose', async () => {
      await pool.end();
    });

    return { servidor, configuracion, pool };
  }
}
