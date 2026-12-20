// Capa de datos de ANAVRIN DRIVE (window.ANV).
// - Sin configuración de Firebase (config.js vacío): ANV.real = false y la web sigue como prototipo.
// - Con configuración: cuentas reales (celular con SMS + Google unidos), base de datos, autos en línea,
//   viajes, calificaciones y panel de administrador.
// - Con ?emulador=1 en la dirección usa los emuladores locales de Firebase (para probar sin costo).
// Se empaqueta con esbuild en vendor/anv-backend.js (npm run build).
import { initializeApp } from 'firebase/app';
import {
  getAuth, connectAuthEmulator, onAuthStateChanged, RecaptchaVerifier, signInWithPhoneNumber, linkWithPhoneNumber,
  GoogleAuthProvider, signInWithPopup, linkWithPopup, signInWithCredential, signOut
} from 'firebase/auth';
import {
  getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where,
  onSnapshot, getDocs, serverTimestamp, Timestamp
} from 'firebase/firestore';

const params = new URLSearchParams(location.search);
const useEmulator = params.get('emulador') === '1';
const cfg = useEmulator
  ? { apiKey: 'demo-key', authDomain: 'demo-anavrin.firebaseapp.com', projectId: 'demo-anavrin', appId: 'demo' }
  : window.ANAVRIN_FIREBASE;

const listeners = new Set();
const ANV = {
  real: !!(cfg && cfg.apiKey && cfg.projectId),
  emulator: useEmulator,
  user: null, profile: null, driver: null, isAdmin: false, pub: null,
  ready: Promise.resolve(),
  onChange(cb) { listeners.add(cb); return () => listeners.delete(cb); }
};
window.ANV = ANV;

// Mensajes de error claros en español.
const ERR = {
  'auth/invalid-phone-number': 'Ese número no es válido. Revisa que tenga 9 dígitos y empiece con 9.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
  'auth/invalid-verification-code': 'Código incorrecto. Inténtalo de nuevo.',
  'auth/code-expired': 'El código venció. Pide uno nuevo.',
  'auth/credential-already-in-use': 'Ese dato ya pertenece a otra cuenta ANAVRIN. Cierra sesión y entra con él.',
  'auth/account-exists-with-different-credential': 'Ya tienes una cuenta con ese correo. Entra con tu celular y vincula Google desde tu cuenta.',
  'auth/provider-already-linked': 'Ya está vinculado a tu cuenta.',
  'auth/popup-closed-by-user': 'Cerraste la ventana de Google antes de terminar.',
  'auth/popup-blocked': 'Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes e inténtalo otra vez.',
  'auth/quota-exceeded': 'Se alcanzó el límite de SMS de hoy. Inténtalo más tarde.',
  'auth/captcha-check-failed': 'No pudimos comprobar que no eres un robot. Recarga la página.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu internet.',
  'permission-denied': 'No tienes permiso para hacer esto.'
};
ANV.errorText = (e) => ERR[e && e.code] || 'Algo salió mal. Inténtalo de nuevo.';

const hasGoogle = (u) => !!u && u.providerData.some((p) => p.providerId === 'google.com');
ANV.hasGoogle = () => hasGoogle(ANV.user);

if (ANV.real) {
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  auth.languageCode = 'es';
  const db = getFirestore(app);
  if (useEmulator) {
    connectAuthEmulator(auth, 'http://' + location.hostname + ':9099', { disableWarnings: true });
    connectFirestoreEmulator(db, location.hostname, 8080);
  }
  const emit = () => listeners.forEach((cb) => { try { cb(ANV); } catch (e) { console.error(e); } });

  async function loadAccount() {
    const u = auth.currentUser;
    ANV.user = u;
    if (!u) { ANV.profile = ANV.driver = ANV.pub = null; ANV.isAdmin = false; return; }
    const [p, d, a, pub] = await Promise.all(['users', 'drivers', 'admins', 'public'].map((c) => getDoc(doc(db, c, u.uid)).catch(() => null)));
    ANV.profile = p && p.exists() ? p.data() : null;
    ANV.driver = d && d.exists() ? d.data() : null;
    ANV.isAdmin = !!(a && a.exists());
    ANV.pub = pub && pub.exists() ? pub.data() : null;
  }

  let first = true;
  ANV.ready = new Promise((resolve) => {
    onAuthStateChanged(auth, async () => {
      await loadAccount();
      if (first) { first = false; resolve(); }
      emit();
    });
  });

  // ---------- Ingreso con celular (SMS) ----------
  let verifier = null, confirmation = null;
  function getVerifier() {
    if (verifier) return verifier;
    let box = document.getElementById('anv-recaptcha');
    if (!box) { box = document.createElement('div'); box.id = 'anv-recaptcha'; document.body.appendChild(box); }
    verifier = new RecaptchaVerifier(auth, box, { size: 'invisible' });
    return verifier;
  }
  // phone9: 9 dígitos peruanos (9XXXXXXXX). Si ya entró con Google, el celular se vincula a esa misma cuenta.
  ANV.sendCode = async (phone9) => {
    const e164 = '+51' + String(phone9).replace(/\D/g, '');
    try {
      const v = getVerifier();
      confirmation = auth.currentUser
        ? await linkWithPhoneNumber(auth.currentUser, e164, v)
        : await signInWithPhoneNumber(auth, e164, v);
      return { ok: true };
    } catch (e) {
      try { verifier && verifier.clear(); } catch (x) {}
      verifier = null;
      return { ok: false, error: ANV.errorText(e) };
    }
  };
  ANV.confirmCode = async (code) => {
    if (!confirmation) return { ok: false, error: 'Primero pide el código.' };
    try {
      await confirmation.confirm(code);
      await auth.currentUser.reload();
      await loadAccount();
      await syncIdentity();
      emit();
      return { ok: true };
    } catch (e) { return { ok: false, error: ANV.errorText(e) }; }
  };

  // ---------- Google (iniciar sesión o vincular a la cuenta actual) ----------
  ANV.google = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      if (auth.currentUser && hasGoogle(auth.currentUser)) { emit(); return { ok: true }; }
      if (auth.currentUser) await linkWithPopup(auth.currentUser, provider);
      else await signInWithPopup(auth, provider);
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      await loadAccount();
      await syncIdentity();
      emit();
      return { ok: true };
    } catch (e) { return { ok: false, error: ANV.errorText(e) }; }
  };
  // Solo con los emuladores: entra "con Google" sin ventana emergente, para las pruebas automáticas.
  if (useEmulator) {
    ANV._pruebaGoogle = async (email, name) => {
      await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: email, email, email_verified: true, name })));
      await auth.currentUser.getIdToken(true);
      await loadAccount(); await syncIdentity(); emit();
      return { ok: true };
    };
  }
  ANV.googleName = () => {
    const g = ANV.user && ANV.user.providerData.find((p) => p.providerId === 'google.com');
    return (g && g.displayName) || (ANV.user && ANV.user.displayName) || '';
  };
  ANV.phone = () => (ANV.user && ANV.user.phoneNumber) || '';

  // Mantiene "google" y "email" al día en la base de datos después de vincular.
  async function syncIdentity() {
    const u = auth.currentUser;
    if (!u) return;
    await u.getIdToken(true);
    const patch = { celular: u.phoneNumber || null, google: hasGoogle(u), actualizado: serverTimestamp() };
    const g = u.providerData.find((p) => p.providerId === 'google.com');
    if (g && g.email && u.email) patch.email = u.email;
    try {
      if (ANV.profile) await updateDoc(doc(db, 'users', u.uid), patch);
      if (ANV.driver) await updateDoc(doc(db, 'drivers', u.uid), patch);
      await loadAccount();
    } catch (e) { console.warn('syncIdentity', e); }
  }

  function identity(nombre, ciudad) {
    const u = auth.currentUser;
    const d = { nombre: String(nombre).trim().slice(0, 80), ciudad, celular: u.phoneNumber || null, google: hasGoogle(u) };
    if (hasGoogle(u) && u.email) d.email = u.email;
    return d;
  }

  // ---------- Cuentas ----------
  ANV.savePassenger = async ({ nombre, ciudad }) => {
    try {
      const u = auth.currentUser;
      await u.getIdToken(true);
      const ref = doc(db, 'users', u.uid);
      if (ANV.profile) await updateDoc(ref, { ...identity(nombre, ciudad), actualizado: serverTimestamp() });
      else await setDoc(ref, { ...identity(nombre, ciudad), creado: serverTimestamp(), actualizado: serverTimestamp() });
      await loadAccount(); emit();
      return { ok: true };
    } catch (e) { return { ok: false, error: ANV.errorText(e) }; }
  };
  ANV.setCity = async (ciudad) => {
    if (!ANV.profile || ANV.profile.ciudad === ciudad) return;
    try { await updateDoc(doc(db, 'users', ANV.user.uid), { ...identity(ANV.profile.nombre, ciudad), actualizado: serverTimestamp() }); await loadAccount(); } catch (e) { console.warn(e); }
  };
  ANV.saveDriver = async ({ nombre, ciudad, vehiculo, placa }) => {
    try {
      const u = auth.currentUser;
      await u.getIdToken(true);
      const ref = doc(db, 'drivers', u.uid);
      const data = { ...identity(nombre, ciudad), vehiculo: String(vehiculo).trim().slice(0, 60), placa: String(placa).trim().toUpperCase().slice(0, 10) };
      if (ANV.driver) await updateDoc(ref, { ...data, estado: 'En revisión', actualizado: serverTimestamp() });
      else await setDoc(ref, { ...data, estado: 'En revisión', creado: serverTimestamp(), actualizado: serverTimestamp() });
      await loadAccount(); emit();
      return { ok: true };
    } catch (e) { return { ok: false, error: ANV.errorText(e) }; }
  };
  ANV.watchDriver = (cb) => {
    if (!ANV.user) return () => {};
    return onSnapshot(doc(db, 'drivers', ANV.user.uid), (s) => { ANV.driver = s.exists() ? s.data() : null; cb(ANV.driver); }, () => {});
  };
  ANV.watchPublic = (cb) => {
    if (!ANV.user) return () => {};
    return onSnapshot(doc(db, 'public', ANV.user.uid), (s) => { ANV.pub = s.exists() ? s.data() : null; cb(ANV.pub); }, () => {});
  };
  ANV.signOut = async () => { await ANV.goOffline(); await signOut(auth); };

  // ---------- Contadores y autos cercanos ----------
  ANV.watchStats = (ciudad, cb) => onSnapshot(doc(db, 'stats', ciudad), (s) => cb(s.exists() ? s.data() : {}), () => cb({}));
  const km = (a, b) => {
    const R = 6371, dLa = (b[0] - a[0]) * Math.PI / 180, dLo = (b[1] - a[1]) * Math.PI / 180;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };
  // Conductores aprobados que actualizaron su ubicación en los últimos 2 minutos, a menos de 5 km.
  ANV.watchNearby = (ciudad, center, cb) => {
    if (!ANV.user) { cb([]); return () => {}; }
    let unsub = () => {}, timer;
    const sub = () => {
      unsub();
      const since = Timestamp.fromMillis(Date.now() - 120000);
      unsub = onSnapshot(query(collection(db, 'online'), where('ciudad', '==', ciudad), where('actualizado', '>', since)), (qs) => {
        const list = [];
        qs.forEach((d) => { const v = d.data(); if (d.id !== ANV.user.uid && km(center, [v.lat, v.lng]) <= 5) list.push({ id: d.id, ll: [v.lat, v.lng], rumbo: v.rumbo || 0 }); });
        cb(list);
      }, () => cb([]));
    };
    sub();
    timer = setInterval(sub, 60000); // renueva la ventana de 2 minutos
    return () => { clearInterval(timer); unsub(); };
  };

  // ---------- Conductor en línea ----------
  let geoWatch = null, beat = null, lastPos = null;
  ANV.goOnline = (ciudad, onPos, onError) => {
    if (!ANV.user || !navigator.geolocation) { onError && onError('Tu teléfono no comparte la ubicación.'); return; }
    const ref = doc(db, 'online', ANV.user.uid);
    const push = (p) => setDoc(ref, { lat: p.lat, lng: p.lng, rumbo: p.rumbo || 0, ciudad, actualizado: serverTimestamp() }).catch((e) => onError && onError(ANV.errorText(e)));
    geoWatch = navigator.geolocation.watchPosition((pos) => {
      const first = !lastPos;
      lastPos = { lat: pos.coords.latitude, lng: pos.coords.longitude, rumbo: pos.coords.heading || 0 };
      onPos && onPos(lastPos);
      if (first) push(lastPos);
    }, () => onError && onError('Activa la ubicación para recibir viajes.'), { enableHighAccuracy: true, maximumAge: 10000 });
    clearInterval(beat);
    beat = setInterval(() => lastPos && push(lastPos), 30000);
  };
  ANV.goOffline = async () => {
    if (geoWatch != null) navigator.geolocation.clearWatch(geoWatch);
    geoWatch = null; clearInterval(beat); lastPos = null;
    if (ANV.user && ANV.driver && ANV.driver.estado === 'Aprobado') { try { await deleteDoc(doc(db, 'online', ANV.user.uid)); } catch (e) {} }
  };
  ANV.lastPosition = () => lastPos;

  // ---------- Viajes ----------
  ANV.requestTrip = async (t) => {
    try {
      const nombre = (ANV.profile && ANV.profile.nombre || '').split(/\s+/)[0] || 'Pasajero';
      const r = await addDoc(collection(db, 'trips'), {
        pasajero: ANV.user.uid, pasajeroNombre: nombre, ciudad: t.ciudad, origen: t.origen, destino: t.destino,
        servicio: t.servicio, precio: t.precio, estado: 'buscando', creado: serverTimestamp(), actualizado: serverTimestamp()
      });
      return { ok: true, id: r.id };
    } catch (e) { return { ok: false, error: ANV.errorText(e) }; }
  };
  ANV.watchTrip = (id, cb) => onSnapshot(doc(db, 'trips', id), (s) => s.exists() && cb({ id, ...s.data() }), () => {});
  ANV.cancelTrip = (id) => updateDoc(doc(db, 'trips', id), { estado: 'cancelado', actualizado: serverTimestamp() }).catch(() => {});
  // Pedidos libres en la ciudad del conductor (solo los ve un conductor aprobado).
  ANV.watchOpenTrips = (ciudad, cb) => onSnapshot(
    query(collection(db, 'trips'), where('ciudad', '==', ciudad), where('estado', '==', 'buscando')),
    (qs) => { const l = []; qs.forEach((d) => l.push({ id: d.id, ...d.data() })); l.sort((a, b) => (a.creado?.toMillis?.() || 0) - (b.creado?.toMillis?.() || 0)); cb(l); },
    () => cb([])
  );
  ANV.acceptTrip = async (id) => {
    try {
      const d = ANV.driver;
      await updateDoc(doc(db, 'trips', id), {
        estado: 'aceptado', conductor: ANV.user.uid, conductorNombre: (d.nombre || '').split(/\s+/)[0] || 'Conductor',
        vehiculo: d.vehiculo, placa: d.placa, actualizado: serverTimestamp()
      });
      return { ok: true };
    } catch (e) { return { ok: false, error: 'Otro conductor tomó este viaje.' }; }
  };
  ANV.setTripState = (id, estado) => updateDoc(doc(db, 'trips', id), { estado, actualizado: serverTimestamp() }).then(() => ({ ok: true }), (e) => ({ ok: false, error: ANV.errorText(e) }));
  ANV.publicOf = async (uid) => { try { const s = await getDoc(doc(db, 'public', uid)); return s.exists() ? s.data() : null; } catch (e) { return null; } };

  // ---------- Calificaciones en ambos sentidos ----------
  ANV.rate = async (trip, { estrellas, etiquetas, propina }) => {
    const soyPasajero = trip.pasajero === ANV.user.uid;
    try {
      await setDoc(doc(db, 'trips', trip.id, 'ratings', ANV.user.uid), {
        de: ANV.user.uid, para: soyPasajero ? trip.conductor : trip.pasajero, rol: soyPasajero ? 'pasajero' : 'conductor',
        estrellas, etiquetas: (etiquetas || []).slice(0, 6), propina: soyPasajero ? (propina || 0) : 0, creado: serverTimestamp()
      });
      return { ok: true };
    } catch (e) { return { ok: false, error: ANV.errorText(e) }; }
  };

  // ---------- Administrador ----------
  ANV.adminRows = async () => {
    const [us, ds] = await Promise.all([getDocs(collection(db, 'users')), getDocs(collection(db, 'drivers'))]);
    const iso = (t) => (t && t.toDate ? t.toDate().toISOString() : new Date().toISOString());
    const rows = [];
    us.forEach((d) => { const v = d.data(); rows.push({ id: d.id, tipo: 'Pasajero', nombre: v.nombre, celular: v.celular, google: v.google, email: v.email || '', ciudad: v.ciudad, fecha: iso(v.creado), estado: 'Activo' }); });
    ds.forEach((d) => { const v = d.data(); rows.push({ id: d.id, tipo: 'Conductor', nombre: v.nombre, celular: v.celular, google: v.google, email: v.email || '', ciudad: v.ciudad, fecha: iso(v.creado), estado: v.estado, vehiculo: v.vehiculo + ' · ' + v.placa }); });
    rows.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return rows;
  };
  ANV.setDriverEstado = (uid, estado) => updateDoc(doc(db, 'drivers', uid), { estado, revisado: serverTimestamp(), revisadoPor: ANV.user.uid })
    .then(() => ({ ok: true }), (e) => ({ ok: false, error: ANV.errorText(e) }));
}
