// Capa de datos de ANAVRIN DRIVE (window.ANV).
// - Sin configuración de Firebase (config.js vacío): ANV.real = false y la web sigue como prototipo.
// - Con configuración: cuentas reales (celular con SMS + Google unidos), base de datos, autos en línea,
//   viajes, calificaciones y panel de administrador.
// - Con ?emulador=1 en la dirección usa los emuladores locales de Firebase (para probar sin costo).
// Se empaqueta con esbuild en vendor/anv-backend.js (npm run build).
import './tonos.js';
import './hoja.js';
import './chat.js';
import './llamada.js';
import './cancelar.js';
import './seguridad.js';
import './viaje.js';
import './grabar.js';
import './informe.js';
import { REGLAS } from './juego.js';
import { conDemo } from './demo.js';
import './afilia.js';
import './manual.js';
import { initializeApp } from 'firebase/app';
import {
  getAuth, connectAuthEmulator, onAuthStateChanged, RecaptchaVerifier, signInWithPhoneNumber, linkWithPhoneNumber,
  GoogleAuthProvider, signInWithPopup, linkWithPopup, signInWithCredential, linkWithCredential, signOut
} from 'firebase/auth';
import {
  getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where,
  onSnapshot, getDocs, serverTimestamp, Timestamp, limit, orderBy, writeBatch, runTransaction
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

// Documentos que pide ANAVRIN al conductor (como las apps grandes de viajes en el Perú).
// foto: true = se toma con la cámara frontal (selfie). pdf: true = también acepta PDF.
ANV.DRIVER_DOCS = [
  { key: 'perfil', label: 'Foto de perfil', hint: 'Selfie de frente, con buena luz, sin lentes oscuros ni gorra', foto: true },
  { key: 'dniFrente', label: 'DNI (frente)', hint: 'Foto clara del frente de tu DNI' },
  { key: 'dniReverso', label: 'DNI (reverso)', hint: 'Foto clara del reverso de tu DNI' },
  { key: 'licenciaFrente', label: 'Licencia de conducir (frente)', hint: 'Licencia vigente, categoría A-I o superior' },
  { key: 'licenciaReverso', label: 'Licencia de conducir (reverso)', hint: 'Reverso de tu licencia' },
  { key: 'soat', label: 'SOAT vigente', hint: 'Certificado o constancia del SOAT del vehículo', pdf: true },
  { key: 'tarjetaPropiedad', label: 'Tarjeta de propiedad', hint: 'Tarjeta de identificación vehicular (TIVE), frente', pdf: true },
  { key: 'antecedentes', label: 'Certificado de antecedentes policiales', hint: 'Emitido en los últimos 3 meses', pdf: true },
  { key: 'autoFrente', label: 'Foto del auto: frente', hint: 'Que se vea la placa' },
  { key: 'autoAtras', label: 'Foto del auto: atrás', hint: 'Que se vea la placa' },
  { key: 'autoLado', label: 'Foto del auto: costado', hint: 'Todo el lado del auto' },
  { key: 'autoInterior', label: 'Foto del auto: interior', hint: 'Asientos de adelante y atrás' }
];
ANV.LICENCIAS = ['A-I', 'A-IIa', 'A-IIb', 'A-IIIa', 'A-IIIb', 'A-IIIc'];

// Achica una foto a JPEG (máx. 1280 px) para guardarla en la base de datos sin pasar el límite de 1 MB.
// Los PDF se guardan tal cual si pesan menos de 700 KB.
ANV.prepareFile = (file, max = 1280) => new Promise((resolve) => {
  if (!file) return resolve({ ok: false, error: 'No elegiste ningún archivo.' });
  const read = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
  if (file.type === 'application/pdf') {
    if (file.size > 700 * 1024) return resolve({ ok: false, error: 'El PDF pesa más de 700 KB. Mándalo como foto.' });
    return read(file).then((data) => resolve({ ok: true, data, tipo: 'application/pdf' }), () => resolve({ ok: false, error: 'No pudimos leer el archivo.' }));
  }
  if (!/^image\//.test(file.type)) return resolve({ ok: false, error: 'Sube una foto (JPG o PNG) o un PDF.' });
  read(file).then((src) => {
    const img = new Image();
    img.onload = () => {
      let w = img.naturalWidth, h = img.naturalHeight;
      const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      let q = 0.75, data = c.toDataURL('image/jpeg', q);
      while (data.length > 650000 && q > 0.35) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
      if (data.length > 650000) return resolve({ ok: false, error: 'La foto es demasiado pesada. Tómala de nuevo.' });
      resolve({ ok: true, data, tipo: 'image/jpeg' });
    };
    img.onerror = () => resolve({ ok: false, error: 'No pudimos abrir esa foto. Prueba con otra.' });
    img.src = src;
  }, () => resolve({ ok: false, error: 'No pudimos leer el archivo.' }));
});
// Abre un documento guardado (data URL) en una pestaña nueva.
ANV.openDataUrl = (data) => {
  const [head, b64] = String(data).split(',');
  const type = (head.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  window.open(URL.createObjectURL(new Blob([arr], { type })), '_blank', 'noopener');
};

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
      ANV.cargaContactos().then(emit);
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
  // En iPhone (Safari con almacenamiento particionado) la ventana de Firebase en firebaseapp.com
  // pierde su estado ("missing initial state"). Por eso usamos Google Identity Services: la ventana
  // de Google devuelve el token directo a esta página y luego entramos a Firebase con ese token.
  // Si GIS no está disponible, se usa la ventana emergente de Firebase como antes.
  const gsiId = !useEmulator && cfg && cfg.googleClientId;
  let tokenClient = null, gsiWait = null;
  if (gsiId) {
    const sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
    sc.onload = () => {
      try {
        tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: gsiId, scope: 'openid email profile', prompt: 'select_account',
          callback: (r) => { const w = gsiWait; gsiWait = null; if (w) (r && r.access_token ? w.ok(r.access_token) : w.fail(r && r.error)); },
          error_callback: (e) => { const w = gsiWait; gsiWait = null; if (w) w.fail(e && e.type); }
        });
      } catch (e) { tokenClient = null; }
    };
    document.head.appendChild(sc);
  }
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  // Navegadores dentro de otras apps (Facebook, Instagram, WhatsApp, TikTok…) donde Google no deja entrar.
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|musical_ly|Bytedance|WhatsApp|GSA\//.test(ua) || (isIOS && !/Safari\//.test(ua)) || /; wv\)/.test(ua);
  ANV.needsOutside = () => inApp;
  ANV.outsideUrl = () => (isIOS ? 'x-safari-' + location.href.split('#')[0] : location.href.split('#')[0]);
  const GSI_ERR = { popup_closed: 'Cerraste la ventana de Google antes de terminar.', popup_failed_to_open: 'Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes o entra con tu celular.', access_denied: 'No diste permiso a Google. Inténtalo de nuevo.' };
  ANV.google = async () => {
    try {
      if (auth.currentUser && hasGoogle(auth.currentUser)) { emit(); return { ok: true }; }
      if (inApp) return { ok: false, outside: true, error: 'Este navegador (dentro de otra app) no permite entrar con Google. Ábrelo en ' + (isIOS ? 'Safari' : 'Chrome') + ' o entra con tu celular.' };
      if (tokenClient) {
        // requestAccessToken se llama en el mismo toque del botón, así no se bloquea la ventana.
        const token = await new Promise((ok, fail) => { gsiWait = { ok, fail }; tokenClient.requestAccessToken(); });
        const cred = GoogleAuthProvider.credential(null, token);
        if (auth.currentUser) await linkWithCredential(auth.currentUser, cred);
        else await signInWithCredential(auth, cred);
      } else {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        if (auth.currentUser) await linkWithPopup(auth.currentUser, provider);
        else await signInWithPopup(auth, provider);
      }
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      await loadAccount();
      await syncIdentity();
      emit();
      return { ok: true };
    } catch (e) {
      if (typeof e === 'string' || e === undefined) return { ok: false, error: GSI_ERR[e] || 'No se pudo entrar con Google. Inténtalo de nuevo o entra con tu celular.' };
      return { ok: false, error: ANV.errorText(e) };
    }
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
  const clean = (v, n) => String(v || '').trim().slice(0, n);
  ANV.saveDriver = async ({ nombre, ciudad, vehiculo, placa, color, dni, licenciaCategoria, licenciaVence, soatVence, docs, mujer }) => {
    try {
      const u = auth.currentUser;
      await u.getIdToken(true);
      const ref = doc(db, 'drivers', u.uid);
      const data = {
        ...identity(nombre, ciudad), vehiculo: clean(vehiculo, 60), placa: clean(placa, 10).toUpperCase(), color: clean(color, 20),
        dni: clean(dni, 8), licenciaCategoria, licenciaVence, soatVence, docs: [...docs]
      };
      const guarda = (extra) => (ANV.driver ? updateDoc(ref, { ...data, ...extra, estado: 'En revisión', actualizado: serverTimestamp() })
        : setDoc(ref, { ...data, ...extra, estado: 'En revisión', creado: serverTimestamp(), actualizado: serverTimestamp() }));
      // Si el servidor aún no tiene la regla de conductoras, el registro se guarda igual, sin ese dato.
      if (mujer || (ANV.driver && 'mujer' in ANV.driver)) await guarda({ mujer: !!mujer }).catch((e) => { if (e.code !== 'permission-denied') throw e; return guarda(); });
      else await guarda();
      await loadAccount(); emit();
      return { ok: true };
    } catch (e) { return { ok: false, error: ANV.errorText(e) }; }
  };
  // Conductora mujer: ella lo indica y el administrador lo verifica. Solo con las dos cosas recibe esos pedidos.
  ANV.esConductora = () => !!(ANV.driver && ANV.driver.mujer && ANV.driver.mujerOk);
  ANV.setMujer = (mujer) => updateDoc(doc(db, 'drivers', ANV.user.uid), { mujer, actualizado: serverTimestamp() }).then(() => ({ ok: true }), (e) => ({ ok: false, error: e.code === 'permission-denied' ? 'Esta opción todavía no está activa. Inténtalo más tarde.' : ANV.errorText(e) }));
  // Cada documento va en drivers/{uid}/docs/{clave}, aparte de la ficha, para que la lista del administrador cargue rápido.
  ANV.uploadDriverDoc = async (key, prepared) => {
    try {
      await setDoc(doc(db, 'drivers', ANV.user.uid, 'docs', key), { data: prepared.data, tipo: prepared.tipo, subido: serverTimestamp() });
      return { ok: true };
    } catch (e) { return { ok: false, error: ANV.errorText(e) }; }
  };
  ANV.driverDocs = async (uid) => {
    const out = {};
    (await getDocs(collection(db, 'drivers', uid, 'docs'))).forEach((d) => { out[d.id] = d.data(); });
    return out;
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
  let geoWatch = null, beat = null, lastPos = null, enViaje = false, turno = 0;
  // Con un pasajero esperando o a bordo, la ubicación se publica cada 10 segundos en vez de cada 30.
  ANV.enViaje = (si) => { enViaje = si; };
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
    beat = setInterval(() => { turno++; if (lastPos && (enViaje || turno % 3 === 0)) push(lastPos); }, 10000);
  };
  ANV.goOffline = async () => {
    if (geoWatch != null) navigator.geolocation.clearWatch(geoWatch);
    geoWatch = null; clearInterval(beat); lastPos = null;
    if (ANV.user && ANV.driver && ANV.driver.estado === 'Aprobado') { try { await deleteDoc(doc(db, 'online', ANV.user.uid)); } catch (e) {} }
  };
  ANV.lastPosition = () => lastPos;
  // Última ubicación que publicó un conductor en línea (cada 30 segundos). null si no la publica.
  ANV.watchPos = (uid, cb) => onSnapshot(doc(db, 'online', uid), (s) => { const v = s.data({ serverTimestamps: 'estimate' }); cb(v ? { lat: v.lat, lng: v.lng, hora: v.actualizado ? v.actualizado.toMillis() : 0 } : null); }, () => cb(null));

  // ---------- Viajes ----------
  // Número al azar de 0 a n-1, difícil de adivinar.
  const azar = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const nuevoCodigo = () => String(azar(10000)).padStart(4, '0');
  ANV.requestTrip = async (t) => {
    try {
      const nombre = (ANV.profile && ANV.profile.nombre || '').split(/\s+/)[0] || 'Pasajero';
      // El viaje nace con su código (solo lo ve el pasajero) y su señal de encuentro (la ven los dos).
      const r = doc(collection(db, 'trips'));
      const datos = {
        pasajero: ANV.user.uid, pasajeroNombre: nombre, ciudad: t.ciudad, origen: t.origen, destino: t.destino,
        servicio: t.servicio, precio: t.precio, estado: 'buscando', creado: serverTimestamp(), actualizado: serverTimestamp()
      };
      if (t.soloMujer) datos.soloMujer = true;
      // Viaje gratis: en el mismo paso se descuentan los puntos y el viaje dice cuánto cubre.
      let quedan;
      if (t.gratis) {
        const s = await getDoc(misPuntos()), p = s.exists() ? s.data() : null;
        if (!p || p.puntos < REGLAS.meta) return { ok: false, error: 'Todavía no te alcanzan los puntos para un viaje gratis.' };
        datos.descuento = Math.min(t.precio, REGLAS.cubre); quedan = p.puntos - REGLAS.meta;
      }
      const pedir = (extra) => {
        const b = writeBatch(db);
        if (t.gratis) b.update(misPuntos(), { puntos: quedan, canje: r.id, actualizado: serverTimestamp() });
        b.set(r, { ...datos, ...extra });
        b.set(doc(r, 'privado', 'codigo'), { codigo: nuevoCodigo(), creado: serverTimestamp() });
        b.set(doc(r, 'privado', 'senal'), { animal: azar(12), color: azar(6) });
        return b.commit();
      };
      const sinPermiso = (e) => { if (e.code !== 'permission-denied') throw e; };
      let listo = false;
      // Si acaba de cancelar con un conductor, este pedido no se le ofrece otra vez a él (si el servidor ya tiene esa regla).
      if (t.evita) await pedir({ evita: t.evita }).then(() => { listo = true; }, sinPermiso);
      if (!listo) try { await pedir(); } catch (e) {
        // Si el servidor aún no tiene las reglas del código de viaje, el viaje se pide como antes, sin código ni chat.
        if (t.gratis || t.soloMujer) throw e;
        sinPermiso(e);
        await setDoc(r, datos);
      }
      return { ok: true, id: r.id };
    } catch (e) {
      // Nunca se pide el viaje sin la preferencia a escondidas: la persona decide.
      if (t.soloMujer && ANV.seguridadLista === false) return { ok: false, error: 'Pedir conductora mujer todavía no está activo. Elige otro servicio o quita esa opción para pedir tu viaje.' };
      return { ok: false, error: ANV.errorText(e) };
    }
  };
  // Nadie aceptó todavía: el mismo pedido se abre a todos los conductores.
  ANV.ampliaBusqueda = (id) => updateDoc(doc(db, 'trips', id), { soloMujer: false, actualizado: serverTimestamp() }).then(() => ({ ok: true }), (e) => ({ ok: false, error: ANV.errorText(e) }));
  // Una cancelación propia que el servidor aún no confirma no se avisa: podría rechazarla.
  ANV.watchTrip = (id, cb) => onSnapshot(doc(db, 'trips', id), (s) => { if (s.exists() && !(s.data().estado === 'cancelado' && s.metadata.hasPendingWrites)) cb({ id, ...s.data() }); }, () => {});
  // m = { motivo, detalle }: se guarda aparte, en cancelaciones/{viaje}, y solo lo lee el administrador.
  ANV.cancelTrip = async (id, m) => {
    const fin = { estado: 'cancelado', actualizado: serverTimestamp() }, ref = doc(db, 'trips', id);
    const cancela = async (m) => {
      const anota = (x) => { if (m) x.set(doc(db, 'cancelaciones', id), nota('pasajero', m)); };
      if (!(ANV.puntos && ANV.puntos.canje === id)) { const b = writeBatch(db); b.update(ref, fin); anota(b); return b.commit(); }
      // Era un viaje gratis: los puntos vuelven en el mismo paso.
      return runTransaction(db, async (tx) => {
        const p = (await tx.get(misPuntos())).data();
        tx.update(ref, fin); tx.update(misPuntos(), { puntos: p.puntos + REGLAS.meta, canje: '', actualizado: serverTimestamp() }); anota(tx);
      });
    };
    try {
      // Si el servidor aún no tiene las reglas del motivo, el viaje se cancela igual, sin guardarlo.
      try { await cancela(m); } catch (e) { if (!m || e.code !== 'permission-denied') throw e; await cancela(); }
      return { ok: true };
    } catch (e) {
      console.warn('cancelar', e);
      return { ok: false, error: e.code === 'permission-denied' ? 'Este viaje ya no se puede cancelar.' : 'No se pudo cancelar. Revisa tu internet e inténtalo otra vez.' };
    }
  };
  const nota = (por, m) => ({ por, uid: ANV.user.uid, motivo: m.motivo, ...(m.detalle ? { detalle: m.detalle } : {}), creado: serverTimestamp() });
  // El conductor cancela antes de iniciar. El pasajero se entera al momento y puede pedir otro.
  ANV.driverCancelTrip = async (id, m) => {
    try {
      const b = writeBatch(db);
      b.update(doc(db, 'trips', id), { estado: 'cancelado', canceladoPor: 'conductor', actualizado: serverTimestamp() });
      b.set(doc(db, 'cancelaciones', id), nota('conductor', m));
      await b.commit();
      return { ok: true };
    } catch (e) { return { ok: false, error: e.code === 'permission-denied' ? 'No se pudo cancelar el viaje. Pídele a tu pasajero que lo cancele desde su app.' : 'No se pudo cancelar. Revisa tu internet e inténtalo otra vez.' }; }
  };
  // El conductor canceló un viaje gratis: el pasajero recupera sus puntos.
  ANV.recuperaPuntos = (id) => runTransaction(db, async (tx) => {
    const p = (await tx.get(misPuntos())).data();
    if (p && p.canje === id) tx.update(misPuntos(), { puntos: p.puntos + REGLAS.meta, canje: '', actualizado: serverTimestamp() });
  }).catch((e) => console.warn('puntos', e));
  // Mis viajes (historial real): como pasajero o como conductor, del más nuevo al más antiguo.
  ANV.myTrips = async (rol = 'pasajero') => {
    if (!ANV.user) return [];
    try {
      const qs = await getDocs(query(collection(db, 'trips'), where(rol === 'conductor' ? 'conductor' : 'pasajero', '==', ANV.user.uid), limit(100)));
      const l = []; qs.forEach((d) => l.push({ id: d.id, ...d.data() }));
      return l.sort((a, b) => (b.creado?.toMillis?.() || 0) - (a.creado?.toMillis?.() || 0));
    } catch (e) { return []; }
  };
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
  // Viaje sin terminar, para retomarlo si la app se cerró (por ejemplo, al ir a WhatsApp o a la cámara).
  ANV.activeTrip = async (rol) => {
    const max = { buscando: 15 * 60000, aceptado: 3 * 3600000, en_curso: 12 * 3600000 };
    return (await ANV.myTrips(rol)).find((t) => max[t.estado] && Date.now() - (t.actualizado?.toMillis?.() || 0) < max[t.estado]) || null;
  };

  // ---------- Seguridad: contactos de confianza y alertas SOS ----------
  // seguridadLista: null = aún no se sabe, false = el servidor todavía no tiene estas reglas.
  ANV.seguridadLista = null; ANV.contactos = [];
  ANV.cargaContactos = async () => {
    const uid = ANV.user && ANV.user.uid; if (!uid) { ANV.contactos = []; ANV.seguridadLista = null; return; }
    let l = [];
    try { l = JSON.parse(localStorage.getItem('anv-contactos-' + uid)) || []; } catch (e) {}
    try { const s = await getDoc(doc(db, 'contactos', uid)); ANV.seguridadLista = true; if (s.exists()) l = s.data().lista; } catch (e) { if (e.code === 'permission-denied') ANV.seguridadLista = false; }
    if (ANV.user && ANV.user.uid === uid) ANV.contactos = l;
  };
  // Quedan en este celular (para avisarles aunque falle el servidor) y en la cuenta (para que ANAVRIN pueda llamarlos).
  ANV.guardaContactos = async (lista) => {
    const uid = ANV.user.uid;
    ANV.contactos = lista; try { localStorage.setItem('anv-contactos-' + uid, JSON.stringify(lista)); } catch (e) {}
    try { await setDoc(doc(db, 'contactos', uid), { lista, actualizado: serverTimestamp() }); return { ok: true }; } catch (e) { return { ok: false }; }
  };
  // Devuelve el id enseguida y "listo", que se cumple solo cuando el servidor confirma que la guardó.
  ANV.nuevaAlerta = (viaje, d) => {
    const r = doc(collection(db, 'alertas'));
    const envia = () => setDoc(r, { ...d, uid: ANV.user.uid, viaje, estado: 'abierta', creado: serverTimestamp(), actualizado: serverTimestamp() });
    return { id: r.id, listo: envia().then(() => ({ ok: true }), (e) => ({ ok: false, code: e.code })) };
  };
  ANV.actualizaAlerta = (id, d) => updateDoc(doc(db, 'alertas', id), { ...d, actualizado: serverTimestamp() }).then(() => true, () => false);
  ANV.alertaBien = (id) => ANV.actualizaAlerta(id, { bien: serverTimestamp() });
  ANV.miraAlerta = (id, cb) => onSnapshot(doc(db, 'alertas', id), (s) => { if (s.exists() && !s.metadata.hasPendingWrites) cb({ id, ...s.data() }); }, () => {});
  // Alerta sin cerrar de este viaje, para retomarla si la app se cerró.
  ANV.alertaDe = async (viaje) => {
    try {
      const l = []; (await getDocs(query(collection(db, 'alertas'), where('uid', '==', ANV.user.uid), where('viaje', '==', viaje)))).forEach((d) => l.push({ id: d.id, ...d.data() }));
      return l.find((a) => a.estado !== 'cerrada') || null;
    } catch (e) { return null; }
  };

  // ---------- Compartir el viaje en vivo (seguir.html) ----------
  // El enlace lleva un id imposible de adivinar. Solo muestra este viaje y deja de abrir cuando vence.
  const enHoras = (h) => Timestamp.fromMillis(Date.now() + h * 3600000);
  ANV.nuevoSeguimiento = () => doc(collection(db, 'seguimiento')).id;
  ANV.guardaSeguimiento = (id, d, horas = 2) => setDoc(doc(db, 'seguimiento', id), { ...d, uid: ANV.user.uid, vence: enHoras(horas), actualizado: serverTimestamp() }).then(() => true, () => false);
  ANV.borraSeguimiento = (id) => deleteDoc(doc(db, 'seguimiento', id)).then(() => true, () => false);

  // ---------- Foto del conductor y de su auto, y comentarios sobre el auto ----------
  // El conductor elige mostrarlas. Se copian achicadas dentro del viaje: el pasajero nunca lee sus documentos.
  const achica = (src, max) => new Promise((ok) => {
    const i = new Image(); i.onerror = () => ok('');
    i.onload = () => { const k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.72)); };
    i.src = src;
  });
  ANV.muestraConductor = async (id, conFotos) => {
    try {
      const d = { color: (ANV.driver && ANV.driver.color) || '' };
      if (conFotos) for (const [k, de, max] of [['foto', 'perfil', 320], ['auto', 'autoLado', 480]]) {
        const s = await getDoc(doc(db, 'drivers', ANV.user.uid, 'docs', de)), v = s.exists() && s.data();
        const f = v && v.tipo === 'image/jpeg' ? await achica(v.data, max) : ''; if (f) d[k] = f;
      }
      await setDoc(doc(db, 'trips', id, 'privado', 'conductor'), d);
    } catch (e) { console.warn('ficha del conductor', e); }
  };
  ANV.watchConductor = (id, cb) => onSnapshot(doc(db, 'trips', id, 'privado', 'conductor'), (s) => cb(s.exists() ? s.data() : {}), () => cb({}));
  ANV.comentaAuto = (t, d) => setDoc(doc(db, 'comentariosAuto', t.id), { ...d, conductor: t.conductor, creado: serverTimestamp() })
    .then(() => ({ ok: true }), (e) => ({ ok: false, error: e.code === 'permission-denied' ? 'No se pudo guardar: los comentarios todavía no están activos en este viaje.' : 'No se pudo enviar. Revisa tu internet e inténtalo otra vez.' }));

  // ---------- Juego y puntos ----------
  function misPuntos() { return doc(db, 'puntos', ANV.user.uid); }
  const juego = (id) => doc(db, 'trips', id, 'privado', 'juego');
  const SIN_JUGAR = { n: 0, ok: 0 };
  // cb recibe null mientras el servidor no tenga las reglas del juego: entonces la app no lo muestra.
  ANV.puntos = null;
  ANV.watchPuntos = (cb) => {
    let revisado = false;
    return onSnapshot(misPuntos(), (s) => {
      ANV.puntos = s.exists() ? s.data({ serverTimestamps: 'estimate' }) : { puntos: 0, ganados: 0, hoy: 0, dia: 0, canje: '' };
      cb(ANV.puntos);
      // Un viaje gratis que nadie tomó y quedó abierto: se cancela y devuelve los puntos.
      if (!revisado && ANV.puntos.canje) {
        revisado = true;
        getDoc(doc(db, 'trips', ANV.puntos.canje)).then((d) => {
          const v = d.data(), max = v && { buscando: 15 * 60000, aceptado: 3 * 3600000 }[v.estado];
          if (max && Date.now() - v.actualizado.toMillis() > max) ANV.cancelTrip(d.id);
          else if (v && v.estado === 'cancelado') ANV.recuperaPuntos(d.id);
        }).catch(() => {});
      }
    }, () => { ANV.puntos = null; cb(null); });
  };
  let desfase = 0; // diferencia entre el reloj del celular y el del servidor
  ANV.watchJuego = (id, cb) => onSnapshot(juego(id), (s) => cb(s.exists() ? s.data() : SIN_JUGAR), () => {});
  ANV.juegoDe = async (id) => { try { const s = await getDoc(juego(id)); return s.exists() ? s.data() : SIN_JUGAR; } catch (e) { return null; } };
  // Guarda una respuesta. Con cada quinto acierto suma los puntos en el mismo paso, hasta el tope del día.
  ANV.responder = async (id, bien) => {
    let gano = 0;
    const paso = () => runTransaction(db, async (tx) => {
      gano = 0;
      const [a, b] = [await tx.get(juego(id)), await tx.get(misPuntos())];
      const j = a.exists() ? a.data() : SIN_JUGAR, p = b.exists() ? b.data() : { puntos: 0, ganados: 0, hoy: 0, dia: 0 };
      const ok = j.ok + (bien ? 1 : 0), dia = Math.floor((Date.now() + desfase - 18000000) / 86400000), hoy = p.dia === dia ? p.hoy : 0;
      tx.set(juego(id), { n: j.n + 1, ok, actualizado: serverTimestamp() });
      if (bien && ok % REGLAS.cada === 0 && hoy + REGLAS.gana <= REGLAS.alDia) {
        gano = REGLAS.gana;
        const d = { puntos: p.puntos + gano, ganados: p.ganados + gano, dia, hoy: hoy + gano, viaje: id, actualizado: serverTimestamp() };
        if (b.exists()) tx.update(misPuntos(), d); else tx.set(misPuntos(), { ...d, canje: '' });
      }
    });
    try {
      try { await paso(); } catch (e) {
        // Reloj del celular mal puesto o respuestas muy seguidas: se corrige con la hora del servidor y se repite una vez.
        if (e.code !== 'permission-denied') throw e;
        await new Promise((r) => setTimeout(r, 3400)); await paso();
      }
      const s = await getDoc(juego(id)); if (s.exists() && s.data().actualizado) desfase = s.data().actualizado.toMillis() - Date.now();
      return { ok: true, gano };
    } catch (e) { return { ok: false, gano: 0, error: e.code === 'permission-denied' ? 'El viaje terminó: esta respuesta no contó.' : 'Sin conexión: esta respuesta no contó.' }; }
  };

  // ---------- Código de viaje y señal de encuentro ----------
  const priv = (id, k) => doc(db, 'trips', id, 'privado', k);
  const dataOf = (s) => (s.exists() ? s.data() : null);
  ANV.watchCode = (id, cb) => onSnapshot(priv(id, 'codigo'), (s) => cb((dataOf(s) || {}).codigo || ''), () => cb(''));
  ANV.tripSignal = async (id) => { try { return dataOf(await getDoc(priv(id, 'senal'))); } catch (e) { return null; } };
  ANV.newCode = async (id) => {
    try {
      const b = writeBatch(db);
      b.set(priv(id, 'codigo'), { codigo: nuevoCodigo(), creado: serverTimestamp() });
      b.update(doc(db, 'trips', id), { intentos: 0, codigoProbado: '', actualizado: serverTimestamp() });
      await b.commit();
      return { ok: true };
    } catch (e) { return { ok: false, error: ANV.errorText(e) }; }
  };
  ANV.arrived = (id) => updateDoc(doc(db, 'trips', id), { llego: true, actualizado: serverTimestamp() }).then(() => ({ ok: true }), (e) => ({ ok: false, error: ANV.errorText(e) }));
  // El conductor escribe el código: primero queda contado el intento y luego el servidor decide si inicia el viaje.
  ANV.startTrip = async (trip, codigo) => {
    const ref = doc(db, 'trips', trip.id), n = (trip.intentos || 0) + 1;
    if (n > 5) return { ok: false, locked: true };
    try {
      await updateDoc(ref, { intentos: n, codigoProbado: codigo, actualizado: serverTimestamp() });
    } catch (e) { return { ok: false, error: 'No se pudo comprobar el código. Revisa tu internet e inténtalo otra vez.' }; }
    try {
      await updateDoc(ref, { estado: 'en_curso', actualizado: serverTimestamp() });
      return { ok: true };
    } catch (e) {
      if (e && e.code !== 'permission-denied') return { ok: false, error: 'No se pudo iniciar el viaje. Revisa tu internet e inténtalo otra vez.' };
      return n >= 5 ? { ok: false, locked: true } : { ok: false, error: 'Código incorrecto. Te quedan ' + (5 - n) + (n === 4 ? ' intento.' : ' intentos.') };
    }
  };

  // ---------- WhatsApp del conductor (solo si él lo acepta) ----------
  ANV.shareWhatsapp = async (id, on) => {
    const guardar = () => (on ? setDoc(priv(id, 'contacto'), { whatsapp: ANV.phone() }) : deleteDoc(priv(id, 'contacto')));
    try {
      // Si la sesión es de antes de vincular el celular, el servidor aún no lo reconoce: se renueva y se repite una vez.
      await guardar().catch(async (e) => { if (e.code !== 'permission-denied') throw e; await auth.currentUser.getIdToken(true); await guardar(); });
    } catch (e) { console.warn('whatsapp', e); }
  };
  ANV.watchContact = (id, cb) => onSnapshot(priv(id, 'contacto'), (s) => cb((dataOf(s) || {}).whatsapp || ''), () => cb(''));

  // ---------- Chat del viaje ----------
  const tms = (t) => (t && t.toMillis ? t.toMillis() : 0);
  ANV.watchMessages = (id, cb) => onSnapshot(query(collection(db, 'trips', id, 'mensajes')), { includeMetadataChanges: true }, (qs) => {
    const l = [];
    qs.forEach((d) => { const v = d.data({ serverTimestamps: 'estimate' }); l.push({ ...v, id: d.id, mio: v.de === ANV.user?.uid, hora: tms(v.creado), enviando: d.metadata.hasPendingWrites }); });
    cb(l.sort((a, b) => a.hora - b.hora));
  }, (e) => console.warn('chat', e));
  ANV.sendMessage = async (id, m) => {
    try { await addDoc(collection(db, 'trips', id, 'mensajes'), { ...m, de: ANV.user.uid, creado: serverTimestamp() }); return { ok: true }; }
    catch (e) { return { ok: false, error: e && e.code === 'permission-denied' ? 'El viaje terminó y el chat ya se cerró.' : 'No se pudo enviar. Inténtalo otra vez.' }; }
  };
  // ---------- Llamadas: aquí solo se avisa y se acuerda la conexión; la voz va directa entre los celulares ----------
  const call = (id, c) => doc(db, 'trips', id, 'llamadas', c);
  ANV.watchCalls = (id, cb) => onSnapshot(collection(db, 'trips', id, 'llamadas'), (qs) => {
    const l = [];
    qs.forEach((d) => { const v = d.data({ serverTimestamps: 'estimate' }); l.push({ ...v, id: d.id, mio: v.de === ANV.user?.uid, hora: tms(v.creado), dur: v.contestado && v.terminado ? Math.max(0, (tms(v.terminado) - tms(v.contestado)) / 1000) : 0 }); });
    cb(l.sort((a, b) => a.hora - b.hora));
  }, (e) => console.warn('llamadas', e));
  ANV.newCall = async (id, oferta) => {
    try { const r = await addDoc(collection(db, 'trips', id, 'llamadas'), { de: ANV.user.uid, estado: 'sonando', oferta, creado: serverTimestamp() }); return { ok: true, id: r.id }; }
    catch (e) { return { ok: false, error: e && e.code === 'permission-denied' ? 'Las llamadas no están disponibles en este viaje. Usa el chat.' : 'No se pudo llamar. Revisa tu internet.' }; }
  };
  ANV.answerCall = (id, c, respuesta) => updateDoc(call(id, c), { estado: 'en_curso', respuesta, contestado: serverTimestamp() }).then(() => ({ ok: true }), () => ({ ok: false }));
  ANV.endCall = (id, c, motivo) => updateDoc(call(id, c), { estado: 'fin', motivo, terminado: serverTimestamp() }).catch(() => {});

  // campos: recibido, leido, escribiendo
  ANV.markChat = (id, campos) => setDoc(doc(db, 'trips', id, 'chat', ANV.user.uid), Object.fromEntries(campos.map((c) => [c, serverTimestamp()])), { merge: true }).catch(() => {});
  ANV.watchPeer = (id, uid, cb) => onSnapshot(doc(db, 'trips', id, 'chat', uid), (s) => { const v = s.data({ serverTimestamps: 'estimate' }) || {}; cb({ recibido: tms(v.recibido), leido: tms(v.leido), escribiendo: tms(v.escribiendo) }); }, () => {});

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
    ds.forEach((d) => { const v = d.data(); rows.push({ id: d.id, tipo: 'Conductor', nombre: v.nombre, celular: v.celular, google: v.google, email: v.email || '', ciudad: v.ciudad, fecha: iso(v.creado), estado: v.estado, vehiculo: v.vehiculo + ' · ' + v.placa + (v.color ? ' · ' + v.color : ''),
      ficha: { dni: v.dni || '', licenciaCategoria: v.licenciaCategoria || '', licenciaVence: v.licenciaVence || '', soatVence: v.soatVence || '', docs: v.docs || [], mujer: !!v.mujer, mujerOk: !!v.mujerOk } }); });
    rows.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return rows;
  };
  // Viajes gratis terminados: lo que ANAVRIN le debe a cada conductor.
  ANV.freeTrips = async () => {
    const l = []; (await getDocs(query(collection(db, 'trips'), where('descuento', '>', 0)))).forEach((d) => l.push({ id: d.id, ...d.data() }));
    return l.filter((t) => t.estado === 'terminado').sort((a, b) => (a.descuentoPagado ? 1 : 0) - (b.descuentoPagado ? 1 : 0) || b.actualizado.toMillis() - a.actualizado.toMillis());
  };
  // Las últimas cancelaciones con su motivo y los datos del viaje.
  ANV.cancellations = async () => {
    const l = []; (await getDocs(query(collection(db, 'cancelaciones'), orderBy('creado', 'desc'), limit(50)))).forEach((d) => l.push({ id: d.id, ...d.data() }));
    return Promise.all(l.map(async (c) => { const t = await getDoc(doc(db, 'trips', c.id)); return { ...c, viaje: t.exists() ? t.data() : null }; }));
  };
  // Comentarios sobre los autos, juntos por conductor.
  ANV.carComments = async () => {
    const g = {};
    (await getDocs(query(collection(db, 'comentariosAuto'), orderBy('creado', 'desc'), limit(200)))).forEach((s) => {
      const c = s.data(), x = g[c.conductor] = g[c.conductor] || { conductor: c.conductor, n: 0, textos: [], si: {}, no: {} };
      x.n++; ['general', 'limpieza', 'olor', 'temperatura'].forEach((k) => { if (k in c) { const y = c[k] ? x.si : x.no; y[k] = (y[k] || 0) + 1; } });
      if (c.texto && x.textos.length < 3) x.textos.push(c.texto);
    });
    return Object.values(g);
  };
  // Alertas SOS en vivo, de la más nueva a la más antigua, con los datos del viaje, las dos personas y los contactos.
  ANV.watchAlertas = (cb) => {
    const datos = {}; // una sola lectura por alerta
    const lee = (...ruta) => getDoc(doc(db, ...ruta)).then((s) => (s.exists() ? s.data() : null), () => null);
    const busca = async (a) => {
      const viaje = await lee('trips', a.viaje);
      const [pasajero, conductor, contactos] = await Promise.all([lee('users', a.uid), viaje && viaje.conductor ? lee('drivers', viaje.conductor) : null, lee('contactos', a.uid)]);
      return { trip: viaje, pasajero, conductor, contactos: (contactos && contactos.lista) || [] };
    };
    let turno = 0;
    return onSnapshot(query(collection(db, 'alertas'), orderBy('creado', 'desc'), limit(30)), async (qs) => {
      const yo = ++turno, l = []; qs.forEach((d) => l.push({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }));
      const r = await Promise.all(l.map(async (a) => ({ ...a, ...(await (datos[a.id] = datos[a.id] || busca(a))) })));
      if (yo === turno) cb(r);
    }, (e) => cb(null, e));
  };
  ANV.atiendeAlerta = (id, estado) => updateDoc(doc(db, 'alertas', id), { estado, [estado]: serverTimestamp(), atendio: ANV.user.uid }).then(() => ({ ok: true }), (e) => ({ ok: false, error: ANV.errorText(e) }));
  ANV.setMujerOk = (uid, mujerOk) => updateDoc(doc(db, 'drivers', uid), { mujerOk }).then(() => ({ ok: true }), (e) => ({ ok: false, error: ANV.errorText(e) }));
  ANV.payFreeTrip = (id) => updateDoc(doc(db, 'trips', id), { descuentoPagado: true }).then(() => ({ ok: true }), (e) => ({ ok: false, error: ANV.errorText(e) }));
  ANV.setDriverEstado = (uid, estado) => updateDoc(doc(db, 'drivers', uid), { estado, revisado: serverTimestamp(), revisadoPor: ANV.user.uid })
    .then(() => ({ ok: true }), (e) => ({ ok: false, error: ANV.errorText(e) }));

  conDemo(ANV); // al final: envuelve las funciones ya definidas
}
