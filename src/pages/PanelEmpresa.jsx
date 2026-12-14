import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDatos } from '../services/useDatos.js';
import * as vacantes from '../services/vacantes.js';
import { actualizarPerfil } from '../services/usuarios.js';
import { redactarVacante } from '../services/ia.js';
import { mensajeError } from '../services/errores.js';
import { etiqueta } from '../utils/formato.js';

const VACANTE_VACIA = {
  titulo: '', descripcion: '', modalidad: 'PRESENCIAL', tipo: 'TIEMPO_COMPLETO',
  ubicacion: '', carreraObjetivo: '', salarioMin: '', salarioMax: '',
};

export default function PanelEmpresa() {
  const { usuario } = useAuth();
  const lista = useDatos(() => vacantes.listarMias(usuario.id), [usuario.id]);
  const [empresa, setEmpresa] = useState(() => ({
    nombre: usuario.nombre,
    apellidos: usuario.apellidos,
    sector: usuario.sector,
    sitioWeb: usuario.sitioWeb || '',
    descripcion: usuario.descripcion,
    logoUrl: usuario.logoUrl || '',
  }));
  const [vacante, setVacante] = useState(VACANTE_VACIA);
  const [editandoId, setEditandoId] = useState(null);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [generando, setGenerando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  const intentar = async (fn, ok) => {
    setError('');
    setMensaje('');
    try {
      await fn();
      if (ok) setMensaje(ok);
    } catch (e) {
      setError(mensajeError(e));
    }
  };

  const campoE = (n) => ({ value: empresa[n], onChange: (e) => setEmpresa({ ...empresa, [n]: e.target.value }) });
  const campoV = (n) => ({ value: vacante[n], onChange: (e) => setVacante({ ...vacante, [n]: e.target.value }) });

  // UPDATE del perfil de empresa (el nombre de la empresa no cambia: va copiado en sus vacantes)
  const guardarEmpresa = (e) => {
    e.preventDefault();
    intentar(
      () =>
        actualizarPerfil(usuario.id, {
          nombre: empresa.nombre.trim(),
          apellidos: empresa.apellidos.trim(),
          sector: empresa.sector.trim(),
          descripcion: empresa.descripcion.trim(),
          sitioWeb: empresa.sitioWeb.trim() || null,
          logoUrl: empresa.logoUrl.trim() || null,
        }),
      'Datos de la empresa guardados'
    );
  };

  const cerrarFormulario = () => {
    setVacante(VACANTE_VACIA);
    setEditandoId(null);
    setMostrarForm(false);
  };

  // CREATE / UPDATE de vacante
  const guardarVacante = (e) => {
    e.preventDefault();
    intentar(async () => {
      if (editandoId) await vacantes.actualizar(editandoId, vacante);
      else await vacantes.crear(usuario, vacante);
      cerrarFormulario();
      await lista.recargar();
    }, editandoId ? 'Vacante actualizada' : 'Vacante publicada');
  };

  const editar = (v) => {
    setEditandoId(v.id);
    setVacante({
      titulo: v.titulo, descripcion: v.descripcion, modalidad: v.modalidad, tipo: v.tipo,
      ubicacion: v.ubicacion, carreraObjetivo: v.carreraObjetivo,
      salarioMin: v.salarioMin ?? '', salarioMax: v.salarioMax ?? '',
    });
    setMostrarForm(true);
  };

  const alternarActiva = (v) =>
    intentar(async () => {
      await vacantes.cambiarActiva(v.id, !v.activa);
      await lista.recargar();
    });

  // DELETE de vacante
  const eliminar = (v) => {
    if (!confirm(`¿Eliminar "${v.titulo}"? Esta acción no se puede deshacer.`)) return;
    intentar(async () => {
      await vacantes.eliminar(v.id);
      await lista.recargar();
    }, 'Vacante eliminada');
  };

  // Google IA: Gemini redacta la descripción
  const redactarConIA = async () => {
    if (vacante.titulo.trim().length < 4) {
      setError('Escribe primero el título del puesto');
      return;
    }
    setGenerando(true);
    await intentar(async () => {
      const descripcion = await redactarVacante(vacante);
      setVacante((v) => ({ ...v, descripcion }));
    }, 'Descripción generada con Gemini. Revísala antes de publicar.');
    setGenerando(false);
  };

  return (
    <div className="columna">
      {mensaje && <p className="exito">{mensaje}</p>}
      {error && <p className="error">{error}</p>}

      <section className="tarjeta">
        <div className="fila">
          <h1 className="crece">{usuario.nombreEmpresa}</h1>
          <button className="btn btn-primario btn-chico" onClick={() => (mostrarForm ? cerrarFormulario() : setMostrarForm(true))}>
            {mostrarForm ? 'Cancelar' : 'Nueva vacante'}
          </button>
        </div>

        {mostrarForm && (
          <form className="formulario" onSubmit={guardarVacante}>
            <h2>{editandoId ? 'Editar vacante' : 'Nueva vacante'}</h2>
            <label>Título<input required minLength={4} maxLength={120} {...campoV('titulo')} /></label>
            <div className="fila">
              <label className="crece">Modalidad
                <select {...campoV('modalidad')}>
                  <option value="PRESENCIAL">Presencial</option>
                  <option value="REMOTO">Remoto</option>
                  <option value="HIBRIDO">Híbrido</option>
                </select>
              </label>
              <label className="crece">Tipo
                <select {...campoV('tipo')}>
                  <option value="TIEMPO_COMPLETO">Tiempo completo</option>
                  <option value="MEDIO_TIEMPO">Medio tiempo</option>
                  <option value="PRACTICAS">Prácticas</option>
                </select>
              </label>
            </div>
            <label>Ubicación<input maxLength={100} {...campoV('ubicacion')} /></label>
            <label>Carrera objetivo<input maxLength={100} {...campoV('carreraObjetivo')} /></label>
            <label>Descripción (mínimo 20 caracteres)<textarea required minLength={20} maxLength={5000} rows={6} {...campoV('descripcion')} /></label>
            <button type="button" className="btn btn-secundario" onClick={redactarConIA} disabled={generando}>
              {generando ? 'Generando…' : '✨ Redactar descripción con IA'}
            </button>
            <div className="fila">
              <label className="crece">Salario mín. (MXN)<input type="number" min={0} {...campoV('salarioMin')} /></label>
              <label className="crece">Salario máx. (MXN)<input type="number" min={0} {...campoV('salarioMax')} /></label>
            </div>
            <button className="btn btn-primario">{editandoId ? 'Guardar cambios' : 'Publicar vacante'}</button>
          </form>
        )}

        <h2>Mis vacantes</h2>
        {lista.error && <p className="error">{lista.error}</p>}
        {lista.datos?.length === 0 && <p className="tenue">Aún no publicas vacantes.</p>}
        {lista.datos?.map((v) => (
          <div key={v.id} className="persona">
            <Link to={`/empresa/vacantes/${v.id}`} className="negrita">{v.titulo}</Link>
            <div className="tenue">
              {etiqueta(v.modalidad)} · {v.totalPostulantes} postulantes · {v.activa ? 'Activa' : 'Cerrada'}
            </div>
            <div className="fila">
              <button className="btn btn-texto btn-chico" onClick={() => editar(v)}>Editar</button>
              <button className="btn btn-texto btn-chico" onClick={() => alternarActiva(v)}>{v.activa ? 'Cerrar' : 'Reabrir'}</button>
              <button className="btn btn-texto btn-chico" onClick={() => eliminar(v)}>Eliminar</button>
            </div>
          </div>
        ))}
      </section>

      <form className="tarjeta formulario" onSubmit={guardarEmpresa}>
        <h2>Datos de la empresa</h2>
        <label>Nombre del contacto<input required minLength={2} maxLength={60} {...campoE('nombre')} /></label>
        <label>Apellidos del contacto<input maxLength={80} {...campoE('apellidos')} /></label>
        <label>Sector<input maxLength={80} {...campoE('sector')} /></label>
        <label>Sitio web<input type="url" pattern="https://.*" placeholder="https://…" {...campoE('sitioWeb')} /></label>
        <label>URL del logo<input type="url" pattern="https://.*" placeholder="https://…" {...campoE('logoUrl')} /></label>
        <label>Descripción<textarea rows={3} maxLength={2000} {...campoE('descripcion')} /></label>
        <button className="btn btn-secundario">Guardar</button>
      </form>
    </div>
  );
}
