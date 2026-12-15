// Time-synced song lyrics from LRCLIB (free, no account or key): https://lrclib.net
const API = 'https://lrclib.net/api';
const HEADERS = { 'Lrclib-Client': 'MoodPixelTheme/1.0 (personal new tab extension)' };
const CACHE_KEY = 'lyricsCacheEn'; // English-letters-only lyrics
const CACHE_MAX = 60;
const NONE_TTL_MS = 24 * 60 * 60 * 1000; // look again after a day: lyrics may have been added since
const memory = new Map();

const hasStorage = () => typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
const storageGet = (key) =>
  hasStorage() ? new Promise((r) => chrome.storage.local.get([key], (res) => r(res[key]))) : Promise.resolve(undefined);
const storageSet = (obj) => (hasStorage() ? new Promise((r) => chrome.storage.local.set(obj, r)) : Promise.resolve());

// "[01:23.45] words" lines -> [{ t: ms, text }] sorted by time
export function parseLrc(lrc) {
  const lines = [];
  String(lrc || '')
    .split(/\r?\n/)
    .forEach((raw) => {
      const tags = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
      if (!tags.length) return;
      const text = raw.replace(/\[[^\]]*\]/g, '').trim();
      tags.forEach((m) => lines.push({ t: Math.round((Number(m[1]) * 60 + Number(m[2])) * 1000), text }));
    });
  return lines.sort((a, b) => a.t - b.t);
}

// Index of the line being sung at `ms` (-1 before the first line)
export function lineAt(lines, ms) {
  let lo = 0;
  let hi = lines.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].t <= ms) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans;
}

// ---------- English letters only ----------
const isLatin = (t) => !/[^\u0000-\u024f\u2000-\u206f\u266a\u2026]/.test(t);
const latinShare = (lines) => {
  const text = lines.map((l) => l.text).join('');
  if (!text) return 1;
  const bad = text.match(/[^\u0000-\u024f\u2000-\u206f\u266a\u2026\s]/g);
  return 1 - (bad ? bad.length : 0) / text.replace(/\s/g, '').length;
};

// Hindi (Devanagari) -> everyday Hinglish spelling, e.g. "केसरिया तेरा इश्क़ है" -> "kesariya tera ishq hai"
const DEV_CONS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'ळ': 'l', 'व': 'v',
  'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h', 'क़': 'q', 'ख़': 'kh', 'ग़': 'gh', 'ज़': 'z', 'ड़': 'd', 'ढ़': 'rh', 'फ़': 'f', 'य़': 'y'
};
const DEV_NUKTA = { 'क': 'q', 'ख': 'kh', 'ग': 'gh', 'ज': 'z', 'ड': 'r', 'ढ': 'rh', 'फ': 'f' };
const DEV_VOWELS = { 'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o' };
const DEV_SIGNS = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o' };

function hinglishWord(word) {
  const chars = [...word.normalize('NFC')];
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    let c = chars[i];
    if (chars[i + 1] === '\u093c' && DEV_NUKTA[c]) {
      out += DEV_NUKTA[c];
      i++;
      c = null;
    } else if (DEV_CONS[c]) {
      out += DEV_CONS[c];
      c = null;
    }
    if (c === null) {
      const nxt = chars[i + 1];
      if (nxt === '\u094d') i++; // virama: no vowel
      else if (DEV_SIGNS[nxt]) {
        out += DEV_SIGNS[nxt];
        i++;
      } else if (i + 1 < chars.length && !/[\u0901\u0902\u0903]/.test(nxt || '')) {
        out += 'a'; // inherent vowel (dropped at the end of a word, as people say it)
      } else if (/[\u0901\u0902]/.test(nxt || '')) out += 'a';
      continue;
    }
    if (DEV_VOWELS[c]) out += DEV_VOWELS[c];
    else if (c === '\u0902' || c === '\u0901') out += 'n'; // anusvara / chandrabindu
    else if (c === '\u0903') out += 'h';
    else if (c === '\u0964' || c === '\u0965') out += '.';
    else if (/[\u0966-\u096f]/.test(c)) out += String(c.charCodeAt(0) - 0x0966);
    else out += c;
  }
  // A few spellings people actually use
  return out.replace(/^men$/, 'mein').replace(/^hun$/, 'hoon').replace(/aa$/, 'a').replace(/ii/g, 'i');
}

export function toHinglish(text) {
  return String(text || '').replace(/[\u0900-\u097f]+/g, (w) => hinglishWord(w));
}

// Spotify titles often carry extras that LRCLIB doesn't: "Song - From \"Film\"", "(feat. X)", "- Remastered"
export function cleanTitle(title) {
  return String(title || '')
    .replace(/\s+-\s+.*$/, '')
    .replace(/\s*[([][^)\]]*[)\]]/g, '')
    .trim();
}

async function getJson(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (res.status === 404 || res.status === 400) return null; // no match for this song
  if (!res.ok) throw new Error(`Lyrics service error ${res.status}`);
  return res.json();
}

async function lookup({ title, artist, album, durationMs }) {
  const secs = Math.round((durationMs || 0) / 1000);
  const q = (o) => Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  const records = [];
  let failure = null; // network or server trouble, as opposed to "no match"
  const onFail = (e) => {
    failure = e;
    return null;
  };
  const exact = await getJson(`${API}/get?${q({ track_name: title, artist_name: artist, album_name: album || '', duration: secs })}`).catch(onFail);
  if (exact) records.push(exact);
  for (const name of [...new Set([title, cleanTitle(title)])]) {
    const list = (await getJson(`${API}/search?${q({ track_name: name, artist_name: artist })}`).catch(onFail)) || [];
    records.push(...list);
    if (list.some((r) => r.syncedLyrics)) break;
  }
  const near = (r) => !secs || Math.abs((r.duration || 0) - secs) <= 8;
  const synced = records
    .filter((r) => r.syncedLyrics && near(r))
    .map((r) => {
      const lines = parseLrc(r.syncedLyrics);
      return { lines, latin: latinShare(lines), diff: Math.abs((r.duration || 0) - secs) };
    })
    .filter((c) => c.lines.length);
  if (synced.length) {
    // Prefer lyrics already written in English letters, then the closest song length
    synced.sort((a, b) => (b.latin > 0.9) - (a.latin > 0.9) || a.diff - b.diff);
    const best = synced[0];
    let lines = best.lines;
    if (best.latin <= 0.9) lines = lines.map((l) => ({ t: l.t, text: toHinglish(l.text) }));
    // Anything still not in English letters (other scripts) is left out
    lines = lines.map((l) => ({ t: l.t, text: isLatin(l.text) ? l.text : '' }));
    if (lines.some((l) => l.text)) return { status: 'synced', lines };
  }
  // Without every answer we can't say there are no lyrics: throw, so nothing gets cached
  if (failure) throw failure;
  if (records.some((r) => r.instrumental)) return { status: 'instrumental' };
  return { status: 'none' };
}

// { status: 'synced', lines } | { status: 'instrumental' } | { status: 'none' }
// Throws when the lyrics service can't be reached
export async function getLyrics(track) {
  const id = track.id || `${track.artist}|${track.title}`;
  if (memory.has(id)) return memory.get(id);
  const cache = (await storageGet(CACHE_KEY)) || {};
  const stale = cache[id] && cache[id].status === 'none' && Date.now() - (cache[id].at || 0) > NONE_TTL_MS;
  if (cache[id] && !stale) {
    const val = cache[id].status === 'synced' ? { status: 'synced', lines: cache[id].lines } : { status: cache[id].status };
    memory.set(id, val);
    return val;
  }
  const result = await lookup(track);
  memory.set(id, result);
  cache[id] = { ...result, at: Date.now() };
  const ids = Object.keys(cache);
  if (ids.length > CACHE_MAX) {
    ids.sort((a, b) => (cache[a].at || 0) - (cache[b].at || 0)).slice(0, ids.length - CACHE_MAX).forEach((k) => delete cache[k]);
  }
  await storageSet({ [CACHE_KEY]: cache });
  return result;
}
