import { ErrorDominio } from './errores';
import { Localidad } from './localidad';

export type EstadoEvento = 'borrador' | 'publicado' | 'cancelado';

export interface DatosNuevoEventoBorrador {
  readonly nombre: string;
  readonly fecha: string;
  readonly horaInicio: string;
  readonly lugar: string;
  readonly localidades: readonly Localidad[];
}

export interface DatosEventoPersistido {
  readonly id: number;
  readonly nombre: string;
  readonly fecha: string;
  readonly horaInicio: string;
  readonly lugar: string;
  readonly estado: EstadoEvento;
  readonly localidades: readonly Localidad[];
}

const DESFASE_BOGOTA_UTC_HORAS = 5;
const ESTADOS_EVENTO_VALIDOS: readonly EstadoEvento[] = ['borrador', 'publicado', 'cancelado'];
const PATRON_FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const PATRON_HORA_24H = /^(\d{2}):(\d{2})$/;

function esAnioBisiesto(anio: number): boolean {
  return (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
}

function extraerYValidarFechaHoraBogota(fecha: string, horaInicio: string): number {
  const coincidenciaFecha = PATRON_FECHA_ISO.exec(fecha);
  if (!coincidenciaFecha) {
    throw new ErrorDominio('La fecha del evento debe tener el formato válido YYYY-MM-DD.');
  }

  const anio = Number(coincidenciaFecha[1]);
  const mes = Number(coincidenciaFecha[2]);
  const dia = Number(coincidenciaFecha[3]);

  if (anio < 1970 || mes < 1 || mes > 12) {
    throw new ErrorDominio('La fecha del evento no corresponde a una fecha válida del calendario.');
  }

  const diasPorMes = [
    31,
    esAnioBisiesto(anio) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  const maximoDiasMes = diasPorMes[mes - 1];
  if (maximoDiasMes === undefined || dia < 1 || dia > maximoDiasMes) {
    throw new ErrorDominio('La fecha del evento no corresponde a una fecha válida del calendario.');
  }

  const coincidenciaHora = PATRON_HORA_24H.exec(horaInicio);
  if (!coincidenciaHora) {
    throw new ErrorDominio('La hora de inicio del evento debe tener el formato válido HH:mm.');
  }

  const hora = Number(coincidenciaHora[1]);
  const minuto = Number(coincidenciaHora[2]);

  if (hora < 0 || hora > 23 || minuto < 0 || minuto > 59) {
    throw new ErrorDominio('La hora de inicio del evento debe estar entre 00:00 y 23:59.');
  }

  return Date.UTC(anio, mes - 1, dia, hora + DESFASE_BOGOTA_UTC_HORAS, minuto, 0, 0);
}

export class Evento {
  public readonly id: number | null;
  public readonly nombre: string;
  public readonly fecha: string;
  public readonly horaInicio: string;
  public readonly lugar: string;
  private _estado: EstadoEvento;
  private readonly _localidades: readonly Localidad[];
  private readonly instanteInicioBogotaMs: number;

  private constructor(datos: {
    id: number | null;
    nombre: string;
    fecha: string;
    horaInicio: string;
    lugar: string;
    estado: EstadoEvento;
    localidades: readonly Localidad[];
  }) {
    if (datos.id !== null && (!Number.isInteger(datos.id) || datos.id <= 0)) {
      throw new ErrorDominio(
        'El identificador del evento persistido debe ser un entero positivo.'
      );
    }

    const nombreLimpio = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
    const fechaLimpia = typeof datos.fecha === 'string' ? datos.fecha.trim() : '';
    const horaInicioLimpia = typeof datos.horaInicio === 'string' ? datos.horaInicio.trim() : '';
    const lugarLimpio = typeof datos.lugar === 'string' ? datos.lugar.trim() : '';

    if (
      nombreLimpio.length === 0 ||
      fechaLimpia.length === 0 ||
      horaInicioLimpia.length === 0 ||
      lugarLimpio.length === 0
    ) {
      throw new ErrorDominio(
        'Los datos básicos del evento (nombre, fecha, hora de inicio y lugar) son obligatorios.'
      );
    }

    if (!ESTADOS_EVENTO_VALIDOS.includes(datos.estado)) {
      throw new ErrorDominio('El estado del evento no es válido.');
    }

    const instanteInicioMs = extraerYValidarFechaHoraBogota(fechaLimpia, horaInicioLimpia);

    if (!Array.isArray(datos.localidades) || datos.localidades.length === 0) {
      throw new ErrorDominio('El evento debe tener al menos una localidad.');
    }

    const nombresNormalizados = new Set<string>();
    for (const localidad of datos.localidades) {
      if (!(localidad instanceof Localidad)) {
        throw new ErrorDominio(
          'Cada localidad del evento debe ser una instancia válida de Localidad.'
        );
      }
      const claveNombre = localidad.obtenerNombreNormalizado();
      if (nombresNormalizados.has(claveNombre)) {
        throw new ErrorDominio(
          'El nombre de cada localidad debe ser único dentro del mismo evento.'
        );
      }
      nombresNormalizados.add(claveNombre);
    }

    this.id = datos.id;
    this.nombre = nombreLimpio;
    this.fecha = fechaLimpia;
    this.horaInicio = horaInicioLimpia;
    this.lugar = lugarLimpio;
    this._estado = datos.estado;
    this._localidades = Object.freeze([...datos.localidades]);
    this.instanteInicioBogotaMs = instanteInicioMs;

    Object.defineProperties(this, {
      id: { writable: false, configurable: false },
      nombre: { writable: false, configurable: false },
      fecha: { writable: false, configurable: false },
      horaInicio: { writable: false, configurable: false },
      lugar: { writable: false, configurable: false },
      _localidades: { writable: false, configurable: false },
      instanteInicioBogotaMs: { writable: false, configurable: false },
    });
    Object.seal(this);
  }

  public static crearBorrador(datos: DatosNuevoEventoBorrador, ahora: Date): Evento {
    if (!(ahora instanceof Date) || Number.isNaN(ahora.getTime())) {
      throw new ErrorDominio('Se requiere una fecha y hora actual válida para registrar el evento.');
    }

    const evento = new Evento({
      id: null,
      nombre: datos.nombre,
      fecha: datos.fecha,
      horaInicio: datos.horaInicio,
      lugar: datos.lugar,
      estado: 'borrador',
      localidades: datos.localidades,
    });

    if (evento.instanteInicioBogotaMs <= ahora.getTime()) {
      throw new ErrorDominio(
        'La fecha y hora de inicio del evento (America/Bogota) deben ser estrictamente posteriores a la fecha y hora actual.'
      );
    }

    return evento;
  }

  public static reconstruir(datos: DatosEventoPersistido): Evento {
    return new Evento({
      id: datos.id,
      nombre: datos.nombre,
      fecha: datos.fecha,
      horaInicio: datos.horaInicio,
      lugar: datos.lugar,
      estado: datos.estado,
      localidades: datos.localidades,
    });
  }

  public publicar(ahora: Date): void {
    if (!(ahora instanceof Date) || Number.isNaN(ahora.getTime())) {
      throw new ErrorDominio('Se requiere una fecha y hora actual válida para publicar el evento.');
    }

    if (this._estado === 'cancelado') {
      throw new ErrorDominio('Un evento en estado "cancelado" no puede publicarse.');
    }

    if (this._estado !== 'borrador') {
      throw new ErrorDominio('Solo se pueden publicar eventos en estado "borrador".');
    }

    if (this.instanteInicioBogotaMs <= ahora.getTime()) {
      throw new ErrorDominio(
        'La fecha y hora de inicio del evento (America/Bogota) deben ser estrictamente posteriores a la fecha y hora actual.'
      );
    }

    this._estado = 'publicado';
  }

  public estaPublicado(): boolean {
    return this._estado === 'publicado';
  }

  public get estado(): EstadoEvento {
    return this._estado;
  }

  public get localidades(): readonly Localidad[] {
    return this._localidades;
  }

  public obtenerInstanteInicioBogotaMs(): number {
    return this.instanteInicioBogotaMs;
  }

  /** Evalúa si la venta está cerrada cuando el instante actual alcanza o supera la hora de inicio. */
  public estaVentaCerrada(ahora: Date): boolean {
    if (!(ahora instanceof Date) || Number.isNaN(ahora.getTime())) {
      throw new ErrorDominio(
        'Se requiere una fecha y hora actual válida para evaluar el cierre de venta del evento.'
      );
    }

    return ahora.getTime() >= this.instanteInicioBogotaMs;
  }

  /** Compara dos eventos en orden cronológico ascendente desempatando por identificador de registro. */
  public static compararCronologicamente(primero: Evento, segundo: Evento): number {
    if (!(primero instanceof Evento) || !(segundo instanceof Evento)) {
      throw new ErrorDominio('Solo se pueden comparar instancias válidas de Evento.');
    }

    const diferenciaInicio = primero.instanteInicioBogotaMs - segundo.instanteInicioBogotaMs;
    if (diferenciaInicio !== 0) {
      return diferenciaInicio;
    }

    if (primero.id !== null && segundo.id !== null) {
      return primero.id - segundo.id;
    }

    if (primero.id === null && segundo.id === null) {
      return 0;
    }

    return primero.id === null ? 1 : -1;
  }
}

