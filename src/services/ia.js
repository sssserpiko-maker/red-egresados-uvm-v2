// Funciones de inteligencia artificial con Gemini (Firebase AI Logic)
import { modeloGemini } from './firebase.js';

async function pedirJSON(prompt) {
  try {
    const resultado = await modeloGemini.generateContent(prompt);
    return JSON.parse(resultado.response.text());
  } catch (e) {
    console.error(e);
    throw new Error('No se pudo generar el texto con IA. Revisa tu conexión o la configuración de App Check.');
  }
}

// Sugiere titular y "Acerca de" a partir del perfil del egresado
export async function mejorarPerfil(perfil, experiencias) {
  const resumenExp = experiencias.map((e) => `- ${e.puesto} en ${e.empresa}: ${e.descripcion}`).join('\n') || 'Sin experiencia';
  const prompt = `Eres un asesor de carrera para recién egresados en México.
Con estos datos, redacta en español de México:
- "titular": una línea profesional de máximo 100 caracteres.
- "acercaDe": un párrafo en primera persona de 60 a 120 palabras, sin inventar datos que no estén aquí.

Carrera: ${perfil.carrera}
Generación: ${perfil.generacion}
Habilidades: ${(perfil.habilidades || []).join(', ') || 'no indicadas'}
Texto actual del perfil: ${perfil.acercaDe || 'vacío'}
Experiencia:
${resumenExp}

Responde solo con JSON: {"titular": "...", "acercaDe": "..."}`;
  const r = await pedirJSON(prompt);
  return { titular: String(r.titular || '').slice(0, 120), acercaDe: String(r.acercaDe || '').slice(0, 2000) };
}

// Redacta la descripción de una vacante para la empresa
export async function redactarVacante(v) {
  const prompt = `Redacta en español de México la descripción de una vacante para recién egresados.
Incluye: resumen del puesto, responsabilidades (4 viñetas con "- ") y requisitos (4 viñetas con "- ").
Máximo 180 palabras. No inventes salario ni beneficios.

Puesto: ${v.titulo}
Modalidad: ${v.modalidad}
Tipo: ${v.tipo}
Carrera objetivo: ${v.carreraObjetivo || 'cualquiera'}
Ubicación: ${v.ubicacion || 'no indicada'}

Responde solo con JSON: {"descripcion": "..."}`;
  const r = await pedirJSON(prompt);
  return String(r.descripcion || '').slice(0, 5000);
}
