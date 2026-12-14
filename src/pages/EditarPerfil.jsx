import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useDatos } from '../services/useDatos.js';
import * as usuarios from '../services/usuarios.js';
import { mejorarPerfil } from '../services/ia.js';
import { mensajeError } from '../services/errores.js';
import { fechaCorta } from '../utils/formato.js';

const EXP_VACIA = { puesto: '', empresa: '', fechaInicio: '', fechaFin: '', descripcion: '' };

const desdeUsuario = (u) => ({
  nombre: u.nombre,
  apellidos: u.apellidos,
  titular: u.titular,
  acercaDe: u.acercaDe,
  carrera: u.carrera,
  campus: u.campus,
  generacion: u.generacion,
  ubicacion: u.ubicacion,
  fotoUrl: u.fotoUrl || '',
  cvUrl: u.cvUrl || '',
  buscandoEmpleo: u.buscandoEmpleo,
  habilidades: u.habilidades.join(', '),
});

export default function EditarPerfil() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => desdeUsuario(usuario));
  const experiencias = useDatos(() => usuarios.listarExperiencias(usuario.id), [usuario.id]);
  const [exp, setExp] = useState(EXP_VACIA);
  const [editandoExp, setEditandoExp] = useState(null); // id de la experiencia en edición
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [generando, setGenerando] = useState(false);

  const campo = (n) => ({ value: form[n], onChange: (e) => setForm({ ...form, [n]: e.target.value }) });
  const campoExp = (n) => ({ value: exp[n], onChange: (e) => setExp({ ...exp, [n]: e.target.value }) });
  const habilidadesLista = () =>
    [...new Set(form.habilidades.split(',').map((h) => h.trim().toLowerCase()).filter(Boolean))].slice(0, 30);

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

  // UPDATE del perfil
  const guardar = (e) => {
    e.preventDefault();
    intentar(
      () =>
        usuarios.actualizarPerfil(usuario.id, {
          nombre: form.nombre.trim(),
          apellidos: form.apellidos.trim(),
          titular: form.titular.trim(),
          acercaDe: form.acercaDe.trim(),
          carrera: form.carrera.trim(),
          campus: form.campus.trim(),
          generacion: Number(form.generacion),
          ubicacion: form.ubicacion.trim(),
          fotoUrl: form.fotoUrl.trim() || null,
          cvUrl: form.cvUrl.trim() || null,
          buscandoEmpleo: form.buscandoEmpleo,
          habilidades: habilidadesLista(),
        }),
      'Perfil guardado'
    );
  };

  // Google IA: Gemini sugiere titular y "Acerca de"
  const sugerirConIA = async () => {
    setGenerando(true);
    await intentar(async () => {
      const r = await mejorarPerfil({ ...form, habilidades: habilidadesLista() }, experiencias.datos || []);
      setForm((f) => ({ ...f, titular: r.titular, acercaDe: r.acercaDe }));
    }, 'Sugerencia generada con Gemini. Revísala y pulsa Guardar.');
    setGenerando(false);
  };

  // CREATE / UPDATE de experiencia
  const guardarExperiencia = (e) => {
    e.preventDefault();
    if (exp.fechaFin && exp.fechaFin < exp.fechaInicio) {
      setError('La fecha de fin debe ser posterior al inicio');
      return;
    }
    intentar(async () => {
      if (editandoExp) await usuarios.editarExperiencia(usuario.id, editandoExp, exp);
      else await usuarios.agregarExperiencia(usuario.id, exp);
      setExp(EXP_VACIA);
      setEditandoExp(null);
      await experiencias.recargar();
    });
  };

  const empezarEdicion = (x) => {
    setEditandoExp(x.id);
    setExp({ puesto: x.puesto, empresa: x.empresa, fechaInicio: x.fechaInicio, fechaFin: x.fechaFin || '', descripcion: x.descripcion });
  };

  // DELETE de experiencia
  const eliminarExperiencia = (id) => {
    if (!confirm('¿Eliminar esta experiencia?')) return;
    intentar(async () => {
      await usuarios.eliminarExperiencia(usuario.id, id);
      await experiencias.recargar();
    });
  };

  return (
    <div className="columna">
      <form className="tarjeta formulario" onSubmit={guardar}>
        <h1>Editar perfil</h1>
        {!usuario.emailVerificado && (
          <p className="aviso">Te enviamos un correo para verificar tu cuenta. Revisa tu bandeja de entrada.</p>
        )}
        <label>Nombre<input required minLength={2} maxLength={60} {...campo('nombre')} /></label>
        <label>Apellidos<input required maxLength={80} {...campo('apellidos')} /></label>
        <label>Titular<input maxLength={120} placeholder="Ej. Ingeniero de software junior" {...campo('titular')} /></label>
        <label>Acerca de<textarea rows={5} maxLength={2000} {...campo('acercaDe')} /></label>
        <button type="button" className="btn btn-secundario" onClick={sugerirConIA} disabled={generando}>
          {generando ? 'Generando…' : '✨ Mejorar titular y descripción con IA'}
        </button>
        <label>Carrera<input required maxLength={100} {...campo('carrera')} /></label>
        <label>Campus<input required maxLength={60} {...campo('campus')} /></label>
        <label>Año de egreso<input type="number" required min={1960} max={2100} {...campo('generacion')} /></label>
        <label>Ubicación<input maxLength={100} placeholder="Ciudad, estado" {...campo('ubicacion')} /></label>
        <label>URL de foto<input type="url" pattern="https://.*" placeholder="https://…" {...campo('fotoUrl')} /></label>
        <label>URL de CV (Drive, PDF público…)<input type="url" pattern="https://.*" placeholder="https://…" {...campo('cvUrl')} /></label>
        <label>Habilidades (separadas por coma)<input placeholder="react, sql, inglés" {...campo('habilidades')} /></label>
        <label className="fila">
          <input type="checkbox" checked={form.buscandoEmpleo} onChange={(e) => setForm({ ...form, buscandoEmpleo: e.target.checked })} />
          Estoy buscando empleo
        </label>
        {mensaje && <p className="exito">{mensaje}</p>}
        {error && <p className="error">{error}</p>}
        <div className="fila">
          <button className="btn btn-primario">Guardar</button>
          <button type="button" className="btn btn-secundario" onClick={() => navigate(`/perfil/${usuario.id}`)}>Ver mi perfil</button>
        </div>
      </form>

      <section className="tarjeta">
        <h2>Experiencia</h2>
        {experiencias.datos?.map((x) => (
          <div key={x.id} className="fila experiencia">
            <div className="crece">
              <div className="negrita">{x.puesto} · {x.empresa}</div>
              <div className="tenue">{fechaCorta(x.fechaInicio)} – {x.fechaFin ? fechaCorta(x.fechaFin) : 'Actual'}</div>
            </div>
            <button className="btn btn-texto btn-chico" onClick={() => empezarEdicion(x)}>Editar</button>
            <button className="btn btn-texto btn-chico" onClick={() => eliminarExperiencia(x.id)}>Eliminar</button>
          </div>
        ))}

        <form className="formulario" onSubmit={guardarExperiencia}>
          <h3>{editandoExp ? 'Editar experiencia' : 'Agregar experiencia'}</h3>
          <label>Puesto<input required minLength={2} maxLength={100} {...campoExp('puesto')} /></label>
          <label>Empresa<input required minLength={2} maxLength={100} {...campoExp('empresa')} /></label>
          <div className="fila">
            <label className="crece">Inicio<input type="date" required {...campoExp('fechaInicio')} /></label>
            <label className="crece">Fin (vacío = actual)<input type="date" {...campoExp('fechaFin')} /></label>
          </div>
          <label>Descripción<textarea rows={2} maxLength={1000} {...campoExp('descripcion')} /></label>
          <div className="fila">
            <button className="btn btn-secundario">{editandoExp ? 'Guardar cambios' : 'Agregar'}</button>
            {editandoExp && (
              <button type="button" className="btn btn-texto" onClick={() => { setEditandoExp(null); setExp(EXP_VACIA); }}>Cancelar</button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
