// Juego "Ruta del Perú" y tarjeta de puntos (window.ANV_juego). Solo para el pasajero y solo con el viaje en curso.
// Vive en una capa propia, debajo del chat y de las llamadas (z-index menor), para no taparlos nunca.
// Los puntos los decide la base de datos (firestore.rules); aquí solo se muestran.
import { PREGUNTAS, FOTOS } from './preguntas.js';
import { DEMO } from './demo.js';

// Deben coincidir con firestore.rules.
export const REGLAS = { meta: 5000, cada: 5, gana: 50, porViaje: 30, alDia: 600, cubre: 15 };

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const btn = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; };
const ic = (d) => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const miles = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const mezcla = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

const CSS = `
.jg,.jg *{box-sizing:border-box}
.jg{position:absolute;inset:0;z-index:2800;background:var(--f);color:#fff;display:flex;flex-direction:column;overflow:hidden;text-align:left;letter-spacing:-.01em}
.jg button{border:none;font:inherit;color:inherit;padding:0}
.jg-ft{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 22%}
.jg-so{position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,.62),rgba(0,0,0,0) 24%,rgba(0,0,0,0) 40%,rgba(0,0,0,.86) 74%)}
.jg-h{position:relative;z-index:2;flex:none;display:flex;align-items:center;gap:8px;padding:12px 14px 8px}
.jg-h button{min-height:44px;border-radius:999px;background:rgba(0,0,0,.34);display:flex;align-items:center;justify-content:center;gap:6px;padding:0 14px 0 10px;font-size:15px;font-weight:600}
.jg-h .ch{width:44px;padding:0;margin-left:auto}.jg-h .so{background:#d32f2f;padding:0 15px;font-weight:700}
.jg-r{position:relative;z-index:2;flex:none;display:flex;align-items:center;gap:12px;padding:4px 18px 0;font-size:14px;font-weight:600}
.jg-p{flex:1;display:flex;gap:5px}.jg-p i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.28)}.jg-p i.on{background:#f0cd8a}
.jg-c{position:relative;z-index:2;flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;justify-content:flex-end;padding:16px 18px 22px;gap:10px}
.jg-c.t{justify-content:center}
.jg-k{font-size:15px;font-weight:600;color:#f0cd8a}
.jg h3{margin:0 0 8px;font-size:27px;line-height:1.18;font-weight:700;letter-spacing:-.025em;text-wrap:balance}
.jg-o{display:grid;gap:9px}.foto .jg-o{grid-template-columns:1fr 1fr}
.jg-o button{min-height:58px;border-radius:17px;background:#fff;color:#111;font-size:16px;line-height:1.2;font-weight:600;padding:9px 16px;text-align:left}
.foto .jg-o button{text-align:center;font-size:15px;padding:8px 10px}
.jg-o button:active{transform:scale(.98)}
.jg-o button.si{background:#1e8a47;color:#fff}.jg-o button.no{background:#c62828;color:#fff}.jg-o button.ap{background:rgba(255,255,255,.3);color:#fff}
.jg-d{background:#fff;color:#111;border-radius:20px;padding:15px 16px;display:flex;flex-direction:column;gap:5px;font-size:15px;line-height:1.4;animation:jgs .22s ease-out}
.jg-d b{font-size:18px}.jg-d .av{color:#a02020;font-weight:600;font-size:14px}
.jg .sg{min-height:52px;border-radius:999px;background:#111;color:#fff;font-size:16px;font-weight:700;margin-top:8px}
.jg-n{font-size:12px;opacity:.8}
.jg-g{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;font-size:17px;line-height:1.45}
.jg-g .nu{font-size:76px;line-height:1;font-weight:800;letter-spacing:-.05em;color:#f0cd8a;animation:jgn .45s cubic-bezier(.2,1.4,.4,1)}
.jg-g img{width:148px;height:148px;border-radius:50%;border:5px solid #f0cd8a;object-fit:cover}
.jg-g p{margin:0;max-width:300px}.jg-g .sg{background:#f0cd8a;color:#111;width:100%;margin-top:18px}
@keyframes jgs{from{transform:translateY(18px);opacity:0}}@keyframes jgn{from{transform:scale(.5);opacity:0}}
@media (prefers-reduced-motion:reduce){.jg *{animation:none!important}}
`;
const TEMA = { l: ['Lugares', '#0d4a4f'], c: ['Comida', '#7c2d14'], u: ['Cultura', '#4a2670'], h: ['Historia', '#1d3a6b'] };

// ---------- Tarjeta: el mapa del Perú con diez paradas, una cada 500 puntos ----------
const PARADAS = [
  ['Máncora', 'mancora', -81.05, -4.1], ['Kuélap', 'kuelap', -77.92, -6.42], ['Chan Chan', 'chanchan', -79.07, -8.1], ['Laguna 69', 'laguna69', -77.6, -9.0],
  ['Lima', 'lima', -77.03, -12.05], ['Paracas', 'paracas', -76.25, -13.85], ['Nasca', 'nasca', -75.1, -14.7], ['Misti', 'misti', -71.4, -16.3],
  ['Titicaca', 'titicaca', -69.8, -15.7], ['Machu Picchu', 'machu', -72.54, -13.16]
];
const PERU = [[-80.3, -3.4], [-80.45, -4.45], [-79.6, -4.45], [-79, -5], [-78.3, -3.4], [-77.8, -3], [-76.6, -2.6], [-75.55, -1.55], [-75.2, -0.97], [-75.3, -0.1], [-74.8, -0.2], [-73.6, -1.25], [-73.1, -2.3], [-72.3, -2.45], [-71.4, -2.35], [-70.1, -2.7], [-70.7, -3.8], [-69.95, -4.3], [-70.8, -4.2], [-72, -4.6], [-72.9, -5.2], [-73.2, -6], [-73.1, -6.5], [-73.75, -7], [-73.7, -7.4], [-74, -7.55], [-73, -9], [-73.2, -9.4], [-72.3, -10], [-71.3, -10], [-70.6, -9.6], [-70.6, -11], [-69.55, -10.95], [-68.7, -12.5], [-69, -13.6], [-68.9, -14.5], [-69.3, -15], [-69.4, -15.6], [-68.95, -16.2], [-69.6, -17.3], [-69.85, -18.1], [-70.35, -18.35], [-71.4, -17.75], [-72.5, -17.1], [-73.8, -16.3], [-75.2, -15.4], [-76, -14.7], [-76.3, -13.9], [-76.5, -13], [-77.15, -12.05], [-77.65, -11.2], [-78.2, -10], [-78.6, -9], [-79.4, -7.9], [-79.95, -7], [-81.1, -6.1], [-80.9, -5.7], [-81.2, -5], [-81.3, -4.6], [-80.9, -3.95]];
const xy = ([x, y]) => [((x + 81.9) * 10.4).toFixed(1), (-y * 10.4 + 4).toFixed(1)];
function mapa(puntos) {
  const n = Math.min(10, Math.floor(puntos / 500)), p = PARADAS.map((q) => xy([q[2], q[3]])), linea = (l) => l.map((a) => a.join(' ')).join('L');
  const s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 200"><path d="M' + linea(PERU.map(xy)) + 'Z" fill="#f0cd8a" fill-opacity=".13" stroke="#f0cd8a" stroke-opacity=".55" stroke-width="1" stroke-linejoin="round"/>'
    + '<path d="M' + linea(p) + '" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="1.6" stroke-dasharray="1 4" stroke-linecap="round"/>'
    + (n > 1 ? '<path d="M' + linea(p.slice(0, n)) + '" fill="none" stroke="#f0cd8a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' : '')
    + p.map((a, i) => '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + (i === 9 ? 6 : 4) + '" fill="' + (i < n ? '#f0cd8a' : '#17322f') + '" stroke="#f0cd8a" stroke-width="1.6"/>').join('') + '</svg>';
  return 'data:image/svg+xml,' + encodeURIComponent(s);
}
// Todo lo que muestra la tarjeta, según los puntos.
function tarjeta(p) {
  const puntos = (p && p.puntos) || 0, viajes = Math.floor(puntos / REGLAS.meta), resto = viajes ? REGLAS.meta : puntos;
  const n = Math.min(10, Math.floor(puntos / 500));
  return {
    puntos: miles(puntos), mapa: mapa(puntos), ancho: Math.round(resto / REGLAS.meta * 100), viajes,
    frase: viajes ? (viajes === 1 ? 'Tienes 1 viaje gratis' : 'Tienes ' + viajes + ' viajes gratis') : 'Te faltan ' + miles(REGLAS.meta - puntos) + ' para tu viaje gratis',
    parada: n ? PARADAS[n - 1][0] : 'Inicio de la ruta',
    sellos: PARADAS.map((q, i) => ({ nombre: q[0], img: 'icons/juego/' + q[1] + '.webp', meta: miles((i + 1) * 500), op: i < n ? 1 : 0.38, gris: i < n ? 0 : 1, borde: i < n ? '#B08D57' : '#D1D1D6' }))
  };
}

// ---------- Elegir preguntas: primero las que esta persona no ha visto ----------
const K = 'anv-juego';
const leer = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
const guardar = (o) => { try { localStorage.setItem(K, JSON.stringify({ ...leer(), ...o })); } catch (e) {} };
function siguiente(n) {
  let vistas = leer().vistas || [];
  const foto = n % 3 === 0, todas = foto ? FOTOS.map((f) => 'f' + f[0]) : PREGUNTAS.map((q) => 'p' + PREGUNTAS.indexOf(q));
  let libres = todas.filter((id) => !vistas.includes(id));
  if (!libres.length) { const ult = vistas.filter((id) => id[0] === todas[0][0]).slice(-8); vistas = vistas.filter((id) => id[0] !== todas[0][0]).concat(ult); libres = todas.filter((id) => !ult.includes(id)); }
  const id = libres[Math.floor(Math.random() * libres.length)];
  guardar({ vistas: vistas.concat(id) });
  if (foto) {
    const f = FOTOS.find((x) => 'f' + x[0] === id), otras = [], grupos = new Set([f[4]]);
    mezcla(FOTOS).forEach((x) => { if (otras.length < 3 && !grupos.has(x[4])) { otras.push(x[1]); grupos.add(x[4]); } });
    return { img: 'icons/peru/' + f[0] + '.webp', tema: 'Adivina el lugar', color: '#111', t: '¿Qué lugar del Perú es?', ok: f[1], ops: mezcla([f[1], ...otras]), dato: 'Está en ' + f[2] + '. ' + f[3] };
  }
  const q = PREGUNTAS[+id.slice(1)];
  return { tema: TEMA[q[0]][0], color: TEMA[q[0]][1], t: q[1], ok: q[2][0], ops: mezcla(q[2]), dato: q[3] };
}

class Juego {
  constructor(id, o) {
    Object.assign(this, { id, o, n: 0, ok: 0, cola: Promise.resolve(), prox: null });
    const g = leer(); this.ganado = g.viaje === id ? g.ganado || 0 : 0; if (g.viaje !== id) guardar({ viaje: id, ganado: 0 });
    // Al abrir retoma lo ya jugado en este viaje; después manda la cuenta de la pantalla.
    this.unsub = window.ANV.watchJuego(id, (d) => { if (this.pend) return; this.n = d.n; this.ok = d.ok; this.avisa(); });
    this.avisa();
  }
  avisa() { this.o.onChange({ n: this.n, ok: this.ok, ganado: this.ganado, faltan: REGLAS.cada - this.ok % REGLAS.cada, fin: this.n >= REGLAS.porViaje }); }
  stop() { this.muerto = true; this.unsub(); this.cerrar(true); }

  abrir() {
    if (this.root) return;
    if (!this.css) { this.css = true; if (!document.getElementById('jg-css')) { const s = el('style'); s.id = 'jg-css'; s.textContent = CSS; document.head.appendChild(s); } }
    const r = this.root = el('section', 'jg'); r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Juego Ruta del Perú');
    document.querySelector('#phone-pasajero .frame').appendChild(r);
    history.pushState({ anvJuego: 1 }, '');
    this.pregunta();
  }
  cerrar(quieto) {
    if (!this.root) return;
    this.root.remove(); this.root = null;
    if (quieto && history.state && history.state.anvJuego) history.back();
  }
  marco(color, img) {
    const r = this.root; r.replaceChildren(); r.style.setProperty('--f', color); r.className = 'jg' + (img ? ' foto' : '');
    if (img) { const i = el('img', 'jg-ft'); i.src = img; i.alt = 'Lugar por adivinar'; r.append(i, el('div', 'jg-so')); }
    const h = el('div', 'jg-h'), v = btn('', '', () => history.back()), so = btn('so', 'SOS', () => { this.cerrar(true); this.o.onSos(); });
    v.innerHTML = ic('<path d="M15 5l-7 7 7 7"/>') + 'Mi viaje';
    const c = btn('ch', '', () => window.ANV_chat.open('pasajero')); c.innerHTML = ic('<path d="M4 20l1.3-4A8 8 0 1 1 8.300 19z"/>'); c.setAttribute('aria-label', 'Abrir chat con tu conductor');
    h.append(v, c, so); r.append(h);
  }
  avance() {
    const f = el('div', 'jg-r'), p = el('div', 'jg-p'), k = this.ok % REGLAS.cada; p.setAttribute('role', 'img'); p.setAttribute('aria-label', k + ' de ' + REGLAS.cada + ' aciertos para sumar ' + REGLAS.gana + ' puntos');
    for (let i = 0; i < REGLAS.cada; i++) p.append(el('i', i < k ? 'on' : ''));
    f.append(p, el('span', '', '+' + REGLAS.gana + ' pts')); return f;
  }
  pregunta() {
    if (!this.root) return;
    if (this.n >= REGLAS.porViaje) return this.final();
    const q = this.prox || siguiente(this.n); this.prox = q;
    this.marco(q.color, q.img);
    const c = el('div', 'jg-c'), o = el('div', 'jg-o'); let bar = this.avance();
    q.ops.forEach((t) => o.append(btn('', t, (e) => {
      if (this.prox !== q) return;
      this.prox = null; const bien = t === q.ok;
      o.querySelectorAll('button').forEach((b) => { b.disabled = true; b.className = b.textContent === q.ok ? 'si' : b === e.currentTarget ? 'no' : 'ap'; });
      this.n++; if (bien) this.ok++;
      const cinco = bien && this.ok % REGLAS.cada === 0, d = el('div', 'jg-d'), av = el('span', 'av'); av.hidden = true;
      d.setAttribute('role', 'status');
      d.append(el('b', '', bien ? '¡Correcto!' : 'Era ' + q.ok), el('span', '', q.dato), av);
      const sg = btn('sg', cinco ? 'Ver mis puntos' : 'Siguiente', () => (cinco ? this.premio(listo) : this.pregunta())); d.append(sg);
      if (q.img) c.querySelector('h3').remove();
      c.append(d); c.scrollTop = c.scrollHeight;
      if (cinco) bar.querySelectorAll('i').forEach((i) => { i.className = 'on'; }); else { const nb = this.avance(); bar.replaceWith(nb); bar = nb; }
      const listo = this.enviar(bien); listo.then((r) => { if (!r.ok) { av.textContent = r.error; av.hidden = false; } });
      if (this.n < REGLAS.porViaje) { this.prox = siguiente(this.n); if (this.prox.img) new Image().src = this.prox.img; }
      sg.focus({ preventScroll: true });
    })));
    c.append(el('span', 'jg-k', q.tema + ' · ' + (this.n + 1) + ' de ' + REGLAS.porViaje), el('h3', '', q.t), o);
    if (q.img) c.append(el('span', 'jg-n', 'Imagen ilustrativa'));
    this.root.append(bar, c);
  }
  // Las respuestas se guardan en orden. La base de datos exige unos segundos entre una y otra.
  enviar(bien) {
    this.pend = (this.pend || 0) + 1;
    const r = this.cola.then(async () => {
      if (this.muerto) return { ok: false, error: 'El viaje terminó.' };
      const espera = (this.t || 0) + 3400 - Date.now(); if (espera > 0) await new Promise((ok) => setTimeout(ok, espera));
      const x = await window.ANV.responder(this.id, bien); this.t = Date.now();
      if (x.gano) { this.ganado += x.gano; guardar({ viaje: this.id, ganado: this.ganado }); }
      if (!x.ok && this.pend === 1) { const d = await window.ANV.juegoDe(this.id); if (d) { this.n = d.n; this.ok = d.ok; } }
      return x;
    }).catch(() => ({ ok: false, error: 'Sin conexión: esta respuesta no contó.' })).then((x) => { this.pend--; if (!this.muerto) this.avisa(); return x; });
    this.cola = r; return r;
  }
  async premio(listo) {
    this.marco('#0d2b2a'); const c = el('div', 'jg-c t'), g = el('div', 'jg-g'); g.setAttribute('role', 'status'); c.append(g); this.root.append(c);
    g.append(el('p', '', 'Guardando tus puntos…'));
    const r = await listo; if (!this.root) return;
    if (this.id === DEMO) return g.replaceChildren(el('h3', '', '¡' + REGLAS.cada + ' aciertos!'), el('p', '', 'En un viaje real habrías ganado ' + REGLAS.gana + ' puntos. En la demostración no se suman.'), btn('sg', 'Seguir jugando', () => this.pregunta()));
    const p = window.ANV.puntos || { puntos: 0 }, t = tarjeta(p), par = PARADAS[Math.min(10, Math.floor(p.puntos / 500)) - 1], nueva = r.gano && p.puntos % 500 < REGLAS.gana && par;
    g.replaceChildren();
    if (nueva) { const i = el('img'); i.src = 'icons/juego/' + par[1] + '.webp'; i.alt = ''; g.append(i); }
    if (r.gano) g.append(el('span', 'nu', '+' + r.gano), el('p', '', nueva ? 'Llegaste a ' + par[0] + ' en tu ruta. ' + t.frase + '.' : 'Ya tienes ' + t.puntos + ' puntos. ' + t.frase + '.'));
    else g.append(el('h3', '', r.ok ? 'Llegaste al máximo de hoy' : 'No se guardaron los puntos'), el('p', '', r.ok ? 'Ya sumaste ' + REGLAS.alDia + ' puntos hoy. Puedes seguir jugando y mañana vuelves a sumar.' : r.error));
    g.append(btn('sg', 'Seguir jugando', () => this.pregunta()));
  }
  final() {
    this.marco('#0d2b2a'); const c = el('div', 'jg-c t'), g = el('div', 'jg-g');
    g.append(el('h3', '', 'Completaste la ruta de este viaje'), el('span', 'nu', this.ok + '/' + REGLAS.porViaje), el('p', '', 'Ganaste ' + this.ganado + ' puntos. En tu próximo viaje hay más preguntas.'), btn('sg', 'Volver a mi viaje', () => history.back()));
    c.append(g); this.root.append(c);
  }
}

let actual = null;
window.ANV_juego = {
  REGLAS, tarjeta,
  start(id, o) { if (actual && actual.id === id) return; this.stop(); actual = new Juego(id, o); },
  stop() { if (actual) { const a = actual; actual = null; a.stop(); } },
  open() { if (actual) actual.abrir(); }
};
// "Atrás" cierra el juego. Si encima estaba el chat, solo se cierra el chat y el juego sigue.
window.addEventListener('popstate', () => {
  const enJuego = !!(history.state && history.state.anvJuego);
  if (enJuego && !(actual && actual.root)) history.back();
  else if (!enJuego && actual && actual.root && !(history.state && history.state.anvChat)) actual.cerrar();
});
