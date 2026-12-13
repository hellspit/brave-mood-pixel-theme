import { ANIMATIONS, DAYS, MOODS, getEffectiveDay, resolveTheme } from './src/themes.js';
import { WORLD_ANIMATIONS, WORLD_CATEGORIES } from './src/worlds.js';
import { PixelEngine } from './src/pixelEngine.js';
import { loadSettings, saveSettings } from './src/storage.js';

const canvas = document.getElementById('popup-canvas');
const box = canvas.parentElement;
const engine = new PixelEngine(canvas);

engine.resize = function resizePopup() {
  const w = box.clientWidth || 316;
  const h = box.clientHeight || 140;
  this.canvas.width = w;
  this.canvas.height = h;
  this.ctx.imageSmoothingEnabled = false;
  this.margin = 0; // no parallax in the small preview
  this.H = 216;
  this.W = Math.round(this.H * (w / h));
  this.buf.width = this.W;
  this.buf.height = this.H;
  this.bctx.imageSmoothingEnabled = false;
  this.skyCacheKey = '';
  this.initParticles();
};
engine.resize();

const tabMood = document.getElementById('tab-mood');
const tabWorlds = document.getElementById('tab-worlds');
const panelMood = document.getElementById('panel-mood');
const panelWorlds = document.getElementById('panel-worlds');

const moodsEl = document.getElementById('pop-moods');
const daysEl = document.getElementById('pop-days');
const btnAuto = document.getElementById('pop-auto');
const btn50 = document.getElementById('pop-50');
const btnRand = document.getElementById('pop-rand');

const btnWorldRand = document.getElementById('pop-world-rand');
const worldCatsEl = document.getElementById('pop-world-cats');
const worldSearchEl = document.getElementById('pop-world-search');
const worldsListEl = document.getElementById('pop-worlds-list');

const speedSlider = document.getElementById('pop-speed-slider');
const speedValueEl = document.getElementById('pop-speed-value');
const btnSpeedReset = document.getElementById('pop-speed-reset');

let currentSettings = null;
let activeWorldCat = 'all';
let worldQuery = '';

function applySpeed(value) {
  const n = Number.isFinite(Number(value)) ? Number(value) : 1;
  engine.setUserSpeed(n);
  speedSlider.value = String(n);
  speedValueEl.textContent = n === 0 ? 'Paused' : `${n}x`;
}

speedSlider.addEventListener('input', () => applySpeed(speedSlider.value));
speedSlider.addEventListener('change', async () => {
  currentSettings = await saveSettings({ speed: Number(speedSlider.value) });
});
btnSpeedReset.addEventListener('click', async () => {
  applySpeed(1);
  currentSettings = await saveSettings({ speed: 1 });
});

function setTab(mode) {
  const isWorlds = mode === 'worlds';
  tabMood.classList.toggle('active', !isWorlds);
  tabWorlds.classList.toggle('active', isWorlds);
  panelMood.classList.toggle('hidden', isWorlds);
  panelWorlds.classList.toggle('hidden', !isWorlds);
}

function applyPopupTheme(theme, settings) {
  currentSettings = settings;
  const root = document.documentElement.style;
  root.setProperty('--accent', theme.palette.accent);
  root.setProperty('--accent2', theme.palette.accent2);
  root.setProperty('--ui-bg', theme.palette.sky[0]);
  root.setProperty('--ui-text', theme.palette.uiText);
  root.setProperty('--ui-muted', theme.palette.uiMuted);
  root.setProperty('--ui-border', theme.palette.uiBorder);

  if (theme.worldIndex) {
    document.getElementById('pop-num').textContent = `W${String(theme.worldIndex).padStart(3, '0')}/${WORLD_ANIMATIONS.length}`;
    document.getElementById('pop-name').textContent = theme.name;
    const cat = WORLD_CATEGORIES.find((c) => c.id === theme.category);
    document.getElementById('pop-sub').textContent = `${cat?.name || 'World'} · Places & Worlds`;
  } else {
    document.getElementById('pop-num').textContent = `#${String(theme.id).padStart(3, '0')}/${ANIMATIONS.length}`;
    document.getElementById('pop-name').textContent = theme.name;
    if (theme.mood === 'gallery') {
      document.getElementById('pop-sub').textContent = 'Environment gallery';
    } else if (theme.id === 50) {
      document.getElementById('pop-sub').textContent = 'Bonus #50 · Special';
    } else {
      const d = DAYS.find((x) => x.id === theme.day);
      const m = MOODS.find((x) => x.id === theme.mood);
      const auto = settings.dayOverride === 'auto' ? ' (Auto)' : '';
      document.getElementById('pop-sub').textContent = `${d?.name || ''}${auto} · ${m?.name || ''}`;
    }
  }

  engine.setTransition(settings.transition === 'dissolve' && settings.transitionV !== 2 ? 'crossfade' : settings.transition);
  engine.setTheme(theme);

  const inMoodMode = !theme.worldIndex;
  const effDay = getEffectiveDay(settings.dayOverride);

  moodsEl.innerHTML = '';
  MOODS.forEach((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mood-btn';
    if (inMoodMode && theme.id !== 50 && theme.mood === m.id && settings.specialId === null) {
      btn.classList.add('active');
    }
    btn.textContent = `${m.icon} ${m.name}`;
    btn.addEventListener('click', async () => {
      const next = await saveSettings({ mood: m.id, specialId: null, worldId: null });
      applyPopupTheme(resolveTheme(next), next);
    });
    moodsEl.appendChild(btn);
  });

  btnAuto.classList.toggle('active', inMoodMode && settings.dayOverride === 'auto' && settings.specialId === null);
  daysEl.innerHTML = '';
  DAYS.forEach((d) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'day-btn';
    if (inMoodMode && theme.id !== 50 && effDay === d.id && settings.specialId === null) {
      btn.classList.add('active');
    }
    btn.textContent = d.short;
    btn.addEventListener('click', async () => {
      const next = await saveSettings({ dayOverride: d.id, specialId: null, worldId: null });
      applyPopupTheme(resolveTheme(next), next);
    });
    daysEl.appendChild(btn);
  });

  btn50.classList.toggle('active', inMoodMode && theme.id === 50);

  renderWorldsPopup(theme);
}

function renderWorldsPopup(activeTheme) {
  worldCatsEl.innerHTML = '';
  WORLD_CATEGORIES.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-btn';
    if (cat.id === activeWorldCat) btn.classList.add('active');
    btn.textContent = cat.name;
    btn.addEventListener('click', () => {
      activeWorldCat = cat.id;
      renderWorldsPopup(resolveTheme(currentSettings));
    });
    worldCatsEl.appendChild(btn);
  });

  const q = worldQuery.trim().toLowerCase();
  const filtered = WORLD_ANIMATIONS.filter((w) => {
    const catOk = activeWorldCat === 'all' || w.category === activeWorldCat;
    const qOk = !q || w.name.toLowerCase().includes(q) || w.category.toLowerCase().includes(q);
    return catOk && qOk;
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
      const next = await saveSettings({ worldId: w.id });
      applyPopupTheme(resolveTheme(next), next);
    });
    worldsListEl.appendChild(btn);
  });
}

tabMood.addEventListener('click', () => setTab('mood'));
tabWorlds.addEventListener('click', () => setTab('worlds'));

btnAuto.addEventListener('click', async () => {
  const next = await saveSettings({ dayOverride: 'auto', specialId: null, worldId: null });
  applyPopupTheme(resolveTheme(next), next);
});

btn50.addEventListener('click', async () => {
  const next = await saveSettings({ specialId: 50, worldId: null });
  applyPopupTheme(resolveTheme(next), next);
});

btnRand.addEventListener('click', async () => {
  const id = Math.floor(Math.random() * ANIMATIONS.length) + 1;
  const next = await saveSettings({ specialId: id, worldId: null });
  applyPopupTheme(resolveTheme(next), next);
});

btnWorldRand.addEventListener('click', async () => {
  const pick = WORLD_ANIMATIONS[Math.floor(Math.random() * WORLD_ANIMATIONS.length)];
  const next = await saveSettings({ worldId: pick.id });
  applyPopupTheme(resolveTheme(next), next);
});

worldSearchEl.addEventListener('input', (e) => {
  worldQuery = e.target.value || '';
  renderWorldsPopup(resolveTheme(currentSettings));
});

(async function init() {
  const settings = await loadSettings();
  const theme = resolveTheme(settings);
  setTab(theme.worldIndex ? 'worlds' : 'mood');
  applyPopupTheme(theme, settings);
  applySpeed(settings.speed);
  engine.start();
})();
