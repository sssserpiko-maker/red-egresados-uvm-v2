// Colección "postulaciones": id = "<vacanteId>_<uidEgresado>"
import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where, serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase.js';
import { aFecha } from './errores.js';

const col = collection(db, 'postulaciones');
const conId = (d) => ({ id: d.id, ...d.data() });

// CREATE: el egresado se postula. Se guarda una copia de sus datos para la empresa.
export async function crear(usuario, email, vacante, mensaje) {
  await setDoc(doc(col, `${vacante.id}_${usuario.id}`), {
    vacanteId: vacante.id,
    empresaId: vacante.empresaId,
    usuarioId: usuario.id,
    vacanteTitulo: vacante.titulo,
    empresaNombre: vacante.empresaNombre,
    candidato: {
      nombre: usuario.nombre,
      apellidos: usuario.apellidos,
      email,
      carrera: usuario.carrera,
      generacion: usuario.generacion,
      fotoUrl: usuario.fotoUrl || null,
      cvUrl: usuario.cvUrl || null,
    },
    mensaje: mensaje.trim(),
    estado: 'ENVIADA',
    creadoEn: serverTimestamp(),
  });
}

export async function obtenerMia(vacanteId, uid) {
  const snap = await getDoc(doc(col, `${vacanteId}_${uid}`));
  return snap.exists() ? conId(snap) : null;
}

export async function listarMias(uid) {
  const snap = await getDocs(query(col, where('usuarioId', '==', uid)));
  return snap.docs.map(conId).sort((a, b) => aFecha(b.creadoEn) - aFecha(a.creadoEn));
}

// READ de la empresa: la consulta incluye empresaId para cumplir las reglas de seguridad
export async function listarPorVacante(vacanteId, empresaId) {
  const snap = await getDocs(query(col, where('vacanteId', '==', vacanteId), where('empresaId', '==', empresaId)));
  return snap.docs.map(conId).sort((a, b) => aFecha(a.creadoEn) - aFecha(b.creadoEn));
}

// UPDATE: la empresa cambia el estado
export const cambiarEstado = (id, estado) => updateDoc(doc(col, id), { estado });

// DELETE: el egresado retira su postulación
export const retirar = (id) => deleteDoc(doc(col, id));
