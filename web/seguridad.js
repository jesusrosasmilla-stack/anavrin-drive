// Seguridad del pasajero (window.ANV_seguridad): botón SOS, contactos de confianza y vigilancia de la ruta.
// Regla de esta pantalla: nunca dice que algo se envió si el servidor no lo confirmó, y siempre deja a la vista el 105.
// Va por encima de todo, también de las llamadas: "¿Todo bien?" no puede quedar tapado.
import { frameOf, isDark, el, btn, svg, IC, hhmm, gmaps } from './chat.js';
import { DEMO } from './demo.js';
import { Vigia } from './ruta.js';

const APP = 'pasajero', CUENTA = 5, RESPUESTA = 90, GPS_VIEJO = 90000;
const TEL = '<path d="M5 4h4l1.500 4.500-2.200 1.600a12 12 0 0 0 5.600 5.600l1.600-2.200L20 15v4a1.500 1.500 0 0 1-1.600 1.500A15.500 15.500 0 0 1 3.500 5.600 1.500 1.500 0 0 1 5 4z"/>';
const CSS = `
.cv-sh.sg{z-index:3400}
.sg>div{max-height:94%;overflow-y:auto;gap:12px}
.sg h3{line-height:1.2;text-wrap:balance}.cv-sh.sg p{margin:0}
.sg .n{font-size:54px;line-height:1;font-weight:750;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.cv-sh.sg .r{background:#c62828;color:#fff;width:100%;flex:none}
.cv-sh.sg button.p,.cv-sh.sg button.s{width:100%;flex:none}
.sg-e{border-radius:16px;padding:12px 14px;font-size:15px;line-height:1.4;font-weight:600;background:#e3f2e8;color:#1b5e20}.sg-e.no{background:#fdecec;color:#8e1b1b}.sg-e.va{background:#fff3d6;color:#5c4400}
.dk .sg-e{background:#1b3a24;color:#b9e5c4}.dk .sg-e.no{background:#4a1d1d;color:#ffc4be}.dk .sg-e.va{background:#3a2e12;color:#f0d7a6}
.sg-c{display:flex;flex-direction:column;border-radius:16px;background:#f2f2f7;padding:4px 6px 4px 14px;flex:none}.dk .sg-c{background:#2c2c2e}
.sg-f{display:flex;align-items:center;gap:6px;min-height:56px}.sg-f+.sg-f{border-top:1px solid rgba(128,128,128,.25)}
.sg-f span{flex:1;min-width:0;font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis}.sg-f small{display:block;font-size:13px;font-weight:400;opacity:.75}
.cv-sh .sg-f a,.cv-sh .sg-f button{min-height:44px;padding:0 13px;font-size:14px;background:#fff;color:#111}.cv-sh.dk .sg-f a,.cv-sh.dk .sg-f button{background:#48484a;color:#fff}
.sg-m{padding:14px!important;font-size:15px;line-height:1.45;overflow-wrap:anywhere}
.sg-o{display:flex;flex-direction:column;gap:10px}
.cv-sh .sg-o button{min-height:84px;border-radius:18px;background:none;border:2px solid #d1d1d6;color:inherit;padding:12px 14px;text-align:left;font-weight:400;font-size:14px;line-height:1.35;gap:12px}.cv-sh.dk .sg-o button{border-color:#48484a}
.sg-o span{flex:1}.sg-o b{display:block;font-size:16px;margin-bottom:2px}.sg-o i{width:24px;height:24px;border-radius:50%;border:2px solid #8e8e93;box-sizing:border-box;flex:none}
.cv-sh .sg-o button[aria-checked=true]{border-color:#111}.cv-sh.dk .sg-o button[aria-checked=true]{border-color:#fff}.sg-o button[aria-checked=true] i{border:8px solid #111}.dk .sg-o button[aria-checked=true] i{border-color:#fff}
.sg-l{display:flex;flex-direction:column;border-radius:18px;background:#f2f2f7;padding:2px 14px;flex:none}.dk .sg-l{background:#2c2c2e}
.cv-sh .sg-l button{min-height:66px;border-radius:0;background:none;color:inherit;padding:10px 0;gap:14px;justify-content:flex-start;text-align:left;font-weight:400;font-size:14px;line-height:1.3}.sg-l button+button{border-top:1px solid rgba(128,128,128,.25)!important}
.sg-l svg{flex:none}.sg-l span{flex:1;min-width:0}.sg-l b{display:block;font-size:16px;font-weight:650}
.sg form{display:flex;flex-direction:column;gap:10px}
.sg label{display:flex;flex-direction:column;gap:4px;font-size:14px;font-weight:600}
.sg input{min-height:50px;border-radius:14px;border:2px solid #d1d1d6;background:#f2f2f7;color:inherit;padding:0 14px;font:inherit;font-size:16px;width:100%;box-sizing:border-box}.dk.sg input{background:#2c2c2e;border-color:#48484a}
`;
const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const boton = (cls, txt, fn) => { const b = btn(cls, '', '', fn); b.textContent = txt; return b; };
const enlace = (cls, txt, href) => { const a = el('a', cls, txt); a.href = href; if (/^https/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
const policia = () => { const a = enlace('r', '', 'tel:105'); a.innerHTML = svg(TEL, 22); a.append('Llamar a la Policía: 105'); return a; };

let hoja = null;       // lo que está abierto: { tipo, root, caja }
let viaje = null;      // viaje que se está mostrando
let avisar = () => {}; // la app se redibuja
let alerta = null;     // { id, viaje, tipo, motivo, fase: 'enviando' | 'espera' | 'ok' | 'error', hora, vista, bien, cerrada, conLugar }
let yo = null, auto = null; // últimas posiciones: { lat, lng, hora, precision }
let autoVisto = 0;            // cuándo llegó esa posición, con el reloj de este celular (el del servidor puede diferir)
let gps = null, latido = null, verAlerta = null, verAuto = null;
let ruta = null;       // vigilancia en marcha: { id, vigia, unsub, reloj }
let reloj = null;      // cuenta regresiva de la hoja abierta

// ---------- Ubicación ----------
const fresca = (p, ms = GPS_VIEJO) => p && Date.now() - p.hora < ms;
function sigueGps() {
  if (gps != null || !navigator.geolocation) return;
  gps = navigator.geolocation.watchPosition((p) => {
    const antes = yo; yo = { lat: p.coords.latitude, lng: p.coords.longitude, hora: Date.now(), precision: Math.round(p.coords.accuracy || 0) };
    if (alerta && alerta.fase === 'ok' && !alerta.conLugar) subeLugar();
    if (!antes) avisar();
  }, () => {}, { enableHighAccuracy: true, maximumAge: 10000 });
}
function sueltaGps() { if (gps != null && !alerta && !ruta && !hoja) { navigator.geolocation.clearWatch(gps); gps = null; } }
const donde = () => ({ ...(yo ? { lugar: yo } : {}), ...(auto ? { auto } : {}) });

// Sigue al conductor desde que acepta. La primera lectura puede ser antigua: solo cuenta como reciente la que cambia.
function sigueAuto(t) {
  if (verAuto || !t.conductor) return;
  let primera = true;
  verAuto = window.ANV.watchPos(t.conductor, (p) => { if (p) { if (!primera && (!auto || p.hora !== auto.hora)) autoVisto = Date.now(); auto = p; } primera = false; revisa(); });
}
function dejaAuto() { if (verAuto) verAuto(); verAuto = null; }

// ---------- Alerta ----------
function subeLugar() {
  if (!alerta || alerta.fase !== 'ok' || alerta.cerrada || !yo) return;
  alerta.conLugar = true; window.ANV.actualizaAlerta(alerta.id, donde());
}
function envia(tipo, motivo) {
  if (!viaje || viaje.id === DEMO) return;
  sigueGps();
  const datos = { tipo, ...(motivo ? { motivo } : {}), ...donde() }, { id, listo } = window.ANV.nuevaAlerta(viaje.id, datos);
  const a = alerta = { id, viaje: viaje.id, tipo, motivo, fase: 'enviando', hora: Date.now(), conLugar: !!yo };
  // Sin internet el pedido queda en cola y sale solo al volver la conexión, mientras la app siga abierta.
  const lento = setTimeout(() => { if (alerta === a && a.fase === 'enviando') { a.fase = 'espera'; pinta(); } }, 8000);
  listo.then((r) => {
    clearTimeout(lento); if (alerta !== a) return;
    a.fase = r.ok ? 'ok' : 'error'; a.hora = Date.now();
    if (r.ok) { sigueAlerta(); window.ANV_informe.nota(tipo === 'sin_respuesta' ? 'No respondió a "¿Todo bien?" y se envió una alerta a ANAVRIN' : 'Alerta SOS enviada a ANAVRIN'); }
    pinta();
  });
  estado();
}
function sigueAlerta() {
  const a = alerta;
  if (verAlerta) verAlerta();
  verAlerta = window.ANV.miraAlerta(a.id, (d) => {
    if (alerta !== a) return;
    const antes = [a.vista, a.cerrada, a.bien].join();
    a.vista = d.vista ? d.vista.toMillis() : 0; a.cerrada = d.estado === 'cerrada'; a.bien = d.bien ? d.bien.toMillis() : 0; a.conLugar = !!d.lugar;
    if (a.cerrada) { clearInterval(latido); latido = null; }
    if ([a.vista, a.cerrada, a.bien].join() !== antes) pinta();
  });
  sigueGps(); clearInterval(latido); latido = setInterval(subeLugar, 20000); subeLugar();
}
function pinta() { if (hoja && hoja.tipo === 'estado') estado(); avisar(); }
const abierta = () => !!alerta && !!viaje && alerta.viaje === viaje.id && !alerta.cerrada;

// ---------- Hojas ----------
function abre(tipo, titulo) {
  clearInterval(reloj); reloj = null;
  if (!document.getElementById('sg-css')) { const s = el('style'); s.id = 'sg-css'; document.head.appendChild(s); s.textContent = CSS; }
  if (!hoja) {
    const root = el('div', 'cv-sh sg'), caja = el('div'); root.append(caja); frameOf(APP).appendChild(root); hoja = { root, caja };
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && hoja && hoja.tipo !== 'pregunta') cierra(); });
    caja.setAttribute('role', 'alertdialog'); caja.setAttribute('aria-modal', 'true'); caja.tabIndex = -1; caja.style.outline = 'none';
  }
  const igual = hoja.tipo === tipo;
  hoja.tipo = tipo; hoja.root.classList.toggle('dk', isDark(APP)); hoja.caja.setAttribute('aria-label', titulo);
  const pos = hoja.caja.scrollTop; hoja.caja.replaceChildren(el('h3', '', titulo)); hoja.pos = igual ? pos : 0;
  if (!igual) hoja.caja.focus({ preventScroll: true });
  return hoja.caja;
}
function cierra() { clearInterval(reloj); reloj = null; if (hoja) hoja.root.remove(); hoja = null; sueltaGps(); avisar(); }

// El toque de SOS da 5 segundos para corregir un toque sin querer. Si no se cancela, la alerta sale sola.
function sos() {
  if (hoja && hoja.tipo === 'pregunta') return;
  if (!viaje || viaje.id === DEMO || !window.ANV.user) {
    const c = abre('demo', viaje ? 'Esto es una demostración' : 'Emergencia');
    c.append(el('p', '', (viaje ? 'No se envió ninguna alerta. ' : '') + 'Si tienes una emergencia de verdad, llama al 105.'), policia(), boton('s', 'Cerrar', cierra));
    return;
  }
  if (abierta() && alerta.fase !== 'error') return estado();
  sigueGps();
  let n = CUENTA;
  const c = abre('cuenta', 'Enviando alerta a ANAVRIN'), num = el('div', 'n', String(n)); num.setAttribute('role', 'timer');
  c.append(num, el('p', '', 'Enviaremos tu ubicación y los datos de tu viaje.' + (viaje.conductor ? ' Tu conductor no recibe ningún aviso.' : '')),
    boton('r', 'Enviar ya', () => envia('boton')), (() => { const a = policia(); a.className = 'p'; return a; })(), boton('s', 'Cancelar', cierra));
  reloj = setInterval(() => { if (--n <= 0) return envia('boton'); num.textContent = n; }, 1000);
}

// Mensaje para un contacto: lo escribe la app y lo envía la persona desde su propio WhatsApp o SMS, sin costo para ANAVRIN.
function mensaje(ayuda) {
  const t = viaje || {}, nombre = ((window.ANV.profile && window.ANV.profile.nombre) || '').split(/\s+/)[0], v = [t.vehiculo, t.placa && 'placa ' + t.placa].filter(Boolean).join(', ');
  return (ayuda ? 'NECESITO AYUDA. ' : '') + (nombre ? 'Soy ' + nombre + '. ' : '') + 'Estoy en un viaje de ANAVRIN'
    + (t.destino && t.destino.nombre ? ' hacia ' + t.destino.nombre : '') + '.' + (t.conductorNombre ? ' Conductor: ' + t.conductorNombre + (v ? ', ' + v : '') + '.' : '')
    + (fresca(yo, 600000) ? ' Mi ubicación a las ' + hhmm(yo.hora) + ': ' + gmaps(yo) : '') + sigue();
}
const sigue = () => { const e = window.ANV_viaje.enlace(); return e ? ' Mira el viaje en vivo: ' + e : ''; };
// Para quien va a subir al auto cuando otra persona pidió el viaje: necesita la placa y el código, no la ubicación de quien pidió.
function mensajeViajero() {
  const t = viaje, cod = window.ANV_viaje.codigoDe();
  return 'Te pedí un viaje de ANAVRIN a ' + t.destino.nombre + '. Te recogen en ' + t.origen.nombre + '. Conductor: ' + t.conductorNombre + ', ' + t.vehiculo + ', placa ' + t.placa + '.'
    + (cod ? ' Tu código es ' + cod + ': dáselo al conductor solo cuando estés en el auto correcto.' : '') + sigue();
}
function contactos(c, ayuda, texto = mensaje(ayuda), volver = () => (ayuda ? estado() : compartir())) {
  const l = window.ANV.contactos;
  if (!l.length) return c.append(boton('s', 'Agregar un contacto de confianza', () => editar(volver)));
  const caja = el('div', 'sg-c'), txt = encodeURIComponent(texto);
  l.forEach((x) => {
    const f = el('div', 'sg-f'), n = el('span', '', x.nombre); n.append(el('small', '', x.celular));
    const w = enlace('', 'WhatsApp', 'https://wa.me/51' + x.celular + '?text=' + txt), m = enlace('', 'SMS', 'sms:+51' + x.celular + '?body=' + txt);
    w.setAttribute('aria-label', 'WhatsApp a ' + x.nombre); m.setAttribute('aria-label', 'SMS a ' + x.nombre);
    f.append(n, w, m); caja.append(f);
  });
  c.append(el('p', '', 'Avisa a tus contactos. El mensaje ya está escrito: solo falta que toques Enviar.'), caja);
}
function estado() {
  const a = alerta, F = {
    enviando: ['Guardando tu alerta…', 'va', 'Todavía no está confirmada.'],
    espera: ['Tu alerta aún no sale', 'no', 'No hay conexión. Saldrá sola si vuelve el internet y dejas la app abierta. Mientras tanto, llama al 105.'],
    error: ['No se pudo guardar la alerta', 'no', 'ANAVRIN no la recibió. Llama al 105 o avisa a un contacto.'],
    ok: [a.cerrada ? 'ANAVRIN cerró tu alerta' : 'Alerta registrada', '', '']
  }[a.fase];
  const c = abre('estado', F[0]);
  if (a.fase === 'ok') F[2] = a.cerrada ? 'Si vuelves a necesitar ayuda, toca SOS otra vez.' : 'Quedó en el panel de ANAVRIN a las ' + hhmm(a.hora) + (a.conLugar ? ', con tu ubicación' : ', sin tu ubicación porque el GPS no responde') + '. '
    + (a.bien ? 'Avisaste que estás bien.' : a.vista ? 'El equipo la vio a las ' + hhmm(a.vista) + '.' : 'El equipo todavía no la ha visto.');
  const e = el('div', 'sg-e ' + F[1], F[2]); e.setAttribute('role', 'status');
  if (a.tipo === 'sin_respuesta' && !a.cerrada) c.append(el('p', '', 'No respondiste a "¿Todo bien?", por eso la enviamos.'));
  c.append(e);
  if (a.fase === 'error') c.append(boton('s', 'Intentar otra vez', () => envia(a.tipo, a.motivo)));
  c.append(policia());
  if (!a.cerrada) contactos(c, true);
  if (a.fase === 'ok' && !a.cerrada && !a.bien) c.append(boton('s', 'Estoy bien', () => { window.ANV.alertaBien(a.id); a.bien = Date.now(); pinta(); }));
  c.append(boton('p', 'Volver a mi viaje', cierra));
  c.scrollTop = hoja.pos;
}
// Compartir: primero para quién es, porque cada persona necesita datos distintos. Luego a quién se le envía.
let para = 'otras';
function compartir() {
  sigueGps();
  const c = abre('compartir', 'Comparte los detalles de tu viaje'), con = viaje && viaje.conductor, caja = el('div', 'sg-o'); caja.setAttribute('role', 'radiogroup');
  if (!con) { c.append(el('p', '', 'Podrás compartirlo apenas un conductor acepte tu viaje.'), boton('p', 'Cerrar', cierra)); return; }
  const ops = [['viajero', 'Con quien viaja', 'Si pediste el viaje para otra persona: recibe el conductor, la placa, el código y el seguimiento en vivo.'], ['otras', 'Con otras personas', 'Ven tu conductor, la placa, tu destino y por dónde vas, en vivo.']].map(([k, t, d]) => {
    const b = btn('', '', '', () => { para = k; ops.forEach((o) => o.setAttribute('aria-checked', o === b)); }), s = el('span'); s.append(el('b', '', t), d); b.append(s, el('i')); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', para === k); return b;
  });
  caja.append(...ops); c.append(caja);
  const sig = boton('p', 'Elegir contacto', async () => {
    if (viaje.id !== DEMO) { sig.disabled = true; sig.textContent = 'Preparando el enlace…'; await window.ANV_viaje.comparte(); }
    if (hoja && hoja.tipo === 'compartir' && viaje) enviar();
  });
  c.append(sig);
  if (window.ANV_viaje.enlace()) c.append(boton('s', 'Dejar de compartir en vivo', async () => { if (await window.ANV_viaje.deja()) compartir(); else c.append(el('div', 'sg-e no', 'No se pudo apagar el enlace. Revisa tu internet e inténtalo otra vez.')); }));
  c.append(boton('s', 'No compartir', cierra));
}
function enviar() {
  const demo = viaje.id === DEMO, vivo = window.ANV_viaje.enlace(), c = abre('enviar', para === 'viajero' ? 'Enviar a quien viaja' : 'Enviar a otras personas'), txt = para === 'viajero' ? mensajeViajero() : mensaje(false);
  if (demo) c.append(el('p', '', 'Este es el mensaje que recibirían. En la demostración no se envía nada.'), el('div', 'sg-c sg-m', para === 'viajero' ? txt : txt + ' Mira el viaje en vivo: (enlace)'));
  else {
    c.append(el('div', 'sg-e' + (vivo ? '' : ' va'), vivo ? 'Quien abra el enlace verá el auto en el mapa hasta que termine el viaje. Se actualiza mientras tengas la app abierta.' : 'El seguimiento en vivo no está disponible ahora. El mensaje lleva los datos del viaje' + (para === 'otras' && fresca(yo, 600000) ? ' y tu ubicación actual.' : '.')));
    contactos(c, false, txt, enviar);
    if (navigator.share) c.append(boton('s', 'Enviar a otra persona', () => navigator.share({ text: txt }).catch(() => {})));
    else c.append(enlace('s', 'Enviar a otra persona', 'https://wa.me/?text=' + encodeURIComponent(txt)));
  }
  c.append(boton('p', 'Listo', cierra));
}
// Contactos de confianza: agregar y quitar, hasta 3.
function editar(volver = cierra, aviso = '') {
  const c = abre('contactos', 'Contactos de confianza'), l = window.ANV.contactos;
  c.append(el('p', '', 'Si tocas SOS podrás avisarles con un toque. ANAVRIN también verá sus números para llamarlos si hay una alerta.'));
  const guarda = async (nueva) => {
    const r = await window.ANV.guardaContactos(nueva); avisar();
    if (hoja && hoja.tipo === 'contactos') editar(volver, r.ok ? '' : 'Quedó guardado solo en este celular. ANAVRIN todavía no puede ver tus contactos.');
  };
  if (l.length) {
    const caja = el('div', 'sg-c');
    l.forEach((x, i) => { const f = el('div', 'sg-f'), n = el('span', '', x.nombre), q = boton('', 'Quitar', () => guarda(l.filter((_, j) => j !== i))); n.append(el('small', '', x.celular)); q.setAttribute('aria-label', 'Quitar a ' + x.nombre); f.append(n, q); caja.append(f); });
    c.append(caja);
  }
  if (aviso) c.append(el('div', 'sg-e va', aviso));
  if (l.length < 3) {
    const f = el('form'), campo = (t, at) => { const x = el('label', '', t), i = el('input'); Object.assign(i, at); x.append(i); f.append(x); return i; };
    const n = campo('Nombre', { maxLength: 40, autocomplete: 'off', placeholder: 'Por ejemplo, Mamá' }), t = campo('Celular', { inputMode: 'numeric', type: 'tel', maxLength: 16, autocomplete: 'off', placeholder: '9 dígitos' });
    const e = el('div', 'sg-e no'); e.setAttribute('role', 'alert'); e.hidden = true;
    const b = boton('p', 'Agregar contacto', () => {}); b.type = 'submit'; f.append(e, b);
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const nombre = n.value.trim(), celular = t.value.replace(/\D/g, '').replace(/^51(?=9\d{8}$)/, '');
      const mal = !nombre ? 'Escribe su nombre.' : !/^9\d{8}$/.test(celular) ? 'El celular debe tener 9 dígitos y empezar con 9.' : l.some((x) => x.celular === celular) ? 'Ese número ya está en tu lista.' : '';
      if (mal) { e.textContent = mal; e.hidden = false; return; }
      b.disabled = true; b.textContent = 'Guardando…'; guarda(l.concat({ nombre, celular }));
    });
    c.append(f);
  }
  c.append(boton('s', 'Listo', volver));
}

// ---------- ¿Todo bien? ----------
function suena() {
  try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) {}
  try {
    const A = window.AudioContext || window.webkitAudioContext, x = suena.c = suena.c || new A(), t = x.currentTime;
    [[784, 0], [988, 0.18], [784, 0.36]].forEach(([hz, d]) => { const o = x.createOscillator(), g = x.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(0.16, t + d); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.17); o.connect(g).connect(x.destination); o.start(t + d); o.stop(t + d + 0.18); });
  } catch (e) {}
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    navigator.serviceWorker.getRegistration().then((r) => r && r.showNotification('¿Todo bien en tu viaje?', { body: 'Toca para responder. Si no respondes, enviaremos una alerta a ANAVRIN.', icon: 'icons/icon-192.png', tag: 'todo-bien', requireInteraction: true, renotify: true, vibrate: [300, 150, 300] })).catch(() => {});
  }
}
const quitaAviso = () => navigator.serviceWorker && navigator.serviceWorker.getRegistration().then((r) => r && r.getNotifications({ tag: 'todo-bien' }).then((l) => l.forEach((n) => n.close()))).catch(() => {});
function pregunta(motivo) {
  const v = ruta.vigia, c = abre('pregunta', '¿Todo bien?'), num = el('b'), p = el('p', '', 'Si no respondes en '); num.setAttribute('role', 'timer');
  p.append(num, ' enviaremos una alerta a ANAVRIN con tu ubicación.');
  window.ANV_informe.nota(motivo === 'desvio' ? 'El viaje se alejó de la ruta y la app preguntó "¿Todo bien?"' : 'El viaje tardó más de lo esperado y la app preguntó "¿Todo bien?"');
  const fin = () => { document.removeEventListener('visibilitychange', vuelve); quitaAviso(); };
  c.append(el('p', '', motivo === 'desvio' ? 'Tu viaje se alejó de la ruta hacia ' + String(viaje.destino.nombre).split(',')[0] + '.' : 'Tu viaje está tardando mucho más de lo esperado.'),
    boton('p', 'Sí, todo bien', () => { fin(); window.ANV_informe.nota('El pasajero respondió que todo iba bien'); v.bien(motivo, Date.now()); cierra(); }),
    boton('r', 'No, necesito ayuda', () => { fin(); envia('dijo_no', motivo); }), p);
  // Con el celular bloqueado el reloj se congela. Cada salto cuenta como 1 minuto como máximo, y al volver quedan 30 segundos.
  let quedan = RESPUESTA * 1000, antes = Date.now();
  const muestra = () => { num.textContent = Math.max(0, Math.ceil(quedan / 1000)) + ' segundos'; };
  const vuelve = () => { if (!document.hidden) { antes = Date.now(); quedan = Math.max(quedan, 30000); muestra(); } };
  document.addEventListener('visibilitychange', vuelve);
  muestra(); suena();
  hoja.fin = fin;
  reloj = setInterval(() => {
    const ya = Date.now(), s0 = Math.floor(quedan / 30000); quedan -= Math.min(ya - antes, 60000); antes = ya;
    if (quedan <= 0) { fin(); return envia('sin_respuesta', motivo); }
    if (Math.floor(quedan / 30000) < s0) suena();
    muestra();
  }, 1000);
}

// ---------- Vigilancia de la ruta ----------
function revisa() {
  if (!ruta || !ruta.vigia || (hoja && !['compartir', 'enviar', 'contactos'].includes(hoja.tipo)) || abierta()) return;
  const ahora = Date.now();
  // Manda el GPS del conductor. Si dejó de publicarlo, sirve el del celular del pasajero, si es preciso.
  const p = auto && ahora - autoVisto < GPS_VIEJO ? auto : fresca(yo) && yo.precision < 200 ? yo : null;
  if (p && p.hora !== ruta.ultima) { ruta.ultima = p.hora; ruta.fuera = ruta.vigia.desvio([p.lat, p.lng], ahora); }
  if (!!p !== ruta.senal) { ruta.senal = !!p; avisar(); }
  if (p && ruta.fuera) { ruta.fuera = false; return pregunta('desvio'); }
  if (ruta.vigia.demora(ahora)) pregunta('demora');
}
function vigila(t, empieza) {
  if (ruta || leer('anv-alerta') === '0') return;
  const r = ruta = { id: t.id, senal: false };
  const o = [t.origen.lat, t.origen.lng], d = [t.destino.lat, t.destino.lng], inicio = !empieza && t.actualizado && t.actualizado.toMillis ? Math.min(Date.now(), t.actualizado.toMillis()) : Date.now();
  sigueGps();
  window.ANV_ruta(o, d).then((x) => { if (ruta === r) { r.vigia = new Vigia({ ruta: x.min == null ? null : x, origen: o, destino: d, inicio }); revisa(); } });
  r.reloj = setInterval(revisa, 5000);
}
function descansa() { if (!ruta) return; clearInterval(ruta.reloj); ruta = null; sueltaGps(); }

// Todo lo de seguridad en un solo lugar, desde el botón que está sobre el mapa.
function centro() {
  if (hoja && hoja.tipo === 'pregunta') return;
  const c = abre('centro', 'Seguridad'), caja = el('div', 'sg-l'), t = viaje || {}, G = window.ANV_grabar, vivo = !!window.ANV_viaje.enlace();
  const fila = (ic, titulo, txt, fn) => { const b = btn('', '', svg(ic, 24), fn), s = el('span'); b.removeAttribute('aria-label'); s.append(el('b', '', titulo), txt); b.append(s); caja.append(b); };
  fila('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.600 13.500l6.800 4M15.400 6.500l-6.800 4"/>', 'Compartir mi viaje', vivo ? 'Lo estás compartiendo en vivo' : 'Alguien de confianza ve por dónde vas', () => compartir());
  if (t.estado === 'en_curso') fila('<path d="M3 11v2M7 8v8M11 4v16M15 8v8M19 10v4"/>', G.info().on ? 'Grabando audio' : 'Grabar audio', 'Se guarda solo en tu celular', () => { cierra(); G.boton(); });
  if (t.conductor) fila('<path d="M12 3l8 4v5c0 5-3.500 8-8 9-4.500-1-8-4-8-9V7z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>', 'Revisar conductor y placa', t.conductorNombre + ', ' + t.placa, () => { cierra(); window.ANV_viaje.conductor(); });
  if (t.id !== DEMO) fila('<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M18 8v6M15 11h6"/>', 'Contactos de confianza', window.ANV.contactos.length ? window.ANV.contactos.map((x) => x.nombre).join(', ') : 'Agrega hasta 3 personas', () => editar(centro));
  c.append(caja, boton('r', abierta() ? 'Ver mi alerta SOS' : 'Enviar alerta SOS', sos), policia(), boton('s', 'Cerrar', cierra));
}

window.ANV_seguridad = {
  sos, compartir, centro, contactos: (volver) => editar(volver ? () => { cierra(); volver(); } : undefined),
  yo: () => (fresca(yo) && yo.precision < 200 ? yo : null),
  // Cada cambio del viaje. alCambiar: la app se vuelve a dibujar.
  viaje(t, alCambiar) {
    const nuevo = !viaje || viaje.id !== t.id, empieza = !nuevo && viaje.estado === 'aceptado' && t.estado === 'en_curso';
    viaje = t; avisar = alCambiar || avisar;
    if (t.id === DEMO) return;
    if (nuevo) { dejaAuto(); auto = null; autoVisto = 0; if (alerta && alerta.viaje !== t.id && alerta.cerrada) alerta = null; window.ANV.alertaDe(t.id).then((a) => { if (a && !abierta() && viaje && viaje.id === t.id) { alerta = { id: a.id, viaje: t.id, tipo: a.tipo, motivo: a.motivo, fase: 'ok', hora: a.creado.toMillis(), conLugar: !!a.lugar }; sigueAlerta(); avisar(); } }); }
    if (['aceptado', 'en_curso'].includes(t.estado)) sigueAuto(t);
    if (t.estado === 'en_curso') vigila(t, empieza);
    else descansa(); // una pregunta ya abierta sigue en pantalla: el conductor podría terminar el viaje para evitarla
  },
  // Sale de la pantalla del viaje. Una alerta enviada sigue activa.
  fin() {
    descansa();
    if (hoja && hoja.tipo === 'pregunta') return;
    if (hoja) cierra();
    dejaAuto(); viaje = null;
  },
  // Al cerrar sesión no queda nada abierto.
  limpia() { descansa(); dejaAuto(); if (hoja && hoja.fin) hoja.fin(); if (verAlerta) verAlerta(); verAlerta = null; clearInterval(latido); latido = null; alerta = null; viaje = null; yo = auto = null; if (hoja) cierra(); sueltaGps(); },
  activa: () => leer('anv-alerta') !== '0',
  activar(si) { try { localStorage.setItem('anv-alerta', si ? '1' : '0'); } catch (e) {} if (!si) descansa(); else if (viaje && viaje.estado === 'en_curso' && viaje.id !== DEMO) vigila(viaje); },
  // Para la pantalla del viaje.
  info() {
    return {
      vigila: !!ruta, vigilaTxt: !ruta ? '' : ruta.senal ? 'Cuidamos tu ruta mientras tengas la app abierta' : 'Esperando la señal GPS para cuidar tu ruta',
      alerta: abierta(), alertaTxt: !abierta() ? '' : alerta.fase === 'ok' ? (alerta.vista ? 'Tu alerta ya fue vista por ANAVRIN' : 'Alerta registrada a las ' + hhmm(alerta.hora)) : alerta.fase === 'error' ? 'La alerta no se guardó. Llama al 105' : 'Tu alerta todavía no está confirmada'
    };
  }
};
