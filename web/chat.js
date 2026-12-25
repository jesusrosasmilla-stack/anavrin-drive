// Chat del viaje y señal de encuentro (window.ANV_chat, window.ANV_senal).
// Vive en una capa propia encima de cada app: las apps se redibujan enteras con cada cambio de estado,
// y aquí hay que conservar el texto a medio escribir, el audio que suena y la posición de la lista.
// Se empaqueta junto con backend.js; los datos llegan por window.ANV.

import { LUGARES, combina } from './lugares.js';
import { BARRA } from './demo.js';

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const btn = (cls, label, html, fn) => { const b = el('button', cls); b.type = 'button'; if (label) b.setAttribute('aria-label', label); if (html) b.innerHTML = html; b.addEventListener('click', fn); return b; };
const svg = (d, w = 24, extra = '') => '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ' + extra + '>' + d + '</svg>';
const IC = {
  back: svg('<path d="M15 5l-7 7 7 7"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'),
  cam: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>'), img: svg('<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>'),
  pin: svg('<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
  mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'), send: svg('<path d="M4 12l16-8-5 16-3.5-6.5z"/>', 22),
  trash: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', 22), play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>',
  pause: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
  tel: svg('<path d="M5 4h4l1.500 4.500-2.200 1.600a12 12 0 0 0 5.600 5.600l1.600-2.200L20 15v4a1.500 1.500 0 0 1-1.600 1.500A15.500 15.500 0 0 1 3.500 5.600 1.500 1.500 0 0 1 5 4z"/>', 22),
  wa: svg('<path d="M4 20l1.3-4A8 8 0 1 1 8.300 19z"/><path d="M9 9.500c0 3 2.500 5.500 5.500 5.500l1-1.600-2-1-.9.8a4.500 4.500 0 0 1-1.800-1.800l.8-.9-1-2z"/>', 22),
  one: '<svg width="16" height="11" viewBox="0 0 16 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l3 3 6-7.500"/></svg>',
  two: '<svg width="18" height="11" viewBox="0 0 18 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 6l3 3 6-7.500M8 8l1 1 6.500-7.500"/></svg>',
  wait: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
};

const CSS = `
.frame{position:relative}
.cv,.cv *{box-sizing:border-box}
.cv{--bar:#fff;--tx:#111;--mut:#6b6b70;--bg:#efe9dd;--dot:rgba(120,95,45,.10);--in:#fff;--out:#f6e3b8;--fld:#fff;--ln:rgba(0,0,0,.08);--gold:#8a6420;
position:absolute;left:0;top:0;width:100%;height:100%;z-index:3000;display:flex;flex-direction:column;background:var(--bg);color:var(--tx);font-size:15px;line-height:1.35;text-align:left;letter-spacing:-.01em}
.cv.dk{--bar:#151517;--tx:#f4f4f5;--mut:#a1a1a6;--bg:#0c0c0d;--dot:rgba(217,185,126,.07);--in:#232326;--out:#4a3a1b;--fld:#232326;--ln:rgba(255,255,255,.09);--gold:#d9b97e}
.cv button{border:none;background:none;color:inherit;padding:0;display:flex;align-items:center;justify-content:center}
.cv-h{flex:none;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 4px;background:var(--bar);border-bottom:1px solid var(--ln)}
.cv-h>button{width:44px;height:44px;flex:none}
.cv-av{width:42px;height:42px;border-radius:50%;flex:none;background:#111;color:#d9b97e;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px}
.dk .cv-av{background:#d9b97e;color:#000}
.cv-n{flex:1;min-width:0;display:flex;flex-direction:column}
.cv-n b{font-size:17px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cv-n span{font-size:12.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cv-n span.ty{color:var(--gold);font-weight:600}
.cv-l{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 12px 6px;display:flex;flex-direction:column;background-image:radial-gradient(var(--dot) 1.4px,transparent 1.5px);background-size:18px 18px}
.cv-nt{align-self:center;max-width:300px;text-align:center;background:var(--in);color:var(--mut);border-radius:12px;padding:8px 12px;font-size:12.5px;margin-bottom:10px;flex:none}
.cv-m{position:relative;max-width:82%;margin-top:3px;padding:6px 9px 5px 10px;border-radius:14px;background:var(--in);box-shadow:0 1px 1px rgba(0,0,0,.10);align-self:flex-start;flex:none;overflow-wrap:anywhere;white-space:pre-wrap}
.cv-m.me{align-self:flex-end;background:var(--out)}
.cv-m.g{margin-top:9px;border-top-left-radius:4px}.cv-m.me.g{border-top-left-radius:14px;border-top-right-radius:4px}
.cv-t{float:right;margin:5px 0 0 10px;display:flex;align-items:center;gap:3px;font-size:11px;line-height:14px;color:var(--mut)}
.cv-t .rd{color:#1b86d8}.dk .cv-t .rd{color:#5cb8ff}
.cv-m img.ph{display:block;width:230px;max-height:300px;object-fit:cover;border-radius:10px;margin:-1px -4px 4px -5px;cursor:zoom-in}
.cv-map{position:relative;display:block;width:232px;height:128px;overflow:hidden;border-radius:10px;margin:-1px -4px 5px -5px;background:#dfe3e6}
.cv-map img{position:absolute;width:256px;height:256px;max-width:none}
.cv-map i{position:absolute;left:50%;top:50%;transform:translate(-50%,-100%);color:#d32f2f}
.cv-m a.lk{color:inherit;text-decoration:none;font-weight:600}
.cv-au{display:flex;align-items:center;gap:10px;width:214px}
.cv-au button{width:38px;height:38px;border-radius:50%;background:#111;color:#d9b97e;flex:none}
.dk .cv-au button{background:#d9b97e;color:#000}
.cv-au div{flex:1;height:4px;border-radius:2px;background:var(--ln);overflow:hidden}.cv-au div i{display:block;height:100%;width:0;background:var(--gold)}
.cv-au span{font-size:12px;color:var(--mut);min-width:30px}
.cv .cv-ca{align-self:center;flex:none;margin:9px 0 5px;min-height:38px;padding:0 14px;gap:8px;border-radius:999px;background:var(--in);font-size:13.500px;font-weight:600;box-shadow:0 1px 1px rgba(0,0,0,.08)}.cv-ca svg{width:16px;height:16px}.cv-ca small{color:var(--mut);font-weight:400;font-size:11.500px}.cv .cv-ca.no{color:#d32f2f}.cv.dk .cv-ca.no{color:#ff8a80}
.cv-q{flex:none;display:flex;gap:6px;overflow-x:auto;padding:6px 10px;scrollbar-width:none}
.cv-q button{flex:none;min-height:36px;padding:0 13px;border-radius:999px;background:var(--in);font-size:13.5px;font-weight:550;box-shadow:0 1px 1px rgba(0,0,0,.08)}
.cv-b{flex:none;display:flex;align-items:flex-end;gap:6px;padding:4px 8px 12px}
.cv-f{flex:1;min-width:0;display:flex;align-items:flex-end;background:var(--fld);border-radius:24px;box-shadow:0 1px 1px rgba(0,0,0,.10)}
.cv-f button{width:44px;height:46px;color:var(--mut)}
.cv-f textarea{flex:1;min-width:0;border:none;outline:none;resize:none;background:none;color:inherit;font:inherit;font-size:16px;line-height:21px;padding:12.500px 0;height:46px;min-height:46px;max-height:118px}
.cv-f textarea::placeholder{color:var(--mut)}
.cv-go{width:46px;height:46px;border-radius:50%;background:#111!important;color:#d9b97e!important;flex:none}
.dk .cv-go{background:#d9b97e!important;color:#000!important}
.cv-rec{flex:1;height:46px;display:flex;align-items:center;gap:10px;background:var(--fld);border-radius:24px;padding:0 6px 0 16px;font-size:15px}
.cv-rec i{width:10px;height:10px;border-radius:50%;background:#e53935;animation:cvb 1s infinite}
.cv-rec span{flex:1}.cv-rec button{width:44px;height:44px;color:#e53935}
@keyframes cvb{50%{opacity:.25}}
.cv-er{flex:none;margin:0 10px 6px;background:#fdecec;color:#8e1b1b;border-radius:12px;padding:9px 12px;font-size:13.5px;font-weight:600}
.cv-at{flex:none;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 10px 8px;padding:14px 10px;border-radius:18px;background:var(--fld)}
.cv-at button{flex-direction:column;gap:7px;font-size:13px;font-weight:550}
.cv-at button span{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff}
.cv-pv{position:absolute;inset:0;z-index:5;background:#000;color:#fff;display:flex;flex-direction:column}
.cv-pv>button{width:48px;height:48px;margin:8px 6px;flex:none}
.cv-pv>img{flex:1;min-height:0;width:100%;object-fit:contain}
.cv-pv .cv-b{padding-top:10px;color:#111}.cv-pv input{flex:1;min-width:0;height:46px;border:none;outline:none;border-radius:24px;padding:0 16px;font:inherit;font-size:16px;background:#232326;color:#fff}
.cv-pv .cv-go{background:#d9b97e!important;color:#000!important}
.cv-sh{position:absolute;inset:0;z-index:3100;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;color:#111;text-align:left}
.cv-sh>div{width:100%;background:#fff;border-radius:24px 24px 0 0;padding:24px 20px 22px;display:flex;flex-direction:column;gap:10px}
.cv-sh.dk>div{background:#1c1c1e;color:#fff}
.cv-sh h3{margin:0;font-size:21px;font-weight:700;letter-spacing:-.02em}.cv-sh p{margin:0 0 6px;font-size:15px;line-height:1.45;color:#6b6b70}.cv-sh.dk p{color:#a1a1a6}
.cv-sh a,.cv-sh button{min-height:52px;border:none;border-radius:999px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:650;text-decoration:none}
.cv-sh .p{background:#111;color:#fff}.cv-sh.dk .p{background:#d9b97e;color:#000}.cv-sh .s{background:#f2f2f7;color:#111}.cv-sh.dk .s{background:#2c2c2e;color:#fff}
.cv-to{position:absolute;left:10px;right:10px;top:10px;z-index:2900;border:none;text-align:left;background:rgba(20,20,22,.96);color:#fff;border-radius:18px;padding:11px 14px;display:flex;gap:11px;align-items:center;box-shadow:0 10px 30px rgba(0,0,0,.35);animation:cvt .28s cubic-bezier(.2,.8,.2,1)}
.cv-to .cv-av{width:38px;height:38px;background:#d9b97e;color:#000;font-size:16px}
.cv-to span:last-child{min-width:0;display:flex;flex-direction:column;font-size:14px}.cv-to em{font-style:normal;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@keyframes cvt{from{transform:translateY(-24px);opacity:0}}
.sn{position:absolute;inset:0;z-index:3100;display:flex;flex-direction:column;color:#fff;text-align:center}
.sn .an{flex:1;min-height:0;width:calc(100% - 20px);margin:10px 10px 0;border-radius:26px;object-fit:cover}
.sn .in{flex:none;display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 22px 30px}.sn h3{margin:0;font-size:30px;line-height:1.12;font-weight:800;letter-spacing:-.02em}.sn p{margin:0;font-size:16px;line-height:1.4;max-width:310px}
.sn .cd{display:flex;gap:10px;margin:12px 0 6px}.sn .cd b{width:62px;height:80px;border-radius:16px;background:#fff;color:#111;font-size:46px;font-weight:800;display:flex;align-items:center;justify-content:center}
.sn>button{position:absolute;right:20px;top:20px;width:48px;height:48px;border:none;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;display:flex;align-items:center;justify-content:center}
@media (prefers-reduced-motion:reduce){.cv-to,.cv-rec i{animation:none}}
`;
let cssOn = false;
const frameOf = (app) => {
  if (!cssOn) { cssOn = true; const s = el('style'); s.textContent = CSS; document.head.appendChild(s); }
  return document.getElementById('phone-' + app).querySelector('.frame');
};
const isDark = (app) => app === 'conductor' || document.getElementById('app-' + app).classList.contains('anv-dark');

// ---------- Señal de encuentro ----------
// Una foto de un lugar del Perú con un color: pasajero y conductor ven la misma para reconocerse antes de subir.
// En el viaje se guarda con los campos "animal" y "color", los nombres que ya piden las reglas de Firebase.
// Sin rojo: se confundiría con el botón SOS.
const COLORES = [['#6A3FB5', 'morado'], ['#007C89', 'turquesa'], ['#1565C0', 'azul'], ['#1E7B3C', 'verde'], ['#B4540A', 'naranja'], ['#AD1457', 'fucsia']];
export { frameOf, isDark, el, btn, svg, IC, hhmm, gmaps };

window.ANV_senal = {
  of(s) {
    const k = s && combina(s.animal, s.color); if (!k) return null;
    const [nombre, archivo, y] = LUGARES[k.lugar], c = COLORES[k.color];
    return { img: 'icons/peru/' + archivo + '.webp', pos: '50% ' + y + '%', hex: c[0], nombre: nombre + ' en ' + c[1] };
  },
  // Pantalla completa para levantar el celular y que la otra persona la vea de lejos.
  show(app, senal, { titulo, texto, codigo }) {
    const s = this.of(senal); if (!s) return;
    const f = frameOf(app), old = f.querySelector('.sn'); if (old) old.remove();
    const o = el('div', 'sn'), im = el('img', 'an'); im.src = s.img; im.alt = ''; im.style.objectPosition = s.pos; o.style.background = s.hex; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Señal de encuentro: ' + s.nombre);
    const inf = el('div', 'in'); inf.append(el('h3', '', titulo || s.nombre), el('p', '', texto || ''));
    o.append(btn('', 'Cerrar', IC.x, () => o.remove()), im, inf);
    if (codigo) { const c = el('div', 'cd'); c.setAttribute('aria-label', 'Código ' + codigo.split('').join(' ')); codigo.split('').forEach((d) => c.appendChild(el('b', '', d))); inf.append(c, el('p', '', 'Dile este código solo cuando estés en el auto correcto.')); }
    f.appendChild(o);
  },
  hide(app) { const o = frameOf(app).querySelector('.sn'); if (o) o.remove(); }
};

// ---------- Utilidades ----------
const hhmm = (ms) => new Date(ms).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const resumen = (m) => ({ foto: '📷 ' + (m.texto || 'Foto'), audio: '🎤 Nota de voz', ubicacion: '📍 Ubicación' }[m.tipo] || m.texto || '');
const gmaps = (m) => 'https://www.google.com/maps/search/?api=1&query=' + Number(m.lat).toFixed(6) + ',' + Number(m.lng).toFixed(6);
function sonar() {
  try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) {}
  try {
    const A = window.AudioContext || window.webkitAudioContext, c = sonar.c = sonar.c || new A(), t = c.currentTime;
    [[880, 0], [1175, 0.11]].forEach(([hz, d]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(0.12, t + d); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.2); o.connect(g).connect(c.destination); o.start(t + d); o.stop(t + d + 0.22); });
  } catch (e) {}
}
// Mapa pequeño: junta los cuadros de calle alrededor del punto para que quede al centro.
function miniMapa(m) {
  const a = el('a', 'cv-map'), z = 16, n = 2 ** z, W = 232, H = 128, r = m.lat * Math.PI / 180;
  const px = (m.lng + 180) / 360 * n * 256, py = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n * 256;
  for (let x = Math.floor((px - W / 2) / 256); x * 256 < px + W / 2; x++) for (let y = Math.floor((py - H / 2) / 256); y * 256 < py + H / 2; y++) {
    const i = el('img'); i.alt = ''; i.onerror = () => i.remove(); i.src = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/' + z + '/' + y + '/' + x;
    i.style.left = Math.round(x * 256 - px + W / 2) + 'px'; i.style.top = Math.round(y * 256 - py + H / 2) + 'px'; a.appendChild(i);
  }
  const p = el('i'); p.innerHTML = '<svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor" stroke="#fff" stroke-width="1.4" aria-hidden="true"><path d="M12 22s-7-6.500-7-12a7 7 0 0 1 14 0c0 5.500-7 12-7 12z"/><circle cx="12" cy="10" r="2.400" fill="#fff"/></svg>';
  a.appendChild(p); a.href = gmaps(m); a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', 'Abrir la ubicación en Google Maps');
  return a;
}

// Un solo audio suena a la vez.
let sonando = null;
function reproductor(m) {
  const box = el('div', 'cv-au'), bar = el('div'), fill = el('i'), t = el('span', '', mmss(m.dur)); bar.appendChild(fill);
  let au = null;
  const b = btn('', 'Escuchar nota de voz', IC.play, () => {
    if (!au) {
      au = new Audio(m.data);
      const off = () => { b.innerHTML = IC.play; b.setAttribute('aria-label', 'Escuchar nota de voz'); };
      au.onplay = () => { b.innerHTML = IC.pause; b.setAttribute('aria-label', 'Pausar'); };
      au.onpause = off;
      au.ontimeupdate = () => { fill.style.width = Math.min(100, au.currentTime / m.dur * 100) + '%'; t.textContent = mmss(au.currentTime); };
      au.onended = () => { off(); fill.style.width = 0; t.textContent = mmss(m.dur); };
      au.onerror = () => { t.textContent = 'Error'; };
    }
    if (!au.paused) return au.pause();
    if (sonando && sonando !== au) sonando.pause();
    sonando = au; au.play().catch(() => {});
  });
  box.append(b, bar, t);
  return box;
}

// ---------- Conversación ----------
const RAPIDAS = {
  pasajero: ['¿Dónde estás?', 'Ya salgo', 'Estoy en la puerta', 'Espérame 2 minutos', 'Gracias'],
  conductor: ['Voy en camino', 'Llego en 2 minutos', 'Ya llegué', 'No te encuentro, ¿me mandas tu ubicación?', 'Gracias']
};
const chats = {};

class Chat {
  constructor(app, o) {
    Object.assign(this, { app, id: o.id, peer: o.peer, nombre: o.nombre, sub: o.sub, getPos: o.getPos, onUnread: o.onUnread, wa: '' });
    this.msgs = []; this.calls = []; this.nodes = new Map(); this.p = { recibido: 0, leido: 0, escribiendo: 0 }; this.leido = 0; this.vistos = null; this.unread = 0;
    const A = window.ANV;
    this.subs = [
      A.watchMessages(this.id, (l) => this.recibir(l)),
      A.watchPeer(this.id, this.peer, (p) => this.otro(p)),
      A.watchPeer(this.id, A.user.uid, (p) => { this.leido = p.leido; this.contar(); })
    ];
    this.vis = () => { if (document.visibilityState === 'visible') this.marcar(); };
    document.addEventListener('visibilitychange', this.vis);
  }
  stop() { this.subs.forEach((u) => u && u()); document.removeEventListener('visibilitychange', this.vis); this.cerrar(true); this.quitarAviso(); }
  recibir(l) {
    this.msgs = l;
    const ajenos = l.filter((m) => !m.mio), ids = new Set(ajenos.map((m) => m.id));
    const nuevos = this.vistos ? ajenos.filter((m) => !this.vistos.has(m.id)) : [];
    const primera = !this.vistos; this.vistos = ids;
    if (nuevos.length) { this.tipea(false); sonar(); if (!this.root) this.aviso(nuevos[nuevos.length - 1]); }
    if (nuevos.length || (primera && ajenos.length)) { if (this.root && document.visibilityState === 'visible') this.marcar(); else window.ANV.markChat(this.id, ['recibido']); }
    this.contar(); this.pintar();
  }
  marcar() {
    const ult = Math.max(0, ...this.msgs.filter((m) => !m.mio).map((m) => m.hora));
    if (this.root && ult > this.leido) window.ANV.markChat(this.id, ['recibido', 'leido']);
  }
  otro(p) {
    const antes = this.p; this.p = p;
    if (antes.escribiendo && p.escribiendo > antes.escribiendo || (this.peerListo && !antes.escribiendo && p.escribiendo)) this.tipea(true);
    this.peerListo = true;
    this.vistosPintar();
  }
  tipea(on) { clearTimeout(this.tt); this.tip = on; if (on) this.tt = setTimeout(() => this.tipea(false), 5000); this.cabecera(); }
  contar() {
    const n = this.root ? 0 : this.msgs.filter((m) => !m.mio && m.hora > this.leido).length;
    if (n !== this.unread) { this.unread = n; this.onUnread && this.onUnread(n); }
  }
  aviso(m) {
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
      navigator.serviceWorker.getRegistration().then((r) => r && r.showNotification(this.nombre, { body: resumen(m), icon: 'icons/icon-192.png', tag: 'chat-' + this.id })).catch(() => {});
    }
    this.quitarAviso();
    const t = this.toast = btn('cv-to', 'Mensaje de ' + this.nombre + '. Abrir chat', '', () => this.abrir());
    const tx = el('span'); tx.append(el('b', '', this.nombre), el('em', '', resumen(m)));
    t.append(el('span', 'cv-av', (this.nombre || '·')[0]), tx);
    frameOf(this.app).appendChild(t);
    this.tto = setTimeout(() => this.quitarAviso(), 6000);
  }
  quitarAviso() { clearTimeout(this.tto); if (this.toast) this.toast.remove(); this.toast = null; }

  abrir() {
    if (this.root) return;
    this.quitarAviso();
    const r = this.root = el('section', 'cv' + (isDark(this.app) ? ' dk' : '')); r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Chat con ' + this.nombre);
    const h = el('div', 'cv-h'), n = el('div', 'cv-n'); this.st = el('span');
    n.append(el('b', '', this.nombre), this.st);
    h.append(btn('', 'Volver', IC.back, () => history.back()), el('span', 'cv-av', (this.nombre || '·')[0]), n);
    h.append(btn('', 'Llamar', IC.tel, () => window.ANV_call.call(this.app)));
    if (this.app === 'pasajero') h.append(btn('', 'Escribir por WhatsApp', IC.wa, () => window.ANV_chat.whatsapp(this.app)));
    this.list = el('div', 'cv-l');
    this.list.append(el('div', 'cv-nt', this.app === 'pasajero' ? '🔒 Tu conductor no ve tu número. Este chat se cierra al terminar el viaje.' : '🔒 El número de tu pasajero es privado: escríbele por aquí. Este chat se cierra al terminar el viaje.'));
    const q = el('div', 'cv-q'); RAPIDAS[this.app].forEach((t) => { const b = btn('', '', '', () => this.enviar({ tipo: 'texto', texto: t })); b.textContent = t; q.append(b); });
    this.err = el('div', 'cv-er'); this.err.hidden = true; this.err.setAttribute('role', 'alert');
    this.menu = this.adjuntos(); this.menu.hidden = true; this.menu.style.display = 'none';
    this.bar = el('div', 'cv-b');
    r.append(h, this.list, q, this.err, this.menu, this.bar);
    this.barra();
    this.nodes.clear();
    frameOf(this.app).appendChild(r);
    history.pushState({ anvChat: this.app }, '');
    this.vv = () => this.encajar(); if (window.visualViewport) { visualViewport.addEventListener('resize', this.vv); visualViewport.addEventListener('scroll', this.vv); }
    this.cabecera(); this.pintar(true); this.marcar(); this.contar();
  }
  // Con el teclado abierto, el chat ocupa solo la parte visible.
  encajar() {
    if (!this.root || !document.documentElement.classList.contains('en-app')) return;
    const v = window.visualViewport, demo = frameOf(this.app).classList.contains('con-demo') ? BARRA : 0, z = parseFloat(frameOf(this.app).style.zoom) || 1, tec = v.height < window.innerHeight - 80;
    this.root.style.height = tec ? v.height / z - demo + 'px' : ''; this.root.style.top = tec ? v.offsetTop / z + demo + 'px' : '';
    if (tec) this.abajo();
  }
  cerrar(quieto) {
    if (!this.root) return;
    this.cancelarAudio(); if (sonando) sonando.pause();
    if (window.visualViewport) { visualViewport.removeEventListener('resize', this.vv); visualViewport.removeEventListener('scroll', this.vv); }
    this.borrador = this.ta ? this.ta.value : '';
    this.root.remove(); this.root = null; this.nodes.clear();
    if (quieto && history.state && history.state.anvChat === this.app) history.back();
    this.contar();
  }
  cabecera() { if (!this.root) return; this.st.textContent = this.tip ? 'escribiendo…' : this.sub; this.st.className = this.tip ? 'ty' : ''; }
  abajo() { this.list.scrollTop = this.list.scrollHeight; }
  error(t) { if (!this.root) return; clearTimeout(this.te); this.err.textContent = t; this.err.hidden = false; this.te = setTimeout(() => { if (this.err) this.err.hidden = true; }, 6000); }

  pintar(inicio) {
    if (!this.root) return;
    const l = this.list, pegado = inicio || l.scrollHeight - l.scrollTop - l.clientHeight < 90;
    let mio = null, propio = false, i = 1; // el primero es el aviso de privacidad
    const vivos = new Set();
    // Las llamadas terminadas aparecen en la conversación, en su hora.
    const todo = this.calls.length ? this.msgs.concat(this.calls).sort((a, b) => a.hora - b.hora) : this.msgs;
    todo.forEach((m) => {
      vivos.add(m.id);
      let n = this.nodes.get(m.id);
      if (!n) { n = this.burbuja(m); this.nodes.set(m.id, n); if (m.mio) propio = true; }
      n.classList.toggle('g', mio !== m.mio); mio = m.mio;
      if (l.children[i] !== n) l.insertBefore(n, l.children[i] || null);
      i++;
    });
    this.nodes.forEach((n, id) => { if (!vivos.has(id)) { n.remove(); this.nodes.delete(id); } });
    this.vistosPintar();
    if (pegado || propio) this.abajo();
  }
  burbuja(m) {
    if (m.tipo === 'llamada') {
      const n = el('button', 'cv-ca' + (m.dur || m.mio ? '' : ' no')); n.type = 'button'; n.innerHTML = IC.tel;
      const d = Math.round(m.dur), t = d ? 'Llamada · ' + mmss(d) : m.mio ? (m.motivo === 'rechazada' ? 'Llamada rechazada' : 'Llamada sin respuesta') : 'Llamada perdida';
      n.append(el('span', '', t), el('small', '', hhmm(m.hora))); n.setAttribute('aria-label', t + '. Volver a llamar');
      n.addEventListener('click', () => window.ANV_call.call(this.app));
      return n;
    }
    const n = el('div', 'cv-m' + (m.mio ? ' me' : ''));
    if (m.tipo === 'foto' && /^data:image\/jpeg;base64,/.test(m.data)) {
      const i = el('img', 'ph'); i.alt = m.texto || 'Foto'; i.src = m.data; i.onload = () => { if (this.root) this.abajo(); };
      i.addEventListener('click', () => this.verFoto(m.data)); n.appendChild(i);
    } else if (m.tipo === 'audio' && /^data:audio\//.test(m.data)) n.appendChild(reproductor(m));
    else if (m.tipo === 'ubicacion') { n.appendChild(miniMapa(m)); const a = el('a', 'lk', m.texto || 'Ubicación'); a.href = gmaps(m); a.target = '_blank'; a.rel = 'noopener'; n.appendChild(a); }
    if (m.texto && m.tipo !== 'ubicacion') n.appendChild(el('span', '', m.texto));
    const t = el('span', 'cv-t'); n._h = el('span'); n._k = el('span'); n._k.style.display = 'flex'; t.append(n._h, n._k); n.appendChild(t);
    return n;
  }
  vistosPintar() {
    if (!this.root) return;
    this.msgs.forEach((m) => {
      const n = this.nodes.get(m.id); if (!n) return;
      const h = hhmm(m.hora); if (n._h.textContent !== h) n._h.textContent = h;
      if (!m.mio) return;
      const k = m.enviando ? 'wait' : this.p.leido >= m.hora ? 'leido' : this.p.recibido >= m.hora ? 'two' : 'one';
      if (n._e === k) return;
      n._e = k; n._k.className = k === 'leido' ? 'rd' : ''; n._k.innerHTML = IC[k === 'leido' ? 'two' : k];
      n._k.setAttribute('role', 'img'); n._k.setAttribute('aria-label', { wait: 'Enviando', one: 'Enviado', two: 'Entregado', leido: 'Leído' }[k]);
    });
  }

  barra() {
    this.bar.replaceChildren();
    const f = el('div', 'cv-f'), ta = this.ta = el('textarea'); ta.rows = 1; ta.maxLength = 1000; ta.placeholder = 'Mensaje'; ta.setAttribute('aria-label', 'Mensaje'); ta.value = this.borrador || '';
    const cam = this.archivo(true, IC.cam, 'Tomar foto'), go = btn('cv-go', '', '', () => (ta.value.trim() ? this.enviarTexto() : this.grabar()));
    const pinta = () => { const v = !!ta.value.trim(); if (go._v !== v) { go._v = v; go.innerHTML = v ? IC.send : IC.mic; go.setAttribute('aria-label', v ? 'Enviar' : 'Grabar nota de voz'); cam.style.display = v ? 'none' : ''; } ta.style.height = '46px'; ta.style.height = Math.min(118, ta.scrollHeight) + 'px'; };
    ta.addEventListener('input', () => { pinta(); if (ta.value && Date.now() - (this.tk || 0) > 3000) { this.tk = Date.now(); window.ANV.markChat(this.id, ['escribiendo']); } });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); this.enviarTexto(); } });
    // Al tocar enviar no se cierra el teclado.
    go.addEventListener('pointerdown', (e) => { if (ta.value.trim()) e.preventDefault(); });
    f.append(btn('', 'Adjuntar', IC.plus, () => this.verMenu()), ta, cam);
    this.bar.append(f, go); this.pintaBarra = pinta; pinta();
  }
  verMenu(on = this.menu.hidden) { this.menu.hidden = !on; this.menu.style.display = on ? '' : 'none'; if (on) this.abajo(); }
  archivo(camara, html, label) {
    const i = el('input'); i.type = 'file'; i.accept = 'image/*'; if (camara) i.setAttribute('capture', 'environment'); i.hidden = true; i.tabIndex = -1;
    i.addEventListener('change', () => { const f = i.files[0]; i.value = ''; if (f) this.previa(f); });
    const b = btn('', label, html, () => i.click()); b.appendChild(i); i.addEventListener('click', (e) => e.stopPropagation());
    return b;
  }
  adjuntos() {
    const m = el('div', 'cv-at'), op = (b, ic, color, txt) => { const s = el('span'); s.innerHTML = ic; s.style.background = color; b.prepend(s, txt); return b; };
    const ub = btn('', '', '', () => { this.verMenu(false); this.ubicacion(); });
    m.append(op(this.archivo(false, '', ''), IC.img, '#7A4FC0', 'Galería'), op(this.archivo(true, '', ''), IC.cam, '#C2185B', 'Cámara'), op(ub, IC.pin, '#1E7B3C', 'Mi ubicación'));
    return m;
  }
  async enviar(m) { const r = await window.ANV.sendMessage(this.id, m); if (!r.ok) this.error(r.error); return r; }
  async enviarTexto() {
    const t = this.ta.value.trim(); if (!t) return;
    this.ta.value = ''; this.pintaBarra(); this.verMenu(false);
    const r = await this.enviar({ tipo: 'texto', texto: t });
    if (!r.ok && this.ta && !this.ta.value) { this.ta.value = t; this.pintaBarra(); }
  }
  async previa(file) {
    this.verMenu(false);
    const p = await window.ANV.prepareFile(file, 1024);
    if (!this.root) return;
    if (!p.ok || p.tipo !== 'image/jpeg') return this.error(p.error || 'Elige una foto.');
    const v = el('div', 'cv-pv'), i = el('img'), b = el('div', 'cv-b'), c = el('input'); i.src = p.data; i.alt = 'Foto por enviar'; c.placeholder = 'Agrega un comentario'; c.maxLength = 500; c.setAttribute('aria-label', 'Comentario de la foto');
    const go = () => { v.remove(); const t = c.value.trim(); this.enviar({ tipo: 'foto', data: p.data, ...(t ? { texto: t } : {}) }); };
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    b.append(c, btn('cv-go', 'Enviar foto', IC.send, go)); v.append(btn('', 'Descartar', IC.x, () => v.remove()), i, b); this.root.appendChild(v);
  }
  verFoto(src) { const v = el('div', 'cv-pv'), i = el('img'); i.src = src; i.alt = 'Foto'; v.append(btn('', 'Cerrar', IC.x, () => v.remove()), i); this.root.appendChild(v); }
  async ubicacion() {
    const pos = await new Promise((ok) => {
      if (!navigator.geolocation) return ok(null);
      navigator.geolocation.getCurrentPosition((g) => ok({ lat: g.coords.latitude, lng: g.coords.longitude, texto: 'Mi ubicación actual' }), () => ok(null), { enableHighAccuracy: true, timeout: 8000, maximumAge: 15000 });
    }) || (this.getPos && this.getPos());
    if (!pos) return this.error('No pudimos ver tu ubicación. Actívala en tu celular e inténtalo otra vez.');
    this.enviar({ tipo: 'ubicacion', lat: pos.lat, lng: pos.lng, texto: String(pos.texto || 'Mi ubicación').slice(0, 200) });
  }

  // Nota de voz: un toque graba, otro envía. Máximo un minuto.
  async grabar() {
    if (this.rec || this.pidiendo) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) return this.error('Este navegador no permite grabar audio.');
    let st;
    this.pidiendo = true;
    try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return this.error('Permite el micrófono para grabar notas de voz.'); } finally { this.pidiendo = false; }
    if (!this.root) return st.getTracks().forEach((t) => t.stop());
    // AAC suena en todos los celulares; si no se puede, Opus.
    const tipo = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = this.rec = new MediaRecorder(st, { ...(tipo ? { mimeType: tipo } : {}), audioBitsPerSecond: 32000 }), partes = [], t0 = Date.now();
    this.borrador = '';
    rec.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
    rec.onstop = () => {
      st.getTracks().forEach((t) => t.stop()); clearInterval(this.tr);
      const dur = Math.min(60, Math.round((Date.now() - t0) / 100) / 10), ok = rec._enviar; this.rec = null;
      if (this.root) this.barra();
      if (!ok) return;
      if (dur < 0.7) return this.error('La nota de voz fue muy corta.');
      const r = new FileReader();
      r.onload = () => (r.result.length < 890000 ? this.enviar({ tipo: 'audio', data: r.result, dur }) : this.error('La nota de voz es muy pesada. Graba una más corta.'));
      r.readAsDataURL(new Blob(partes, { type: (rec.mimeType || tipo || 'audio/webm').split(';')[0] }));
    };
    const caja = el('div', 'cv-rec'), t = el('span', '', '0:00');
    caja.append(el('i'), t, btn('', 'Borrar nota de voz', IC.trash, () => this.cancelarAudio()));
    this.bar.replaceChildren(caja, btn('cv-go', 'Enviar nota de voz', IC.send, () => this.finAudio()));
    this.tr = setInterval(() => { const s = (Date.now() - t0) / 1000; t.textContent = mmss(s) + (s > 50 ? ' · máximo 1 minuto' : ''); if (s >= 60) this.finAudio(); }, 200);
    rec.start();
  }
  finAudio() { if (this.rec && this.rec.state !== 'inactive') { this.rec._enviar = true; this.rec.stop(); } }
  cancelarAudio() { if (this.rec && this.rec.state !== 'inactive') { this.rec._enviar = false; this.rec.stop(); } }
}

window.ANV_chat = {
  start(app, o) { if (chats[app] && chats[app].id === o.id) return; this.stop(app); chats[app] = new Chat(app, o); window.ANV_call.start(app, o); },
  stop(app) { window.ANV_call.stop(app); const c = chats[app]; if (c) { delete chats[app]; c.stop(); } const s = document.querySelector('#phone-' + app + ' .cv-sh.wa'); if (s) s.remove(); },
  open(app) { if (chats[app]) chats[app].abrir(); },
  setCalls(app, l) { const c = chats[app]; if (!c) return; c.calls = l.filter((x) => x.estado === 'fin').map((x) => ({ ...x, tipo: 'llamada' })); c.pintar(); },
  setWhatsapp(app, tel) {
    const c = chats[app]; if (!c || c.wa === tel) return;
    c.wa = tel;
    // Si el aviso ya está abierto, se actualiza con la respuesta del conductor.
    const o = frameOf(app).querySelector('.cv-sh.wa:not([data-sombra])'); if (o) { o.remove(); this.whatsapp(app); }
  },
  // WhatsApp siempre muestra el número de quien escribe: se avisa antes de salir de la app.
  whatsapp(app) {
    const c = chats[app]; if (!c) return;
    const f = frameOf(app), o = el('div', 'cv-sh wa' + (isDark(app) ? ' dk' : '')), d = el('div'); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    const cerrar = () => o.remove(), aqui = btn(c.wa ? 's' : 'p', '', '', () => { cerrar(); c.abrir(); }); aqui.textContent = 'Usar el chat de ANAVRIN';
    if (c.wa) {
      const pos = c.getPos && c.getPos(), a = el('a', 'p');
      a.href = 'https://wa.me/' + c.wa.replace(/\D/g, '') + '?text=' + encodeURIComponent('Hola ' + c.nombre + ', soy tu pasajero de ANAVRIN.' + (pos ? ' Mi punto de recogida: ' + gmaps(pos) : ''));
      a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = IC.wa; a.append('Abrir WhatsApp'); a.addEventListener('click', () => setTimeout(cerrar, 50));
      d.append(el('h3', '', '¿Escribir por WhatsApp?'), el('p', '', 'En WhatsApp, ' + c.nombre + ' verá tu número de celular. En el chat de ANAVRIN tu número sigue oculto y también puedes mandar fotos, audios y tu ubicación.'), a, aqui);
    } else d.append(el('h3', '', c.nombre + ' no usa WhatsApp en ANAVRIN'), el('p', '', 'Este conductor recibe mensajes solo por la app. Puedes mandarle texto, fotos, audios y tu ubicación, y no verá tu número.'), aqui);
    const no = btn('s', '', '', cerrar); no.textContent = 'Cancelar'; d.appendChild(no);
    o.addEventListener('click', (e) => { if (e.target === o) cerrar(); });
    o.appendChild(d); f.appendChild(o);
  }
};
// El botón "atrás" del celular cierra la foto o el chat, no la app.
window.addEventListener('popstate', () => {
  Object.values(chats).forEach((c) => {
    if (!c.root) return;
    const v = c.root.querySelector('.cv-pv');
    if (v) { v.remove(); history.pushState({ anvChat: c.app }, ''); } else c.cerrar();
  });
});
