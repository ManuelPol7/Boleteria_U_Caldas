// Cliente fetch tipado hacia el backend Fastify (T-12, T-09).
// Los tipos replican exactamente los DTO de
// src/backend/nucleo/puertos/entrada/puerto-gestion-eventos.ts,
// src/backend/nucleo/puertos/entrada/puerto-consulta-boleteria.ts,
// src/backend/nucleo/puertos/entrada/puerto-reservar-boletas.ts
// y src/backend/adaptadores/salida/reloj/control-reloj-demo.ts.

export interface LocalidadEntradaDTO {
  nombre: string;
  aforo: number;
  precioCOP: number;
}

export interface RegistrarEventoEntradaDTO {
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  localidades: LocalidadEntradaDTO[];
}

export type EstadoEvento = 'borrador' | 'publicado' | 'cancelado';

export interface LocalidadSalidaDTO {
  id: number;
  nombre: string;
  aforo: number;
  precioCOP: number;
}

export interface EventoRegistradoSalidaDTO {
  id: number;
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  estado: EstadoEvento;
  localidades: LocalidadSalidaDTO[];
}

export interface PublicarEventoEntradaDTO {
  eventoId: number | string;
}

export interface EventoPublicadoSalidaDTO {
  id: number;
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  estado: EstadoEvento;
  localidades: LocalidadSalidaDTO[];
}

export interface CancelarEventoSalidaDTO {
  id: number;
  nombre: string;
  estado: EstadoEvento;
  reservasCanceladas: number;
  reembolsosEjecutados: number;
  notificacionesEnviadas: number;
}

/** Réplica de LocalidadAdministracionSalidaDTO (puerto-gestion-eventos.ts, CU-08). */
export interface LocalidadAdministracionSalidaDTO {
  id: number;
  nombre: string;
  aforo: number;
  boletasPagadas: number;
  reservasVigentes: number;
  boletasEnReservasVigentes: number;
}

/** Réplica de EventoAdministracionSalidaDTO (puerto-gestion-eventos.ts, CU-08). */
export interface EventoAdministracionSalidaDTO {
  id: number;
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  estado: EstadoEvento;
  localidades: LocalidadAdministracionSalidaDTO[];
}

/** Réplica de ConsultarEventosAdministracionSalidaDTO (puerto-gestion-eventos.ts, CU-08). */
export interface ConsultarEventosAdministracionSalidaDTO {
  eventos: EventoAdministracionSalidaDTO[];
  mensaje?: string;
}

export interface EstadoRelojDemo {
  modo: 'controlable';
  ahoraISO: string;
  fechaHoraBogota: string;
}

/** Réplica de LocalidadCarteleraSalidaDTO (puerto-consulta-boleteria.ts). */
export interface LocalidadCarteleraSalidaDTO {
  id: number;
  nombre: string;
  precioCOP: number;
  cupoDisponible: number;
  agotada: boolean;
}

export type EstadoComercialEvento = 'Disponible' | 'Venta cerrada';

/** Réplica de EventoCarteleraSalidaDTO (puerto-consulta-boleteria.ts). */
export interface EventoCarteleraSalidaDTO {
  id: number;
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  estado: EstadoEvento;
  ventaCerrada: boolean;
  estadoComercial: EstadoComercialEvento;
  localidades: LocalidadCarteleraSalidaDTO[];
}

/** Réplica de ConsultarCarteleraSalidaDTO (puerto-consulta-boleteria.ts). */
export interface ConsultarCarteleraSalidaDTO {
  eventos: EventoCarteleraSalidaDTO[];
  mensaje: string | null;
}

export interface ConsultarReservaEntradaDTO {
  readonly documento: string;
  readonly codigoReserva?: string;
  readonly correo?: string;
}

export type MotivoPagoDeshabilitado =
  | 'pagada'
  | 'cancelada'
  | 'vencida'
  | 'evento_no_publicado'
  | 'venta_cerrada'
  | 'pago_pendiente'
  | 'pago_aprobado';

export interface BoletaConsultadaDTO {
  readonly codigoUnico: string;
  readonly precioPagadoCOP: number;
  readonly esTarifaPreferencial: boolean;
  readonly estado: 'emitida' | 'anulada';
  readonly qrDataUrl: string | null;
}

export interface EventoReservaConsultadaDTO {
  readonly nombre: string;
  readonly fecha: string;
  readonly horaInicio: string;
  readonly lugar: string;
  readonly estado: EstadoEvento;
}

export interface UltimoPagoConsultadoDTO {
  readonly estado: EstadoPago;
  readonly montoCOP: number;
}

export interface ReservaConsultadaDTO {
  readonly codigo: string;
  readonly estado: EstadoReserva;
  readonly evento: EventoReservaConsultadaDTO;
  readonly localidad: string;
  readonly cantidadBoletas: number;
  readonly descuentoAplicadoCOP: number;
  readonly valorTotalCOP: number;
  readonly expiraEn: string;
  readonly fechaCreacion: string;
  readonly ultimoPago: UltimoPagoConsultadoDTO | null;
  readonly ventaCerrada: boolean;
  readonly puedeIniciarPago: boolean;
  readonly motivoPagoDeshabilitado: MotivoPagoDeshabilitado | null;
  readonly boletas: readonly BoletaConsultadaDTO[];
}

export interface CompradorConsultadoDTO {
  readonly documento: string;
  readonly correoEnmascarado: string;
}

export interface ConsultarReservaSalidaDTO {
  readonly encontrado: boolean;
  readonly mensaje: string | null;
  readonly comprador: CompradorConsultadoDTO | null;
  readonly reservas: readonly ReservaConsultadaDTO[];
}

export type TipoPublico = 'ESTUDIANTE' | 'EGRESADO' | 'AMBOS' | 'EXTERNO';
export type EstadoReserva = 'vigente' | 'pagada' | 'vencida' | 'cancelada';

/** Réplica de ReservarBoletasEntradaDTO (puerto-reservar-boletas.ts). */
export interface ReservarBoletasEntradaDTO {
  eventoId: number;
  localidadId: number;
  documento: string;
  correo: string;
  celular: string;
  cantidadBoletas: number;
  consentimientoDatos: boolean;
}

/** Réplica de ReservaCreadaSalidaDTO (puerto-reservar-boletas.ts). */
export interface ReservaCreadaSalidaDTO {
  id: number;
  codigo: string;
  eventoId: number;
  localidadId: number;
  localidadNombre: string;
  documento: string;
  tipoPublico: TipoPublico;
  cantidadBoletas: number;
  valorTotalCOP: number;
  descuentoAplicadoCOP: number;
  fechaCreacion: string;
  expiraEn: string;
  estado: EstadoReserva;
}

export type ResultadoPagoSimulado = 'aprobado' | 'rechazado' | 'pendiente';
export type EstadoPago = 'pendiente' | 'aprobado' | 'rechazado' | 'reembolsado';

export interface ResumenPagoReservaSalidaDTO {
  codigoReserva: string;
  cantidadBoletas: number;
  valorTotalCOP: number;
  descuentoAplicadoCOP: number;
  expiraEn: string;
  estadoReserva: EstadoReserva;
}

export interface BoletaEmitidaDTO {
  codigoUnico: string;
  qrDataUrl: string;
  precioPagadoCOP: number;
  esTarifaPreferencial: boolean;
  estado: 'emitida' | 'anulada';
}

export interface PagoReservaSalidaDTO {
  estadoPago: EstadoPago;
  pasarelaId: string;
  referenciaExterna: string | null;
  expiraEn: string;
  boletas: readonly BoletaEmitidaDTO[];
}

interface RespuestaErrorAPI {
  mensaje: string;
}

const URL_BASE_API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export class ErrorAPI extends Error {
  public readonly status: number;

  public constructor(mensaje: string, status: number) {
    super(mensaje);
    this.name = 'ErrorAPI';
    this.status = status;
  }
}

async function manejarRespuesta<T>(respuesta: Response): Promise<T> {
  const cuerpo: unknown = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const mensaje =
      (cuerpo as RespuestaErrorAPI | null)?.mensaje ??
      `Error ${respuesta.status} al comunicarse con el servidor.`;
    throw new ErrorAPI(mensaje, respuesta.status);
  }

  return cuerpo as T;
}

export async function obtenerCartelera(): Promise<ConsultarCarteleraSalidaDTO> {
  const respuesta = await fetch(`${URL_BASE_API}/api/cartelera`);
  return manejarRespuesta<ConsultarCarteleraSalidaDTO>(respuesta);
}

export async function consultarReservas(
  consulta: ConsultarReservaEntradaDTO
): Promise<ConsultarReservaSalidaDTO> {
  const respuesta = await fetch(`${URL_BASE_API}/api/reservas/consulta`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(consulta),
  });
  return manejarRespuesta<ConsultarReservaSalidaDTO>(respuesta);
}

export async function crearReserva(
  comando: ReservarBoletasEntradaDTO
): Promise<ReservaCreadaSalidaDTO> {
  const respuesta = await fetch(`${URL_BASE_API}/api/reservas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(comando),
  });
  return manejarRespuesta<ReservaCreadaSalidaDTO>(respuesta);
}

export async function registrarEventoEnBorrador(
  comando: RegistrarEventoEntradaDTO
): Promise<EventoRegistradoSalidaDTO> {
  const respuesta = await fetch(`${URL_BASE_API}/api/organizador/eventos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(comando),
  });
  return manejarRespuesta<EventoRegistradoSalidaDTO>(respuesta);
}

export async function publicarEvento(
  eventoId: number | string
): Promise<EventoPublicadoSalidaDTO> {
  const idCodificado = encodeURIComponent(String(eventoId).trim());
  const respuesta = await fetch(
    `${URL_BASE_API}/api/organizador/eventos/${idCodificado}/publicar`,
    {
      method: 'POST',
    }
  );
  return manejarRespuesta<EventoPublicadoSalidaDTO>(respuesta);
}

export async function cancelarEvento(eventoId: number): Promise<CancelarEventoSalidaDTO> {
  const idCodificado = encodeURIComponent(String(eventoId));
  const respuesta = await fetch(
    `${URL_BASE_API}/api/organizador/eventos/${idCodificado}/cancelar`,
    { method: 'POST' }
  );
  return manejarRespuesta<CancelarEventoSalidaDTO>(respuesta);
}

export async function obtenerEventosAdministracion(): Promise<ConsultarEventosAdministracionSalidaDTO> {
  const respuesta = await fetch(`${URL_BASE_API}/api/organizador/eventos`);
  return manejarRespuesta<ConsultarEventosAdministracionSalidaDTO>(respuesta);
}

export async function obtenerEstadoRelojDemo(): Promise<EstadoRelojDemo> {
  const respuesta = await fetch(`${URL_BASE_API}/api/demo/reloj`);
  return manejarRespuesta<EstadoRelojDemo>(respuesta);
}

export async function fijarFechaHoraRelojDemo(fechaHora: string): Promise<EstadoRelojDemo> {
  const respuesta = await fetch(`${URL_BASE_API}/api/demo/reloj`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fechaHora }),
  });
  return manejarRespuesta<EstadoRelojDemo>(respuesta);
}

export async function adelantarMinutosRelojDemo(
  adelantarMinutos: number
): Promise<EstadoRelojDemo> {
  const respuesta = await fetch(`${URL_BASE_API}/api/demo/reloj`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adelantarMinutos }),
  });
  return manejarRespuesta<EstadoRelojDemo>(respuesta);
}

export async function obtenerResumenPagoReserva(
  codigoReserva: string
): Promise<ResumenPagoReservaSalidaDTO> {
  const codigoCodificado = encodeURIComponent(codigoReserva.trim());
  const respuesta = await fetch(
    `${URL_BASE_API}/api/reservas/${codigoCodificado}/resumen-pago`
  );
  return manejarRespuesta<ResumenPagoReservaSalidaDTO>(respuesta);
}

export async function iniciarPagoReserva(
  codigoReserva: string,
  opcionSimulada: ResultadoPagoSimulado
): Promise<PagoReservaSalidaDTO> {
  const codigoCodificado = encodeURIComponent(codigoReserva.trim());
  const respuesta = await fetch(
    `${URL_BASE_API}/api/reservas/${codigoCodificado}/pagos`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ opcionSimulada }),
    }
  );

  const cuerpo: unknown = await respuesta.json().catch(() => null);
  if (respuesta.status === 200 || respuesta.status === 202 || respuesta.status === 402) {
    return cuerpo as PagoReservaSalidaDTO;
  }

  const mensaje =
    (cuerpo as RespuestaErrorAPI | null)?.mensaje ??
    `Error ${respuesta.status} al iniciar el pago.`;
  throw new ErrorAPI(mensaje, respuesta.status);
}

export type EstadoNotificadoPasarela = 'aprobado' | 'rechazado';
export type MotivoReembolsoAutomatico =
  | 'evento_cancelado'
  | 'evento_iniciado'
  | 'sin_cupo'
  | 'tope_comprador';

export interface ResultadoConfirmacionAsincronaDTO {
  codigoReserva: string;
  pasarelaId: string;
  referenciaExterna: string;
  estadoPago: EstadoPago;
  estadoReserva: EstadoReserva;
  idempotente: boolean;
  reembolsoEjecutado: boolean;
  motivoReembolso?: MotivoReembolsoAutomatico;
  boletasEmitidas: readonly BoletaEmitidaDTO[];
}

export async function confirmarPagoAsincronoWebhook(
  pasarelaId: string,
  referenciaExterna: string,
  estado: EstadoNotificadoPasarela
): Promise<ResultadoConfirmacionAsincronaDTO> {
  const pasarelaCodificada = encodeURIComponent(pasarelaId.trim());
  const respuesta = await fetch(
    `${URL_BASE_API}/api/webhooks/pagos/${pasarelaCodificada}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        referenciaExterna: referenciaExterna.trim(),
        estado,
      }),
    }
  );
  return manejarRespuesta<ResultadoConfirmacionAsincronaDTO>(respuesta);
}
