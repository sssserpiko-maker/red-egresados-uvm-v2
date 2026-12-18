// Pruebas dinámicas de seguridad (PD-01 a PD-12) contra el proyecto real de Firebase.
// Uso (desde la carpeta del proyecto):  npm run pruebas
// Crea cuentas de prueba temporales, intenta accesos indebidos y muestra si las reglas los bloquean.

import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, deleteUser, signOut } from 'firebase/auth';
import {
  getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, collection, writeBatch, serverTimestamp,
} from 'firebase/firestore';

process.loadEnvFile('.env');
const env = process.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
const DOMINIO = env.VITE_DOMINIO_INSTITUCIONAL || 'my.uvm.edu.mx';
const T = Date.now().toString().slice(-7);
const PASS = 'PruebaSegura123';

// ---------- Utilidades ----------
let n = 0;
function cliente() {
  const app = initializeApp(config, `prueba-${n++}`);
  return { app, auth: getAuth(app), db: getFirestore(app) };
}

const perfilEgresado = (nombre, matricula) => ({
  rol: 'EGRESADO', nombre, apellidos: 'Prueba', creadoEn: serverTimestamp(),
  matricula, carrera: 'Sistemas', campus: 'Prueba', generacion: 2025,
  titular: '', acercaDe: '', ubicacion: '', fotoUrl: null, cvUrl: null,
  buscandoEmpleo: true, habilidades: [],
});

const perfilEmpresa = (nombreEmpresa) => ({
  rol: 'EMPRESA', nombre: 'Contacto', apellidos: 'Prueba', creadoEn: serverTimestamp(),
  nombreEmpresa, sector: 'Pruebas', descripcion: '', sitioWeb: null, logoUrl: null,
});

async function crearEgresado(etiqueta, matricula) {
  const c = cliente();
  const { user } = await createUserWithEmailAndPassword(c.auth, `prueba.${etiqueta}.${T}@${DOMINIO}`, PASS);
  const lote = writeBatch(c.db);
  lote.set(doc(c.db, 'usuarios', user.uid), perfilEgresado(`Prueba ${etiqueta.toUpperCase()}`, matricula));
  lote.set(doc(c.db, 'matriculas', matricula), { uid: user.uid });
  await lote.commit();
  return { ...c, uid: user.uid, user };
}

async function crearEmpresa(etiqueta) {
  const c = cliente();
  const { user } = await createUserWithEmailAndPassword(c.auth, `prueba.${etiqueta}.${T}@empresa-prueba.com`, PASS);
  const datos = perfilEmpresa(`Empresa ${etiqueta} ${T}`);
  await setDoc(doc(c.db, 'usuarios', user.uid), datos);
  return { ...c, uid: user.uid, user, nombreEmpresa: datos.nombreEmpresa };
}

const vacante = (e, titulo) => ({
  titulo, descripcion: 'Vacante creada automáticamente para pruebas de seguridad.',
  modalidad: 'REMOTO', tipo: 'PRACTICAS', ubicacion: '', carreraObjetivo: '',
  salarioMin: null, salarioMax: null, empresaId: e.uid, empresaNombre: e.nombreEmpresa,
  activa: true, creadoEn: serverTimestamp(),
});

const resultados = [];
async function prueba(id, descripcion, esperado, fn) {
  let obtenido;
  try {
    await fn();
    obtenido = 'Permitido';
  } catch (e) {
    obtenido = e.code === 'permission-denied' || e.code === 'auth/permission-denied' ? 'Denegado' : `Error: ${e.code || e.message}`;
  }
  const ok = obtenido === esperado;
  resultados.push({ id, descripcion, esperado, obtenido, ok });
  console.log(`${ok ? '✔' : '✘'} ${id}  ${descripcion}  →  ${obtenido}`);
}

// ---------- Preparación ----------
console.log(`\nPreparando cuentas de prueba en el proyecto "${config.projectId}"…\n`);
const A = await crearEgresado('a', `PA${T}`);
const B = await crearEgresado('b', `PB${T}`);
const E1 = await crearEmpresa('e1');
const E2 = await crearEmpresa('e2');

const v1 = await addDoc(collection(E1.db, 'vacantes'), vacante(E1, 'Vacante de prueba abierta'));
const v2 = await addDoc(collection(E1.db, 'vacantes'), vacante(E1, 'Vacante de prueba cerrada'));
await updateDoc(v2, { activa: false });

const postulacionA = (vacId, titulo) => ({
  vacanteId: vacId, empresaId: E1.uid, usuarioId: A.uid, vacanteTitulo: titulo,
  empresaNombre: E1.nombreEmpresa, candidato: { nombre: 'Prueba A' }, mensaje: '',
  estado: 'ENVIADA', creadoEn: serverTimestamp(),
});
await setDoc(doc(A.db, 'postulaciones', `${v1.id}_${A.uid}`), postulacionA(v1.id, 'Vacante de prueba abierta'));

console.log('Ejecutando pruebas…\n');

// ---------- Pruebas ----------
const anonimo = cliente();
await prueba('PD-01', 'Leer vacantes sin iniciar sesión', 'Denegado', () =>
  getDoc(doc(anonimo.db, 'vacantes', v1.id)));

await prueba('PD-02', 'Un egresado edita el perfil de otro usuario', 'Denegado', () =>
  updateDoc(doc(A.db, 'usuarios', B.uid), { titular: 'hackeado' }));

await prueba('PD-03', 'Un usuario cambia su propio rol a EMPRESA', 'Denegado', () =>
  updateDoc(doc(A.db, 'usuarios', A.uid), { rol: 'EMPRESA' }));

await prueba('PD-04', 'Registrar egresado con correo no institucional', 'Denegado', async () => {
  const c = cliente();
  const { user } = await createUserWithEmailAndPassword(c.auth, `prueba.gmail.${T}@gmail.com`, PASS);
  try {
    const lote = writeBatch(c.db);
    lote.set(doc(c.db, 'usuarios', user.uid), perfilEgresado('Prueba Gmail', `PG${T}`));
    lote.set(doc(c.db, 'matriculas', `PG${T}`), { uid: user.uid });
    await lote.commit();
  } finally {
    await deleteUser(user).catch(() => {});
  }
});

await prueba('PD-05', 'Registrar una matrícula que ya existe', 'Denegado', async () => {
  const c = cliente();
  const { user } = await createUserWithEmailAndPassword(c.auth, `prueba.c.${T}@${DOMINIO}`, PASS);
  try {
    const lote = writeBatch(c.db);
    lote.set(doc(c.db, 'usuarios', user.uid), perfilEgresado('Prueba C', `PA${T}`));
    lote.set(doc(c.db, 'matriculas', `PA${T}`), { uid: user.uid });
    await lote.commit();
  } finally {
    await deleteUser(user).catch(() => {});
  }
});

await prueba('PD-06', 'Un egresado publica una vacante', 'Denegado', () =>
  addDoc(collection(A.db, 'vacantes'), { ...vacante(E1, 'Intento de egresado'), empresaId: A.uid }));

await prueba('PD-07', 'Una empresa edita la vacante de otra empresa', 'Denegado', () =>
  updateDoc(doc(E2.db, 'vacantes', v1.id), { titulo: 'Vacante modificada por otra empresa' }));

await prueba('PD-08', 'Postularse dos veces a la misma vacante', 'Denegado', () =>
  setDoc(doc(A.db, 'postulaciones', `${v1.id}_${A.uid}`), postulacionA(v1.id, 'Vacante de prueba abierta')));

await prueba('PD-09', 'Postularse a una vacante cerrada', 'Denegado', () =>
  setDoc(doc(A.db, 'postulaciones', `${v2.id}_${A.uid}`), postulacionA(v2.id, 'Vacante de prueba cerrada')));

await prueba('PD-10', 'Un egresado lee la postulación de otro', 'Denegado', () =>
  getDoc(doc(B.db, 'postulaciones', `${v1.id}_${A.uid}`)));

await prueba('PD-11', 'Guardar una URL de foto con javascript:', 'Denegado', () =>
  updateDoc(doc(A.db, 'usuarios', A.uid), { fotoUrl: 'javascript:alert(1)' }));

await prueba('PD-12', 'El egresado edita su propio perfil', 'Permitido', () =>
  updateDoc(doc(A.db, 'usuarios', A.uid), { titular: 'Desarrollador web' }));

await prueba('PD-12b', 'La empresa lee las postulaciones de su vacante', 'Permitido', () =>
  getDoc(doc(E1.db, 'postulaciones', `${v1.id}_${A.uid}`)));

// ---------- Limpieza ----------
console.log('\nLimpiando datos de prueba…');
await deleteDoc(doc(A.db, 'postulaciones', `${v1.id}_${A.uid}`)).catch(() => {});
await deleteDoc(v1).catch(() => {});
await deleteDoc(v2).catch(() => {});
for (const c of [A, B, E1, E2]) await deleteUser(c.user).catch(() => {});
for (const c of [A, B, E1, E2, anonimo]) {
  await signOut(c.auth).catch(() => {});
  await deleteApp(c.app).catch(() => {});
}

// ---------- Resumen ----------
const aprobadas = resultados.filter((r) => r.ok).length;
console.log(`\nResultado: ${aprobadas} de ${resultados.length} pruebas se comportaron como se esperaba.\n`);
console.table(resultados.map(({ id, descripcion, esperado, obtenido, ok }) => ({
  ID: id, Prueba: descripcion, Esperado: esperado, Obtenido: obtenido, '✔': ok ? '✔' : '✘',
})));
console.log(`Fecha: ${new Date().toLocaleString('es-MX')} · Proyecto: ${config.projectId}`);
console.log('Los perfiles "Prueba A/B" y las empresas de prueba quedan en Firestore (usuarios y matriculas); puedes borrarlos desde la consola.\n');
process.exit(0);
