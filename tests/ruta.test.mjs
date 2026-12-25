// Pruebas de la vigilancia de la ruta: cuándo se pregunta "¿Todo bien?" y cuándo no.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vigia, aLaRuta, metros, avance, minutos, esNoche } from '../web/ruta.js';

const MIN = 60000, A = [-12.12, -77.03], B = [-12.03, -77.03]; // 10 km hacia el norte
const pts = Array.from({ length: 11 }, (_, i) => [A[0] + i * 0.009, A[1]]);
const vigia = () => new Vigia({ ruta: { pts, km: '10.0', min: 14 }, origen: A, destino: B, inicio: 0 });
const este = (m) => m / (111320 * Math.cos(12.1 * Math.PI / 180));
// Recorre puntos, uno cada 30 s, y dice en qué paso preguntó (o -1).
const recorre = (v, l, t0 = 0) => l.findIndex((p, i) => v.desvio(p, t0 + i * 30000));

test('distancia a la ruta', () => {
  assert.ok(Math.abs(aLaRuta([-12.075, -77.03 + este(1000)], pts) - 1000) < 15);
  assert.ok(Math.abs(metros(A, B) - 10000) < 60);
});
test('no pregunta en la ruta, ni por una calle paralela a 2 km que sí avanza', () => {
  assert.equal(recorre(vigia(), pts), -1);
  assert.equal(recorre(vigia(), Array.from({ length: 21 }, (_, i) => [A[0] + i * 0.0045, A[1] + este(2000)])), -1);
});
test('no pregunta por un salto suelto del GPS ni por un desvío corto', () => {
  const lejos = [-12.12, -77.03 + este(6000)];
  assert.equal(recorre(vigia(), [pts[1], lejos, pts[2], lejos, pts[3], lejos, pts[4]]), -1);
  assert.equal(recorre(vigia(), [pts[5], lejos, lejos, lejos, pts[5]]), -1);
});
test('pregunta cuando sale de la ruta y se aleja del destino por 2 minutos', () => {
  const v = vigia(); v.desvio(pts[4], 0);
  const sale = Array.from({ length: 14 }, (_, i) => [pts[4][0] - i * 0.003, A[1] + este(i * 500)]);
  const n = recorre(v, sale, 30000);
  assert.ok(n >= 4 && n < 12, 'preguntó en el paso ' + n);
});
test('después de "todo bien" espera 10 minutos, y tras dos ya no pregunta por desvío', () => {
  const v = vigia(), lejos = [-12.2, -77.03 + este(7000)], diez = Array(10).fill(lejos);
  assert.ok(recorre(v, diez) > 0); v.bien('desvio', 5 * MIN);
  assert.equal(recorre(v, diez, 5 * MIN), -1);
  assert.ok(recorre(v, diez, 16 * MIN) >= 0); v.bien('desvio', 20 * MIN);
  assert.equal(recorre(v, diez, 60 * MIN), -1);
});
test('demora: el doble de lo esperado o 20 minutos más, y luego espera otra vez', () => {
  const v = vigia(); // 10 km: se esperan 24 min
  assert.equal(v.demora(47 * MIN), false); assert.equal(v.demora(48 * MIN), true);
  v.bien('demora', 48 * MIN); assert.equal(v.demora(60 * MIN), false); assert.equal(v.demora(64 * MIN), true);
  const corto = new Vigia({ ruta: null, origen: A, destino: pts[1], inicio: 0 });
  assert.equal(corto.demora(20 * MIN), false); assert.equal(corto.demora(24 * MIN), true);
  assert.equal(corto.desvio([-12.3, -77.03], 0), false); // sin ruta del mapa no se inventa un desvío
});

test('avance: cuánto falta, qué tramo queda y si se salió', () => {
  const a = avance([-12.075, -77.03 + este(20)], pts);
  assert.ok(Math.abs(a.resta - 5000) < 40 && Math.abs(a.total - 10000) < 60 && Math.abs(a.lejos - 20) < 2);
  assert.deepEqual(a.pts[a.pts.length - 1], pts[10]);
  assert.ok(avance(pts[10], pts).resta < 1);
  assert.ok(avance([-12.075, -77.03 + este(400)], pts).lejos > 390);
  assert.equal(minutos(5000, 10000, 14), 9); assert.equal(minutos(100, 10000, 14), 1); assert.equal(minutos(5000, 0, null), 12);
});

test('noche: de 9 p. m. a 5 a. m. en el Perú', () => {
  const peru = (h) => Date.parse('2026-12-25T' + h + ':00-05:00');
  for (const h of ['21:00', '23:59', '00:30', '04:59']) assert.ok(esNoche(peru(h)), h);
  for (const h of ['05:00', '12:00', '20:59']) assert.ok(!esNoche(peru(h)), h);
});
