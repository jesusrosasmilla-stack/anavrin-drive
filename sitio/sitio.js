// Portada: cambia la señal en los dos teléfonos. Lugares y colores: combinaciones que usa la app (web/lugares.js y web/chat.js).
const COLOR = { morado: '#6A3FB5', turquesa: '#007C89', azul: '#1565C0', verde: '#1E7B3C', naranja: '#B4540A', fucsia: '#AD1457' };
const SENALES = [['Machu Picchu', 'machu', 'morado'], ['Lago Titicaca', 'titicaca', 'azul'], ['Vinicunca', 'vinicunca', 'fucsia'], ['Kuélap', 'kuelap', 'turquesa'], ['Máncora', 'mancora', 'naranja'], ['Laguna Humantay', 'humantay', 'verde']];
let actual = 0;
document.getElementById('muda').addEventListener('click', () => {
  actual = (actual + 1) % SENALES.length;
  const [nombre, foto, color] = SENALES[actual], src = 'img/peru-' + foto + '.webp', img = new Image();
  const pinta = () => {
    document.documentElement.style.setProperty('--senal', COLOR[color]);
    document.querySelectorAll('.s-foto').forEach((i) => { i.src = src; });
    document.querySelectorAll('.s-nombre').forEach((n) => { n.textContent = nombre + ' en ' + color; });
  };
  img.onload = pinta; img.onerror = pinta; img.src = src;
});

// Muestra del juego.
const LUGARES = [['Huacachina', 'huacachina'], ['Volcán Misti', 'misti'], ['Líneas de Nasca', 'nasca'], ['Kuélap', 'kuelap'], ['Vinicunca', 'vinicunca'], ['Lago Titicaca', 'titicaca'], ['Laguna Humantay', 'humantay'], ['Machu Picchu', 'machu']];
const ops = document.getElementById('j-ops'), msg = document.getElementById('j-msg'), otra = document.getElementById('j-otra'), foto = document.getElementById('j-foto');
const mezcla = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
let turno = 0;
function ronda() {
  const [bien, archivo] = LUGARES[turno % LUGARES.length];
  foto.src = 'img/peru-' + archivo + '.webp';
  otra.hidden = true;
  msg.textContent = 'Pruébalo aquí, sin puntos.';
  const nombres = mezcla([bien, ...mezcla(LUGARES.map((l) => l[0]).filter((n) => n !== bien)).slice(0, 3)]);
  ops.replaceChildren(...nombres.map((n) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = n;
    b.addEventListener('click', () => {
      ops.querySelectorAll('button').forEach((o) => { o.disabled = true; if (o.textContent === bien) o.classList.add('si'); });
      if (n !== bien) b.classList.add('no');
      msg.textContent = n === bien ? '¡Correcto! Es ' + bien + '.' : 'Era ' + bien + '.';
      otra.hidden = false; otra.focus({ preventScroll: true });
    });
    return b;
  }));
}
otra.addEventListener('click', () => { turno++; ronda(); });
ronda();

// Pantallas en grande.
const grande = document.getElementById('grande');
document.getElementById('rollo').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const de = b.querySelector('img'), a = grande.querySelector('img');
  a.src = de.src; a.alt = de.alt; grande.showModal();
});
grande.addEventListener('click', () => grande.close());
