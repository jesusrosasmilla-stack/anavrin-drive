// Manual de uso dentro de la app (window.ANV_manual): lista con buscador, cada función con sus capturas y el PDF.
// Vive en una capa propia, como el chat. El botón "atrás" del celular vuelve de la foto a la función, de ahí a la lista y luego a la app.
import { frameOf, isDark, el, btn, svg, IC } from './chat.js';
import { BASICO, CAPITULOS, foto } from './manual-datos.js';

const PDF = 'manual/Manual-ANAVRIN-DRIVE.pdf';
const CSS = `
.mn,.mn *{box-sizing:border-box}
.mn{--bg:#fff;--tx:#111;--mut:#6b6b70;--card:#f2f2f7;--ln:rgba(0,0,0,.1);--gold:#8a6420;--ojo:#faf3e3;--on:#111;--onx:#fff;position:absolute;inset:0;z-index:3000;background:var(--bg);color:var(--tx);font-size:16px;line-height:1.45;text-align:left;letter-spacing:-.01em}
.mn.dk{--bg:#000;--tx:#f5f5f7;--mut:#a9a9b0;--card:#161618;--ln:rgba(255,255,255,.1);--gold:#d9b97e;--ojo:#211c11;--on:#d9b97e;--onx:#000}
.mn button,.mn a{font:inherit;color:inherit;border:none;background:none;padding:0;text-align:left;text-decoration:none}
.mn button:focus-visible,.mn a:focus-visible,.mn input:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.mn-v{position:absolute;inset:0;display:flex;flex-direction:column;background:var(--bg);outline:none}
.mn-h{flex:none;display:flex;align-items:center;gap:10px;padding:14px 20px 10px}
.mn-h b{flex:1;min-width:0;font-size:22px;line-height:1.2;font-weight:700;letter-spacing:-.02em}
.mn .mn-r{width:44px;height:44px;border-radius:50%;background:var(--card);display:flex;align-items:center;justify-content:center;flex:none}
.mn-l{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 20px 28px;display:flex;flex-direction:column;gap:14px}
.mn-l>*{flex:none}
.mn-b{flex:none;display:flex;flex-direction:column;gap:10px;padding:0 20px 12px}
.mn-q{display:flex;align-items:center;gap:10px;min-height:50px;border-radius:16px;background:var(--card);padding:0 4px 0 14px;color:var(--mut)}
.mn-q input{flex:1;min-width:0;border:none;outline:none!important;background:none;color:var(--tx);font:inherit;font-size:16px;height:50px;padding:0;-webkit-appearance:none;appearance:none}.mn-q:focus-within{box-shadow:0 0 0 2px var(--gold)}
.mn-q input::placeholder{color:var(--mut);opacity:1}.mn-q input::-webkit-search-cancel-button{display:none}
.mn-q button{width:44px;height:44px;display:flex;align-items:center;justify-content:center}.mn-q button[hidden]{display:none}
.mn-s{display:flex;gap:2px;border-radius:14px;background:var(--card);padding:3px}
.mn-s button{flex:1;min-height:44px;border-radius:11px;text-align:center;font-size:15px;font-weight:600}
.mn-s button[aria-pressed=true]{background:var(--on);color:var(--onx)}
.mn-c{border-radius:20px;background:var(--card);padding:16px}
.mn-k{margin:0;font-size:19px;line-height:1.25;font-weight:700;letter-spacing:-.02em}
.mn-l>.mn-k{margin-top:12px}.mn-l>.mn-k+p{margin:-10px 0 0;font-size:14px;color:var(--mut)}
.mn ol{margin:0;padding:0;list-style:none;counter-reset:n;display:flex;flex-direction:column;gap:10px}
.mn li{counter-increment:n;display:flex;gap:12px}.mn li:before{content:counter(n);flex:none;width:26px;height:26px;border-radius:50%;background:var(--on);color:var(--onx);font-size:14px;line-height:26px;font-weight:700;text-align:center}
.mn-c ol{margin-top:12px;font-size:15px}
.mn-g{border-radius:20px;background:var(--card);overflow:hidden}
.mn .mn-t{display:flex;align-items:center;gap:12px;width:100%;min-height:68px;padding:8px 14px 8px 10px}.mn-t+.mn-t{border-top:1px solid var(--ln)!important}
.mn-t img{width:44px;height:52px;border-radius:10px;object-fit:cover;object-position:top;background:var(--bg);flex:none}
.mn-t span{flex:1;min-width:0;font-weight:600;line-height:1.3}.mn-t small{display:block;font-size:13px;font-weight:400;color:var(--mut)}.mn-t svg{flex:none;color:var(--mut)}
.mn .mn-p{display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;border-radius:999px;background:var(--on);color:var(--onx);font-weight:650}
.mn-n{margin:0;font-size:14px;color:var(--mut)}
.mn-f{display:flex;gap:12px;overflow-x:auto;margin:0 -20px;padding:2px 20px;scroll-snap-type:x proximity}
.mn-f.una{justify-content:center}
.mn-f button{flex:none;width:210px;border-radius:22px;overflow:hidden;border:1px solid var(--ln);background:var(--card);scroll-snap-align:center;align-self:flex-start;cursor:zoom-in}
.mn-f img{display:block;width:100%;height:auto}
.mn-l h3{margin:8px 0 -6px;font-size:15px;font-weight:700;color:var(--gold)}.mn-l>p{margin:0}
.mn-o{border-radius:16px;background:var(--ojo);padding:13px 15px;font-size:15px}
.mn dl{margin:0;border-radius:20px;background:var(--card);padding:2px 16px}.mn dl div{display:flex;gap:12px;padding:11px 0}.mn dl div+div{border-top:1px solid var(--ln)}
.mn dt{width:38%;flex:none;font-weight:650}.mn dd{margin:0;flex:1;font-size:15px}
.mn-x{display:flex;gap:10px;margin-top:10px}.mn .mn-x button{flex:1;min-width:0;min-height:64px;border-radius:18px;background:var(--card);padding:10px 14px;font-size:15px;font-weight:600;line-height:1.25}.mn-x small{display:block;font-size:13px;font-weight:400;color:var(--mut)}.mn-x .si{text-align:right}
.mn-z{position:absolute;inset:0;background:#000;display:flex;align-items:center;justify-content:center;outline:none}
.mn-z img{max-width:100%;max-height:100%;object-fit:contain}
.mn .mn-z button{position:absolute;right:14px;top:14px;width:48px;height:48px;border-radius:50%;background:rgba(40,40,43,.9);color:#fff;display:flex;align-items:center;justify-content:center}
`;
const ICONO = { lupa: svg('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', 20), sig: svg('<path d="M9 5l7 7-7 7"/>', 18), baja: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', 22) };
const TEMAS = CAPITULOS.flatMap((c) => c.temas.map((t) => ({ ...t, cap: c })));
const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const indice = TEMAS.map((t) => ({ t, titulo: plano(t.titulo), todo: plano([t.titulo, t.para, ...(t.pasos || []), ...(t.tabla || []).flat(), t.ojo || ''].join(' ').replace(/\*/g, '')) }));

// *negrita* sin interpretar HTML.
const rico = (tag, cls, txt) => { const e = el(tag, cls); txt.split('*').forEach((p, i) => e.append(i % 2 ? el('b', '', p) : p)); return e; };
// La página de escritorio oculta los h2 de cada teléfono dentro de la app: aquí van como div con su nivel.
const titulo = (txt) => { const e = el('div', 'mn-k', txt); e.setAttribute('role', 'heading'); e.setAttribute('aria-level', '2'); return e; };
const lista = (pasos) => { const o = el('ol'); pasos.forEach((p) => { const l = el('li'); l.append(rico('span', '', p)); o.append(l); }); return o; };
const cabecera = (txt, volver) => { const h = el('div', 'mn-h'), b = el('b', '', txt); b.setAttribute('role', 'heading'); b.setAttribute('aria-level', '1'); h.append(btn('mn-r', 'Volver', IC.back, volver), b); return h; };
const atras = () => history.back();

let m = null; // abierto: { app, ver, root, cuerpo, busca, tema, zoom, antes }

function fila(t, conCap) {
  const b = btn('mn-t', '', '', () => ir({ tema: t.id })), i = el('img'), s = el('span', '', t.titulo);
  i.src = foto(t.id, 1); i.alt = ''; i.loading = 'lazy'; i.width = 44; i.height = 52;
  if (conCap) s.append(el('small', '', t.cap.titulo));
  b.append(i, s); b.insertAdjacentHTML('beforeend', ICONO.sig); return b;
}
function grupo(temas, conCap) { const g = el('div', 'mn-g'); temas.forEach((t) => g.append(fila(t, conCap))); return g; }

function pintaLista() {
  const c = m.cuerpo, q = plano(m.busca.value.trim()).split(/\s+/).filter(Boolean);
  m.borra.hidden = !m.busca.value; m.seg.style.display = q.length ? 'none' : '';
  c.replaceChildren(); c.scrollTop = 0;
  if (q.length) {
    // Busca en todo el manual. Primero lo que coincide en el título.
    const r = indice.filter((x) => q.every((p) => x.todo.includes(p))), en = (x) => (q.every((p) => x.titulo.includes(p)) ? 0 : 1);
    r.sort((a, b) => en(a) - en(b));
    const n = el('p', 'mn-n', r.length ? (r.length === 1 ? '1 resultado' : r.length + ' resultados') : 'No encontramos «' + m.busca.value.trim() + '». Prueba con otra palabra, por ejemplo: código, precio o SOS.'); n.setAttribute('role', 'status');
    c.append(n); if (r.length) c.append(grupo(r.map((x) => x.t), true));
    return;
  }
  const b = el('div', 'mn-c'); b.append(titulo('Lo básico en 6 pasos'), lista(BASICO[m.ver])); c.append(b);
  CAPITULOS.filter((x) => x.app === m.ver).forEach((x) => c.append(titulo(x.titulo), el('p', '', x.sub), grupo(TEMAS.filter((t) => t.cap === x))));
  const a = el('a', 'mn-p'); a.href = PDF; a.download = 'Manual-ANAVRIN-DRIVE.pdf'; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = ICONO.baja; a.append('Descargar en PDF');
  c.append(titulo('Guárdalo en tu celular'), a, el('p', 'mn-n', 'Los nombres, placas, precios y rutas de las capturas son ejemplos.'));
}
function elige(app) { m.ver = app; [...m.seg.children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.app === app))); pintaLista(); }

function pintaTema(id) {
  if (m.tema) m.tema.remove(); m.tema = null;
  const i = TEMAS.findIndex((t) => t.id === id), t = TEMAS[i]; if (!t) return;
  const v = m.tema = el('div', 'mn-v'), l = el('div', 'mn-l'), f = el('div', 'mn-f' + (t.fotos === 1 ? ' una' : '')); v.dataset.id = id; v.tabIndex = -1;
  for (let n = 1; n <= t.fotos; n++) {
    const b = btn('', 'Ampliar la captura ' + n + ' de ' + t.fotos, '', () => ir({ tema: id, foto: n })), im = el('img'); im.src = foto(id, n); im.alt = ''; b.append(im); f.append(b);
  }
  l.append(f, el('h3', '', 'Para qué sirve'), rico('p', '', t.para));
  if (t.pasos) l.append(el('h3', '', 'Cómo se usa'), lista(t.pasos));
  if (t.tabla) { const d = el('dl'); t.tabla.forEach(([a, b]) => { const x = el('div'); x.append(el('dt', '', a), el('dd', '', b)); d.append(x); }); l.append(d); }
  if (t.ojo) l.append(rico('div', 'mn-o', '*Ten en cuenta:* ' + t.ojo));
  // Anterior y siguiente dentro de la misma parte. Reemplazan la función: "atrás" siempre vuelve a la lista.
  const x = el('div', 'mn-x');
  [[TEMAS[i - 1], 'Anterior', ''], [TEMAS[i + 1], 'Siguiente', 'si']].forEach(([o, txt, cls]) => { if (!o || o.cap.app !== t.cap.app) return; const b = btn(cls, '', '', () => ir({ tema: o.id }, true)); b.append(el('small', '', txt), o.titulo); x.append(b); });
  l.append(x); v.append(cabecera(t.titulo, atras), l); m.root.append(v); v.focus({ preventScroll: true });
}
function pintaFoto(id, n) {
  if (m.zoom) m.zoom.remove(); m.zoom = null; if (!n) return;
  const z = m.zoom = el('div', 'mn-z'), im = el('img'); im.src = foto(id, n); im.alt = 'Captura de la app: ' + TEMAS.find((t) => t.id === id).titulo; z.tabIndex = -1;
  z.append(im, btn('', 'Cerrar', IC.x, atras)); m.root.append(z); z.focus({ preventScroll: true });
}
// Muestra lo que dice el historial: { tema, foto } o la lista.
function muestra(e) {
  pintaFoto(e.tema, e.foto);
  const antes = m.tema && m.tema.dataset.id;
  if ((e.tema || '') !== (antes || '')) { pintaTema(e.tema); if (!e.tema) m.lista.focus({ preventScroll: true }); }
}
function ir(e, cambia) { const s = { anvManual: m.app, ...e }; if (cambia) history.replaceState(s, ''); else history.pushState(s, ''); muestra(s); }

function cierra() { if (!m) return; const { root, antes } = m; m = null; root.remove(); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); }
window.addEventListener('popstate', () => {
  const s = history.state || {};
  if (!s.anvManual) return cierra();
  if (m) muestra(s); else history.back(); // "adelante" hacia un manual que ya se cerró
});

window.ANV_manual = {
  // app = en qué teléfono se abre ('pasajero' o 'conductor'); empieza por la parte del manual de esa persona.
  abrir(app) {
    if (m) return;
    if (!document.getElementById('mn-css')) { const s = el('style'); s.id = 'mn-css'; s.textContent = CSS; document.head.appendChild(s); }
    const root = el('section', 'mn' + (isDark(app) ? ' dk' : '')), v = el('div', 'mn-v'), b = el('div', 'mn-b'), q = el('div', 'mn-q'), i = el('input');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Manual de uso'); v.tabIndex = -1;
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape') atras(); });
    Object.assign(i, { type: 'search', placeholder: '¿Qué quieres aprender?', autocomplete: 'off', enterKeyHint: 'search' }); i.setAttribute('aria-label', 'Buscar en el manual');
    i.addEventListener('input', pintaLista); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') i.blur(); });
    const borra = btn('', 'Borrar la búsqueda', svg('<path d="M6 6l12 12M18 6L6 18"/>', 18), () => { i.value = ''; pintaLista(); i.focus(); });
    q.innerHTML = ICONO.lupa; q.append(i, borra);
    const seg = el('div', 'mn-s'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Parte del manual');
    [['pasajero', 'Pasajero'], ['conductor', 'Conductor']].forEach(([k, t]) => { const x = btn('', '', '', () => elige(k)); x.dataset.app = k; x.textContent = t; seg.append(x); });
    b.append(q, seg);
    const cuerpo = el('div', 'mn-l'); v.append(cabecera('Manual de uso', atras), b, cuerpo); root.append(v);
    m = { app, ver: app, root, lista: v, cuerpo, busca: i, borra, seg, antes: document.activeElement };
    elige(app); frameOf(app).appendChild(root); history.pushState({ anvManual: app }, ''); v.focus({ preventScroll: true });
  }
};
