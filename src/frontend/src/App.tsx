import { Link, Route, Routes } from 'react-router-dom';
import { BarraRelojDemo } from './componentes/BarraRelojDemo';
import { PaginaCartelera } from './paginas/PaginaCartelera';

export default function App() {
  return (
    <div className="app">
      <BarraRelojDemo />
      <header className="app-header">
        <h1>Boletería U. Caldas</h1>
        <nav>
          <Link to="/">Cartelera</Link>
          <Link to="/organizador">Organizador</Link>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<PaginaCartelera />} />
          <Route
            path="/organizador"
            element={<p className="tarjeta">Pantalla de organizador en construcción (T-13).</p>}
          />
        </Routes>
      </main>
    </div>
  );
}
