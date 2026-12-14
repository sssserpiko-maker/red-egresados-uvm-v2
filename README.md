# Red Egresados UVM

Aplicación móvil tipo LinkedIn para recién egresados de la UVM: perfiles, conexiones, feed y bolsa de trabajo.

- **App:** React 18 + Vite, empaquetada para Android con **Capacitor** (APK) y también instalable como PWA.
- **Nube:** **Firebase**: Authentication (inicio de sesión), Cloud Firestore (base de datos), Hosting (versión web).
- **Google IA:** **Gemini** mediante **Firebase AI Logic** (mejorar perfil y redactar vacantes).

Toma una captura de pantalla en cada paso marcado con 📸: son la evidencia del punto 3.2.

---

## 1. Instalar el entorno

| Software | Para qué | Descarga |
| --- | --- | --- |
| Node.js 22 LTS | Ejecutar y compilar la app | https://nodejs.org |
| Git | Control de versiones | https://git-scm.com |
| VS Code | Editor | https://code.visualstudio.com |
| Firebase CLI | Publicar reglas y la web | `npm install -g firebase-tools` |
| Android Studio (incluye JDK 21 y SDK) | Compilar el APK | https://developer.android.com/studio |

📸 Terminal con `node -v`, `git --version` y `firebase --version`. 📸 Android Studio abierto.

## 2. Crear el proyecto de Firebase

1. Entra a https://console.firebase.google.com → **Agregar proyecto** → nombre `red-egresados-uvm` (Analytics opcional). 📸
2. **Authentication → Comenzar → Correo electrónico/contraseña → Habilitar.** 📸
3. **Firestore Database → Crear base de datos →** ubicación `nam5` o la más cercana → **modo producción**. 📸
4. **Configuración del proyecto (engrane) → Tus apps → Web (`</>`)** → registra la app → copia el objeto `firebaseConfig`. 📸
5. **AI Logic** (menú *IA* / *AI Services*) → **Comenzar** → elige **Gemini Developer API** (no requiere tarjeta). El asistente activa **App Check**. 📸
6. **App Check → Apps → tu app web → ⋮ → Administrar tokens de depuración → Agregar** → genera un token y cópialo. 📸

## 3. Configurar y ejecutar en la computadora

```bash
cd red-egresados-uvm
cp .env.example .env      # en Windows: copy .env.example .env
```

Llena `.env` con los valores de `firebaseConfig`, el dominio del correo institucional y el token de depuración de App Check.

> **Importante:** el dominio también está escrito en `firestore.rules` (función `correoInstitucional`). Si no es `uvm.edu.mx`, cámbialo en los dos lugares.

```bash
npm install
firebase login
firebase use --add          # elige tu proyecto
npm run deploy:reglas       # publica las reglas de seguridad 📸
npm run dev                 # abre http://localhost:5173 📸
```

Crea las cuentas de prueba desde la pantalla **Regístrate**:

- 2 o 3 egresados con correo institucional (o cambia temporalmente el dominio a uno que controlen, p. ej. `gmail.com`, en `.env` **y** en las reglas).
- 1 empresa con cualquier correo.

## 4. Generar el APK con Android Studio

```bash
npx cap add android         # solo la primera vez: crea la carpeta android/ 📸
npm run android:sync        # compila la web y la copia al proyecto Android
npm run android:open        # abre Android Studio
```

En Android Studio:

1. Espera a que termine **Gradle Sync** (barra inferior). 📸
2. Para probar: elige un emulador o un celular con *Depuración USB* y pulsa ▶ **Run**. 📸
3. Para el entregable: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**. 📸
4. El archivo queda en `android/app/build/outputs/apk/debug/app-debug.apk`. Súbanlo a Drive/OneDrive para la entrega.

Cada vez que cambien el código: `npm run android:sync` y vuelvan a compilar.

## 5. Publicar la versión web (para OWASP ZAP y la demo)

```bash
npm run deploy:web          # https://<tu-proyecto>.web.app 📸
```

## 6. Pruebas de seguridad (punto 3.3)

Usen la herramienta que indica su Unidad 4. Si no especifica, estas cubren lo que piden:

| Tipo | Herramienta | Qué hacer | Evidencia |
| --- | --- | --- | --- |
| Estática | **SonarQube Cloud** (sonarcloud.io) | Iniciar sesión con GitHub → *Analyze new project* → elegir el repositorio | 📸 Panel con *Security*, *Reliability* y *Security Hotspots* |
| Estática | `npm audit` | Ejecutar en la carpeta del proyecto | 📸 Resultado de la terminal |
| Estática + dinámica del APK | **MobSF** | `docker run -it -p 8000:8000 opensecurity/mobile-security-framework-mobsf` → abrir http://localhost:8000 → subir `app-debug.apk` | 📸 *Security Score* y hallazgos |
| Dinámica | **OWASP ZAP** | *Automated Scan* contra `https://<tu-proyecto>.web.app` | 📸 Pestaña *Alerts* |
| Dinámica | **Reglas de Firestore** | Consola → Firestore → Reglas → *Zona de pruebas de reglas* (Rules Playground) con los casos del documento | 📸 Cada simulación permitida/denegada |

## Estructura

```
src/
  services/      Capa de datos: un archivo por colección + firebase.js + ia.js
  context/       Sesión (AuthContext)
  pages/         Una pantalla por ruta
  components/    Layout, tarjetas, avatar…
firestore.rules  Reglas de seguridad (autorización y validación en la nube)
firebase.json    Hosting y encabezados de seguridad
capacitor.config.json  Configuración del APK
```
