import { FormEvent, useEffect, useState } from 'react';
import {
  ConsultarEventosAdministracionSalidaDTO,
  ErrorAPI,
  EventoPublicadoSalidaDTO,
  EventoRegistradoSalidaDTO,
  cancelarEvento,
  obtenerEventosAdministracion,
  publicarEvento,
  registrarEventoEnBorrador,
} from '../servicios/api';

interface FilaLocalidad {
  nombre: string;
  aforo: string;
  precioCOP: string;
}

type EventoVistaOrganizador = EventoRegistradoSalidaDTO | EventoPublicadoSalidaDTO;

const LOCALIDAD_VACIA: FilaLocalidad = { nombre: '', aforo: '', precioCOP: '' };

function crearLocalidadVacia(): FilaLocalidad {
  return { ...LOCALIDAD_VACIA };
}

// Vista administrativa /organizador (CU-01 y CU-02):
// - Registra en un solo paso un evento en borrador con 1..* localidades.
// - Permite solicitar la publicación de un evento (desde su tarjeta o por identificador).
// - Muestra las localidades de los eventos creados/publicados estrictamente en solo lectura
//   (sin controles para modificar, agregar ni eliminar localidades).
// Las invariantes reales residen en src/backend/nucleo/ (ADR-001, ADR-003).
interface PropiedadesPaginaOrganizador {
  /** Cambia cuando el reloj de demostración se fija o se adelanta, para volver a consultar de inmediato (EAC-03). */
  revisionReloj: number;
}

export function PaginaOrganizador({ revisionReloj }: PropiedadesPaginaOrganizador) {
  const [nombre, setNombre] = useState('');
  const [fecha, setFecha] = useState('');
  const [horaInicio, setHoraInicio] = useState('');
  const [lugar, setLugar] = useState('');
  const [localidades, setLocalidades] = useState<FilaLocalidad[]>([crearLocalidadVacia()]);

  const [enviandoRegistro, setEnviandoRegistro] = useState(false);
  const [errorRegistro, setErrorRegistro] = useState<string | null>(null);
  const [mensajeRegistro, setMensajeRegistro] = useState<string | null>(null);

  const [eventosGestionados, setEventosGestionados] = useState<EventoVistaOrganizador[]>([]);

  const [eventosAdministracion, setEventosAdministracion] =
    useState<ConsultarEventosAdministracionSalidaDTO | null>(null);
  const [cargandoAdministracion, setCargandoAdministracion] = useState(true);
  const [errorAdministracion, setErrorAdministracion] = useState<string | null>(null);
  const [revisionAdministracion, setRevisionAdministracion] = useState(0);
  const [identificadorPublicar, setIdentificadorPublicar] = useState('');
  const [idPublicando, setIdPublicando] = useState<string | null>(null);
  const [errorPublicacion, setErrorPublicacion] = useState<string | null>(null);
  const [mensajePublicacion, setMensajePublicacion] = useState<string | null>(null);
  const [idCancelando, setIdCancelando] = useState<number | null>(null);
  const [errorCancelacion, setErrorCancelacion] = useState<string | null>(null);
  const [mensajeCancelacion, setMensajeCancelacion] = useState<string | null>(null);

  function actualizarLocalidad(indice: number, campo: keyof FilaLocalidad, valor: string) {
    setLocalidades((actuales) =>
      actuales.map((fila, i) => (i === indice ? { ...fila, [campo]: valor } : fila))
    );
  }

  function agregarLocalidad() {
    setLocalidades((actuales) => [...actuales, crearLocalidadVacia()]);
  }

  function quitarLocalidad(indice: number) {
    setLocalidades((actuales) =>
      actuales.length <= 1 ? actuales : actuales.filter((_, i) => i !== indice)
    );
  }

  function limpiarFormularioParaNuevoEvento() {
    setNombre('');
    setFecha('');
    setHoraInicio('');
    setLugar('');
    setLocalidades([crearLocalidadVacia()]);
  }

  function incorporarEventoEnLista(eventoActualizado: EventoVistaOrganizador) {
    setEventosGestionados((actuales) => {
      const existe = actuales.some((item) => item.id === eventoActualizado.id);
      if (existe) {
        return actuales.map((item) =>
          item.id === eventoActualizado.id ? eventoActualizado : item
        );
      }
      return [eventoActualizado, ...actuales];
    });
  }

  useEffect(() => {
    let cancelado = false;

    async function cargarEventosAdministracion() {
      setCargandoAdministracion(true);
      setErrorAdministracion(null);
      try {
        const resultado = await obtenerEventosAdministracion();
        if (!cancelado) {
          setEventosAdministracion(resultado);
        }
      } catch (err) {
        if (!cancelado) {
          setEventosAdministracion(null);
          setErrorAdministracion(
            err instanceof ErrorAPI
              ? err.message
              : 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.'
          );
        }
      } finally {
        if (!cancelado) {
          setCargandoAdministracion(false);
        }
      }
    }

    void cargarEventosAdministracion();
    return () => {
      cancelado = true;
    };
  }, [revisionReloj, revisionAdministracion]);

  async function manejarEnvioRegistro(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErrorRegistro(null);
    setMensajeRegistro(null);
    setEnviandoRegistro(true);

    try {
      const resultado = await registrarEventoEnBorrador({
        nombre,
        fecha,
        horaInicio,
        lugar,
        localidades: localidades.map((fila) => ({
          nombre: fila.nombre,
          aforo: Number(fila.aforo),
          precioCOP: Number(fila.precioCOP),
        })),
      });
      incorporarEventoEnLista(resultado);
      setMensajeRegistro(
        `Evento #${resultado.id} «${resultado.nombre}» registrado en estado ${resultado.estado}.`
      );
      limpiarFormularioParaNuevoEvento();
      setRevisionAdministracion((actual) => actual + 1);
    } catch (err) {
      setErrorRegistro(
        err instanceof ErrorAPI
          ? err.message
          : 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.'
      );
    } finally {
      setEnviandoRegistro(false);
    }
  }

  async function ejecutarPublicacion(eventoId: number | string) {
    const clave = String(eventoId).trim();
    setErrorPublicacion(null);
    setMensajePublicacion(null);
    setIdPublicando(clave);

    try {
      const publicado = await publicarEvento(clave);
      incorporarEventoEnLista(publicado);
      setMensajePublicacion(
        `Evento #${publicado.id} «${publicado.nombre}» cambiado a estado ${publicado.estado}.`
      );
      if (identificadorPublicar.trim() === clave) {
        setIdentificadorPublicar('');
      }
      setRevisionAdministracion((actual) => actual + 1);
    } catch (err) {
      setErrorPublicacion(
        err instanceof ErrorAPI
          ? err.message
          : 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.'
      );
    } finally {
        setIdPublicando(null);
    }
  }

  async function manejarEnvioPublicarPorId(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    await ejecutarPublicacion(identificadorPublicar);
  }

  async function ejecutarCancelacion(eventoId: number, nombreEvento: string) {
    const confirmado = window.confirm(
      `¿Está seguro de cancelar el evento «${nombreEvento}»? Se cancelarán sus reservas, se solicitarán los reembolsos correspondientes y se notificará a los compradores.`
    );
    if (!confirmado) {
      return;
    }

    setErrorCancelacion(null);
    setMensajeCancelacion(null);
    setIdCancelando(eventoId);

    try {
      const resultado = await cancelarEvento(eventoId);
      setEventosGestionados((actuales) =>
        actuales.map((evento) =>
          evento.id === resultado.id ? { ...evento, estado: resultado.estado } : evento
        )
      );
      setMensajeCancelacion(
        `Evento #${resultado.id} «${resultado.nombre}» cancelado: ${resultado.reservasCanceladas} reservas canceladas, ${resultado.reembolsosEjecutados} reembolsos ejecutados y ${resultado.notificacionesEnviadas} notificaciones enviadas.`
      );
      setRevisionAdministracion((actual) => actual + 1);
    } catch (err) {
      setErrorCancelacion(
        err instanceof ErrorAPI
          ? err.message
          : 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.'
      );
    } finally {
      setIdCancelando(null);
    }
  }

  return (
    <div>
      <h2>Gestión de eventos (Organizador)</h2>

      <section aria-labelledby="titulo-eventos-registrados">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap',
          }}
        >
          <h3 id="titulo-eventos-registrados">Eventos registrados</h3>
          <button
            type="button"
            className="boton boton-secundario"
            onClick={() => setRevisionAdministracion((actual) => actual + 1)}
            disabled={cargandoAdministracion}
          >
            Actualizar
          </button>
        </div>

        {errorCancelacion && <div className="mensaje-error">{errorCancelacion}</div>}
        {mensajeCancelacion && <div className="mensaje-exito">{mensajeCancelacion}</div>}
        {cargandoAdministracion && <p>Consultando eventos registrados…</p>}
        {errorAdministracion && <div className="mensaje-error">{errorAdministracion}</div>}

        {!cargandoAdministracion &&
          !errorAdministracion &&
          eventosAdministracion &&
          eventosAdministracion.eventos.length === 0 && (
            <p>{eventosAdministracion.mensaje ?? 'No hay eventos registrados.'}</p>
          )}

        {!cargandoAdministracion &&
          !errorAdministracion &&
          eventosAdministracion?.eventos.map((evento) => (
            <article className="tarjeta" key={evento.id}>
              <strong>
                #{evento.id} — {evento.nombre}
              </strong>
              <div style={{ fontSize: '0.9rem', marginTop: '0.25rem' }}>
                {evento.fecha} · {evento.horaInicio} (America/Bogota) · {evento.lugar} · Estado:{' '}
                <strong>{evento.estado}</strong>
              </div>
              {evento.estado === 'publicado' && (
                <button
                  type="button"
                  className="boton boton-peligro"
                  style={{ marginTop: '0.75rem' }}
                  disabled={idCancelando !== null}
                  onClick={() => void ejecutarCancelacion(evento.id, evento.nombre)}
                >
                  {idCancelando === evento.id ? 'Cancelando…' : 'Cancelar evento'}
                </button>
              )}
              <ul style={{ marginTop: '0.6rem' }}>
                {evento.localidades.map((localidad) => (
                  <li key={localidad.id}>
                    {localidad.nombre} — aforo {localidad.aforo} — boletas pagadas{' '}
                    {localidad.boletasPagadas} — reservas vigentes {localidad.reservasVigentes}{' '}
                    ({localidad.boletasEnReservasVigentes} boletas)
                  </li>
                ))}
              </ul>
            </article>
          ))}
      </section>

      <section aria-labelledby="titulo-publicar-evento">
        <h3 id="titulo-publicar-evento">Publicar evento</h3>

        {errorPublicacion && <div className="mensaje-error">{errorPublicacion}</div>}
        {mensajePublicacion && <div className="mensaje-exito">{mensajePublicacion}</div>}

        <form className="tarjeta" onSubmit={manejarEnvioPublicarPorId}>
          <div className="campo">
            <label htmlFor="identificadorPublicar">
              Publicar evento existente por identificador
            </label>
            <input
              id="identificadorPublicar"
              type="text"
              placeholder="Ej: 1"
              value={identificadorPublicar}
              onChange={(e) => setIdentificadorPublicar(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            className="boton boton-primario"
            disabled={idPublicando !== null}
          >
            {idPublicando !== null ? 'Publicando…' : 'Publicar por identificador'}
          </button>
        </form>

        {eventosGestionados.length > 0 && (
          <div>
            <h3>Eventos en esta sesión</h3>
            {eventosGestionados.map((ev) => {
              const estaPublicandoEste = idPublicando === String(ev.id);
              return (
                <article className="tarjeta" key={ev.id}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong>
                        #{ev.id} — {ev.nombre}
                      </strong>
                      <div style={{ fontSize: '0.9rem', marginTop: '0.25rem' }}>
                        Fecha: {ev.fecha} · Hora de inicio: {ev.horaInicio} (America/Bogota) ·
                        Lugar: {ev.lugar}
                      </div>
                    </div>
                    <span>
                      Estado: <strong>{ev.estado}</strong>
                    </span>
                  </div>

                  <div style={{ marginTop: '0.85rem' }}>
                    <strong>Localidades registradas (solo lectura):</strong>
                    <ul>
                      {ev.localidades.map((loc) => (
                        <li key={loc.id}>
                          {loc.nombre} — aforo {loc.aforo} — $
                          {loc.precioCOP.toLocaleString('es-CO')} COP
                        </li>
                      ))}
                    </ul>
                    {ev.estado === 'publicado' && (
                      <p style={{ fontSize: '0.85rem', margin: '0.4rem 0 0 0' }}>
                        Evento publicado en cartelera: sus localidades son definitivas y no admiten
                        modificaciones.
                      </p>
                    )}
                  </div>

                  {ev.estado === 'borrador' && (
                    <div style={{ marginTop: '0.85rem' }}>
                      <button
                        type="button"
                        className="boton boton-primario"
                        disabled={idPublicando !== null}
                        onClick={() => void ejecutarPublicacion(ev.id)}
                      >
                        {estaPublicandoEste ? 'Publicando…' : 'Publicar evento'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="titulo-registrar-evento">
        <h3 id="titulo-registrar-evento">Registrar nuevo evento en borrador</h3>

        {errorRegistro && <div className="mensaje-error">{errorRegistro}</div>}
        {mensajeRegistro && <div className="mensaje-exito">{mensajeRegistro}</div>}

        <form className="tarjeta" onSubmit={manejarEnvioRegistro}>
          <div className="campo">
            <label htmlFor="nombre">Nombre del evento</label>
            <input
              id="nombre"
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
          </div>

          <div className="campo">
            <label htmlFor="fecha">Fecha</label>
            <input
              id="fecha"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              required
            />
          </div>

          <div className="campo">
            <label htmlFor="horaInicio">Hora de inicio</label>
            <input
              id="horaInicio"
              type="time"
              value={horaInicio}
              onChange={(e) => setHoraInicio(e.target.value)}
              required
            />
          </div>

          <div className="campo">
            <label htmlFor="lugar">Lugar</label>
            <input
              id="lugar"
              type="text"
              value={lugar}
              onChange={(e) => setLugar(e.target.value)}
              required
            />
          </div>

          <h4>Localidades</h4>
          {localidades.map((fila, indice) => (
            <div className="fila-localidad" key={indice}>
              <div className="campo">
                <label htmlFor={`localidad-nombre-${indice}`}>Nombre</label>
                <input
                  id={`localidad-nombre-${indice}`}
                  type="text"
                  value={fila.nombre}
                  onChange={(e) => actualizarLocalidad(indice, 'nombre', e.target.value)}
                  required
                />
              </div>
              <div className="campo">
                <label htmlFor={`localidad-aforo-${indice}`}>Aforo</label>
                <input
                  id={`localidad-aforo-${indice}`}
                  type="number"
                  min={1}
                  step={1}
                  value={fila.aforo}
                  onChange={(e) => actualizarLocalidad(indice, 'aforo', e.target.value)}
                  required
                />
              </div>
              <div className="campo">
                <label htmlFor={`localidad-precio-${indice}`}>Precio (COP)</label>
                <input
                  id={`localidad-precio-${indice}`}
                  type="number"
                  min={1}
                  step={1}
                  value={fila.precioCOP}
                  onChange={(e) => actualizarLocalidad(indice, 'precioCOP', e.target.value)}
                  required
                />
              </div>
              <button
                type="button"
                className="boton boton-peligro"
                onClick={() => quitarLocalidad(indice)}
                disabled={localidades.length <= 1}
              >
                Quitar
              </button>
            </div>
          ))}

          <button type="button" className="boton boton-secundario" onClick={agregarLocalidad}>
            Agregar localidad
          </button>

          <div style={{ marginTop: '1.25rem' }}>
            <button type="submit" className="boton boton-primario" disabled={enviandoRegistro}>
              {enviandoRegistro ? 'Registrando…' : 'Registrar evento en borrador'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
