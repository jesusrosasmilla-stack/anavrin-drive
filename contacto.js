// Correo público de soporte de ANAVRIN DRIVE (el mismo que se pone en la ficha de Play Store).
// Mientras esté vacío, los enlaces de contacto no se muestran como correo.
const ANAVRIN_CONTACTO = 'soporte@anavrinengineering.com';
document.querySelectorAll('#contacto').forEach((a) => {
  if (ANAVRIN_CONTACTO) { a.href = 'mailto:' + ANAVRIN_CONTACTO; a.textContent = ANAVRIN_CONTACTO; }
});
