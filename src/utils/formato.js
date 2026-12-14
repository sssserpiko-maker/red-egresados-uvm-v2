import { aFecha } from '../services/errores.js';

const rtf = new Intl.RelativeTimeFormat('es-MX', { numeric: 'auto' });

// Acepta Timestamp de Firestore, Date o texto
export function fechaRelativa(fecha) {
  const seg = (aFecha(fecha) - Date.now()) / 1000;
  const unidades = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unidad, s] of unidades) {
    if (Math.abs(seg) >= s) return rtf.format(Math.round(seg / s), unidad);
  }
  return 'justo ahora';
}

// "2024-08-01" → "ago 2024"
export const fechaCorta = (texto) =>
  new Date(`${texto}T12:00:00`).toLocaleDateString('es-MX', { month: 'short', year: 'numeric' });

export const ETIQUETAS = {
  PRESENCIAL: 'Presencial',
  REMOTO: 'Remoto',
  HIBRIDO: 'Híbrido',
  TIEMPO_COMPLETO: 'Tiempo completo',
  MEDIO_TIEMPO: 'Medio tiempo',
  PRACTICAS: 'Prácticas',
  ENVIADA: 'Enviada',
  EN_REVISION: 'En revisión',
  ACEPTADA: 'Aceptada',
  RECHAZADA: 'Rechazada',
};

export const etiqueta = (valor) => ETIQUETAS[valor] || valor;
