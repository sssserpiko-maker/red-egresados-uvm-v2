import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { mensajeError } from '../services/errores.js';

export default function Login() {
  const { iniciarSesion } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await iniciarSesion(form.email, form.password);
      // Al cambiar la sesión, App redirige al inicio
    } catch (err) {
      setError(mensajeError(err));
      setEnviando(false);
    }
  };

  return (
    <div className="pantalla-acceso">
      <form className="tarjeta formulario" onSubmit={enviar}>
        <h1>Red Egresados UVM</h1>
        <p className="tenue">Conecta con tu generación y encuentra tu primer empleo.</p>

        <label>
          Correo
          <input type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label>
          Contraseña
          <input type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>

        {error && <p className="error">{error}</p>}
        <button className="btn btn-primario" disabled={enviando}>{enviando ? 'Entrando…' : 'Iniciar sesión'}</button>
        <p className="tenue centrado-texto">
          ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
        </p>
      </form>
    </div>
  );
}
