// photos.js — voortgangsfoto's. Ze blijven alleen op je telefoon staan.
// Foto's zijn te groot voor localStorage, daarom gebruiken we IndexedDB
// (een database in de browser). Elke foto wordt eerst verkleind (max. 1280 px).
import { today } from './storage.js';

const DB = 'gymapp-photos';
const STORE = 'photos';
const MAX = 1280;

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const result = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(result?.result ?? result); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
}

/** Alle foto's, oudste eerst: [{ id, date, blob }] */
export async function listPhotos() {
  const all = await tx('readonly', (s) => s.getAll());
  return all.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

export function deletePhoto(id) {
  return tx('readwrite', (s) => { s.delete(id); });
}

export function clearPhotos() {
  return tx('readwrite', (s) => { s.clear(); }).catch(() => {});
}

export function setPhotoDate(photo, date) {
  return tx('readwrite', (s) => { s.put({ ...photo, date }); });
}

// Verklein de foto en sla op als JPEG
async function shrink(file) {
  let src;
  try {
    src = await createImageBitmap(file); // houdt rekening met de draaiing van de foto
  } catch {
    src = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Deze foto kan niet gelezen worden'));
      img.src = URL.createObjectURL(file);
    });
  }
  const w0 = src.width || src.naturalWidth;
  const h0 = src.height || src.naturalHeight;
  const scale = Math.min(1, MAX / Math.max(w0, h0));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w0 * scale);
  canvas.height = Math.round(h0 * scale);
  canvas.getContext('2d').drawImage(src, 0, 0, canvas.width, canvas.height);
  src.close?.();
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
}

export async function addPhoto(file, date = today()) {
  const blob = await shrink(file);
  const photo = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date, blob };
  await tx('readwrite', (s) => { s.put(photo); });
  return photo;
}
