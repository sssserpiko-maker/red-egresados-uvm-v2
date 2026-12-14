import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../services/firebase.js';
import * as authService from '../services/auth.js';
import { mensajeError } from '../services/errores.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [cuenta, setCuenta] = useState(undefined); // undefined = aún no se sabe
  const [perfil, setPerfil] = useState(null);
  const [errorRegistro, setErrorRegistro] = useState('');

  // Escucha la sesión de Firebase Authentication
  useEffect(() => onAuthStateChanged(auth, setCuenta), []);

  // Escucha en tiempo real el documento del usuario en Firestore
  useEffect(() => {
    if (!cuenta) {
      setPerfil(null);
      return undefined;
    }
    return onSnapshot(
      doc(db, 'usuarios', cuenta.uid),
      (snap) => setPerfil(snap.exists() ? { id: snap.id, ...snap.data() } : null),
      () => setPerfil(null)
    );
  }, [cuenta]);

  const usuario = cuenta && perfil ? { ...perfil, email: cuenta.email, emailVerificado: cuenta.emailVerified } : null;

  const valor = {
    usuario,
    cargando: cuenta === undefined,
    // Hay sesión pero el perfil aún no llega (justo después de registrarse)
    preparando: !!cuenta && !perfil,
    iniciarSesion: authService.iniciarSesion,
    // El error se guarda aquí porque la pantalla de registro se desmonta mientras se crea la cuenta
    errorRegistro,
    registrarse: async (datos) => {
      setErrorRegistro('');
      try {
        await authService.registrar(datos);
      } catch (e) {
        setErrorRegistro(mensajeError(e));
        throw e;
      }
    },
    cerrarSesion: authService.cerrarSesion,
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
