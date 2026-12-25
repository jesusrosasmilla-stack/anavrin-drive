// Diseño negro premium de la app del pasajero (window.ANV_tono). Los diseños están escritos en claro; con la apariencia
// oscura cada color se cambia por su par al dibujar. Son colores de verdad, no un filtro sobre la pantalla: así las fotos,
// el texto y los íconos salen nítidos. Lo que ya es oscuro o de color (clase noinv, fotos, degradados) no se toca.
const PAR = {
  '#FFFFFF': '#000000', '#000000': '#FFFFFF', '#F6F6F6': '#101012', '#F2F2F7': '#161618', '#EDEDE9': '#1E1E21', '#E5E5EA': '#232327', '#DADADA': '#2C2C30', '#D6D6D6': '#3A3A3E', '#D1D1D6': '#2A2A2E',
  '#BDBDBD': '#3E3E43', '#B0B0B0': '#5C5C62', '#9E9E9E': '#7C7C83', '#7A7A75': '#A9A9B0', '#6E6E73': '#A9A9B0', '#3A3A3C': '#D6D6DB', '#1C1C1E': '#F5F5F7', '#111113': '#F5F5F7'
};
const hsl = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  const t = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [t * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
};
const largo = (h) => (h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h).toUpperCase();
const visto = new Map();
function par(hex) {
  const h = largo(hex); if (PAR[h]) return PAR[h]; if (visto.has(h)) return visto.get(h);
  let [t, s, l] = hsl(h); if (s * (1 - Math.abs(2 * l - 1)) < 0.05) s = 0.04; // un gris queda gris, sin tinte
  // Fondos pálidos: tinte oscuro del mismo color. Textos oscuros de color: su versión clara. Los medios suben un poco.
  const v = l > 0.8 ? [t, Math.min(s, 0.45), 0.1 + (1 - l) * 0.35] : l < 0.45 ? [t, Math.min(s, 0.75), 0.76] : l < 0.62 ? [t, s, Math.max(l, 0.64)] : [t, s, l];
  const r = 'hsl(' + v[0].toFixed(0) + ' ' + (v[1] * 100).toFixed(0) + '% ' + (v[2] * 100).toFixed(0) + '%)'; visto.set(h, r); return r;
}
const HEX = /#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g;
const cambia = (t) => t.replace(HEX, par).replace(/rgba\(\s*255\s*,\s*255\s*,\s*255\s*,/g, 'rgba(18,18,20,');

window.ANV_tono = {
  par, cambia,
  // ¿Esta parte ya tiene su propio color? Entonces queda igual, con todo lo que lleva dentro.
  propia(clase, estilo) {
    if (/\bnoinv\b/.test(clase || '')) return true;
    if (/background:\s*#000(000)?\b/.test(estilo || '') && /[^-]color:\s*#(D9B97E|F0CD8A)/i.test(estilo)) return 'oro'; // dorado sobre negro: se queda, sobre un negro cálido
    const m = /background(?:-image|-color)?:\s*([^;]+)/.exec(estilo || ''); if (!m) return false;
    if (/url\(/.test(m[1])) return true;
    const c = (m[1].match(HEX) || []).map((x) => [largo(x), hsl(largo(x))]); if (!c.length) return false;
    if (/gradient/.test(m[1])) return !c.every(([, x]) => x[2] > 0.8);
    const [h, [, s, l]] = c[0]; return h !== '#000000' && !PAR[h] && l < 0.8 || (l < 0.25 && h !== '#000000');
  }
};
const CSS = `
.anv-dark{color-scheme:dark}
.anv-dark a{color:#fff}.anv-dark a:hover{color:#ddd}
.anv-dark [data-pie]{background:linear-gradient(to top,#000 34%,rgba(0,0,0,0))}
.anv-dark [data-pie] nav{background:rgba(24,24,26,.72)!important;box-shadow:inset 0 .5px 0 rgba(255,255,255,.14),0 0 0 .5px rgba(255,255,255,.1),0 16px 40px rgba(0,0,0,.7)!important}
.anv-dark [data-pie]>.noinv{background:#1b1b1e!important;box-shadow:inset 0 .5px 0 rgba(255,255,255,.14),0 0 0 .5px rgba(255,255,255,.1),0 16px 40px rgba(0,0,0,.7)!important}
.anv-dark [data-asa]{background:linear-gradient(#000 45%,rgba(0,0,0,0))}.anv-dark [data-asa] i{background:#4a4a4f}
.anv-dark [data-mapa]~[data-hoja]{box-shadow:inset 0 .5px 0 rgba(255,255,255,.2),0 -18px 44px rgba(0,0,0,.65)!important}
.anv-dark [data-hoja].suelta,#app-conductor [data-hoja].suelta{background:#0e0e10!important;box-shadow:0 0 0 .5px rgba(255,255,255,.2),0 14px 44px rgba(0,0,0,.7)!important}.anv-dark .suelta [data-asa],#app-conductor .suelta [data-asa]{background:linear-gradient(#0e0e10 45%,rgba(14,14,16,0))}
.anv-dark ::placeholder{color:#7c7c83}
:is(.anv-dark,#app-conductor) .zoomctl .grp{background:rgba(22,22,24,.82);box-shadow:0 0 0 .5px rgba(255,255,255,.12),0 6px 18px rgba(0,0,0,.45)}:is(.anv-dark,#app-conductor) .zoomctl .grp button+button{border-top-color:rgba(255,255,255,.12)}:is(.anv-dark,#app-conductor) .zoomctl button{color:#f5f5f7}:is(.anv-dark,#app-conductor) .zoomctl button[aria-pressed="true"]{color:#d9b97e}
:is(.anv-dark,#app-conductor) .nearby{background:rgba(18,18,20,.82);color:#fff;box-shadow:0 0 0 .5px rgba(255,255,255,.12),0 6px 18px rgba(0,0,0,.45)}:is(.anv-dark,#app-conductor) .nearby span{color:#a9a9b0}
:is(.anv-dark,#app-conductor) .mapinfo{background:rgba(22,22,24,.82);color:#d6d6db}:is(.anv-dark,#app-conductor) .mapattr{background:rgba(22,22,24,.95);color:#d6d6db}
#app-pasajero .negro .anv-car{background:#f5f5f7!important;border-color:#0b0b0c!important;box-shadow:0 0 0 1px rgba(255,255,255,.5),0 0 18px rgba(255,255,255,.28)!important}#app-pasajero .negro .anv-car>div{background:rgba(0,0,0,.75)!important}
.negro .auto-dist{background:rgba(40,40,44,.94);box-shadow:0 0 0 .5px rgba(255,255,255,.18),0 6px 18px rgba(0,0,0,.5)}
.anv-dark [data-sobre]>*{background:rgba(40,40,44,.86)!important;box-shadow:0 0 0 .5px rgba(255,255,255,.18),0 8px 22px rgba(0,0,0,.5)!important}
.anv-dark~.cv-to,.frame:has(#app-conductor)>.cv-to{background:rgba(38,38,42,.94)!important;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);box-shadow:inset 0 .5px 0 rgba(255,255,255,.16),0 0 0 .5px rgba(255,255,255,.12),0 18px 44px rgba(0,0,0,.6)!important}
#app-conductor .zoomctl{top:64px}#app-conductor .zoomctl .grp:first-child{display:none}
.leaflet-calles-pane{z-index:200}.leaflet-cerca-pane{z-index:201}.leaflet-rotulos-pane{z-index:202}
.negro .leaflet-calles-pane{filter:brightness(.89) contrast(1.6)}.negro .leaflet-rotulos-pane{filter:brightness(1.25)}.negro .leaflet-cerca-pane{filter:grayscale(1) invert(1) brightness(1.15) contrast(.9)}
`;
const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
// La primera vez con este diseño la app abre en negro. Después se respeta lo que cada persona elija en Apariencia.
try { if (localStorage.getItem('anv-diseno') !== 'negro') { localStorage.setItem('anv-diseno', 'negro'); localStorage.removeItem('anv-theme'); } } catch (e) { /* sin almacenamiento */ }
