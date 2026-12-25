// El viaje en marcha del pasajero (window.ANV_viaje): dónde viene el auto, a qué hora llega, avisos de cada etapa,
// ficha del conductor, comentarios sobre el auto y enlace para seguir el viaje en vivo.
// Todo sale de la ubicación que publica el conductor. Si no llega, la pantalla lo dice: nunca se inventa una distancia.
import { frameOf, isDark, el, btn, svg, IC } from './chat.js';
import { DEMO } from './demo.js';
import { avance, minutos, metros } from './ruta.js';

const APP = 'pasajero', CERCA = 350, VIEJA = 90000;
const G = {
  sube: '<path d="M7 11v9H4v-9zM7 11l4-8c1.700 0 2.500 1.200 2.200 2.800L12.500 9H19a2 2 0 0 1 2 2.400l-1.300 7A2 2 0 0 1 17.700 20H7"/>',
  codigo: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 9h.01M12 9h.01M15.500 9h.01M8.500 12.500h.01M12 12.500h.01M15.500 12.500h.01M12 16h.01"/>',
  efectivo: '<rect x="3" y="6" width="18" height="12" rx="2.500"/><circle cx="12" cy="12" r="2.500"/><path d="M6.500 12h.01M17.500 12h.01"/>',
  auto: '<path d="M4 16.500v-4l2-5.500h12l2 5.500v4zM4 12.500h16M6 16.500v2.500M18 16.500v2.500M7.500 14.500h.01M16.500 14.500h.01"/>',
  cinturon: '<circle cx="12" cy="5.500" r="2.500"/><path d="M6 21v-6a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v6M8 11.500l8 9.500"/>',
  candado: '<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>',
  escudo: '<path d="M12 3l8 4v5c0 5-3.500 8-8 9-4.500-1-8-4-8-9V7z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>'
};
G.baja = '<g transform="rotate(180 12 12)">' + G.sube + '</g>';
const CSS = `
.vj>div{max-height:94%;overflow-y:auto;gap:12px}.vj h3{line-height:1.2;text-wrap:balance}.cv-sh.vj p{margin:0}
.cv-sh.vj button.p,.cv-sh.vj button.s{width:100%;flex:none}.cv-sh.vj button:disabled{opacity:.45}
.vj-c{display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px;padding:4px 0}
.vj-f{display:flex;align-items:center;justify-content:center;margin-bottom:8px}
.vj-f .a{width:104px;height:104px;border-radius:50%;background:#111;color:#d9b97e;display:flex;align-items:center;justify-content:center;font-size:42px;font-weight:700;object-fit:cover;box-shadow:0 0 0 4px #fff;z-index:1}.dk .vj-f .a{background:#d9b97e;color:#111;box-shadow:0 0 0 4px #1c1c1e}
.vj-f .b{height:104px;width:166px;object-fit:cover;border-radius:18px;margin-left:-22px}.vj-f .b.g{object-fit:contain}
.vj-c b{font-size:32px;line-height:1.1;font-weight:750;letter-spacing:.01em}.vj-c span{font-size:16px}
.vj-r{display:flex;gap:8px}.cv-sh.vj .vj-r button{flex:1}.cv-sh.vj .vj-r button.t{flex:none;width:60px}
.vj-i{display:flex;gap:14px;align-items:flex-start;font-size:15px;line-height:1.4}.vj-i svg{flex:none;margin-top:1px}.vj-i b{display:block}
.vj-i.z{border-radius:16px;background:#e6effa;color:#0d2f5c;padding:13px 14px}.dk .vj-i.z{background:#122a49;color:#d5e5fa}
.vj-p{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600}.vj-p span{flex:1}
.cv-sh.vj .vj-p button{width:52px;min-height:52px;background:#f2f2f7;color:#111;flex:none}.cv-sh.vj.dk .vj-p button{background:#2c2c2e;color:#fff}
.cv-sh.vj .vj-p button[aria-pressed=true]{background:#111;color:#fff}.cv-sh.vj.dk .vj-p button[aria-pressed=true]{background:#d9b97e;color:#111}
.vj textarea{box-sizing:border-box;width:100%;min-height:92px;flex:none;border:none;border-radius:16px;background:#f2f2f7;color:inherit;padding:14px;font:inherit;font-size:16px;line-height:1.4;resize:none}.vj.dk textarea{background:#2c2c2e}
.vj-l{display:flex;flex-direction:column;flex:none}.cv-sh.vj .vj-l button{justify-content:flex-start;gap:14px;min-height:58px;border-radius:0;background:none;color:inherit;padding:0 2px;font-size:17px;font-weight:600;text-align:left}.cv-sh.vj .vj-l button+button{border-top:1px solid rgba(128,128,128,.25)}.cv-sh.vj .vj-l button.no{color:#c62828}.cv-sh.vj.dk .vj-l button.no{color:#ff8a80}
.vj-v{display:grid;grid-template-columns:14px 1fr;gap:12px;align-items:center;font-size:16px;font-weight:600;line-height:1.3;flex:none}.vj-v i{width:12px;height:12px;border-radius:50%;box-sizing:border-box;border:3px solid currentColor}.vj-v i.d{border-radius:3px}
.vj small{display:block;font-size:13px;font-weight:400;opacity:.7}
.vj-d{border-radius:18px;background:#f2f2f7;padding:2px 14px;flex:none}.dk .vj-d{background:#2c2c2e}.vj-d div{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px;font-size:16px;font-weight:600}.vj-d div+div{border-top:1px solid rgba(128,128,128,.25)}.vj-d b{font-size:20px;font-weight:750;white-space:nowrap}
.vj-e{font-size:14px;font-weight:600;color:#b71c1c}.dk .vj-e{color:#ffc4be}
.cv-to.vj-t{align-items:flex-start}.vj-t .cv-av svg{width:20px;height:20px}.cv-to.vj-t em{white-space:normal;line-height:1.35}
`;
const css = () => { if (document.getElementById('vj-css')) return; const s = el('style'); s.id = 'vj-css'; s.textContent = CSS; document.head.appendChild(s); };
const boton = (cls, txt, fn) => { const b = btn(cls, '', '', fn); b.textContent = txt; return b; };
const dato = (ic, titulo, txt, cls = '') => { const d = el('div', 'vj-i ' + cls), t = el('span'); d.innerHTML = svg(ic, 24); if (titulo) t.append(el('b', '', titulo)); t.append(txt); d.append(t); return d; };
const hora12 = (ms) => { const d = new Date(ms), h = d.getHours(); return (h % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + (h < 12 ? ' a. m.' : ' p. m.'); };
const corto = (n) => String(n || '').split(',')[0];
const dist = (m) => (m < 1000 ? Math.max(10, Math.round(m / 10) * 10) + ' metros' : (m / 1000).toFixed(1) + ' km');

let v = null; // el viaje en pantalla: { t, codigo, pos, visto, ruta, foto, hechos, relojes, … }
const guarda = () => { try { localStorage.setItem('anv-avisos', JSON.stringify({ id: v.t.id, hechos: v.hechos })); } catch (e) {} };

// ---------- Avisos ----------
// Con la app a la vista salen arriba; con la app en segundo plano, como notificación del celular. Cada uno, una vez por viaje.
const cola = []; let mostrando = null;
function siguiente() {
  if (mostrando || !cola.length || !v) return;
  const f = frameOf(APP);
  if (f.querySelector('.cv-to,.ll')) return void setTimeout(siguiente, 1500);
  css();
  const a = cola.shift(), n = mostrando = btn('cv-to vj-t', '', '', () => quita()), i = el('span', 'cv-av'), t = el('span');
  i.innerHTML = svg(a.ic, 20); t.append(el('b', '', a.titulo), el('em', '', a.txt)); n.setAttribute('role', 'status'); n.append(i, t); f.appendChild(n);
  const quita = () => { if (mostrando !== n) return; clearTimeout(r); n.remove(); mostrando = null; setTimeout(siguiente, 400); }, r = setTimeout(quita, 6500);
}
function avisa(clave, ic, titulo, txt) {
  if (v.hechos[clave]) return;
  v.hechos[clave] = 1; if (v.t.id !== DEMO) guarda();
  if (document.hidden && v.t.id !== DEMO && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    navigator.serviceWorker.getRegistration().then((r) => r && r.showNotification(titulo, { body: txt, icon: 'icons/icon-192.png', tag: 'viaje-' + clave, vibrate: [120, 60, 120] })).catch(() => {});
  }
  cola.push({ ic, titulo, txt }); siguiente();
}
// Con la app en segundo plano, una sola notificación sin sonido lleva el estado del viaje (en Android también en la pantalla
// de bloqueo). Dice la hora y no los minutos: si el celular pausa la app, lo escrito sigue siendo cierto.
const puedeAvisar = () => 'Notification' in window && !!navigator.serviceWorker;
let fijo = '';
function quitaFijo() { if (!fijo) return; fijo = ''; navigator.serviceWorker.getRegistration().then((r) => r && r.getNotifications({ tag: 'viaje-vivo' }).then((l) => l.forEach((n) => n.close()))).catch(() => {}); }
function pintaFijo() {
  if (!v || !document.hidden || !['aceptado', 'en_curso'].includes(v.t.estado)) return quitaFijo();
  if (v.t.id === DEMO || !puedeAvisar() || Notification.permission !== 'granted') return;
  const t = v.t, a = v.a, hora = a ? hora12(Date.now() + a.min * 60000) : '', en = t.estado === 'en_curso';
  const titulo = en ? (a ? 'Llegas cerca de las ' + hora : 'En viaje') : t.llego ? 'Tu conductor ya llegó' : a ? 'Tu conductor llega cerca de las ' + hora : 'Tu conductor está en camino';
  const body = en ? 'A ' + corto(t.destino.nombre) + ' · ' + t.placa : t.vehiculo + ' · ' + t.placa + (v.codigo ? ' · Código ' + v.codigo : '');
  if (fijo === titulo + body) return;
  fijo = titulo + body;
  navigator.serviceWorker.getRegistration().then((r) => r && r.showNotification(titulo, { body, icon: 'icons/icon-192.png', tag: 'viaje-vivo', silent: true })).catch(() => {});
}
document.addEventListener('visibilitychange', pintaFijo);
const luego = (fn, ms) => { const x = v; x.relojes.push(setTimeout(() => { if (v === x) fn(); }, ms)); };
function etapas(antes) {
  const t = v.t, demo = t.id === DEMO, quien = t.conductorNombre || 'tu conductor', pagas = Number(t.precio || 0) - Number(t.descuento || 0);
  if (t.estado === 'aceptado') {
    if (v.codigo) avisa('codigo', G.codigo, 'Tu código es ' + v.codigo, 'Dáselo a ' + quien + ' cuando estés en el auto, para que inicie el viaje.');
    if (pagas > 0.005) luego(() => v.t.estado === 'aceptado' && avisa('efectivo', G.efectivo, 'Lleva efectivo', 'Este viaje se paga en efectivo: S/ ' + pagas.toFixed(2) + ' al llegar a tu destino.'), 7000);
    if (t.llego) avisa('llego', G.auto, 'Tu conductor ya llegó', quien + ' te espera en ' + corto(t.origen && t.origen.nombre) + '. Procura salir en 2 minutos.');
  }
  if (t.estado === 'en_curso') {
    // Los avisos de la recogida ya no sirven: el del cinturón sale enseguida.
    if (antes === 'aceptado') { cola.length = 0; if (mostrando) mostrando.remove(); mostrando = null; }
    avisa('cinturon', G.cinturon, 'Ponte el cinturón', 'También en viajes cortos y en el asiento de atrás.');
    if (antes !== 'en_curso') luego(() => { v.pregunta = true; v.cambio(); }, demo ? 4000 : 60000);
  }
}

// ---------- Dónde viene el auto ----------
// Vale la posición del conductor si es reciente. Ya en el auto, también sirve el GPS de este celular.
function posicion() {
  if (v.pos && Date.now() - v.visto < VIEJA) return v.pos;
  return v.t.estado === 'en_curso' && window.ANV_seguridad ? window.ANV_seguridad.yo() : null;
}
async function calcula() {
  const x = v, t = x.t, p = posicion(), fase = t.estado === 'en_curso' ? 'viaje' : 'recogida';
  const fin = fase === 'viaje' ? t.destino : t.origen;
  if (x.fase !== fase) { x.fase = fase; x.ruta = null; x.largo = 0; x.a = null; x.pedida = 0; }
  if (!p || !fin || fin.lat == null || !['aceptado', 'en_curso'].includes(t.estado) || t.llego && fase === 'recogida') { x.a = null; return pinta(); }
  const aqui = [p.lat, p.lng], meta = [fin.lat, fin.lng];
  // La ruta se pide una vez, y otra si el auto tomó un camino distinto (como máximo cada 20 segundos).
  if ((!x.ruta || avance(aqui, x.ruta.pts).lejos > 150) && Date.now() - x.pedida > 20000) {
    x.pedida = Date.now();
    const r = await window.ANV_ruta(aqui, meta);
    if (v !== x || x.fase !== fase) return;
    x.ruta = r;
  }
  if (x.ruta) {
    const a = avance(aqui, x.ruta.pts), recta = metros(aqui, meta), sinMapa = x.ruta.min == null;
    a.resta = sinMapa ? recta * 1.3 : a.resta;
    a.min = minutos(a.resta, Number(x.ruta.km) * 1000, x.ruta.min);
    // La barra parte del recorrido completo: el viaje entero, o lo que faltaba cuando aceptó.
    x.largo = Math.max(x.largo, a.resta, fase === 'viaje' && t.origen && t.origen.lat != null ? metros([t.origen.lat, t.origen.lng], meta) : 0);
    a.pct = Math.max(0, Math.min(1, 1 - a.resta / x.largo)); x.a = a; x.aqui = aqui;
    if (fase === 'recogida' && a.resta < CERCA) avisa('cerca', G.auto, 'Tu conductor está llegando', (t.conductorNombre || 'Tu conductor') + ' llega en un ' + t.vehiculo + ' (' + t.placa + '). Ve al punto de recogida.');
  }
  pinta(); publica();
}
// Lo que dicen el título, la línea de abajo y la barra.
// Mientras busca: una barra que avanza hasta los 3 minutos y frases que explican qué pasa. No promete una hora.
const BUSCA = 180000;
function busca(t) {
  const va = Date.now() - v.desde, quien = t.soloMujer ? 'conductoras verificadas' : 'conductores';
  const l = ['Avisamos a los ' + quien + ' conectados en tu ciudad', 'Solo recibe tu pedido quien ANAVRIN ya aprobó', 'Antes de subir, compara la placa y tu señal', 'Podrás compartir el viaje en vivo con quien quieras', 'Podrás grabar el audio del viaje si lo necesitas'];
  if (t.soloMujer) l[0] = l[0].replace('a los', 'a las').replace('conectados', 'conectadas');
  return { barra: Math.min(0.96, va / BUSCA), hay: true, sub: va > BUSCA ? 'Está tardando más de lo normal. Puedes seguir esperando o cancelar sin costo.' : l[Math.floor(va / 7000) % l.length] };
}
function info() {
  if (!v) return {};
  const t = v.t, a = v.a, r = { barra: 0, hay: !!a, pregunta: !!v.pregunta && t.estado === 'en_curso' && !v.hechos.auto, comentado: !!v.hechos.auto, enVivo: !!(vivo && vivo.viaje === t.id), foto: (v.ficha || {}).foto || '', auto: (v.ficha || {}).auto || '' };
  if (t.estado === 'buscando') return { ...r, ...busca(t) };
  if (t.estado === 'aceptado' && t.llego) return { ...r, hay: true, barra: 1, titulo: 'Tu conductor ya llegó', sub: 'Te espera en ' + corto(t.origen && t.origen.nombre) + '. Procura salir en 2 minutos.' };
  if (t.estado === 'aceptado') return { ...r, barra: a ? a.pct : 0, titulo: a ? 'Llega en ' + a.min + ' min' : '', sub: a ? 'Está a ' + dist(a.resta) + '. Espera en ' + corto(t.origen.nombre).replace(/^Tu /, 'tu ') + '.' : 'Esperando la ubicación de tu conductor' };
  if (t.estado === 'en_curso') return { ...r, barra: a ? a.pct : 0, titulo: a ? 'Llegas a las ' + hora12(Date.now() + a.min * 60000) : '', sub: a ? 'En camino a ' + corto(t.destino.nombre) + '. Faltan ' + dist(a.resta) + '.' : 'Esperando la señal de ubicación del viaje' };
  return r;
}
// La pantalla no se redibuja con cada posición: solo cambian estos textos, la barra y el auto del mapa.
function pinta() {
  const i = info(), f = frameOf(APP), pon = (k, fn) => f.querySelectorAll('[data-vj="' + k + '"]').forEach(fn);
  if (v.hay !== i.hay) { v.hay = i.hay; v.cambio(); }
  if (i.titulo) pon('titulo', (e) => { if (e.textContent !== i.titulo) e.textContent = i.titulo; });
  if (i.sub) pon('sub', (e) => { if (e.textContent !== i.sub) e.textContent = i.sub; });
  pintaFijo();
  pon('barra', (e) => { e.style.width = (i.barra * 100).toFixed(1) + '%'; }); pon('auto', (e) => { e.style.left = (i.barra * 100).toFixed(1) + '%'; });
  window.dispatchEvent(new Event('anv-auto'));
}

// ---------- Viaje en vivo para otras personas ----------
let vivo = null; // { id, viaje, ult }
try { vivo = JSON.parse(localStorage.getItem('anv-vivo')); } catch (e) {}
const recuerda = () => { try { if (vivo) localStorage.setItem('anv-vivo', JSON.stringify({ id: vivo.id, viaje: vivo.viaje })); else localStorage.removeItem('anv-vivo'); } catch (e) {} };
function datosVivo() {
  const t = v.t, p = posicion(), activo = ['aceptado', 'en_curso'].includes(t.estado);
  return {
    viaje: t.id, nombre: ((window.ANV.profile && window.ANV.profile.nombre) || '').split(/\s+/)[0] || 'Tu contacto', conductor: t.conductorNombre, vehiculo: t.vehiculo, placa: t.placa,
    destino: t.destino.nombre, estado: t.estado === 'aceptado' && t.llego ? 'llego' : t.estado,
    ...(activo && p ? { lat: p.lat, lng: p.lng, hora: Date.now() } : {}), ...(t.estado === 'en_curso' && v.a ? { llegada: Date.now() + v.a.min * 60000 } : {})
  };
}
function publica(ya) {
  if (!vivo || !v || vivo.viaje !== v.t.id || (!ya && Date.now() - (vivo.ult || 0) < 10000)) return;
  vivo.ult = Date.now();
  const fin = ['terminado', 'cancelado'].includes(v.t.estado);
  // Al terminar, el enlace avisa que llegó, sin ubicación, y deja de abrir en 30 minutos.
  window.ANV.guardaSeguimiento(vivo.id, datosVivo(), fin ? 0.5 : 2);
  if (fin) { vivo = null; recuerda(); }
}
const enlace = () => new URL('seguir.html' + (window.ANV.emulator ? '?emulador=1' : ''), location.href).href + '#' + vivo.id;

// ---------- Hojas ----------
let hoja = null;
function abre(titulo) {
  cierra(); css();
  const root = el('div', 'cv-sh vj' + (isDark(APP) ? ' dk' : '')), c = el('div');
  root.append(c); frameOf(APP).appendChild(root); hoja = root;
  root.addEventListener('click', (e) => { if (e.target === root) cierra(); }); root.addEventListener('keydown', (e) => { if (e.key === 'Escape') cierra(); });
  c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', titulo); c.tabIndex = -1; c.style.outline = 'none'; c.append(el('h3', '', titulo)); c.focus({ preventScroll: true });
  return c;
}
function cierra() { if (hoja) hoja.remove(); hoja = null; }

function conductor() {
  if (!v || !v.t.conductor) return;
  const t = v.t, x = v, f = v.ficha || {}, demo = t.id === DEMO, c = abre('Tu conductor'), caja = el('div', 'vj-c'), fotos = el('div', 'vj-f');
  if (f.foto) { const i = el('img', 'a'); i.src = f.foto; i.alt = 'Foto de ' + t.conductorNombre; fotos.append(i); } else fotos.append(el('span', 'a', (t.conductorNombre || '·')[0]));
  if (f.auto || demo) { const i = el('img', 'b' + (f.auto ? '' : ' g')); i.src = f.auto || 'icons/servicios/viaje.webp'; i.alt = f.auto ? 'Foto del auto' : ''; fotos.append(i); }
  const nota = el('span', '', '');
  caja.append(fotos, el('b', '', t.placa), el('span', '', t.conductorNombre + ' · ' + [t.vehiculo, f.color && !String(t.vehiculo).toLowerCase().includes(f.color.toLowerCase()) ? f.color : ''].filter(Boolean).join(' ')), nota); c.append(caja);
  const r = el('div', 'vj-r'), m = btn('s', '', svg('<path d="M4 20l1.300-4A8 8 0 1 1 8.300 19z"/>', 22), () => { cierra(); window.ANV_chat.open(APP); }); m.append('Mensaje');
  r.append(m, btn('s t', 'Llamar', IC.tel, () => { cierra(); window.ANV_call.call(APP); }));
  if (['aceptado', 'en_curso'].includes(t.estado)) c.append(r);
  c.append(dato(G.escudo, 'Conductor aprobado por ANAVRIN', 'Antes de aprobarlo revisamos su DNI, licencia, SOAT y antecedentes policiales.'), dato(G.auto, 'Antes de subir', 'Compara la placa y la señal de encuentro. Si algo no coincide, no subas.'));
  if (t.estado === 'en_curso' && !v.hechos.auto) c.append(boton('s', 'Comentar sobre el auto', () => comentar()));
  c.append(boton('p', 'Cerrar', cierra));
  if (demo) nota.textContent = '★ 4.9 · ejemplo';
  else window.ANV.publicOf(t.conductor).then((p) => { const n = p && p.comoConductor; if (v === x) nota.textContent = n && n.total ? '★ ' + n.promedio.toFixed(2) + ' · ' + n.total + (n.total === 1 ? ' calificación' : ' calificaciones') + (n.total >= 20 && n.promedio >= 4.9 ? ' · De los mejor calificados' : '') : 'Todavía sin calificaciones'; });
}

// Opciones del punto de recogida y del conductor.
function filas(c, l) { const d = el('div', 'vj-l'); l.filter(Boolean).forEach(([ic, txt, fn, cls]) => { const b = btn(cls || '', '', svg(ic, 24), () => { cierra(); fn(); }); b.removeAttribute('aria-label'); b.append(txt); d.append(b); }); c.append(d, boton('s', 'Cerrar', cierra)); }
const I = { pie: '<circle cx="13" cy="4.500" r="2"/><path d="M9 21l2.500-6-2-3 1-4.500 3.500 1.500 1 2.500 3 1M11.500 15l3 2 1 4M7 12l3.500-4.500"/>', comp: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.600 13.500l6.800 4M15.400 6.500l-6.800 4"/>', no: '<circle cx="12" cy="12" r="9"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/>', msj: '<path d="M4 20l1.300-4A8 8 0 1 1 8.300 19z"/>', ficha: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.6-4 3.600-6 7.500-6s6.900 2 7.500 6"/>' };
const dato2 = (k, t) => { const s = el('span'); s.append(el('small', '', k), t || ''); return s; };
const par = (k, val, nota) => { const d = el('div'), s = dato2(nota, k); s.append(s.firstChild); d.append(s, el('b', '', val)); return d; };
function punto(cancelar) {
  if (!v) return;
  const t = v.t, en = t.estado === 'en_curso', fin = en ? t.destino : t.origen, c = abre('Detalles del viaje');
  const via = el('div', 'vj-v'), pagas = Number(t.precio || 0) - Number(t.descuento || 0);
  via.append(el('i'), dato2('Recogida', (t.origen || {}).nombre), el('i', 'd'), dato2(en && v.a ? 'Destino · llegas a las ' + hora12(Date.now() + v.a.min * 60000) : 'Destino', t.destino.nombre)); c.append(via);
  const caja = el('div', 'vj-d');
  if (t.estado === 'aceptado' && v.codigo) caja.append(par('Tu código', v.codigo, 'Dilo solo al subir al auto'));
  caja.append(par('Precio cerrado', pagas > 0.005 ? 'S/ ' + pagas.toFixed(2) : 'Gratis', pagas > 0.005 ? 'Se paga en efectivo al llegar' : 'Lo cubren tus puntos')); c.append(caja);
  filas(c, [
    [I.pie, en ? 'Ver el destino en Google Maps' : 'Cómo llegar a pie al punto', () => window.open(en ? 'https://www.google.com/maps/search/?api=1&query=' + fin.lat + ',' + fin.lng : 'https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=' + fin.lat + ',' + fin.lng, '_blank', 'noopener')],
    t.conductor && !en && [I.msj, 'Decirle a mi conductor dónde estoy', () => window.ANV_chat.open(APP)],
    t.conductor && [I.comp, 'Compartir los detalles del viaje', () => window.ANV_seguridad.compartir()],
    cancelar && [I.no, 'Cancelar viaje', cancelar, 'no']
  ]);
}
function mas() {
  if (!v || !v.t.conductor) return;
  filas(abre('Más opciones'), [[I.ficha, 'Ver detalles del conductor', conductor], [I.msj, 'Escribir por WhatsApp', () => window.ANV_chat.whatsapp(APP)],
    v.t.estado === 'en_curso' && !v.hechos.auto && [G.auto, 'Comentar sobre el auto', () => comentar()], [G.escudo, 'Seguridad', () => window.ANV_seguridad.centro()]]);
}

// Comentarios sobre el auto: pulgares y un texto opcional. general = lo que tocó en la tarjeta del viaje.
function comentar(general) {
  if (!v || v.hechos.auto) return;
  const x = v, d = {}, c = abre('Comentarios sobre el auto'); if (general != null) d.general = general;
  c.append(el('p', '', general === false ? 'Gracias por avisar. ¿Qué pasó?' : general ? 'Genial, cuéntanos más.' : '¿Cómo está el auto?'), dato(G.candado, 'Tu conductor no ve esto', 'Lo lee solo el equipo de ANAVRIN, para cuidar la calidad de los autos.', 'z'));
  const err = el('div', 'vj-e'), ok = boton('p', 'Enviar', async () => {
    const texto = ta.value.trim(), datos = { ...d, ...(texto ? { texto } : {}) };
    ok.disabled = true; ok.textContent = 'Enviando…';
    const r = x.t.id === DEMO ? { ok: true } : await window.ANV.comentaAuto(x.t, datos);
    if (!r.ok) { err.textContent = r.error; ok.disabled = false; ok.textContent = 'Enviar'; return; }
    x.hechos.auto = 1; if (v === x && x.t.id !== DEMO) guarda();
    if (hoja && hoja.contains(c)) { const g = abre('Gracias por tu comentario'); g.append(el('p', '', x.t.id === DEMO ? 'Es una demostración: no se guardó nada.' : 'Tu conductor no lo verá.'), boton('p', 'Listo', cierra)); }
    x.cambio();
  });
  const revisa = () => { ok.disabled = !Object.keys(d).length && !ta.value.trim(); };
  [['limpieza', 'Limpieza'], ['olor', 'Olor en el auto'], ['temperatura', 'Temperatura']].forEach(([k, n]) => {
    const f = el('div', 'vj-p'), bs = [false, true].map((si) => { const b = btn('', n + (si ? ': bien' : ': mal'), svg(si ? G.sube : G.baja, 24), () => { if (d[k] === si) delete d[k]; else d[k] = si; bs.forEach((y, i) => y.setAttribute('aria-pressed', d[k] === !!i)); revisa(); }); b.setAttribute('aria-pressed', 'false'); return b; });
    f.append(el('span', '', n), ...bs); c.append(f);
  });
  const ta = el('textarea'); ta.maxLength = 300; ta.placeholder = '¿Quieres contarnos algo más? (Opcional)'; ta.setAttribute('aria-label', 'Más comentarios'); ta.addEventListener('input', revisa);
  err.setAttribute('role', 'alert'); revisa(); c.append(ta, err, ok, boton('s', 'Ahora no', cierra));
}

window.ANV_viaje = {
  // Cada cambio del viaje. cambio: la app se vuelve a dibujar.
  viaje(t, cambio) {
    if (!v || v.t.id !== t.id) {
      this.fin();
      let h = {}; try { const g = JSON.parse(localStorage.getItem('anv-avisos')); if (g && g.id === t.id) h = g.hechos; } catch (e) {}
      v = { t, cambio, codigo: '', hechos: h, relojes: [], subs: [], desde: t.creado && t.creado.toMillis ? t.creado.toMillis() : Date.now(), visto: 0, pedida: 0, largo: 0 };
      if (vivo && vivo.viaje !== t.id) { vivo = null; recuerda(); }
    }
    const x = v, antes = x.t.estado; x.t = t; x.cambio = cambio;
    if (t.estado === 'buscando' && !x.reloj) x.reloj = setInterval(() => { if (v === x && !document.hidden) pinta(); }, 3500);
    if (t.estado !== 'buscando' && antes === 'buscando') { clearInterval(x.reloj); x.reloj = null; }
    if (t.conductor && !x.subs.length && ['aceptado', 'en_curso'].includes(t.estado)) {
      let primera = true;
      x.subs = [window.ANV.watchPos(t.conductor, (p) => {
        if (v !== x || !p) return;
        // La primera lectura puede ser antigua: vale si es reciente. Las demás, si cambiaron.
        if (primera ? Math.abs(Date.now() - p.hora) < 120000 : !x.pos || p.hora !== x.pos.hora) x.visto = Date.now();
        primera = false; x.pos = p; calcula();
      }), window.ANV.watchConductor(t.id, (f) => { if (v !== x) return; x.ficha = f; x.cambio(); })];
      x.reloj = setInterval(() => { if (v === x) calcula(); }, 15000);
    }
    etapas(antes); if (antes !== t.estado || t.llego) publica(true); calcula();
    if (!['buscando', 'aceptado', 'en_curso'].includes(t.estado)) { clearInterval(x.reloj); x.subs.forEach((u) => u()); x.subs = []; cierra(); }
  },
  codigo(c) { if (v) { v.codigo = c; etapas(v.t.estado); } },
  // Sale de la pantalla del viaje.
  fin() { quitaFijo(); if (!v) return; clearInterval(v.reloj); v.relojes.forEach(clearTimeout); v.subs.forEach((u) => u()); v = null; cola.length = 0; if (mostrando) mostrando.remove(); mostrando = null; cierra(); },
  aqui: () => (v ? posicion() : null),
  info, conductor, comentar, punto, mas,
  pideAvisos: () => puedeAvisar() && Notification.permission === 'default',
  activaAvisos: async () => { try { await Notification.requestPermission(); } catch (e) {} },
  // Para el mapa: posición del auto, tramo que le falta y etiqueta.
  mapa() {
    if (v && v.a) return { p: v.aqui, pts: v.a.pts, txt: v.fase === 'recogida' ? dist(v.a.resta) : '' };
    // Ya llegó: el auto queda donde está, sin tramo ni distancia.
    const p = v && v.t.estado === 'aceptado' && v.t.llego && posicion();
    return p ? { p: [p.lat, p.lng], pts: [[p.lat, p.lng]], txt: '' } : null;
  },
  // Crea el enlace en vivo. Devuelve '' si el servidor no lo guardó.
  async comparte() {
    if (!v || v.t.id === DEMO || !v.t.conductor) return '';
    if (vivo && vivo.viaje === v.t.id) return enlace();
    const id = window.ANV.nuevoSeguimiento(), x = v;
    const ok = await Promise.race([window.ANV.guardaSeguimiento(id, datosVivo()), new Promise((r) => setTimeout(() => r(false), 8000))]);
    if (!ok || v !== x) { window.ANV.borraSeguimiento(id); return ''; }
    vivo = { id, viaje: x.t.id, ult: Date.now() }; recuerda(); x.cambio(); return enlace();
  },
  enlace: () => (v && vivo && vivo.viaje === v.t.id ? enlace() : ''),
  async deja() { if (!vivo) return true; const ok = await window.ANV.borraSeguimiento(vivo.id); if (ok) { vivo = null; recuerda(); if (v) v.cambio(); } return ok; },
  codigoDe: () => (v && v.t.estado === 'aceptado' ? v.codigo : '')
};
