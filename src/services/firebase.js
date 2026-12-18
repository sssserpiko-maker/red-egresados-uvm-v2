// Inicialización única de Firebase: Auth, Firestore (con caché sin conexión), App Check y AI Logic
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';

const env = import.meta.env;

export const firebaseApp = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});

// App Check protege la API de Gemini contra uso desde apps no autorizadas
if (env.VITE_APPCHECK_DEBUG_TOKEN) {
  // Token de depuración registrado en la consola (desarrollo y APK del proyecto)
  globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN = env.VITE_APPCHECK_DEBUG_TOKEN;
}
if (env.VITE_APPCHECK_DEBUG_TOKEN || env.VITE_RECAPTCHA_ENTERPRISE_KEY) {
  initializeAppCheck(firebaseApp, {
    provider: new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_ENTERPRISE_KEY || 'sin-clave'),
    isTokenAutoRefreshEnabled: true,
  });
}

// Sesión persistente también dentro del WebView de Android (Capacitor)
export const auth = initializeAuth(firebaseApp, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
});

// Caché local: la app muestra los últimos datos aunque no haya conexión
export const db = initializeFirestore(firebaseApp, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

// Gemini mediante Firebase AI Logic (Gemini Developer API)
const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });
export const modeloGemini = getGenerativeModel(ai, {
  model: env.VITE_GEMINI_MODEL || 'gemini-2.5-flash',
  generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
});

export const DOMINIO_INSTITUCIONAL = (env.VITE_DOMINIO_INSTITUCIONAL || 'my.uvm.edu.mx').toLowerCase();
