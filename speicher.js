// Lokale Datenbank auf dem Tablet (IndexedDB). Eigener Name, weil Kunden- und Presso-App unter derselben Adresse laufen.
const LAEDEN = ['meta', 'inventuren', 'artikel'];
let db;
export const oeffneDb = () => new Promise((ok, fehler) => {
  const r = indexedDB.open('sonnencenter-inventur', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('meta'); ['inventuren', 'artikel'].forEach(l => r.result.createObjectStore(l, { keyPath: 'id' })); };
  r.onsuccess = () => { db = r.result; ok(); };
  r.onerror = () => fehler(r.error);
});
const warte = r => new Promise((ok, f) => { r.onsuccess = () => ok(r.result); r.onerror = () => f(r.error); });
export const meta = k => warte(db.transaction('meta').objectStore('meta').get(k));
export const alle = l => warte(db.transaction(l).objectStore(l).getAll());
// Ganz oder gar nicht; „strict“ heißt: erst fertig, wenn es wirklich auf dem Speicher steht
export const schreibe = fn => new Promise((ok, f) => {
  const t = db.transaction(LAEDEN, 'readwrite', { durability: 'strict' });
  t.oncomplete = () => ok(); t.onerror = () => f(t.error); t.onabort = () => f(t.error || new Error('abgebrochen'));
  fn(Object.fromEntries(LAEDEN.map(l => [l, t.objectStore(l)])));
});
