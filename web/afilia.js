// Demostración de la afiliación (window.ANV_afilia): cómo se registra un pasajero y cómo se registra un conductor,
// hasta que ANAVRIN lo aprueba. Va antes del viaje de ejemplo (web/demo.js).
// Son las pantallas reales, dibujadas con datos de ejemplo por ANV_pinta y ANV_ficha (shell.html) y sin botones activos:
// no se crea ninguna cuenta, no se manda ningún SMS y no se escribe en Firestore.
const PAX = 'Pasajero', CON = 'Conductor';
const COND = { nombre: 'Luis Ramírez (demo)', celular: '900000000', vehiculo: 'Toyota Yaris 2021', placa: 'DEMO-01', color: 'Gris', dni: '00000000' };
const CSS = `.af{position:absolute;inset:0;z-index:3000;display:flex;flex-direction:column;background:#000;color:#fff;letter-spacing:-.01em}
.af-b{flex:none;height:48px;display:flex;align-items:center;gap:9px;padding:0 6px 0 12px;background:#D9B97E;color:#000}
.af-b>b{background:#000;color:#D9B97E;border-radius:7px;padding:4px 8px;font-size:12px;letter-spacing:.06em}
.af-b>span{flex:1;min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.af-b button{border:none;font-size:13px;color:#000;background:none;min-height:44px;padding:0 8px;font-weight:700}
.af-b .s{min-height:40px;border-radius:999px;background:#000;color:#fff;padding:0 14px;font-weight:600}
.af-n{flex:none;display:flex;align-items:center;gap:10px;padding:8px 6px 8px 14px;background:#1C1C1E}
.af-n p{flex:1;margin:0;min-height:54px;display:flex;align-items:center;font-size:14px;line-height:18px;font-weight:500}
.af-n button{flex:none;min-height:44px;border:none;background:none;color:#F0D7A6;font-size:13px;font-weight:700;padding:0 8px}
.af-e{flex:1;min-height:0;position:relative;overflow:hidden}
.af-e>*{width:100%!important;height:100%!important}
.af-e .rol{position:absolute;z-index:0}
.af-e .rol button{transition:none}
.af-f{box-sizing:border-box;background:#151516;padding:18px;overflow-y:auto}
.af-f h3{margin:0 0 4px;font-size:22px}.af-f .fi-grid,.af-f .fi-data{grid-template-columns:repeat(2,minmax(0,1fr))}.af-f .fi-doc img{height:84px}
.af-f .fi-actions{position:sticky;bottom:-18px;margin:16px -18px -18px;padding:12px 18px;background:#151516}
.af-con [data-asa]{background:linear-gradient(#000 45%,rgba(0,0,0,0))}.af-con [data-asa] i{background:#3a3a3a}
.af-t{animation:afT .7s ease-out infinite alternate}
@keyframes afT{from{box-shadow:0 0 0 0 rgba(217,185,126,.95)}to{box-shadow:0 0 0 7px rgba(217,185,126,.6)}}
@media (prefers-reduced-motion:reduce){.af-t{animation:none;box-shadow:0 0 0 5px #D9B97E}}`;

// Tramo de un paso (p va de 0 a 1): 0 antes de "a", 1 después de "b".
const tramo = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
const escribe = (txt, p, a, b) => txt.slice(0, Math.round(txt.length * tramo(p, a, b)));

// Fotos de ejemplo para la ficha: dibujos simples, nunca documentos de una persona.
export function foto(k, rotulo = true) {
  const papel = '<rect x="62" y="12" width="76" height="96" rx="4" fill="#F4F1EA"/><path d="M72 28h40M72 42h56M72 54h56M72 66h56M72 78h34" stroke="#9A958A" stroke-width="4"/>';
  const cara = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8C6A4F"/><path d="M${x - r * 1.9} ${y + r * 3}a${r * 1.9} ${r * 1.8} 0 0 1 ${r * 3.8} 0z" fill="#2F4A6D"/>`;
  const tarjeta = '<rect x="30" y="22" width="140" height="78" rx="8" fill="#DCE7EE"/>';
  const auto = '<path d="M34 78l8-22q3-8 12-8h22l16-16h34q8 0 13 7l10 13 18 5q7 2 7 9v12z" fill="#8E9499"/><path d="M84 47l12-10h12v10zM114 37h11q4 0 6 3l5 7h-22z" fill="#DDE8EE"/><circle cx="62" cy="80" r="11" fill="#222"/><circle cx="146" cy="80" r="11" fill="#222"/>';
  const frente = (luz) => `<path d="M62 56l10-24q2-5 8-5h40q6 0 8 5l10 24v32H62z" fill="#8E9499"/><path d="M75 52l7-16h36l7 16z" fill="#DDE8EE"/><circle cx="73" cy="66" r="6" fill="${luz}"/><circle cx="127" cy="66" r="6" fill="${luz}"/><rect x="82" y="70" width="36" height="13" rx="2" fill="#fff"/><text x="100" y="80" font-size="9" font-weight="700" text-anchor="middle" fill="#111">DEMO-01</text><path d="M66 88h14v8H66zM120 88h14v8h-14z" fill="#222"/>`;
  const dentro = '<rect x="48" y="34" width="44" height="60" rx="10" fill="#4A4A4E"/><rect x="108" y="34" width="44" height="60" rx="10" fill="#4A4A4E"/><rect x="58" y="22" width="24" height="16" rx="6" fill="#5C5C61"/><rect x="118" y="22" width="24" height="16" rx="6" fill="#5C5C61"/>';
  const d = {
    perfil: cara(100, 48, 20), autoFrente: frente('#FFF3C4'), autoAtras: frente('#D9534F'), autoLado: auto, autoInterior: dentro, soat: papel, tarjetaPropiedad: papel, antecedentes: papel,
    dniReverso: tarjeta + '<path d="M42 40h116M42 54h70" stroke="#7C93A3" stroke-width="5"/><path d="M42 78h116M42 88h116" stroke="#55697A" stroke-width="5" stroke-dasharray="6 2"/>',
    licenciaReverso: tarjeta + '<path d="M42 40h116M42 54h90M42 68h104M42 82h60" stroke="#7C93A3" stroke-width="5"/>'
  }[k] || tarjeta + cara(62, 48, 10) + '<path d="M94 42h62M94 56h48M94 70h56" stroke="#7C93A3" stroke-width="5"/>';
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" font-family="sans-serif"><rect width="200" height="120" fill="#C9BFA9"/>${d}${rotulo ? '<text x="194" y="115" font-size="10" font-weight="700" text-anchor="end" fill="#3A3326">EJEMPLO</text>' : ''}</svg>`);
}

// ---------- Pantallas ----------
const rol = (cual) => () => {
  const n = document.getElementById('rol').cloneNode(true);
  n.removeAttribute('id'); n.removeAttribute('aria-labelledby'); n.hidden = false;
  n.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  return { nodo: n, toca: cual };
};
// Nada de la persona que mira la demostración aparece en las pantallas del pasajero de ejemplo.
const NADIE = { trip: null, busy: false, authErr: '', authOut: '', gpsAsk: '', linkingPhone: false, phone: '', otp: '', puntos: null, juego: null, lugares: {}, recientes: [], myTrips: [], completed: [], city: 'Lima', here: null, hereMsg: '', hereBusy: false, rideErr: '' };
const pax = (state, campos, extra) => ({ app: 'pasajero', cambios: { state: { ...NADIE, ...state }, campos: { _nombre: '', _apellido: '', ...campos } }, extra });
const con = (state, f, extra) => ({ app: 'conductor', cambios: { state: { step: 0, busy: false, regErr: '', onlineErr: '', codeSent: false, rgGoogle: false, rgCity: 0, licCat: 0, mujer: false, foto: false, up: {}, trip: null, earned: 0, trips: 0, ...state }, campos: { _f: { phone: '', code: '', nombre: '', vehiculo: '', placa: '', color: '', dni: '', licVence: '', soatVence: '', ...f } } }, extra });
const SIN_GOOGLE = { regGoogleLabel: 'Vincular también con Google' };
const vence = (dias) => new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10);

function datos(p) {
  const c = (t, a, b) => escribe(t, p, a, b), sin = COND.nombre;
  return { nombre: c(sin, 0.04, 0.18), vehiculo: c(COND.vehiculo, 0.2, 0.32), placa: c(COND.placa, 0.34, 0.42), color: c(COND.color, 0.44, 0.49), dni: c(COND.dni, 0.52, 0.6), licVence: p > 0.7 ? vence(900) : '', soatVence: p > 0.78 ? vence(240) : '' };
}
const lleno = () => datos(1);
const subidos = (n, subiendo) => Object.fromEntries(ANV.DRIVER_DOCS.slice(0, n + (subiendo ? 1 : 0)).map((x, i) => [x.key, i < n ? 'ok' : 'subiendo']));

const PASOS = [
  { de: PAX, ms: 4500, n: 'Al abrir la app, la persona elige “Soy pasajero”.', ve: rol('Soy pasajero') },
  { de: PAX, ms: 5500, n: 'Entra con su cuenta de Google, en un toque. También puede usar su celular.', ve: () => ({ ...pax({ screen: 'welcome', phoneMode: false, google: false }), toca: 'Continuar con Google' }) },
  { de: PAX, ms: 7500, n: 'Confirma su nombre y apellidos, y acepta los términos.', ve: (p) => ({
    ...pax({ screen: 'profile', google: true, terms: p > 0.62 }, { _nombre: escribe('Andrea', p, 0.08, 0.26), _apellido: escribe('Flores (demo)', p, 0.3, 0.55) }, { linkLabel: 'Google vinculado ✓' }), toca: 'Empezar a viajar' }) },
  { de: PAX, ms: 5000, n: 'Listo: su cuenta queda activa al instante y ya puede pedir viajes.', ve: () => pax({ screen: 'home' }, {}, { firstName: 'Andrea', showMap: false, sheetRadius: '0', sheetMargin: '0', sheetShadow: 'none', sheetPad: '20px 20px 14px', demoInicio: false }) },
  { de: CON, ms: 4500, n: 'Ahora el conductor: al abrir la app elige “Soy conductor”.', ve: rol('Soy conductor') },
  { de: CON, ms: 5000, n: 'Se registra con su celular. Para conducir es obligatorio verificarlo.', ve: () => ({ ...con({ reg: 'start' }), toca: 'Continuar con número de celular' }) },
  { de: CON, ms: 5000, n: 'Escribe su número y pide el código.', ve: (p) => ({ ...con({ reg: 'phone' }, { phone: escribe(COND.celular, p, 0.1, 0.6) }), toca: 'Enviarme el código' }) },
  { de: CON, ms: 5000, n: 'Le llega un SMS con 6 dígitos y lo escribe para confirmar que el número es suyo.', ve: (p) => ({ ...con({ reg: 'phone', codeSent: true }, { phone: COND.celular, code: escribe('246810', p, 0.2, 0.65) }), toca: 'Verificar y continuar' }) },
  { de: CON, ms: 11000, n: 'Completa sus datos: nombre, vehículo, placa, DNI, licencia y SOAT vigentes.', ve: (p) => ({ ...con({ reg: 'docs', licCat: p > 0.66 ? 1 : 0 }, datos(p), SIN_GOOGLE), baja: 0.48 * tramo(p, 0.42, 0.66) }) },
  { de: CON, ms: 12000, n: 'Sube 12 fotos: perfil, DNI, licencia, SOAT, tarjeta de propiedad, antecedentes y el auto.', ve: (p) => {
    const total = ANV.DRIVER_DOCS.length, n = Math.floor(tramo(p, 0.05, 0.82) * total);
    return { ...con({ reg: 'docs', licCat: 1, up: subidos(n, n < total) }, lleno(), { ...SIN_GOOGLE, regDocsCount: n + ' de ' + total }), baja: 0.48 + 0.52 * tramo(p, 0.2, 0.8), toca: 'Enviar solicitud' };
  } },
  { de: CON, ms: 5500, n: 'La solicitud queda en revisión. Todavía no puede recibir viajes.', ve: () => con({ reg: 'pending' }, lleno(), { regState: 'En revisión', regStateColor: '#D9B97E', regCanFix: false, regPhoneShown: '+51 ' + COND.celular, regGoogleShort: 'no vinculado' }) },
  { de: CON, ms: 9000, n: 'En el panel de administrador, ANAVRIN revisa sus datos y documentos, y lo aprueba.', ve: (p) => {
    const ok = p > 0.86, n = document.createElement('div');
    n.className = 'af-f'; n.style.overflowY = 'auto';
    n.innerHTML = ANV_ficha({ nombre: COND.nombre, vehiculo: COND.vehiculo + ' · ' + COND.placa, ciudad: 'Lima', celular: '+51 ' + COND.celular, estado: ok ? 'Aprobado' : 'En revisión', ficha: { dni: COND.dni, licenciaCategoria: 'A-IIa', licenciaVence: vence(900), soatVence: vence(240) } },
      Object.fromEntries(ANV.DRIVER_DOCS.map((x) => [x.key, { tipo: 'image/svg+xml', data: foto(x.key) }])));
    return { nodo: n, baja: tramo(p, 0.15, 0.6), toca: ok ? '' : 'Aprobar' };
  } },
  { de: CON, ms: 6000, n: 'Aprobado: ya puede conectarse y recibir viajes. Ahora mira uno completo.', ve: (p) => ({ ...con({ reg: 'done' }, {}, { mujerSub: 'Para recibir pedidos que prefieren conductora. ANAVRIN lo verifica.' }), toca: 'Conectarme' }) }
];

let a = null; // la afiliación en marcha
function dibuja() {
  const paso = PASOS[a.i], p = a.va / paso.ms, v = paso.ve(p), toca = p > 0.7 && v.toca, caja = a.caja.querySelector('.af-e');
  const clave = a.i + (v.nodo ? v.nodo.innerHTML : JSON.stringify([v.cambios, v.extra]));
  if (clave !== a.clave) {
    a.clave = clave;
    caja.replaceChildren(...(v.nodo ? [v.nodo] : ANV_pinta(v.app, v.cambios, v.extra)));
    caja.classList.toggle('af-con', v.app === 'conductor');
    caja.classList.toggle('anv-dark', v.app === 'pasajero' && document.getElementById('app-pasajero').classList.contains('anv-dark'));
  }
  if (v.baja != null) { const l = [...caja.querySelectorAll('[style*="overflow-y: auto"]')][0]; if (l) l.scrollTop = v.baja * (l.scrollHeight - l.clientHeight); }
  const b = toca && [...caja.querySelectorAll('button')].find((x) => x.textContent.includes(toca));
  if (b) b.classList.add('af-t');
}
function pon(i) {
  if (i >= PASOS.length) { const sigue = a.alViaje; window.ANV_afilia.stop(); return sigue(); }
  a.i = i; a.va = 0; a.clave = '';
  const paso = PASOS[i], suyos = PASOS.filter((x) => x.de === paso.de);
  a.caja.querySelector('.af-b>span').textContent = paso.de + ' · paso ' + (suyos.indexOf(paso) + 1) + ' de ' + suyos.length;
  a.caja.querySelector('.af-n p').textContent = paso.n;
  dibuja();
}
function tic() {
  if (document.hidden) return;
  a.va += 100;
  if (a.va >= PASOS[a.i].ms) pon(a.i + 1); else dibuja();
}

window.ANV_afilia = {
  // alViaje: al terminar o saltar la afiliación. alSalir: la persona cerró la demostración.
  start({ alViaje, alSalir }) {
    this.stop();
    if (!document.getElementById('afilia-css')) { const s = document.createElement('style'); s.id = 'afilia-css'; s.textContent = CSS; document.head.appendChild(s); }
    const caja = document.createElement('section');
    caja.className = 'af'; caja.setAttribute('aria-label', 'Demostración de la afiliación');
    caja.innerHTML = '<div class="af-b"><b>DEMO</b><span></span><button type="button" class="s">Siguiente</button><button type="button" class="x">Salir</button></div><div class="af-n"><p role="status"></p><button type="button">Ir al viaje</button></div><div class="af-e" inert></div>';
    caja.querySelector('.s').onclick = () => pon(a.i + 1);
    caja.querySelector('.x').onclick = () => { this.stop(); alSalir(); };
    caja.querySelector('.af-n button').onclick = () => pon(PASOS.length);
    document.querySelector('#phone-pasajero .frame').appendChild(caja);
    a = { caja, alViaje };
    pon(0);
    a.reloj = setInterval(tic, 100);
  },
  stop() { if (!a) return; clearInterval(a.reloj); a.caja.remove(); a = null; }
};
