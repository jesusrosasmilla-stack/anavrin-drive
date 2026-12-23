# Página web de ANAVRIN DRIVE

Página pública de presentación, en https://viaja.anavrinengineering.com (hosting de Hostinger, sitio aparte de los demás subdominios).
Son archivos simples, sin compilación. La app sigue en GitHub Pages.

Publicar un cambio: unir a `main` y ejecutar en el sitio `viaja.anavrinengineering.com` de Hostinger, dentro de su `public_html`:

```
curl -fsSL https://codeload.github.com/jesusrosasmilla-stack/anavrin-drive/tar.gz/main | tar xz --strip-components=2 --exclude=LEEME.md anavrin-drive-main/sitio
```

- Los botones abren la app en su dirección de GitHub Pages. Cuando `drive.anavrinengineering.com` esté activo, GitHub redirige solo.
- Cuando la app salga en Google Play, cambiar los dos "Pronto en Google Play" y la primera pregunta frecuente de `index.html`.
- `terminos.html` es un borrador: falta la revisión del dueño.
- Créditos de fotos e imágenes: al pie de `index.html`.
