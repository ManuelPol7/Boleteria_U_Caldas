import { PuertoReloj } from '../../../nucleo/puertos/salida/puerto-reloj';
import { ControlRelojDemo, EstadoRelojDemo } from './control-reloj-demo';

const DESFASE_BOGOTA_UTC_HORAS = 5;
const MILISEGUNDOS_POR_MINUTO = 60_000;
const MILISEGUNDOS_POR_HORA = 3_600_000;
const PATRON_FECHA_HORA_LOCAL_BOGOTA =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/;
const PATRON_ZONA_EXPLICITA = /(?:Z|[+-]\d{2}:\d{2})$/i;

function esAnioBisiesto(anio: number): boolean {
  return (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
}

function interpretarFechaHoraEntrada(entrada: string): number {
  const texto = typeof entrada === 'string' ? entrada.trim() : '';
  if (texto.length === 0) {
    throw new Error('Debe indicar una fecha y hora válida para fijar el reloj controlable.');
  }

  if (PATRON_ZONA_EXPLICITA.test(texto)) {
    const milisegundos = Date.parse(texto);
    if (Number.isNaN(milisegundos)) {
      throw new Error('El formato ISO de fecha y hora indicado no es válido.');
    }
    return milisegundos;
  }

  const coincidencia = PATRON_FECHA_HORA_LOCAL_BOGOTA.exec(texto);
  if (!coincidencia) {
    throw new Error(
      'Formato inválido. Use "YYYY-MM-DD HH:mm", "YYYY-MM-DDTHH:mm" (America/Bogota) o ISO-8601 con zona.'
    );
  }

  const anio = Number(coincidencia[1]);
  const mes = Number(coincidencia[2]);
  const dia = Number(coincidencia[3]);
  const hora = Number(coincidencia[4]);
  const minuto = Number(coincidencia[5]);
  const segundo = coincidencia[6] !== undefined ? Number(coincidencia[6]) : 0;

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
  const maximoDias = diasPorMes[mes - 1];
  if (
    anio < 1970 ||
    mes < 1 ||
    mes > 12 ||
    maximoDias === undefined ||
    dia < 1 ||
    dia > maximoDias ||
    hora < 0 ||
    hora > 23 ||
    minuto < 0 ||
    minuto > 59 ||
    segundo < 0 ||
    segundo > 59
  ) {
    throw new Error('La fecha u hora indicada para el reloj controlable no existe en el calendario.');
  }

  return Date.UTC(
    anio,
    mes - 1,
    dia,
    hora + DESFASE_BOGOTA_UTC_HORAS,
    minuto,
    segundo,
    0
  );
}

function formatearEnBogota(instanteMs: number): string {
  const desplazadoBogota = new Date(instanteMs - DESFASE_BOGOTA_UTC_HORAS * MILISEGUNDOS_POR_HORA);
  const anio = desplazadoBogota.getUTCFullYear();
  const mes = String(desplazadoBogota.getUTCMonth() + 1).padStart(2, '0');
  const dia = String(desplazadoBogota.getUTCDate()).padStart(2, '0');
  const hora = String(desplazadoBogota.getUTCHours()).padStart(2, '0');
  const minuto = String(desplazadoBogota.getUTCMinutes()).padStart(2, '0');
  return `${anio}-${mes}-${dia} ${hora}:${minuto}`;
}

export class AdaptadorRelojControlable implements PuertoReloj, ControlRelojDemo {
  private instanteActualMs: number;

  public constructor(instanteInicial: Date = new Date()) {
    if (!(instanteInicial instanceof Date) || Number.isNaN(instanteInicial.getTime())) {
      throw new Error('El instante inicial del reloj controlable no es válido.');
    }
    this.instanteActualMs = instanteInicial.getTime();
  }

  public ahora(): Date {
    return new Date(this.instanteActualMs);
  }

  public obtenerEstado(): EstadoRelojDemo {
    return {
      modo: 'controlable',
      ahoraISO: new Date(this.instanteActualMs).toISOString(),
      fechaHoraBogota: formatearEnBogota(this.instanteActualMs),
    };
  }

  public fijarFechaHora(fechaHora: string): EstadoRelojDemo {
    this.instanteActualMs = interpretarFechaHoraEntrada(fechaHora);
    return this.obtenerEstado();
  }

  public adelantarMinutos(minutos: number): EstadoRelojDemo {
    if (typeof minutos !== 'number' || !Number.isFinite(minutos) || minutos <= 0) {
      throw new Error('La cantidad de minutos a adelantar debe ser un número mayor que 0.');
    }
    this.instanteActualMs += Math.round(minutos * MILISEGUNDOS_POR_MINUTO);
    return this.obtenerEstado();
  }
}
