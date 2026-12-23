import { ANIMATIONS, DAYS, MOODS, getEffectiveDay, resolveTheme } from './src/themes.js';
import { WORLD_ANIMATIONS, WORLD_CATEGORIES } from './src/worlds.js';
import { PixelEngine } from './src/pixelEngine.js';
import { loadSettings, onSettingsChange, saveSettings } from './src/storage.js';
import { exportBraveBrowserThemeZip } from './src/themeExporter.js';
import { renderButtons } from './src/buttonList.js';
import { hexToRgb } from './src/pixelHelpers.js';
import { fontMask, fontSupports, renderPixelText } from './src/pixelFont.js';
import { Spotify, getRedirectUrl } from './src/spotify.js';
import { VIBES, TIMES, vibeFor, timeOfDay, musicQuery } from './src/music.js';
import { getLyrics } from './src/lyrics.js';
import { getGenre, styleFor } from './src/genre.js';
import { PETS, PetLayer, drawPetIcon } from './src/pets.js';
import { Friendships, LEVELS } from './src/petFriends.js';
import { STYLES } from './src/petDances.js';
import { COSTUMES } from './src/petCostumes.js';
import { battleStarted, claimBattle, lastMatch } from './src/battleClock.js';
import { Album, ROOM, takePicture } from './src/petAlbum.js';

const canvas = document.getElementById('pixel-canvas');
const engine = new PixelEngine(canvas);
const spotify = new Spotify();
// Connected or disconnected in another tab
spotify.onChange = () => {
  renderMusicUi();
  refreshNowPlaying();
  renderPetDance();
};

const sidebarToggle = document.getElementById('sidebar-toggle');
const sidebarClose = document.getElementById('sidebar-close');
const tabScenes = document.getElementById('tab-scenes');
const tabSpotify = document.getElementById('tab-spotify');
const tabSettings = document.getElementById('tab-settings');
const viewScenes = document.getElementById('view-scenes');
const viewSpotify = document.getElementById('view-spotify');
const viewSettings = document.getElementById('view-settings');
const leftArrowBar = document.getElementById('left-arrow-bar');
const leftSidebarClose = document.getElementById('left-sidebar-close');
const leftSidebarEl = document.getElementById('left-bookmarks-sidebar');
const dynamicFavicon = document.getElementById('dynamic-favicon');
const btnExportTheme = document.getElementById('btn-export-theme');

const searchForm = document.getElementById('brave-search-form');
const searchInput = document.getElementById('brave-search-input');
const sitesGrid = document.getElementById('sites-grid');
const addSiteToggle = document.getElementById('add-site-toggle');
const addSiteForm = document.getElementById('add-site-form');
const siteTitleInput = document.getElementById('site-title-input');
const siteUrlInput = document.getElementById('site-url-input');
const moodGrid = document.getElementById('mood-grid');
const dayGrid = document.getElementById('day-grid');
const btnDayAuto = document.getElementById('btn-day-auto');
const btnSpecial50 = document.getElementById('btn-special-50');
const btnRandom = document.getElementById('btn-random');
const btnToggleGallery = document.getElementById('btn-toggle-gallery');
const galleryGrid = document.getElementById('gallery-grid');
const btnToggleWorlds = document.getElementById('btn-toggle-worlds');
const btnWorldRandom = document.getElementById('btn-world-random');
const worldsPanel = document.getElementById('worlds-panel');
const worldCatsEl = document.getElementById('world-cats');
const worldSearchInput = document.getElementById('world-search');
const worldsListEl = document.getElementById('worlds-list');
const bookmarksListEl = document.getElementById('bookmarks-list');
const speedSlider = document.getElementById('speed-slider');
const speedValueEl = document.getElementById('speed-value');
const btnSpeedReset = document.getElementById('btn-speed-reset');
const clockEl = document.getElementById('pixel-clock');
const clockTimeCanvas = document.getElementById('clock-time');
const clockGreetCanvas = document.getElementById('clock-greeting');
const clockAmPmCanvas = document.getElementById('clock-ampm');
const btnClockToggle = document.getElementById('btn-clock-toggle');
const btnClock12 = document.getElementById('btn-clock-12');
const btnClock24 = document.getElementById('btn-clock-24');
const rotateSelect = document.getElementById('rotate-select');
const rotatePoolSelect = document.getElementById('rotate-pool');
const pixelSizeGroup = document.getElementById('pixel-size-group');
const clockSizeGroup = document.getElementById('clock-size-group');
const transitionSelect = document.getElementById('transition-select');
const petGrid = document.getElementById('pet-grid');
const petSizeGroup = document.getElementById('pet-size-group');
const petFriendsList = document.getElementById('pet-friends-list');
const btnPetShow = document.getElementById('btn-pet-show');
const petDanceInfo = document.getElementById('pet-dance-info');
const toggleButtons = document.querySelectorAll('[data-toggle]');
const btnSpotifyConnect = document.getElementById('btn-spotify-connect');
const spotifySetup = document.getElementById('spotify-setup');
const spotifyRedirectEl = document.getElementById('spotify-redirect');
const btnCopyRedirect = document.getElementById('btn-copy-redirect');
const spotifyClientInput = document.getElementById('spotify-client-id');
const musicSwitchSelect = document.getElementById('music-switch');
const lyricsStyleSelect = document.getElementById('lyrics-style');
const musicVibeEl = document.getElementById('music-vibe');
const btnMusicNow = document.getElementById('btn-music-now');
const btnMusicPin = document.getElementById('btn-music-pin');
const musicStatusEl = document.getElementById('music-status');
const nowPlayingEl = document.getElementById('now-playing');
const npArt = document.getElementById('np-art');
const npTitle = document.getElementById('np-title');
const npArtist = document.getElementById('np-artist');
const npPrev = document.getElementById('np-prev');
const npPlay = document.getElementById('np-play');
const npNext = document.getElementById('np-next');
const lyricsInfoEl = document.getElementById('lyrics-info');
const npTime = document.getElementById('np-time');
const musicVolume = document.getElementById('music-volume');
const musicVolumeValue = document.getElementById('music-volume-value');
const musicSearchForm = document.getElementById('music-search-form');
const musicSearchInput = document.getElementById('music-search');
const musicResultsEl = document.getElementById('music-results');
const musicDeviceSelect = document.getElementById('music-device');
const btnDeviceRefresh = document.getElementById('btn-device-refresh');
const noDeviceHelp = document.getElementById('no-device-help');
const btnOpenWebPlayer = document.getElementById('btn-open-webplayer');
const btnOpenApp = document.getElementById('btn-open-app');
const deviceWaitEl = document.getElementById('device-wait');

let currentSettings = null;
let galleryVisible = false;
let worldsVisible = false;
let activeWorldCategory = 'all';
let worldSearchQuery = '';
// A scene picked by "Every new tab" auto-rotate: shown only in this tab, never saved
let sessionTheme = null;
let lastClockText = '';
let lastDay = new Date().getDay();

// Sidebar tabs: Scenes · Spotify · Settings
function setSidebarTab(tab) {
  const active = tab === 'settings' || tab === 'spotify' ? tab : 'scenes';
  [
    ['scenes', tabScenes, viewScenes],
    ['spotify', tabSpotify, viewSpotify],
    ['settings', tabSettings, viewSettings]
  ].forEach(([key, btn, view]) => {
    const on = key === active;
    view.classList.toggle('hidden', !on);
    view.hidden = !on;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', String(on));
  });
  if (active === 'spotify' && document.body.classList.contains('sidebar-open')) refreshDevices();
}

function setSidebarOpen(open) {
  document.body.classList.toggle('sidebar-open', open);
  sidebarToggle.setAttribute('aria-expanded', String(open));
  const sidebarEl = document.getElementById('sidebar');
  sidebarEl.setAttribute('aria-hidden', String(!open));
  sidebarEl.inert = !open; // closed = off-screen, so keep it out of the Tab order too
  if (open && !viewScenes.hidden) setTimeout(() => searchInput.focus(), 120);
  if (open && !viewSpotify.hidden) refreshDevices();
}

function setLeftSidebarOpen(open) {
  document.body.classList.toggle('left-sidebar-open', open);
  leftArrowBar.setAttribute('aria-expanded', String(open));
  leftSidebarEl.setAttribute('aria-hidden', String(!open));
  leftSidebarEl.inert = !open;
}

function updateTabAppearance(theme) {
  document.title = `${theme.name} · New Tab`;
  if (!dynamicFavicon) return;
  try {
    engine.renderScene(); // favicon shows the new scene, not the transition
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const fctx = c.getContext('2d');
    fctx.imageSmoothingEnabled = false;
    fctx.drawImage(engine.buf, 0, 0, 16, 16);
    fctx.strokeStyle = theme.palette.accent;
    fctx.lineWidth = 2;
    fctx.strokeRect(0, 0, 16, 16);
    dynamicFavicon.href = c.toDataURL('image/png');
  } catch {
    // ignore favicon update errors in restricted environments
  }
}

// ---------- Active theme & selection ----------
function getActiveTheme() {
  return sessionTheme || resolveTheme(currentSettings);
}

function refreshTheme() {
  applyThemeToUI(getActiveTheme(), currentSettings);
}

async function selectTheme(partial) {
  sessionTheme = null;
  currentSettings = await saveSettings(partial);
  refreshTheme();
}

function selectionKey(s) {
  return [s.mood, s.dayOverride, s.specialId, s.worldId].join('|');
}

// ---------- Auto-rotate ----------
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
let rotating = false;

function pickRandomScene(pool, current) {
  const entries = [];
  if (pool !== 'worlds') {
    ANIMATIONS.forEach((a) => entries.push({ theme: a, sel: { specialId: a.id, worldId: null } }));
  }
  if (pool !== 'animations') {
    WORLD_ANIMATIONS.forEach((w) => entries.push({ theme: w, sel: { worldId: w.id } }));
  }
  const choices = entries.filter((e) => e.theme !== current);
  return choices[Math.floor(Math.random() * choices.length)];
}

function rotationDue(s, now = Date.now()) {
  if (s.rotate === 'minute') return now - (s.rotateAt || 0) >= MINUTE_MS;
  if (s.rotate === 'hourly') return now - (s.rotateAt || 0) >= HOUR_MS;
  if (s.rotate === 'daily') return new Date(s.rotateAt || 0).toDateString() !== new Date(now).toDateString();
  return false;
}

async function rotateNow() {
  const s = currentSettings;
  if (s.rotate === 'newtab') {
    sessionTheme = pickRandomScene(s.rotatePool, getActiveTheme()).theme;
    refreshTheme();
  } else if (s.rotate === 'minute' || s.rotate === 'hourly' || s.rotate === 'daily') {
    if (rotating) return; // a save is already in flight
    rotating = true;
    try {
      const pick = pickRandomScene(s.rotatePool, getActiveTheme());
      await selectTheme({ ...pick.sel, rotateAt: Date.now() });
    } finally {
      rotating = false;
    }
  }
}

// ---------- Pixel clock & greeting ----------
// Pixel scale for the big time and the small text (greeting, AM/PM)
const CLOCK_SIZES = {
  s: { time: 3, small: 2 },
  m: { time: 4, small: 2 },
  l: { time: 6, small: 3 },
  xl: { time: 8, small: 4 }
};

const CLOCK_FONT = "'Cascadia Mono', 'Consolas', 'Courier New', monospace";

// Draw text small, snap it to hard pixels with a 1px drop shadow, then scale it up crisply
function drawPixelText(canvas, text, fontPx, scale, color, shadow) {
  if (fontSupports(text)) {
    // Hand-made pixel font, scaled up by whole pixels so every dot stays square
    const sprite = renderPixelText(text, { color, shadow, pad: 0 });
    const k = Math.max(1, Math.round((scale * fontPx) / 9));
    canvas.width = sprite.width;
    canvas.height = sprite.height;
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, sprite.width, sprite.height);
    c.drawImage(sprite, 0, 0);
    canvas.style.width = `${sprite.width * k}px`;
    canvas.style.height = `${sprite.height * k}px`;
    canvas.setAttribute('aria-label', text);
    return;
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.font = `bold ${fontPx}px ${CLOCK_FONT}`;
  const w = Math.ceil(ctx.measureText(text).width) + 2;
  const h = Math.ceil(fontPx * 1.3) + 2;
  canvas.width = w;
  canvas.height = h;
  ctx.font = `bold ${fontPx}px ${CLOCK_FONT}`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 0, 1);

  const src = ctx.getImageData(0, 0, w, h).data;
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++) mask[i] = src[i * 4 + 3] > 110 ? 1 : 0;

  const out = ctx.createImageData(w, h);
  const fg = hexToRgb(color);
  const sh = hexToRgb(shadow);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = i * 4;
      let c = null;
      if (mask[i]) c = fg;
      else if (x > 0 && y > 0 && mask[i - w - 1]) c = sh;
      if (c) {
        out.data[o] = c[0];
        out.data[o + 1] = c[1];
        out.data[o + 2] = c[2];
        out.data[o + 3] = 255;
      }
    }
  }
  ctx.putImageData(out, 0, 0);
  canvas.style.width = `${w * scale}px`;
  canvas.style.height = `${h * scale}px`;
  canvas.setAttribute('aria-label', text);
}

function getGreeting(hour) {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 22) return 'Good evening';
  return 'Good night';
}

function renderClock(force = false) {
  if (!currentSettings || !currentSettings.clock) return;
  const now = new Date();
  const h = now.getHours();
  const mm = String(now.getMinutes()).padStart(2, '0');
  const time = currentSettings.clock24h
    ? `${String(h).padStart(2, '0')}:${mm}`
    : `${h % 12 || 12}:${mm}`;
  const ampm = currentSettings.clock24h ? '' : (h < 12 ? 'AM' : 'PM');
  const date = now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  const greeting = `${getGreeting(now.getHours())} · ${date}`;
  const palette = getActiveTheme().palette;
  const size = CLOCK_SIZES[currentSettings.clockSize] || CLOCK_SIZES.m;
  const key = `${currentSettings.clockSize}|${time}|${ampm}|${greeting}|${palette.uiText}|${palette.accent}`;
  if (!force && key === lastClockText) return;
  lastClockText = key;
  const shadow = palette.ground[palette.ground.length - 1];
  drawPixelText(clockTimeCanvas, time, 12, size.time, palette.uiText, shadow);
  if (digitTimer) clearDigit();
  clockAmPmCanvas.hidden = !ampm;
  if (ampm) drawPixelText(clockAmPmCanvas, ampm, 10, size.small, palette.uiText, shadow);
  drawPixelText(clockGreetCanvas, greeting, 10, size.small, palette.accent, shadow);
}

// Pets may borrow the last digit of the clock. The page keeps the time and takes the digit back by
// itself if they are too slow, so the clock is never wrong for long
const DIGIT_LOAN_MS = 20000;
let digitTimer = null;

// Where the last digit sits: columns in the canvas, and its place on the screen
function digitSlot() {
  const text = clockTimeCanvas.getAttribute('aria-label') || '';
  if (!fontSupports(text) || !clockTimeCanvas.width) return null;
  const col = fontMask(text.slice(0, -1)).w + 1;
  const cols = clockTimeCanvas.width - col;
  const box = clockTimeCanvas.getBoundingClientRect();
  const k = box.width / clockTimeCanvas.width;
  return { col, cols, w: cols * k, h: box.height, x: box.left + (col + cols / 2) * k, y: box.top + box.height / 2 };
}

function clearDigit() {
  const s = digitSlot();
  if (s) clockTimeCanvas.getContext('2d').clearRect(s.col, 0, s.cols, clockTimeCanvas.height);
}

function returnDigit() {
  if (!digitTimer) return;
  clearTimeout(digitTimer);
  digitTimer = null;
  renderClock(true); // whatever time it is by now
}

// The parts of the page that pets play with
const petPage = {
  clock() {
    if (!currentSettings || !currentSettings.clock || document.body.classList.contains('left-sidebar-open')) return null;
    const digit = digitSlot();
    const shelf = clockGreetCanvas.getBoundingClientRect();
    return digit && { digit, shelfTop: shelf.top + 2, shelfBottom: shelf.bottom, shelfLeft: shelf.left, shelfRight: shelf.right };
  },
  takeDigit() {
    const s = digitTimer ? null : digitSlot();
    if (!s) return null;
    const img = document.createElement('canvas');
    img.width = s.cols;
    img.height = clockTimeCanvas.height;
    img.getContext('2d').drawImage(clockTimeCanvas, -s.col, 0);
    digitTimer = setTimeout(returnDigit, DIGIT_LOAN_MS);
    clearDigit();
    return { ...s, img };
  },
  digitAway: () => !!digitTimer,
  returnDigit,
  player() {
    if (nowPlayingEl.hidden || document.body.classList.contains('left-sidebar-open')) return null;
    const b = nowPlayingEl.getBoundingClientRect();
    return { x: b.left, y: b.top, w: b.width, h: b.height };
  },
  sidebar() {
    const open = document.body.classList.contains('sidebar-open');
    const b = (open ? document.getElementById('sidebar') : sidebarToggle).getBoundingClientRect();
    return { open, x: b.left, y: b.top, w: b.width, h: b.height };
  }
};

// ---------- Display settings (clock, rotate, pixel size) ----------
function applyDisplaySettings(s) {
  clockEl.hidden = !s.clock;
  btnClockToggle.textContent = s.clock ? 'On' : 'Off';
  btnClockToggle.classList.toggle('active', s.clock);
  btnClock12.classList.toggle('active', !s.clock24h);
  btnClock24.classList.toggle('active', !!s.clock24h);
  btnClock12.disabled = !s.clock;
  btnClock24.disabled = !s.clock;
  clockSizeGroup.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.clockSize === (s.clockSize || 'm'));
    b.disabled = !s.clock;
  });
  renderClock(true);

  rotateSelect.value = s.rotate;
  rotatePoolSelect.value = s.rotatePool;
  rotatePoolSelect.disabled = s.rotate === 'off';

  pixelSizeGroup.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.size) === Number(s.pixelSize));
  });
  engine.setResolution(s.pixelSize);

  transitionSelect.value = s.transition;
  engine.setTransition(s.transition);

  toggleButtons.forEach((b) => {
    const on = !!s[b.dataset.toggle];
    b.textContent = on ? 'On' : 'Off';
    b.classList.toggle('active', on);
  });
  engine.setParallax(s.parallax);
  engine.setGlow(s.glow);
  updatePixelCursor(getActiveTheme().palette);
  engine.setCursorLight(s.cursorLight);
  applyPetSettings(s);
  engine.setLyricMode(s.lyricsStyle);
  lyricsStyleSelect.value = s.lyricsStyle || 'auto';
  lyricsStyleSelect.disabled = !s.lyrics;

  musicSwitchSelect.value = s.musicSwitch;
  if (document.activeElement !== spotifyClientInput) spotifyClientInput.value = s.spotifyClientId || '';
  renderMusicUi();
}

// ---------- Pixel pets ----------
const petFriends = new Friendships();
const petLayer = new PetLayer(document.getElementById('pets-canvas'), () => {
  const song = !nowPlayingEl.hidden;
  return {
    ...danceScene(),
    play: !!currentSettings && currentSettings.petPlay,
    secrets: !!currentSettings && currentSettings.petSecrets,
    occupied: pageOccupied(),
    water: !!currentSettings && !!getActiveTheme().water,
    tint: currentSettings ? getActiveTheme().palette.ground[1] : null,
    paused: !!currentSettings && Number(currentSettings.speed) === 0,
    // While a song is showing, walk above its progress trail and beside the player box
    lift: song ? window.innerHeight * 0.07 : 0,
    minX: song ? nowPlayingEl.getBoundingClientRect().right + 40 : 0
  };
}, petFriends, petPage);
petFriends.onChange = renderPetFriends;
petFriends.load();

// What the pets should dance to
function danceScene() {
  if (!currentSettings) return {}; // still loading
  if (!currentSettings.petDance) return { player: 'off' };
  if (!songId) return { player: playerState === 'playing' ? 'off' : playerState }; // a podcast
  return { player: playerState, song: songId, ...songStyle() };
}

const songStyle = () => styleFor(genreTrackId === songId ? songGenre : null, currentVibe().vibe);

function renderPetDance() {
  if (!currentSettings) return;
  const { pets, petDance } = currentSettings;
  let text = '';
  if (pets && petDance) {
    if (!spotify.connected) text = 'Connect Spotify below and play a song.';
    else if (playerState !== 'playing' || !songId) text = 'Waiting for a song.';
    else text = `${STYLES[songStyle().style].label} \u00b7 ${genreTrackId === songId && songGenre ? songGenre : 'from the scene'}`;
  }
  petDanceInfo.textContent = text;
}

// ---------- Pet battle ----------
const btnBattle = document.getElementById('btn-battle');
let battlesOn = false;
const BATTLE_CHECK = 10; // seconds between looks at the clock
let battleCheck = 20; // seconds until the first look: nobody wants a battle right in the face

// Typing, reading the album or busy with a menu: not the time for a surprise
function pageOccupied() {
  const { classList } = document.body;
  return !!document.activeElement?.matches('input, textarea, select') || document.getElementById('album').open || classList.contains('sidebar-open') || classList.contains('left-sidebar-open');
}

const canBattle = () => !!currentSettings && currentSettings.pets && (currentSettings.petList || []).length >= 2 && Number(currentSettings.speed) !== 0;

// Called once a second
function battleTimer() {
  if (!canBattle() || !currentSettings.petBattles || document.hidden || pageOccupied() || petLayer.battle || petLayer.planned) return;
  if (--battleCheck > 0) return;
  battleCheck = BATTLE_CHECK;
  claimBattle().then(async (due) => {
    if (due) petLayer.planBattle(await lastMatch());
  });
}

petLayer.onBattle = (battle) => battleStarted(battle.match);

btnBattle.addEventListener('click', async () => {
  if (petLayer.startBattle({ last: await lastMatch() })) setSidebarOpen(false);
});
// ---------- Photo album ----------
const album = new Album();
const albumDialog = document.getElementById('album');
const albumGrid = document.getElementById('album-grid');
const petName = (id) => PETS.find((p) => p.id === id)?.name || id;
const photoWho = (photo) => photo.kinds.map(petName).join(', ');
const photoDay = (photo) => new Date(photo.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

petLayer.onMoment = (moment) => {
  if (!currentSettings || !currentSettings.petPhotos || document.hidden || !album.wants(moment)) return;
  try {
    const src = takePicture([canvas, document.getElementById('pets-canvas')], moment.box);
    album.add({ label: moment.label, kinds: moment.kinds, src });
  } catch {
    // no picture this time; the pets carry on
  }
};
album.onChange = renderAlbum;
album.load();

function renderAlbum() {
  document.getElementById('btn-album').textContent = album.photos.length ? `Open (${album.photos.length})` : 'Open';
  if (!albumDialog.open) return;
  document.getElementById('album-count').textContent = `${album.photos.length} of ${ROOM}. Photos you keep are never replaced by newer ones.`;
  document.getElementById('album-empty').hidden = album.photos.length > 0;
  albumGrid.replaceChildren(...album.photos.map(photoCard));
}

function photoCard(photo) {
  const card = document.createElement('figure');
  card.className = `photo${photo.kept ? ' kept' : ''}`;
  const img = document.createElement('img');
  img.src = photo.src;
  img.alt = `${photo.label}: ${photoWho(photo)}`;
  const text = document.createElement('figcaption');
  const title = document.createElement('strong');
  title.textContent = photo.label;
  const who = document.createElement('span');
  who.className = 'photo-who';
  who.textContent = `${photoWho(photo)} \u00b7 ${photoDay(photo)}`;
  text.append(title, who);
  const actions = document.createElement('div');
  actions.className = 'photo-actions';
  const button = (label, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', onClick);
    actions.appendChild(b);
    return b;
  };
  button(photo.kept ? 'Kept' : 'Keep', () => album.keep(photo.id, !photo.kept)).setAttribute('aria-pressed', String(photo.kept));
  button('Save', () => savePhoto(photo, img));
  button('Delete', () => album.remove(photo.id));
  card.append(img, text, actions);
  return card;
}

// Downloads it as a framed picture with its title underneath
function savePhoto(photo, img) {
  const c = document.createElement('canvas');
  const edge = 16;
  c.width = img.naturalWidth * 2 + edge * 2;
  c.height = img.naturalHeight * 2 + edge * 2 + 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f7f1e3';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, edge, edge, img.naturalWidth * 2, img.naturalHeight * 2);
  ctx.fillStyle = '#2b2438';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(photo.label, edge + 4, c.height - 46, c.width - edge * 2);
  ctx.font = '18px monospace';
  ctx.fillText(`${photoWho(photo)} \u00b7 ${photoDay(photo)}`, edge + 4, c.height - 20, c.width - edge * 2 - 8);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `pets-${photo.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`;
  a.click();
}

document.getElementById('btn-album').addEventListener('click', () => {
  albumDialog.showModal();
  renderAlbum();
});
document.getElementById('album-close').addEventListener('click', () => albumDialog.close());
albumDialog.addEventListener('click', (e) => {
  if (e.target === albumDialog) albumDialog.close(); // outside the pages
});

// ---------- Wardrobe ----------
const wardrobePets = document.getElementById('wardrobe-pets');
const wardrobeCostumes = document.getElementById('wardrobe-costumes');
const btnDressAll = document.getElementById('btn-dress-all');
let dressing = null; // the pet in front of the mirror
let wardrobeShown = ''; // what the buttons were made for

function renderWardrobe() {
  const { petList = [], petOutfits, pets } = currentSettings;
  const outfits = petOutfits || {};
  const list = PETS.filter((p) => petList.includes(p.id));
  document.getElementById('wardrobe').hidden = !pets || !list.length;
  if (!list.length) return;
  if (!list.some((p) => p.id === dressing)) dressing = list[0].id;
  const shown = JSON.stringify([dressing, petList, outfits]);
  if (shown === wardrobeShown) return;
  wardrobeShown = shown;
  const focus = document.activeElement?.dataset?.wardrobe;
  wardrobePets.replaceChildren(
    ...list.map((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `mini-btn${p.id === dressing ? ' active' : ''}`;
      b.dataset.wardrobe = p.id;
      b.setAttribute('aria-pressed', String(p.id === dressing));
      b.textContent = outfits[p.id] ? `${p.name} \u2605` : p.name;
      b.addEventListener('click', () => {
        dressing = p.id;
        renderWardrobe();
      });
      return b;
    })
  );
  const worn = outfits[dressing] || null;
  wardrobeCostumes.replaceChildren(
    ...[{ id: null, name: 'None', desc: 'Just as it is' }, ...COSTUMES].map((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pet-btn${c.id === worn ? ' active' : ''}`;
      b.dataset.wardrobe = `costume-${c.id}`;
      b.title = c.desc;
      b.setAttribute('aria-pressed', String(c.id === worn));
      const icon = document.createElement('canvas');
      icon.setAttribute('aria-hidden', 'true');
      drawPetIcon(icon, dressing, c.id);
      const name = document.createElement('span');
      name.textContent = c.name;
      b.append(icon, name);
      b.addEventListener('click', () => {
        const next = { ...(currentSettings.petOutfits || {}) };
        if (c.id) next[dressing] = c.id;
        else delete next[dressing];
        savePets({ petOutfits: next });
      });
      return b;
    })
  );
  if (focus) document.querySelector(`[data-wardrobe="${focus}"]`)?.focus();
  btnDressAll.textContent = list.every((p) => outfits[p.id]) ? 'Undress everybody' : 'Surprise me: dress everybody';
}

btnDressAll.addEventListener('click', () => {
  const list = currentSettings.petList || [];
  const next = { ...(currentSettings.petOutfits || {}) };
  if (list.every((id) => next[id])) list.forEach((id) => delete next[id]);
  else {
    // Everybody something different, as far as there are costumes
    const bag = [];
    list.forEach((id) => {
      if (!bag.length) bag.push(...COSTUMES.map((c) => c.id).sort(() => Math.random() - 0.5));
      next[id] = bag.pop();
    });
  }
  savePets({ petOutfits: next });
});

// The closest pairs among the pets that are out
function renderPetFriends() {
  const list = (currentSettings && currentSettings.petList) || [];
  const pairs = petFriends.list(list).slice(0, 6);
  const name = (id) => PETS.find((p) => p.id === id)?.name || id;
  petFriendsList.replaceChildren();
  if (!pairs.length) {
    const note = document.createElement('p');
    note.className = 'pets-note';
    note.textContent = list.length < 2 ? 'Pick two or more pets and they can become friends.' : 'None yet. Pets grow closer each time they meet.';
    petFriendsList.appendChild(note);
    return;
  }
  pairs.forEach((pair) => {
    const row = document.createElement('div');
    row.className = `pet-friend level-${pair.level}`;
    const who = document.createElement('span');
    who.textContent = `${name(pair.a)} + ${name(pair.b)}`;
    const how = document.createElement('span');
    how.className = 'pet-friend-level';
    how.textContent = `${'\u2665'.repeat(pair.level + 1)} ${LEVELS[pair.level]}`;
    row.append(who, how);
    petFriendsList.appendChild(row);
  });
}

PETS.forEach((pet) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'pet-btn';
  btn.dataset.pet = pet.id;
  btn.title = pet.desc;
  const icon = document.createElement('canvas');
  icon.setAttribute('aria-hidden', 'true');
  drawPetIcon(icon, pet.id);
  const name = document.createElement('span');
  name.textContent = pet.name;
  btn.append(icon, name);
  btn.addEventListener('click', () => {
    const list = currentSettings.petList || [];
    const petList = list.includes(pet.id) ? list.filter((id) => id !== pet.id) : [...list, pet.id];
    savePets({ petList });
  });
  petGrid.appendChild(btn);
});

petSizeGroup.querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', () => savePets({ petSize: btn.dataset.petSize }));
});

btnPetShow.addEventListener('click', () => {
  if (petLayer.showMe()) setSidebarOpen(false);
});

// Show the change at once, then save, so quick clicks on several pets all count
async function savePets(partial) {
  currentSettings = { ...currentSettings, ...partial };
  applyPetSettings(currentSettings);
  await saveSettings(partial);
}

function applyPetSettings(s) {
  const list = s.petList || [];
  petLayer.configure({ on: s.pets, list, size: s.petSize, outfits: s.petOutfits });
  renderWardrobe();
  renderPetFriends();
  petGrid.classList.toggle('off', !s.pets);
  petGrid.querySelectorAll('button').forEach((b) => {
    const on = list.includes(b.dataset.pet);
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
    b.disabled = !s.pets;
  });
  btnPetShow.disabled = !s.pets || !list.length;
  btnBattle.disabled = !canBattle();
  document.getElementById('battle-note').textContent = list.length < 2 ? 'Needs at least two pets.' : 'Two random teams, every 30 minutes. Show me: a battle now. Esc stops it.';
  if (!s.petBattles) petLayer.planned = null;
  if (battlesOn && !s.petBattles) petLayer.stopBattle(); // just switched off
  battlesOn = s.petBattles;
  petSizeGroup.querySelectorAll('button').forEach((b) => {
    b.classList.toggle('active', b.dataset.petSize === (s.petSize || 's'));
    b.disabled = !s.pets;
  });
  renderPetDance();
}

// ---------- Spotify auto-music ----------
const MUSIC_STATE_KEY = 'musicState';
const MUSIC_CACHE_KEY = 'musicCache';
const MUSIC_COOLDOWN_MS = 10 * 60 * 1000; // change music at most every 10 minutes
const PLAYLIST_CACHE_MS = 7 * 24 * 60 * 60 * 1000;
let musicTimer = null;
let pendingMusicSwitch = false; // vibe changed: switch when the current song ends
let musicBusy = false;
let lastPlayer = null;
// What Spotify last told us: 'playing', 'paused', or 'unknown' (hidden tab, song just ended, errors)
let playerState = 'unknown';
let songId = null; // null for podcasts: nobody dances to those
let lastArtUrl = '';
let playerSync = null; // { progressMs, durationMs, playing, at } for smooth progress between polls
let volumeDragging = false;
let volumeTimer = null;

function songProgressMs() {
  if (!playerSync) return 0;
  const ms = playerSync.progressMs + (playerSync.playing ? performance.now() - playerSync.at : 0);
  return Math.min(playerSync.durationMs, ms);
}

engine.setMusicProgress(() => {
  if (!playerSync || nowPlayingEl.hidden || !playerSync.durationMs) return null;
  return { fraction: songProgressMs() / playerSync.durationMs, playing: playerSync.playing };
});

function formatMs(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function updateSongTime() {
  if (!playerSync || nowPlayingEl.hidden) return;
  npTime.textContent = `${formatMs(songProgressMs())} / ${formatMs(playerSync.durationMs)}`;
  // Vibe changed earlier: start the new music right as this song ends
  if (pendingMusicSwitch && playerSync.playing && playerSync.durationMs - songProgressMs() < 1500) {
    pendingMusicSwitch = false;
    updateMusic(false, { atSongEnd: true });
    return;
  }
  // Song finished: fetch the next one straight away
  if (playerSync.playing && songProgressMs() >= playerSync.durationMs - 300) {
    playerSync.playing = false;
    playerState = 'unknown'; // not a pause: the next song is on its way
    setTimeout(refreshNowPlaying, 1200);
  }
}

const localGet = (key) =>
  new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.storage) return resolve(undefined);
    chrome.storage.local.get([key], (r) => resolve(r[key]));
  });
const localSet = (obj) =>
  new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.storage) return resolve();
    chrome.storage.local.set(obj, resolve);
  });

function setMusicStatus(text, isError = false) {
  musicStatusEl.textContent = text || '';
  musicStatusEl.classList.toggle('error', isError);
}

// Play something and confirm the device really started it
async function playAndVerify(kind, uri, label, { manual, artist = '' }) {
  const pref = currentSettings.musicDevice;
  const device = kind === 'track' ? await spotify.playTrack(uri, pref, artist) : await spotify.playContext(uri, pref);
  setMusicStatus(`Starting "${label}"${device ? ` on ${device}` : ''}...`);
  const check = await spotify.verifyPlaying(uri);
  refreshNowPlaying();
  if (!check.ok) {
    const where = device || 'your Spotify player';
    const err = new Error(
      `Spotify accepted the request, but ${where} didn't start playing. ` +
        (/web player/i.test(where)
          ? 'Open the Spotify Web Player tab and press play there once (browsers block sound until you click a page). If it still stays at 0:00, use the Spotify desktop app instead.'
          : 'Open the Spotify app on that device and press play once.')
    );
    err.code = 'NOT_STARTED';
    throw err;
  }
  if (manual) {
    // The user chose this: Auto music must not replace it for a while
    const { vibe, time } = currentVibe();
    const changeKey = currentSettings.musicSwitch === 'time' ? time : `${vibe}|${time}`;
    await localSet({ [MUSIC_STATE_KEY]: { changeKey, at: Date.now(), uri, manual: true } });
  }
  noDeviceHelp.hidden = true;
  return device;
}

// What to play once a Spotify player shows up (set when playing failed for lack of one)
let pendingPlay = null;

function showMusicError(e, retry = null) {
  if (e && e.code === 'NO_DEVICE') {
    noDeviceHelp.hidden = false;
    pendingPlay = retry;
  }
  setMusicStatus((e && e.message) || String(e), true);
}

// After opening the app or web player: wait for it to register, then play what was asked
let waitingForDevice = false;
async function waitForDevice(label) {
  if (waitingForDevice) return;
  waitingForDevice = true;
  deviceWaitEl.textContent = `Waiting for ${label}...`;
  const until = Date.now() + 25000;
  try {
    while (Date.now() < until) {
      await new Promise((r) => setTimeout(r, 1500));
      const list = await spotify.devices().catch(() => null);
      const devices = ((list && list.devices) || []).filter((d) => !d.is_restricted);
      if (devices.length) {
        deviceWaitEl.textContent = '';
        noDeviceHelp.hidden = true;
        await refreshDevices();
        const retry = pendingPlay;
        pendingPlay = null;
        if (retry) retry();
        else setMusicStatus(`Spotify is ready on ${devices[0].name}.`);
        return;
      }
    }
    deviceWaitEl.textContent = '';
    setMusicStatus(
      `${label} still isn't showing up. In the Spotify app press play on any song once, and check it's signed in to the same Spotify account you connected here.`,
      true
    );
  } finally {
    waitingForDevice = false;
  }
}

// List open Spotify players so the user can choose where music plays
async function refreshDevices() {
  if (!spotify.connected) return;
  try {
    const list = await spotify.devices();
    const devices = ((list && list.devices) || []).filter((d) => !d.is_restricted);
    musicDeviceSelect.innerHTML = '';
    if (!devices.length) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'No Spotify player open';
      musicDeviceSelect.appendChild(opt);
      noDeviceHelp.hidden = false;
      return;
    }
    noDeviceHelp.hidden = true;
    const auto = document.createElement('option');
    auto.value = '';
    auto.textContent = 'Whichever is active';
    musicDeviceSelect.appendChild(auto);
    devices.forEach((d) => {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = `${d.name} (${d.type})${d.is_active ? ' \u25CF' : ''}`;
      musicDeviceSelect.appendChild(opt);
    });
    const preferred = currentSettings.musicDevice;
    musicDeviceSelect.value = devices.some((d) => d.id === preferred) ? preferred : '';
  } catch (e) {
    setMusicStatus(e.message, true);
  }
}

function currentVibe() {
  const vibe = vibeFor(getActiveTheme());
  const time = timeOfDay();
  return { vibe, time, key: `${vibe}|${time}` };
}

function renderMusicUi() {
  if (!currentSettings) return;
  const connected = spotify.connected;
  spotifySetup.hidden = connected;
  btnSpotifyConnect.textContent = connected ? 'Disconnect' : 'Connect';
  btnSpotifyConnect.classList.toggle('accent', !connected);
  const redirect = getRedirectUrl();
  if (redirect) spotifyRedirectEl.textContent = redirect;
  btnCopyRedirect.disabled = !redirect;
  [btnMusicNow, btnMusicPin, musicSwitchSelect, musicVolume, musicSearchInput].forEach((el) => {
    el.disabled = !connected;
  });
  const { vibe, time } = currentVibe();
  const pinned = currentSettings.musicPins && currentSettings.musicPins[vibe] ? ' · pinned' : '';
  musicVibeEl.textContent = `${VIBES[vibe].label} · ${TIMES[time].label}${pinned}`;
  if (!spotify.available) setMusicStatus('Spotify works when this is loaded as an extension.');
}

function scheduleMusicUpdate() {
  clearTimeout(musicTimer);
  musicTimer = setTimeout(() => updateMusic(false), 1500);
}

async function findPlaylistUri(vibe, time) {
  const pinned = currentSettings.musicPins && currentSettings.musicPins[vibe];
  if (pinned) return { uri: pinned, name: 'your pinned playlist' };
  const query = musicQuery(vibe, time);
  const cache = (await localGet(MUSIC_CACHE_KEY)) || {};
  const hit = cache[query];
  if (hit && Date.now() - hit.at < PLAYLIST_CACHE_MS) return hit;
  const found = await spotify.searchPlaylist(query);
  if (!found) throw new Error(`No playlist found for "${query}".`);
  cache[query] = { ...found, at: Date.now() };
  await localSet({ [MUSIC_CACHE_KEY]: cache });
  return found;
}

// Start music for the current scene & time when needed (force = user asked for it)
async function updateMusic(force, opts = {}) {
  renderMusicUi();
  if (!currentSettings || !spotify.connected || musicBusy) return;
  if (!force && (!currentSettings.music || document.visibilityState !== 'visible')) return;
  const { vibe, time, key } = currentVibe();
  const mode = currentSettings.musicSwitch;
  const changeKey = mode === 'time' ? time : key;
  if (!force) {
    if (mode === 'manual') return;
    const state = (await localGet(MUSIC_STATE_KEY)) || {};
    if (state.changeKey === changeKey) return;
    if (state.at && Date.now() - state.at < MUSIC_COOLDOWN_MS) return;
    if (state.manual && Date.now() - state.at < 60 * 60 * 1000) return; // user picked music in the last hour
    // Something the user started themselves is playing: leave it alone
    const live = await spotify.playerState().catch(() => null);
    if (live && live.is_playing) {
      const liveUri = (live.context && live.context.uri) || (live.item && live.item.uri);
      if (liveUri && liveUri !== state.uri) return;
      // Never cut a song off: wait for it to finish, then switch
      const remaining = ((live.item && live.item.duration_ms) || 0) - (live.progress_ms || 0);
      if (!opts.atSongEnd && remaining > 4000) {
        if (!pendingMusicSwitch) setMusicStatus(`New vibe (${VIBES[vibe].label} · ${TIMES[time].label}): music changes after this song.`);
        pendingMusicSwitch = true;
        return;
      }
    }
  }
  pendingMusicSwitch = false;
  musicBusy = true;
  try {
    const playlist = await findPlaylistUri(vibe, time);
    setMusicStatus(`Finding music for ${VIBES[vibe].label.toLowerCase()} · ${TIMES[time].label.toLowerCase()}...`);
    await localSet({ [MUSIC_STATE_KEY]: { changeKey, at: Date.now(), uri: playlist.uri } });
    const device = await playAndVerify('playlist', playlist.uri, playlist.name, { manual: false });
    setMusicStatus(`Playing "${playlist.name}"${device ? ` on ${device}` : ''}.`);
    setTimeout(refreshNowPlaying, 800);
    noDeviceHelp.hidden = true;
  } catch (e) {
    showMusicError(e, () => updateMusic(true));
  } finally {
    musicBusy = false;
  }
}

function drawPixelArt(url) {
  if (!url || url === lastArtUrl) return;
  lastArtUrl = url;
  const img = new Image();
  img.onload = () => {
    const ctx = npArt.getContext('2d');
    ctx.imageSmoothingEnabled = true; // average down to 16x16, then show it with crisp pixels
    ctx.clearRect(0, 0, 16, 16);
    ctx.drawImage(img, 0, 0, 16, 16);
  };
  img.src = url;
}

// ---------- Karaoke lyrics ----------
const LYRICS_RETRY_MS = 30 * 1000;
let lyricsTrackId = null;
let lyricsData = null;

function setLyricsInfo(text) {
  if (lyricsInfoEl) lyricsInfoEl.textContent = text;
}

async function loadLyricsFor(item) {
  if (!currentSettings || !currentSettings.lyrics) return;
  const id = item.id || item.uri;
  if (id === lyricsTrackId) return;
  lyricsTrackId = id;
  lyricsData = null;
  if (item.type === 'episode') {
    setLyricsInfo('');
    return;
  }
  setLyricsInfo('looking...');
  try {
    const result = await getLyrics({
      id,
      title: item.name,
      artist: (item.artists && item.artists[0] && item.artists[0].name) || '',
      album: (item.album && item.album.name) || '',
      durationMs: item.duration_ms
    });
    if (lyricsTrackId !== id) return; // song changed meanwhile
    lyricsData = result;
    setLyricsInfo(result.status === 'synced' ? 'synced ♪' : result.status === 'instrumental' ? 'instrumental' : 'none for this song');
  } catch {
    if (lyricsTrackId !== id) return;
    setLyricsInfo('lyrics unavailable');
    // Let the now-playing poll try this song again in a while
    setTimeout(() => {
      if (lyricsTrackId === id && !lyricsData) lyricsTrackId = null;
    }, LYRICS_RETRY_MS);
  }
}

engine.setLyrics(() => {
  if (!currentSettings || !currentSettings.lyrics || !lyricsData || lyricsData.status !== 'synced') return null;
  if (!playerSync || nowPlayingEl.hidden) return null;
  return { lines: lyricsData.lines, ms: songProgressMs() + 200, playing: playerSync.playing, title: npTitle.textContent };
});

// ---------- Genre, for the dancing pets ----------
const GENRE_RETRY_MS = 60000;
let genreTrackId = null;
let songGenre = null;

async function loadGenreFor(item) {
  if (!songId || !currentSettings || !currentSettings.pets || !currentSettings.petDance) return;
  const id = songId;
  if (id === genreTrackId) return;
  genreTrackId = id;
  songGenre = null;
  try {
    const genre = await getGenre({ id, title: item.name, artists: (item.artists || []).map((a) => a.name) });
    if (genreTrackId !== id) return; // song changed meanwhile
    songGenre = genre;
    renderPetDance();
  } catch {
    // Offline or told to slow down: the scene decides for now, and a later poll tries again
    setTimeout(() => {
      if (genreTrackId === id && !songGenre) genreTrackId = null;
    }, GENRE_RETRY_MS);
  }
}

async function refreshNowPlaying() {
  if (!spotify.connected || document.visibilityState !== 'visible') {
    playerState = 'unknown';
    nowPlayingEl.hidden = true;
    return;
  }
  try {
    const st = await spotify.playerState();
    lastPlayer = st;
    const item = st && st.item;
    if (!item) {
      playerState = 'unknown';
      renderPetDance();
      nowPlayingEl.hidden = true;
      playerSync = null;
      setLyricsInfo('');
      return;
    }
    nowPlayingEl.hidden = false;
    loadLyricsFor(item);
    playerState = st.is_playing ? 'playing' : 'paused';
    songId = item.type === 'episode' ? null : item.id || item.uri;
    loadGenreFor(item);
    renderPetDance();
    playerSync = {
      progressMs: st.progress_ms || 0,
      durationMs: item.duration_ms || 1,
      playing: !!st.is_playing,
      at: performance.now()
    };
    updateSongTime();
    const dev = st.device;
    if (dev && !volumeDragging) {
      const canVolume = dev.supports_volume !== false && dev.volume_percent !== null && dev.volume_percent !== undefined;
      musicVolume.disabled = !canVolume;
      if (canVolume) musicVolume.value = String(dev.volume_percent);
      setVolumeMeter(canVolume ? dev.volume_percent : 0);
      musicVolumeValue.textContent = canVolume ? `${dev.volume_percent}%` : 'n/a';
      musicVolume.title = canVolume ? `Volume on ${dev.name}` : `${dev.name} doesn't allow volume control from here`;
    }
    npTitle.textContent = item.name;
    npArtist.textContent = (item.artists || []).map((a) => a.name).join(', ') || (item.show && item.show.name) || '';
    npPlay.innerHTML = st.is_playing ? '&#10074;&#10074;' : '&#9654;';
    npPlay.setAttribute('aria-label', st.is_playing ? 'Pause' : 'Play');
    const images = (item.album && item.album.images) || item.images || [];
    const art = images[images.length - 1] || images[0];
    if (art) drawPixelArt(art.url);
  } catch (e) {
    playerState = 'unknown';
    if (e.status === 401 || !spotify.connected) renderMusicUi();
  }
}

async function playerAction(fn) {
  try {
    await fn();
  } catch (e) {
    if (e.status === 404) e.code = 'NO_DEVICE';
    showMusicError(e);
  }
  setTimeout(refreshNowPlaying, 500);
}

async function toggleSetting(key) {
  currentSettings = await saveSettings({ [key]: !currentSettings[key] });
  applyDisplaySettings(currentSettings);
  if (key === 'lyrics') {
    lyricsTrackId = null;
    lyricsData = null;
    setLyricsInfo('');
    if (currentSettings.lyrics) refreshNowPlaying();
  }
  if ((key === 'petDance' || key === 'pets') && currentSettings[key]) refreshNowPlaying();
  if (key === 'music' && currentSettings.music) {
    if (!spotify.connected) setMusicStatus('Connect Spotify first.', true);
    else updateMusic(true);
  }
}

function formatSpeed(value) {
  const n = Number(value);
  return n === 0 ? 'Paused' : `${n}x`;
}

function applySpeed(value) {
  const n = Number.isFinite(Number(value)) ? Number(value) : 1;
  engine.setUserSpeed(n);
  speedSlider.value = String(n);
  speedValueEl.textContent = formatSpeed(n);
}

// ---------- Pixel mouse cursor (drawn in the scene's colours) ----------
const CURSOR_ARROW = [
  'X...........',
  'XX..........',
  'XOX.........',
  'XOOX........',
  'XOOOX.......',
  'XOOOOX......',
  'XOOOOOX.....',
  'XOOOOOOX....',
  'XOOOOOOOX...',
  'XOOOOOOOOX..',
  'XOOOOOXXXXX.',
  'XOOXOOX.....',
  'XOX.XOOX....',
  'XX..XOOX....',
  'X....XOOX...',
  '.....XOOX...',
  '......XX....'
];
const CURSOR_HAND = [
  '.....XX.........',
  '....XOOX........',
  '....XOOX........',
  '....XOOX........',
  '....XOOXXX......',
  '....XOOXOOXXX...',
  '....XOOXOOXOOXX.',
  '.XX.XOOXOOXOOXOX',
  'XOOXXOOOOOOOOXOX',
  'XOOOXOOOOOOOOOOX',
  '.XOOOOOOOOOOOOOX',
  '..XOOOOOOOOOOOOX',
  '..XOOOOOOOOOOOX.',
  '...XOOOOOOOOOOX.',
  '....XAAAAAAAAX..',
  '.....XAAAAAAAX..',
  '.....XXXXXXXXX..'
];
let lastCursorKey = '';

function cursorUrl(rows, colors, scale = 1) {
  const c = document.createElement('canvas');
  c.width = rows[0].length * scale;
  c.height = rows.length * scale;
  const ctx = c.getContext('2d');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = colors[row[x]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  return c.toDataURL('image/png');
}

function updatePixelCursor(palette) {
  const on = !!(currentSettings && currentSettings.pixelCursor);
  document.body.classList.toggle('pixel-cursor', on);
  if (!on) return;
  const outline = palette.ground[palette.ground.length - 1];
  const key = `${palette.uiText}|${palette.accent}|${outline}`;
  if (key === lastCursorKey) return;
  lastCursorKey = key;
  const colors = { X: outline, O: palette.uiText, A: palette.accent };
  const root = document.documentElement.style;
  root.setProperty('--cursor-arrow', `url(${cursorUrl(CURSOR_ARROW, colors)}) 0 0, auto`);
  root.setProperty('--cursor-hand', `url(${cursorUrl(CURSOR_HAND, colors)}) 6 0, pointer`);
}

function applyThemeToUI(theme, settings) {
  updatePixelCursor(theme.palette);
  const root = document.documentElement.style;
  root.setProperty('--accent', theme.palette.accent);
  root.setProperty('--accent2', theme.palette.accent2);
  root.setProperty('--ui-bg', theme.palette.uiBg);
  root.setProperty('--ui-text', theme.palette.uiText);
  root.setProperty('--ui-muted', theme.palette.uiMuted);
  root.setProperty('--ui-border', theme.palette.uiBorder);

  const meta = document.getElementById('meta-theme-color');
  if (meta) meta.setAttribute('content', theme.palette.sky[0]);

  if (theme.worldIndex) {
    document.getElementById('anim-num').textContent = `W${String(theme.worldIndex).padStart(3, '0')}/${WORLD_ANIMATIONS.length}`;
    document.getElementById('anim-name').textContent = theme.name;
    const cat = WORLD_CATEGORIES.find((c) => c.id === theme.category);
    document.getElementById('anim-sub').textContent = `${cat?.name || 'World'} · Places & Worlds`;
  } else {
    document.getElementById('anim-num').textContent = `#${String(theme.id).padStart(3, '0')}/${ANIMATIONS.length}`;
    document.getElementById('anim-name').textContent = theme.name;

    if (theme.mood === 'gallery') {
      document.getElementById('anim-sub').textContent = 'Environment gallery';
    } else if (theme.id === 50) {
      document.getElementById('anim-sub').textContent = 'Bonus #50 · Special';
    } else {
      const dayObj = DAYS.find((d) => d.id === theme.day);
      const moodObj = MOODS.find((m) => m.id === theme.mood);
      const autoTag = settings.dayOverride === 'auto' ? ' (Auto)' : '';
      document.getElementById('anim-sub').textContent = `${dayObj?.name || ''}${autoTag} · ${moodObj?.name || ''}`;
    }
  }

  engine.setTheme(theme);
  scheduleMusicUpdate();
  updateTabAppearance(theme);
  renderClock(true);
  renderControls(settings, theme);
  renderWorldsSection(theme);
}

function renderControls(settings, activeTheme) {
  const effectiveDay = getEffectiveDay(settings.dayOverride);
  const inMoodMode = !activeTheme.worldIndex;

  // Moods
  const makeMood = (m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mood-btn';
    btn.textContent = `${m.icon} ${m.name}`;
    btn.title = m.desc;
    btn.addEventListener('click', async () => {
      await selectTheme({ mood: m.id, specialId: null, worldId: null });
    });
    return btn;
  };
  const byDay = inMoodMode && activeTheme.id !== 50 && settings.specialId === null;
  renderButtons(moodGrid, MOODS, makeMood, (m) => byDay && activeTheme.mood === m.id);

  // Days
  btnDayAuto.classList.toggle('active', inMoodMode && settings.dayOverride === 'auto' && settings.specialId === null);
  const makeDay = (d) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'day-btn';
    btn.textContent = d.short;
    btn.title = d.name;
    btn.addEventListener('click', async () => {
      await selectTheme({ dayOverride: d.id, specialId: null, worldId: null });
    });
    return btn;
  };
  renderButtons(dayGrid, DAYS, makeDay, (d) => byDay && effectiveDay === d.id);

  btnSpecial50.classList.toggle('active', inMoodMode && activeTheme.id === 50);

  // Gallery 1..50
  const makeItem = (anim) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'gallery-item';
    item.textContent = `#${anim.id}`;
    item.title = `#${anim.id}: ${anim.name}`;
    item.addEventListener('click', async () => {
      await selectTheme({ specialId: anim.id, worldId: null });
    });
    return item;
  };
  renderButtons(galleryGrid, ANIMATIONS, makeItem, (anim) => inMoodMode && anim.id === activeTheme.id);
}

function renderWorldsSection(activeTheme) {
  const makeCat = (cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-btn';
    btn.textContent = cat.name;
    btn.addEventListener('click', () => {
      activeWorldCategory = cat.id;
      renderWorldsSection(getActiveTheme());
    });
    return btn;
  };
  renderButtons(worldCatsEl, WORLD_CATEGORIES, makeCat, (cat) => cat.id === activeWorldCategory);

  const q = worldSearchQuery.trim().toLowerCase();
  const filtered = WORLD_ANIMATIONS.filter((w) => {
    const catOk = activeWorldCategory === 'all' || w.category === activeWorldCategory;
    const queryOk = !q || w.name.toLowerCase().includes(q) || w.category.toLowerCase().includes(q);
    return catOk && queryOk;
  });

  const makeWorld = (w) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'world-item';

    const title = document.createElement('span');
    title.textContent = w.name;
    const num = document.createElement('span');
    num.className = 'world-item-num';
    num.textContent = `#${String(w.worldIndex).padStart(2, '0')}`;

    btn.appendChild(title);
    btn.appendChild(num);
    btn.addEventListener('click', async () => {
      await selectTheme({ worldId: w.id });
    });
    return btn;
  };
  renderButtons(worldsListEl, filtered, makeWorld, (w) => activeTheme.worldIndex === w.worldIndex);
}

function getFaviconUrl(pageUrl) {
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
    const url = new URL(chrome.runtime.getURL('/_favicon/'));
    url.searchParams.set('pageUrl', pageUrl);
    url.searchParams.set('size', '32');
    return url.toString();
  }
  return null;
}

function createSiteCard(site, isCustom, customIndex) {
  const card = document.createElement('a');
  card.className = 'site-card';
  card.href = site.url;
  card.title = `${site.title}\n${site.url}`;

  const iconBox = document.createElement('div');
  iconBox.className = 'site-icon';
  const letter = (site.title || site.url || '?').trim().charAt(0).toUpperCase();

  const favUrl = getFaviconUrl(site.url);
  if (favUrl) {
    const img = document.createElement('img');
    img.src = favUrl;
    img.alt = '';
    img.addEventListener('error', () => {
      iconBox.textContent = letter;
    });
    iconBox.appendChild(img);
  } else {
    iconBox.textContent = letter;
  }

  const titleEl = document.createElement('span');
  titleEl.className = 'site-title';
  titleEl.textContent = site.title || site.url;

  card.appendChild(iconBox);
  card.appendChild(titleEl);

  if (isCustom) {
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'site-remove';
    removeBtn.textContent = '×';
    removeBtn.title = 'Remove shortcut';
    removeBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const updated = [...(currentSettings.customSites || [])];
      updated.splice(customIndex, 1);
      currentSettings = await saveSettings({ customSites: updated });
      renderSuggestedSites(currentSettings);
    });
    card.appendChild(removeBtn);
  }

  return card;
}

function getSiteKey(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return null;
  }
}

function getCleanSiteLabel(site) {
  const raw = (site.title || '').trim();
  if (raw) return raw;
  try {
    return new URL(site.url).hostname.replace(/^www\./, '');
  } catch {
    return site.url;
  }
}

function getBraveTopSites() {
  return new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.topSites && chrome.topSites.get) {
      chrome.topSites.get((sites) => resolve(Array.isArray(sites) ? sites : []));
    } else {
      resolve([]);
    }
  });
}

function getBraveHistorySites() {
  return new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.history && chrome.history.search) {
      chrome.history.search(
        { text: '', maxResults: 200, startTime: Date.now() - 1000 * 60 * 60 * 24 * 90 },
        (items) => {
          if (!Array.isArray(items)) return resolve([]);
          const byHost = new Map();
          for (const item of items) {
            const host = getSiteKey(item.url);
            if (!host) continue;
            // Skip transient search results pages in favor of actual destination sites
            if (host === 'search.brave.com' && item.url.includes('/search?')) continue;
            const prev = byHost.get(host);
            const score = (item.visitCount || 1);
            if (!prev || score > prev.score) {
              const originUrl = new URL(item.url).origin;
              byHost.set(host, {
                title: item.title || host,
                url: item.visitCount > 1 ? originUrl : item.url,
                score
              });
            } else {
              prev.score += score;
            }
          }
          const ranked = [...byHost.values()].sort((a, b) => b.score - a.score);
          resolve(ranked);
        }
      );
    } else {
      resolve([]);
    }
  });
}

function getBraveBookmarkSites() {
  return new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.bookmarks && chrome.bookmarks.getRecent) {
      chrome.bookmarks.getRecent(16, (nodes) => {
        if (!Array.isArray(nodes)) return resolve([]);
        resolve(nodes.filter((n) => n.url && getSiteKey(n.url)));
      });
    } else {
      resolve([]);
    }
  });
}

async function fetchBraveSuggestedSites(existingCustom) {
  const seen = new Set(existingCustom.map((s) => getSiteKey(s.url)).filter(Boolean));
  const collected = [];

  const addUnique = (list) => {
    for (const item of list) {
      const key = getSiteKey(item.url);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      collected.push({ title: getCleanSiteLabel(item), url: item.url });
      if (collected.length >= 12) break;
    }
  };

  const topSites = await getBraveTopSites();
  addUnique(topSites);

  if (collected.length < 8) {
    const historySites = await getBraveHistorySites();
    addUnique(historySites);
  }

  if (collected.length < 8) {
    const bookmarkSites = await getBraveBookmarkSites();
    addUnique(bookmarkSites);
  }

  return collected;
}

async function renderSuggestedSites(settings) {
  const customSites = settings.customSites || [];
  const braveSites = await fetchBraveSuggestedSites(customSites);
  sitesGrid.innerHTML = '';

  customSites.forEach((site, idx) => {
    sitesGrid.appendChild(createSiteCard(site, true, idx));
  });

  const remaining = Math.max(0, 8 - customSites.length);
  braveSites.slice(0, remaining).forEach((site) => {
    sitesGrid.appendChild(createSiteCard(site, false, -1));
  });

  if (customSites.length === 0 && braveSites.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'sites-empty';
    empty.textContent = 'No Brave sites found yet — use + Add to pin sites.';
    sitesGrid.appendChild(empty);
  }
}

function getBraveBookmarksBar() {
  return new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.bookmarks && chrome.bookmarks.getTree) {
      chrome.bookmarks.getTree((tree) => {
        if (!Array.isArray(tree) || !tree[0]) return resolve([]);
        const rootChildren = tree[0].children || [];
        const barNode = rootChildren[0];
        const items = [];
        const walk = (node) => {
          if (!node) return;
          if (node.url && getSiteKey(node.url)) {
            items.push({ title: node.title || getCleanSiteLabel(node), url: node.url });
          }
          if (Array.isArray(node.children)) {
            node.children.forEach(walk);
          }
        };
        walk(barNode);
        if (items.length === 0) {
          rootChildren.slice(1).forEach(walk);
        }
        resolve(items);
      });
    } else {
      resolve([]);
    }
  });
}

async function renderBookmarks() {
  const bookmarks = await getBraveBookmarksBar();
  bookmarksListEl.innerHTML = '';

  if (bookmarks.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'sites-empty';
    empty.textContent = 'No bookmarks found in Brave.';
    bookmarksListEl.appendChild(empty);
    return;
  }

  bookmarks.forEach((bm) => {
    const pill = document.createElement('a');
    pill.className = 'bookmark-pill';
    pill.href = bm.url;
    pill.title = `${bm.title}\n${bm.url}`;

    const fav = getFaviconUrl(bm.url);
    if (fav) {
      const img = document.createElement('img');
      img.src = fav;
      img.alt = '';
      img.addEventListener('error', () => img.remove());
      pill.appendChild(img);
    }

    const label = document.createElement('span');
    label.textContent = bm.title;
    pill.appendChild(label);
    bookmarksListEl.appendChild(pill);
  });
}

function normalizeUrl(input) {
  const trimmed = input.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(trimmed)) return `https://${trimmed}`;
  return null;
}

// Event listeners
sidebarToggle.addEventListener('click', () => setSidebarOpen(true));
sidebarClose.addEventListener('click', () => setSidebarOpen(false));
tabScenes.addEventListener('click', () => setSidebarTab('scenes'));
tabSpotify.addEventListener('click', () => setSidebarTab('spotify'));
tabSettings.addEventListener('click', () => setSidebarTab('settings'));
leftArrowBar.addEventListener('click', () => setLeftSidebarOpen(true));
leftSidebarClose.addEventListener('click', () => setLeftSidebarOpen(false));

canvas.addEventListener('click', (e) => {
  const rightOpen = document.body.classList.contains('sidebar-open');
  const leftOpen = document.body.classList.contains('left-sidebar-open');
  if (rightOpen) setSidebarOpen(false);
  if (leftOpen) setLeftSidebarOpen(false);
  if (rightOpen || leftOpen) return;
  if (petLayer.click(e.clientX, e.clientY)) return;
  const p = engine.screenToScene(e.clientX, e.clientY, window.innerWidth, window.innerHeight);
  // Clicking the song trail at the bottom jumps to that point in the song
  const seekTo = engine.musicTrailHit(p.x, p.y);
  if (seekTo !== null && playerSync) {
    const ms = seekTo * playerSync.durationMs;
    playerSync.progressMs = ms;
    playerSync.at = performance.now();
    spotify.seek(ms).catch((err) => setMusicStatus(err.message, true));
    return;
  }
  if (currentSettings?.clickFx) engine.interact(p.x, p.y);
  petLayer.call(e.clientX);
});

// Pointer drives parallax and the night lantern
// Tell the pets that somebody is there. Browsers also report moves when the mouse is still (the page
// changed under it), and a desk can shake a little: neither counts
let seenAt = null;
let hiddenSince = 0;
window.addEventListener(
  'pointermove',
  (e) => {
    if (seenAt && Math.hypot(e.clientX - seenAt.x, e.clientY - seenAt.y) < 5) return;
    const first = !seenAt;
    seenAt = { x: e.clientX, y: e.clientY };
    if (!first) petLayer.touch();
  },
  { capture: true, passive: true }
);
['pointerdown', 'keydown', 'wheel'].forEach((type) => window.addEventListener(type, () => petLayer.touch(), { capture: true, passive: true }));

window.addEventListener('pointermove', (e) => {
  engine.setPointer(e.clientX / window.innerWidth, e.clientY / window.innerHeight, true);
  const onScene = e.target === canvas;
  petLayer.setPointer(e.clientX, e.clientY, onScene);
  canvas.classList.toggle('over-pet', onScene && !!petLayer.petAt(e.clientX, e.clientY));
});
function pointerLeft() {
  engine.setPointer(0.5, 0.5, false);
  petLayer.setPointer(0, 0, false);
}
document.addEventListener('pointerleave', pointerLeft);
document.documentElement.addEventListener('mouseleave', pointerLeft);

document.addEventListener('keydown', (e) => {
  const activeTag = document.activeElement?.tagName;
  const typing = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
  // Ctrl / Alt / Cmd combinations belong to the browser (Ctrl+L = address bar)
  const plain = !typing && !e.ctrlKey && !e.altKey && !e.metaKey;
  if (albumDialog.open) return; // it closes itself on Escape, and no other keys work through it
  if (e.key === 'Escape') {
    if (petLayer.battle && !document.body.classList.contains('sidebar-open') && !document.body.classList.contains('left-sidebar-open')) petLayer.stopBattle();
    if (document.body.classList.contains('sidebar-open')) setSidebarOpen(false);
    if (document.body.classList.contains('left-sidebar-open')) setLeftSidebarOpen(false);
  } else if (plain && (e.key === 's' || e.key === 'S')) {
    e.preventDefault();
    setSidebarOpen(!document.body.classList.contains('sidebar-open'));
  } else if (plain && (e.key === 'l' || e.key === 'L') && currentSettings && !e.repeat) {
    // Shuffle to a random scene, like the Shuffle buttons
    e.preventDefault();
    const pick = pickRandomScene(currentSettings.rotatePool || 'all', getActiveTheme());
    selectTheme(pick.sel);
  } else if (plain && (e.key === 'b' || e.key === 'B')) {
    e.preventDefault();
    setLeftSidebarOpen(!document.body.classList.contains('left-sidebar-open'));
  } else if (plain && spotify.connected) {
    // Music keys: Space play/pause, Shift+Left/Right previous/next song
    if (e.code === 'Space') {
      if (document.activeElement?.closest('button, a')) return; // Space presses the focused button
      e.preventDefault();
      if (!e.repeat) npPlay.click();
    } else if (e.shiftKey && e.key === 'ArrowRight') {
      e.preventDefault();
      npNext.click();
    } else if (e.shiftKey && e.key === 'ArrowLeft') {
      e.preventDefault();
      npPrev.click();
    }
  }
});

searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const query = searchInput.value.trim();
  if (!query) return;
  const directUrl = normalizeUrl(query);
  window.location.href = directUrl || `https://search.brave.com/search?q=${encodeURIComponent(query)}`;
});

addSiteToggle.addEventListener('click', () => {
  addSiteForm.classList.toggle('hidden');
  if (!addSiteForm.classList.contains('hidden')) {
    siteTitleInput.focus();
  }
});

addSiteForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = siteTitleInput.value.trim();
  const rawUrl = siteUrlInput.value.trim();
  if (!title || !rawUrl) return;
  const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  const updated = [...(currentSettings.customSites || []), { title, url }];
  currentSettings = await saveSettings({ customSites: updated });
  siteTitleInput.value = '';
  siteUrlInput.value = '';
  addSiteForm.classList.add('hidden');
  renderSuggestedSites(currentSettings);
});

btnDayAuto.addEventListener('click', async () => {
  await selectTheme({ dayOverride: 'auto', specialId: null, worldId: null });
});

btnSpecial50.addEventListener('click', async () => {
  await selectTheme({ specialId: 50, worldId: null });
});

btnRandom.addEventListener('click', async () => {
  const randomId = Math.floor(Math.random() * ANIMATIONS.length) + 1;
  await selectTheme({ specialId: randomId, worldId: null });
});

btnToggleGallery.addEventListener('click', () => {
  galleryVisible = !galleryVisible;
  galleryGrid.classList.toggle('hidden', !galleryVisible);
  btnToggleGallery.textContent = galleryVisible ? 'Hide' : 'Show';
});

btnToggleWorlds.addEventListener('click', () => {
  worldsVisible = !worldsVisible;
  worldsPanel.classList.toggle('hidden', !worldsVisible);
  btnToggleWorlds.textContent = worldsVisible ? 'Hide' : 'Show';
});

btnExportTheme.addEventListener('click', () => {
  exportBraveBrowserThemeZip(getActiveTheme());
});

btnWorldRandom.addEventListener('click', async () => {
  const pick = WORLD_ANIMATIONS[Math.floor(Math.random() * WORLD_ANIMATIONS.length)];
  await selectTheme({ worldId: pick.id });
});

worldSearchInput.addEventListener('input', (e) => {
  worldSearchQuery = e.target.value || '';
  renderWorldsSection(getActiveTheme());
});

// Speed: update live while dragging, save once when released
speedSlider.addEventListener('input', () => applySpeed(speedSlider.value));
speedSlider.addEventListener('change', async () => {
  currentSettings = await saveSettings({ speed: Number(speedSlider.value) });
});
btnSpeedReset.addEventListener('click', async () => {
  applySpeed(1);
  currentSettings = await saveSettings({ speed: 1 });
});

btnClockToggle.addEventListener('click', async () => {
  currentSettings = await saveSettings({ clock: !currentSettings.clock });
  applyDisplaySettings(currentSettings);
});
btnClock12.addEventListener('click', async () => {
  currentSettings = await saveSettings({ clock24h: false });
  applyDisplaySettings(currentSettings);
});
btnClock24.addEventListener('click', async () => {
  currentSettings = await saveSettings({ clock24h: true });
  applyDisplaySettings(currentSettings);
});

rotateSelect.addEventListener('change', async () => {
  currentSettings = await saveSettings({ rotate: rotateSelect.value });
  applyDisplaySettings(currentSettings);
  if (currentSettings.rotate === 'off') {
    if (sessionTheme) {
      sessionTheme = null;
      refreshTheme();
    }
  } else {
    await rotateNow(); // show the effect straight away
  }
});
rotatePoolSelect.addEventListener('change', async () => {
  currentSettings = await saveSettings({ rotatePool: rotatePoolSelect.value });
  applyDisplaySettings(currentSettings);
});

toggleButtons.forEach((btn) => btn.addEventListener('click', () => toggleSetting(btn.dataset.toggle)));

btnSpotifyConnect.addEventListener('click', async () => {
  try {
    if (spotify.connected) {
      await spotify.disconnect();
      nowPlayingEl.hidden = true;
      setMusicStatus('Disconnected from Spotify.');
    } else {
      setMusicStatus('Opening Spotify sign-in...');
      await spotify.init(spotifyClientInput.value);
      await spotify.connect();
      const me = await spotify.me().catch(() => null);
      if (me && me.product && me.product !== 'premium') {
        setMusicStatus(`Connected as ${me.display_name || me.id}, but this account is not Premium, so playback control won't work.`, true);
      } else {
        setMusicStatus(`Connected${me ? ` as ${me.display_name || me.id}` : ''}.`);
        if (!currentSettings.music) {
          currentSettings = await saveSettings({ music: true });
          applyDisplaySettings(currentSettings);
        }
        await updateMusic(true);
      }
      refreshNowPlaying();
      refreshDevices();
    }
  } catch (e) {
    setMusicStatus(e.message, true);
  }
  renderMusicUi();
});
btnCopyRedirect.addEventListener('click', async () => {
  const url = getRedirectUrl();
  if (!url) return;
  try {
    await navigator.clipboard.writeText(url);
    setMusicStatus('Redirect URI copied.');
  } catch {
    setMusicStatus('Select the Redirect URI above and copy it.');
  }
});
spotifyClientInput.addEventListener('change', async () => {
  currentSettings = await saveSettings({ spotifyClientId: spotifyClientInput.value.trim() });
  await spotify.init(currentSettings.spotifyClientId);
  renderMusicUi();
});
// Lyric style: sidebar picker and the L key
async function setLyricsStyle(style) {
  currentSettings = await saveSettings({ lyricsStyle: style });
  applyDisplaySettings(currentSettings);
}
lyricsStyleSelect.addEventListener('change', () => setLyricsStyle(lyricsStyleSelect.value));

musicSwitchSelect.addEventListener('change', async () => {
  currentSettings = await saveSettings({ musicSwitch: musicSwitchSelect.value });
  applyDisplaySettings(currentSettings);
});
btnMusicNow.addEventListener('click', () => updateMusic(true));

btnDeviceRefresh.addEventListener('click', refreshDevices);
musicDeviceSelect.addEventListener('change', async () => {
  const id = musicDeviceSelect.value;
  currentSettings = await saveSettings({ musicDevice: id });
  if (!id) return;
  try {
    await spotify.transfer(id);
    setMusicStatus(`Moved playback to ${musicDeviceSelect.selectedOptions[0].textContent.replace(' \u25CF', '')}.`);
    setTimeout(refreshNowPlaying, 800);
  } catch (e) {
    showMusicError(e);
  }
});
// The spotify: link opens the installed desktop app (Edge may ask once to allow it)
btnOpenApp.addEventListener('click', () => {
  setMusicStatus('Opening the Spotify app... If Edge asks, choose Open (tick "Always allow").');
  waitForDevice('the Spotify app');
});
btnOpenWebPlayer.addEventListener('click', () => {
  const url = 'https://open.spotify.com/';
  if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) chrome.tabs.create({ url, active: true });
  else window.open(url, '_blank', 'noopener');
  setMusicStatus('Spotify Web Player opened. Click anywhere on it once, then come back here.');
  waitForDevice('the Web Player');
});

// Spotify volume: live while dragging, sent at most every 250ms
// The pixel volume bar fills up to the current level
function setVolumeMeter(pct) {
  musicVolume.style.setProperty('--vol', `${Math.max(0, Math.min(100, Number(pct) || 0))}%`);
}
setVolumeMeter(musicVolume.value);

function sendVolume(value) {
  musicVolumeValue.textContent = `${value}%`;
  setVolumeMeter(value);
  clearTimeout(volumeTimer);
  volumeTimer = setTimeout(() => {
    spotify.setVolume(value).catch((e) => setMusicStatus(e.status === 403 ? 'This device doesn\u2019t allow volume control from here.' : e.message, true));
  }, 250);
}
musicVolume.addEventListener('input', () => {
  volumeDragging = true;
  sendVolume(Number(musicVolume.value));
});
musicVolume.addEventListener('change', () => {
  setTimeout(() => {
    volumeDragging = false;
  }, 1500);
});
nowPlayingEl.addEventListener(
  'wheel',
  (e) => {
    if (musicVolume.disabled) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(100, Number(musicVolume.value) + (e.deltaY < 0 ? 5 : -5)));
    musicVolume.value = String(next);
    volumeDragging = true;
    sendVolume(next);
    setTimeout(() => {
      volumeDragging = false;
    }, 1500);
  },
  { passive: false }
);

// Spotify search in the sidebar
let searchTimer = null;
let searchSeq = 0;

function renderResultGroup(title, items) {
  if (!items.length) return;
  const head = document.createElement('div');
  head.className = 'music-results-head';
  head.textContent = title;
  musicResultsEl.appendChild(head);
  items.forEach((it) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'music-result';
    btn.title = `Play ${it.name}`;
    const img = document.createElement('img');
    img.alt = '';
    if (it.image) img.src = it.image;
    const text = document.createElement('span');
    text.className = 'music-result-text';
    const name = document.createElement('span');
    name.className = 'music-result-name';
    name.textContent = it.name;
    const sub = document.createElement('span');
    sub.className = 'music-result-sub';
    sub.textContent = it.sub;
    text.append(name, sub);
    btn.append(img, text);
    btn.addEventListener('click', async () => {
      musicResultsEl.querySelectorAll('.music-result').forEach((el) => el.classList.remove('playing', 'failed'));
      btn.classList.add('loading');
      setMusicStatus(`Starting "${it.name}"...`);
      try {
        const device = await playAndVerify(it.kind, it.uri, it.name, { manual: true, artist: it.artist });
        btn.classList.add('playing');
        setMusicStatus(`Playing "${it.name}"${device ? ` on ${device}` : ''}.`);
        setTimeout(refreshNowPlaying, 700);
        setTimeout(refreshDevices, 900);
      } catch (e) {
        btn.classList.add('failed');
        showMusicError(e, () => btn.click());
      } finally {
        btn.classList.remove('loading');
      }
    });
    musicResultsEl.appendChild(btn);
  });
}

async function runMusicSearch() {
  const q = musicSearchInput.value.trim();
  const seq = ++searchSeq;
  if (q.length < 2 || !spotify.connected) {
    musicResultsEl.innerHTML = '';
    return;
  }
  try {
    const { tracks, playlists } = await spotify.search(q);
    if (seq !== searchSeq) return; // a newer search started
    musicResultsEl.innerHTML = '';
    renderResultGroup('Songs', tracks.slice(0, 5));
    renderResultGroup('Playlists', playlists.slice(0, 4));
    if (!tracks.length && !playlists.length) musicResultsEl.textContent = 'Nothing found.';
  } catch (e) {
    setMusicStatus(e.message, true);
  }
}

musicSearchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(runMusicSearch, 400);
});
musicSearchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  clearTimeout(searchTimer);
  runMusicSearch();
});
btnMusicPin.addEventListener('click', async () => {
  try {
    const st = await spotify.playerState();
    const uri = st && st.context && st.context.uri;
    if (!uri) {
      setMusicStatus('Play a playlist or album in Spotify first, then pin it.', true);
      return;
    }
    const { vibe } = currentVibe();
    currentSettings = await saveSettings({ musicPins: { ...(currentSettings.musicPins || {}), [vibe]: uri } });
    await localSet({ [MUSIC_STATE_KEY]: { changeKey: `${vibe}|${currentVibe().time}`, at: Date.now(), uri, manual: true } });
    setMusicStatus(`Pinned this playlist to the ${VIBES[vibe].label} vibe.`);
    renderMusicUi();
  } catch (e) {
    setMusicStatus(e.message, true);
  }
});
npPlay.addEventListener('click', () => playerAction(() => (lastPlayer && lastPlayer.is_playing ? spotify.pause() : spotify.resume())));
npNext.addEventListener('click', () => playerAction(() => spotify.next()));
npPrev.addEventListener('click', () => playerAction(() => spotify.previous()));
setInterval(refreshNowPlaying, 5000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (hiddenSince) petLayer.welcomeBack((Date.now() - hiddenSince) / 1000);
    hiddenSince = 0;
    refreshNowPlaying();
    scheduleMusicUpdate();
  } else {
    hiddenSince = Date.now();
    playerState = 'unknown';
    returnDigit(); // nobody is animating it now
  }
});

transitionSelect.addEventListener('change', async () => {
  currentSettings = await saveSettings({ transition: transitionSelect.value });
  applyDisplaySettings(currentSettings);
});

clockSizeGroup.querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', async () => {
    currentSettings = await saveSettings({ clockSize: btn.dataset.clockSize });
    applyDisplaySettings(currentSettings);
  });
});

pixelSizeGroup.querySelectorAll('button').forEach((btn) => {
  btn.addEventListener('click', async () => {
    currentSettings = await saveSettings({ pixelSize: Number(btn.dataset.size) });
    applyDisplaySettings(currentSettings);
  });
});

// Once a second: update the clock and check timed rotation; once a minute: the "Auto Today" day change
let lastMinute = -1;
setInterval(() => {
  if (!currentSettings) return;
  renderClock();
  updateSongTime();
  battleTimer();
  if (rotationDue(currentSettings)) rotateNow();
  const now = new Date();
  if (now.getMinutes() === lastMinute) return;
  lastMinute = now.getMinutes();
  scheduleMusicUpdate();
  if (now.getDay() !== lastDay) {
    lastDay = now.getDay();
    if (currentSettings.dayOverride === 'auto' && !currentSettings.specialId && !currentSettings.worldId && !sessionTheme) {
      refreshTheme();
    }
  }
}, 1000);

window.addEventListener('resize', () => {
  engine.resize();
  petLayer.resize();
});

// Initialize (both sidebars explicitly remain closed by default)
(async function init() {
  setSidebarOpen(false);
  setLeftSidebarOpen(false);
  currentSettings = await loadSettings();
  if (currentSettings.transitionV !== 2) {
    const transition = currentSettings.transition === 'dissolve' ? 'crossfade' : currentSettings.transition;
    currentSettings = await saveSettings({ transition, transitionV: 2 });
  }
  await spotify.init(currentSettings.spotifyClientId);
  applyDisplaySettings(currentSettings);
  if (currentSettings.rotate === 'newtab') {
    sessionTheme = pickRandomScene(currentSettings.rotatePool, resolveTheme(currentSettings)).theme;
  }
  refreshTheme();
  applySpeed(currentSettings.speed);
  engine.start();
  if (rotationDue(currentSettings)) await rotateNow();
  refreshNowPlaying();
  await renderSuggestedSites(currentSettings);
  await renderBookmarks();

  onSettingsChange((next) => {
    const prev = currentSettings;
    currentSettings = next;
    // A scene picked elsewhere replaces this tab's own "every new tab" pick
    if (selectionKey(next) !== selectionKey(prev)) sessionTheme = null;
    refreshTheme();
    applySpeed(next.speed);
    applyDisplaySettings(next);
    // Only re-query top sites / history when the pinned sites actually changed
    if (JSON.stringify(next.customSites) !== JSON.stringify(prev.customSites)) {
      renderSuggestedSites(next);
    }
  });
})();
