import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import RutaProtegida from './components/RutaProtegida.jsx';

import Login from './pages/Login.jsx';
import Registro from './pages/Registro.jsx';
import Feed from './pages/Feed.jsx';
import Perfil from './pages/Perfil.jsx';
import EditarPerfil from './pages/EditarPerfil.jsx';
import Red from './pages/Red.jsx';
import Vacantes from './pages/Vacantes.jsx';
import VacanteDetalle from './pages/VacanteDetalle.jsx';
import MisPostulaciones from './pages/MisPostulaciones.jsx';
import PanelEmpresa from './pages/PanelEmpresa.jsx';
import Postulantes from './pages/Postulantes.jsx';
import NoEncontrado from './pages/NoEncontrado.jsx';

export default function App() {
  const { usuario, cargando, preparando, cerrarSesion } = useAuth();

  if (cargando) return <div className="centrado">Cargando…</div>;
  if (preparando) {
    return (
      <div className="centrado columna centrado-texto">
        <p>Preparando tu cuenta…</p>
        <button className="btn btn-texto" onClick={cerrarSesion}>Cancelar</button>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={usuario ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/registro" element={usuario ? <Navigate to="/" replace /> : <Registro />} />

      <Route element={<RutaProtegida><Layout /></RutaProtegida>}>
        <Route index element={<Feed />} />
        <Route path="vacantes" element={<Vacantes />} />
        <Route path="vacantes/:id" element={<VacanteDetalle />} />
        <Route path="perfil/:usuarioId" element={<Perfil />} />

        {/* Solo egresados */}
        <Route path="red" element={<RutaProtegida rol="EGRESADO"><Red /></RutaProtegida>} />
        <Route path="perfil/editar" element={<RutaProtegida rol="EGRESADO"><EditarPerfil /></RutaProtegida>} />
        <Route path="postulaciones" element={<RutaProtegida rol="EGRESADO"><MisPostulaciones /></RutaProtegida>} />

        {/* Solo empresas */}
        <Route path="empresa" element={<RutaProtegida rol="EMPRESA"><PanelEmpresa /></RutaProtegida>} />
        <Route path="empresa/vacantes/:id" element={<RutaProtegida rol="EMPRESA"><Postulantes /></RutaProtegida>} />

        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  );
}
