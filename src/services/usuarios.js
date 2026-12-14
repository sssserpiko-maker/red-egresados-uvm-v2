// Colección "usuarios" y subcolección "experiencias"
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, query, where, limit,
} from 'firebase/firestore';
import { db } from './firebase.js';

const conId = (d) => ({ id: d.id, ...d.data() });

// READ: un usuario (egresado o empresa)
export async function obtenerUsuario(uid) {
  const snap = await getDoc(doc(db, 'usuarios', uid));
  if (!snap.exists()) throw new Error('Perfil no encontrado');
  return conId(snap);
}

// UPDATE: perfil propio (las reglas impiden cambiar rol y matrícula)
export async function actualizarPerfil(uid, cambios) {
  await updateDoc(doc(db, 'usuarios', uid), cambios);
}

// READ: búsqueda de egresados. Firestore no tiene búsqueda de texto,
// así que se traen hasta 200 egresados y se filtra en el dispositivo.
export async function buscarEgresados({ q = '', carrera = '', generacion = '' }, miUid) {
  const snap = await getDocs(query(collection(db, 'usuarios'), where('rol', '==', 'EGRESADO'), limit(200)));
  const normalizar = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const tq = normalizar(q);
  const tc = normalizar(carrera);
  return snap.docs
    .map(conId)
    .filter((u) => u.id !== miUid)
    .filter((u) => !tq || normalizar(`${u.nombre} ${u.apellidos} ${u.titular}`).includes(tq))
    .filter((u) => !tc || normalizar(u.carrera).includes(tc))
    .filter((u) => !generacion || u.generacion === Number(generacion))
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
}

// ---------- Experiencias (CRUD completo) ----------
const colExperiencias = (uid) => collection(db, 'usuarios', uid, 'experiencias');

export async function listarExperiencias(uid) {
  const snap = await getDocs(colExperiencias(uid));
  return snap.docs.map(conId).sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio));
}

const limpiarExperiencia = (e) => ({
  puesto: e.puesto.trim(),
  empresa: e.empresa.trim(),
  fechaInicio: e.fechaInicio,
  fechaFin: e.fechaFin || null,
  descripcion: (e.descripcion || '').trim(),
});

export const agregarExperiencia = (uid, e) => addDoc(colExperiencias(uid), limpiarExperiencia(e));
export const editarExperiencia = (uid, id, e) => updateDoc(doc(colExperiencias(uid), id), limpiarExperiencia(e));
export const eliminarExperiencia = (uid, id) => deleteDoc(doc(colExperiencias(uid), id));
