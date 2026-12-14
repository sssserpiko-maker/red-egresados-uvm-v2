import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDatos } from '../services/useDatos.js';
import { buscarEgresados } from '../services/usuarios.js';
import * as conexiones from '../services/conexiones.js';
import { mensajeError } from '../services/errores.js';
import Avatar from '../components/Avatar.jsx';

function FilaPersona({ u, children }) {
  return (
    <div className="fila persona">
      <Avatar nombre={u.nombre} apellidos={u.apellidos} url={u.fotoUrl} />
      <div className="crece">
        <Link to={`/perfil/${u.id}`} className="negrita">{u.nombre} {u.apellidos}</Link>
        <div className="tenue">{u.titular || u.carrera} · Gen. {u.generacion}</div>
      </div>
      {children}
    </div>
  );
}

export default function Red() {
  const { usuario } = useAuth();
  const pendientes = useDatos(() => conexiones.listarPendientes(usuario.id), [usuario.id]);
  const aceptadas = useDatos(() => conexiones.listarAceptadas(usuario.id), [usuario.id]);
  const [filtros, setFiltros] = useState({ q: '', carrera: '', generacion: '' });
  const [busqueda, setBusqueda] = useState(filtros);
  const resultados = useDatos(() => buscarEgresados(busqueda, usuario.id), [busqueda, usuario.id]);
  const [error, setError] = useState('');

  const responder = async (id, estado) => {
    setError('');
    try {
      await conexiones.responder(id, estado);
      pendientes.recargar();
      aceptadas.recargar();
    } catch (e) {
      setError(mensajeError(e));
    }
  };

  return (
    <div className="columna">
      {error && <p className="error">{error}</p>}

      {pendientes.datos?.length > 0 && (
        <section className="tarjeta">
          <h2>Solicitudes ({pendientes.datos.length})</h2>
          {pendientes.datos.map((s) => (
            <FilaPersona key={s.id} u={s.usuario}>
              <button className="btn btn-primario btn-chico" onClick={() => responder(s.id, 'ACEPTADA')}>Aceptar</button>
              <button className="btn btn-texto btn-chico" onClick={() => responder(s.id, 'RECHAZADA')}>Rechazar</button>
            </FilaPersona>
          ))}
        </section>
      )}

      <section className="tarjeta">
        <h2>Buscar egresados</h2>
        <form className="formulario" onSubmit={(e) => { e.preventDefault(); setBusqueda({ ...filtros }); }}>
          <input placeholder="Nombre o titular" value={filtros.q} onChange={(e) => setFiltros({ ...filtros, q: e.target.value })} />
          <div className="fila">
            <input className="crece" placeholder="Carrera" value={filtros.carrera} onChange={(e) => setFiltros({ ...filtros, carrera: e.target.value })} />
            <input className="crece" type="number" placeholder="Generación" value={filtros.generacion} onChange={(e) => setFiltros({ ...filtros, generacion: e.target.value })} />
          </div>
          <button className="btn btn-secundario">Buscar</button>
        </form>
        {resultados.cargando && <p className="tenue">Buscando…</p>}
        {resultados.error && <p className="error">{resultados.error}</p>}
        {resultados.datos?.length === 0 && <p className="tenue">Sin resultados.</p>}
        {resultados.datos?.map((u) => <FilaPersona key={u.id} u={u} />)}
      </section>

      <section className="tarjeta">
        <h2>Mis conexiones ({aceptadas.datos?.length ?? 0})</h2>
        {aceptadas.datos?.length === 0 && <p className="tenue">Todavía no tienes conexiones.</p>}
        {aceptadas.datos?.map((c) => <FilaPersona key={c.id} u={c.usuario} />)}
      </section>
    </div>
  );
}
