export const DEFAULT_SETTINGS = {
  mood: 'calm',
  dayOverride: 'auto', // 'auto' or 0..6 (0 = Sunday .. 6 = Saturday)
  specialId: null,     // null or 1..100 from the environment set
  worldId: null,       // null or 51..210 from Places & Worlds (160)
  customSites: [],     // optional user-added quick links [{ title, url }]
  speed: 1,            // animation speed multiplier: 0 (paused) .. 3
  clock: true,         // show pixel clock & greeting on New Tab
  clock24h: false,     // 24-hour clock instead of 12-hour
  clockSize: 'm',      // clock pixel size: 's' | 'm' | 'l' | 'xl'
  rotate: 'off',       // auto-rotate scenes: 'off' | 'newtab' | 'minute' | 'hourly' | 'daily'
  rotatePool: 'all',   // rotate from: 'all' | 'animations' (100) | 'worlds' (160)
  rotateAt: 0,         // timestamp of the last minute/hourly/daily rotation
  pixelSize: 216,      // internal pixel height: 162 chunky, 216 normal, 288 fine
  transition: 'dissolve' // scene change: 'none' | 'dissolve' | 'mosaic' | 'iris' | 'fade' | 'random'
};

const STORAGE_KEY = 'moodPixelThemeSettings';

const hasChromeStorage = () =>
  typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

export async function loadSettings() {
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      chrome.storage.local.get([STORAGE_KEY], (result) => {
        resolve({ ...DEFAULT_SETTINGS, ...(result[STORAGE_KEY] || {}) });
      });
    });
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(partial) {
  const current = await loadSettings();
  const next = { ...current, ...partial };
  if (hasChromeStorage()) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [STORAGE_KEY]: next }, () => resolve(next));
    });
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore localStorage failures in restricted contexts
  }
  return next;
}

export function onSettingsChange(callback) {
  if (hasChromeStorage() && chrome.storage.onChanged) {
    const listener = (changes, area) => {
      if (area === 'local' && changes[STORAGE_KEY]) {
        callback({ ...DEFAULT_SETTINGS, ...(changes[STORAGE_KEY].newValue || {}) });
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }
  const storageListener = (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        callback({ ...DEFAULT_SETTINGS, ...JSON.parse(e.newValue) });
      } catch {
        // ignore parse errors
      }
    }
  };
  window.addEventListener('storage', storageListener);
  return () => window.removeEventListener('storage', storageListener);
}
