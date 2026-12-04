import { FormEvent, useEffect, useState } from 'react';
import {
  confirmarPagoAsincronoWebhook,
  ErrorAPI,
  EstadoNotificadoPasarela,
  MotivoReembolsoAutomatico,
  ResultadoConfirmacionAsincronaDTO,
} from '../servicios/api';

interface PropiedadesSimuladorWebhookDemo {
  pasarelaInicial?: string;
  referenciaInicial?: string;
  titulo?: string;
  alResolverWebhook?: (resultado: ResultadoConfirmacionAsincronaDTO) => void;
}

function describirMotivoReembolso(motivo?: MotivoReembolsoAutomatico): string {
  switch (motivo) {
    case 'evento_cancelado':
      return 'el evento fue cancelado';
    case 'evento_iniciado':
      return 'el evento ya alcanzó su hora de inicio';
    case 'sin_cupo':
      return 'ya no había cupo suficiente en la localidad';
    case 'tope_comprador':
      return 'el comprador superaba el tope de boletas o descuento en el evento';
    default:
      return 'condición de negocio';
  }
}

export function SimuladorWebhookDemo({
  pasarelaInicial = 'pasarela_a',
  referenciaInicial = '',
  titulo = 'Simulador de confirmación asíncrona (webhook)',
  alResolverWebhook,
}: PropiedadesSimuladorWebhookDemo) {
  const [pasarelaId, setPasarelaId] = useState(pasarelaInicial);
  const [referenciaExterna, setReferenciaExterna] = useState(referenciaInicial);
  const [estado, setEstado] = useState<EstadoNotificadoPasarela>('aprobado');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoConfirmacionAsincronaDTO | null>(null);

  useEffect(() => {
    setPasarelaId(pasarelaInicial);
  }, [pasarelaInicial]);

  useEffect(() => {
    setReferenciaExterna(referenciaInicial);
  }, [referenciaInicial]);

  async function enviarWebhook(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResultado(null);

    if (!pasarelaId.trim() || !referenciaExterna.trim()) {
      setError('Indique la pasarela y la referencia externa del pago.');
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await confirmarPagoAsincronoWebhook(
        pasarelaId,
        referenciaExterna,
        estado
      );
      setResultado(respuesta);
      alResolverWebhook?.(respuesta);
    } catch (err) {
      setError(
        err instanceof ErrorAPI
          ? err.message
          : 'No se pudo enviar la confirmación asíncrona al servidor.'
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="tarjeta">
      <h4>{titulo}</h4>
      <form onSubmit={enviarWebhook}>
        <div className="campo">
          <label htmlFor="webhookPasarelaId">Pasarela</label>
          <select
            id="webhookPasarelaId"
            value={pasarelaId}
            onChange={(e) => setPasarelaId(e.target.value)}
          >
            <option value="pasarela_a">pasarela_a</option>
            <option value="pasarela_b">pasarela_b</option>
          </select>
        </div>
        <div className="campo">
          <label htmlFor="webhookReferencia">Referencia externa</label>
          <input
            id="webhookReferencia"
            type="text"
            value={referenciaExterna}
            onChange={(e) => setReferenciaExterna(e.target.value)}
            placeholder="Ej. sim-pasarela_a-1"
          />
        </div>
        <div className="campo">
          <label htmlFor="webhookEstado">Estado notificado por la pasarela</label>
          <select
            id="webhookEstado"
            value={estado}
            onChange={(e) => setEstado(e.target.value as EstadoNotificadoPasarela)}
          >
            <option value="aprobado">aprobado</option>
            <option value="rechazado">rechazado</option>
          </select>
        </div>
        <button type="submit" className="boton boton-secundario" disabled={enviando}>
          {enviando ? 'Enviando webhook…' : 'Enviar confirmación asíncrona'}
        </button>
      </form>

      {error && <div className="mensaje-error">{error}</div>}

      {resultado && (
        <div className={resultado.reembolsoEjecutado ? 'mensaje-error' : 'mensaje-exito'}>
          <p>
            <strong>Reserva:</strong> {resultado.codigoReserva} ({resultado.estadoReserva}) ·{' '}
            <strong>Pago:</strong> {resultado.estadoPago}
            {resultado.idempotente ? ' · Notificación duplicada (idempotente)' : ''}
          </p>
          {resultado.reembolsoEjecutado && (
            <p>
              Reembolso automático ejecutado por {resultado.pasarelaId} porque{' '}
              {describirMotivoReembolso(resultado.motivoReembolso)}.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
