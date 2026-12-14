import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import * as publicaciones from '../services/publicaciones.js';
import { mensajeError } from '../services/errores.js';
import TarjetaPublicacion from '../components/TarjetaPublicacion.jsx';

export default function Feed() {
  const { usuario } = useAuth();
  const [lista, setLista] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hayMas, setHayMas] = useState(false);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  const cargar = async (desde = null) => {
    setCargando(true);
    try {
      const r = await publicaciones.feed(usuario.id, desde);
      setLista((prev) => (desde ? [...prev, ...r.publicaciones] : r.publicaciones));
      setCursor(r.cursor);
      setHayMas(r.hayMas);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const publicar = async (e) => {
    e.preventDefault();
    if (!texto.trim()) return;
    setError('');
    try {
      const nueva = await publicaciones.crear(usuario, texto);
      setLista([nueva, ...lista]);
      setTexto('');
    } catch (err) {
      setError(mensajeError(err));
    }
  };

  return (
    <div className="columna">
      <form className="tarjeta formulario" onSubmit={publicar}>
        <textarea rows={3} maxLength={3000} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Comparte un logro, una pregunta o una oportunidad…" />
        <button className="btn btn-primario" disabled={!texto.trim()}>Publicar</button>
      </form>

      {error && <p className="error">{error}</p>}

      {lista.map((p) => (
        <TarjetaPublicacion key={p.id} publicacion={p} onEliminada={(id) => setLista((l) => l.filter((x) => x.id !== id))} />
      ))}

      {!cargando && lista.length === 0 && <p className="tenue centrado-texto">Aún no hay publicaciones. ¡Sé el primero!</p>}
      {cargando && <p className="tenue centrado-texto">Cargando…</p>}
      {hayMas && !cargando && (
        <button className="btn btn-secundario" onClick={() => cargar(cursor)}>Ver más</button>
      )}
    </div>
  );
}
