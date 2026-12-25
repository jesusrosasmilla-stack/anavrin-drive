// Pruebas de las reglas de seguridad con el emulador de Firestore: npm test
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp, collection, getDocs, addDoc, writeBatch, deleteDoc, query, where, orderBy, limit } from 'firebase/firestore';

let env;
const PHONE = { ana: '+51987654321', luis: '+51912345678' };
const tok = (uid, extra = {}) => ({ phone_number: PHONE[uid] || null, firebase: { identities: extra.google ? { 'google.com': ['1'], phone: [PHONE[uid]] } : { phone: [PHONE[uid]] }, sign_in_provider: 'phone' }, ...extra.claims });
const db = (uid, extra) => env.authenticatedContext(uid, tok(uid, extra)).firestore();
const FICHA = { vehiculo: 'Toyota Yaris 2021', placa: 'ANV-482', color: 'Gris', dni: '45678912', licenciaCategoria: 'A-I', licenciaVence: '2029-05-10', soatVence: '2027-08-01', docs: ['perfil', 'dniFrente'] };
const FOTO = (extra = {}) => ({ data: 'data:image/jpeg;base64,' + 'A'.repeat(500000), tipo: 'image/jpeg', subido: serverTimestamp(), ...extra });
const person = (uid, nombre) => ({ nombre, ciudad: 'Lima', celular: PHONE[uid], google: false, creado: serverTimestamp(), actualizado: serverTimestamp() });

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-anavrin-rules', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));

test('cada persona crea su cuenta con su celular verificado', async () => {
  await assertSucceeds(setDoc(doc(db('ana'), 'users/ana'), person('ana', 'Ana Torres')));
  await assertFails(setDoc(doc(db('ana'), 'users/luis'), person('ana', 'Ana Torres')));
  await assertFails(setDoc(doc(db('ana'), 'users/ana'), { ...person('ana', 'Ana'), celular: '+51900000000' }));
  await assertFails(setDoc(doc(db('ana'), 'users/ana'), { ...person('ana', 'Ana'), google: true }));
});

test('pasajero solo con Google (sin celular) sí; conductor sin celular no', async () => {
  const g = env.authenticatedContext('gina', { email: 'gina@example.com', firebase: { identities: { 'google.com': ['9'], email: ['gina@example.com'] }, sign_in_provider: 'google.com' } }).firestore();
  const base = { nombre: 'Gina Paz', ciudad: 'Arequipa', celular: null, google: true, email: 'gina@example.com', creado: serverTimestamp(), actualizado: serverTimestamp() };
  await assertSucceeds(setDoc(doc(g, 'users/gina'), base));
  await assertFails(setDoc(doc(g, 'users/gina'), { ...base, celular: '+51900000000' })); // no puede inventar un celular
  await assertFails(setDoc(doc(g, 'drivers/gina'), { ...base, vehiculo: 'Yaris', placa: 'ANV-111', estado: 'En revisión' }));
  const viaje = { pasajero: 'gina', pasajeroNombre: 'Gina', ciudad: 'Arequipa', origen: { lat: -16.4, lng: -71.5, nombre: 'Plaza' }, destino: { lat: -16.39, lng: -71.53, nombre: 'Yanahuara' }, servicio: 'ANAVRIN Go', precio: 12, estado: 'buscando', creado: serverTimestamp(), actualizado: serverTimestamp() };
  await assertSucceeds(setDoc(doc(g, 'trips/g1'), viaje));
  // Sin Google ni celular no se puede crear cuenta.
  const anon = env.authenticatedContext('anon', { firebase: { identities: {}, sign_in_provider: 'anonymous' } }).firestore();
  await assertFails(setDoc(doc(anon, 'users/anon'), { nombre: 'X Y', ciudad: 'Lima', celular: null, google: false, creado: serverTimestamp(), actualizado: serverTimestamp() }));
});

test('nadie lee cuentas ajenas; el administrador sí', async () => {
  await seed((d) => Promise.all([setDoc(doc(d, 'users/ana'), { nombre: 'Ana' }), setDoc(doc(d, 'admins/jefe'), {})]));
  await assertFails(getDoc(doc(db('luis'), 'users/ana')));
  await assertFails(getDocs(collection(db('luis'), 'users')));
  await assertSucceeds(getDocs(collection(db('jefe'), 'users')));
});

test('un conductor no puede aprobarse a sí mismo', async () => {
  await assertFails(setDoc(doc(db('luis'), 'drivers/luis'), { ...person('luis', 'Luis R'), ...FICHA, estado: 'Aprobado' }));
  await assertSucceeds(setDoc(doc(db('luis'), 'drivers/luis'), { ...person('luis', 'Luis R'), ...FICHA, estado: 'En revisión' }));
  await assertFails(updateDoc(doc(db('luis'), 'drivers/luis'), { estado: 'Aprobado', actualizado: serverTimestamp() }));
  await seed((d) => setDoc(doc(d, 'admins/jefe'), {}));
  await assertSucceeds(updateDoc(doc(db('jefe'), 'drivers/luis'), { estado: 'Aprobado', revisado: serverTimestamp(), revisadoPor: 'jefe' }));
});

test('solo conductores aprobados publican su ubicación y ven pedidos', async () => {
  const pos = { lat: -12.12, lng: -77.03, ciudad: 'Lima', rumbo: 0, actualizado: serverTimestamp() };
  await seed((d) => setDoc(doc(d, 'drivers/luis'), { estado: 'En revisión' }));
  await assertFails(setDoc(doc(db('luis'), 'online/luis'), pos));
  await seed((d) => Promise.all([setDoc(doc(d, 'drivers/luis'), { estado: 'Aprobado' }), setDoc(doc(d, 'trips/t1'), { pasajero: 'ana', estado: 'buscando', ciudad: 'Lima' })]));
  await assertSucceeds(setDoc(doc(db('luis'), 'online/luis'), pos));
  await assertFails(setDoc(doc(db('luis'), 'online/luis'), { ...pos, lat: 40 })); // fuera del Perú
  await assertSucceeds(getDoc(doc(db('luis'), 'trips/t1')));
  await assertFails(getDoc(doc(db('otro'), 'trips/t1')));
});

test('calificaciones: solo participantes de un viaje terminado, una vez', async () => {
  await seed((d) => setDoc(doc(d, 'trips/t1'), { pasajero: 'ana', conductor: 'luis', estado: 'en_curso' }));
  const r = (de, para, rol, extra = {}) => ({ de, para, rol, estrellas: 5, etiquetas: ['Puntual'], propina: 0, creado: serverTimestamp(), ...extra });
  await assertFails(setDoc(doc(db('ana'), 'trips/t1/ratings/ana'), r('ana', 'luis', 'pasajero')));
  await seed((d) => updateDoc(doc(d, 'trips/t1'), { estado: 'terminado' }));
  await assertFails(setDoc(doc(db('otro'), 'trips/t1/ratings/otro'), r('otro', 'luis', 'pasajero')));
  await assertFails(setDoc(doc(db('ana'), 'trips/t1/ratings/ana'), r('ana', 'luis', 'pasajero', { estrellas: 9 })));
  await assertSucceeds(setDoc(doc(db('ana'), 'trips/t1/ratings/ana'), r('ana', 'luis', 'pasajero', { propina: 5 })));
  await assertFails(setDoc(doc(db('ana'), 'trips/t1/ratings/ana'), r('ana', 'luis', 'pasajero')));
  await assertSucceeds(setDoc(doc(db('luis'), 'trips/t1/ratings/luis'), r('luis', 'ana', 'conductor')));
});

test('contadores y perfiles públicos no se pueden falsear', async () => {
  await assertFails(setDoc(doc(db('ana'), 'stats/Lima'), { pasajeros: 999 }));
  await assertFails(setDoc(doc(db('ana'), 'public/ana'), { comoPasajero: { promedio: 5 } }));
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), 'stats/Lima')));
});

test('conductor: ficha completa y documentos privados', async () => {
  const luis = db('luis');
  const ficha = { ...person('luis', 'Luis R'), ...FICHA, estado: 'En revisión' };
  await assertFails(setDoc(doc(luis, 'drivers/luis'), { ...ficha, dni: '123' }));
  await assertFails(setDoc(doc(luis, 'drivers/luis'), { ...ficha, licenciaCategoria: 'B-I' }));
  await assertFails(setDoc(doc(luis, 'drivers/luis'), { ...ficha, soatVence: 'mañana' }));
  await assertFails(setDoc(doc(luis, 'drivers/luis'), { ...ficha, docs: ['selfie-falsa'] }));
  // Sube sus documentos antes de enviar la ficha.
  await assertSucceeds(setDoc(doc(luis, 'drivers/luis/docs/dniFrente'), FOTO()));
  await assertSucceeds(setDoc(doc(luis, 'drivers/luis/docs/antecedentes'), FOTO({ data: 'data:application/pdf;base64,JVBERi0=', tipo: 'application/pdf' })));
  await assertFails(setDoc(doc(luis, 'drivers/luis/docs/otro'), FOTO()));
  await assertFails(setDoc(doc(luis, 'drivers/luis/docs/perfil'), FOTO({ data: 'data:text/html;base64,PGgxPg==' })));
  await assertFails(setDoc(doc(luis, 'drivers/luis/docs/perfil'), FOTO({ data: 'data:image/jpeg;base64,' + 'A'.repeat(950000) })));
  await assertFails(setDoc(doc(db('ana'), 'drivers/luis/docs/perfil'), FOTO()));
  await assertSucceeds(setDoc(doc(luis, 'drivers/luis'), ficha));
  // Nadie más los ve; el administrador sí.
  await seed((d) => setDoc(doc(d, 'admins/jefe'), {}));
  await assertFails(getDoc(doc(db('ana'), 'drivers/luis/docs/dniFrente')));
  await assertSucceeds(getDoc(doc(luis, 'drivers/luis/docs/dniFrente')));
  await assertSucceeds(getDocs(collection(db('jefe'), 'drivers/luis/docs')));
  // Ya aprobado, no puede cambiar sus documentos.
  await assertSucceeds(updateDoc(doc(db('jefe'), 'drivers/luis'), { estado: 'Aprobado', revisado: serverTimestamp(), revisadoPor: 'jefe' }));
  await assertFails(setDoc(doc(luis, 'drivers/luis/docs/dniFrente'), FOTO()));
});

// ---------- Código de viaje, señal y chat ----------
const VIAJE = { pasajero: 'ana', pasajeroNombre: 'Ana', ciudad: 'Lima', origen: { lat: -12.1, lng: -77, nombre: 'Pardo' }, destino: { lat: -12.2, lng: -77.1, nombre: 'Larcomar' }, servicio: 'Go', precio: 14, estado: 'buscando' };
const conCodigo = (estado, extra = {}) => seed((d) => Promise.all([
  setDoc(doc(d, 'drivers/luis'), { estado: 'Aprobado' }), setDoc(doc(d, 'drivers/otro'), { estado: 'Aprobado' }), setDoc(doc(d, 'users/ana'), { nombre: 'Ana' }),
  setDoc(doc(d, 'trips/t1'), { ...VIAJE, estado, ...(estado === 'buscando' ? {} : { conductor: 'luis' }), ...extra }),
  setDoc(doc(d, 'trips/t1/privado/codigo'), { codigo: '6849' }), setDoc(doc(d, 'trips/t1/privado/senal'), { animal: 1, color: 2 })
]));
const ya = () => ({ actualizado: serverTimestamp() });

test('el viaje nace con su código y su señal en un solo paso', async () => {
  await seed((d) => setDoc(doc(d, 'users/ana'), { nombre: 'Ana' }));
  const crear = (uid, codigo) => { const d = db(uid), b = writeBatch(d); b.set(doc(d, 'trips/n1'), { ...VIAJE, creado: serverTimestamp(), ...ya() }); b.set(doc(d, 'trips/n1/privado/codigo'), { codigo, creado: serverTimestamp() }); b.set(doc(d, 'trips/n1/privado/senal'), { animal: 3, color: 1 }); return b.commit(); };
  await assertFails(crear('ana', '12'));
  await assertFails(crear('luis', '1234'));
  await assertSucceeds(crear('ana', '1234'));
});

test('código: el conductor no lo lee ni inicia sin él; máximo 5 intentos', async () => {
  await conCodigo('aceptado');
  const luis = db('luis'), t = (d) => doc(d, 'trips/t1');
  await assertSucceeds(getDoc(doc(db('ana'), 'trips/t1/privado/codigo')));
  for (const u of ['luis', 'otro']) await assertFails(getDoc(doc(db(u), 'trips/t1/privado/codigo')));
  await assertFails(setDoc(doc(luis, 'trips/t1/privado/codigo'), { codigo: '1111', creado: serverTimestamp() }));
  await assertSucceeds(getDoc(doc(luis, 'trips/t1/privado/senal')));
  await assertFails(getDoc(doc(db('otro'), 'trips/t1/privado/senal')));
  await assertFails(updateDoc(t(luis), { estado: 'en_curso', ...ya() }));
  await assertFails(updateDoc(t(luis), { estado: 'en_curso', codigoProbado: '6849', ...ya() }));
  await assertSucceeds(updateDoc(t(luis), { intentos: 1, codigoProbado: '0000', ...ya() }));
  await assertFails(updateDoc(t(luis), { estado: 'en_curso', ...ya() }));
  await assertFails(updateDoc(t(luis), { intentos: 1, codigoProbado: '0001', ...ya() })); // cada intento cuenta
  await assertFails(updateDoc(t(luis), { intentos: 0, codigoProbado: '', ...ya() })); // no puede reiniciarlos
  for (let n = 2; n <= 5; n++) await assertSucceeds(updateDoc(t(luis), { intentos: n, codigoProbado: '000' + n, ...ya() }));
  await assertFails(updateDoc(t(luis), { intentos: 6, codigoProbado: '6849', ...ya() }));
  const ana = db('ana'), b = writeBatch(ana);
  b.set(doc(ana, 'trips/t1/privado/codigo'), { codigo: '7070', creado: serverTimestamp() }); b.update(t(ana), { intentos: 0, codigoProbado: '', ...ya() });
  await assertSucceeds(b.commit());
  await assertSucceeds(updateDoc(t(luis), { llego: true, ...ya() }));
  await assertSucceeds(updateDoc(t(luis), { intentos: 1, codigoProbado: '7070', ...ya() }));
  await assertFails(updateDoc(t(db('otro')), { estado: 'en_curso', ...ya() }));
  await assertSucceeds(updateDoc(t(luis), { estado: 'en_curso', ...ya() }));
});

test('chat: solo los dos del viaje, solo mientras está activo, y nadie edita', async () => {
  await conCodigo('buscando');
  const M = (de, m) => ({ de, creado: serverTimestamp(), ...m }), hola = { tipo: 'texto', texto: 'Hola' };
  const env1 = (uid, m, de = uid) => addDoc(collection(db(uid), 'trips/t1/mensajes'), M(de, m));
  await assertFails(env1('ana', hola)); // todavía no hay conductor
  await assertFails(getDocs(collection(db('luis'), 'trips/t1/mensajes')));
  await seed((d) => updateDoc(doc(d, 'trips/t1'), { estado: 'aceptado', conductor: 'luis' }));
  await assertSucceeds(env1('ana', hola)); await assertSucceeds(env1('luis', hola));
  await assertFails(env1('otro', hola)); await assertFails(env1('luis', hola, 'ana'));
  await assertFails(env1('ana', { tipo: 'texto', texto: 'x'.repeat(1001) }));
  await assertSucceeds(env1('ana', { tipo: 'foto', data: 'data:image/jpeg;base64,' + 'A'.repeat(400000), texto: 'Mi puerta' }));
  await assertFails(env1('ana', { tipo: 'foto', data: 'data:text/html;base64,PGgxPg==' }));
  await assertSucceeds(env1('luis', { tipo: 'audio', data: 'data:audio/webm;base64,AAAA', dur: 3.2 }));
  await assertFails(env1('luis', { tipo: 'audio', data: 'data:audio/webm;base64,AAAA', dur: 300 }));
  await assertSucceeds(env1('ana', { tipo: 'ubicacion', lat: -12.1, lng: -77, texto: 'Mi ubicación' }));
  await assertFails(env1('ana', { tipo: 'ubicacion', lat: 'a', lng: -77 }));
  await assertSucceeds(getDocs(collection(db('ana'), 'trips/t1/mensajes')));
  await assertFails(getDocs(collection(db('otro'), 'trips/t1/mensajes')));
  const m = await env1('ana', hola);
  await assertFails(updateDoc(doc(db('ana'), m.path), { texto: 'otro' }));
  await assertSucceeds(setDoc(doc(db('ana'), 'trips/t1/chat/ana'), { leido: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(doc(db('luis'), 'trips/t1/chat/ana'), { leido: serverTimestamp() }, { merge: true }));
  await seed((d) => updateDoc(doc(d, 'trips/t1'), { estado: 'terminado' }));
  await assertFails(env1('luis', hola));
});

test('WhatsApp: solo el número verificado del conductor, si él lo comparte y durante el viaje', async () => {
  await conCodigo('aceptado');
  const c = (u) => doc(db(u), 'trips/t1/privado/contacto');
  await assertFails(setDoc(c('luis'), { whatsapp: '+51900000000' }));
  await assertFails(setDoc(c('ana'), { whatsapp: PHONE.ana }));
  await assertSucceeds(setDoc(c('luis'), { whatsapp: PHONE.luis }));
  await assertSucceeds(getDoc(c('ana'))); await assertFails(getDoc(c('otro')));
  await seed((d) => updateDoc(doc(d, 'trips/t1'), { estado: 'terminado' }));
  await assertFails(getDoc(c('ana')));
});

test('un viaje de una versión anterior, sin código, se inicia como antes', async () => {
  await seed((d) => Promise.all([setDoc(doc(d, 'drivers/luis'), { estado: 'Aprobado' }), setDoc(doc(d, 'trips/v'), { ...VIAJE, estado: 'aceptado', conductor: 'luis' })]));
  await assertSucceeds(updateDoc(doc(db('luis'), 'trips/v'), { estado: 'en_curso', ...ya() }));
});

test('llamadas: solo los dos del viaje; contesta solo quien recibe', async () => {
  await conCodigo('aceptado');
  const col = (u) => collection(db(u), 'trips/t1/llamadas'), L = (de, x = {}) => ({ de, estado: 'sonando', oferta: 'v=0', creado: serverTimestamp(), ...x });
  await assertFails(addDoc(col('otro'), L('otro')));
  await assertFails(addDoc(col('luis'), L('ana')));
  await assertFails(addDoc(col('ana'), L('ana', { oferta: 'x'.repeat(30001) })));
  const c = await assertSucceeds(addDoc(col('ana'), L('ana'))), d = (u) => doc(db(u), c.path);
  await assertFails(getDoc(d('otro')));
  const si = { estado: 'en_curso', respuesta: 'v=0', contestado: serverTimestamp() }, fin = { estado: 'fin', motivo: 'colgada', terminado: serverTimestamp() };
  await assertFails(updateDoc(d('ana'), si));
  await assertSucceeds(updateDoc(d('luis'), si));
  await assertFails(updateDoc(d('luis'), { oferta: 'v=1' }));
  await assertFails(updateDoc(d('otro'), fin));
  await assertSucceeds(updateDoc(d('ana'), fin));
  await assertFails(updateDoc(d('luis'), fin));
  await seed((s) => updateDoc(doc(s, 'trips/t1'), { estado: 'terminado' }));
  await assertFails(addDoc(col('luis'), L('luis')));
});

// ---------- Juego, puntos y viaje gratis ----------
const hace = (s) => new Date(Date.now() - s * 1000);
const DIA = () => Math.floor((Date.now() - 18000000) / 86400000);
const juego = (d) => doc(d, 'trips/t1/privado/juego'), pts = (d, uid = 'ana') => doc(d, 'puntos/' + uid);
const jugada = (n, ok) => ({ n, ok, ...ya() });
const saldo = (puntos, hoy, extra = {}) => ({ puntos, ganados: puntos, dia: DIA(), hoy, viaje: 't1', canje: '', ...extra });

test('juego: solo el pasajero, solo con el viaje en curso, de una en una y sin apurarse', async () => {
  await conCodigo('aceptado');
  const ana = db('ana');
  await assertFails(setDoc(juego(ana), jugada(1, 1)));
  await seed((d) => updateDoc(doc(d, 'trips/t1'), { estado: 'en_curso' }));
  await assertFails(setDoc(juego(db('luis')), jugada(1, 1)));
  await assertFails(setDoc(juego(ana), jugada(5, 5)));
  await assertSucceeds(setDoc(juego(ana), jugada(1, 1)));
  await assertFails(getDoc(juego(db('luis'))));
  await assertFails(setDoc(juego(ana), jugada(2, 2))); // menos de 3 segundos
  await seed((d) => setDoc(juego(d), { n: 1, ok: 1, actualizado: hace(5) }));
  await assertFails(setDoc(juego(ana), jugada(2, 3)));
  await assertFails(setDoc(juego(ana), jugada(3, 2)));
  await assertFails(deleteDoc(juego(ana)));
  await assertSucceeds(setDoc(juego(ana), jugada(2, 1)));
  await seed((d) => setDoc(juego(d), { n: 30, ok: 20, actualizado: hace(5) }));
  await assertFails(setDoc(juego(ana), jugada(31, 21)));
  await seed((d) => Promise.all([setDoc(juego(d), { n: 2, ok: 1, actualizado: hace(5) }), updateDoc(doc(d, 'trips/t1'), { estado: 'terminado' })]));
  await assertFails(setDoc(juego(ana), jugada(3, 2))); // el juego termina con el viaje
});

test('puntos: solo se suman con el quinto acierto, 50 cada vez y 600 al día', async () => {
  await conCodigo('en_curso');
  const ana = db('ana');
  const sumar = (n, ok, p, veces = 1) => { const b = writeBatch(ana); b.set(juego(ana), jugada(n, ok)); for (let i = 0; i < veces; i++) b.set(pts(ana), { ...p, ...ya() }); return b.commit(); };
  await assertFails(setDoc(pts(ana), { ...saldo(50, 50), ...ya() })); // sin jugar
  await assertFails(setDoc(pts(ana), { ...saldo(5000, 50), ...ya() }));
  await seed((d) => setDoc(juego(d), { n: 5, ok: 3, actualizado: hace(5) }));
  await assertFails(sumar(6, 4, saldo(50, 50))); // cuarto acierto
  await seed((d) => setDoc(juego(d), { n: 6, ok: 4, actualizado: hace(5) }));
  await assertFails(sumar(7, 5, saldo(500, 50)));
  await assertFails(sumar(7, 5, saldo(50, 50, { canje: 'x' })));
  await assertFails(sumar(7, 4, saldo(50, 50)));
  await assertSucceeds(sumar(7, 5, saldo(50, 50)));
  await assertFails(setDoc(pts(ana), { ...saldo(100, 100), ...ya() })); // no se cobra dos veces
  await assertFails(getDoc(pts(db('luis')))); await assertSucceeds(getDoc(pts(ana)));
  await seed((d) => setDoc(juego(d), { n: 9, ok: 9, actualizado: hace(5) }));
  await assertFails(sumar(10, 10, saldo(150, 150), 2));
  await assertFails(sumar(10, 10, saldo(100, 50))); // no puede reiniciar lo de hoy
  await assertSucceeds(sumar(10, 10, saldo(100, 100)));
  await seed((d) => Promise.all([setDoc(juego(d), { n: 14, ok: 14, actualizado: hace(5) }), setDoc(pts(d), saldo(900, 600))]));
  await assertFails(sumar(15, 15, saldo(950, 650)));
  await seed((d) => setDoc(pts(d), saldo(900, 600, { dia: DIA() - 1 })));
  await assertSucceeds(sumar(15, 15, saldo(950, 50)));
});

test('viaje gratis: gasta 5000 puntos, cubre hasta S/ 15, uno a la vez, y al cancelar vuelven', async () => {
  await seed((d) => Promise.all([setDoc(doc(d, 'users/ana'), { nombre: 'Ana' }), setDoc(doc(d, 'admins/jefe'), {}), setDoc(pts(d), saldo(4950, 0))]));
  const ana = db('ana');
  const pedir = (id, precio, descuento, quedan) => { const b = writeBatch(ana); b.set(doc(ana, 'trips/' + id), { ...VIAJE, precio, descuento, creado: serverTimestamp(), ...ya() }); if (quedan != null) b.update(pts(ana), { puntos: quedan, canje: id, ...ya() }); return b.commit(); };
  await assertFails(pedir('g1', 14, 14, -50));
  await seed((d) => setDoc(pts(d), saldo(10100, 0)));
  await assertFails(pedir('g1', 14, 14)); // sin gastar puntos
  await assertFails(pedir('g1', 22, 22, 5100)); // cubre máximo 15
  await assertFails(pedir('g1', 22, 15, 10100));
  await assertFails(updateDoc(pts(ana), { puntos: 5100, canje: 'nada', ...ya() }));
  await assertSucceeds(pedir('g1', 22, 15, 5100));
  await assertFails(pedir('g2', 14, 14, 100)); // ya tiene uno en uso
  const t = doc(ana, 'trips/g1'), volver = () => { const b = writeBatch(ana); b.update(t, { estado: 'cancelado', ...ya() }); b.update(pts(ana), { puntos: 10100, canje: '', ...ya() }); return b.commit(); };
  await assertFails(updateDoc(t, { estado: 'cancelado', ...ya() })); // sin devolver puntos, no
  await assertFails(updateDoc(pts(ana), { puntos: 10100, canje: '', ...ya() })); // sin cancelar, tampoco
  await assertSucceeds(volver());
  await assertFails(volver());
  await assertSucceeds(pedir('g3', 9.5, 9.5, 5100));
  const jefe = db('jefe');
  await assertFails(updateDoc(doc(jefe, 'trips/g3'), { descuentoPagado: true }));
  await seed((d) => updateDoc(doc(d, 'trips/g3'), { estado: 'terminado', conductor: 'luis' }));
  await assertFails(updateDoc(doc(ana, 'trips/g3'), { descuentoPagado: true }));
  await assertSucceeds(updateDoc(doc(jefe, 'trips/g3'), { descuentoPagado: true }));
  await assertFails(updateDoc(pts(ana), { puntos: 10100, canje: '', ...ya() })); // ya lo usó
  await assertSucceeds(pedir('g4', 30, 15, 100));
});

test('cancelar con motivo: en un solo paso, solo los del viaje, y el motivo lo lee solo el administrador', async () => {
  const viaje = (estado, extra = {}) => ({ pasajero: 'ana', conductor: 'luis', estado, ...extra });
  await seed((d) => Promise.all([setDoc(doc(d, 'admins/jefe'), {}), setDoc(doc(d, 'trips/a'), viaje('aceptado')), setDoc(doc(d, 'trips/b'), viaje('aceptado')), setDoc(doc(d, 'trips/c'), viaje('en_curso')), setDoc(doc(d, 'trips/e'), { pasajero: 'ana', estado: 'buscando' })]));
  const cancelar = (uid, id, por, nota = {}, fin = {}) => { const x = db(uid), b = writeBatch(x); b.update(doc(x, 'trips/' + id), { estado: 'cancelado', ...(por === 'conductor' ? { canceladoPor: 'conductor' } : {}), ...ya(), ...fin }); b.set(doc(x, 'cancelaciones/' + id), { por, uid, motivo: 'Cambié de planes', creado: serverTimestamp(), ...nota }); return b.commit(); };
  await assertFails(setDoc(doc(db('ana'), 'cancelaciones/a'), { por: 'pasajero', uid: 'ana', motivo: 'x', creado: serverTimestamp() })); // sin cancelar
  await assertFails(cancelar('eva', 'a', 'pasajero'));
  await assertFails(cancelar('ana', 'a', 'conductor'));
  await assertFails(cancelar('luis', 'a', 'pasajero'));
  await assertFails(cancelar('ana', 'a', 'pasajero', { detalle: 'x'.repeat(201) }));
  await assertFails(cancelar('luis', 'a', 'conductor', {}, { precio: 1 }));
  await assertFails(cancelar('luis', 'c', 'conductor')); // ya empezó
  await assertFails(cancelar('ana', 'c', 'pasajero'));
  await assertFails(cancelar('luis', 'e', 'conductor')); // no es su viaje
  await assertSucceeds(cancelar('ana', 'a', 'pasajero', { detalle: 'Se hizo tarde' }));
  await assertSucceeds(cancelar('luis', 'b', 'conductor'));
  await assertSucceeds(cancelar('ana', 'e', 'pasajero'));
  await assertFails(getDoc(doc(db('luis'), 'cancelaciones/a')));
  await assertFails(getDoc(doc(db('ana'), 'cancelaciones/b')));
  await assertFails(updateDoc(doc(db('ana'), 'cancelaciones/a'), { motivo: 'otro' }));
  await assertSucceeds(getDocs(collection(db('jefe'), 'cancelaciones')));
});

test('si el conductor cancela un viaje gratis, el pasajero recupera sus puntos una sola vez', async () => {
  await seed((d) => Promise.all([setDoc(pts(d), { ...saldo(100, 0), canje: 'g' }), setDoc(doc(d, 'trips/g'), { pasajero: 'ana', conductor: 'luis', estado: 'aceptado', precio: 14, descuento: 14 })]));
  const ana = db('ana'), volver = (puntos) => updateDoc(pts(ana), { puntos, canje: '', ...ya() });
  await assertFails(volver(5100));
  await assertSucceeds(updateDoc(doc(db('luis'), 'trips/g'), { estado: 'cancelado', canceladoPor: 'conductor', ...ya() }));
  await assertFails(volver(9000));
  await assertSucceeds(volver(5100));
  await assertFails(volver(10100));
});

test('pedir otro conductor: el anterior no puede tomarlo', async () => {
  await seed((d) => Promise.all([setDoc(doc(d, 'users/ana'), { nombre: 'Ana' }), setDoc(doc(d, 'drivers/luis'), { estado: 'Aprobado' }), setDoc(doc(d, 'drivers/eva'), { estado: 'Aprobado' })]));
  await assertSucceeds(setDoc(doc(db('ana'), 'trips/n'), { ...VIAJE, evita: 'luis', creado: serverTimestamp(), ...ya() }));
  const tomar = (uid) => updateDoc(doc(db(uid), 'trips/n'), { estado: 'aceptado', conductor: uid, conductorNombre: 'X', vehiculo: 'Yaris', placa: 'ABC-123', ...ya() });
  await assertFails(tomar('luis'));
  await assertSucceeds(tomar('eva'));
});

const pedido = (extra = {}) => ({ pasajero: 'ana', pasajeroNombre: 'Ana', ciudad: 'Lima', origen: { lat: -12.1, lng: -77, nombre: 'A' }, destino: { lat: -12.2, lng: -77.1, nombre: 'B' }, servicio: 'Go', precio: 10, estado: 'buscando', creado: serverTimestamp(), actualizado: serverTimestamp(), ...extra });

test('alerta SOS: la crea solo el pasajero de ese viaje, el conductor no la ve y solo el administrador la cierra', async () => {
  const hace = (h) => new Date(Date.now() - h * 3600000);
  await seed((d) => Promise.all([
    setDoc(doc(d, 'admins/jefe'), {}),
    setDoc(doc(d, 'trips/t1'), { pasajero: 'ana', conductor: 'luis', estado: 'en_curso', actualizado: hace(5) }),
    setDoc(doc(d, 'trips/t2'), { pasajero: 'ana', conductor: 'luis', estado: 'terminado', actualizado: hace(1) }),
    setDoc(doc(d, 'trips/t3'), { pasajero: 'ana', conductor: 'luis', estado: 'terminado', actualizado: hace(3) })
  ]));
  const lugar = { lat: -12.1, lng: -77, hora: Date.now(), precision: 12 };
  const sos = (extra = {}) => ({ uid: 'ana', viaje: 't1', tipo: 'boton', lugar, estado: 'abierta', creado: serverTimestamp(), actualizado: serverTimestamp(), ...extra });
  await assertFails(setDoc(doc(db('luis'), 'alertas/a0'), sos({ uid: 'luis' })));
  await assertFails(setDoc(doc(db('luis'), 'alertas/a0'), sos()));
  await assertFails(setDoc(doc(db('ana'), 'alertas/a0'), sos({ estado: 'cerrada' })));
  await assertSucceeds(setDoc(doc(db('ana'), 'alertas/a1'), sos()));
  const { lugar: _, ...sinLugar } = sos({ tipo: 'sin_respuesta', motivo: 'desvio' });
  await assertSucceeds(setDoc(doc(db('ana'), 'alertas/a2'), sinLugar)); // sin GPS también se guarda
  await assertSucceeds(setDoc(doc(db('ana'), 'alertas/a3'), sos({ viaje: 't2' })));
  await assertFails(setDoc(doc(db('ana'), 'alertas/a4'), sos({ viaje: 't3' })));
  await assertFails(getDoc(doc(db('luis'), 'alertas/a1')));
  await assertSucceeds(getDoc(doc(db('ana'), 'alertas/a1')));
  await assertSucceeds(getDocs(query(collection(db('ana'), 'alertas'), where('uid', '==', 'ana'), where('viaje', '==', 't1'))));
  await assertFails(getDocs(collection(db('ana'), 'alertas')));
  await assertSucceeds(getDocs(query(collection(db('jefe'), 'alertas'), orderBy('creado', 'desc'), limit(30))));
  const mia = doc(db('ana'), 'alertas/a1');
  await assertSucceeds(updateDoc(mia, { lugar: { ...lugar, lat: -12.11 }, actualizado: serverTimestamp() }));
  await assertSucceeds(updateDoc(mia, { bien: serverTimestamp(), actualizado: serverTimestamp() }));
  await assertSucceeds(updateDoc(mia, { lugar, actualizado: serverTimestamp() }));
  await assertFails(updateDoc(mia, { estado: 'cerrada', actualizado: serverTimestamp() }));
  await assertFails(deleteDoc(mia));
  const jefe = doc(db('jefe'), 'alertas/a1');
  await assertSucceeds(updateDoc(jefe, { estado: 'vista', vista: serverTimestamp(), atendio: 'jefe' }));
  await assertFails(updateDoc(jefe, { lugar: { ...lugar, lat: 0 } }));
  await assertSucceeds(updateDoc(jefe, { estado: 'cerrada', cerrada: serverTimestamp(), atendio: 'jefe' }));
  await assertFails(updateDoc(mia, { lugar, actualizado: serverTimestamp() }));
});

test('contactos de confianza: hasta 3, solo los ve su dueño y el administrador', async () => {
  await seed((d) => setDoc(doc(d, 'admins/jefe'), {}));
  const c = (n) => ({ lista: Array.from({ length: n }, (_, i) => ({ nombre: 'Rosa ' + i, celular: '98765432' + i })), actualizado: serverTimestamp() });
  await assertSucceeds(setDoc(doc(db('ana'), 'contactos/ana'), c(3)));
  await assertSucceeds(setDoc(doc(db('ana'), 'contactos/ana'), c(0)));
  await assertFails(setDoc(doc(db('ana'), 'contactos/ana'), c(4)));
  await assertFails(setDoc(doc(db('ana'), 'contactos/ana'), { lista: [{ nombre: 'Rosa', celular: '123' }], actualizado: serverTimestamp() }));
  await assertFails(setDoc(doc(db('luis'), 'contactos/ana'), c(1)));
  await assertFails(getDoc(doc(db('luis'), 'contactos/ana')));
  await assertSucceeds(getDoc(doc(db('jefe'), 'contactos/ana')));
  await assertSucceeds(getDoc(doc(db('luis'), 'contactos/luis'))); // aún sin contactos
});

test('conductora: la verifica solo el administrador, y solo ella toma los viajes que piden conductora', async () => {
  await seed((d) => Promise.all([setDoc(doc(d, 'admins/jefe'), {}), setDoc(doc(d, 'users/ana'), { nombre: 'Ana' })]));
  const ficha = { ...person('luis', 'Luisa R'), ...FICHA, estado: 'En revisión' }, suya = doc(db('luis'), 'drivers/luis'), jefe = doc(db('jefe'), 'drivers/luis');
  await assertFails(setDoc(suya, { ...ficha, mujer: true, mujerOk: true }));
  await assertSucceeds(setDoc(suya, { ...ficha, mujer: true }));
  await assertSucceeds(updateDoc(jefe, { estado: 'Aprobado', revisado: serverTimestamp(), revisadoPor: 'jefe' }));
  await assertFails(updateDoc(suya, { mujerOk: true, actualizado: serverTimestamp() }));
  await assertFails(setDoc(doc(db('ana'), 'trips/t0'), pedido({ soloMujer: 'si' })));
  await assertSucceeds(setDoc(doc(db('ana'), 'trips/t1'), pedido({ soloMujer: true })));
  await assertSucceeds(setDoc(doc(db('ana'), 'trips/t2'), pedido({ soloMujer: true })));
  const toma = (id) => updateDoc(doc(db('luis'), 'trips/' + id), { estado: 'aceptado', conductor: 'luis', conductorNombre: 'Luisa', vehiculo: 'Yaris', placa: 'ANV-482', actualizado: serverTimestamp() });
  await assertFails(toma('t1')); // aún sin verificar
  await assertFails(updateDoc(doc(db('luis'), 'trips/t1'), { soloMujer: false, actualizado: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(db('ana'), 'trips/t1'), { soloMujer: false, actualizado: serverTimestamp() }));
  await assertSucceeds(toma('t1')); // la pasajera amplió la búsqueda
  await assertFails(updateDoc(doc(db('ana'), 'trips/t1'), { soloMujer: false, actualizado: serverTimestamp() }));
  await assertSucceeds(updateDoc(jefe, { mujerOk: true }));
  await assertSucceeds(toma('t2'));
  await assertSucceeds(updateDoc(suya, { mujer: false, actualizado: serverTimestamp() }));
});

test('viaje en vivo: lo abre quien tiene el enlace hasta que vence, y solo lo escribe su pasajero', async () => {
  await conCodigo('en_curso');
  const nadie = env.unauthenticatedContext().firestore(), en = (h) => new Date(Date.now() + h * 3600000);
  const s = (extra = {}) => ({ uid: 'ana', viaje: 't1', nombre: 'Ana', conductor: 'Luis', vehiculo: 'Yaris', placa: 'ANV-482', destino: 'Larcomar', estado: 'en_curso', lat: -12.1, lng: -77, hora: Date.now(), llegada: Date.now(), vence: en(2), actualizado: serverTimestamp(), ...extra });
  const d = (x) => doc(x, 'seguimiento/abc');
  await assertFails(setDoc(d(db('luis')), s({ uid: 'luis' })));
  await assertFails(setDoc(d(db('ana')), s({ vence: en(48) })));
  await assertFails(setDoc(d(db('ana')), s({ celular: '+51987654321' })));
  await assertSucceeds(setDoc(d(db('ana')), s()));
  await assertSucceeds(getDoc(d(nadie)));
  await assertFails(getDocs(collection(nadie, 'seguimiento')));
  await assertFails(setDoc(d(db('luis')), s()));
  await assertFails(deleteDoc(d(db('luis'))));
  const { lat, lng, hora, llegada, ...fin } = s({ estado: 'terminado', vence: en(0.5) });
  await assertSucceeds(setDoc(d(db('ana')), fin));
  await seed((x) => updateDoc(d(x), { vence: en(-1) }));
  await assertFails(getDoc(d(nadie)));
  await assertSucceeds(deleteDoc(d(db('ana'))));
});

test('fotos del conductor: las pone él y el pasajero las ve solo durante el viaje', async () => {
  await conCodigo('aceptado');
  const c = (u) => doc(db(u), 'trips/t1/privado/conductor'), foto = 'data:image/jpeg;base64,AAAA';
  await assertFails(setDoc(c('ana'), { color: 'Gris' }));
  await assertFails(setDoc(c('luis'), { color: 'Gris', foto: 'data:text/html;base64,AAAA' }));
  await assertFails(setDoc(c('luis'), { color: 'Gris', dni: '45678912' }));
  await assertSucceeds(setDoc(c('luis'), { color: 'Gris', foto, auto: foto }));
  await assertSucceeds(getDoc(c('ana'))); await assertFails(getDoc(c('otro')));
  await seed((d) => updateDoc(doc(d, 'trips/t1'), { estado: 'terminado' }));
  await assertFails(getDoc(c('ana')));
});

test('comentarios sobre el auto: uno por viaje, el conductor no los lee', async () => {
  await conCodigo('aceptado');
  const c = (u) => doc(db(u), 'comentariosAuto/t1'), x = (extra = {}) => ({ conductor: 'luis', limpieza: true, texto: 'Muy limpio', creado: serverTimestamp(), ...extra });
  await assertFails(setDoc(c('ana'), x())); // aún no sube
  await seed((d) => Promise.all([updateDoc(doc(d, 'trips/t1'), { estado: 'en_curso' }), setDoc(doc(d, 'admins/jefe'), {})]));
  await assertFails(setDoc(c('luis'), x()));
  await assertFails(setDoc(c('ana'), x({ conductor: 'otro' })));
  await assertFails(setDoc(c('ana'), x({ olor: 'feo' })));
  await assertFails(setDoc(c('ana'), x({ texto: 'x'.repeat(301) })));
  await assertSucceeds(setDoc(c('ana'), x({ olor: false })));
  await assertFails(setDoc(c('ana'), x({ limpieza: false })));
  await assertFails(getDoc(c('luis')));
  await assertSucceeds(getDocs(collection(db('jefe'), 'comentariosAuto')));
});
