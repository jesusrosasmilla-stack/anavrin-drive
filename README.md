# ANAVRIN DRIVE

Web de ANAVRIN DRIVE: app del pasajero, app del conductor y panel de administrador. Publicada en GitHub Pages.

- `src/*.dc.html`: diseños de las dos apps.
- `shell.html`: página base, mapas, panel de administrador y aviso de nueva versión.
- `web/backend.js`: cuentas, base de datos, viajes y calificaciones con Firebase (se empaqueta en `vendor/anv-backend.js`).
- `web/manual-datos.js`: textos del manual de uso que se ve en la app. `manual/`: sus capturas y el PDF, que se rehace con `npm run manual` (necesita Playwright).
- `config.js`: configuración pública de Firebase. Vacía = modo prototipo.
- `firestore.rules`, `functions/`: seguridad y contadores en el servidor.
- `npm run build`: regenera `vendor/anv-backend.js` e `index.html`.

Para activar la versión real, sigue [docs/CONFIGURAR.md](docs/CONFIGURAR.md).
