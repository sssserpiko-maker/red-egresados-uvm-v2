import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDatos } from '../services/useDatos.js';
import * as vacantes from '../services/vacantes.js';
import * as postulaciones from '../services/postulaciones.js';
import { mensajeError } from '../services/errores.js';
import { etiqueta, fechaRelativa } from '../utils/formato.js';

const pesos = (n) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

export default function VacanteDetalle() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const [mensaje, setMensaje] = useState('');
  const [errorPost, setErrorPost] = useState('');

  const { datos, error, cargando, recargar } = useDatos(async () => {
    const v = await vacantes.obtener(id);
    const mia = usuario.rol === 'EGRESADO' ? await postulaciones.obtenerMia(id, usuario.id) : null;
    return { v, mia };
  }, [id, usuario.id]);

  if (cargando && !datos) return <p className="tenue">Cargando…</p>;
  if (error) return <p className="error">{error}</p>;
  const { v, mia } = datos;

  const intentar = async (fn) => {
    setErrorPost('');
    try {
      await fn();
      await recargar();
    } catch (e) {
      setErrorPost(mensajeError(e));
    }
  };

  const postularme = (e) => {
    e.preventDefault();
    intentar(() => postulaciones.crear(usuario, usuario.email, v, mensaje));
  };

  const retirar = () => {
    if (confirm('¿Retirar tu postulación?')) intentar(() => postulaciones.retirar(mia.id));
  };

  const salario =
    v.salarioMin && v.salarioMax ? `${pesos(v.salarioMin)} – ${pesos(v.salarioMax)}` : v.salarioMin ? `Desde ${pesos(v.salarioMin)}` : null;

  return (
    <div className="columna">
      <article className="tarjeta">
        <h1>{v.titulo}</h1>
        <p className="negrita">{v.empresaNombre}</p>
        <div className="chips">
          <span className="chip">{etiqueta(v.modalidad)}</span>
          <span className="chip">{etiqueta(v.tipo)}</span>
          {v.ubicacion && <span className="chip">{v.ubicacion}</span>}
          {v.carreraObjetivo && <span className="chip">{v.carreraObjetivo}</span>}
        </div>
        {salario && <p>{salario} mensuales</p>}
        <p className="tenue">Publicada {fechaRelativa(v.creadoEn)}{!v.activa && ' · Cerrada'}</p>
        <p className="texto-publicacion">{v.descripcion}</p>
      </article>

      {usuario.rol === 'EGRESADO' && (
        <section className="tarjeta">
          {mia ? (
            <div className="fila">
              <p className="crece">
                Ya te postulaste. Estado: <span className={`chip estado-${mia.estado.toLowerCase()}`}>{etiqueta(mia.estado)}</span>
              </p>
              <button className="btn btn-texto btn-chico" onClick={retirar}>Retirar</button>
            </div>
          ) : v.activa ? (
            <form className="formulario" onSubmit={postularme}>
              <h2>Postularme</h2>
              <textarea rows={3} maxLength={1000} placeholder="Mensaje para el reclutador (opcional)" value={mensaje} onChange={(e) => setMensaje(e.target.value)} />
              <p className="tenue">La empresa verá tu nombre, carrera, correo y el enlace a tu CV.</p>
              <button className="btn btn-primario">Enviar postulación</button>
            </form>
          ) : (
            <p className="tenue">Esta vacante ya no recibe postulaciones.</p>
          )}
          {errorPost && <p className="error">{errorPost}</p>}
        </section>
      )}
    </div>
  );
}
