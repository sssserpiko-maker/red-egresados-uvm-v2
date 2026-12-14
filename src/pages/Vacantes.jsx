import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDatos } from '../services/useDatos.js';
import * as vacantes from '../services/vacantes.js';
import { etiqueta, fechaRelativa } from '../utils/formato.js';

function TarjetaVacante({ v }) {
  return (
    <Link to={`/vacantes/${v.id}`} className="tarjeta tarjeta-enlace">
      <div className="negrita">{v.titulo}</div>
      <div>{v.empresaNombre}</div>
      <div className="chips">
        <span className="chip">{etiqueta(v.modalidad)}</span>
        <span className="chip">{etiqueta(v.tipo)}</span>
        {v.ubicacion && <span className="chip">{v.ubicacion}</span>}
      </div>
      <div className="tenue">Publicada {fechaRelativa(v.creadoEn)}</div>
    </Link>
  );
}

export default function Vacantes() {
  const [filtros, setFiltros] = useState({ q: '', modalidad: '', tipo: '' });
  const [busqueda, setBusqueda] = useState(filtros);
  const { datos, error, cargando } = useDatos(() => vacantes.listar(busqueda), [busqueda]);

  return (
    <div className="columna">
      <form className="tarjeta formulario" onSubmit={(e) => { e.preventDefault(); setBusqueda({ ...filtros }); }}>
        <h1>Bolsa de trabajo</h1>
        <input placeholder="Puesto, empresa o carrera" value={filtros.q} onChange={(e) => setFiltros({ ...filtros, q: e.target.value })} />
        <div className="fila">
          <select className="crece" value={filtros.modalidad} onChange={(e) => setFiltros({ ...filtros, modalidad: e.target.value })}>
            <option value="">Cualquier modalidad</option>
            <option value="PRESENCIAL">Presencial</option>
            <option value="REMOTO">Remoto</option>
            <option value="HIBRIDO">Híbrido</option>
          </select>
          <select className="crece" value={filtros.tipo} onChange={(e) => setFiltros({ ...filtros, tipo: e.target.value })}>
            <option value="">Cualquier tipo</option>
            <option value="TIEMPO_COMPLETO">Tiempo completo</option>
            <option value="MEDIO_TIEMPO">Medio tiempo</option>
            <option value="PRACTICAS">Prácticas</option>
          </select>
        </div>
        <button className="btn btn-secundario">Buscar</button>
      </form>

      {error && <p className="error">{error}</p>}
      {cargando && <p className="tenue">Cargando…</p>}
      {datos?.length === 0 && <p className="tenue centrado-texto">No hay vacantes con esos filtros.</p>}
      {datos?.map((v) => <TarjetaVacante key={v.id} v={v} />)}
    </div>
  );
}
