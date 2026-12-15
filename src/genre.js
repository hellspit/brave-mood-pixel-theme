// Finds the genre of a song through Apple's public music search (free, no account or key), so the
// pets know how to dance to it. The song's title and artist are sent to itunes.apple.com.
import { cleanTitle } from './lyrics.js';

const API = 'https://itunes.apple.com/search';
const CACHE_KEY = 'genreCache';
const CACHE_MAX = 300;
const NONE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // look again after a week
const memory = new Map();

const hasStorage = () => typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
const readCache = async () =>
  (hasStorage() && (await new Promise((r) => chrome.storage.local.get([CACHE_KEY], (res) => r(res[CACHE_KEY]))))) || {};
const writeCache = (cache) => hasStorage() && new Promise((r) => chrome.storage.local.set({ [CACHE_KEY]: cache }, r));

// Genre -> [dance style, energy 0..1]. The first match wins, so specific names come before broad ones.
// Labels that say nothing about the music are left out on purpose: Apple files many Punjabi songs
// under "New Age" or "Worldwide", and film songs of every kind under "Soundtrack".
const GENRES = [
  [/ambient/, 'calm', 0.3],
  [/metal|punk|hard rock|grunge|hardcore/, 'rock', 1],
  [/devotional|spiritual|gospel|christian|worship|sufi|ghazal/, 'calm', 0.5],
  [/classical|opera|orchestral|piano|acoustic|folk|singer|lullab|meditation/, 'calm', 0.5],
  [/jazz|blues|lounge|lo-?fi|chill|downtempo|easy listening|bossa/, 'smooth', 0.6],
  [/punjabi|bhangra/, 'groove', 0.9],
  [/bollywood|indian|tamil|telugu|kannada|malayalam|marathi|bengali|gujarati|bhojpuri|haryanvi/, 'groove', 0.6],
  [/hip-?\s?hop|\brap|trap|r&b|soul|funk|reggae(?!ton)|dancehall|ska\b|country/, 'groove', 0.75],
  [/dance|house|electronic|techno|trance|disco|edm|dubstep|garage|jungle/, 'party', 1],
  [/latin|reggaeton|salsa|afro|brazil|k-pop/, 'party', 0.9],
  [/soft rock|alternative rock|indie rock/, 'rock', 0.55],
  [/rock/, 'rock', 0.85],
  [/pop/, 'party', 0.65],
  [/alternative|indie/, 'rock', 0.55]
];

// When the song's genre is unknown, the scene's mood decides
const VIBE_STYLES = {
  calm: ['calm', 0.5],
  focused: ['smooth', 0.4],
  energetic: ['party', 0.9],
  cozy: ['calm', 0.5],
  dreamy: ['calm', 0.5],
  melancholic: ['calm', 0.4],
  playful: ['party', 0.7],
  rainy: ['smooth', 0.5],
  cafe: ['smooth', 0.6],
  party: ['party', 1],
  city: ['groove', 0.7]
};

const rule = (genre) => GENRES.find(([re]) => re.test(String(genre || '').toLowerCase()));

export function styleFor(genre, vibe) {
  const found = rule(genre);
  const [style, energy] = found ? found.slice(1) : VIBE_STYLES[vibe] || VIBE_STYLES.calm;
  return { style, energy };
}

// ---------- Matching ----------
const plain = (text) =>
  String(text || '')
    .normalize('NFD')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

// Whole words only, so "Sia" doesn't match "Anastasia"
const hasWords = (text, words) => !!words && ` ${text} `.includes(` ${words} `);

function sameSong(result, title, artists) {
  const want = plain(cleanTitle(title) || title);
  const got = plain(cleanTitle(result.trackName) || result.trackName);
  const titleFits = !!want && (got === want || got.startsWith(`${want} `) || want.startsWith(`${got} `));
  return titleFits && !!got && sameArtist(result, artists);
}

const sameArtist = (result, artists) => artists.some((a) => hasWords(plain(result.artistName), plain(a)));

// The most common genre that tells us something. Useless labels are dropped before counting
function bestGenre(results) {
  const count = new Map();
  results.forEach((r) => {
    if (rule(r.primaryGenreName)) count.set(r.primaryGenreName, (count.get(r.primaryGenreName) || 0) + 1);
  });
  if (count.has('Ambient')) return 'Ambient'; // often filed under Electronic too, but nobody jumps to it
  return [...count].sort((a, b) => b[1] - a[1]).map(([genre]) => genre)[0] || null;
}

// Any failure, including Apple's rate limits (403 / 429), throws: it says nothing about the song
async function search(params) {
  const res = await fetch(`${API}?${new URLSearchParams({ media: 'music', entity: 'song', ...params })}`);
  if (!res.ok) throw new Error(`Genre service error ${res.status}`);
  const data = await res.json();
  if (!data || !Array.isArray(data.results)) throw new Error('Genre service sent an unexpected answer');
  return data.results;
}

// At most three requests: this song, this song in India's store, then the artist's other songs
async function lookup({ title, artists }) {
  const term = `${cleanTitle(title) || title} ${artists[0]}`;
  let country = {};
  let matches = (await search({ term, limit: 15 })).filter((r) => sameSong(r, title, artists));
  if (!matches.length) {
    country = { country: 'IN' };
    matches = (await search({ term, limit: 15, ...country })).filter((r) => sameSong(r, title, artists));
  }
  const genre = bestGenre(matches);
  if (genre) return genre;
  const others = await search({ term: artists[0], attribute: 'artistTerm', limit: 50, ...country });
  return bestGenre(others.filter((r) => sameArtist(r, artists.slice(0, 1))));
}

// track: { id, title, artists: [names] } -> a genre name, or null when nothing useful is known
// Throws when the service can't be reached or refuses to answer
export async function getGenre(track) {
  const artists = (track.artists || []).filter(Boolean);
  if (!track.title || !artists.length) return null;
  const id = track.id || `${artists[0]}|${track.title}`;
  if (memory.has(id)) return memory.get(id);
  const known = (await readCache())[id];
  if (known && (known.genre || Date.now() - known.at < NONE_TTL_MS)) {
    memory.set(id, known.genre);
    return known.genre;
  }
  const genre = await lookup({ title: track.title, artists });
  memory.set(id, genre);
  // Read again: another tab may have saved something while we were waiting for the answer
  const cache = await readCache();
  cache[id] = { genre, at: Date.now() };
  const ids = Object.keys(cache);
  if (ids.length > CACHE_MAX) {
    ids.sort((a, b) => cache[a].at - cache[b].at).slice(0, ids.length - CACHE_MAX).forEach((k) => delete cache[k]);
  }
  await writeCache(cache);
  return genre;
}
