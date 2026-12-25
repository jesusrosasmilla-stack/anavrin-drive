// Informe del viaje (window.ANV_informe): al terminar deja listo un PDF, un video corto del recorrido y el audio grabado,
// para que la persona lo envíe a quien eligió. Todo se arma en este celular: ANAVRIN no recibe ni el informe ni el audio.
// Una página web no puede adjuntar archivos en WhatsApp por su cuenta: el último toque lo da la persona.
import { frameOf, isDark, el, btn, svg, gmaps } from './chat.js';
import { DEMO } from './demo.js';
import { metros } from './ruta.js';
import { Pdf, ancho, parte } from './pdf.js';

const APP = 'pasajero', DIAS = 7, PRE = 'anv-informe-', MAX = 1500;
const CSS = `
.if>div{max-height:94%;overflow-y:auto;gap:12px}.if h3{line-height:1.2;text-wrap:balance}.cv-sh.if p{margin:0}
.cv-sh.if button.p,.cv-sh.if button.s,.cv-sh.if a.s{width:100%;flex:none}.cv-sh.if button:disabled{opacity:.5}
.if-a{display:flex;align-items:center;gap:12px;min-height:64px;border-radius:18px;background:#f2f2f7;padding:8px 8px 8px 14px;flex:none}.dk .if-a{background:#2c2c2e}
.if-a>svg{flex:none}.if-a span{flex:1;min-width:0;font-size:15.5px;font-weight:600;line-height:1.25}.if-a small{display:block;font-size:13px;font-weight:400;opacity:.75}
.cv-sh.if .if-a button{min-height:44px;padding:0 13px;font-size:14px;background:#fff;color:#111;flex:none}.cv-sh.if.dk .if-a button{background:#48484a;color:#fff}
.if-c{display:flex;flex-wrap:wrap;gap:8px}.cv-sh .if-c button{min-height:44px;padding:0 15px;font-size:14.5px;background:#f2f2f7;color:#111}.cv-sh.dk .if-c button{background:#2c2c2e;color:#fff}.cv-sh .if-c button[aria-pressed=true]{background:#111;color:#fff}.cv-sh.dk .if-c button[aria-pressed=true]{background:#d9b97e;color:#000}
.if-e{font-size:14px;font-weight:600;line-height:1.4}
.if-t{font-size:14px;line-height:1.4;opacity:.8}.if-t b{display:block;font-size:15px}
`;
const boton = (cls, txt, fn) => { const b = btn(cls, '', '', fn); b.textContent = txt; return b; };
const I = { pdf: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>', audio: '<path d="M3 11v2M7 8v8M11 4v16M15 8v8M19 10v4"/>', video: '<rect x="3" y="6" width="12" height="12" rx="3"/><path d="M15 11l6-3.500v9L15 13z"/>' };
const hora = (x) => (x ? new Date(x).toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit' }) : '');
const ms = (x) => (x && x.toMillis ? x.toMillis() : 0);
const lee = (id) => { try { return JSON.parse(localStorage.getItem(PRE + id)); } catch (e) { return null; } };
const nombreDe = (p) => String((p && p.nombre) || '').split(',')[0];

// ---------- Bitácora del viaje ----------
// Se guarda en el celular mientras dura: si la app se cierra, sigue donde quedó.
let b = null, reloj = null, hoja = null, turno = 0;
const guarda = () => { if (b && b.id !== DEMO) try { localStorage.setItem(PRE + b.id, JSON.stringify(b)); } catch (e) { /* sin espacio: el informe sale con lo que haya */ } };
function anota() {
  if (!b || b.fin || !b.inicio) return;
  const p = window.ANV_viaje.aqui(); if (!p) return;
  const u = b.pts[b.pts.length - 1];
  if (u && metros([u[0], u[1]], [p.lat, p.lng]) < 15) return;
  // Con muchos puntos se quita uno de cada dos: el dibujo queda igual.
  if (b.pts.length >= MAX) b.pts = b.pts.filter((_, i) => i % 2 === 0);
  b.pts.push([+p.lat.toFixed(5), +p.lng.toFixed(5), Date.now()]); guarda();
}
function viaje(t) {
  if (!t.conductor) return;
  if (!b || b.id !== t.id) { clearInterval(reloj); reloj = null; b = lee(t.id) || { id: t.id, desde: Date.now(), pts: [], notas: [], para: null }; }
  const antes = b.estado, vivo = Date.now();
  Object.assign(b, { estado: t.estado, pedido: ms(t.creado), origen: t.origen, destino: t.destino, conductor: t.conductorNombre || '', vehiculo: t.vehiculo || '', placa: t.placa || '', servicio: t.servicio || '', precio: Number(t.precio || 0), descuento: Number(t.descuento || 0), ciudad: t.ciudad || '' });
  if (t.estado === 'aceptado' && !b.acepto) b.acepto = vivo;
  if (t.llego && t.estado === 'aceptado' && !b.llego) b.llego = vivo;
  // Si la app se abrió con el viaje ya empezado, la hora sale del último cambio del viaje.
  if (t.estado === 'en_curso' && !b.inicio) b.inicio = antes === 'aceptado' ? vivo : Math.min(vivo, ms(t.actualizado) || vivo);
  if (t.estado === 'en_curso' && !reloj) { anota(); reloj = setInterval(anota, 5000); }
  if (['terminado', 'cancelado'].includes(t.estado)) {
    anota(); clearInterval(reloj); reloj = null;
    if (!b.fin) { b.fin = vivo; if (t.estado === 'terminado' && antes === 'en_curso' && b.para) { const yo = b.id; setTimeout(() => { if (b && b.id === yo && !hoja && !frameOf(APP).querySelector('.cv-sh:not([data-sombra]),.cv,.ll')) abre(yo); }, 1200); } }
  }
  guarda();
}
function limpia() { try { Object.keys(localStorage).filter((k) => k.startsWith(PRE)).forEach((k) => { const x = lee(k.slice(PRE.length)); if (!x || x.desde < Date.now() - DIAS * 86400000) localStorage.removeItem(k); }); } catch (e) { /* sin almacenamiento */ } }

// ---------- Mapa ----------
// Dibuja el recorrido sobre las calles. Si no hay internet, queda la línea sobre fondo liso.
const pasados = (d) => (d.pts.length > 1 ? d.pts : [d.origen, d.destino].filter((p) => p && p.lat != null).map((p) => [p.lat, p.lng]));
async function mapa(d, w, h, oscuro) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const pts = pasados(d), todo = pts.concat([d.origen, d.destino].filter((p) => p && p.lat != null).map((p) => [p.lat, p.lng]));
  const mx = (lo) => (lo + 180) / 360, my = (la) => (1 - Math.asinh(Math.tan(la * Math.PI / 180)) / Math.PI) / 2;
  const X = todo.map((p) => mx(p[1])), Y = todo.map((p) => my(p[0])), an = Math.max(...X) - Math.min(...X), al = Math.max(...Y) - Math.min(...Y);
  const z = Math.max(3, Math.min(17, Math.floor(Math.log2(Math.min((w * 0.78) / 256 / (an || 1e-6), (h * 0.68) / 256 / (al || 1e-6)))))), k = 256 * 2 ** z;
  const ox = (Math.max(...X) + Math.min(...X)) / 2 * k - w / 2, oy = (Math.max(...Y) + Math.min(...Y)) / 2 * k - h / 2;
  x.fillStyle = '#ecebe6'; x.fillRect(0, 0, w, h);
  const losas = [], E = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/';
  for (let i = Math.floor(ox / 256); i * 256 < ox + w; i++) for (let j = Math.floor(oy / 256); j * 256 < oy + h; j++) losas.push(new Promise((ok) => { const im = new Image(), r = setTimeout(ok, 6000); im.crossOrigin = 'anonymous'; im.onload = () => { clearTimeout(r); x.drawImage(im, i * 256 - ox, j * 256 - oy, 256.5, 256.5); ok(); }; im.onerror = () => { clearTimeout(r); ok(); }; im.src = E + z + '/' + j + '/' + i; }));
  await Promise.all(losas);
  // Calles en negro, píxel por píxel: Safari no tiene filtros en el lienzo.
  if (oscuro && losas.length) { const im = x.getImageData(0, 0, w, h), q = im.data; for (let i = 0; i < q.length; i += 4) { const g = q[i] * 0.3 + q[i + 1] * 0.59 + q[i + 2] * 0.11, v = (255 - g) * 0.92 + 10; q[i] = v; q[i + 1] = v; q[i + 2] = v + 2; } x.putImageData(im, 0, 0); }
  const en = (p) => [mx(p[1]) * k - ox, my(p[0]) * k - oy];
  return { c, x, pts: pts.map(en), a: d.origen && d.origen.lat != null ? en([d.origen.lat, d.origen.lng]) : null, b: d.destino && d.destino.lat != null ? en([d.destino.lat, d.destino.lng]) : null };
}
function trazo(x, pts, ancho1, c, borde) { if (pts.length < 2) return; x.lineCap = x.lineJoin = 'round'; [[ancho1 + 5, borde], [ancho1, c]].forEach(([g, s]) => { x.lineWidth = g; x.strokeStyle = s; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); }); }
function marca(x, p, t, fondo, fg, tam) {
  if (!p) return;
  x.beginPath(); x.arc(p[0], p[1], tam * 0.55, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = tam * 0.28; x.strokeStyle = fondo; x.stroke();
  x.font = '700 ' + tam + 'px Helvetica, Arial, sans-serif'; const w = x.measureText(t).width + tam * 1.2, h = tam * 1.9, X = Math.max(6, Math.min(x.canvas.width - w - 6, p[0] - w / 2)), Y = Math.max(6, p[1] - h - tam);
  x.fillStyle = fondo; x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, h, tam * 0.5); else x.rect(X, Y, w, h); x.fill(); x.fillStyle = fg; x.textBaseline = 'middle'; x.fillText(t, X + tam * 0.6, Y + h / 2);
}
const jpg = (c) => new Promise((ok, no) => c.toBlob((bl) => (bl ? bl.arrayBuffer().then((a) => ok({ b: new Uint8Array(a), w: c.width, h: c.height })) : no(new Error('jpg'))), 'image/jpeg', 0.86));

// ---------- PDF ----------
const largo = (d) => d.pts.slice(1).reduce((s, p, i) => s + metros(d.pts[i], p), 0);
const minutos = (a, z) => Math.max(1, Math.round((z - a) / 60000));
const suNombre = () => String((window.ANV.profile && window.ANV.profile.nombre) || '').trim();
async function pdf(d, audios) {
  const p = new Pdf(), M = 40, A = 515; let y = 0;
  p.caja(0, 0, 595, 92, '#0B0B0C'); p.caja(0, 92, 595, 3, '#D9B97E');
  p.texto('ANAVRIN', M, 44, 20, '#FFFFFF', true); p.texto('DRIVE', M + ancho('ANAVRIN ', 20, true), 44, 20, '#D9B97E', true);
  p.texto('Informe del viaje' + (d.id === DEMO ? ' (demostración)' : ''), M, 66, 12, '#D6D6DB');
  const f = new Date(d.inicio || d.desde).toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); p.texto(f, 555 - ancho(f, 11), 44, 11, '#FFFFFF');
  y = 126; parte('De ' + nombreDe(d.origen) + ' a ' + nombreDe(d.destino), 18, A, true).slice(0, 2).forEach((l) => { p.texto(l, M, y, 18, '#111111', true); y += 23; });
  const m = await mapa(d, 1030, 520, false), real = d.pts.length > 1;
  if (!real) m.x.setLineDash([16, 14]); trazo(m.x, m.pts, 9, '#111111', '#ffffff'); m.x.setLineDash([]);
  marca(m.x, m.a, 'Recogida', '#1F5FAD', '#fff', 22); marca(m.x, m.b, 'Destino', '#111111', '#fff', 22);
  p.foto(await jpg(m.c), M, y - 6, A, 260); y += 268;
  p.texto((real ? 'Recorrido registrado por este celular mientras la app estuvo abierta.' : 'El recorrido no se pudo registrar: la línea une la recogida y el destino.') + ' Mapa © Esri, HERE, Garmin, OpenStreetMap', M, y, 7.5, '#6E6E73'); y += 10;
  const salto = (alto) => { if (y + alto > 790) { p.hoja(); y = 50; } };
  const titulo = (t) => { salto(60); y += 20; p.texto(t, M, y, 13, '#111111', true); y += 8; p.linea([[M, y], [M + A, y]], '#D9B97E', 1.2); y += 6; };
  const fila = (k, v, url) => { if (!v) return; const l = parte(v, 10.5, A - 150, !url); salto(l.length * 14 + 6); y += 13; p.texto(k, M, y, 10.5, '#6E6E73'); l.forEach((t, i) => { if (i) y += 14; p.texto(t, M + 150, y, 10.5, url ? '#1F5FAD' : '#111111', !i && !url); if (url) p.liga(M + 150, y - 10, ancho(t, 10.5), 13, url); }); y += 5; };
  const recogio = [d.origen && d.origen.nombre, d.inicio && hora(d.inicio)].filter(Boolean).join(' · '), dejo = [d.destino && d.destino.nombre, d.fin && hora(d.fin)].filter(Boolean).join(' · ');
  titulo('El viaje');
  fila('Pasajero', suNombre()); fila('Recogida', recogio); fila('Destino', dejo);
  fila('Duración', d.inicio && d.fin ? minutos(d.inicio, d.fin) + ' min' : ''); fila('Distancia registrada', real ? (largo(d) / 1000).toFixed(1) + ' km' : '');
  fila('Precio', 'S/ ' + Math.max(0, d.precio - d.descuento).toFixed(2) + ', en efectivo' + (d.descuento ? ' (precio S/ ' + d.precio.toFixed(2) + ', puntos S/ ' + d.descuento.toFixed(2) + ')' : ''));
  titulo('Conductor y auto');
  fila('Conductor', d.conductor); fila('Auto', d.vehiculo); fila('Placa', d.placa); fila('Servicio', 'ANAVRIN ' + d.servicio);
  titulo('Horas');
  fila('Pedido', hora(d.pedido)); fila('Conductor aceptó', hora(d.acepto)); fila('Llegó a recoger', hora(d.llego)); fila('Empezó el viaje', hora(d.inicio)); fila('Terminó', hora(d.fin));
  titulo('Seguridad e incidentes');
  if (!d.notas.length) fila('Incidentes', 'Ninguno registrado en la app');
  d.notas.forEach((x) => fila(hora(x[0]), x[1]));
  fila('Audio', audios.length ? audios.map((a) => 'Grabado desde las ' + hora(a.inicio) + ', ' + Math.max(1, Math.round(a.dur / 60)) + ' min').join('. ') + '. El conductor recibió un aviso en el chat.' : 'No se grabó');
  if (real) {
    titulo('Por dónde pasó');
    const pasos = Math.min(12, d.pts.length); for (let i = 0; i < pasos; i++) { const q = d.pts[Math.round(i * (d.pts.length - 1) / Math.max(1, pasos - 1))]; fila(hora(q[2]), q[0].toFixed(5) + ', ' + q[1].toFixed(5) + ' (ver en el mapa)', gmaps({ lat: q[0], lng: q[1] })); }
  }
  salto(50); y += 24;
  parte('Este informe se armó en el celular del pasajero con los datos que vio la app. ANAVRIN no lo recibió ni lo guardó. Contiene datos personales: úsalo solo para cuidar a la persona o para un reclamo o una denuncia.', 8.5, A).forEach((l) => { p.texto(l, M, y, 8.5, '#6E6E73'); y += 11; });
  p.hojas.forEach((h, i) => { p.o = h.o; const t = 'Página ' + (i + 1) + ' de ' + p.hojas.length; p.texto(t, 555 - ancho(t, 8), 822, 8, '#6E6E73'); });
  return p.blob('Informe del viaje a ' + nombreDe(d.destino));
}

// ---------- Video corto del recorrido ----------
const tipoVideo = () => (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) : '');
async function video(d, sigue) {
  const tipo = tipoVideo(); if (!tipo) return null;
  const w = 720, h = 1280, m = await mapa(d, w, h, true); if (!sigue()) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), P = m.pts;
  const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const DUR = 9000, dibuja = (f) => {
    x.drawImage(m.c, 0, 0);
    const av = Math.min(1, Math.max(0, (f - 0.06) / 0.76)), meta = cum[cum.length - 1] * av; let i = 1; while (i < P.length - 1 && cum[i] < meta) i++;
    const t = P.length > 1 && cum[i] > cum[i - 1] ? Math.min(1, (meta - cum[i - 1]) / (cum[i] - cum[i - 1])) : 0, q = P.length > 1 ? [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t] : P[0];
    trazo(x, P.slice(0, i).concat([q]), 11, '#D9B97E', 'rgba(0,0,0,.6)'); marca(x, m.a, 'Recogida', '#1F5FAD', '#fff', 26); marca(x, m.b, 'Destino', '#ffffff', '#000', 26);
    x.beginPath(); x.arc(q[0], q[1], 17, 0, 7); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(q[0], q[1], 9, 0, 7); x.fillStyle = '#111'; x.fill();
    const g = x.createLinearGradient(0, 0, 0, 190); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, 190);
    x.textBaseline = 'alphabetic'; x.font = '700 38px Helvetica, Arial, sans-serif'; x.fillStyle = '#fff'; x.fillText('ANAVRIN', 40, 76); x.fillStyle = '#D9B97E'; x.fillText('DRIVE', 40 + x.measureText('ANAVRIN ').width, 76);
    x.fillStyle = 'rgba(14,14,16,.95)'; x.beginPath(); if (x.roundRect) x.roundRect(24, h - 284, w - 48, 256, 44); else x.rect(24, h - 284, w - 48, 256); x.fill();
    const l = (s, yy, tam, col, n1) => { x.font = (n1 ? '700 ' : '400 ') + tam + 'px Helvetica, Arial, sans-serif'; x.fillStyle = col; while (x.measureText(s).width > w - 128 && s.length > 4) s = s.slice(0, -2).trimEnd() + '…'; x.fillText(s, 64, yy); };
    l((f > 0.84 ? 'Llegó a ' : 'Viaje a ') + nombreDe(d.destino), h - 212, 40, '#fff', true); l([d.conductor, d.vehiculo, d.placa].filter(Boolean).join(' · '), h - 160, 28, '#D6D6DB');
    const ini = d.inicio || d.desde, fin = d.fin || Date.now(); l(hora(ini) + ' a ' + hora(fin) + ' · ' + minutos(ini, fin) + ' min' + (d.pts.length > 1 ? ' · ' + (largo(d) / 1000).toFixed(1) + ' km' : ''), h - 114, 28, '#D9B97E');
    x.font = '400 15px Helvetica, Arial, sans-serif'; x.fillStyle = '#A9A9B0'; x.fillText('Animación del recorrido. Mapa © Esri, HERE, Garmin, OpenStreetMap', 64, h - 44);
    x.fillStyle = '#333'; x.fillRect(64, h - 76, w - 128, 8); x.fillStyle = '#D9B97E'; x.fillRect(64, h - 76, (w - 128) * av, 8);
  };
  dibuja(0); const st = c.captureStream(24), r = new MediaRecorder(st, { mimeType: tipo, videoBitsPerSecond: 2200000 }), trozos = [];
  r.ondataavailable = (e) => e.data.size && trozos.push(e.data);
  return new Promise((ok) => {
    r.onstop = () => { st.getTracks().forEach((t) => t.stop()); ok(sigue() && trozos.length ? new Blob(trozos, { type: tipo.split(';')[0] }) : null); }; r.onerror = () => ok(null);
    r.start(1000); const t0 = performance.now(), paso = () => { const f = (performance.now() - t0) / DUR; if (!sigue()) return r.state !== 'inactive' && r.stop(); dibuja(Math.min(1, f)); if (f < 1) setTimeout(paso, 1000 / 24); else setTimeout(() => r.state !== 'inactive' && r.stop(), 300); }; paso();
  });
}

// ---------- Hoja para enviar ----------
function cierra() { turno++; if (hoja) { hoja.urls.forEach(URL.revokeObjectURL); hoja.remove(); } hoja = null; }
function nueva(titulo) {
  cierra();
  if (!document.getElementById('if-css')) { const s = el('style'); s.id = 'if-css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = el('div', 'cv-sh if' + (isDark(APP) ? ' dk' : '')), c = el('div'); root.append(c); root.urls = []; frameOf(APP).appendChild(root); hoja = root;
  root.addEventListener('click', (e) => { if (e.target === root) cierra(); }); root.addEventListener('keydown', (e) => { if (e.key === 'Escape') cierra(); });
  c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', titulo); c.tabIndex = -1; c.style.outline = 'none'; c.append(el('h3', '', titulo)); c.focus({ preventScroll: true }); return c;
}
const resumen = (d) => (suNombre() ? 'Soy ' + suNombre().split(/\s+/)[0] + '. ' : '') + 'Terminé mi viaje de ANAVRIN a ' + nombreDe(d.destino) + (d.fin ? ' a las ' + hora(d.fin).replace(/\.$/, '') : '') + '. Conductor: ' + [d.conductor, d.vehiculo, d.placa && 'placa ' + d.placa].filter(Boolean).join(', ') + '.' + (d.notas.length ? ' En el viaje: ' + d.notas.map((x) => x[1]).join('; ').replace(/[^\w)"]$/, '') + '.' : '');
function abre(id) {
  const d = b && b.id === id ? b : lee(id); if (!d) return;
  const quien = d.para && d.para.nombre, demo = d.id === DEMO, c = nueva(quien ? 'Envía el informe a ' + quien : 'Informe de tu viaje'), yo = turno, sigue = () => yo === turno;
  const nombre = 'viaje-anavrin-' + new Date(d.inicio || d.desde).toLocaleDateString('sv-SE'), arch = [], lista = el('div'); lista.style.cssText = 'display:flex;flex-direction:column;gap:8px;flex:none';
  c.append(el('p', '', demo ? 'Es una demostración: no se envía nada.' : 'Se arma en tu celular. ANAVRIN no lo recibe.'), lista);
  const fila = (ic, tit, sub, mira) => {
    const f = el('div', 'if-a'), s = el('span', '', tit), sm = el('small', '', sub); f.innerHTML = svg(ic, 24); s.append(sm); f.append(s); lista.append(f);
    return { listo(bl, ext, txt) { const file = new File([bl], nombre + ext, { type: bl.type }); sm.textContent = txt; arch.push(file); f.append(boton('', mira, () => { const u = URL.createObjectURL(file); hoja.urls.push(u); const a = el('a'); a.href = u; if (mira === 'Ver') { a.target = '_blank'; a.rel = 'noopener'; } else a.download = file.name; a.click(); })); s.nextSibling.setAttribute('aria-label', mira + ' ' + tit.toLowerCase()); }, falla(txt) { sm.textContent = txt; } };
  };
  const peso = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  const fPdf = fila(I.pdf, 'Informe en PDF', 'Preparando…', 'Ver'), fVid = tipoVideo() ? fila(I.video, 'Video del recorrido', 'Preparando, tarda unos 10 segundos…', 'Ver') : null;
  const estado = el('div', 'if-e'); estado.setAttribute('role', 'status');
  const manda = boton('p', 'Preparando…', async () => {
    if (demo) { estado.textContent = 'En la demostración no se envía nada. En un viaje real se abre tu celular para elegir WhatsApp.'; return; }
    estado.textContent = '';
    const txt = resumen(d), prueba = (l) => { try { return navigator.canShare && navigator.canShare({ files: l }); } catch (e) { return false; } };
    // Si el celular no acepta algún archivo, se manda lo que sí acepta y se dice cuál faltó.
    const van = prueba(arch) ? arch : arch.filter((x) => prueba([x])), faltan = arch.filter((x) => !van.includes(x));
    if (!van.length) { estado.textContent = 'Este navegador no puede enviar archivos. Descárgalos con los botones de arriba y adjúntalos en WhatsApp.'; return; }
    try { await navigator.share({ files: van, text: txt }); if (sigue()) estado.textContent = faltan.length ? 'Tu celular no aceptó: ' + faltan.map((x) => x.name).join(', ') + '. Descárgalo y adjúntalo tú.' : 'Listo. Revisa en WhatsApp que se haya enviado.'; }
    catch (e) { if (e.name !== 'AbortError' && sigue()) estado.textContent = 'No se pudo abrir. Inténtalo otra vez, o descarga los archivos y adjúntalos en WhatsApp.'; }
  });
  manda.disabled = true;
  c.append(el('div', 'if-t', 'Toca Enviar, elige WhatsApp y luego a ' + (quien || 'quien quieras') + '. WhatsApp no deja que la app lo mande sola: el último toque es tuyo.'), estado, manda);
  if (quien && !demo) { const a = el('a', 's'); a.href = 'https://wa.me/51' + d.para.celular + '?text=' + encodeURIComponent(resumen(d)); a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Escribirle a ' + quien + ' sin archivos'; c.append(a); }
  c.append(boton('s', 'Cerrar', cierra));
  (async () => {
    const audios = demo ? [] : await window.ANV_grabar.del(d.id); if (!sigue()) return;
    audios.forEach((a, i) => fila(I.audio, 'Audio del viaje' + (audios.length > 1 ? ' ' + (i + 1) : ''), '', 'Guardar').listo(a.blob, (audios.length > 1 ? '-' + (i + 1) : '') + a.ext, Math.max(1, Math.round(a.dur / 60)) + ' min · ' + peso(a.blob.size)));
    try { const p = await pdf(d, audios); if (!sigue()) return; fPdf.listo(p, '.pdf', 'Mapa, horas, conductor, placa e incidentes · ' + peso(p.size)); } catch (e) { console.warn('informe', e); if (sigue()) fPdf.falla('No se pudo armar'); }
    if (fVid) { try { const v = await video(d, sigue); if (!sigue()) return; if (v) fVid.listo(v, v.type === 'video/mp4' ? '.mp4' : '.webm', 'Animación de 9 segundos sobre el mapa · ' + peso(v.size)); else fVid.falla('No se pudo crear en este celular'); } catch (e) { console.warn('video', e); if (sigue()) fVid.falla('No se pudo crear en este celular'); } }
    if (!sigue()) return; manda.disabled = !arch.length; manda.textContent = quien ? 'Enviar a ' + quien : 'Enviar por WhatsApp';
  })();
}

// Para elegir, antes de grabar, a quién se le enviará al terminar.
function elige(alElegir) {
  if (!document.getElementById('if-css')) { const s = el('style'); s.id = 'if-css'; s.textContent = CSS; document.head.appendChild(s); }
  const caja = el('div', 'if-c'), l = b && b.id === DEMO ? [{ nombre: 'Mamá', celular: '' }] : window.ANV.contactos; caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', 'Al terminar, enviar a');
  const ops = [null, ...l].map((x) => { const q = boton('', x ? x.nombre : 'Nadie', () => { if (b) { b.para = x ? { nombre: x.nombre, celular: x.celular } : null; guarda(); } marca1(); }); q.dataset.c = x ? x.celular + x.nombre : ''; return q; });
  const marca1 = () => ops.forEach((q) => q.setAttribute('aria-pressed', q.dataset.c === (b && b.para ? b.para.celular + b.para.nombre : '')));
  caja.append(...ops); if (l.length < 3 && !(b && b.id === DEMO)) caja.append(boton('', '+ Agregar', alElegir)); marca1(); return caja;
}

window.ANV_informe = {
  viaje, abre, elige,
  nota(txt) { if (b && !b.fin) { b.notas.push([Date.now(), txt]); guarda(); } },
  para: () => (b && b.para) || null, hay: (id) => !!(b && b.id === id ? b : lee(id)),
  fin() { clearInterval(reloj); reloj = null; if (hoja) cierra(); b = null; }
};
limpia();
