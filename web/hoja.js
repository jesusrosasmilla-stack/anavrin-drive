// Movimiento de la app (window.ANV_mueve): la hoja que sube y baja con el dedo sobre el mapa, las transiciones entre
// pantallas y las tarjetas que aparecen. La app se dibuja entera en cada cambio, así que nada de esto vive en los
// elementos: después de cada dibujo se vuelve a aplicar, y una animación a medias sigue desde donde iba.
const CSS = `
[data-mapa]{isolation:isolate}[data-hoja]{overscroll-behavior:contain}
/* El asa se queda arriba y el contenido se desvanece al pasar por debajo, siguiendo la curva. */
[data-asa]{align-self:stretch;flex:none;border:none;background:linear-gradient(#fff 45%,rgba(255,255,255,0));padding:10px 0 20px;margin:-10px -20px -22px;position:sticky;top:-10px;z-index:6;cursor:grab;touch-action:none}#app-conductor [data-asa]{background:linear-gradient(#000 45%,rgba(0,0,0,0))}[data-asa] i{display:block;margin:0 auto;width:40px;height:4px;border-radius:2px;background:#d6d6d6}#app-conductor [data-asa] i{background:#3a3a3a}
.frame button{scale:1;transition:scale .16s cubic-bezier(.2,.8,.2,1)}.frame button:active:not(:disabled){scale:.965}[data-asa]:active{scale:1!important}
/* Barra flotante: el contenido pasa por detrás. */
[data-pie]{position:absolute;left:0;right:0;bottom:0;z-index:600;display:flex;flex-direction:column;gap:8px;padding:26px 12px max(12px,env(safe-area-inset-bottom));background:linear-gradient(to top,#fff 34%,rgba(255,255,255,0));pointer-events:none}[data-pie]>*{pointer-events:auto}
[data-hoja]::after{content:'';flex:none;height:env(safe-area-inset-bottom)}[data-hoja]:has(~[data-pie])::after{height:92px}[data-hoja]:has(~[data-pie]>.noinv)::after{height:162px}
.cv,.jg{border-bottom:env(safe-area-inset-bottom) solid transparent}
/* Las hojas que se abren encima también son tarjetas sueltas. */
.cv-sh>div{width:auto!important;flex:1;min-width:0;margin:0 8px max(8px,env(safe-area-inset-bottom));border-radius:34px!important}
[data-mapa]::after{content:'';position:absolute;left:0;right:0;bottom:0;height:46px;z-index:1;pointer-events:none;opacity:0;background:linear-gradient(to top,#fff,rgba(255,255,255,0))}.anv-dark [data-mapa]::after,#app-conductor [data-mapa]::after{background:linear-gradient(to top,#000,rgba(0,0,0,0))}[data-mapa]:has(~.suelta)::after{opacity:1}
.zoomctl .grp{transition:opacity .2s}.hoja-alta .zoomctl .grp:nth-child(n+2),.hoja-alta .nearby,.hoja-alta .mapinfo{opacity:0;pointer-events:none}
[data-vj=barra]{transition:width .9s linear}[data-vj=auto]{transition:left .9s linear}
.anv-car{transition:transform .5s ease-out}
.cv-sh{animation:mvF .22s ease-out}.cv-sh>div{animation:mvS .34s cubic-bezier(.2,.9,.25,1)}.cv-sh.sigue,.cv-sh.sigue>div{animation:none}
.cv,.jg,.sn{animation:mvS .32s cubic-bezier(.2,.9,.25,1)}
@keyframes mvF{from{background-color:transparent}}@keyframes mvS{from{transform:translateY(100%)}}
@media (prefers-reduced-motion:reduce){.frame button,.anv-car,[data-vj],.zoomctl .grp{transition:none}.cv-sh,.cv-sh>div,.cv,.jg,.sn{animation:none}}
`;
const CURVA = 'cubic-bezier(.2,.85,.25,1)', DUR = 360, VER = 128, MINIMA = 230;
const TABS = ['home', 'services', 'activity', 'account'], DENTRO = ['detail', 'city', 'pay'];
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const suave = (f) => 1 - Math.pow(1 - f, 3.2);
// Al soltar: llega con un rebote corto, como un resorte.
const resorte = (f) => (f >= 1 ? 1 : 1 - Math.exp(-5.5 * f) * Math.cos(4.2 * f));
// Por app: pantalla, alza de la hoja en px (0 = su lugar; positivo = más arriba) y animaciones en marcha.
const apps = {};
const de = (key) => (apps[key] = apps[key] || { key, alza: 0, pantalla: null, entra: null, nuevas: new Map(), corre: new Map() });
const partes = (a) => { const h = a.host; return { mapa: h.querySelector('[data-mapa]'), hoja: h.querySelector('[data-hoja]') }; };
const zoom = (a) => parseFloat(a.host.parentNode.style.zoom) || 1;

// ---------- Alza de la hoja ----------
// Hacia arriba tapa el mapa; hacia abajo el mapa crece.
function pon(a) {
  const { mapa, hoja } = partes(a); if (!mapa || !hoja) return;
  if (mapa._alto == null) mapa._alto = parseFloat(mapa.style.height);
  hoja.style.marginTop = -20 - Math.max(0, a.alza) + 'px';
  mapa.style.height = mapa._alto + Math.max(0, -a.alza) + 'px';
  // Al achicarla se separa de los bordes: queda como una tarjeta suelta, redonda en sus cuatro esquinas.
  const f = Math.min(1, Math.max(0, -a.alza / 110)), m = 10 * f;
  hoja.style.marginLeft = hoja.style.marginRight = m + 'px'; hoja.style.marginBottom = f ? 'calc(' + m + 'px + ' + f + ' * env(safe-area-inset-bottom))' : '';
  const r = 30 + 6 * f + 'px ', b = 36 * f + 'px '; hoja.style.borderRadius = r + r + b + b; hoja.classList.toggle('suelta', f > 0.05);
  const sobre = mapa.querySelector('[data-sobre]'); if (sobre) sobre.style.transform = a.alza > 0 ? 'translateY(' + -Math.min(a.alza, mapa._alto - VER - 20) + 'px)' : '';
  mapa.classList.toggle('hoja-alta', a.alza > 40);
}
// Hasta dónde puede ir: sube solo lo que haga falta para ver más contenido, y siempre deja ver un tramo de mapa.
function topes(a) {
  const { mapa, hoja } = partes(a); if (!mapa || !hoja || a.pantalla === 'pickmap') return null;
  const alto = hoja.clientHeight - Math.max(0, a.alza) + Math.max(0, -a.alza), falta = hoja.scrollHeight - alto;
  return { max: Math.max(0, Math.min(mapa._alto - 20 - VER, falta > 24 ? falta : 0)), min: -Math.max(0, Math.min(260, alto - MINIMA - (hoja.parentNode.querySelector('[data-pie]') ? 60 : 0))) };
}
function mapaListo(a) { window.dispatchEvent(new CustomEvent('anv-mapa', { detail: a.key })); }
function lleva(a, hasta, ms = DUR, curva = suave) {
  cancelAnimationFrame(a.cuadro); const desde = a.alza, t0 = performance.now();
  if (quieto() || Math.abs(hasta - desde) < 1) { a.alza = hasta; pon(a); return mapaListo(a); }
  const paso = (t) => { const f = Math.min(1, Math.max(0, (t - t0) / ms)); a.alza = desde + (hasta - desde) * curva(f); pon(a); if (f < 1) a.cuadro = requestAnimationFrame(paso); else mapaListo(a); };
  a.cuadro = requestAnimationFrame(paso);
}
function suelta(a, vel) {
  const t = topes(a); if (!t) return;
  const va = a.alza + vel * 160, metas = [t.min, 0, t.max];
  lleva(a, metas.reduce((x, y) => (Math.abs(y - va) < Math.abs(x - va) ? y : x)), 520, resorte);
}
// Sigue el desplazamiento del contenido cuando la hoja ya está arriba y el dedo soltó con impulso.
function impulso(a, vel) {
  let v = vel * 16, id = null; cancelAnimationFrame(a.rueda);
  const paso = () => { const { hoja } = partes(a); v *= 0.955; if (!hoja || Math.abs(v) < 0.4) return; hoja.scrollTop += v; id = a.rueda = requestAnimationFrame(paso); };
  if (!quieto()) id = a.rueda = requestAnimationFrame(paso);
  return id;
}

// ---------- Dedo ----------
// Los oyentes van en el elemento tocado: si la app se redibuja a mitad del gesto, ese elemento sigue recibiendo el dedo.
function escucha(a) {
  a.host.addEventListener('touchstart', (e) => {
    cancelAnimationFrame(a.rueda);
    if (e.touches.length !== 1 || !e.target.closest('[data-hoja]') || e.target.closest('input,textarea')) return;
    const obj = e.target, p = e.touches[0], asa = !!obj.closest('[data-asa]'), z = zoom(a), g = { x: p.clientX, y: p.clientY, uy: p.clientY, ut: e.timeStamp, vel: 0, modo: '' };
    const mueve = (ev) => {
      const q = ev.touches[0], dy = g.y - q.clientY, dx = g.x - q.clientX;
      if (!g.modo) {
        if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
        const t = topes(a), { hoja } = partes(a);
        const fondo = t && dy > 0 && a.alza >= t.max - 1 && hoja.scrollTop + hoja.clientHeight >= hoja.scrollHeight - 1;
        const mia = t && Math.abs(dy) > Math.abs(dx) && ev.cancelable && (asa || (dy > 0 ? a.alza < t.max - 1 || fondo : hoja.scrollTop <= 0 && a.alza > t.min + 1));
        g.modo = mia ? 'hoja' : 'nada'; if (mia) { cancelAnimationFrame(a.cuadro); g.t = t; g.base = a.alza - dy / z; g.scroll = hoja.scrollTop; }
      }
      if (g.modo !== 'hoja') return;
      ev.preventDefault();
      const dt = ev.timeStamp - g.ut; if (dt > 0) g.vel = g.vel * 0.6 + ((g.uy - q.clientY) / z / dt) * 0.4; g.uy = q.clientY; g.ut = ev.timeStamp;
      const quiere = g.base + dy / z, { hoja } = partes(a);
      g.pasa = quiere - g.t.max;
      // Más allá del tope: arriba sigue con el contenido; abajo cede un poco, como una liga.
      a.alza = quiere > g.t.max ? g.t.max : quiere < g.t.min ? g.t.min + (quiere - g.t.min) * 0.25 : quiere; pon(a);
      if (hoja) {
        hoja.scrollTop = g.scroll + Math.max(0, g.pasa);
        // Ya no hay más contenido: la hoja se estira un poco y vuelve al soltar.
        const sobra = g.pasa - (hoja.scrollHeight - hoja.clientHeight - g.scroll); if (sobra > 0) { a.alza = g.t.max + 90 * (1 - Math.exp(-sobra / 300)); pon(a); }
      }
      if (a.alza < 0 && ev.timeStamp - (g.map || 0) > 90) { g.map = ev.timeStamp; mapaListo(a); }
    };
    const fin = (ev) => {
      obj.removeEventListener('touchmove', mueve); obj.removeEventListener('touchend', fin); obj.removeEventListener('touchcancel', fin);
      if (g.modo !== 'hoja') return;
      const vel = ev.timeStamp - g.ut > 80 ? 0 : g.vel;
      if (g.pasa > 0) { lleva(a, g.t.max, 480, resorte); impulso(a, vel); } else suelta(a, vel);
    };
    obj.addEventListener('touchmove', mueve, { passive: false }); obj.addEventListener('touchend', fin); obj.addEventListener('touchcancel', fin);
  }, { passive: true });
  // Toque en el asa (y teclado): sube, o vuelve a su lugar.
  a.host.addEventListener('click', (e) => { if (!e.target.closest('[data-asa]')) return; const t = topes(a); if (t) lleva(a, Math.abs(a.alza) > 20 ? 0 : t.max || t.min); });
}

// ---------- Transiciones ----------
// clave: la animación de ese elemento sigue aunque se redibuje.
function anima(el, cuadros, op, t0) { if (!el || !el.animate) return; const x = el.animate(cuadros, { easing: CURVA, fill: 'backwards', ...op }); x.currentTime = performance.now() - t0; return x; }
function sombra(raiz, nodo, z, css, cuadros, ms) {
  nodo.inert = true; nodo.setAttribute('aria-hidden', 'true'); nodo.removeAttribute('data-hoja'); nodo.removeAttribute('data-mapa'); nodo.dataset.sombra = '1';
  nodo.style.cssText += ';position:absolute;margin:0;pointer-events:none;z-index:' + z + ';' + css;
  raiz.append(nodo); const x = nodo.animate(cuadros, { duration: ms, easing: 'ease-out', fill: 'forwards' }); x.onfinish = x.oncancel = () => nodo.remove();
}
function aplicaEntrada(a) {
  const e = a.entra; if (!e) return;
  if (performance.now() - e.t0 > 700) { a.entra = null; return; }
  const { hoja } = partes(a); if (!hoja) return;
  if (e.tipo === 'lado') anima(hoja, [{ transform: 'translateX(' + e.d + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260 }, e.t0);
  else if (e.d > 0) anima(hoja, [{ transform: 'translateY(' + e.d + 'px)' }, { transform: 'none' }], { duration: DUR }, e.t0);
  [...hoja.children].slice(0, 10).forEach((h, i) => { if (!h.hasAttribute('data-asa')) anima(h, [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }], { duration: 260, delay: 40 + i * 24 }, e.t0); });
}

window.ANV_mueve = {
  // Antes de dibujar: guarda dónde está cada cosa.
  antes(key, host) {
    const a = de(key); if (!a.host) { a.host = host; escucha(a); }
    const { mapa, hoja } = partes(a); if (!hoja) return (a.previo = null);
    a.previo = { raiz: host.firstElementChild, mapa, hoja, top: hoja.offsetTop, alto: hoja.offsetHeight, scroll: hoja.scrollTop, hijos: new Map([...hoja.children].filter((x) => x._de).map((x) => [x._de, x.offsetTop])) };
  },
  // Después de dibujar. pantalla: la que se ve ahora.
  despues(key, pantalla) {
    const a = de(key), p = a.previo, cambio = a.pantalla !== null && a.pantalla !== pantalla, vieja = a.pantalla, anda = !quieto() && !document.hidden; a.previo = null; a.pantalla = pantalla;
    if (cambio) { cancelAnimationFrame(a.cuadro); cancelAnimationFrame(a.rueda); a.alza = 0; a.entra = null; a.nuevas.clear(); a.corre.clear(); }
    const { mapa, hoja } = partes(a); if (!hoja) return;
    if (cambio) hoja.scrollTop = 0;
    pon(a);
    if (cambio && p && anda) {
      const raiz = a.host.querySelector('[data-raiz]') || hoja.parentNode, d = p.top - hoja.offsetTop, t0 = performance.now(), entra = DENTRO.includes(pantalla), sale = DENTRO.includes(vieja);
      if (entra || sale) a.entra = { t0, tipo: 'lado', d: entra ? 36 : -36 };
      else if (TABS.includes(pantalla) && TABS.includes(vieja)) a.entra = { t0, tipo: 'tab', d: 0 };
      else {
        a.entra = { t0, tipo: 'alto', d };
        // La hoja anterior se desvanece encima mientras la nueva toma su altura. El mapa anterior queda detrás si la nueva no tiene.
        if (p.mapa && !mapa) { const vm = p.mapa; sombra(raiz, vm, 0, 'left:0;right:0;top:' + (p.top + 20 - vm.style.height.replace('px', '') ) + 'px;', [{ opacity: 1 }, { opacity: 1 }], DUR); hoja.style.zIndex = 1; }
        sombra(raiz, p.hoja, 2, 'box-sizing:border-box;left:0;right:0;top:' + p.top + 'px;height:' + p.alto + 'px;overflow:hidden;background:none;box-shadow:none;', [{ opacity: 1 }, { opacity: 0, transform: 'translateY(' + Math.max(-60, Math.min(60, -d)) + 'px)' }], 170);
        if (d < 0 && mapa) { a.alza = -d; pon(a); lleva(a, 0); }
      }
    } else if (p && anda && !a.entra) {
      // Misma pantalla: lo que aparece entra suave y lo demás se corre hasta su nuevo lugar.
      const t0 = performance.now(), hijos = [...hoja.children].filter((x) => x._de), hay = new Set(hijos.map((x) => x._de));
      if (hijos.some((x) => !p.hijos.has(x._de)) || [...p.hijos.keys()].some((k) => !hay.has(k))) hijos.forEach((x) => {
        if (!p.hijos.has(x._de)) a.nuevas.set(x._de, t0);
        else { const dy = p.hijos.get(x._de) - x.offsetTop - (p.scroll - hoja.scrollTop); if (Math.abs(dy) > 2) a.corre.set(x._de, { t0, dy }); }
      });
    }
    if (a.entra) return aplicaEntrada(a);
    const ya = performance.now();
    [...hoja.children].forEach((x) => {
      const n = a.nuevas.get(x._de), c = a.corre.get(x._de);
      if (n) { if (ya - n > 420) a.nuevas.delete(x._de); else anima(x, [{ opacity: 0, translate: '0 16px', scale: 0.97 }, { opacity: 1, translate: '0 0', scale: 1 }], { duration: 360, delay: 60 }, n); }
      if (c) { if (ya - c.t0 > DUR) a.corre.delete(x._de); else anima(x, [{ translate: '0 ' + c.dy + 'px' }, { translate: '0 0' }], { duration: DUR }, c.t0); }
    });
  },
  // Para la demostración y las pruebas: 'alta', 'media' o 'baja'.
  nivel(key, n) { const a = de(key), t = topes(a); if (t) lleva(a, n === 'alta' ? t.max : n === 'baja' ? t.min : 0, 600); }
};

// ---------- Hojas que se abren encima ----------
// Se van deslizándose hacia abajo, y se cierran arrastrándolas. Si una reemplaza a otra, solo cambia el contenido.
function vigila(f) {
  new MutationObserver((l) => {
    const van = [], vienen = [];
    l.forEach((m) => { m.removedNodes.forEach((n) => n.classList && n.classList.contains('cv-sh') && !n.dataset.sombra && van.push(n)); m.addedNodes.forEach((n) => n.classList && n.classList.contains('cv-sh') && !n.dataset.sombra && vienen.push(n)); });
    if (!van.length) return;
    if (vienen.length) return vienen.forEach((n) => { n.classList.add('sigue'); const c = n.firstElementChild; if (c && !quieto()) [...c.children].forEach((h) => h.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 })); });
    if (quieto() || document.hidden) return;
    van.forEach((n) => {
      if (n.isConnected) return;
      const c = n.firstElementChild, y = c && c._y || 0; n.dataset.sombra = '1'; n.inert = true; n.setAttribute('aria-hidden', 'true'); n.className = n.className.replace('cv-sh', 'cv-sh sigue'); n.style.pointerEvents = 'none'; f.appendChild(n);
      n.animate([{}, { backgroundColor: 'transparent' }], { duration: 210, fill: 'forwards' }); const x = c.animate([{ transform: 'translateY(' + y + 'px)' }, { transform: 'translateY(100%)' }], { duration: 210, easing: 'ease-in', fill: 'forwards' }); x.onfinish = x.oncancel = () => n.remove();
    });
  }).observe(f, { childList: true });
  f.addEventListener('touchstart', (e) => {
    const root = e.target.closest('.cv-sh'), c = root && root.firstElementChild; if (!c || !c.contains(e.target) || e.touches.length !== 1 || e.target.closest('input,textarea,audio')) return;
    const obj = e.target, p = e.touches[0], z = parseFloat(f.style.zoom) || 1; let modo = '', y = 0, uy = p.clientY, ut = e.timeStamp, vel = 0;
    const mueve = (ev) => {
      const q = ev.touches[0], dy = q.clientY - p.clientY, dx = q.clientX - p.clientX;
      if (!modo) { if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return; modo = dy > Math.abs(dx) && c.scrollTop <= 0 && ev.cancelable ? 'baja' : 'nada'; }
      if (modo !== 'baja') return;
      ev.preventDefault(); y = Math.max(0, dy / z); vel = (q.clientY - uy) / Math.max(1, ev.timeStamp - ut); uy = q.clientY; ut = ev.timeStamp; c._y = y; c.style.transform = 'translateY(' + y + 'px)';
    };
    const fin = () => {
      obj.removeEventListener('touchmove', mueve); obj.removeEventListener('touchend', fin); obj.removeEventListener('touchcancel', fin);
      if (modo !== 'baja') return;
      // Se cierra igual que al tocar fuera. Las que piden una respuesta (como SOS) no se cierran así y vuelven a su lugar.
      if (y > c.offsetHeight * 0.3 || vel > 0.6) root.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (root.isConnected && !root.dataset.sombra) { c.style.transform = ''; c._y = 0; if (!quieto()) c.animate([{ transform: 'translateY(' + y + 'px)' }, { transform: 'none' }], { duration: 240, easing: CURVA }); }
    };
    obj.addEventListener('touchmove', mueve, { passive: false }); obj.addEventListener('touchend', fin); obj.addEventListener('touchcancel', fin);
  }, { passive: true });
}
const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
const listos = () => document.querySelectorAll('.phone .frame').forEach(vigila);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listos); else listos();
