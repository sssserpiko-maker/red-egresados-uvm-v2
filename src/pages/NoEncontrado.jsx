import { Link } from 'react-router-dom';

export default function NoEncontrado() {
  return (
    <div className="columna centrado-texto">
      <h1>Página no encontrada</h1>
      <Link to="/" className="btn btn-primario">Volver al inicio</Link>
    </div>
  );
}
