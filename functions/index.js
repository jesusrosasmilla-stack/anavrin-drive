// Cloud Functions de ANAVRIN DRIVE.
// - Contadores reales por ciudad y del Perú (stats/{ciudad}, stats/peru).
// - Perfil público mínimo de cada persona (public/{uid}): primer nombre, auto y estrellas.
// - Promedio de calificaciones en ambos sentidos.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { setGlobalOptions } from 'firebase-functions/v2';
import { onDocumentWritten, onDocumentCreated } from 'firebase-functions/v2/firestore';

initializeApp();
const db = getFirestore();

// Santiago de Chile es la región de Google más cercana al Perú. Debe coincidir con la de Firestore.
setGlobalOptions({ region: process.env.ANAVRIN_REGION || 'southamerica-west1', maxInstances: 10 });

export function shortName(nombre) {
  const parts = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Usuario';
  return parts.length > 1 ? parts[0] + ' ' + parts[1][0].toUpperCase() + '.' : parts[0];
}

// Suma o resta en stats/{ciudad} y stats/peru.
function bump(batch, ciudad, field, delta) {
  if (!delta) return;
  const inc = FieldValue.increment(delta);
  batch.set(db.doc('stats/peru'), { [field]: inc }, { merge: true });
  if (ciudad) batch.set(db.doc('stats/' + ciudad), { [field]: inc, ciudad }, { merge: true });
}

export const onUserWrite = onDocumentWritten('users/{uid}', async (event) => {
  const before = event.data.before.exists ? event.data.before.data() : null;
  const after = event.data.after.exists ? event.data.after.data() : null;
  const batch = db.batch();
  if (!before && after) bump(batch, after.ciudad, 'pasajeros', 1);
  else if (before && !after) bump(batch, before.ciudad, 'pasajeros', -1);
  else if (before && after && before.ciudad !== after.ciudad) {
    bump(batch, before.ciudad, 'pasajeros', -1);
    bump(batch, after.ciudad, 'pasajeros', 1);
  }
  if (after) batch.set(db.doc('public/' + event.params.uid), { nombre: shortName(after.nombre) }, { merge: true });
  await batch.commit();
});

export const onDriverWrite = onDocumentWritten('drivers/{uid}', async (event) => {
  const before = event.data.before.exists ? event.data.before.data() : null;
  const after = event.data.after.exists ? event.data.after.data() : null;
  const wasOk = before && before.estado === 'Aprobado';
  const isOk = after && after.estado === 'Aprobado';
  const batch = db.batch();
  // Solo cuentan los conductores aprobados.
  if (wasOk && !isOk) bump(batch, before.ciudad, 'conductores', -1);
  if (!wasOk && isOk) bump(batch, after.ciudad, 'conductores', 1);
  if (wasOk && isOk && before.ciudad !== after.ciudad) {
    bump(batch, before.ciudad, 'conductores', -1);
    bump(batch, after.ciudad, 'conductores', 1);
  }
  const uid = event.params.uid;
  if (after) {
    batch.set(db.doc('public/' + uid), { nombre: shortName(after.nombre), vehiculo: after.vehiculo, placa: after.placa }, { merge: true });
  }
  // Si deja de estar aprobado, sale del mapa.
  if (!isOk) batch.delete(db.doc('online/' + uid));
  await batch.commit();
});

export const onRatingCreated = onDocumentCreated('trips/{tripId}/ratings/{raterId}', async (event) => {
  const r = event.data && event.data.data();
  if (!r || !r.para) return;
  const field = r.rol === 'pasajero' ? 'comoConductor' : 'comoPasajero';
  const ref = db.doc('public/' + r.para);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const cur = (snap.exists && snap.get(field)) || { suma: 0, total: 0 };
    const suma = cur.suma + r.estrellas, total = cur.total + 1;
    tx.set(ref, { [field]: { suma, total, promedio: Math.round((suma / total) * 100) / 100 } }, { merge: true });
  });
});
