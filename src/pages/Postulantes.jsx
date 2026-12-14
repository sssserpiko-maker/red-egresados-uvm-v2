import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDatos } from '../services/useDatos.js';
import * as vacantes from '../services/vacantes.js';
import * as postulaciones from '../services/postulaciones.js';
import { mensajeError } from '../services/errores.js';
import Avatar from '../components/Avatar.jsx';
import { fechaRelativa } from '../utils/formato.js';

const ESTADOS = [
  ['ENVIADA', 'Enviada'],
  ['EN_REVISION', 'En revisión'],
  ['ACEPTADA', 'Aceptada'],
  ['RECHAZADA', 'Rechazada'],
];

export default function Postulantes() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const { datos, error, cargando, setDatos } = useDatos(async () => {
    const [vacante, lista] = await Promise.all([vacantes.obtener(id), postulaciones.listarPorVacante(id, usuario.id)]);
    return { vacante, lista };
  }, [id, usuario.id]);
  const [errorEstado, setErrorEstado] = useState('');

  const cambiarEstado = async (postulacionId, estado) => {
    setErrorEstado('');
    try {
      await postulaciones.cambiarEstado(postulacionId, estado);
      setDatos({ ...datos, lista: datos.lista.map((p) => (p.id === postulacionId ? { ...p, estado } : p)) });
    } catch (e) {
      setErrorEstado(mensajeError(e));
    }
  };

  return (
    <div className="columna">
      <Link to="/empresa" className="tenue">← Mis vacantes</Link>
      <h1>Postulantes{datos && `: ${datos.vacante.titulo}`}</h1>
      {(error || errorEstado) && <p className="error">{error || errorEstado}</p>}
      {cargando && <p className="tenue">Cargando…</p>}
      {datos?.lista.length === 0 && <p className="tenue">Nadie se ha postulado todavía.</p>}

      {datos?.lista.map((p) => {
        const c = p.candidato;
        return (
          <article key={p.id} className="tarjeta">
            <div className="fila">
              <Avatar nombre={c.nombre} apellidos={c.apellidos} url={c.fotoUrl} />
              <div className="crece">
                <Link to={`/perfil/${p.usuarioId}`} className="negrita">{c.nombre} {c.apellidos}</Link>
                <div className="tenue">{c.carrera} · Gen. {c.generacion}</div>
                <div className="tenue">{c.email} · {fechaRelativa(p.creadoEn)}</div>
              </div>
            </div>
            {p.mensaje && <p className="texto-publicacion">“{p.mensaje}”</p>}
            <div className="fila">
              {c.cvUrl && (
                <a className="btn btn-secundario btn-chico" href={c.cvUrl} target="_blank" rel="noreferrer">Ver CV</a>
              )}
              <select className="crece" value={p.estado} onChange={(e) => cambiarEstado(p.id, e.target.value)} aria-label="Estado de la postulación">
                {ESTADOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </div>
          </article>
        );
      })}
    </div>
  );
}
