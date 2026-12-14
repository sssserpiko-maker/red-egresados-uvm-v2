// Traduce errores de Firebase a mensajes para el usuario
const MENSAJES = {
  'auth/invalid-credential': 'Correo o contraseña incorrectos',
  'auth/invalid-email': 'Correo inválido',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese correo',
  'auth/weak-password': 'La contraseña debe tener al menos 8 caracteres',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos',
  'auth/network-request-failed': 'Sin conexión. Revisa tu internet',
  'permission-denied': 'No tienes permiso para esta acción o los datos no son válidos',
  unavailable: 'Sin conexión. Revisa tu internet',
  'not-found': 'No encontrado',
};

export function mensajeError(e) {
  if (e?.code && MENSAJES[e.code]) return MENSAJES[e.code];
  if (e?.message && !e.code) return e.message; // errores propios (new Error('...'))
  console.error(e);
  return 'Ocurrió un error. Inténtalo de nuevo';
}

// Convierte Timestamp de Firestore, Date o string a Date
export const aFecha = (v) => (v?.toDate ? v.toDate() : v ? new Date(v) : new Date());
