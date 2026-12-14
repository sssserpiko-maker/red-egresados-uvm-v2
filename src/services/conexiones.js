// Colección "conexiones": una por pareja de egresados, id = "<uidMenor>_<uidMayor>"
import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where, serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase.js';
import { obtenerUsuario } from './usuarios.js';

export const idPareja = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);

export async function obtenerConexion(yo, otro) {
  const snap = await getDoc(doc(db, 'conexiones', idPareja(yo, otro)));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// CREATE (o reenvío tras un rechazo)
export async function solicitar(yo, otro, existente) {
  const ref = doc(db, 'conexiones', idPareja(yo, otro));
  if (existente?.estado === 'RECHAZADA') {
    return updateDoc(ref, { solicitanteId: yo, receptorId: otro, estado: 'PENDIENTE', creadoEn: serverTimestamp() });
  }
  return setDoc(ref, {
    solicitanteId: yo,
    receptorId: otro,
    participantes: [yo, otro].sort(),
    estado: 'PENDIENTE',
    creadoEn: serverTimestamp(),
  });
}

// UPDATE: aceptar o rechazar
export const responder = (id, estado) => updateDoc(doc(db, 'conexiones', id), { estado });

// DELETE
export const eliminar = (id) => deleteDoc(doc(db, 'conexiones', id));

async function misConexiones(uid) {
  const snap = await getDocs(query(collection(db, 'conexiones'), where('participantes', 'array-contains', uid)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

const conUsuario = (lista, campo) =>
  Promise.all(lista.map(async (c) => ({ ...c, usuario: await obtenerUsuario(campo(c)).catch(() => null) }))).then(
    (r) => r.filter((c) => c.usuario)
  );

export async function listarAceptadas(uid) {
  const aceptadas = (await misConexiones(uid)).filter((c) => c.estado === 'ACEPTADA');
  return conUsuario(aceptadas, (c) => c.participantes.find((p) => p !== uid));
}

export async function listarPendientes(uid) {
  const pendientes = (await misConexiones(uid)).filter((c) => c.estado === 'PENDIENTE' && c.receptorId === uid);
  return conUsuario(pendientes, (c) => c.solicitanteId);
}

export async function contarAceptadas(uid) {
  return (await misConexiones(uid)).filter((c) => c.estado === 'ACEPTADA').length;
}
