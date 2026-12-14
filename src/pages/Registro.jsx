import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const INICIAL = {
  nombre: '', apellidos: '', email: '', password: '',
  matricula: '', carrera: '', campus: '', generacion: new Date().getFullYear(),
  nombreEmpresa: '', sector: '',
};

export default function Registro() {
  const { registrarse, errorRegistro } = useAuth();
  const [rol, setRol] = useState('EGRESADO');
  const [form, setForm] = useState(INICIAL);
  const [enviando, setEnviando] = useState(false);

  const campo = (nombre) => ({
    value: form[nombre],
    onChange: (e) => setForm({ ...form, [nombre]: e.target.value }),
  });

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      await registrarse({ ...form, rol });
      // Al crearse el perfil, App redirige al inicio
    } catch {
      setEnviando(false); // el mensaje lo muestra errorRegistro
    }
  };

  return (
    <div className="pantalla-acceso">
      <form className="tarjeta formulario" onSubmit={enviar}>
        <h1>Crear cuenta</h1>

        <div className="selector-rol" role="radiogroup" aria-label="Tipo de cuenta">
          {[
            ['EGRESADO', 'Soy egresado'],
            ['EMPRESA', 'Soy empresa'],
          ].map(([valor, texto]) => (
            <button type="button" key={valor} role="radio" aria-checked={rol === valor} className={`btn ${rol === valor ? 'btn-primario' : 'btn-secundario'}`} onClick={() => setRol(valor)}>
              {texto}
            </button>
          ))}
        </div>

        <label>Nombre<input required minLength={2} maxLength={60} {...campo('nombre')} /></label>
        <label>Apellidos<input required={rol === 'EGRESADO'} maxLength={80} {...campo('apellidos')} /></label>
        <label>
          {rol === 'EGRESADO' ? 'Correo institucional' : 'Correo de contacto'}
          <input type="email" required autoComplete="email" {...campo('email')} />
        </label>
        <label>Contraseña (mínimo 8 caracteres)<input type="password" required minLength={8} autoComplete="new-password" {...campo('password')} /></label>

        {rol === 'EGRESADO' ? (
          <>
            <label>Matrícula<input required minLength={4} maxLength={20} {...campo('matricula')} /></label>
            <label>Carrera<input required minLength={2} maxLength={100} {...campo('carrera')} /></label>
            <label>Campus<input required minLength={2} maxLength={60} {...campo('campus')} /></label>
            <label>Año de egreso<input type="number" required min={1960} max={2100} {...campo('generacion')} /></label>
          </>
        ) : (
          <>
            <label>Nombre de la empresa<input required minLength={2} maxLength={100} {...campo('nombreEmpresa')} /></label>
            <label>Sector<input maxLength={80} {...campo('sector')} /></label>
          </>
        )}

        {errorRegistro && <p className="error">{errorRegistro}</p>}
        <button className="btn btn-primario" disabled={enviando}>{enviando ? 'Creando…' : 'Crear cuenta'}</button>
        <p className="tenue centrado-texto">
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </form>
    </div>
  );
}
