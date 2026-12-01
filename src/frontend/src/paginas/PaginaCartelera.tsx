import { Link } from 'react-router-dom';

// Vista inicial "/" para el comprador (T-12). En este corte (CU-01) solo
// confirma que los eventos en estado 'borrador' no se exponen públicamente;
// el listado real de eventos publicados llega con CU-03.
export function PaginaCartelera() {
  return (
    <div className="tarjeta">
      <h2>Cartelera de eventos</h2>
      <p>
        Todavía no hay eventos publicados para mostrar aquí. Los eventos que un
        organizador registra quedan en estado <strong>borrador</strong> y no
        son visibles en esta cartelera hasta que se publiquen (caso de uso
        CU-02, pendiente de implementación).
      </p>
      <p>
        ¿Eres organizador? <Link to="/organizador">Registra un evento</Link>.
      </p>
    </div>
  );
}
