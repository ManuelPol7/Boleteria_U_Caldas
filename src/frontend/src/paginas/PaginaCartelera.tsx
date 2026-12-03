import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ConsultarCarteleraSalidaDTO,
  ErrorAPI,
  EventoCarteleraSalidaDTO,
  LocalidadCarteleraSalidaDTO,
  obtenerCartelera,
} from '../servicios/api';

interface PropiedadesPaginaCartelera {
  /** Cambia cuando el reloj de demostración se fija o se adelanta, para volver a consultar de inmediato. */
  revisionReloj: number;
}

function formatearPrecioCOP(precioCOP: number): string {
  return `$${precioCOP.toLocaleString('es-CO')} COP`;
}

function puedeIniciarReserva(
  evento: EventoCarteleraSalidaDTO,
  localidad: LocalidadCarteleraSalidaDTO
): boolean {
  return !evento.ventaCerrada && !localidad.agotada && localidad.cupoDisponible > 0;
}

function textoCupo(localidad: LocalidadCarteleraSalidaDTO): string {
  if (localidad.cupoDisponible <= 0 || localidad.agotada) {
    return '0 cupos disponibles — Agotado';
  }
  return `${localidad.cupoDisponible} cupos disponibles`;
}

export function PaginaCartelera({ revisionReloj }: PropiedadesPaginaCartelera) {
  const navegar = useNavigate();
  const [cartelera, setCartelera] = useState<ConsultarCarteleraSalidaDTO | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;

    async function cargarCartelera() {
      setCargando(true);
      setError(null);
      try {
        const resultado = await obtenerCartelera();
        if (!cancelado) {
          setCartelera(resultado);
        }
      } catch (err) {
        if (!cancelado) {
          setCartelera(null);
          setError(
            err instanceof ErrorAPI
              ? err.message
              : 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.'
          );
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    void cargarCartelera();
    return () => {
      cancelado = true;
    };
  }, [revisionReloj]);

  return (
    <div>
      <h2>Cartelera de eventos</h2>

      {cargando && <p>Consultando la cartelera…</p>}
      {error && <div className="mensaje-error">{error}</div>}

      {!cargando && !error && cartelera && cartelera.eventos.length === 0 && (
        <div className="tarjeta">
          <p>{cartelera.mensaje ?? 'No hay eventos publicados disponibles en este momento.'}</p>
          <p>
            ¿Eres organizador? <Link to="/organizador">Registra un evento</Link>.
          </p>
        </div>
      )}

      {!cargando &&
        !error &&
        cartelera?.eventos.map((evento) => (
          <article className="tarjeta" key={evento.id}>
            <h3>{evento.nombre}</h3>
            <p>
              {evento.fecha} · {evento.horaInicio} (America/Bogota) · {evento.lugar}
            </p>
            {evento.ventaCerrada && (
              <p>
                <strong>Venta cerrada</strong>
              </p>
            )}
            <ul>
              {evento.localidades.map((localidad) => {
                const reservaHabilitada = puedeIniciarReserva(evento, localidad);
                return (
                  <li key={localidad.id}>
                    {localidad.nombre} — {formatearPrecioCOP(localidad.precioCOP)} —{' '}
                    {textoCupo(localidad)}
                    <div>
                      <button
                        type="button"
                        className="boton boton-primario"
                        disabled={!reservaHabilitada}
                        onClick={() =>
                          navegar(
                            `/reservar?eventoId=${evento.id}&localidadId=${localidad.id}`,
                            {
                              state: {
                                eventoId: evento.id,
                                localidadId: localidad.id,
                              },
                            }
                          )
                        }
                      >
                        Iniciar reserva
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </article>
        ))}
    </div>
  );
}
