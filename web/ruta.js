// Vigilancia de la ruta: solo cálculo, sin pantalla. Decide cuándo preguntar "¿Todo bien?".
// Los límites son amplios a propósito: tomar otra calle, el tráfico o un error del GPS no deben molestar.
const MIN = 60000;
export const LIMITES = {
  fuera: 800, fueraPct: 0.15, fueraMax: 2500, // metros fuera de la ruta: 15% del recorrido, entre 800 m y 2.5 km…
  aleja: 600, alejaPct: 0.1,                  // …y además se aleja del destino al menos 600 m (o 10% del recorrido)
  muyFuera: 3000, muyFueraPct: 0.4,           // o está fuera por más de 3 km (o 40%), aunque no se aleje
  dura: 2 * MIN, lecturas: 3,                 // tiene que durar 2 minutos seguidos, con 3 lecturas o más
  veces: 2, extra: 20 * MIN,                  // demora: el doble de lo esperado y 20 minutos más, lo que sea mayor
  pausa: 10 * MIN, respuestas: 2              // tras "todo bien" espera 10 min; tras dos, no pregunta más por desvío
};

export function metros(a, b) {
  const r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin((b[1] - a[1]) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(x));
}
// Distancia de un punto a la línea de la ruta.
export function aLaRuta(p, pts) {
  const kx = 111320 * Math.cos(p[0] * Math.PI / 180), ky = 110540;
  let min = pts.length === 1 ? metros(p, pts[0]) : Infinity;
  for (let i = 1; i < pts.length; i++) {
    const ax = (pts[i - 1][1] - p[1]) * kx, ay = (pts[i - 1][0] - p[0]) * ky, dx = (pts[i][1] - p[1]) * kx - ax, dy = (pts[i][0] - p[0]) * ky - ay;
    const q = dx * dx + dy * dy, t = q ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / q)) : 0;
    min = Math.min(min, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return min;
}
// Cuánto falta para el final de la ruta desde el punto más cercano a p. "pts" es el tramo que queda por recorrer.
export function avance(p, pts) {
  const kx = 111320 * Math.cos(p[0] * Math.PI / 180), ky = 110540;
  let mejor = { d: Infinity, i: 0, q: pts[0] }, total = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], ax = (a[1] - p[1]) * kx, ay = (a[0] - p[0]) * ky, dx = (b[1] - a[1]) * kx, dy = (b[0] - a[0]) * ky, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0, d = Math.hypot(ax + t * dx, ay + t * dy);
    if (d < mejor.d) mejor = { d, i, q: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] };
    total += metros(a, b);
  }
  const queda = [mejor.q, ...pts.slice(mejor.i)];
  let resta = 0; for (let i = 1; i < queda.length; i++) resta += metros(queda[i - 1], queda[i]);
  return { resta, total, lejos: mejor.d, pts: queda };
}
// Minutos que faltan: el mapa calcula sin tráfico, por eso se le suma un tercio. Sin mapa, ritmo de ciudad.
export function minutos(resta, total, minMapa) {
  return Math.max(1, Math.round(minMapa && total ? minMapa * 1.33 * resta / total : resta / 1000 * 2.4));
}
// Viaje nocturno: de 9 p. m. a 5 a. m., hora del Perú.
export function esNoche(ms) { const h = new Date(ms - 18000000).getUTCHours(); return h >= 21 || h < 5; }
// Duración esperada en milisegundos. El mapa calcula sin tráfico: se le suma la mitad y nunca baja de un ritmo lento de ciudad.
export function esperado(km, minMapa) {
  const lento = km <= 25 ? km * 2.4 : Math.max(60, km * 1.5);
  return Math.max(3, lento, (minMapa || 0) * 1.5) * MIN;
}

export class Vigia {
  // ruta = { pts, km, min } del mapa, o null si no se pudo calcular: entonces solo se vigila el tiempo.
  constructor({ ruta, origen, destino, inicio }) {
    this.destino = destino; this.pts = ruta && ruta.pts;
    const km = (ruta && Number(ruta.km)) || metros(origen, destino) * 1.3 / 1000;
    this.largo = km * 1000; this.menor = metros(origen, destino); this.fuera = null; this.n = 0; this.calma = 0; this.bienes = 0;
    const e = this.esperado = esperado(km, ruta && ruta.min);
    this.limite = inicio + Math.max(e * LIMITES.veces, e + LIMITES.extra);
  }
  // Una posición nueva del auto. Devuelve true si hay que preguntar.
  desvio(p, ahora) {
    if (!this.pts || this.bienes >= LIMITES.respuestas) return false;
    const L = LIMITES, d = metros(p, this.destino), f = aLaRuta(p, this.pts);
    this.menor = Math.min(this.menor, d);
    const mal = (f > Math.min(L.fueraMax, Math.max(L.fuera, this.largo * L.fueraPct)) && d > this.menor + Math.max(L.aleja, this.largo * L.alejaPct))
      || f > Math.max(L.muyFuera, this.largo * L.muyFueraPct);
    if (!mal) { this.fuera = null; this.n = 0; return false; }
    if (this.fuera === null) this.fuera = ahora;
    this.n++;
    return ahora >= this.calma && this.n >= L.lecturas && ahora - this.fuera >= L.dura;
  }
  demora(ahora) { return ahora >= this.limite; }
  // La persona respondió que todo está bien.
  bien(motivo, ahora) {
    if (motivo === 'demora') { this.limite = ahora + Math.max(15 * MIN, this.esperado / 2); return; }
    this.bienes++; this.calma = ahora + LIMITES.pausa; this.fuera = null; this.n = 0; this.menor = Infinity;
  }
}
