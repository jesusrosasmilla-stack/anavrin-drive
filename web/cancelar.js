// Cancelar un viaje (window.ANV_cancelar): primero el motivo, que es opcional, y luego la confirmación.
// Lo usan el pasajero (mientras busca o espera) y el conductor (antes de iniciar). Va en la misma capa que los
// avisos del chat, por debajo de las llamadas (z-index menor), para no taparlas nunca.
import { frameOf, isDark, el, btn, svg, IC } from './chat.js';

const G = {
  noEsta: '<circle cx="10" cy="7.500" r="3.500"/><path d="M3.500 20c0-4 2.900-6.500 6.500-6.500 1.300 0 2.500.3 3.500.9M16 15l5 5M21 15l-5 5"/>',
  espera: '<path d="M6 3h12M6 21h12M7.500 3v3.500L12 12l4.500-5.500V3M7.500 21v-3.500L12 12l4.500 5.500V21"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.6-4 3.600-6 7.500-6s6.900 2 7.500 6"/>',
  reloj: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  auto: '<path d="M4 16.500v-4l2-5.500h12l2 5.500v4zM4 12.500h16M6 16.500v2.500M18 16.500v2.500M7.500 14.500h.01M16.500 14.500h.01"/>',
  error: '<path d="M4 9h11a5 5 0 0 1 0 10H9M8 5L4 9l4 4"/>',
  plan: '<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',
  precio: '<circle cx="12" cy="12" r="8.500"/><path d="M14.500 9.300c-.5-.9-1.400-1.300-2.500-1.300-1.500 0-2.500.8-2.500 2s1 1.700 2.500 2 2.500.8 2.500 2-1 2-2.500 2c-1.200 0-2.100-.5-2.600-1.400M12 6.500V8M12 16v1.500"/>',
  lugar: '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.500"/>',
  otro: '<circle cx="6" cy="12" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="18" cy="12" r="1.500"/>'
};
const OTRO = ['Otro motivo', G.otro];
// Pasajero: los motivos cambian si todavía no hay conductor.
const MOTIVOS = {
  buscando: [['La espera es demasiado larga', G.espera], ['Pedí el viaje por error', G.error], ['Cambié de planes', G.plan], ['Encontré otro transporte', G.auto], ['El precio es muy alto', G.precio], ['La recogida o el destino están mal', G.lugar], OTRO],
  aceptado: [['No encuentro a mi conductor', G.noEsta], ['La espera es demasiado larga', G.espera], ['El conductor me pidió cancelar', G.persona], ['El conductor no se acerca', G.reloj], ['El conductor llegó antes de tiempo', G.auto], ['Cambié de planes', G.plan], OTRO],
  conductor: [['El pasajero no aparece', G.noEsta], ['El pasajero me pidió cancelar', G.persona], ['Problema con mi vehículo', G.auto], ['La recogida está muy lejos', G.lugar], ['La zona no es segura', G.reloj], OTRO]
};
const SIN_MOTIVO = 'No dijo el motivo';

const CSS = `
.cn>div{max-height:94%;overflow-y:auto;padding:0 20px 22px;gap:0;animation:cns .24s cubic-bezier(.2,.8,.2,1)}
.cn-h{display:grid;grid-template-columns:72px 1fr 72px;align-items:center;margin:0 -20px;padding:14px 8px;border-bottom:1px solid #e5e5ea}.cn.dk .cn-h{border-color:#38383a}
.cn-h h3{text-align:center;font-size:20px;line-height:1.2;text-wrap:balance}
.cn .cn-h button{min-height:44px;min-width:44px;background:none;color:inherit;font-size:16px;font-weight:600;padding:0 8px;justify-self:start}.cn .cn-h button:last-child{justify-self:end}
.cn-q{padding:16px 0 6px}.cn-q b{display:block;font-size:17px}.cn .cn-q p{margin:2px 0 0;font-size:14px}
.cn-l{display:flex;flex-direction:column;margin-bottom:14px}
.cn .cn-l button{min-height:56px;border-radius:0;background:none;color:inherit;justify-content:flex-start;gap:16px;padding:0 4px;font-size:16px;font-weight:500;text-align:left}
.cn-l svg{flex:none}.cn-l span{flex:1;align-self:stretch;display:flex;align-items:center;border-bottom:1px solid #e5e5ea}.cn.dk .cn-l span{border-color:#38383a}.cn-l button:last-child span{border:none}
.cn-l button:active{opacity:.6}
.cn textarea{box-sizing:border-box;width:100%;min-height:104px;margin:8px 0 14px;border:none;border-radius:16px;background:#f2f2f7;color:inherit;padding:14px;font:inherit;font-size:16px;line-height:1.4;resize:none}.cn.dk textarea{background:#2c2c2e}
.cn-c{padding:18px 0 16px}.cn-c b{display:block;font-size:18px;line-height:1.3}.cn .cn-c p{margin:6px 0 0}
.cn-p{display:flex;align-items:center;gap:12px;margin-top:16px;font-size:16px;font-weight:600}.cn-p span{flex:1}.cn .cn-p button{min-height:44px;padding:0 18px;background:#f2f2f7;color:#111;font-size:15px}.cn.dk .cn-p button{background:#48484a;color:#fff}
.cn-b{display:flex;flex-direction:column;gap:9px}
.cn .cn-b .r{background:#fdecec;color:#b71c1c}.cn.dk .cn-b .r{background:#4a1d1d;color:#ffc4be}
.cn .cn-b button:disabled{opacity:.5}
.cn-e{margin:0 0 12px;font-size:14px;font-weight:600;line-height:1.4;color:#b71c1c}.cn.dk .cn-e{color:#f4b4b4}
@keyframes cns{from{transform:translateY(40px);opacity:0}}
@media (prefers-reduced-motion:reduce){.cn>div{animation:none}}
`;
const abiertas = {};

class Hoja {
  // op.corregir (opcional): arregla el punto de recogida en vez de cancelar.
  // op: estado, nombre (de la otra persona), gratis, alCancelar({motivo, detalle, buscarOtro}) → {ok, error}
  constructor(app, op) {
    this.app = app; this.op = op; this.motivo = SIN_MOTIVO; this.detalle = '';
    if (!document.getElementById('cn-css')) { const s = el('style'); s.id = 'cn-css'; s.textContent = CSS; document.head.appendChild(s); }
    const f = frameOf(app);
    this.root = el('div', 'cv-sh cn' + (isDark(app) ? ' dk' : ''));
    this.caja = el('div'); this.caja.setAttribute('role', 'dialog'); this.caja.setAttribute('aria-modal', 'true'); this.caja.setAttribute('aria-label', 'Cancelar el viaje');
    this.root.appendChild(this.caja);
    this.root.addEventListener('click', (e) => { if (e.target === this.root) this.cerrar(); });
    this.root.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.cerrar(); });
    f.appendChild(this.root);
    this.lista();
  }
  cerrar() { clearTimeout(this.reloj); this.root.remove(); if (abiertas[this.app] === this) delete abiertas[this.app]; }
  boton(cls, txt, fn) { const b = btn(cls, '', '', fn); b.textContent = txt; return b; }
  pinta(izq, der, ...partes) {
    const h = el('div', 'cn-h'); h.append(izq || el('span'), el('h3', '', '¿Quieres cancelar el viaje?'), der || el('span'));
    this.caja.replaceChildren(h, ...partes); this.caja.scrollTop = 0;
    this.caja.tabIndex = -1; this.caja.style.outline = 'none'; this.caja.focus({ preventScroll: true });
  }
  pie(...bs) { const p = el('div', 'cn-b'); p.append(...bs); return p; }
  lista() {
    this.paso = 'lista';
    const q = el('div', 'cn-q'), l = el('div', 'cn-l');
    q.append(el('b', '', '¿Por qué quieres cancelar?'), el('p', '', 'Opcional'));
    MOTIVOS[this.app === 'conductor' ? 'conductor' : this.op.estado].forEach(([t, d]) => {
      const b = btn('', '', svg(d, 26), () => { this.motivo = t; this.detalle = ''; if (t === OTRO[0]) this.otro(); else this.confirma(); });
      b.appendChild(el('span', '', t)); l.appendChild(b);
    });
    this.pinta(btn('', 'Volver', IC.back, () => this.cerrar()), this.boton('', 'Omitir', () => { this.motivo = SIN_MOTIVO; this.detalle = ''; this.confirma(); }), q, l, this.pie(this.boton('p', 'Conservar mi viaje', () => this.cerrar())));
  }
  otro() {
    this.paso = 'otro';
    const q = el('div', 'cn-q'), t = el('textarea'); q.append(el('b', '', 'Cuéntanos qué pasó'), el('p', '', 'Opcional. Solo lo lee el equipo de ANAVRIN.'));
    t.maxLength = 200; t.value = this.detalle; t.setAttribute('aria-label', 'Cuéntanos qué pasó'); t.addEventListener('input', () => { this.detalle = t.value; });
    this.pinta(btn('', 'Volver', IC.back, () => this.lista()), null, q, t, this.pie(this.boton('p', 'Continuar', () => this.confirma()), this.boton('s', 'Conservar mi viaje', () => this.cerrar())));
  }
  confirma() {
    this.paso = 'confirma';
    const { nombre, estado, gratis } = this.op, cond = this.app === 'conductor', con = !cond && estado === 'aceptado';
    const c = el('div', 'cn-c'), err = this.err = el('p', 'cn-e'); err.setAttribute('role', 'alert'); err.hidden = true;
    c.append(el('b', '', cond || con ? '¿Cancelar tu viaje con ' + nombre + '?' : '¿Dejar de buscar conductor?'),
      el('p', '', (cond ? nombre + ' recibirá el aviso y podrá pedir otro conductor.' : con ? 'También podemos buscarte otro conductor cercano, al mismo precio.' : 'Todavía nadie aceptó tu viaje.') + (gratis && !cond ? ' Si cancelas, tus puntos vuelven a tu tarjeta.' : '')));
    this.bs = [this.boton('r', 'Sí, cancelar', () => this.envia(false))];
    if (con) this.bs.push(this.boton('p', 'Buscar otro conductor', () => this.envia(true)));
    this.bs.push(this.boton('s', 'No', () => this.cerrar()));
    // Antes de cancelar por un punto mal puesto, se puede corregir.
    if (this.op.corregir) {
      const p = el('div', 'cn-p'), k = this.boton('', con ? 'Avisarle' : 'Corregir', async () => { k.disabled = true; const r = await this.op.corregir(estado); if (r && !r.ok) { k.disabled = false; return this.error(r.error); } this.cerrar(); });
      p.append(el('span', '', '¿El punto de recogida está mal?'), k); c.append(p);
    }
    this.pinta(btn('', 'Volver', IC.back, () => (this.motivo === OTRO[0] ? this.otro() : this.lista())), btn('', 'Cerrar', IC.x, () => this.cerrar()), c, err, this.pie(...this.bs));
  }
  error(t) { this.err.textContent = t; this.err.hidden = false; }
  async envia(buscarOtro) {
    if (this.enviando) return;
    this.enviando = true; this.err.hidden = true;
    const b = this.bs[buscarOtro ? 1 : 0], txt = b.textContent; b.textContent = buscarOtro ? 'Buscando…' : 'Cancelando…';
    this.bs.forEach((x) => { x.disabled = true; });
    this.reloj = setTimeout(() => this.error('Parece que no tienes internet. El viaje se cancelará apenas vuelva la conexión.'), 8000);
    const r = await this.op.alCancelar({ motivo: this.motivo, detalle: this.detalle.trim(), buscarOtro });
    clearTimeout(this.reloj); this.enviando = false;
    if (r.ok) return this.cerrar();
    b.textContent = txt; this.bs.forEach((x) => { x.disabled = false; }); this.error(r.error);
  }
}

window.ANV_cancelar = {
  abrir(app, op) { this.cerrar(app); abiertas[app] = new Hoja(app, op); },
  cerrar(app) { if (abiertas[app]) abiertas[app].cerrar(); },
  // El viaje cambió mientras la hoja estaba abierta: aparece el conductor, o ya no se puede cancelar.
  cambio(app, t) {
    const h = abiertas[app]; if (!h || h.enviando) return;
    if (!['buscando', 'aceptado'].includes(t.estado)) return h.cerrar();
    if (app === 'conductor' || h.op.estado === t.estado) return;
    h.op.estado = t.estado; h.op.nombre = t.conductorNombre || 'tu conductor';
    if (h.paso === 'lista') h.lista(); else if (h.paso === 'confirma') h.confirma();
  }
};
