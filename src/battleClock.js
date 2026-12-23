// Remembers when the last battle was and who fought, for all tabs together
const STORAGE_KEY = 'petBattle';
export const EVERY_MS = 30 * 60 * 1000;

const hasChromeStorage = () => typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

const clean = (d) => ({ at: Number.isFinite(d?.at) ? d.at : 0, match: typeof d?.match === 'string' ? d.match : null });

async function read() {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      chrome.storage.local.get([STORAGE_KEY], (r) => resolve(clean(r[STORAGE_KEY])));
    });
  }
  try {
    return clean(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return clean(null);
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

// Is it time for the next battle? True in one tab only: whoever asks first gets it. The very first
// time it only starts counting
export function claimBattle(now = Date.now()) {
  return navigator.locks.request(STORAGE_KEY, async () => {
    const last = await read();
    const due = last.at > 0 && now - last.at >= EVERY_MS;
    if (due || !last.at || last.at > now) await write({ ...last, at: now });
    return due;
  });
}

// A battle has started: the next one is half an hour from now
export const battleStarted = (match, now = Date.now()) => navigator.locks.request(STORAGE_KEY, () => write({ at: now, match }));

export const lastMatch = async () => (await read()).match;
