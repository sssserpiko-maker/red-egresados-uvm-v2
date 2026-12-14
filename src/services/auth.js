import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  deleteUser,
} from 'firebase/auth';
import { doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { auth, db, DOMINIO_INSTITUCIONAL } from './firebase.js';

export const iniciarSesion = (email, password) => signInWithEmailAndPassword(auth, email.trim(), password);

export const cerrarSesion = () => signOut(auth);

// CREATE de usuario: cuenta en Authentication + documento en Firestore
export async function registrar(datos) {
  const email = datos.email.trim().toLowerCase();
  if (datos.rol === 'EGRESADO' && !email.endsWith(`@${DOMINIO_INSTITUCIONAL}`)) {
    throw new Error(`Usa tu correo institucional (@${DOMINIO_INSTITUCIONAL})`);
  }
  if (datos.password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres');

  const { user } = await createUserWithEmailAndPassword(auth, email, datos.password);

  const base = {
    rol: datos.rol,
    nombre: datos.nombre.trim(),
    apellidos: datos.apellidos.trim(),
    creadoEn: serverTimestamp(),
  };

  const perfil =
    datos.rol === 'EGRESADO'
      ? {
          ...base,
          matricula: datos.matricula.trim(),
          carrera: datos.carrera.trim(),
          campus: datos.campus.trim(),
          generacion: Number(datos.generacion),
          titular: '',
          acercaDe: '',
          ubicacion: '',
          fotoUrl: null,
          cvUrl: null,
          buscandoEmpleo: true,
          habilidades: [],
        }
      : {
          ...base,
          nombreEmpresa: datos.nombreEmpresa.trim(),
          sector: datos.sector.trim(),
          descripcion: '',
          sitioWeb: null,
          logoUrl: null,
        };

  // Escritura atómica: si la matrícula ya existe, falla todo
  const lote = writeBatch(db);
  lote.set(doc(db, 'usuarios', user.uid), perfil);
  if (datos.rol === 'EGRESADO') lote.set(doc(db, 'matriculas', perfil.matricula), { uid: user.uid });

  try {
    await lote.commit();
  } catch (e) {
    // Revertir la cuenta de Auth para no dejar usuarios sin perfil
    await deleteUser(user).catch(() => {});
    if (e.code === 'permission-denied' && datos.rol === 'EGRESADO') {
      throw new Error('Esa matrícula ya está registrada o los datos no son válidos');
    }
    throw e;
  }

  sendEmailVerification(user).catch(() => {});
}
