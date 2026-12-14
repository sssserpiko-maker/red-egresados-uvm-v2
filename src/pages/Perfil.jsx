import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDatos } from '../services/useDatos.js';
import { obtenerUsuario, listarExperiencias } from '../services/usuarios.js';
import * as conexiones from '../services/conexiones.js';
import { mensajeError } from '../services/errores.js';
import Avatar from '../components/Avatar.jsx';
import { fechaCorta } from '../utils/formato.js';

export default function Perfil() {
  const { usuarioId } = useParams();
  const { usuario: yo } = useAuth();
  const [errorAccion, setErrorAccion] = useState('');

  const { datos, error, cargando, recargar } = useDatos(async () => {
    const u = await obtenerUsuario(usuarioId);
    if (u.rol !== 'EGRESADO') throw new Error('Perfil no encontrado');
    const [experiencias, conexion, totalConexiones] = await Promise.all([
      listarExperiencias(usuarioId),
      yo.rol === 'EGRESADO' && yo.id !== usuarioId ? conexiones.obtenerConexion(yo.id, usuarioId) : null,
      conexiones.contarAceptadas(usuarioId),
    ]);
    return { u, experiencias, conexion, totalConexiones };
  }, [usuarioId, yo.id]);

  if (cargando && !datos) return <p className="tenue">Cargando…</p>;
  if (error) return <p className="error">{error}</p>;

  const { u, experiencias, conexion: c, totalConexiones } = datos;
  const esMio = yo.id === u.id;

  const accion = async (fn) => {
    setErrorAccion('');
    try {
      await fn();
      await recargar();
    } catch (e) {
      setErrorAccion(mensajeError(e));
    }
  };

  const botonConexion = () => {
    if (esMio || yo.rol !== 'EGRESADO') return null;
    if (!c || c.estado === 'RECHAZADA') {
      return <button className="btn btn-primario" onClick={() => accion(() => conexiones.solicitar(yo.id, u.id, c))}>Conectar</button>;
    }
    if (c.estado === 'ACEPTADA') {
      return <button className="btn btn-secundario" onClick={() => accion(() => conexiones.eliminar(c.id))}>Eliminar conexión</button>;
    }
    if (c.solicitanteId === yo.id) {
      return <button className="btn btn-secundario" onClick={() => accion(() => conexiones.eliminar(c.id))}>Cancelar solicitud</button>;
    }
    return (
      <div className="fila">
        <button className="btn btn-primario" onClick={() => accion(() => conexiones.responder(c.id, 'ACEPTADA'))}>Aceptar</button>
        <button className="btn btn-secundario" onClick={() => accion(() => conexiones.responder(c.id, 'RECHAZADA'))}>Rechazar</button>
      </div>
    );
  };

  return (
    <div className="columna">
      <section className="tarjeta cabecera-perfil">
        <Avatar nombre={u.nombre} apellidos={u.apellidos} url={u.fotoUrl} tamano={88} />
        <h1>{u.nombre} {u.apellidos}</h1>
        {u.titular && <p className="titular">{u.titular}</p>}
        <p className="tenue">
          {u.carrera} · Generación {u.generacion} · Campus {u.campus}
          {u.ubicacion && ` · ${u.ubicacion}`}
        </p>
        <p className="tenue">{totalConexiones} conexiones{u.buscandoEmpleo && ' · Buscando empleo'}</p>

        <div className="fila centrado-fila">
          {esMio && <Link className="btn btn-primario" to="/perfil/editar">Editar perfil</Link>}
          {botonConexion()}
          {u.cvUrl && <a className="btn btn-secundario" href={u.cvUrl} target="_blank" rel="noreferrer">Ver CV</a>}
        </div>
        {errorAccion && <p className="error">{errorAccion}</p>}
      </section>

      {u.acercaDe && (
        <section className="tarjeta">
          <h2>Acerca de</h2>
          <p className="texto-publicacion">{u.acercaDe}</p>
        </section>
      )}

      <section className="tarjeta">
        <h2>Experiencia</h2>
        {experiencias.length === 0 && <p className="tenue">Sin experiencia registrada.</p>}
        {experiencias.map((x) => (
          <div key={x.id} className="experiencia">
            <div className="negrita">{x.puesto}</div>
            <div>{x.empresa}</div>
            <div className="tenue">{fechaCorta(x.fechaInicio)} – {x.fechaFin ? fechaCorta(x.fechaFin) : 'Actual'}</div>
            {x.descripcion && <p>{x.descripcion}</p>}
          </div>
        ))}
      </section>

      <section className="tarjeta">
        <h2>Habilidades</h2>
        {u.habilidades.length === 0 && <p className="tenue">Sin habilidades registradas.</p>}
        <div className="chips">
          {u.habilidades.map((h) => <span key={h} className="chip">{h}</span>)}
        </div>
      </section>
    </div>
  );
}
