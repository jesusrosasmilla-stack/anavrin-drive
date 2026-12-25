# Publicar ANAVRIN DRIVE en Google Play

La app de Android (`android/`) es una *Trusted Web Activity*: abre la web publicada en Chrome a pantalla
completa, sin barra de direcciones. Por eso todo lo de la web se actualiza solo en los teléfonos, incluido
el logo dentro de la app. El ícono de la pantalla del teléfono lo fija Android al instalar: cambia solo
con una nueva versión en Play.

## Lo que solo puede hacer el dueño

1. **Cuenta de desarrollador**: https://play.google.com/console/signup — pago único de US$25 y
   verificación de identidad (DNI y, si es cuenta personal, prueba de dirección). Google puede tardar días.
   Las cuentas personales nuevas deben hacer una **prueba cerrada con 12 personas durante 14 días**
   antes de poder publicar para todos.
2. **Secretos para firmar** en GitHub (*Settings > Secrets and variables > Actions > New repository secret*):
   - `ANDROID_KEYSTORE_BASE64`: el contenido de `ANDROID_KEYSTORE_BASE64.txt`.
   - `ANDROID_KEYSTORE_PASSWORD`: el contenido de `ANDROID_KEYSTORE_PASSWORD.txt`.
   Guarda también `anavrin-upload.jks` y la contraseña en un lugar seguro (es la llave de subida).
3. En Play Console: crear la app, llenar la ficha con `play/FICHA.md` y subir el `.aab`.

## Compilar el paquete

GitHub > *Actions* > **App Android (Play Store)** > *Run workflow* (escribe la versión, por ejemplo 1.0.0).
Al terminar, descarga el artefacto `anavrin-drive-N` y sube el `.aab` a Play Console.

## Quitar la barra de direcciones (Digital Asset Links)

Chrome muestra la app a pantalla completa solo si el dominio confirma que la app es suya, con el archivo
`https://jesusrosasmilla-stack.github.io/.well-known/assetlinks.json` (en la raíz del dominio).
Como esta web vive en `/anavrin-drive/`, ese archivo va en un repositorio llamado
`jesusrosasmilla-stack.github.io`, o en un dominio propio (por ejemplo `anavrin.pe`).

1. Copia `play/assetlinks.json`.
2. En Play Console > *Integridad de la app* > *Firma de apps*, copia la huella **SHA-256** de la firma de Google
   y agrégala a la lista `sha256_cert_fingerprints`.
3. Ya está publicado en el repositorio `jesusrosasmilla-stack.github.io` (`.well-known/assetlinks.json`); actualiza ahí la lista.
   La web vive ahora en `drive.anavrinengineering.com` (archivo `CNAME`), que sirve su propia copia desde `.well-known/assetlinks.json`
   de este repositorio: mantén las dos listas iguales. La app 1.1.x aún abre la dirección antigua, que redirige a la nueva;
   para abrirla sin barra de direcciones hay que cambiar `host` y `startPath` en `android/app/build.gradle` y publicar otra versión.

## Cambiar el ícono del teléfono

1. Reemplaza `icons/logo.png` (cuadrado, fondo negro) y publica.
2. Ejecuta el flujo **App Android (Play Store)** con una versión nueva (por ejemplo 1.0.1).
3. Sube el `.aab` nuevo a Play. Los teléfonos se actualizan solos.

## Aviso para activar el GPS

Desde la versión 1.1.0, al abrir la app se piden el permiso de ubicación y encender el GPS con el aviso de Android
(`InicioActivity` y `ActivarUbicacionActivity`). La app abre la web con `gps=1`, y así la web sabe que su botón
"Activar ubicación" puede mostrar ese mismo aviso (`anavrindrive://ubicacion`). Las versiones anteriores muestran solo
el aviso de la web, con los pasos para encenderlo a mano.

Desde la 1.1.2, la app toma la posición mientras está al frente (hasta 5 segundos al abrir) y se la entrega a la web en
el fragmento de la dirección (`#gps=lat,lng,precisión,hora`). La web la usa y la borra de la dirección enseguida.
