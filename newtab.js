import { ANIMATIONS, DAYS, MOODS, getEffectiveDay, resolveTheme } from './src/themes.js';
import { WORLD_ANIMATIONS, WORLD_CATEGORIES } from './src/worlds.js';
import { PixelEngine } from './src/pixelEngine.js';
import { loadSettings, onSettingsChange, saveSettings } from './src/storage.js';
import { exportBraveBrowserThemeZip } from './src/themeExporter.js';
import { hexToRgb } from './src/pixelHelpers.js';

const canvas = document.getElementById('pixel-canvas');
const engine = new PixelEngine(canvas);

const sidebarToggle = document.getElementById('sidebar-toggle');
const sidebarClose = document.getElementById('sidebar-close');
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

let currentSettings = null;
let galleryVisible = false;
let worldsVisible = false;
let activeWorldCategory = 'all';
let worldSearchQuery = '';
// A scene picked by "Every new tab" auto-rotate: shown only in this tab, never saved
let sessionTheme = null;
let lastClockText = '';
let lastDay = new Date().getDay();

function setSidebarOpen(open) {
  document.body.classList.toggle('sidebar-open', open);
  sidebarToggle.setAttribute('aria-expanded', String(open));
  document.getElementById('sidebar').setAttribute('aria-hidden', String(!open));
  if (open) {
    setTimeout(() => searchInput.focus(), 120);
  }
}

function setLeftSidebarOpen(open) {
  document.body.classList.toggle('left-sidebar-open', open);
  leftArrowBar.setAttribute('aria-expanded', String(open));
  leftSidebarEl.setAttribute('aria-hidden', String(!open));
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
  clockAmPmCanvas.hidden = !ampm;
  if (ampm) drawPixelText(clockAmPmCanvas, ampm, 10, size.small, palette.uiText, shadow);
  drawPixelText(clockGreetCanvas, greeting, 10, size.small, palette.accent, shadow);
}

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

function applyThemeToUI(theme, settings) {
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
  updateTabAppearance(theme);
  renderClock(true);
  renderControls(settings, theme);
  renderWorldsSection(theme);
}

function renderControls(settings, activeTheme) {
  const effectiveDay = getEffectiveDay(settings.dayOverride);
  const inMoodMode = !activeTheme.worldIndex;

  // Moods
  moodGrid.innerHTML = '';
  MOODS.forEach((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mood-btn';
    if (inMoodMode && activeTheme.id !== 50 && activeTheme.mood === m.id && settings.specialId === null) {
      btn.classList.add('active');
    }
    btn.textContent = `${m.icon} ${m.name}`;
    btn.title = m.desc;
    btn.addEventListener('click', async () => {
      await selectTheme({ mood: m.id, specialId: null, worldId: null });
    });
    moodGrid.appendChild(btn);
  });

  // Days
  btnDayAuto.classList.toggle('active', inMoodMode && settings.dayOverride === 'auto' && settings.specialId === null);
  dayGrid.innerHTML = '';
  DAYS.forEach((d) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'day-btn';
    if (inMoodMode && activeTheme.id !== 50 && effectiveDay === d.id && settings.specialId === null) {
      btn.classList.add('active');
    }
    btn.textContent = d.short;
    btn.title = d.name;
    btn.addEventListener('click', async () => {
      await selectTheme({ dayOverride: d.id, specialId: null, worldId: null });
    });
    dayGrid.appendChild(btn);
  });

  btnSpecial50.classList.toggle('active', inMoodMode && activeTheme.id === 50);

  // Gallery 1..50
  galleryGrid.innerHTML = '';
  ANIMATIONS.forEach((anim) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'gallery-item';
    if (inMoodMode && anim.id === activeTheme.id) item.classList.add('active');
    item.textContent = `#${anim.id}`;
    item.title = `#${anim.id}: ${anim.name}`;
    item.addEventListener('click', async () => {
      await selectTheme({ specialId: anim.id, worldId: null });
    });
    galleryGrid.appendChild(item);
  });
}

function renderWorldsSection(activeTheme) {
  worldCatsEl.innerHTML = '';
  WORLD_CATEGORIES.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-btn';
    if (cat.id === activeWorldCategory) btn.classList.add('active');
    btn.textContent = cat.name;
    btn.addEventListener('click', () => {
      activeWorldCategory = cat.id;
      renderWorldsSection(getActiveTheme());
    });
    worldCatsEl.appendChild(btn);
  });

  const q = worldSearchQuery.trim().toLowerCase();
  const filtered = WORLD_ANIMATIONS.filter((w) => {
    const catOk = activeWorldCategory === 'all' || w.category === activeWorldCategory;
    const queryOk = !q || w.name.toLowerCase().includes(q) || w.category.toLowerCase().includes(q);
    return catOk && queryOk;
  });

  worldsListEl.innerHTML = '';
  filtered.forEach((w) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'world-item';
    if (activeTheme.worldIndex && activeTheme.worldIndex === w.worldIndex) btn.classList.add('active');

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
    worldsListEl.appendChild(btn);
  });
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
leftArrowBar.addEventListener('click', () => setLeftSidebarOpen(true));
leftSidebarClose.addEventListener('click', () => setLeftSidebarOpen(false));

canvas.addEventListener('click', () => {
  if (document.body.classList.contains('sidebar-open')) {
    setSidebarOpen(false);
  }
  if (document.body.classList.contains('left-sidebar-open')) {
    setLeftSidebarOpen(false);
  }
});

document.addEventListener('keydown', (e) => {
  const activeTag = document.activeElement?.tagName;
  const typing = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';
  if (e.key === 'Escape') {
    if (document.body.classList.contains('sidebar-open')) setSidebarOpen(false);
    if (document.body.classList.contains('left-sidebar-open')) setLeftSidebarOpen(false);
  } else if (!typing && (e.key === 's' || e.key === 'S')) {
    e.preventDefault();
    setSidebarOpen(!document.body.classList.contains('sidebar-open'));
  } else if (!typing && (e.key === 'b' || e.key === 'B')) {
    e.preventDefault();
    setLeftSidebarOpen(!document.body.classList.contains('left-sidebar-open'));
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
  if (rotationDue(currentSettings)) rotateNow();
  const now = new Date();
  if (now.getMinutes() === lastMinute) return;
  lastMinute = now.getMinutes();
  if (now.getDay() !== lastDay) {
    lastDay = now.getDay();
    if (currentSettings.dayOverride === 'auto' && !currentSettings.specialId && !currentSettings.worldId && !sessionTheme) {
      refreshTheme();
    }
  }
}, 1000);

window.addEventListener('resize', () => engine.resize());

// Initialize (both sidebars explicitly remain closed by default)
(async function init() {
  setSidebarOpen(false);
  setLeftSidebarOpen(false);
  currentSettings = await loadSettings();
  applyDisplaySettings(currentSettings);
  if (currentSettings.rotate === 'newtab') {
    sessionTheme = pickRandomScene(currentSettings.rotatePool, resolveTheme(currentSettings)).theme;
  }
  refreshTheme();
  applySpeed(currentSettings.speed);
  engine.start();
  if (rotationDue(currentSettings)) await rotateNow();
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
