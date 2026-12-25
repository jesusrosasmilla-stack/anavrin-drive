// Demostración del viaje (window.ANV_demo): un conductor de ejemplo recorre todos los pasos de un viaje.
// Todo ocurre en este celular. El viaje "demo" nunca llega a Firestore: las funciones de ANV que reciben ese
// id se responden aquí, y así la pantalla del viaje, el chat, la llamada y el juego son los mismos de siempre.
export const DEMO = 'demo';
import { metros } from './ruta.js';
const COND = 'demo-conductor';
const PASOS = [
  { txt: 'Buscando conductor', ms: 4000, v: { estado: 'buscando' } },
  { txt: 'En camino', ms: 15000, v: { estado: 'aceptado', conductor: COND, conductorNombre: 'Luis (demo)', vehiculo: 'Toyota Yaris gris', placa: 'DEMO-01' } },
  { txt: 'Ya llegó', ms: 10000, v: { llego: true } },
  { txt: 'En viaje', ms: 15000, v: { estado: 'en_curso' } },
  { txt: 'Llegaste', v: { estado: 'terminado' } }
];
// Con algo abierto encima (chat, llamada, juego, señal, cancelar) los pasos esperan.
const ENCIMA = '.cv,.cv-sh,.ll,.jg,.sn';
const CSS = '.frame.con-demo>.cv,.frame.con-demo>.cv-sh,.frame.con-demo>.ll,.frame.con-demo>.jg,.frame.con-demo>.sn{top:48px;height:auto;bottom:0}.frame.con-demo>.cv-to,.frame.con-demo>.ll-av2{top:58px}.frame.con-demo>.ll-pi{top:112px}';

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
function tic() {
  const p = PASOS[d.paso];
  if (!p.ms || document.hidden || marco().querySelector(ENCIMA)) return;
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
      viaje: { ...viaje, id: DEMO, ...PASOS[0].v }, codigo: '4821', contacto: '', mensajes: [], llamadas: [], juego: { n: 0, ok: 0 }, ficha: {}, pos: null, yo: nada, otro: nada,
      paso: 0, va: 0, relojes: [], subs: {}
    };
    ['viaje', 'codigo', 'contacto', 'mensajes', 'llamadas', 'juego', 'ficha', 'pos', 'yo', 'otro'].forEach((k) => { d.subs[k] = new Set(); });
    d.tic = setInterval(tic, 500); rutas();
    return d.viaje;
  },
  stop() { if (!d) return; clearInterval(d.tic); d.relojes.forEach(clearTimeout); d = null; marco().classList.remove('con-demo'); },
  next() { if (d && PASOS[d.paso].ms) paso(d.paso + 1); },
  info() { return d && { n: d.paso + 1, txt: PASOS[d.paso].txt, fin: !PASOS[d.paso].ms }; }
};
