// Grabar el audio del viaje (window.ANV_grabar). Opcional y pensado para la noche (9 p. m. a 5 a. m.).
// El audio queda solo en este celular: no se envía a ANAVRIN. Se borra a los 7 días, o antes si la persona quiere.
// Primero se avisa al conductor por el chat. Si ese aviso no sale, no se graba.
import { frameOf, isDark, el, btn, svg } from './chat.js';
import { DEMO } from './demo.js';
import { esNoche } from './ruta.js';

const APP = 'pasajero', DIAS = 7, MAX = 4 * 3600000;
const ONDA = '<path d="M3 11v2M7 8v8M11 4v16M15 8v8M19 10v4"/>', CANDADO = '<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>', PERSONA = '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.6-4 3.600-6 7.500-6s6.900 2 7.500 6"/>', CEL = '<rect x="6.500" y="3" width="11" height="18" rx="2.500"/><path d="M11 18h2"/>';
const CSS = `
.gb>div{max-height:94%;overflow-y:auto;gap:12px}.gb h3{line-height:1.2;text-wrap:balance}.cv-sh.gb p{margin:0}
.cv-sh.gb button.p,.cv-sh.gb button.s{width:100%;flex:none}
.gb-h{height:112px;flex:none;border-radius:20px;background:radial-gradient(circle at 78% 20%,#3b3470,#14122b 70%);display:flex;align-items:center;justify-content:center;color:#ff7a70}.gb-h svg{width:92px;height:92px}
.gb-i{display:flex;gap:14px;font-size:15px;line-height:1.4}.gb-i svg{flex:none}
.gb-g{border-radius:16px;background:#f2f2f7;padding:12px 14px;display:flex;flex-direction:column;gap:9px;flex:none}.dk .gb-g{background:#2c2c2e}.gb-g b{font-size:15px}.gb-g small{display:block;font-size:13px;font-weight:400;opacity:.75}
.gb-g audio{width:100%;height:40px}.gb-g div{display:flex;gap:8px}.cv-sh.gb .gb-g button{flex:1;min-height:44px;font-size:14px;background:#fff;color:#111}.cv-sh.gb.dk .gb-g button{background:#48484a;color:#fff}
.gb-e{font-size:14px;font-weight:600;line-height:1.4;color:#b71c1c}.dk .gb-e{color:#ffc4be}
`;
const EXT = { 'audio/mp4': '.m4a', 'audio/ogg': '.ogg' };
const boton = (cls, txt, fn) => { const b = btn(cls, '', '', fn); b.textContent = txt; return b; };
const linea = (ic, txt) => { const d = el('div', 'gb-i'); d.innerHTML = svg(ic, 24); d.append(el('span', '', txt)); return d; };

// ---------- Guardado en el celular ----------
// Se guarda por trozos cada 10 segundos: si la app se cierra, queda lo grabado hasta ahí.
let bd = null;
const base = () => (bd = bd || new Promise((ok, no) => {
  const r = indexedDB.open('anv-audio', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('audios', { keyPath: 'id' }); r.result.createObjectStore('trozos', { autoIncrement: true }).createIndex('de', 'de'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => { bd = null; no(r.error); };
}));
const op = async (tablas, modo, fn) => { const d = await base(); return new Promise((ok, no) => { const tx = d.transaction(tablas, modo), r = fn(tx); tx.oncomplete = () => ok(r && r.result); tx.onerror = tx.onabort = () => no(tx.error); }); };
const lista = () => op(['audios'], 'readonly', (tx) => tx.objectStore('audios').getAll()).then((l) => l.sort((a, b) => b.inicio - a.inicio), () => []);
const trozos = (id) => op(['trozos'], 'readonly', (tx) => tx.objectStore('trozos').index('de').getAll(id));
const borra = (id) => op(['audios', 'trozos'], 'readwrite', (tx) => { tx.objectStore('audios').delete(id); const c = tx.objectStore('trozos').index('de').openCursor(id); c.onsuccess = () => { if (c.result) { c.result.delete(); c.result.continue(); } }; });
const limpia = () => window.indexedDB && lista().then((l) => l.filter((a) => a.inicio < Date.now() - DIAS * 86400000).forEach((a) => borra(a.id)));

// ---------- Grabación ----------
let ultimo = Promise.resolve(); // la última parte del audio ya quedó guardada
let viaje = null, cambio = () => {}, rec = null, hoja = null, pidiendo = false, error = '';
const puede = () => !!(navigator.mediaDevices && window.MediaRecorder && window.indexedDB);
const noche = () => { try { return localStorage.getItem('anv-audio-noche'); } catch (e) { return null; } };
const ponNoche = (si) => { try { localStorage.setItem('anv-audio-noche', si ? '1' : '0'); } catch (e) {} };

async function inicia() {
  if (rec || pidiendo || !viaje) return false;
  const t = viaje; error = '';
  if (t.id === DEMO) { rec = { demo: true, viaje: DEMO }; cambio(); return true; }
  if (!puede()) { error = 'Este navegador no permite grabar audio.'; return false; }
  pidiendo = true; let st = null;
  try {
    st = await navigator.mediaDevices.getUserMedia({ audio: true });
    await base();
    const a = await window.ANV.sendMessage(t.id, { tipo: 'texto', texto: 'Aviso de seguridad: estoy grabando el audio de este viaje.' + (window.ANV_informe.para() ? ' Al terminar lo enviaré a un contacto de confianza.' : '') });
    if (!a.ok) throw new Error('aviso');
    if (!viaje || viaje.id !== t.id || viaje.estado !== 'en_curso') throw new Error('fin');
  } catch (e) {
    if (st) st.getTracks().forEach((x) => x.stop());
    pidiendo = false;
    error = e.message === 'aviso' ? 'No se está grabando: no pudimos avisar a tu conductor. Revisa tu internet.' : e.message === 'fin' ? '' : e.name === 'NotAllowedError' ? 'No se está grabando: permite el micrófono para ANAVRIN en tu celular.' : 'No se está grabando: no pudimos usar el micrófono o guardar el audio.';
    return false;
  }
  pidiendo = false;
  const tipo = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find((x) => MediaRecorder.isTypeSupported(x));
  const m = new MediaRecorder(st, { ...(tipo ? { mimeType: tipo } : {}), audioBitsPerSecond: 24000 }), id = t.id + '-' + Date.now();
  const ficha = { id, destino: t.destino.nombre, conductor: t.conductorNombre || '', placa: t.placa || '', tipo: (m.mimeType || tipo || 'audio/webm').split(';')[0], inicio: Date.now(), dur: 0 };
  const yo = rec = { m, st, viaje: t.id };
  let guardado = Promise.resolve(), fin; ultimo = new Promise((ok) => { fin = ok; }); m.onstop = () => guardado.then(fin, fin);
  // Un fallo al guardar detiene la grabación: no se deja creer que sigue.
  const falla = () => { if (rec === yo) { para(); error = 'La grabación se detuvo: no se pudo guardar en tu celular.'; cambio(); } };
  m.ondataavailable = (e) => {
    if (!e.data.size) return;
    ficha.dur = Math.round((Date.now() - ficha.inicio) / 1000);
    guardado = e.data.arrayBuffer().then((b) => op(['audios', 'trozos'], 'readwrite', (tx) => { tx.objectStore('audios').put(ficha); tx.objectStore('trozos').add({ de: id, b }); })).catch(falla);
  };
  st.getAudioTracks()[0].onended = () => { if (rec === yo) { para(); error = 'La grabación se detuvo: otra app tomó el micrófono.'; cambio(); } };
  yo.tope = setTimeout(para, MAX);
  m.start(10000); cambio(); return true;
}
function para() {
  if (!rec) return;
  const r = rec; rec = null;
  if (!r.demo) { clearTimeout(r.tope); if (r.m.state !== 'inactive') r.m.stop(); r.st.getTracks().forEach((x) => { x.onended = null; x.stop(); }); }
  cambio();
}

// ---------- Hojas ----------
function abre(titulo, dibujo) {
  cierra();
  if (!document.getElementById('gb-css')) { const s = el('style'); s.id = 'gb-css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = el('div', 'cv-sh gb' + (isDark(APP) ? ' dk' : '')), c = el('div'); root.append(c); frameOf(APP).appendChild(root); hoja = root;
  root.addEventListener('click', (e) => { if (e.target === root) cierra(); }); root.addEventListener('keydown', (e) => { if (e.key === 'Escape') cierra(); });
  c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', titulo); c.tabIndex = -1; c.style.outline = 'none';
  if (dibujo) { const h = el('div', 'gb-h'); h.innerHTML = svg(ONDA, 92); c.append(h); }
  c.append(el('h3', '', titulo)); c.focus({ preventScroll: true });
  return c;
}
function cierra() { if (hoja) { hoja.querySelectorAll('audio').forEach((a) => { a.pause(); URL.revokeObjectURL(a.src); }); hoja.remove(); } hoja = null; }
function ofrece(deNoche) {
  const c = abre(deNoche ? 'Graba el audio de tus viajes de noche' : 'Grabar el audio de este viaje', true), err = el('div', 'gb-e'); err.setAttribute('role', 'alert');
  c.append(el('p', '', deNoche ? 'Tu celular puede grabar solo en los viajes de 9 p. m. a 5 a. m. Puedes apagarlo cuando quieras en Seguridad.' : 'Graba con tu celular mientras dura el viaje.'),
    linea(CANDADO, 'El audio queda en tu celular. ANAVRIN no lo recibe. Se borra a los ' + DIAS + ' días. Solo sale si tú lo envías.'),
    linea(PERSONA, 'Tu conductor recibe un aviso en el chat de que estás grabando.'),
    linea(CEL, 'Deja la app abierta: si bloqueas el celular, la grabación puede cortarse.'));
  const q = el('div', 'gb-i'); q.style.cssText = 'flex-direction:column;gap:9px'; q.append(el('b', '', 'Al terminar, enviar el audio y el informe a:'), window.ANV_informe.elige(() => { cierra(); window.ANV_seguridad.contactos(() => ofrece(deNoche)); })); c.append(q);
  const g = boton('p', 'Grabar audio', async () => { g.disabled = true; g.textContent = 'Empezando…'; if (await inicia()) { if (deNoche && viaje.id !== DEMO) ponNoche(true); cierra(); } else { err.textContent = error; g.disabled = false; g.textContent = 'Grabar audio'; } });
  c.append(err, g, boton('s', 'Ahora no', () => { if (deNoche && viaje && viaje.id !== DEMO) ponNoche(false); cierra(); }));
}
function grabando() {
  const c = abre('Grabando el audio del viaje', true);
  c.append(el('p', '', rec.demo ? 'Es una demostración: no se está grabando nada.' : 'Tu conductor ya recibió el aviso. El audio se guarda solo en tu celular.'), boton('p', 'Seguir grabando', cierra), boton('s', 'Detener grabación', () => { para(); cierra(); }));
}
async function misAudios() {
  const l = await lista(), c = abre('Mis grabaciones');
  c.append(el('p', '', l.length ? 'Están solo en este celular y se borran a los ' + DIAS + ' días. Si necesitas una para un reclamo o una denuncia, guárdala.' : 'No tienes grabaciones en este celular.'));
  l.forEach((a) => {
    const g = el('div', 'gb-g'), n = el('b', '', 'A ' + String(a.destino).split(',')[0]), f = el('div');
    n.append(el('small', '', new Date(a.inicio).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }) + ' · ' + Math.max(1, Math.round(a.dur / 60)) + ' min · ' + [a.conductor, a.placa].filter(Boolean).join(', ')));
    const blob = () => trozos(a.id).then((p) => new Blob(p.map((x) => x.b), { type: a.tipo }));
    f.append(boton('', 'Escuchar', async () => { if (g.querySelector('audio')) return; const au = el('audio'); au.controls = true; au.src = URL.createObjectURL(await blob()); f.before(au); au.play().catch(() => {}); }),
      boton('', 'Guardar', async () => { const u = URL.createObjectURL(await blob()), k = el('a'); k.href = u; k.download = 'viaje-anavrin-' + new Date(a.inicio).toISOString().slice(0, 16).replace(/[T:]/g, '-') + (EXT[a.tipo] || '.webm'); k.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }),
      ...(window.ANV_informe.hay(a.id.replace(/-\d+$/, '')) ? [boton('', 'Enviar', () => { cierra(); window.ANV_informe.abre(a.id.replace(/-\d+$/, '')); })] : []),
      boton('', 'Borrar', async (e) => { if (e.target.textContent === 'Borrar') { e.target.textContent = '¿Seguro?'; return; } await borra(a.id); misAudios(); }));
    g.append(n, f); c.append(g);
  });
  c.append(boton('p', 'Cerrar', cierra));
}

window.ANV_grabar = {
  viaje(t, alCambiar) {
    const antes = viaje && viaje.id === t.id ? viaje.estado : ''; viaje = t; cambio = alCambiar;
    if (rec && (rec.viaje !== t.id || t.estado !== 'en_curso')) para();
    if (t.estado !== 'en_curso') { if (hoja) cierra(); return; }
    if (antes === 'en_curso' || t.id === DEMO || !puede() || !esNoche(Date.now())) return;
    if (noche() === '1') inicia().then((ok) => { if (!ok) cambio(); });
    else if (noche() === null) setTimeout(() => { if (viaje && viaje.id === t.id && viaje.estado === 'en_curso' && !rec && !hoja && !frameOf(APP).querySelector('.cv,.cv-sh,.ll')) ofrece(true); }, 9000);
  },
  fin() { para(); viaje = null; error = ''; cierra(); },
  boton: () => (rec ? grabando() : ofrece(viaje.id === DEMO || esNoche(Date.now()))),
  info: () => ({ on: !!rec, error, puede: puede() }),
  // Los audios de un viaje, con su archivo, para enviarlos con el informe (web/informe.js).
  async del(id) { await Promise.race([ultimo, new Promise((ok) => setTimeout(ok, 4000))]); const l = (await lista()).filter((a) => a.id.replace(/-\d+$/, '') === id); return Promise.all(l.map(async (a) => ({ ...a, ext: EXT[a.tipo] || '.webm', blob: new Blob((await trozos(a.id)).map((x) => x.b), { type: a.tipo }) }))); },
  misAudios, noche: () => noche() === '1', ponNoche
};
limpia();
