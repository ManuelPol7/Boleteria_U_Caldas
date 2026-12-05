import { useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { BarraRelojDemo } from './componentes/BarraRelojDemo';
import { SimuladorWebhookDemo } from './componentes/SimuladorWebhookDemo';
import { PaginaCartelera } from './paginas/PaginaCartelera';
import { PaginaConsultaReserva } from './paginas/PaginaConsultaReserva';
import { PaginaOrganizador } from './paginas/PaginaOrganizador';
import { PaginaReserva } from './paginas/PaginaReserva';
import { PagarReserva } from './paginas/PagarReserva';

export default function App() {
  const [revisionReloj, setRevisionReloj] = useState(0);

  function notificarCambioReloj() {
    setRevisionReloj((actual) => actual + 1);
  }

  return (
    <div className="app">
      <BarraRelojDemo alCambiarReloj={notificarCambioReloj} />
      <header className="app-header">
        <h1>Boletería U. Caldas</h1>
        <nav>
          <Link to="/">Cartelera</Link>
          <Link to="/consultar">Consultar reserva</Link>
          <Link to="/organizador">Organizador</Link>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<PaginaCartelera revisionReloj={revisionReloj} />} />
          <Route path="/reservar" element={<PaginaReserva revisionReloj={revisionReloj} />} />
          <Route path="/pagar" element={<PagarReserva revisionReloj={revisionReloj} />} />
          <Route path="/pagar/:codigo" element={<PagarReserva revisionReloj={revisionReloj} />} />
          <Route
            path="/organizador"
            element={<PaginaOrganizador revisionReloj={revisionReloj} />}
          />
          <Route
            path="/consultar"
            element={<PaginaConsultaReserva revisionReloj={revisionReloj} />}
          />
        </Routes>
        <SimuladorWebhookDemo titulo="Control de demostración: simular webhook de pasarela" />
      </main>
    </div>
  );
}
