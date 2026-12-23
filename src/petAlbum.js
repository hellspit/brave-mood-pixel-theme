// The pets' photo album: small pictures of funny moments, kept on this computer only.
const STORAGE_KEY = 'petAlbum';
export const ROOM = 36; // photos; the oldest ones nobody kept make room for new ones
const PAUSE_MS = 45 * 1000; // between two photos
const AGAIN_MS = 3 * 60 * 60 * 1000; // before the same moment with the same pets is news again
const WIDTH = 480;

const hasChromeStorage = () => typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

// Keep only photos that make sense, whatever is in storage
function clean(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((p) => p && typeof p.id === 'string' && typeof p.label === 'string' && Array.isArray(p.kinds) && Number.isFinite(p.at) && /^data:image\/(webp|png|jpeg);base64,/.test(p.src));
}

async function read() {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      chrome.storage.local.get([STORAGE_KEY], (r) => resolve(clean(r[STORAGE_KEY])));
    });
  }
  try {
    return clean(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return [];
  }
}

// Resolves to false when it did not fit
async function write(list) {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [STORAGE_KEY]: list }, () => resolve(!chrome.runtime.lastError));
    });
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

// New photos first. When it is full the oldest ones that were not kept go
export function makeRoom(list, room = ROOM) {
  const out = [...list].sort((a, b) => b.at - a.at);
  for (let i = out.length - 1; i >= 0 && out.length > room; i--) if (!out[i].kept) out.splice(i, 1);
  return out.slice(0, room);
}

// Would a photo of this moment add anything?
export function worthIt(list, { label, kinds }, now) {
  const who = [...kinds].sort().join();
  return list.every((p) => now - p.at > PAUSE_MS && (p.label !== label || now - p.at > AGAIN_MS || [...p.kinds].sort().join() !== who));
}

// The part of the page inside `box` (screen px) from the canvases, first one at the back
export function takePicture(layers, box) {
  const canvas = document.createElement('canvas');
  const k = Math.min(1, WIDTH / box.w);
  canvas.width = Math.round(box.w * k);
  canvas.height = Math.round(box.h * k);
  const ctx = canvas.getContext('2d');
  layers.forEach((layer) => {
    const r = layer.getBoundingClientRect();
    const sx = layer.width / r.width;
    const sy = layer.height / r.height;
    ctx.imageSmoothingEnabled = sx > 1 || k < 1;
    ctx.drawImage(layer, (box.x - r.left) * sx, (box.y - r.top) * sy, box.w * sx, box.h * sy, 0, 0, canvas.width, canvas.height);
  });
  return canvas.toDataURL('image/webp', 0.86);
}

export class Album {
  constructor() {
    this.photos = [];
    this.onChange = null;
  }

  async load() {
    this.replace(await read());
    if (hasChromeStorage() && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && changes[STORAGE_KEY]) this.replace(clean(changes[STORAGE_KEY].newValue));
      });
    }
  }

  replace(list) {
    this.photos = list;
    if (this.onChange) this.onChange();
  }

  // Change what is stored, one tab at a time, so two open tabs never undo each other
  change(edit) {
    return navigator.locks.request(STORAGE_KEY, async () => {
      const next = edit(await read());
      if (next && (await write(next))) this.replace(next);
    });
  }

  wants(moment) {
    return worthIt(this.photos, moment, Date.now());
  }

  add({ label, kinds, src }) {
    const photo = { id: crypto.randomUUID(), at: Date.now(), label, kinds, src, kept: false };
    return this.change((list) => (worthIt(list, photo, photo.at) ? makeRoom([photo, ...list]) : null));
  }

  keep(id, kept) {
    return this.change((list) => list.map((p) => (p.id === id ? { ...p, kept } : p)));
  }

  remove(id) {
    return this.change((list) => list.filter((p) => p.id !== id));
  }
}
