// Llamadas dentro de la app (window.ANV_call): voz con cámara opcional, directas entre los dos celulares (WebRTC).
// Ninguno ve el número del otro. Firestore solo sirve para avisar y ponerse de acuerdo; el audio no se guarda.
import { DEMO } from './demo.js';

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const ic = (d, w = 28) => '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const TEL = 'M5 4h4l1.500 4.500-2.200 1.600a12 12 0 0 0 5.600 5.600l1.600-2.200L20 15v4a1.500 1.500 0 0 1-1.600 1.500A15.500 15.500 0 0 1 3.500 5.600 1.500 1.500 0 0 1 5 4z';
const IC = {
  tel: ic('<path d="' + TEL + '"/>'), fin: ic('<g transform="rotate(135 12 12)"><path d="' + TEL + '"/></g>', 30),
  mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'), mute: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 3l16 18"/>'),
  cam: ic('<rect x="3" y="6" width="12" height="12" rx="2.500"/><path d="M15 11l6-3.500v9L15 13z"/>'), gira: ic('<path d="M4 9a8 8 0 0 1 14-2l2 2M20 4v5h-5M20 15a8 8 0 0 1-14 2l-2-2M4 20v-5h5"/>'),
  chat: ic('<path d="M4 20l1.300-4A8 8 0 1 1 8.300 19z"/>'), min: ic('<path d="M6 9l6 6 6-6"/>', 26)
};
const CSS = `
.ll,.ll *{box-sizing:border-box}
.ll{position:absolute;inset:0;z-index:3300;background:#0b0b0d;color:#fff;display:flex;flex-direction:column;align-items:center;overflow:hidden;text-align:center;letter-spacing:-.01em}
.ll button{border:none;color:inherit;font:inherit;display:flex;align-items:center;justify-content:center;padding:0}
.ll-luz{position:absolute;left:50%;top:32%;width:620px;height:620px;margin:-310px;border-radius:50%;background:radial-gradient(circle,var(--c) 0,transparent 66%);opacity:.62}
.ll video{position:absolute;background:#000;object-fit:cover}
.ll .otro{inset:0;width:100%;height:100%}.ll .yo{right:14px;top:74px;width:104px;height:148px;border-radius:16px;z-index:3;box-shadow:0 6px 20px rgba(0,0,0,.5)}.ll .yo.esp{transform:scaleX(-1)}
.ll video[hidden]{display:none}
.ll-top{position:relative;z-index:2;width:100%;display:flex;align-items:center;justify-content:space-between;padding:12px}
.ll-top button{width:46px;height:46px;border-radius:50%;background:rgba(255,255,255,.14)}
.ll-top span{font-size:13px;opacity:.85}
.ll-id{position:relative;z-index:2;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:0 20px}
.ll-av{position:relative;width:132px;height:132px;margin-bottom:20px;border-radius:50%;background:#d9b97e;color:#111;font-size:56px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 calc(var(--v,0)*26px) rgba(255,255,255,.16),0 0 0 calc(var(--v,0)*52px) rgba(255,255,255,.08);transition:box-shadow .09s linear}
.ll.sona .ll-av{animation:llp 1.500s ease-out infinite}
@keyframes llp{from{box-shadow:0 0 0 0 rgba(255,255,255,.28)}to{box-shadow:0 0 0 46px rgba(255,255,255,0)}}
.ll-id b{font-size:31px;font-weight:700;letter-spacing:-.02em}.ll-id p{margin:0;font-size:15px;opacity:.8}
.ll-st{font-size:18px;font-variant-numeric:tabular-nums;min-height:25px}
.ll-sn{margin-top:14px;display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:6px 16px 6px 7px;background:var(--c);font-size:14px;font-weight:600}.ll-sn img{width:34px;height:34px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2px #fff}
.ll.vid .ll-luz,.ll.vid .ll-av,.ll.vid .ll-sn,.ll.vid .ll-id p{display:none}
.ll.vid .ll-id{justify-content:flex-start;text-shadow:0 1px 6px rgba(0,0,0,.7)}.ll.vid .ll-id b{font-size:22px}
.ll-b{position:relative;z-index:2;width:100%;display:flex;justify-content:center;gap:16px;padding:16px 10px 34px}
.ll-b div{width:74px;display:flex;flex-direction:column;align-items:center;gap:8px;font-size:12.500px}
.ll-b button{width:64px;height:64px;border-radius:50%;background:rgba(255,255,255,.16);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.ll-b button[aria-pressed=true]{background:#fff;color:#111}.ll-b .r{background:#e5322d}.ll-b .v{background:#1e9e4a}
.ll-b.in{gap:44px}.ll-b.in button{width:74px;height:74px}
.ll-tx{position:relative;z-index:2;min-height:44px;padding:0 18px!important;border-radius:999px;background:rgba(255,255,255,.14);font-size:14.500px!important;margin-bottom:10px}
.ll-pi{position:absolute;left:50%;top:64px;transform:translateX(-50%);z-index:3050;border:none;border-radius:999px;background:#1e9e4a;color:#fff;display:flex;align-items:center;gap:8px;min-height:44px;padding:0 18px;font-size:15px;font-weight:650;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.35);font-variant-numeric:tabular-nums}
.ll-av2{position:absolute;left:16px;right:16px;top:14px;z-index:3350;background:#1c1c1e;color:#fff;border-radius:16px;padding:13px 16px;font-size:14.500px;line-height:1.4;box-shadow:0 10px 30px rgba(0,0,0,.4)}
@media (prefers-reduced-motion:reduce){.ll.sona .ll-av{animation:none}}
`;
let cssOn = false;
const frameOf = (app) => {
  if (!cssOn) { cssOn = true; const s = el('style'); s.textContent = CSS; document.head.appendChild(s); }
  return document.getElementById('phone-' + app).querySelector('.frame');
};
const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const AUDIO = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } };

// Tonos hechos en el momento: timbre para quien recibe y tono de espera para quien llama.
let ac = null;
const actx = () => { const A = window.AudioContext || window.webkitAudioContext; ac = ac || new A(); if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; };
function tono(entra) {
  const golpe = () => {
    try {
      const c = actx(), t = c.currentTime + 0.02;
      (entra ? [[659, 0, 0.18], [784, 0.18, 0.18], [988, 0.36, 0.4]] : [[425, 0, 1]]).forEach(([hz, d, l]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t + d); g.gain.linearRampToValueAtTime(entra ? 0.2 : 0.06, t + d + 0.02); g.gain.setValueAtTime(entra ? 0.2 : 0.06, t + d + l - 0.05); g.gain.linearRampToValueAtTime(0.0001, t + d + l); o.connect(g).connect(c.destination); o.start(t + d); o.stop(t + d + l); });
    } catch (e) {}
    if (entra) try { navigator.vibrate && navigator.vibrate([400, 200, 400]); } catch (e) {}
  };
  golpe(); const i = setInterval(golpe, entra ? 2000 : 4000);
  return () => { clearInterval(i); if (entra) try { navigator.vibrate && navigator.vibrate(0); } catch (e) {} };
}

class Linea {
  constructor(app, o) {
    Object.assign(this, { app, trip: o.id, nombre: o.nombre, sub: o.sub, senal: o.senal });
    this.f = 'libre'; // libre → llamando | entrando → conectando → hablando
    this.vistas = new Set();
    this.sub1 = window.ANV.watchCalls(this.trip, (l) => this.cambios(l));
  }
  stop() { this.sub1(); if (this.f !== 'libre') this.terminar(this.f === 'entrando' ? 'perdida' : 'colgada'); }

  cambios(l) {
    this.lista = l;
    if (window.ANV_chat) window.ANV_chat.setCalls(this.app, l);
    if (this.id) {
      const c = l.find((x) => x.id === this.id);
      if (c && c.estado === 'fin') return this.cierra({ rechazada: this.f === 'llamando' ? this.nombre + ' no puede contestar ahora' : '', cortada: 'Se cortó la llamada' }[c.motivo] || '');
      if (c && c.estado === 'en_curso' && this.f === 'llamando') return this.contestaron(c);
    }
    const n = l.find((x) => !x.mio && x.estado === 'sonando' && !this.vistas.has(x.id) && Date.now() - x.hora < 60000);
    if (!n) return;
    if (this.f === 'libre') { this.vistas.add(n.id); return this.entra(n); }
    // Los dos se llamaron a la vez: gana una sola llamada y se contesta sola.
    if (this.f === 'llamando' && this.id && n.de < window.ANV.user.uid) {
      this.vistas.add(n.id); const mic = this.mic; this.mic = null; window.ANV.endCall(this.trip, this.id, 'colgada'); this.limpia(); this.mic = mic; this.id = n.id; this.oferta = n.oferta; this.contestar();
    }
  }

  // ---------- Conexión ----------
  crearPc() {
    const pc = this.pc = new RTCPeerConnection({ iceServers: window.ANAVRIN_ICE || [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] });
    this.dc = pc.createDataChannel('estado', { negotiated: true, id: 0 });
    this.dc.onopen = () => this.avisaCam();
    this.dc.onmessage = (e) => { this.camOtro = e.data === 'cam:1'; this.pinta(); };
    this.remoto = new MediaStream();
    pc.ontrack = (e) => {
      this.remoto.addTrack(e.track);
      if (e.track.kind !== 'audio') return;
      this.au = this.au || new Audio(); this.au.srcObject = new MediaStream([e.track]); this.au.play().catch(() => {});
      this.medir(e.track);
    };
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      const s = pc.connectionState;
      if (s === 'connected') { clearTimeout(this.tcon); if (this.f !== 'hablando') { this.t0 = Date.now(); this.f = 'hablando'; try { navigator.wakeLock && navigator.wakeLock.request('screen').then((w) => { if (this.f === 'libre') w.release(); else this.wl = w; }, () => {}); } catch (e) {} } this.aviso1 = ''; }
      else if (s === 'disconnected') this.aviso1 = 'Reconectando…';
      else if (s === 'failed') return this.terminar('cortada', this.t0 ? 'Se cortó la llamada por la señal.' : 'No se pudo conectar la llamada. Prueba otra vez o usa el chat.');
      this.pinta();
    };
    return pc;
  }
  // Espera las rutas de red para mandar todo en un solo mensaje.
  rutas(pc) { return new Promise((ok) => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); }); }
  async pideMic() {
    if (this.mic) return true;
    try { this.mic = await navigator.mediaDevices.getUserMedia(AUDIO); return true; } catch (e) { return false; }
  }
  async llamar() {
    if (this.f !== 'libre') return this.abrir();
    this.f = 'llamando'; this.abrir(); try { actx(); } catch (e) {}
    if (this.trip === DEMO) return this.llamarDemo();
    const turno = this.turno = {};
    if (!(await this.pideMic())) return this.turno === turno && this.cierra('Permite el micrófono para poder llamar.');
    if (this.turno !== turno) return this.sueltaMic();
    const pc = this.crearPc();
    pc.addTransceiver(this.mic.getAudioTracks()[0], { direction: 'sendrecv' }); this.vs = pc.addTransceiver('video', { direction: 'sendrecv' }).sender;
    await pc.setLocalDescription(await pc.createOffer()); await this.rutas(pc);
    if (this.turno !== turno) return;
    const r = await window.ANV.newCall(this.trip, pc.localDescription.sdp);
    if (this.turno !== turno) { if (r.ok) window.ANV.endCall(this.trip, r.id, 'colgada'); return; }
    if (!r.ok) return this.cierra(r.error);
    this.id = r.id; this.tono = tono(false);
    this.tesp = setTimeout(() => this.terminar('perdida', this.nombre + ' no contestó. Puedes escribirle por el chat.'), 40000);
    this.cambios(this.lista || []);
  }
  // En la demostración nadie contesta de verdad: se ve la pantalla, sin micrófono ni conexión.
  llamarDemo() {
    this.id = DEMO; this.tono = tono(false); this.pinta();
    this.tesp = setTimeout(() => {
      this.callaTono(); this.f = 'hablando'; this.t0 = Date.now(); this.pinta();
      this.tcon = setTimeout(() => this.cierra('Fue una llamada de ejemplo. En un viaje real hablas aquí con tu conductor.'), 8000);
    }, 3000);
  }
  async contestaron(c) {
    this.callaTono(); this.f = 'conectando'; this.pinta(); this.plazo();
    try { await this.pc.setRemoteDescription({ type: 'answer', sdp: c.respuesta }); } catch (e) { this.terminar('cortada', 'No se pudo conectar la llamada.'); }
  }
  entra(n) {
    this.id = n.id; this.oferta = n.oferta; this.f = 'entrando'; this.abrir(); this.tono = tono(true);
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.getRegistration().then((r) => r && r.showNotification('📞 ' + this.nombre + ' te está llamando', { body: 'Toca para contestar en ANAVRIN', icon: 'icons/icon-192.png', tag: 'llamada', requireInteraction: true, vibrate: [400, 200, 400] })).catch(() => {});
    this.tesp = setTimeout(() => this.cierra('Llamada perdida de ' + this.nombre), 45000);
  }
  async contestar() {
    if (this.f === 'conectando') return;
    this.callaTono(); this.f = 'conectando'; this.abrir();
    const turno = this.turno = {}, id = this.id;
    if (!(await this.pideMic())) return this.turno === turno && this.terminar('rechazada', 'Permite el micrófono para poder contestar.');
    if (this.turno !== turno) return this.sueltaMic();
    try {
      const pc = this.crearPc();
      await pc.setRemoteDescription({ type: 'offer', sdp: this.oferta });
      const [a, v] = pc.getTransceivers(); a.direction = v.direction = 'sendrecv'; this.vs = v.sender;
      await a.sender.replaceTrack(this.mic.getAudioTracks()[0]);
      await pc.setLocalDescription(await pc.createAnswer()); await this.rutas(pc);
      if (this.turno !== turno) return;
      const r = await window.ANV.answerCall(this.trip, id, pc.localDescription.sdp);
      if (this.turno !== turno) return;
      if (!r.ok) return this.cierra('La llamada ya terminó.');
      this.plazo();
    } catch (e) { console.warn('llamada', e); if (this.turno === turno) this.terminar('cortada', 'No se pudo conectar la llamada.'); }
  }
  plazo() { clearTimeout(this.tcon); this.tcon = setTimeout(() => { if (this.f === 'conectando') this.terminar('cortada', 'No se pudo conectar la llamada. Prueba otra vez o usa el chat.'); }, 20000); }
  terminar(motivo, msg) { if (this.id) window.ANV.endCall(this.trip, this.id, motivo); this.cierra(msg); }
  callaTono() { clearTimeout(this.tesp); if (this.tono) this.tono(); this.tono = null; }
  sueltaMic() { if (this.mic) this.mic.getTracks().forEach((t) => t.stop()); this.mic = null; }
  limpia() {
    this.callaTono(); clearTimeout(this.tcon); clearInterval(this.tm); this.turno = null;
    if (this.pc) { this.pc.onconnectionstatechange = null; this.pc.close(); } this.pc = null;
    this.sueltaMic(); if (this.video) this.video.getTracks().forEach((t) => t.stop()); this.video = null;
    if (this.au) { this.au.srcObject = null; } this.au = null;
    if (this.wl) this.wl.release().catch(() => {}); this.wl = null;
    this.id = this.oferta = null; this.t0 = 0; this.camOtro = this.mudo = false; this.aviso1 = ''; this.frontal = true;
  }
  cierra(msg) {
    this.limpia(); this.f = 'libre';
    if (this.root) this.root.remove(); this.root = null; if (this.pi) this.pi.remove(); this.pi = null; clearInterval(this.reloj);
    if (msg) { const f = frameOf(this.app), a = el('div', 'll-av2', msg); a.setAttribute('role', 'status'); f.querySelectorAll('.ll-av2').forEach((x) => x.remove()); f.appendChild(a); setTimeout(() => a.remove(), 5000); }
  }

  // El círculo del nombre late con la voz de la otra persona.
  medir(track) {
    try {
      const c = actx(), an = c.createAnalyser(); an.fftSize = 256; c.createMediaStreamSource(new MediaStream([track])).connect(an);
      const d = new Uint8Array(an.fftSize);
      clearInterval(this.tm);
      this.tm = setInterval(() => { an.getByteTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x - 128)); if (this.root) this.root.style.setProperty('--v', Math.min(1, m / 45).toFixed(2)); }, 90);
    } catch (e) {}
  }
  mudar() { this.mudo = !this.mudo; if (this.mic) this.mic.getAudioTracks().forEach((t) => { t.enabled = !this.mudo; }); this.pinta(); }
  avisaCam() { try { if (this.dc && this.dc.readyState === 'open') this.dc.send('cam:' + (this.video ? 1 : 0)); } catch (e) {} }
  async camara(girar) {
    if (this.ocup || !this.vs) return; this.ocup = true;
    const pc = this.pc;
    const apaga = () => { if (this.video) this.video.getTracks().forEach((t) => t.stop()); this.video = null; };
    try {
      if (this.video && !girar) { apaga(); await this.vs.replaceTrack(null); }
      else {
        if (girar) this.frontal = !this.frontal;
        apaga(); // el celular no deja abrir las dos cámaras a la vez
        const v = await navigator.mediaDevices.getUserMedia({ video: { facingMode: this.frontal ? 'user' : 'environment', width: { ideal: 640 }, height: { ideal: 480 } } });
        if (this.pc !== pc) return v.getTracks().forEach((t) => t.stop());
        this.video = v; await this.vs.replaceTrack(v.getVideoTracks()[0]);
      }
    } catch (e) { apaga(); this.aviso1 = 'No se pudo abrir la cámara'; setTimeout(() => { this.aviso1 = ''; this.pinta(); }, 3000); } finally { this.ocup = false; }
    this.avisaCam(); this.pinta();
  }

  // ---------- Pantalla ----------
  abrir() {
    if (this.pi) this.pi.remove(); this.pi = null;
    if (!this.root) {
      const s = window.ANV_senal.of(this.senal), r = this.root = el('section', 'll'); r.style.setProperty('--c', s ? s.hex : '#5a4522');
      r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Llamada con ' + this.nombre);
      this.vo = el('video', 'otro'); this.vy = el('video', 'yo'); [this.vo, this.vy].forEach((v) => { v.autoplay = v.playsInline = v.muted = true; v.hidden = true; v.setAttribute('playsinline', ''); });
      const top = el('div', 'll-top'), m = this.bmin = this.b('', 'Minimizar llamada', IC.min, () => this.minimiza()), hueco = el('div'); hueco.style.width = '46px';
      top.append(m, el('span', '', '🔒 Tu número está oculto'), hueco);
      const id = el('div', 'll-id'); this.st = el('div', 'll-st'); this.st.setAttribute('role', 'status');
      id.append(el('div', 'll-av', (this.nombre || '·')[0]), el('b', '', this.nombre), el('p', '', this.sub), this.st); if (s) { const n = el('div', 'll-sn'), im = el('img'); im.src = s.img; im.alt = ''; im.style.objectPosition = s.pos; n.append(im, s.nombre); id.append(n); }
      this.pie = el('div'); this.pie.style.cssText = 'position:relative;z-index:2;width:100%;display:flex;flex-direction:column;align-items:center';
      r.append(el('div', 'll-luz'), this.vo, this.vy, top, id, this.pie); frameOf(this.app).appendChild(r);
      clearInterval(this.reloj); this.reloj = setInterval(() => this.hora(), 500);
    }
    this.root.hidden = false; this.root.style.display = ''; this.pinta();
  }
  minimiza() {
    if (!this.root) return;
    this.root.style.display = 'none';
    if (this.pi) this.pi.remove();
    const p = this.pi = el('button', 'll-pi'); p.type = 'button'; p.setAttribute('aria-label', 'Volver a la llamada con ' + this.nombre); p.innerHTML = ic('<path d="' + TEL + '"/>', 18); this.pt = el('span'); p.append(this.pt);
    p.addEventListener('click', () => this.abrir()); frameOf(this.app).appendChild(p); this.hora();
  }
  texto() { return this.aviso1 || { llamando: this.id ? 'Llamando…' : 'Preparando la llamada…', entrando: 'Te está llamando', conectando: 'Conectando…', hablando: mmss((Date.now() - this.t0) / 1000) }[this.f] || ''; }
  hora() { const t = this.texto(); if (this.root && this.st.textContent !== t) this.st.textContent = t; if (this.pi) this.pt.textContent = this.nombre + ' · ' + t; }
  b(cls, label, html, fn, on) { const x = el('button', cls); x.type = 'button'; x.innerHTML = html; x.setAttribute('aria-label', label); if (on != null) x.setAttribute('aria-pressed', String(on)); x.addEventListener('click', fn); return x; }
  bt(cls, txt, html, fn, on) { const d = el('div'), t = el('span', '', txt); t.setAttribute('aria-hidden', 'true'); d.append(this.b(cls, txt, html, fn, on), t); return d; }
  pinta() {
    if (!this.root) return;
    const entra = this.f === 'entrando', habla = this.f === 'hablando';
    this.root.classList.toggle('sona', this.f === 'llamando' || entra); this.root.classList.toggle('vid', !!this.camOtro);
    this.bmin.style.visibility = entra ? 'hidden' : '';
    const pon = (v, st) => { v.hidden = !st; if (st && v.srcObject !== st) { v.srcObject = st; } if (!st) v.srcObject = null; else v.play().catch(() => {}); };
    pon(this.vo, this.camOtro ? this.remoto : null); pon(this.vy, this.video); this.vy.classList.toggle('esp', this.frontal !== false);
    const b = el('div', 'll-b' + (entra ? ' in' : ''));
    if (entra) {
      const tx = this.b('ll-tx', 'Responder con un mensaje: Ahora no puedo hablar, escríbeme', '', () => { window.ANV.sendMessage(this.trip, { tipo: 'texto', texto: 'Ahora no puedo hablar, escríbeme por aquí' }); this.terminar('rechazada'); }); tx.textContent = 'Ahora no puedo, escríbeme';
      b.append(this.bt('r', 'Rechazar', IC.fin, () => this.terminar('rechazada')), this.bt('v', 'Contestar', IC.tel, () => this.contestar()));
      this.pie.replaceChildren(tx, b);
    } else {
      b.append(this.bt('', 'Silenciar', this.mudo ? IC.mute : IC.mic, () => this.mudar(), !!this.mudo));
      if (habla && this.trip !== DEMO) b.append(this.bt('', 'Cámara', IC.cam, () => this.camara(), !!this.video));
      if (habla && this.video) b.append(this.bt('', 'Girar', IC.gira, () => this.camara(true)));
      else b.append(this.bt('', 'Chat', IC.chat, () => { this.minimiza(); window.ANV_chat.open(this.app); }));
      b.append(this.bt('r', 'Colgar', IC.fin, () => this.terminar(this.t0 || this.f === 'conectando' ? 'colgada' : 'perdida')));
      this.pie.replaceChildren(b);
    }
    this.hora();
  }
}
const lineas = {};
window.ANV_call = {
  start(app, o) { this.stop(app); lineas[app] = new Linea(app, o); },
  stop(app) { const l = lineas[app]; if (l) { delete lineas[app]; l.stop(); } },
  call(app) { if (lineas[app]) lineas[app].llamar(); }
};
