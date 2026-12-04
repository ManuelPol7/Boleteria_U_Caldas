import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { SimuladorWebhookDemo } from '../componentes/SimuladorWebhookDemo';
import {
  ErrorAPI,
  iniciarPagoReserva,
  obtenerResumenPagoReserva,
  PagoReservaSalidaDTO,
  ResultadoConfirmacionAsincronaDTO,
  ResultadoPagoSimulado,
  ResumenPagoReservaSalidaDTO,
} from '../servicios/api';

interface PropiedadesPagarReserva {
  revisionReloj: number;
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

export function PagarReserva({ revisionReloj }: PropiedadesPagarReserva) {
  const parametros = useParams<{ codigo: string }>();
  const [searchParams] = useSearchParams();
  const navegar = useNavigate();
  const codigoInicial = parametros.codigo ?? searchParams.get('codigo') ?? '';
  const [codigoReserva, setCodigoReserva] = useState(codigoInicial);
  const [resumen, setResumen] = useState<ResumenPagoReservaSalidaDTO | null>(null);
  const [resultadoPago, setResultadoPago] = useState<PagoReservaSalidaDTO | null>(null);
  const [opcionSimulada, setOpcionSimulada] =
    useState<ResultadoPagoSimulado>('aprobado');
  const [cargando, setCargando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!codigoInicial.trim()) {
      setResumen(null);
      setResultadoPago(null);
      setError(null);
      return;
    }

    let cancelado = false;
    setCargando(true);
    setError(null);
    setResultadoPago(null);

    obtenerResumenPagoReserva(codigoInicial)
      .then((valor) => {
        if (!cancelado) {
          setResumen(valor);
        }
      })
      .catch((err: unknown) => {
        if (!cancelado) {
          setResumen(null);
          setError(
            err instanceof ErrorAPI
              ? err.message
              : 'No se pudo consultar el resumen económico de la reserva.'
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
  }, [codigoInicial, revisionReloj]);

  function consultarResumen(e: FormEvent) {
    e.preventDefault();
    const codigo = codigoReserva.trim();
    if (!codigo) {
      setError('Ingrese el código de reserva.');
      return;
    }
    navegar(`/pagar/${encodeURIComponent(codigo)}`);
  }

  async function iniciarCobro() {
    if (!resumen) {
      return;
    }

    setEnviando(true);
    setError(null);
    setResultadoPago(null);
    try {
      const resultado = await iniciarPagoReserva(resumen.codigoReserva, opcionSimulada);
      setResultadoPago(resultado);
      if (resultado.estadoPago !== 'pendiente') {
        const resumenActualizado = await obtenerResumenPagoReserva(resumen.codigoReserva);
        setResumen(resumenActualizado);
      }
    } catch (err) {
      setError(
        err instanceof ErrorAPI
          ? err.message
          : 'No se pudo iniciar el pago de la reserva.'
      );
    } finally {
      setEnviando(false);
    }
  }

  const [resultadoWebhook, setResultadoWebhook] =
    useState<ResultadoConfirmacionAsincronaDTO | null>(null);

  async function manejarResolucionWebhook(resultado: ResultadoConfirmacionAsincronaDTO) {
    setResultadoWebhook(resultado);
    setResultadoPago((actual) =>
      actual === null
        ? null
        : {
            ...actual,
            estadoPago: resultado.estadoPago,
            boletas: resultado.boletasEmitidas,
          }
    );
    if (resumen) {
      const resumenActualizado = await obtenerResumenPagoReserva(resumen.codigoReserva);
      setResumen(resumenActualizado);
    }
  }

  const pagoBloqueado =
    resumen?.estadoReserva !== 'vigente' ||
    resultadoPago?.estadoPago === 'pendiente' ||
    resultadoPago?.estadoPago === 'aprobado';

  return (
    <div>
      <h2>Pagar reserva</h2>
      <p>
        <Link to="/reservar">← Volver a reservar boletas</Link>
      </p>

      <form className="tarjeta" onSubmit={consultarResumen}>
        <div className="campo">
          <label htmlFor="codigoReserva">Código de reserva</label>
          <input
            id="codigoReserva"
            type="text"
            value={codigoReserva}
            onChange={(evento) => setCodigoReserva(evento.target.value)}
            placeholder="Ej. RES-2026-0501"
          />
        </div>
        <button type="submit" className="boton boton-secundario">
          Consultar reserva
        </button>
      </form>

      {cargando && <p>Consultando información económica…</p>}
      {error && <div className="mensaje-error">{error}</div>}

      {resumen && (
        <section className="tarjeta">
          <h3>Información previa al cobro</h3>
          <p><strong>Código:</strong> {resumen.codigoReserva}</p>
          <p><strong>Cantidad de boletas:</strong> {resumen.cantidadBoletas}</p>
          <p><strong>Descuento aplicado:</strong> {formatearPrecioCOP(resumen.descuentoAplicadoCOP)}</p>
          <p><strong>Valor final exacto:</strong> {formatearPrecioCOP(resumen.valorTotalCOP)}</p>
          <p><strong>Estado de la reserva:</strong> {resumen.estadoReserva}</p>
          <p><strong>Vigencia hasta:</strong> {formatearFechaHoraBogota(resumen.expiraEn)}</p>

          {resumen.estadoReserva === 'vigente' && (
            <>
              <div className="campo">
                <label htmlFor="opcionSimulada">Resultado simulado de la pasarela</label>
                <select
                  id="opcionSimulada"
                  value={opcionSimulada}
                  onChange={(evento) =>
                    setOpcionSimulada(evento.target.value as ResultadoPagoSimulado)
                  }
                >
                  <option value="aprobado">Aprobado</option>
                  <option value="rechazado">Rechazado</option>
                  <option value="pendiente">Pendiente</option>
                </select>
              </div>
              <button
                type="button"
                className="boton boton-primario"
                disabled={enviando || pagoBloqueado}
                onClick={() => void iniciarCobro()}
              >
                {enviando ? 'Iniciando cobro…' : 'Confirmar y pagar'}
              </button>
            </>
          )}
        </section>
      )}

      {resultadoPago?.estadoPago === 'rechazado' && (
        <section className="mensaje-error">
          <h3>Pago rechazado</h3>
          <p>La reserva continúa vigente. Puede reintentar mientras no haya vencido.</p>
        </section>
      )}

      {resultadoPago?.estadoPago === 'pendiente' && (
        <section className="tarjeta">
          <h3>Pago pendiente</h3>
          <p>El cobro está pendiente. Nuevos intentos quedan bloqueados.</p>
          {resultadoPago.referenciaExterna && (
            <SimuladorWebhookDemo
              pasarelaInicial={resultadoPago.pasarelaId}
              referenciaInicial={resultadoPago.referenciaExterna}
              titulo="Simular respuesta asíncrona para este pago pendiente"
              alResolverWebhook={(resultado) => void manejarResolucionWebhook(resultado)}
            />
          )}
        </section>
      )}

      {resultadoWebhook?.reembolsoEjecutado && (
        <section className="mensaje-error">
          <h3>Reembolso automático ejecutado</h3>
          <p>
            El pago fue reembolsado por {resultadoWebhook.pasarelaId} (motivo:{' '}
            {resultadoWebhook.motivoReembolso}). Estado de la reserva:{' '}
            {resultadoWebhook.estadoReserva}.
          </p>
        </section>
      )}

      {resultadoPago?.estadoPago === 'aprobado' && (
        <section className="mensaje-exito">
          <h3>Pago aprobado — boletas emitidas</h3>
          {resultadoPago.boletas.map((boleta) => (
            <article key={boleta.codigoUnico}>
              <p><strong>Código:</strong> {boleta.codigoUnico}</p>
              <p><strong>Precio pagado:</strong> {formatearPrecioCOP(boleta.precioPagadoCOP)}</p>
              {boleta.esTarifaPreferencial && <p>Tarifa preferencial aplicada</p>}
              <img
                src={boleta.qrDataUrl}
                alt={`QR de la boleta ${boleta.codigoUnico}`}
                width={180}
                height={180}
              />
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
