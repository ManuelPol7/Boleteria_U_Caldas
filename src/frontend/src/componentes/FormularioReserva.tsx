import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  crearReserva,
  ErrorAPI,
  EventoCarteleraSalidaDTO,
  LocalidadCarteleraSalidaDTO,
  ReservaCreadaSalidaDTO,
} from '../servicios/api';

interface PropiedadesFormularioReserva {
  evento: EventoCarteleraSalidaDTO;
  localidad: LocalidadCarteleraSalidaDTO;
  alReservarExitosamente?: () => void;
}

function formatearPrecioCOP(valorCOP: number): string {
  return `$${valorCOP.toLocaleString('es-CO')} COP`;
}

function formatearFechaHoraBogota(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(fecha);
}

export function FormularioReserva({
  evento,
  localidad,
  alReservarExitosamente,
}: PropiedadesFormularioReserva) {
  const [documento, setDocumento] = useState('');
  const [correo, setCorreo] = useState('');
  const [celular, setCelular] = useState('');
  const [cantidadBoletas, setCantidadBoletas] = useState('1');
  const [consentimientoDatos, setConsentimientoDatos] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reservaCreada, setReservaCreada] = useState<ReservaCreadaSalidaDTO | null>(null);

  async function manejarEnvio(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);

    try {
      const cantidadNumerica = Number(cantidadBoletas);
      const resultado = await crearReserva({
        eventoId: evento.id,
        localidadId: localidad.id,
        documento,
        correo,
        celular,
        cantidadBoletas: Number.isNaN(cantidadNumerica) ? 0 : cantidadNumerica,
        consentimientoDatos,
      });
      setReservaCreada(resultado);
      alReservarExitosamente?.();
    } catch (err) {
      setError(
        err instanceof ErrorAPI
          ? err.message
          : 'No se pudo conectar con el servidor para registrar la reserva.'
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div>
      <section className="tarjeta">
        <h3>{evento.nombre}</h3>
        <p>
          {evento.fecha} · {evento.horaInicio} (America/Bogota) · {evento.lugar}
        </p>
        <p>
          <strong>Localidad:</strong> {localidad.nombre} —{' '}
          {formatearPrecioCOP(localidad.precioCOP)} por boleta —{' '}
          {localidad.cupoDisponible} cupos disponibles
        </p>
        {evento.ventaCerrada && (
          <p className="mensaje-error">
            La venta para este evento se encuentra cerrada por haber alcanzado su hora de inicio.
          </p>
        )}
      </section>

      {error && <div className="mensaje-error">{error}</div>}

      {reservaCreada ? (
        <section className="mensaje-exito">
          <h3>Reserva apartada por 10 minutos</h3>
          <p>
            <strong>Código de reserva:</strong> {reservaCreada.codigo}
          </p>
          <p>
            <strong>Estado:</strong> {reservaCreada.estado}
          </p>
          <p>
            <strong>Localidad y cantidad:</strong> {reservaCreada.localidadNombre} (
            {reservaCreada.cantidadBoletas}{' '}
            {reservaCreada.cantidadBoletas === 1 ? 'boleta' : 'boletas'})
          </p>
          <p>
            <strong>Vínculo verificado (SIA):</strong> {reservaCreada.tipoPublico}
          </p>
          <p>
            <strong>Descuento aplicado:</strong>{' '}
            {formatearPrecioCOP(reservaCreada.descuentoAplicadoCOP)}
          </p>
          <p>
            <strong>Valor total a pagar:</strong> {formatearPrecioCOP(reservaCreada.valorTotalCOP)}
          </p>
          <p>
            <strong>Vigencia hasta (America/Bogota):</strong>{' '}
            {formatearFechaHoraBogota(reservaCreada.expiraEn)}
          </p>
          <p>
            <Link
              className="boton boton-primario"
              to={`/pagar/${encodeURIComponent(reservaCreada.codigo)}`}
            >
              Ir a pagar esta reserva
            </Link>
          </p>
        </section>
      ) : (
        <form className="tarjeta" onSubmit={manejarEnvio} noValidate>
          <h3>Datos del comprador</h3>
          <p>
            No requiere contraseña. Si tienes vínculo vigente en el SIA como estudiante (50 %) o
            egresado (30 %), el descuento se aplicará automáticamente sobre máximo 1 boleta por
            evento.
          </p>

          <div className="campo">
            <label htmlFor="cantidadBoletas">Cantidad de boletas (máximo 4)</label>
            <input
              id="cantidadBoletas"
              type="number"
              min={1}
              max={4}
              value={cantidadBoletas}
              onChange={(e) => setCantidadBoletas(e.target.value)}
            />
          </div>

          <div className="campo">
            <label htmlFor="documento">Documento de identidad</label>
            <input
              id="documento"
              type="text"
              value={documento}
              onChange={(e) => setDocumento(e.target.value)}
              placeholder="Ej. 1053789012"
            />
          </div>

          <div className="campo">
            <label htmlFor="correo">Correo electrónico</label>
            <input
              id="correo"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="Ej. comprador@ucaldas.edu.co"
            />
          </div>

          <div className="campo">
            <label htmlFor="celular">Número de celular</label>
            <input
              id="celular"
              type="tel"
              value={celular}
              onChange={(e) => setCelular(e.target.value)}
              placeholder="Ej. 3001234567"
            />
          </div>

          <div className="campo">
            <label htmlFor="consentimientoDatos">
              <input
                id="consentimientoDatos"
                type="checkbox"
                checked={consentimientoDatos}
                onChange={(e) => setConsentimientoDatos(e.target.checked)}
              />{' '}
              Autorizo el tratamiento de mis datos personales (documento, correo y celular)
              conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013 para gestionar reservas,
              boletas y reembolsos.
            </label>
          </div>

          <button type="submit" className="boton boton-primario" disabled={enviando}>
            {enviando ? 'Reservando boletas…' : 'Confirmar reserva (apartar 10 min)'}
          </button>
        </form>
      )}
    </div>
  );
}
