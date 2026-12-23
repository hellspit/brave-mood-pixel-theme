// The Spotify login shared between tabs, and page controls while Spotify is connected. Spotify is faked.
import { start, sleep } from './harness.mjs';

const { ev, cmd, load, site, check, done } = await start();

// A fake extension API with working storage, and a Spotify that replaces the refresh token on each use
await cmd('Page.addScriptToEvaluateOnNewDocument', {
  source: `(() => {
  const store = {
    spotifyAuth: { clientId: 'c', accessToken: 'a0', refreshToken: 'r0', expiresAt: Date.now() + 9e6 },
    moodPixelThemeSettings: { spotifyClientId: 'c', pets: false, clickFx: false }
  };
  const listeners = [];
  const copy = (v) => (v === undefined ? v : structuredClone(v));
  const tell = (changes) => listeners.forEach((f) => f(changes, 'local'));
  const c = window.chrome || (window.chrome = {});
  c.identity = { launchWebAuthFlow() {}, getRedirectURL: () => 'https://x.test/' };
  c.storage = {
    local: {
      get: (keys, cb) => setTimeout(() => cb(Object.fromEntries(keys.map((k) => [k, copy(store[k])])))),
      set: (o, cb) => setTimeout(() => {
        const changes = {};
        for (const k in o) { changes[k] = { newValue: copy(o[k]) }; store[k] = copy(o[k]); }
        tell(changes);
        if (cb) cb();
      }),
      remove: (k, cb) => setTimeout(() => { delete store[k]; tell({ [k]: {} }); if (cb) cb(); })
    },
    onChanged: { addListener: (f) => listeners.push(f), removeListener() {} }
  };
  const fake = (window.fake = { store, calls: [], refreshes: 0, valid: 'r0', delay: 20 });
  const real = window.fetch;
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status });
  window.fetch = async (url, o = {}) => {
    url = String(url);
    if (!url.startsWith('https:')) return real(url, o);
    fake.calls.push((o.method || 'GET') + ' ' + url);
    if (url.includes('/api/token')) {
      await new Promise((r) => setTimeout(r, fake.delay));
      if (o.body.get('refresh_token') !== fake.valid) return json({ error: 'invalid_grant' }, 400);
      fake.valid = 'r' + ++fake.refreshes;
      return json({ access_token: 'a' + fake.refreshes, refresh_token: fake.valid, expires_in: 3600 });
    }
    if (url.endsWith('/me/player')) return json({ is_playing: true, progress_ms: 5000, item: { id: '1', uri: 'u', type: 'track', name: 'Song', duration_ms: 200000, artists: [{ name: 'A' }] } });
    return json({});
  };
})()`
});
await load(null);

// ---------- One login, several tabs ----------
const TABS = `const { Spotify } = await import('/src/spotify.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tab = async () => { const s = new Spotify(); await s.init('c'); return s; };
const A = await tab(), B = await tab();
const f = window.fake;`;

const together = await ev(`${TABS}
f.store.spotifyAuth.expiresAt = 0; A.auth.expiresAt = 0; B.auth.expiresAt = 0;
const r = await Promise.allSettled([A.playerState(), B.playerState()]);
return { ok: r.every((x) => x.status === 'fulfilled'), refreshes: f.refreshes, stored: f.store.spotifyAuth?.refreshToken, valid: f.valid, connected: A.connected && B.connected }`);
check('two tabs refreshing at once share one new login', together.ok && together.refreshes === 1 && together.connected && together.stored === together.valid, together);

const late = await ev(`${TABS}
B.adopt({ clientId: 'c', accessToken: 'old', refreshToken: 'used-up', expiresAt: 0 }); // missed the news
await B.playerState();
return { connected: B.connected, stored: f.store.spotifyAuth?.refreshToken, valid: f.valid }`);
check('a tab with an outdated login uses the stored one', late.connected && late.stored === late.valid, late);

const out = await ev(`${TABS}
let told = 0; B.onChange = () => told++;
f.delay = 300;
f.store.spotifyAuth.expiresAt = 0; B.auth.expiresAt = 0;
const busy = B.playerState().catch(() => {});
await wait(100);
const before = !document.getElementById('now-playing').hidden;
await A.disconnect(); await busy; await wait(100);
return { stored: f.store.spotifyAuth, a: A.connected, b: B.connected, told, before, after: !document.getElementById('now-playing').hidden, button: document.getElementById('btn-spotify-connect').textContent }`);
check('disconnecting reaches every tab, even during a refresh', !out.stored && !out.a && !out.b && out.told === 1, out);
check('the page of another tab shows it at once', out.before && !out.after && out.button === 'Connect', out);

// ---------- Controls while connected ----------
await load(null);
const space = async () => {
  await ev('window.fake.calls.length = 0');
  const key = { key: ' ', code: 'Space', windowsVirtualKeyCode: 32 };
  await cmd('Input.dispatchKeyEvent', { type: 'keyDown', text: ' ', ...key });
  await cmd('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
  await sleep(300);
  return ev(`return { open: document.body.classList.contains('sidebar-open'), paused: window.fake.calls.some((c) => c.endsWith('/pause')) }`);
};
const free = await space();
check('Space pauses the music', free.paused && !free.open, free);
await ev(`document.getElementById('sidebar-toggle').focus()`);
const onButton = await space();
check('Space on a focused button presses that button', onButton.open && !onButton.paused, onButton);

const focus = `const b = document.querySelector('.mood-btn:not(.active)'); b.focus(); b.click();
await new Promise((r) => setTimeout(r, 400));
return { kept: document.activeElement === b, active: [...document.querySelectorAll('.mood-btn.active')].map((x) => x === b) }`;
const mood = await ev(focus);
check('picking a mood keeps the focus on it', mood.kept && mood.active.length === 1 && mood.active[0], mood);

const rebuilt = await ev(`let n = 0;
const o = new MutationObserver((list) => list.forEach((m) => (n += m.addedNodes.length)));
o.observe(document.body, { subtree: true, childList: true });
document.querySelector('[data-toggle=glow]').click();
await new Promise((r) => setTimeout(r, 400));
o.disconnect(); return n`);
check('an unrelated setting does not rebuild the lists', rebuilt < 50, rebuilt);

const worlds = await ev(`const search = document.getElementById('world-search');
const list = document.getElementById('worlds-list');
const all = list.children.length;
search.value = 'cafe'; search.dispatchEvent(new Event('input'));
const some = list.children.length;
list.children[1].click(); await new Promise((r) => setTimeout(r, 400));
const active = [...list.children].map((b, i) => (b.classList.contains('active') ? i : -1)).filter((i) => i >= 0);
search.value = ''; search.dispatchEvent(new Event('input'));
return { all, some, active, again: list.children.length }`);
check('filtering and picking places still works', worlds.some > 1 && worlds.some < worlds.all && worlds.again === worlds.all && worlds.active.join() === '1', worlds);

await ev(`document.getElementById('sidebar-close').click(); window.fake.calls.length = 0`);
await sleep(600);
for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x: 960, y: 1065, button: 'left', clickCount: 1 });
await sleep(300);
const seek = await ev(`return window.fake.calls.filter((c) => c.includes('/seek'))`);
check('the song trail can be clicked with click effects off', seek.length === 1, seek);

await cmd('Page.navigate', { url: `${site}/popup.html` });
await sleep(1500);
const popup = await ev(focus);
check('the popup keeps the focus too', popup.kept && popup.active.length === 1 && popup.active[0], popup);

await done();
