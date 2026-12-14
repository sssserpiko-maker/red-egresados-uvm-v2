import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import BotonInstalar from './BotonInstalar.jsx';
import AvisoSinConexion from './AvisoSinConexion.jsx';

export default function Layout() {
  const { usuario, cerrarSesion } = useAuth();
  const esEgresado = usuario.rol === 'EGRESADO';

  const enlaces = esEgresado
    ? [
        { to: '/', texto: 'Inicio', icono: '🏠' },
        { to: '/red', texto: 'Mi red', icono: '👥' },
        { to: '/vacantes', texto: 'Empleos', icono: '💼' },
        { to: '/postulaciones', texto: 'Postulaciones', icono: '📄' },
        { to: `/perfil/${usuario.id}`, texto: 'Perfil', icono: '👤' },
      ]
    : [
        { to: '/', texto: 'Inicio', icono: '🏠' },
        { to: '/vacantes', texto: 'Empleos', icono: '💼' },
        { to: '/empresa', texto: 'Mi empresa', icono: '🏢' },
      ];

  return (
    <div className="app">
      <header className="barra-superior">
        <span className="marca">Red Egresados UVM</span>
        <div className="acciones-barra">
          <BotonInstalar />
          <button className="btn btn-texto btn-chico" onClick={cerrarSesion}>
            Salir
          </button>
        </div>
      </header>

      <AvisoSinConexion />

      <main className="contenido">
        <Outlet />
      </main>

      {/* Navegación inferior en móvil, lateral en escritorio (ver CSS) */}
      <nav className="nav-principal" aria-label="Navegación principal">
        {enlaces.map((e) => (
          <NavLink key={e.to} to={e.to} end={e.to === '/'} className="nav-enlace">
            <span aria-hidden="true">{e.icono}</span>
            <span>{e.texto}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
