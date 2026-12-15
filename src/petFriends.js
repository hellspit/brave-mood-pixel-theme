// Friendships between pets: points per pair, earned by spending time together and kept between tabs.
const STORAGE_KEY = 'petFriendships';
const FRIENDS_AT = 6;
const BEST_AT = 16;

export const LEVELS = ['Getting to know', 'Friends', 'Best friends'];

export const pairKey = (a, b) => [a, b].sort().join('+');

const hasChromeStorage = () => typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

function levelOf(points) {
  return points >= BEST_AT ? 2 : points >= FRIENDS_AT ? 1 : 0;
}

// Keep only sensible numbers, whatever is in storage
function clean(data) {
  const out = {};
  Object.entries(data && typeof data === 'object' ? data : {}).forEach(([k, v]) => {
    if (Number.isFinite(v) && v > 0) out[k] = v;
  });
  return out;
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
    return {};
  }
}

async function write(data) {
  if (hasChromeStorage()) {
    await new Promise((resolve) => {
      chrome.storage.local.set({ [STORAGE_KEY]: data }, resolve);
    });
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore localStorage failures in restricted contexts
  }
}

export class Friendships {
  constructor() {
    this.data = {};
    this.saved = false; // in memory only until load() is called
    this.onChange = null;
  }

  async load() {
    this.saved = true;
    this.replace(await read());
    if (hasChromeStorage() && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && changes[STORAGE_KEY]) this.replace(clean(changes[STORAGE_KEY].newValue));
      });
    }
  }

  replace(data) {
    this.data = data;
    if (this.onChange) this.onChange();
  }

  points(a, b) {
    return this.data[pairKey(a, b)] || 0;
  }

  level(a, b) {
    return levelOf(this.points(a, b));
  }

  // Adds points. Returns the new level when the pair just moved up, otherwise 0
  add(a, b, points) {
    const key = pairKey(a, b);
    const before = levelOf(this.data[key] || 0);
    this.data = { ...this.data, [key]: (this.data[key] || 0) + points };
    if (this.onChange) this.onChange();
    if (this.saved) {
      // Add to what's stored, one tab at a time, so two open tabs never undo each other
      navigator.locks.request(STORAGE_KEY, async () => {
        const stored = await read();
        stored[key] = (stored[key] || 0) + points;
        await write(stored);
      });
    }
    const now = levelOf(this.data[key]);
    return now > before ? now : 0;
  }

  // Pairs among these pets that have met, closest first
  list(kinds) {
    const out = [];
    kinds.forEach((a, i) => {
      kinds.slice(i + 1).forEach((b) => {
        const points = this.points(a, b);
        if (points) out.push({ a, b, points, level: levelOf(points) });
      });
    });
    return out.sort((x, y) => y.points - x.points);
  }
}
