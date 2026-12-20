// Pruebas de las reglas de seguridad con el emulador de Firestore: npm test
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp, collection, getDocs } from 'firebase/firestore';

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
