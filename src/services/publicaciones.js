// Colección "publicaciones" con subcolecciones "likes" y "comentarios"
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, setDoc, query, orderBy, limit,
  startAfter, serverTimestamp, getCountFromServer, writeBatch,
} from 'firebase/firestore';
import { db } from './firebase.js';

const POR_PAGINA = 10;
const col = collection(db, 'publicaciones');

// Datos del autor que se copian en la publicación para no consultar su perfil cada vez
export const resumenAutor = (u) => ({
  id: u.id,
  rol: u.rol,
  nombre: u.rol === 'EMPRESA' ? u.nombreEmpresa : `${u.nombre} ${u.apellidos}`,
  subtitulo: u.rol === 'EMPRESA' ? 'Empresa' : u.titular || u.carrera,
  fotoUrl: (u.rol === 'EMPRESA' ? u.logoUrl : u.fotoUrl) || null,
});

async function enriquecer(snap, uid) {
  const id = snap.id;
  const [likes, comentarios, miLike] = await Promise.all([
    getCountFromServer(collection(db, 'publicaciones', id, 'likes')).catch(() => null),
    getCountFromServer(collection(db, 'publicaciones', id, 'comentarios')).catch(() => null),
    getDoc(doc(db, 'publicaciones', id, 'likes', uid)).catch(() => null),
  ]);
  return {
    id,
    ...snap.data(),
    totalLikes: likes?.data().count ?? 0,
    totalComentarios: comentarios?.data().count ?? 0,
    meGusta: !!miLike?.exists(),
  };
}

// READ: feed paginado. "cursor" es el último documento de la página anterior.
export async function feed(uid, cursor = null) {
  const restricciones = [orderBy('creadoEn', 'desc'), limit(POR_PAGINA + 1)];
  if (cursor) restricciones.splice(1, 0, startAfter(cursor));
  const snap = await getDocs(query(col, ...restricciones));
  const docs = snap.docs.slice(0, POR_PAGINA);
  return {
    publicaciones: await Promise.all(docs.map((d) => enriquecer(d, uid))),
    cursor: docs.at(-1) ?? null,
    hayMas: snap.docs.length > POR_PAGINA,
  };
}

// CREATE
export async function crear(usuario, contenido) {
  const ref = await addDoc(col, {
    autorId: usuario.id,
    autor: resumenAutor(usuario),
    contenido: contenido.trim(),
    creadoEn: serverTimestamp(),
    editadoEn: null,
  });
  return {
    id: ref.id,
    autorId: usuario.id,
    autor: resumenAutor(usuario),
    contenido: contenido.trim(),
    creadoEn: new Date(),
    editadoEn: null,
    totalLikes: 0,
    totalComentarios: 0,
    meGusta: false,
  };
}

// UPDATE
export const editar = (id, contenido) =>
  updateDoc(doc(col, id), { contenido: contenido.trim(), editadoEn: serverTimestamp() });

// DELETE: primero borra likes y comentarios (Firestore no borra subcolecciones solo)
export async function eliminar(id) {
  const [likes, comentarios] = await Promise.all([
    getDocs(collection(db, 'publicaciones', id, 'likes')),
    getDocs(collection(db, 'publicaciones', id, 'comentarios')),
  ]);
  const lote = writeBatch(db);
  [...likes.docs, ...comentarios.docs].forEach((d) => lote.delete(d.ref));
  lote.delete(doc(col, id));
  await lote.commit();
}

// Dar o quitar "me gusta"
export async function alternarLike(id, uid, meGusta) {
  const ref = doc(db, 'publicaciones', id, 'likes', uid);
  if (meGusta) await deleteDoc(ref);
  else await setDoc(ref, { creadoEn: serverTimestamp() });
  return !meGusta;
}

// Comentarios
export async function listarComentarios(id) {
  const snap = await getDocs(query(collection(db, 'publicaciones', id, 'comentarios'), orderBy('creadoEn', 'asc')));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function comentar(id, usuario, contenido) {
  const datos = { autorId: usuario.id, autor: resumenAutor(usuario), contenido: contenido.trim() };
  const ref = await addDoc(collection(db, 'publicaciones', id, 'comentarios'), { ...datos, creadoEn: serverTimestamp() });
  return { id: ref.id, ...datos, creadoEn: new Date() };
}

export const eliminarComentario = (id, comentarioId) =>
  deleteDoc(doc(db, 'publicaciones', id, 'comentarios', comentarioId));
