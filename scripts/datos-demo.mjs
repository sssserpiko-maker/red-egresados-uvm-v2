// Llena la app con datos de demostración: egresados, empresas, vacantes, postulaciones,
// conexiones y publicaciones. Todo se crea respetando las reglas de seguridad.
//
// Uso (desde la carpeta del proyecto):
//   npm run demo                    → crea los datos
//   npm run demo -- <TU_UID>        → además, 3 egresados demo te envían solicitud de conexión
//
// Tu UID está en Firebase → Authentication → Usuarios (columna "UID de usuario").

import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  getFirestore, doc, setDoc, addDoc, updateDoc, collection, writeBatch, serverTimestamp,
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
const PASSWORD = 'Demo2026!';
const MI_UID = process.argv[2] || null;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0;
function cliente() {
  const app = initializeApp(config, `demo-${n++}`);
  return { app, auth: getAuth(app), db: getFirestore(app) };
}

// ---------- Datos ----------
const EGRESADOS = [
  {
    clave: 'ana', nombre: 'Ana', apellidos: 'López Ruiz', matricula: 'DEMO0001',
    carrera: 'Ingeniería en Sistemas Computacionales', campus: 'Coyoacán', generacion: 2025,
    titular: 'Desarrolladora web junior | React y Firebase', ubicacion: 'Ciudad de México',
    acercaDe: 'Recién egresada de Ingeniería en Sistemas. Me apasiona crear aplicaciones web accesibles y rápidas. Durante la carrera desarrollé proyectos con React, Node.js y bases de datos en la nube, y busco mi primer empleo como desarrolladora frontend.',
    habilidades: ['react', 'javascript', 'firebase', 'git', 'inglés b2'],
    experiencias: [
      { puesto: 'Practicante de desarrollo web', empresa: 'Estudio Pixel MX', fechaInicio: '2024-06-01', fechaFin: '2024-12-15', descripcion: 'Maquetación de sitios con React y mantenimiento de una tienda en línea.' },
    ],
  },
  {
    clave: 'luis', nombre: 'Luis', apellidos: 'Hernández Gil', matricula: 'DEMO0002',
    carrera: 'Administración de Empresas', campus: 'Guadalajara Sur', generacion: 2024,
    titular: 'Analista de operaciones | Excel y Power BI', ubicacion: 'Guadalajara, Jalisco',
    acercaDe: 'Administrador con enfoque en análisis de datos y mejora de procesos. Me gusta convertir datos en decisiones claras para los equipos.',
    habilidades: ['excel avanzado', 'power bi', 'gestión de proyectos'],
    experiencias: [
      { puesto: 'Auxiliar administrativo', empresa: 'Comercializadora del Bajío', fechaInicio: '2023-08-01', fechaFin: null, descripcion: 'Control de inventarios y reportes semanales de ventas.' },
    ],
  },
  {
    clave: 'maria', nombre: 'María', apellidos: 'Torres Vega', matricula: 'DEMO0003',
    carrera: 'Diseño Gráfico', campus: 'Querétaro', generacion: 2025,
    titular: 'Diseñadora UX/UI', ubicacion: 'Querétaro, Querétaro',
    acercaDe: 'Diseño interfaces centradas en las personas. Trabajo con investigación de usuarios, prototipos en Figma y sistemas de diseño.',
    habilidades: ['figma', 'ux research', 'illustrator', 'prototipado'],
    experiencias: [],
  },
  {
    clave: 'diego', nombre: 'Diego', apellidos: 'Ramírez Soto', matricula: 'DEMO0004',
    carrera: 'Mercadotecnia', campus: 'Puebla', generacion: 2025,
    // Perfil incompleto a propósito: sirve para mostrar el botón "Mejorar con IA" en la demo
    titular: '', ubicacion: 'Puebla, Puebla', acercaDe: '',
    habilidades: ['redes sociales', 'canva', 'google analytics'],
    experiencias: [
      { puesto: 'Community manager (medio tiempo)', empresa: 'Cafetería La Esquina', fechaInicio: '2024-02-01', fechaFin: null, descripcion: 'Manejo de Instagram y Facebook, campañas de temporada.' },
    ],
  },
  {
    clave: 'sofia', nombre: 'Sofía', apellidos: 'Mendoza Cruz', matricula: 'DEMO0005',
    carrera: 'Psicología', campus: 'Tlalpan', generacion: 2024,
    titular: 'Psicóloga organizacional | Reclutamiento y clima laboral', ubicacion: 'Ciudad de México',
    acercaDe: 'Psicóloga con interés en desarrollo organizacional. Tengo experiencia en entrevistas por competencias y aplicación de pruebas psicométricas.',
    habilidades: ['reclutamiento', 'entrevistas por competencias', 'psicometría'],
    experiencias: [
      { puesto: 'Practicante de recursos humanos', empresa: 'Grupo Logístico Norte', fechaInicio: '2023-09-01', fechaFin: '2024-05-31', descripcion: 'Apoyo en reclutamiento masivo y en encuestas de clima laboral.' },
    ],
  },
];

const EMPRESAS = [
  { clave: 'nexo', nombre: 'Carla', apellidos: 'Gutiérrez', nombreEmpresa: 'Nexo Digital (demo)', sector: 'Tecnología', descripcion: 'Agencia de desarrollo de software y productos digitales. Empresa ficticia para demostración.' },
  { clave: 'verde', nombre: 'Jorge', apellidos: 'Salinas', nombreEmpresa: 'Grupo Verde Alimentos (demo)', sector: 'Alimentos y consumo', descripcion: 'Empresa de alimentos con operación en el centro del país. Empresa ficticia para demostración.' },
];

const VACANTES = [
  { clave: 'front', empresa: 'nexo', titulo: 'Desarrollador(a) Frontend Jr.', modalidad: 'HIBRIDO', tipo: 'TIEMPO_COMPLETO', ubicacion: 'Ciudad de México', carreraObjetivo: 'Ingeniería en Sistemas Computacionales', salarioMin: 14000, salarioMax: 18000,
    descripcion: 'Buscamos recién egresado(a) para integrarse al equipo de producto.\n\nResponsabilidades:\n- Desarrollar interfaces con React\n- Consumir APIs REST\n- Participar en revisiones de código\n\nRequisitos:\n- Conocimientos de JavaScript y React\n- Uso de Git\n- Inglés intermedio' },
  { clave: 'ux', empresa: 'nexo', titulo: 'Becario(a) de Diseño UX/UI', modalidad: 'REMOTO', tipo: 'PRACTICAS', ubicacion: '', carreraObjetivo: 'Diseño Gráfico', salarioMin: 7000, salarioMax: null,
    descripcion: 'Apoyo al equipo de diseño en investigación de usuarios, wireframes y prototipos en Figma para aplicaciones móviles. Horario flexible de 6 horas.' },
  { clave: 'datos', empresa: 'nexo', titulo: 'Analista de Datos Jr.', modalidad: 'PRESENCIAL', tipo: 'TIEMPO_COMPLETO', ubicacion: 'Guadalajara', carreraObjetivo: '', salarioMin: 15000, salarioMax: 19000,
    descripcion: 'Elaboración de tableros en Power BI, limpieza de datos y reportes para clientes. Ideal para egresados de Administración, Actuaría o Sistemas.' },
  { clave: 'mkt', empresa: 'verde', titulo: 'Asistente de Mercadotecnia', modalidad: 'PRESENCIAL', tipo: 'TIEMPO_COMPLETO', ubicacion: 'Puebla', carreraObjetivo: 'Mercadotecnia', salarioMin: 11000, salarioMax: 13000,
    descripcion: 'Apoyo en campañas de lanzamiento, manejo de redes sociales de la marca y análisis de resultados de campañas digitales.' },
  { clave: 'rh', empresa: 'verde', titulo: 'Practicante de Recursos Humanos', modalidad: 'HIBRIDO', tipo: 'PRACTICAS', ubicacion: 'Ciudad de México', carreraObjetivo: 'Psicología', salarioMin: 6500, salarioMax: null,
    descripcion: 'Apoyo en procesos de reclutamiento, entrevistas iniciales, integración de expedientes y actividades de clima laboral.' },
  { clave: 'logistica', empresa: 'verde', titulo: 'Coordinador(a) de Logística Jr.', modalidad: 'PRESENCIAL', tipo: 'MEDIO_TIEMPO', ubicacion: 'Querétaro', carreraObjetivo: '', salarioMin: 9000, salarioMax: 10000,
    descripcion: 'Seguimiento de rutas de distribución, control de entregas y comunicación con proveedores de transporte. Vacante ya cubierta.', cerrada: true },
];

// [egresado, vacante, estado final, mensaje]
const POSTULACIONES = [
  ['ana', 'front', 'EN_REVISION', 'Me interesa mucho el puesto. Tengo experiencia con React y Firebase en proyectos escolares y prácticas.'],
  ['ana', 'ux', 'ENVIADA', ''],
  ['maria', 'ux', 'ACEPTADA', 'Les comparto mi portafolio en mi CV. ¡Gracias por la oportunidad!'],
  ['luis', 'datos', 'EN_REVISION', 'Manejo Power BI y Excel avanzado a diario en mi trabajo actual.'],
  ['diego', 'mkt', 'ENVIADA', 'Actualmente manejo redes sociales de un negocio local.'],
  ['sofia', 'rh', 'ACEPTADA', ''],
  ['luis', 'front', 'RECHAZADA', ''],
  ['diego', 'datos', 'ENVIADA', ''],
];

// [quien solicita, quien recibe, estado final]
const CONEXIONES = [
  ['ana', 'luis', 'ACEPTADA'],
  ['ana', 'maria', 'ACEPTADA'],
  ['maria', 'sofia', 'ACEPTADA'],
  ['luis', 'diego', 'ACEPTADA'],
  ['sofia', 'ana', 'ACEPTADA'],
  ['diego', 'ana', 'PENDIENTE'],
  ['diego', 'maria', 'PENDIENTE'],
];

// [autor, contenido, quiénes dan like, comentarios [autor, texto]]
const PUBLICACIONES = [
  ['nexo', '¡Estamos contratando! Abrimos 3 vacantes para recién egresados en desarrollo, diseño y datos. Revisa la bolsa de trabajo y postúlate. 🚀', ['ana', 'maria', 'luis', 'diego'], [['ana', '¡Ya me postulé! Gracias por pensar en los egresados.']]],
  ['ana', 'Hoy terminé mi proyecto integrador: una app de networking para egresados hecha con React y Firebase. ¡Feliz de cerrar esta etapa! 🎓', ['luis', 'maria', 'sofia', 'nexo'], [['maria', '¡Felicidades, Ana! Quedó increíble.'], ['luis', '¡Bien hecho! 👏']]],
  ['maria', '¿Alguien tiene recomendaciones de cursos de accesibilidad para diseño de interfaces? Quiero especializarme en eso.', ['ana', 'sofia'], [['sofia', 'Te recomiendo empezar por las pautas WCAG, son la base.']]],
  ['verde', 'En Grupo Verde Alimentos creemos en el talento joven. Este mes abrimos prácticas profesionales en Recursos Humanos y Mercadotecnia.', ['sofia', 'diego'], []],
  ['luis', 'Tip para quienes buscan su primer empleo: adapten su CV a cada vacante y destaquen proyectos reales, aunque sean escolares. Me funcionó.', ['ana', 'diego', 'sofia'], [['diego', 'Muy buen consejo, gracias Luis.']]],
  ['sofia', '¡Me aceptaron en mis primeras prácticas profesionales! Gracias a todos los que me ayudaron a preparar la entrevista. 💪', ['ana', 'maria', 'luis', 'verde'], [['ana', '¡Felicidades, Sofi! Te lo mereces.']]],
];

// ---------- Creación ----------
const usuarios = {};

async function crearEgresado(e) {
  const c = cliente();
  const { user } = await createUserWithEmailAndPassword(c.auth, `demo.${e.clave}@${DOMINIO}`, PASSWORD);
  const lote = writeBatch(c.db);
  lote.set(doc(c.db, 'usuarios', user.uid), {
    rol: 'EGRESADO', nombre: e.nombre, apellidos: e.apellidos, creadoEn: serverTimestamp(),
    matricula: e.matricula, carrera: e.carrera, campus: e.campus, generacion: e.generacion,
    titular: e.titular, acercaDe: e.acercaDe, ubicacion: e.ubicacion,
    fotoUrl: null, cvUrl: null, buscandoEmpleo: true, habilidades: e.habilidades,
  });
  lote.set(doc(c.db, 'matriculas', e.matricula), { uid: user.uid });
  await lote.commit();
  for (const x of e.experiencias) {
    await addDoc(collection(c.db, 'usuarios', user.uid, 'experiencias'), x);
  }
  usuarios[e.clave] = { ...c, uid: user.uid, datos: e, rol: 'EGRESADO' };
  console.log(`  ✔ Egresado: ${e.nombre} ${e.apellidos}`);
}

async function crearEmpresa(e) {
  const c = cliente();
  const { user } = await createUserWithEmailAndPassword(c.auth, `demo.${e.clave}@empresa-demo.com`, PASSWORD);
  await setDoc(doc(c.db, 'usuarios', user.uid), {
    rol: 'EMPRESA', nombre: e.nombre, apellidos: e.apellidos, creadoEn: serverTimestamp(),
    nombreEmpresa: e.nombreEmpresa, sector: e.sector, descripcion: e.descripcion, sitioWeb: null, logoUrl: null,
  });
  usuarios[e.clave] = { ...c, uid: user.uid, datos: e, rol: 'EMPRESA' };
  console.log(`  ✔ Empresa: ${e.nombreEmpresa}`);
}

const resumenAutor = (u) => ({
  id: u.uid,
  rol: u.rol,
  nombre: u.rol === 'EMPRESA' ? u.datos.nombreEmpresa : `${u.datos.nombre} ${u.datos.apellidos}`,
  subtitulo: u.rol === 'EMPRESA' ? 'Empresa' : u.datos.titular || u.datos.carrera,
  fotoUrl: null,
});

const idPareja = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);

try {
  console.log(`\nCreando datos de demostración en "${config.projectId}"…\n`);

  for (const e of EGRESADOS) await crearEgresado(e);
  for (const e of EMPRESAS) await crearEmpresa(e);

  // Vacantes
  const vacantes = {};
  for (const v of VACANTES) {
    const emp = usuarios[v.empresa];
    const { clave, empresa, cerrada, ...datos } = v;
    const ref = await addDoc(collection(emp.db, 'vacantes'), {
      ...datos, empresaId: emp.uid, empresaNombre: emp.datos.nombreEmpresa, activa: true, creadoEn: serverTimestamp(),
    });
    vacantes[clave] = { ref, id: ref.id, empresa: emp, titulo: v.titulo, cerrada };
    await pausa(150);
  }
  console.log(`  ✔ ${VACANTES.length} vacantes`);

  // Postulaciones (se crean antes de cerrar vacantes)
  for (const [quien, vac, estado, mensaje] of POSTULACIONES) {
    const u = usuarios[quien];
    const v = vacantes[vac];
    const id = `${v.id}_${u.uid}`;
    await setDoc(doc(u.db, 'postulaciones', id), {
      vacanteId: v.id, empresaId: v.empresa.uid, usuarioId: u.uid,
      vacanteTitulo: v.titulo, empresaNombre: v.empresa.datos.nombreEmpresa,
      candidato: {
        nombre: u.datos.nombre, apellidos: u.datos.apellidos, email: `demo.${quien}@${DOMINIO}`,
        carrera: u.datos.carrera, generacion: u.datos.generacion, fotoUrl: null, cvUrl: null,
      },
      mensaje, estado: 'ENVIADA', creadoEn: serverTimestamp(),
    });
    if (estado !== 'ENVIADA') await updateDoc(doc(v.empresa.db, 'postulaciones', id), { estado });
  }
  console.log(`  ✔ ${POSTULACIONES.length} postulaciones`);

  for (const v of Object.values(vacantes)) {
    if (v.cerrada) await updateDoc(doc(v.empresa.db, 'vacantes', v.id), { activa: false });
  }

  // Conexiones
  for (const [a, b, estado] of CONEXIONES) {
    const ua = usuarios[a];
    const ub = usuarios[b];
    const id = idPareja(ua.uid, ub.uid);
    await setDoc(doc(ua.db, 'conexiones', id), {
      solicitanteId: ua.uid, receptorId: ub.uid, participantes: [ua.uid, ub.uid].sort(),
      estado: 'PENDIENTE', creadoEn: serverTimestamp(),
    });
    if (estado === 'ACEPTADA') await updateDoc(doc(ub.db, 'conexiones', id), { estado: 'ACEPTADA' });
  }
  console.log(`  ✔ ${CONEXIONES.length} conexiones`);

  // Solicitudes hacia tu cuenta (opcional)
  if (MI_UID) {
    for (const quien of ['ana', 'luis', 'maria']) {
      const u = usuarios[quien];
      await setDoc(doc(u.db, 'conexiones', idPareja(u.uid, MI_UID)), {
        solicitanteId: u.uid, receptorId: MI_UID, participantes: [u.uid, MI_UID].sort(),
        estado: 'PENDIENTE', creadoEn: serverTimestamp(),
      }).catch((e) => console.log(`  ⚠ No se pudo enviar solicitud de ${quien} a tu cuenta (${e.code})`));
    }
    console.log('  ✔ Solicitudes de conexión enviadas a tu cuenta');
  }

  // Publicaciones, likes y comentarios
  for (const [autor, contenido, likes, comentarios] of PUBLICACIONES) {
    const a = usuarios[autor];
    const ref = await addDoc(collection(a.db, 'publicaciones'), {
      autorId: a.uid, autor: resumenAutor(a), contenido, creadoEn: serverTimestamp(), editadoEn: null,
    });
    for (const quien of likes) {
      await setDoc(doc(usuarios[quien].db, 'publicaciones', ref.id, 'likes', usuarios[quien].uid), { creadoEn: serverTimestamp() });
    }
    for (const [quien, texto] of comentarios) {
      const c = usuarios[quien];
      await addDoc(collection(c.db, 'publicaciones', ref.id, 'comentarios'), {
        autorId: c.uid, autor: resumenAutor(c), contenido: texto, creadoEn: serverTimestamp(),
      });
    }
    await pausa(300); // separa las fechas para que el feed salga en orden
  }
  console.log(`  ✔ ${PUBLICACIONES.length} publicaciones con likes y comentarios`);

  console.log('\nListo. Cuentas de demostración (contraseña para todas: ' + PASSWORD + '):\n');
  console.table([
    ...EGRESADOS.map((e) => ({ Rol: 'Egresado', Nombre: `${e.nombre} ${e.apellidos}`, Correo: `demo.${e.clave}@${DOMINIO}` })),
    ...EMPRESAS.map((e) => ({ Rol: 'Empresa', Nombre: e.nombreEmpresa, Correo: `demo.${e.clave}@empresa-demo.com` })),
  ]);
  console.log('Diego Ramírez tiene el perfil incompleto a propósito, para probar "Mejorar con IA" en la demo.\n');
} catch (e) {
  if (e.code === 'auth/email-already-in-use') {
    console.error('\nLos datos de demostración ya existen (las cuentas demo.* ya están registradas). No se creó nada nuevo.');
    console.error('Si quieres volver a crearlos, borra primero las cuentas demo.* en Authentication y sus documentos en Firestore.\n');
  } else {
    console.error('\nError al crear los datos:', e.code || e.message);
  }
} finally {
  for (const u of Object.values(usuarios)) {
    await signOut(u.auth).catch(() => {});
    await deleteApp(u.app).catch(() => {});
  }
  process.exit(0);
}
