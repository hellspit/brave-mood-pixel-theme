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
  transition: 'crossfade', // scene change: 'none' | 'crossfade' | 'dissolve' | 'mosaic' | 'iris' | 'fade' | 'random'
  clickFx: true,       // click the scene for fireworks / ripples / birds / sparkles
  cursorLight: true,   // pixel lantern follows the mouse in night scenes
  parallax: true,      // layers shift slightly with the mouse
  glow: true,          // soft glow around lights
  pixelCursor: true,   // pixel-art mouse cursor in the scene's colours
  pets: true,          // pixel pets walking along the bottom of the page
  petList: ['cat', 'dog', 'dino'], // which pets are out (ids from src/pets.js)
  petSize: 's',        // 's' | 'm' | 'l'
  petPlay: true,       // pets play with the page: knock a digit off the clock, hide behind the sidebar...
  petSecrets: true,    // pets put on shows when you seem to be away, and freeze when you are back
  petOutfits: {},      // pet id -> costume id (see src/petCostumes.js)
  petPhotos: true,     // take pictures of funny moments for the album
  petBattles: true,    // a battle between two teams of pets every 30 minutes
  petDance: true,      // pets dance while Spotify plays, in a style that fits the song
  sound: false,        // procedural ambient sound (off by default)
  volume: 0.5,         // ambient sound volume 0..1
  music: false,        // Spotify auto-music for the scene & time of day
  musicSwitch: 'vibe', // when to change music: 'vibe' | 'time' | 'manual'
  musicPins: {},       // vibe -> Spotify playlist/album URI chosen by the user
  musicDevice: '',     // preferred Spotify device id ('' = whichever is active)
  spotifyClientId: '', // the user's own Spotify developer app Client ID
  lyrics: true,        // karaoke lyrics in the scene for the playing song
  lyricsStyle: 'auto'  // 'auto' (fits the scene) | 'random' | 'neon' | 'chalk' | 'scoreboard' | 'banner' | 'reflection' | 'screen'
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

// Saving reads all settings, merges and writes them back, so saves must run one at a time.
// A Web Lock covers every open tab and the popup, not just this page.
export function saveSettings(partial) {
  return navigator.locks.request(STORAGE_KEY, () => mergeAndSave(partial));
}

async function mergeAndSave(partial) {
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
