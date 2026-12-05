import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BoletaConsultadaDTO,
  ConsultarReservaEntradaDTO,
  ConsultarReservaSalidaDTO,
  ErrorAPI,
  EstadoPago,
  MotivoPagoDeshabilitado,
  ReservaConsultadaDTO,
  consultarReservas,
} from '../servicios/api';

interface PropiedadesPaginaConsultaReserva {
  revisionReloj: number;
}

const MENSAJES_MOTIVO_PAGO: Record<MotivoPagoDeshabilitado, string> = {
  pagada: 'La reserva ya fue pagada.',
  cancelada: 'La reserva está cancelada.',
  vencida: 'El plazo de la reserva venció.',
  evento_no_publicado: 'El evento no está publicado y no permite pagos.',
  venta_cerrada: 'La venta está cerrada por inicio del evento.',
  pago_pendiente: 'Hay un pago pendiente de confirmación; no inicie otro pago.',
  pago_aprobado: 'La reserva ya tiene un pago aprobado.',
};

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

function textoEstadoReserva(estado: ReservaConsultadaDTO['estado']): string {
  const etiquetas = {
    vigente: 'Vigente',
    pagada: 'Pagada',
    vencida: 'Vencida',
    cancelada: 'Cancelada',
  } satisfies Record<ReservaConsultadaDTO['estado'], string>;
  return etiquetas[estado];
}

function textoEstadoPago(estado: EstadoPago): string {
  const etiquetas: Record<EstadoPago, string> = {
    pendiente: 'Pendiente de confirmación',
    aprobado: 'Aprobado',
    rechazado: 'Rechazado',
    reembolsado: 'Reembolsado',
  };
  return etiquetas[estado];
}

function TarjetaBoleta({ boleta }: { boleta: BoletaConsultadaDTO }) {
  return (
    <article className="consulta-boleta">
      <h5>Boleta {boleta.codigoUnico}</h5>
      <p><strong>Estado:</strong> {boleta.estado}</p>
      <p><strong>Precio pagado:</strong> {formatearPrecioCOP(boleta.precioPagadoCOP)}</p>
      {boleta.esTarifaPreferencial && <p>Tarifa preferencial aplicada</p>}
      {boleta.estado === 'emitida' && boleta.qrDataUrl !== null && (
        <img
          className="consulta-qr"
          src={boleta.qrDataUrl}
          alt={`Código QR de la boleta ${boleta.codigoUnico}`}
          width={180}
          height={180}
        />
      )}
      {boleta.estado === 'emitida' && boleta.qrDataUrl === null && (
        <p className="consulta-aviso">El código QR no está disponible.</p>
      )}
      {boleta.estado === 'anulada' && (
        <p className="consulta-aviso">Boleta anulada; el código QR no está disponible.</p>
      )}
    </article>
  );
}

function TarjetaReserva({ reserva }: { reserva: ReservaConsultadaDTO }) {
  return (
    <article className="tarjeta consulta-reserva">
      <div className="consulta-reserva-encabezado">
        <h3>Reserva {reserva.codigo}</h3>
        <span className={`consulta-estado consulta-estado-${reserva.estado}`}>
          {textoEstadoReserva(reserva.estado)}
        </span>
      </div>

      <section className="consulta-detalles">
        <h4>Evento</h4>
        <p><strong>Nombre:</strong> {reserva.evento.nombre}</p>
        <p>
          <strong>Fecha y hora:</strong> {reserva.evento.fecha} · {reserva.evento.horaInicio}
        </p>
        <p><strong>Lugar:</strong> {reserva.evento.lugar}</p>
        <p><strong>Estado del evento:</strong> {reserva.evento.estado}</p>
        <p><strong>Localidad:</strong> {reserva.localidad}</p>
      </section>

      <section className="consulta-detalles">
        <h4>Resumen de la reserva</h4>
        <p><strong>Cantidad de boletas:</strong> {reserva.cantidadBoletas}</p>
        <p><strong>Descuento aplicado:</strong> {formatearPrecioCOP(reserva.descuentoAplicadoCOP)}</p>
        <p><strong>Valor total:</strong> {formatearPrecioCOP(reserva.valorTotalCOP)}</p>
        <p><strong>Creada:</strong> {formatearFechaHoraBogota(reserva.fechaCreacion)}</p>
        <p><strong>Vigente hasta:</strong> {formatearFechaHoraBogota(reserva.expiraEn)}</p>
      </section>

      <section className="consulta-detalles">
        <h4>Pago</h4>
        {reserva.ultimoPago ? (
          <p>
            <strong>Último pago:</strong> {textoEstadoPago(reserva.ultimoPago.estado)} ·{' '}
            {formatearPrecioCOP(reserva.ultimoPago.montoCOP)}
          </p>
        ) : (
          <p>No hay pagos registrados.</p>
        )}
        {reserva.evento.estado === 'cancelado' && (
          <p className="consulta-aviso">El evento está cancelado.</p>
        )}
        {reserva.motivoPagoDeshabilitado && (
          <p className="consulta-aviso">
            {MENSAJES_MOTIVO_PAGO[reserva.motivoPagoDeshabilitado]}
          </p>
        )}
        {reserva.puedeIniciarPago && (
          <Link
            className="boton boton-primario"
            to={`/pagar/${encodeURIComponent(reserva.codigo)}`}
          >
            Pagar / Reintentar pago
          </Link>
        )}
      </section>

      <section className="consulta-detalles">
        <h4>Boletas</h4>
        {reserva.boletas.length === 0 ? (
          <p>No hay boletas emitidas.</p>
        ) : (
          <div className="consulta-boletas">
            {reserva.boletas.map((boleta) => (
              <TarjetaBoleta key={boleta.codigoUnico} boleta={boleta} />
            ))}
          </div>
        )}
      </section>
    </article>
  );
}

export function PaginaConsultaReserva({
  revisionReloj,
}: PropiedadesPaginaConsultaReserva) {
  const [documento, setDocumento] = useState('');
  const [codigoReserva, setCodigoReserva] = useState('');
  const [correo, setCorreo] = useState('');
  const [consultaActual, setConsultaActual] = useState<ConsultarReservaEntradaDTO | null>(null);
  const [resultado, setResultado] = useState<ConsultarReservaSalidaDTO | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (consultaActual === null) {
      return;
    }

    let cancelado = false;
    setCargando(true);
    setError(null);
    setResultado(null);

    consultarReservas(consultaActual)
      .then((respuesta) => {
        if (!cancelado) {
          setResultado(respuesta);
        }
      })
      .catch((err: unknown) => {
        if (!cancelado) {
          setError(
            err instanceof ErrorAPI
              ? err.message
              : 'No se pudo consultar la reserva y sus boletas.'
          );
        }
      })
      .finally(() => {
        if (!cancelado) {
          setCargando(false);
        }
      });

    return () => {
      cancelado = true;
    };
  }, [consultaActual, revisionReloj]);

  function enviarConsulta(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setConsultaActual({ documento, codigoReserva, correo });
  }

  return (
    <div className="pagina-consulta-reserva">
      <h2>Consultar reserva y boletas</h2>
      <p>
        Consulta tus reservas con el documento registrado y el código de reserva o el correo
        electrónico. El correo se mostrará enmascarado.
      </p>

      <form className="tarjeta" onSubmit={enviarConsulta}>
        <div className="campo">
          <label htmlFor="consultaDocumento">Número de documento</label>
          <input
            id="consultaDocumento"
            type="text"
            autoComplete="off"
            value={documento}
            onChange={(evento) => setDocumento(evento.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="consultaCodigoReserva">Código de reserva (opcional)</label>
          <input
            id="consultaCodigoReserva"
            type="text"
            autoComplete="off"
            value={codigoReserva}
            onChange={(evento) => setCodigoReserva(evento.target.value)}
            placeholder="Ej. RES-2026-0701"
          />
        </div>
        <div className="campo">
          <label htmlFor="consultaCorreo">Correo electrónico (opcional)</label>
          <input
            id="consultaCorreo"
            type="text"
            autoComplete="email"
            inputMode="email"
            value={correo}
            onChange={(evento) => setCorreo(evento.target.value)}
          />
        </div>
        <button type="submit" className="boton boton-primario" disabled={cargando}>
          {cargando ? 'Consultando…' : 'Consultar reservas'}
        </button>
      </form>

      <p className="consulta-enlace-pago">
        <Link to="/pagar">Ir a pagar una reserva</Link>
      </p>

      {cargando && <p role="status">Consultando tus reservas…</p>}
      {error && <div className="mensaje-error" role="alert">{error}</div>}
      {resultado?.comprador && (
        <section className="tarjeta consulta-comprador">
          <h3>Datos del comprador</h3>
          <p><strong>Documento:</strong> {resultado.comprador.documento}</p>
          <p><strong>Correo:</strong> {resultado.comprador.correoEnmascarado}</p>
        </section>
      )}
      {resultado?.encontrado &&
        resultado.reservas.map((reserva) => (
          <TarjetaReserva key={reserva.codigo} reserva={reserva} />
        ))}
      {resultado && !resultado.encontrado && resultado.mensaje && (
        <div className="mensaje-error" role="alert">{resultado.mensaje}</div>
      )}
    </div>
  );
}
