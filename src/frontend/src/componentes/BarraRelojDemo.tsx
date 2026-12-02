import { useEffect, useState } from 'react';
import {
  adelantarMinutosRelojDemo,
  EstadoRelojDemo,
  fijarFechaHoraRelojDemo,
  obtenerEstadoRelojDemo,
} from '../servicios/api';

// Barra visible solo cuando el backend tiene MODO_RELOJ=controlable
// (si la ruta /api/demo/reloj no existe, el backend corre en modo
// "sistema" y la barra se oculta sin romper la aplicación, EAC-03).
function convertirABogotaInputDateTime(fechaHoraBogota: string): string {
  // fechaHoraBogota llega como "YYYY-MM-DD HH:mm"; el input datetime-local
  // espera "YYYY-MM-DDTHH:mm".
  return fechaHoraBogota.replace(' ', 'T');
}

interface PropiedadesBarraRelojDemo {
  /** Se invoca tras fijar o adelantar el reloj para que la cartelera vuelva a consultarse al instante. */
  alCambiarReloj?: () => void;
}

export function BarraRelojDemo({ alCambiarReloj }: PropiedadesBarraRelojDemo) {
  const [estado, setEstado] = useState<EstadoRelojDemo | null>(null);
  const [disponible, setDisponible] = useState(true);
  const [valorFecha, setValorFecha] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function recargarEstado() {
    try {
      const nuevoEstado = await obtenerEstadoRelojDemo();
      setEstado(nuevoEstado);
      setValorFecha(convertirABogotaInputDateTime(nuevoEstado.fechaHoraBogota));
      setDisponible(true);
    } catch {
      // El backend no expone el reloj demo (MODO_RELOJ=sistema): ocultar la barra.
      setDisponible(false);
    }
  }

  useEffect(() => {
    recargarEstado();
  }, []);

  if (!disponible || !estado) {
    return null;
  }

  async function manejarFijarFecha() {
    setError(null);
    setCargando(true);
    try {
      const nuevoEstado = await fijarFechaHoraRelojDemo(valorFecha);
      setEstado(nuevoEstado);
      alCambiarReloj?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo fijar la fecha y hora.');
    } finally {
      setCargando(false);
    }
  }

  async function manejarAdelantar(minutos: number) {
    setError(null);
    setCargando(true);
    try {
      const nuevoEstado = await adelantarMinutosRelojDemo(minutos);
      setEstado(nuevoEstado);
      setValorFecha(convertirABogotaInputDateTime(nuevoEstado.fechaHoraBogota));
      alCambiarReloj?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo adelantar el reloj.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="barra-reloj-demo">
      <strong>Reloj demo (controlable):</strong>
      <span>{estado.fechaHoraBogota} (America/Bogota)</span>
      <input
        type="datetime-local"
        value={valorFecha}
        onChange={(evento) => setValorFecha(evento.target.value)}
      />
      <button type="button" onClick={manejarFijarFecha} disabled={cargando}>
        Fijar fecha/hora
      </button>
      <button type="button" onClick={() => manejarAdelantar(15)} disabled={cargando}>
        +15 min
      </button>
      <button type="button" onClick={() => manejarAdelantar(60)} disabled={cargando}>
        +1 hora
      </button>
      <button type="button" onClick={() => manejarAdelantar(1440)} disabled={cargando}>
        +1 día
      </button>
      {error && <span style={{ color: '#ffb3b3' }}>{error}</span>}
    </div>
  );
}
