# Página web de ANAVRIN DRIVE

Página pública de presentación, en https://viaja.anavrinengineering.com (hosting de Hostinger, sitio aparte de los demás subdominios).
Son archivos simples, sin compilación. La app sigue en GitHub Pages.

Publicar un cambio: unir a `main` y volver a desplegar el repositorio en Hostinger (conector: `hosting_git_deploy-website-repository`
con dominio `viaja.anavrinengineering.com`, rama `main` y carpeta `publicado`; o en hPanel, sección Git). Unir a `main` no basta.

El `.htaccess` de `public_html` muestra solo `publicado/sitio`; el resto del repositorio no se sirve. No borrarlo.

- Los botones abren la app en su dirección de GitHub Pages. Cuando `drive.anavrinengineering.com` esté activo, GitHub redirige solo.
- Cuando la app salga en Google Play, cambiar los dos "Pronto en Google Play" y la primera pregunta frecuente de `index.html`.
- `terminos.html` es un borrador: falta la revisión del dueño.
- Créditos de fotos e imágenes: al pie de `index.html`.
