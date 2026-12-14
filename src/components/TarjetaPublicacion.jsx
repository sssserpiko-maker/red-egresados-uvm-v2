import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import * as publicaciones from '../services/publicaciones.js';
import { mensajeError } from '../services/errores.js';
import Avatar from './Avatar.jsx';
import { fechaRelativa } from '../utils/formato.js';

export default function TarjetaPublicacion({ publicacion, onEliminada }) {
  const { usuario } = useAuth();
  const [p, setP] = useState(publicacion);
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState(publicacion.contenido);
  const [comentarios, setComentarios] = useState(null);
  const [nuevo, setNuevo] = useState('');
  const [error, setError] = useState('');

  const esMia = p.autorId === usuario.id;
  const { autor } = p;

  const intentar = async (fn) => {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(mensajeError(e));
    }
  };

  const alternarLike = () =>
    intentar(async () => {
      const meGusta = await publicaciones.alternarLike(p.id, usuario.id, p.meGusta);
      setP({ ...p, meGusta, totalLikes: p.totalLikes + (meGusta ? 1 : -1) });
    });

  const verComentarios = () =>
    intentar(async () => {
      setComentarios(comentarios ? null : await publicaciones.listarComentarios(p.id));
    });

  const comentar = (e) => {
    e.preventDefault();
    if (!nuevo.trim()) return;
    intentar(async () => {
      const c = await publicaciones.comentar(p.id, usuario, nuevo);
      setComentarios([...(comentarios || []), c]);
      setP({ ...p, totalComentarios: p.totalComentarios + 1 });
      setNuevo('');
    });
  };

  const borrarComentario = (c) =>
    intentar(async () => {
      await publicaciones.eliminarComentario(p.id, c.id);
      setComentarios(comentarios.filter((x) => x.id !== c.id));
      setP({ ...p, totalComentarios: p.totalComentarios - 1 });
    });

  const guardarEdicion = (e) => {
    e.preventDefault();
    intentar(async () => {
      await publicaciones.editar(p.id, borrador);
      setP({ ...p, contenido: borrador.trim(), editadoEn: new Date() });
      setEditando(false);
    });
  };

  const eliminar = () => {
    if (!confirm('¿Eliminar esta publicación?')) return;
    intentar(async () => {
      await publicaciones.eliminar(p.id);
      onEliminada?.(p.id);
    });
  };

  return (
    <article className="tarjeta">
      <header className="fila">
        <Avatar nombre={autor.nombre} url={autor.fotoUrl} />
        <div className="crece">
          {autor.rol === 'EGRESADO' ? (
            <Link to={`/perfil/${autor.id}`} className="negrita">{autor.nombre}</Link>
          ) : (
            <span className="negrita">{autor.nombre}</span>
          )}
          <div className="tenue">
            {autor.subtitulo} · {fechaRelativa(p.creadoEn)}{p.editadoEn && ' · editado'}
          </div>
        </div>
        {esMia && !editando && (
          <>
            <button className="btn btn-texto btn-chico" onClick={() => setEditando(true)}>Editar</button>
            <button className="btn btn-texto btn-chico" onClick={eliminar}>Eliminar</button>
          </>
        )}
      </header>

      {editando ? (
        <form className="formulario" onSubmit={guardarEdicion}>
          <textarea rows={3} value={borrador} onChange={(e) => setBorrador(e.target.value)} maxLength={3000} />
          <div className="fila">
            <button className="btn btn-primario btn-chico" disabled={!borrador.trim()}>Guardar</button>
            <button type="button" className="btn btn-texto btn-chico" onClick={() => { setEditando(false); setBorrador(p.contenido); }}>Cancelar</button>
          </div>
        </form>
      ) : (
        <p className="texto-publicacion">{p.contenido}</p>
      )}

      <div className="fila acciones-publicacion">
        <button className={`btn btn-texto ${p.meGusta ? 'activo' : ''}`} onClick={alternarLike}>
          👍 {p.totalLikes}
        </button>
        <button className="btn btn-texto" onClick={verComentarios}>
          💬 {p.totalComentarios}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {comentarios && (
        <section className="comentarios">
          {comentarios.map((c) => (
            <div key={c.id} className="comentario fila">
              <span className="crece">
                <span className="negrita">{c.autor.nombre}</span> {c.contenido}
              </span>
              {(c.autorId === usuario.id || esMia) && (
                <button className="btn btn-texto btn-chico" onClick={() => borrarComentario(c)} aria-label="Eliminar comentario">✕</button>
              )}
            </div>
          ))}
          <form onSubmit={comentar} className="fila">
            <input className="crece" value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder="Escribe un comentario" maxLength={1000} />
            <button className="btn btn-primario btn-chico">Enviar</button>
          </form>
        </section>
      )}
    </article>
  );
}
