import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDatos } from '../services/useDatos.js';
import * as postulaciones from '../services/postulaciones.js';
import { etiqueta, fechaRelativa } from '../utils/formato.js';

export default function MisPostulaciones() {
  const { usuario } = useAuth();
  const { datos, error, cargando } = useDatos(() => postulaciones.listarMias(usuario.id), [usuario.id]);

  return (
    <div className="columna">
      <h1>Mis postulaciones</h1>
      {error && <p className="error">{error}</p>}
      {cargando && <p className="tenue">Cargando…</p>}
      {datos?.length === 0 && (
        <p className="tenue">
          Aún no te postulas a ninguna vacante. <Link to="/vacantes">Ver empleos</Link>
        </p>
      )}
      {datos?.map((p) => (
        <Link key={p.id} to={`/vacantes/${p.vacanteId}`} className="tarjeta tarjeta-enlace">
          <div className="fila">
            <div className="crece">
              <div className="negrita">{p.vacanteTitulo}</div>
              <div>{p.empresaNombre}</div>
              <div className="tenue">Enviada {fechaRelativa(p.creadoEn)}</div>
            </div>
            <span className={`chip estado-${p.estado.toLowerCase()}`}>{etiqueta(p.estado)}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
