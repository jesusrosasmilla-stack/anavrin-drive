# Activar la versión real de ANAVRIN DRIVE

Mientras `config.js` tenga `null`, la web funciona como prototipo. Para activarla:

## 1. Lo que hace el dueño de la cuenta (una sola vez)

1. Crear un proyecto en https://console.firebase.google.com (por ejemplo `anavrin-drive`).
2. Activar el plan **Blaze** (pago por uso) y poner una alerta de presupuesto (por ejemplo US$20).
   - SMS a Perú: US$0.10 cada uno; los primeros 10 del día son gratis.
   - Firestore: gratis hasta 50,000 lecturas y 20,000 escrituras diarias.
   - Cloud Functions: gratis hasta 2 millones de llamadas al mes.
3. **Authentication > Método de acceso**: activar **Teléfono** y **Google**.
   En **Configuración > Dominios autorizados** agregar `jesusrosasmilla-stack.github.io` y `drive.anavrinengineering.com`.
   El dominio propio también va en los orígenes de JavaScript del cliente OAuth web (Google Cloud > Clientes).
   En **Configuración > Política de regiones de SMS** permitir solo Perú (evita fraude con SMS).
4. **Firestore Database > Crear base de datos** en `southamerica-west1` (Santiago), modo producción.
5. **Configuración del proyecto > Tus apps > Web (</>)**: registrar la app y copiar el bloque `firebaseConfig` en `config.js`.
   Estos valores son públicos por diseño; la seguridad está en `firestore.rules`.

## 2. Publicar reglas y funciones automáticamente

1. En Google Cloud, crear una cuenta de servicio con los roles *Firebase Admin* y *Cloud Functions Admin*
   (y *Service Account User*), y descargar su clave JSON.
2. En GitHub: **Settings > Secrets and variables > Actions**
   - Secreto `FIREBASE_SERVICE_ACCOUNT`: el contenido del JSON (nunca subirlo al repositorio).
   - Variable `FIREBASE_PROJECT_ID`: el id del proyecto.
3. Cada cambio en `main` a reglas o funciones se prueba y se publica solo (`.github/workflows/firebase.yml`).

## 3. Primer administrador

1. Abrir la web, pestaña **Administrador**, y entrar con Google.
2. La página muestra el código de la cuenta (`admins/XXXX`).
3. En Firestore, crear la colección `admins` con un documento cuyo id sea ese código (sin campos).
4. Volver a cargar: el panel muestra pasajeros y conductores y permite aprobar o rechazar.

## Cómo funciona

| Parte | Dónde |
| --- | --- |
| Ingreso con celular (SMS) y Google, unidos en una cuenta | `web/backend.js` (`sendCode`, `confirmCode`, `google`) |
| Pasajeros `users/{uid}`, conductores `drivers/{uid}` | `firestore.rules` |
| Conductores en línea `online/{uid}` (solo aprobados, solo en Perú) | `web/backend.js`, `shell.html` |
| Viajes `trips/{id}` y calificaciones `trips/{id}/ratings/{uid}` | `firestore.rules` |
| Juego del viaje, puntos `puntos/{uid}` y viaje gratis (montos en `REGLAS`; deben coincidir con las reglas) | `web/juego.js`, `web/preguntas.js`, `firestore.rules` |
| Contadores por ciudad `stats/{ciudad}` y promedios `public/{uid}` | `functions/index.js` |

## Probar sin costo en tu computadora

Requiere Node 22 y Java 25.

```
npm install && (cd functions && npm install)
npm run build          # empaqueta web/backend.js y regenera index.html
npm test               # pruebas de las reglas de seguridad
npm run emulators      # emuladores locales
python3 -m http.server 8000   # luego abrir http://localhost:8000/?emulador=1
```

Con `?emulador=1` los códigos SMS no se envían: aparecen en http://localhost:4000/auth.
