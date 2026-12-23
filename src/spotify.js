// Minimal Spotify Web API client for a personal extension.
// Sign-in uses Authorization Code + PKCE through chrome.identity, so no client secret is needed.
// Playback control (play, pause, skip) requires a Spotify Premium account.

const AUTH_KEY = 'spotifyAuth';
const SCOPES = [
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing'
].join(' ');

const hasIdentity = () =>
  typeof chrome !== 'undefined' && chrome.identity && typeof chrome.identity.launchWebAuthFlow === 'function';

export function getRedirectUrl() {
  return hasIdentity() ? chrome.identity.getRedirectURL() : null;
}

function storageGet(key) {
  return new Promise((resolve) => chrome.storage.local.get([key], (res) => resolve(res[key])));
}
function storageSet(obj) {
  return new Promise((resolve) => chrome.storage.local.set(obj, resolve));
}
function storageRemove(key) {
  return new Promise((resolve) => chrome.storage.local.remove(key, resolve));
}

function b64url(bytes) {
  let s = '';
  bytes.forEach((b) => {
    s += String.fromCharCode(b);
  });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function makePkce() {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(64)));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: b64url(new Uint8Array(digest)) };
}

function pickImage(images) {
  if (!images || !images.length) return '';
  const small = [...images].sort((a, b) => (a.width || 0) - (b.width || 0)).find((i) => (i.width || 64) >= 48);
  return (small || images[images.length - 1]).url;
}

export class Spotify {
  constructor() {
    this.clientId = '';
    this.auth = null;
    this.refreshing = null;
    this.onChange = null; // called when another tab connected or disconnected
    if (hasIdentity() && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local' || !changes[AUTH_KEY]) return;
        const was = this.connected;
        this.adopt(changes[AUTH_KEY].newValue);
        if (this.connected !== was && this.onChange) this.onChange();
      });
    }
  }

  // Use the login that is in storage: every tab shares it
  adopt(saved) {
    this.auth = saved || null;
    if (saved) this.clientId = saved.clientId;
  }

  get available() {
    return hasIdentity();
  }

  get connected() {
    return !!(this.auth && this.auth.refreshToken);
  }

  async init(clientId) {
    this.clientId = (clientId || '').trim();
    if (!hasIdentity()) return;
    const saved = await storageGet(AUTH_KEY);
    this.auth = saved && saved.clientId === this.clientId ? saved : null;
  }

  async connect() {
    if (!hasIdentity()) throw new Error('Spotify sign-in only works when this is loaded as an extension.');
    if (!this.clientId) throw new Error('Paste your Spotify Client ID first.');
    const redirectUri = getRedirectUrl();
    const { verifier, challenge } = await makePkce();
    const state = b64url(crypto.getRandomValues(new Uint8Array(16)));
    const url = new URL('https://accounts.spotify.com/authorize');
    url.search = new URLSearchParams({
      response_type: 'code',
      client_id: this.clientId,
      scope: SCOPES,
      redirect_uri: redirectUri,
      code_challenge_method: 'S256',
      code_challenge: challenge,
      state
    }).toString();

    const resultUrl = await chrome.identity.launchWebAuthFlow({ url: url.toString(), interactive: true });
    const result = new URL(resultUrl);
    const error = result.searchParams.get('error');
    if (error) throw new Error(`Spotify sign-in failed: ${error}`);
    if (result.searchParams.get('state') !== state) throw new Error('Spotify sign-in failed: state mismatch.');
    const code = result.searchParams.get('code');
    await navigator.locks.request(AUTH_KEY, () =>
      this.tokenRequest({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: this.clientId,
        code_verifier: verifier
      })
    );
  }

  // Waits for a refresh in any tab to finish, so that can't bring the login back afterwards
  async disconnect() {
    this.auth = null;
    if (hasIdentity()) await navigator.locks.request(AUTH_KEY, () => this.forget());
  }

  // Only call this while holding the lock
  async forget() {
    this.auth = null;
    await storageRemove(AUTH_KEY);
  }

  // Only call this while holding the lock
  async tokenRequest(params) {
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(params)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (json.error === 'invalid_grant') await this.forget(); // refresh token revoked or expired
      throw new Error(json.error_description || json.error || `Spotify token error ${res.status}`);
    }
    this.auth = {
      clientId: this.clientId,
      accessToken: json.access_token,
      refreshToken: json.refresh_token || (this.auth && this.auth.refreshToken),
      expiresAt: Date.now() + (Number(json.expires_in || 3600) - 60) * 1000
    };
    await storageSet({ [AUTH_KEY]: this.auth });
  }

  async token() {
    if (!this.connected) throw new Error('Not connected to Spotify.');
    if (Date.now() >= this.auth.expiresAt) {
      if (!this.refreshing) {
        const old = this.auth.accessToken; // before waiting: another tab's news may replace it
        this.refreshing = navigator.locks.request(AUTH_KEY, () => this.refresh(old)).finally(() => {
          this.refreshing = null;
        });
      }
      await this.refreshing;
      if (!this.connected) throw new Error('Not connected to Spotify.'); // disconnected meanwhile
    }
    return this.auth.accessToken;
  }

  // Spotify may replace the refresh token each time it is used, so tabs refresh one at a time and
  // always start from the stored login. Only call this while holding the lock
  async refresh(old) {
    this.adopt(await storageGet(AUTH_KEY));
    if (!this.connected) throw new Error('Not connected to Spotify.');
    if (this.auth.accessToken !== old && Date.now() < this.auth.expiresAt) return; // another tab just did it
    await this.tokenRequest({
      grant_type: 'refresh_token',
      refresh_token: this.auth.refreshToken,
      client_id: this.clientId
    });
  }

  async api(method, path, body) {
    const send = async () =>
      fetch(`https://api.spotify.com/v1${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${await this.token()}`,
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        body: body ? JSON.stringify(body) : undefined
      });
    let res = await send();
    if (res.status === 401 && this.auth) {
      this.auth.expiresAt = 0; // force a token refresh, then retry once
      res = await send();
    }
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      let message = (json && json.error && json.error.message) || `Spotify error ${res.status}`;
      const reason = json && json.error && json.error.reason;
      if (reason === 'PREMIUM_REQUIRED') message = 'Spotify says this account is not Premium. If you just upgraded, click Disconnect, then Connect again.';
      else if (res.status === 403 && /restriction/i.test(message)) message = 'Spotify blocked this action on the current device. Try another device in "Play on".';
      const err = new Error(message);
      err.status = res.status;
      err.reason = reason;
      throw err;
    }
    return json;
  }

  me() {
    return this.api('GET', '/me');
  }

  playerState() {
    return this.api('GET', '/me/player');
  }

  devices() {
    return this.api('GET', '/me/player/devices');
  }

  // Start playback on the chosen device, the active one, or any open one. Returns the device name used.
  async play(body, preferredId = '') {
    const list = await this.devices();
    const devices = ((list && list.devices) || []).filter((d) => !d.is_restricted);
    if (!devices.length) {
      // Idle apps are sometimes missing from the list: let Spotify pick the last used player
      try {
        await this.api('PUT', '/me/player/play', body);
        return null;
      } catch (e) {
        if (e.status !== 404) throw e;
      }
      const err = new Error('Spotify can\u2019t see a player yet. Click "Open Spotify app" below; music starts by itself once the app is ready.');
      err.code = 'NO_DEVICE';
      throw err;
    }
    const device =
      devices.find((d) => d.id === preferredId) ||
      devices.find((d) => d.is_active) ||
      devices.find((d) => d.type === 'Computer') ||
      devices[0];
    await this.api('PUT', `/me/player/play?device_id=${encodeURIComponent(device.id)}`, body);
    return device.name;
  }

  // After a play command, check that the device really started it (Spotify accepts commands
  // even when a web player tab can't produce sound). Resolves { ok, state }.
  async verifyPlaying(expectedUri, tries = 4) {
    let state = null;
    for (let i = 0; i < tries; i++) {
      await new Promise((r) => setTimeout(r, 900));
      state = await this.playerState().catch(() => null);
      const item = state && state.item;
      const matches = !!state && ((item && item.uri === expectedUri) || (state.context && state.context.uri === expectedUri));
      if (matches && state.is_playing && (state.progress_ms || 0) > 0) return { ok: true, state };
    }
    return { ok: false, state };
  }

  // Move playback to another device (and keep playing)
  transfer(deviceId) {
    return this.api('PUT', '/me/player', { device_ids: [deviceId], play: true });
  }

  // Play a playlist/album URI on shuffle
  async playContext(uri, preferredId = '') {
    const device = await this.play({ context_uri: uri }, preferredId);
    this.api('PUT', '/me/player/shuffle?state=true').catch(() => {});
    return device;
  }

  // Play a song, then keep going with more songs by the same artist (a lone song would just stop)
  async playTrack(uri, preferredId = '', artist = '') {
    const uris = artist ? await this.trackMix(uri, artist).catch(() => [uri]) : [uri];
    return this.play({ uris }, preferredId);
  }

  async trackMix(uri, artist) {
    const uris = [uri];
    const seen = new Set();
    const key = (name) => String(name || '').toLowerCase().replace(/\s*[([-].*$/, '').trim();
    const q = encodeURIComponent(`artist:"${artist}"`);
    for (const offset of [0, 10]) {
      const json = await this.api('GET', `/search?type=track&limit=10&offset=${offset}&market=from_token&q=${q}`);
      ((json && json.tracks && json.tracks.items) || []).forEach((t) => {
        if (!t || t.is_playable === false || t.uri === uri) return;
        const k = key(t.name);
        if (seen.has(k)) return; // skip remixes / repeats of the same song
        seen.add(k);
        uris.push(t.uri);
      });
    }
    // The chosen song first, the rest in a fresh order each time
    const rest = uris.slice(1).sort(() => Math.random() - 0.5);
    return [uri, ...rest];
  }

  setVolume(percent) {
    const v = Math.max(0, Math.min(100, Math.round(percent)));
    return this.api('PUT', `/me/player/volume?volume_percent=${v}`);
  }

  seek(ms) {
    return this.api('PUT', `/me/player/seek?position_ms=${Math.max(0, Math.round(ms))}`);
  }

  // Songs and playlists for the sidebar search
  async search(query) {
    const json = await this.api('GET', `/search?type=track,playlist&limit=6&market=from_token&q=${encodeURIComponent(query)}`);
    const tracks = ((json && json.tracks && json.tracks.items) || []).filter((t) => t && t.is_playable !== false).map((t) => ({
      kind: 'track',
      uri: t.uri,
      name: t.name,
      sub: (t.artists || []).map((a) => a.name).join(', '),
      artist: (t.artists && t.artists[0] && t.artists[0].name) || '',
      image: pickImage(t.album && t.album.images)
    }));
    const playlists = ((json && json.playlists && json.playlists.items) || []).filter(Boolean).map((p) => ({
      kind: 'playlist',
      uri: p.uri,
      name: p.name,
      sub: `Playlist${p.owner && p.owner.display_name ? ` · ${p.owner.display_name}` : ''}`,
      image: pickImage(p.images)
    }));
    return { tracks, playlists };
  }

  resume() {
    return this.api('PUT', '/me/player/play');
  }

  pause() {
    return this.api('PUT', '/me/player/pause');
  }

  next() {
    return this.api('POST', '/me/player/next');
  }

  previous() {
    return this.api('POST', '/me/player/previous');
  }

  // Best matching public playlist with a reasonable number of tracks
  async searchPlaylist(query) {
    const json = await this.api('GET', `/search?type=playlist&limit=10&q=${encodeURIComponent(query)}`);
    const items = ((json && json.playlists && json.playlists.items) || []).filter(Boolean);
    const sized = items.filter((p) => {
      const total = (p.tracks && p.tracks.total) ?? (p.items && p.items.total);
      return total === undefined || total >= 15;
    });
    const pick = sized[0] || items[0];
    return pick ? { uri: pick.uri, name: pick.name } : null;
  }
}
