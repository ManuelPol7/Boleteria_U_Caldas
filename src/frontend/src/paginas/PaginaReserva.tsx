import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { FormularioReserva } from '../componentes/FormularioReserva';
import {
  ErrorAPI,
  EventoCarteleraSalidaDTO,
  LocalidadCarteleraSalidaDTO,
  obtenerCartelera,
} from '../servicios/api';

interface PropiedadesPaginaReserva {
  revisionReloj: number;
}

interface EstadoNavegacionReserva {
  eventoId?: number;
  localidadId?: number;
}

export function PaginaReserva({ revisionReloj }: PropiedadesPaginaReserva) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const estadoNavegacion = (location.state as EstadoNavegacionReserva | null) ?? null;

  const eventoIdParam = Number(searchParams.get('eventoId') ?? estadoNavegacion?.eventoId ?? 0);
  const localidadIdParam = Number(
    searchParams.get('localidadId') ?? estadoNavegacion?.localidadId ?? 0
  );

  const [evento, setEvento] = useState<EventoCarteleraSalidaDTO | null>(null);
  const [localidad, setLocalidad] = useState<LocalidadCarteleraSalidaDTO | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargarSeleccion = useCallback(async (mostrarCargaInicial = false) => {
    if (mostrarCargaInicial) {
      setCargando(true);
    }
    setError(null);
    try {
      const cartelera = await obtenerCartelera();
      const eventoEncontrado =
        cartelera.eventos.find((item) => item.id === eventoIdParam) ?? null;

      if (!eventoEncontrado) {
        setEvento(null);
        setLocalidad(null);
        setError('El evento seleccionado no está publicado o no existe en la cartelera.');
        return;
      }

      const localidadEncontrada =
        eventoEncontrado.localidades.find((loc) => loc.id === localidadIdParam) ?? null;

      if (!localidadEncontrada) {
        setEvento(null);
        setLocalidad(null);
        setError('La localidad seleccionada no pertenece al evento indicado.');
        return;
      }

      setEvento(eventoEncontrado);
      setLocalidad(localidadEncontrada);
    } catch (err) {
      setError(
        err instanceof ErrorAPI
          ? err.message
          : 'No se pudo consultar el evento y localidad seleccionados.'
      );
    } finally {
      setCargando(false);
    }
  }, [eventoIdParam, localidadIdParam]);

  useEffect(() => {
    if (!Number.isInteger(eventoIdParam) || eventoIdParam <= 0 || !Number.isInteger(localidadIdParam) || localidadIdParam <= 0) {
      setCargando(false);
      setError('Seleccione un evento y una localidad desde la cartelera para iniciar una reserva.');
      return;
    }

    void cargarSeleccion(true);
  }, [eventoIdParam, localidadIdParam, revisionReloj, cargarSeleccion]);

  return (
    <div>
      <h2>Reservar boletas</h2>
      <p>
        <Link to="/">← Volver a la cartelera</Link>
        {' · '}
        <Link to="/pagar">Pagar una reserva</Link>
      </p>

      {cargando && <p>Cargando información de la localidad…</p>}
      {error && <div className="mensaje-error">{error}</div>}

      {!cargando && evento && localidad && (
        <FormularioReserva
          evento={evento}
          localidad={localidad}
          alReservarExitosamente={() => {
            void cargarSeleccion(false);
          }}
        />
      )}
    </div>
  );
}
