import { FormEvent, useState } from 'react';
import {
  ErrorAPI,
  EventoRegistradoSalidaDTO,
  registrarEventoEnBorrador,
} from '../servicios/api';

interface FilaLocalidad {
  nombre: string;
  aforo: string;
  precioCOP: string;
}

const LOCALIDAD_VACIA: FilaLocalidad = { nombre: '', aforo: '', precioCOP: '' };

function crearLocalidadVacia(): FilaLocalidad {
  return { ...LOCALIDAD_VACIA };
}

// Pantalla /organizador (T-13): registra en un solo paso un evento en
// borrador con 1..* localidades. Las validaciones aquí son solo de
// usabilidad (HTML5): las invariantes reales (RT-02) viven en
// src/backend/nucleo/dominio/evento.ts y localidad.ts, y el backend
// responde 400 con un "mensaje" claro cuando se incumple alguna.
export function PaginaOrganizador() {
  const [nombre, setNombre] = useState('');
  const [fecha, setFecha] = useState('');
  const [horaInicio, setHoraInicio] = useState('');
  const [lugar, setLugar] = useState('');
  const [localidades, setLocalidades] = useState<FilaLocalidad[]>([crearLocalidadVacia()]);

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [eventoRegistrado, setEventoRegistrado] = useState<EventoRegistradoSalidaDTO | null>(
    null
  );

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

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    setEventoRegistrado(null);
    setEnviando(true);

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
      setEventoRegistrado(resultado);
      limpiarFormularioParaNuevoEvento();
    } catch (err) {
      setError(
        err instanceof ErrorAPI
          ? err.message
          : 'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.'
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div>
      <h2>Registrar evento</h2>

      {error && <div className="mensaje-error">{error}</div>}

      {eventoRegistrado && (
        <div className="mensaje-exito">
          <p>
            Evento <strong>#{eventoRegistrado.id}</strong> «{eventoRegistrado.nombre}» registrado
            en estado <strong>{eventoRegistrado.estado}</strong>.
          </p>
          <ul>
            {eventoRegistrado.localidades.map((loc) => (
              <li key={loc.id}>
                {loc.nombre} — aforo {loc.aforo} — ${loc.precioCOP.toLocaleString('es-CO')} COP
              </li>
            ))}
          </ul>
        </div>
      )}

      <form className="tarjeta" onSubmit={manejarEnvio}>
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

        <h3>Localidades</h3>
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
          <button type="submit" className="boton boton-primario" disabled={enviando}>
            {enviando ? 'Registrando…' : 'Registrar evento en borrador'}
          </button>
        </div>
      </form>
    </div>
  );
}
