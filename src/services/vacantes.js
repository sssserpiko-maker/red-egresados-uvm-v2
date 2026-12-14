// Colección "vacantes" (CRUD de la empresa)
import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, query, where, limit,
  serverTimestamp, getCountFromServer,
} from 'firebase/firestore';
import { db } from './firebase.js';
import { aFecha } from './errores.js';

const col = collection(db, 'vacantes');
const conId = (d) => ({ id: d.id, ...d.data() });
const recientesPrimero = (a, b) => aFecha(b.creadoEn) - aFecha(a.creadoEn);

// READ: vacantes activas con filtros (se filtra en el dispositivo para no requerir índices compuestos)
export async function listar({ q = '', modalidad = '', tipo = '' } = {}) {
  const snap = await getDocs(query(col, where('activa', '==', true), limit(200)));
  const t = q.toLowerCase();
  return snap.docs
    .map(conId)
    .filter((v) => !modalidad || v.modalidad === modalidad)
    .filter((v) => !tipo || v.tipo === tipo)
    .filter((v) => !t || `${v.titulo} ${v.descripcion} ${v.carreraObjetivo} ${v.empresaNombre}`.toLowerCase().includes(t))
    .sort(recientesPrimero);
}

export async function obtener(id) {
  const snap = await getDoc(doc(col, id));
  if (!snap.exists()) throw new Error('Vacante no encontrada');
  return conId(snap);
}

// READ: vacantes de mi empresa con su número de postulantes
export async function listarMias(empresaId) {
  const snap = await getDocs(query(col, where('empresaId', '==', empresaId)));
  const vacantes = snap.docs.map(conId).sort(recientesPrimero);
  return Promise.all(
    vacantes.map(async (v) => {
      const conteo = await getCountFromServer(
        query(collection(db, 'postulaciones'), where('vacanteId', '==', v.id), where('empresaId', '==', empresaId))
      ).catch(() => null);
      return { ...v, totalPostulantes: conteo ? conteo.data().count : 0 };
    })
  );
}

const limpiar = (d) => ({
  titulo: d.titulo.trim(),
  descripcion: d.descripcion.trim(),
  modalidad: d.modalidad,
  tipo: d.tipo,
  ubicacion: (d.ubicacion || '').trim(),
  carreraObjetivo: (d.carreraObjetivo || '').trim(),
  salarioMin: d.salarioMin === '' || d.salarioMin == null ? null : Number(d.salarioMin),
  salarioMax: d.salarioMax === '' || d.salarioMax == null ? null : Number(d.salarioMax),
});

// CREATE
export async function crear(empresa, datos) {
  return addDoc(col, {
    ...limpiar(datos),
    empresaId: empresa.id,
    empresaNombre: empresa.nombreEmpresa,
    activa: true,
    creadoEn: serverTimestamp(),
  });
}

// UPDATE (datos de la vacante o activar/cerrar)
export const actualizar = (id, datos) => updateDoc(doc(col, id), limpiar(datos));
export const cambiarActiva = (id, activa) => updateDoc(doc(col, id), { activa });

// DELETE
export const eliminar = (id) => deleteDoc(doc(col, id));
