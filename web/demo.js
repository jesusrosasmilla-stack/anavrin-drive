// Demostración del viaje (window.ANV_demo): un conductor de ejemplo recorre todos los pasos de un viaje.
// Todo ocurre en este celular. El viaje "demo" nunca llega a Firestore: las funciones de ANV que reciben ese
// id se responden aquí, y así la pantalla del viaje, el chat, la llamada y el juego son los mismos de siempre.
export const DEMO = 'demo';
import { metros } from './ruta.js';
import { foto } from './afilia.js';
const COND = 'demo-conductor';
const PASOS = [
  { txt: 'Buscando conductor', ms: 5000, n: 'El pasajero pide su viaje. La app busca un conductor cerca y le va contando qué pasa.', v: { estado: 'buscando' } },
  { txt: 'En camino', ms: 26000, n: 'El auto se mueve en el mapa. La app dice a qué distancia está, en cuánto llega y qué debes tener listo.', v: { estado: 'aceptado', conductor: COND, conductorNombre: 'Luis (demo)', vehiculo: 'Toyota Yaris gris', placa: 'DEMO-01' } },
  { txt: 'Ya llegó', ms: 10000, n: 'Antes de subir, compara la placa y la señal. Luego dile tu código al conductor.', v: { llego: true } },
  { txt: 'En viaje', ms: 22000, n: 'La barra avanza con el auto y ves la hora de llegada. La app te recuerda el cinturón.', v: { estado: 'en_curso' } },
  { txt: 'Llegaste', n: 'Pagas en efectivo el precio que viste al pedir, y calificas tu viaje.', v: { estado: 'terminado' } }
];
// Funciones que la demostración abre sola. paso y en: cuándo empieza. a: qué toca y en qué momento (ms desde que empieza).
// mira: solo resalta esa parte de la pantalla, sin tocarla.
// hoja: sube y baja la hoja del viaje, y al terminar la deja en su lugar.
// Si la persona toca la pantalla, deja de tocar por ella y espera a que cierre lo que está viendo.
const nivel = (n) => { if (window.ANV_mueve) window.ANV_mueve.nivel('pasajero', n); };
const ESCENAS = [
  { paso: 1, en: 3000, ms: 4500, n: 'Tu código está arriba, siempre a la vista. Dilo al conductor solo al subir.', mira: '[data-demo="codigo"]' },
  { paso: 1, en: 5000, ms: 4500, n: 'Dónde esperar y cuánto pagas: el punto de recogida y el efectivo que debes llevar.', mira: '[data-demo="punto"]' },
  { paso: 1, en: 7000, ms: 4500, n: 'Quién viene por ti: placa, modelo y color del auto, con su foto y su calificación.', mira: '[data-demo="conductor"]' },
  { paso: 1, en: 9500, ms: 7500, hoja: true, n: 'La hoja se achica para ver más mapa y se agranda para ver más datos. Muévela con el dedo.', a: [[0, () => nivel('baja')], [3000, () => nivel('alta')], [6000, () => nivel('media')]] },
  { paso: 1, en: 14000, ms: 7000, n: 'Detalles del conductor: su placa, su auto, su calificación y cómo contactarlo.', a: [[0, '[aria-label="Ver los datos de tu conductor"]']] },
  { paso: 1, en: 15500, ms: 7000, n: 'Detalles del viaje: ruta, código, precio, cómo llegar al punto, compartir y cancelar.', a: [[0, '[aria-label="Detalles del viaje"]']] },
  { paso: 1, en: 16500, ms: 7000, n: 'El botón Seguridad, sobre el mapa: compartir, revisar al conductor, SOS y Policía.', a: [[0, 'Seguridad']] },
  { paso: 1, en: 17500, ms: 14000, n: 'Comparte el viaje con quien viaja o con tu familia, para que lo sigan en vivo.', a: [[0, 'Compartir'], [3000, 'Con quien viaja'], [5500, 'Con otras personas'], [7500, 'Elegir contacto']] },
  { paso: 1, en: 19000, ms: 6000, n: 'Chat privado con el conductor. Ninguno ve el número del otro.', a: [[0, 'Mensaje']] },
  { paso: 2, en: 7000, ms: 5000, n: 'La señal de encuentro: el celular del conductor debe mostrar la misma.', a: [[0, 'Tu señal']] },
  { paso: 3, en: 7000, ms: 14500, n: 'Comenta cómo está el auto. El conductor no lo ve: lo lee solo ANAVRIN.', a: [[0, '[aria-label="El auto está bien"]'], [2500, '[aria-label="Limpieza: bien"]'], [4000, '[aria-label="Olor en el auto: bien"]'], [5500, '[aria-label="Temperatura: bien"]'], [7000, (m) => { const t = m.querySelector('.vj textarea'); if (t) { t.value = 'Auto muy limpio y cómodo.'; t.dispatchEvent(new Event('input')); } }], [9000, 'Enviar']] },
  { paso: 3, en: 10500, ms: 10000, n: 'De noche (9 p. m. a 5 a. m.) puedes grabar el audio y elegir a quién enviarlo al llegar. Se avisa al conductor.', a: [[0, 'Grabar audio'], [4000, 'Mamá'], [7000, '.gb button.p'], [7500, sube]] },
  { paso: 3, en: 15000, ms: 6000, n: 'Mientras viajas, juega a adivinar lugares del Perú y gana puntos.', a: [[0, 'Juega y gana']] },
  // Si se eligió un contacto, el informe se abre solo al llegar.
  { paso: 4, en: 0, ms: 17000, n: 'Al llegar se arma un informe para tu familia: PDF del viaje y video del recorrido.', a: [[2000, (m) => { if (!m.querySelector('.if')) { const b = busca('Enviar informe'); if (b) b.click(); } }], [14000, '.if button.p']] }
];
// Con algo abierto encima (chat, llamada, juego, señal, cancelar) los pasos esperan.
const ENCIMA = '.cv,.cv-sh,.ll,.jg,.sn';
// Alto de la barra dorada con la explicación de cada paso. Lo que se abre encima empieza debajo.
export const BARRA = 112;
const CSS = `.frame.con-demo>.cv,.frame.con-demo>.cv-sh,.frame.con-demo>.ll,.frame.con-demo>.jg,.frame.con-demo>.sn{top:${BARRA}px;height:auto;bottom:0}.frame.con-demo>.cv-to,.frame.con-demo>.ll-av2{top:${BARRA + 10}px}.frame.con-demo>.ll-pi{top:${BARRA + 64}px}
.demo-t{animation:demoT .7s ease-out infinite alternate;border-radius:14px}@keyframes demoT{from{box-shadow:0 0 0 0 rgba(217,185,126,.95)}to{box-shadow:0 0 0 7px rgba(217,185,126,.7)}}
@media (prefers-reduced-motion:reduce){.demo-t{animation:none;box-shadow:0 0 0 5px #D9B97E}}`;

let d = null; // la demostración en marcha
const marco = () => document.querySelector('#phone-pasajero .frame');
const avisa = (k) => { const x = d; if (x) x.subs[k].forEach((cb) => cb(x[k])); };
// Como en Firestore: primero llega el valor actual y luego cada cambio.
const mira = (k) => (id, cb) => {
  const x = d; if (!x) return () => {};
  x.subs[k].add(cb);
  Promise.resolve().then(() => { if (x === d && x.subs[k].has(cb)) cb(x[k]); });
  return () => x.subs[k].delete(cb);
};
const luego = (fn, ms) => { const x = d; x.relojes.push(setTimeout(() => { if (x === d) fn(); }, ms)); };
const mensaje = (m, mio) => { d.mensajes = d.mensajes.concat({ ...m, id: 'm' + d.mensajes.length, mio, hora: Date.now() }); avisa('mensajes'); };
const cambia = (v) => { d.viaje = { ...d.viaje, ...v }; avisa('viaje'); };

function paso(n) {
  d.paso = n; d.va = 0;
  cambia(PASOS[n].v);
  if (n === 1) luego(() => d.paso === 1 && mensaje({ tipo: 'texto', texto: 'Hola, soy Luis, tu conductor de ejemplo. Ya voy en camino.' }, false), 2500);
}
// ---------- Escenas ----------
const AVISO = 1000; // el botón se resalta este tiempo antes de tocarlo
function busca(q) {
  if (/^[.[]/.test(q)) return marco().querySelector(q);
  // Primero lo que está abierto encima; si no hay nada, la pantalla del viaje.
  const capa = [...marco().querySelectorAll(ENCIMA)].pop() || document.getElementById('app-pasajero');
  return [...capa.querySelectorAll('button')].find((b) => b.textContent.includes(q));
}
function resalta(b) {
  const l = b.closest('[style*="overflow-y: auto"]'); // solo se mueve la hoja del viaje, no la página
  if (l) { const z = parseFloat(marco().style.zoom) || 1, r = b.getBoundingClientRect(), c = l.getBoundingClientRect(); if (r.bottom > c.bottom - 12 || r.top < c.top + 12) l.scrollTop += (r.top - c.top - (c.height - r.height) / 2) / z; }
  b.classList.add('demo-t');
}
function empieza(e) { d.hechas.add(e); d.va = Math.max(d.va, e.en); d.esc = e; d.escVa = -AVISO; avisa('viaje'); escena(); }
function escena() {
  const e = d.esc;
  if (e.mira) { const b = busca(e.mira); if (b) resalta(b); }
  (e.a || []).forEach(([ms, q]) => {
    if (typeof q === 'function') { if (d.escVa === ms) q(marco()); return; }
    if (d.escVa === ms) { const b = busca(q); if (b) { b.classList.remove('demo-t'); b.click(); } } else if (d.escVa >= ms - AVISO && d.escVa < ms) { const b = busca(q); if (b) resalta(b); }
  });
  d.escVa += 500;
  if (d.escVa > e.ms) cierraEscena();
}
// Sube la pantalla del viaje, para ver otra vez el avance.
function sube() { const l = document.querySelector('#app-pasajero [style*="overflow-y: auto"]'); if (l) l.scrollTop = 0; }
// Cierra lo que abrió la demostración. Devuelve true si se cierra con "atrás" del navegador, que tarda un instante.
function cierraEscena() {
  if (!d.esc) return false;
  const { mira, hoja } = d.esc; d.esc = null;
  if (hoja) nivel('media');
  if (mira) { avisa('viaje'); sube(); return false; }
  const o = [...marco().querySelectorAll(ENCIMA)].pop();
  if (o) { const b = o.matches('.sg') ? [...o.querySelectorAll('button')].pop() : o.matches('.cv-sh') ? o : o.querySelector('button'); if (b) b.click(); }
  sube(); avisa('viaje');
  return !!o && o.matches('.cv,.jg');
}
const pendiente = (hasta) => ESCENAS.find((e) => e.paso === d.paso && e.en <= hasta && !d.hechas.has(e));
function tocan(ev) { if (d && d.esc && ev.isTrusted && !ev.target.closest('.demo-barra')) { d.esc = null; avisa('viaje'); } }

function tic() {
  const p = PASOS[d.paso];
  if (document.hidden || d.espera) return;
  if (d.esc) return escena();
  if (marco().querySelector(ENCIMA)) return;
  const e = pendiente(d.va); if (e) return empieza(e);
  if (!p.ms) return;
  d.va += 500;
  if (d.va >= p.ms) return paso(d.paso + 1);
  mueve();
}
// El auto de ejemplo recorre las calles reales: primero hacia la recogida y luego hacia el destino.
async function rutas() {
  const x = d, { origen: o, destino: f } = x.viaje, a = [o.lat, o.lng];
  [x.ida, x.viajeRuta] = await Promise.all([window.ANV_ruta([o.lat + 0.009, o.lng + 0.006], a), window.ANV_ruta(a, [f.lat, f.lng])]);
}
function mueve() {
  const r = d.paso === 1 ? d.ida : d.paso === 3 ? d.viajeRuta : null; if (!r) return;
  const largos = r.pts.slice(1).map((p, i) => metros(r.pts[i], p)); let m = largos.reduce((s, x) => s + x, 0) * Math.min(1, d.va / PASOS[d.paso].ms), i = 0;
  while (i < largos.length - 1 && m > largos[i]) m -= largos[i++];
  const a = r.pts[i], b = r.pts[i + 1], k = largos[i] ? m / largos[i] : 0;
  d.pos = { lat: a[0] + (b[0] - a[0]) * k, lng: a[1] + (b[1] - a[1]) * k, hora: Date.now() }; avisa('pos');
}

const LOCAL = {
  watchTrip: mira('viaje'), watchCode: mira('codigo'), watchContact: mira('contacto'), watchMessages: mira('mensajes'),
  watchCalls: mira('llamadas'), watchJuego: mira('juego'),
  watchPeer: (id, uid, cb) => mira(uid === COND ? 'otro' : 'yo')(id, cb),
  watchConductor: mira('ficha'),
  tripSignal: async () => ({ animal: 0, color: 0 }),
  cancelTrip: async () => ({ ok: true }),
  rate: async () => ({ ok: true }),
  juegoDe: async () => (d ? d.juego : null),
  responder: async (id, bien) => { if (d) { d.juego = { n: d.juego.n + 1, ok: d.juego.ok + (bien ? 1 : 0) }; avisa('juego'); } return { ok: true, gano: 0 }; },
  markChat: async (id, campos) => { if (d) { d.yo = { ...d.yo, ...Object.fromEntries(campos.map((c) => [c, Date.now()])) }; avisa('yo'); } },
  sendMessage: async (id, m) => {
    if (!d) return { ok: false, error: 'La demostración terminó.' };
    mensaje(m, true);
    luego(() => { const t = Date.now(); d.otro = { recibido: t, leido: t, escribiendo: t }; avisa('otro'); }, 900);
    luego(() => mensaje({ tipo: 'texto', texto: 'Recibido. En un viaje real, aquí te responde tu conductor.' }, false), 2600);
    return { ok: true };
  },
  endCall: async () => {}
};

// Desvía solo el viaje "demo"; los viajes reales pasan sin ningún cambio.
export function conDemo(ANV) {
  Object.keys(LOCAL).forEach((k) => {
    const real = ANV[k];
    ANV[k] = (id, ...a) => ((id && id.id ? id.id : id) === DEMO ? LOCAL[k](id, ...a) : real(id, ...a));
  });
  const pos = ANV.watchPos; ANV.watchPos = (uid, cb) => (uid === COND ? mira('pos')(uid, cb) : pos(uid, cb));
}

window.ANV_demo = {
  ID: DEMO, total: PASOS.length,
  // viaje = { servicio, precio, origen, destino }. Devuelve el viaje para mostrarlo.
  start(viaje) {
    this.stop();
    if (!document.getElementById('demo-css')) { const s = document.createElement('style'); s.id = 'demo-css'; s.textContent = CSS; document.head.appendChild(s); }
    marco().classList.add('con-demo');
    const nada = { recibido: 0, leido: 0, escribiendo: 0 };
    d = {
      viaje: { ...viaje, id: DEMO, ...PASOS[0].v }, codigo: '4821', contacto: '', mensajes: [], llamadas: [], juego: { n: 0, ok: 0 }, ficha: { foto: foto('perfil', false) }, pos: null, yo: nada, otro: nada,
      paso: 0, va: 0, esc: null, hechas: new Set(), relojes: [], subs: {}
    };
    ['viaje', 'codigo', 'contacto', 'mensajes', 'llamadas', 'juego', 'ficha', 'pos', 'yo', 'otro'].forEach((k) => { d.subs[k] = new Set(); });
    d.tic = setInterval(tic, 500); rutas(); marco().addEventListener('pointerdown', tocan, true);
    return d.viaje;
  },
  stop() { if (!d) return; clearInterval(d.tic); d.relojes.forEach(clearTimeout); d = null; marco().classList.remove('con-demo'); marco().removeEventListener('pointerdown', tocan, true); },
  // Siguiente: la próxima función de este paso o, si ya se vieron todas, el próximo paso.
  next() {
    if (!d || d.espera || !PASOS[d.paso].ms) return;
    const x = d, sigue = () => { x.espera = false; if (d !== x) return; const e = pendiente(Infinity); if (e) empieza(e); else paso(d.paso + 1); };
    // Con el chat o el juego se espera a que terminen de cerrarse: un segundo "atrás" sacaría a la persona de la app.
    if (cierraEscena()) { x.espera = true; window.addEventListener('popstate', sigue, { once: true }); } else sigue();
  },
  info() { return d && { n: d.paso + 1, txt: PASOS[d.paso].txt, nota: (d.esc || PASOS[d.paso]).n, fin: !PASOS[d.paso].ms }; }
};
