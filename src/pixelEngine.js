import { MOODS } from './themes.js';
import { PixelPen, hexToRgb, mixHex, rgba, hash, isNightTheme } from './pixelHelpers.js';
import { Aurora } from './aurora.js';
import { CafeSimulation } from './cafeLayouts.js';
import { fontSupports, renderPixelText } from './pixelFont.js';
import { renderDisneyInterior, renderStadiumInterior } from './interiors.js';
import { renderRoomScene, renderCityScene, renderFairExtra } from './roomsAndCities.js';

export const LYRIC_STYLES = ['neon', 'chalk', 'scoreboard', 'banner', 'reflection', 'screen', 'marquee', 'splitflap', 'lantern', 'subtitle', 'holo'];
export const TRANSITION_STYLES = ['crossfade', 'dissolve', 'mosaic', 'iris', 'fade'];

// Scenes drawn as interiors: clicks make sparkles/confetti instead of sky/water effects
const INTERIOR_SCENES = new Set(['cafeInterior', 'roomScene', 'cityScene', 'cafe', 'diner', 'ramen', 'library', 'cinema', 'arcade', 'aquarium']);
const PARTY_SCENES = new Set(['stadiumInterior', 'fairExtra', 'disneyInterior']);

const BAYER_2X2 = [
  [0, 2],
  [3, 1]
];

export class PixelEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.buf = document.createElement('canvas');
    // willReadFrequently: water reflections and the dissolve transition read pixels back every frame
    this.bctx = this.buf.getContext('2d', { alpha: false, willReadFrequently: true });
    this.pen = new PixelPen(this.bctx);
    this.skyCanvas = document.createElement('canvas');
    this.skyCtx = this.skyCanvas.getContext('2d', { alpha: false });
    this.cafeSim = new CafeSimulation();
    this.aurora = new Aurora();

    this.theme = null;
    this.W = 384;
    this.H = 216;
    this.time = 0;
    this.lastTs = 0;
    this.rafId = null;
    this.userSpeed = 1;
    this.particles = [];
    this.skyCacheKey = '';
    this.baseH = 216;

    // Scene transitions: the last frame of the old scene is kept and blended into the new one
    this.transitionStyle = 'crossfade';
    this.transition = null;
    this.hasRendered = false;
    this.prevFrame = document.createElement('canvas');
    this.prevCtx = this.prevFrame.getContext('2d', { willReadFrequently: true });
    this.tmpCanvas = document.createElement('canvas');
    this.tmpCtx = this.tmpCanvas.getContext('2d');

    // Parallax: the buffer is drawn with a hidden margin so layers can shift without showing gaps
    this.margin = 3;
    this.parallaxOn = true;
    this.par = { x: 0, y: 0 };
    this.pointer = { nx: 0.5, ny: 0.5, active: false };

    // Click effects & cursor lantern (run in real time, unaffected by the speed slider)
    this.fxParticles = [];
    this.ripples = [];
    this.realTime = 0;
    this.lightOn = true;
    this.lightLevel = 0;
    this.isNight = false;

    // Spotify song progress: a pixel walker crossing the bottom of the scene
    this.musicProgress = null; // () => { fraction, playing } | null
    this.notes = [];
    this.noteTimer = 0;

    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, window.innerWidth);
    const ch = Math.max(1, window.innerHeight);
    this.canvas.width = Math.floor(cw * dpr);
    this.canvas.height = Math.floor(ch * dpr);
    this.ctx.imageSmoothingEnabled = false;

    const aspect = cw / ch;
    // Internal pixel height (216 default: 384x216 on 16:9 = exact 5x on 1080p)
    const m = this.margin;
    const visH = this.baseH;
    const visW = Math.max(Math.round(visH * 0.93), Math.min(Math.round(visH * 2.6), Math.round(visH * aspect)));
    this.W = visW + m * 2;
    this.H = visH + m * 2;
    this.buf.width = this.W;
    this.buf.height = this.H;
    this.bctx.imageSmoothingEnabled = false;
    this.skyCacheKey = '';
    this.cafeSim.reset(this.W, this.H, this.theme?.cafeStyle);
    this.initParticles();
  }

  setTheme(theme) {
    const sig = theme.worldIndex ? `w${theme.worldIndex}` : `e${theme.id}`;
    const changed = this.themeSig !== sig;
    if (changed && this.hasRendered) this.beginTransition();
    this.themeSig = sig;
    this.theme = theme;
    this.isNight = isNightTheme(theme);
    if (changed) {
      this.skyCacheKey = '';
      this.initParticles();
      if (theme.scene === 'cafeInterior') {
        this.cafeSim.reset(this.W, this.H, theme.cafeStyle);
      }
    }
  }

  start() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      const moodMeta = MOODS.find((m) => m.id === this.theme?.mood);
      const speed = this.theme?.speed || (moodMeta ? moodMeta.speed : 1.0);
      const stepDt = dt * speed * this.userSpeed;
      this.time += stepDt;
      this.updateInteractions(dt);
      if (this.theme?.scene === 'cafeInterior') {
        this.cafeSim.step(stepDt, this.W, this.H, this.theme.cafeStyle);
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  setTransition(style) {
    this.transitionStyle = TRANSITION_STYLES.includes(style) || style === 'none' || style === 'random' ? style : 'crossfade';
  }

  beginTransition() {
    let style = this.transitionStyle;
    if (style === 'none') return;
    if (style === 'random') style = TRANSITION_STYLES[Math.floor(Math.random() * TRANSITION_STYLES.length)];
    const W = this.W;
    const H = this.H;
    this.prevFrame.width = W;
    this.prevFrame.height = H;
    this.prevCtx.drawImage(this.buf, 0, 0);
    const durations = { crossfade: 1400, dissolve: 900 };
    const tr = { style, start: performance.now(), duration: durations[style] || 1100 };
    if (style === 'dissolve') {
      // One random threshold per 2x2 block, so the scene breaks up in chunky pixels
      const bw = Math.ceil(W / 2);
      const bh = Math.ceil(H / 2);
      const noise = new Float32Array(bw * bh);
      for (let i = 0; i < noise.length; i++) noise[i] = Math.random();
      tr.noise = noise;
      tr.bw = bw;
      tr.oldPixels = this.prevCtx.getImageData(0, 0, W, H).data;
    }
    this.transition = tr;
  }

  applyTransition() {
    const tr = this.transition;
    if (!tr) return;
    const W = this.W;
    const H = this.H;
    const p = (performance.now() - tr.start) / tr.duration;
    if (p >= 1 || this.prevFrame.width !== W || this.prevFrame.height !== H) {
      this.transition = null;
      return;
    }
    const ctx = this.bctx;
    const dark = this.theme.palette.ground[this.theme.palette.ground.length - 1];

    if (tr.style === 'crossfade') {
      // Smooth blend: old frame on top, fading out with an ease-in-out curve
      const e = p * p * (3 - 2 * p);
      ctx.globalAlpha = 1 - e;
      ctx.drawImage(this.prevFrame, 0, 0);
      ctx.globalAlpha = 1;
      return;
    }

    if (tr.style === 'dissolve') {
      const img = ctx.getImageData(0, 0, W, H);
      const d = img.data;
      const old = tr.oldPixels;
      for (let y = 0; y < H; y++) {
        const row = (y >> 1) * tr.bw;
        for (let x = 0; x < W; x++) {
          if (tr.noise[row + (x >> 1)] > p) {
            const o = (y * W + x) * 4;
            d[o] = old[o];
            d[o + 1] = old[o + 1];
            d[o + 2] = old[o + 2];
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      return;
    }

    const firstHalf = p < 0.5;
    const q = firstHalf ? p / 0.5 : (1 - p) / 0.5; // 0 -> 1 -> 0 across the transition

    if (tr.style === 'mosaic') {
      // Old scene breaks into big blocks, then the new scene sharpens out of them
      const block = Math.max(1, Math.round(1 + q * 7)); // up to 8px blocks
      if (block === 1 && !firstHalf) return;
      const src = firstHalf ? this.prevFrame : this.buf;
      const sw = Math.max(1, Math.ceil(W / block));
      const sh = Math.max(1, Math.ceil(H / block));
      this.tmpCanvas.width = sw;
      this.tmpCanvas.height = sh;
      this.tmpCtx.imageSmoothingEnabled = false;
      this.tmpCtx.drawImage(src, 0, 0, sw, sh);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.tmpCanvas, 0, 0, sw, sh, 0, 0, sw * block, sh * block);
      return;
    }

    if (tr.style === 'iris') {
      // Blocky circle closes on the old scene, then opens on the new one
      const shown = firstHalf ? this.prevFrame : this.buf;
      this.tmpCanvas.width = W;
      this.tmpCanvas.height = H;
      this.tmpCtx.drawImage(shown, 0, 0);
      const r = (1 - q) * Math.hypot(W / 2, H / 2);
      const cx = W / 2;
      const cy = H / 2;
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 2) {
        const dy = y + 1 - cy;
        if (Math.abs(dy) >= r) continue;
        const half = Math.floor(Math.sqrt(r * r - dy * dy) / 2) * 2;
        const x0 = Math.max(0, Math.round(cx - half));
        const x1 = Math.min(W, Math.round(cx + half));
        if (x1 > x0) ctx.drawImage(this.tmpCanvas, x0, y, x1 - x0, 2, x0, y, x1 - x0, 2);
      }
      return;
    }

    if (tr.style === 'fade') {
      // Retro stepped fade through the scene's darkest colour (6 visible steps)
      if (firstHalf) ctx.drawImage(this.prevFrame, 0, 0);
      const level = Math.round(q * 5) / 5;
      if (level > 0) {
        ctx.globalAlpha = level;
        ctx.fillStyle = dark;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
    }
  }

  setResolution(height) {
    const n = Number(height);
    const next = Number.isFinite(n) ? Math.min(360, Math.max(120, Math.round(n))) : 216;
    if (next === this.baseH) return;
    this.baseH = next;
    this.resize();
  }

  setUserSpeed(value) {
    const n = Number(value);
    this.userSpeed = Number.isFinite(n) ? Math.min(3, Math.max(0, n)) : 1;
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  initParticles() {
    this.particles = [];
    for (let i = 0; i < 72; i++) {
      this.particles.push({
        x: Math.random() * this.W,
        y: Math.random() * this.H,
        depth: i < 36 ? 0.55 : 1.0,
        size: i < 48 ? 1 : 2,
        phase: Math.random() * Math.PI * 2,
        speed: 0.75 + Math.random() * 0.65
      });
    }
  }

  px(x, y, w, h, color) {
    this.pen.px(x, y, w, h, color);
  }

  horizonY() {
    return this.theme.water ? Math.floor(this.H * 0.66) : Math.floor(this.H * 0.78);
  }

  drawSkyCached() {
    const sig = this.theme.worldIndex ? `w${this.theme.worldIndex}` : `e${this.theme.id}`;
    const key = `${sig}_${this.theme.palette.sky[0]}_${this.W}_${this.H}`;
    if (this.skyCacheKey === key) {
      this.bctx.drawImage(this.skyCanvas, 0, 0);
      return;
    }

    this.skyCanvas.width = this.W;
    this.skyCanvas.height = this.H;
    const img = this.skyCtx.createImageData(this.W, this.H);
    const stops = this.theme.palette.sky;
    const horizon = this.horizonY();
    const numSegs = stops.length - 1;

    const bandCount = 18;
    const bands = [];
    for (let b = 0; b <= bandCount; b++) {
      const t = (b / bandCount) * numSegs;
      const idx = Math.min(numSegs - 1, Math.floor(t));
      bands.push(hexToRgb(mixHex(stops[idx], stops[idx + 1], t - idx)));
    }

    for (let y = 0; y < this.H; y++) {
      const t = Math.min(1, y / Math.max(1, horizon));
      const scaled = t * (bandCount - 1);
      const bi = Math.min(bandCount - 2, Math.floor(scaled));
      const frac = scaled - bi;
      const c1 = bands[bi];
      const c2 = bands[bi + 1];
      for (let x = 0; x < this.W; x++) {
        const thresh = (BAYER_2X2[y & 1][x & 1] + 0.5) / 4;
        const pick = frac > thresh ? c2 : c1;
        const off = (y * this.W + x) * 4;
        img.data[off] = pick[0];
        img.data[off + 1] = pick[1];
        img.data[off + 2] = pick[2];
        img.data[off + 3] = 255;
      }
    }
    this.skyCtx.putImageData(img, 0, 0);

    const glowCol = stops[stops.length - 1];
    this.skyCtx.fillStyle = rgba(glowCol, 0.25);
    this.skyCtx.fillRect(0, horizon - 14, this.W, 14);
    this.skyCacheKey = key;
    this.bctx.drawImage(this.skyCanvas, 0, 0);
  }

  drawCelestial() {
    if (this.theme.scene === 'cafeInterior' || this.theme.scene === 'roomScene' || this.theme.scene === 'fairExtra') return;
    const { celestial, palette } = this.theme;
    if (!celestial || celestial === 'none') return;

    const hy = this.horizonY();
    const cx = Math.floor(this.W * 0.74);
    const cy = Math.floor(hy * 0.32);

    if (celestial === 'sun') {
      this.pen.glow(cx, cy, 42, palette.accent2, 0.28);
      this.pen.glow(cx, cy, 26, palette.accent, 0.35);
      this.pen.disc(cx, cy, 15, mixHex(palette.accent2, '#ffffff', 0.2));
      this.pen.disc(cx, cy, 11, mixHex(palette.accent, '#ffffff', 0.42));
      this.pen.disc(cx - 2, cy - 2, 7, '#fff9e6');
    } else if (celestial === 'moon') {
      this.pen.glow(cx, cy, 38, '#dbeafe', 0.22);
      this.pen.disc(cx, cy, 13, '#f1f5f9');
      this.pen.disc(cx - 3, cy - 2, 3, '#cbd5e1');
      this.pen.disc(cx + 4, cy + 3, 2, '#cbd5e1');
      this.pen.disc(cx + 1, cy - 5, 2, '#cbd5e1');
    } else if (celestial === 'crescent') {
      this.pen.glow(cx, cy, 32, '#fef3c7', 0.22);
      this.pen.disc(cx, cy, 12, '#fef9c3');
      this.pen.disc(cx + 5, cy - 2, 10, mixHex(palette.sky[0], palette.sky[1], 0.5));
    } else if (celestial === 'eclipse') {
      this.pen.glow(cx, cy, 40, palette.accent, 0.38);
      this.pen.disc(cx, cy, 15, palette.accent);
      this.pen.disc(cx, cy, 13, '#06040d');
      this.px(cx - 22, cy, 44, 1, rgba('#ffffff', 0.25));
    } else if (celestial === 'planet') {
      this.pen.glow(cx, cy, 36, palette.accent2, 0.25);
      this.pen.disc(cx, cy, 12, palette.accent2);
      this.pen.disc(cx - 2, cy - 2, 8, mixHex(palette.accent2, '#ffffff', 0.22));
      for (let dx = -22; dx <= 22; dx++) {
        const ry = Math.round(dx * 0.25);
        if (Math.abs(dx) > 9 || ry > 2) {
          this.px(cx + dx, cy + ry, 2, 1, palette.accent);
        }
      }
    } else if (celestial === 'doubleMoon') {
      this.pen.glow(cx - 14, cy - 4, 26, '#f8edeb', 0.2);
      this.pen.disc(cx - 14, cy - 4, 9, '#f8edeb');
      this.pen.glow(cx + 16, cy + 10, 16, palette.accent, 0.22);
      this.pen.disc(cx + 16, cy + 10, 5, palette.accent);
    } else if (celestial === 'pixelStar') {
      const pulse = Math.sin(this.time * 3) * 2;
      this.pen.glow(cx, cy, 28 + pulse, palette.accent, 0.3);
      this.px(cx - 1, cy - 10 - pulse, 2, 20 + pulse * 2, palette.accent);
      this.px(cx - 10 - pulse, cy - 1, 20 + pulse * 2, 2, palette.accent);
      this.pen.disc(cx, cy, 4, '#ffffff');
    }
  }

  drawClouds() {
    const skip = ['space', 'aquarium', 'library', 'greenhouse', 'cafeInterior', 'stadiumInterior', 'roomScene', 'fairExtra'];
    if (skip.includes(this.theme.scene)) return;

    const hy = this.horizonY();
    const skyLow = this.theme.palette.sky[this.theme.palette.sky.length - 1];
    const skyTop = this.theme.palette.sky[0];
    const litCol = mixHex(skyLow, '#ffffff', 0.32);
    const bodyCol = mixHex(skyLow, this.theme.palette.sky[2], 0.45);
    const shadeCol = mixHex(skyTop, this.theme.palette.sky[1], 0.5);

    for (let i = 0; i < 6; i++) {
      const layer = i % 2;
      const speed = layer === 0 ? 1.8 : 3.5;
      const span = 28 + (i % 3) * 14;
      const cx = ((this.time * speed + i * 78) % (this.W + 80)) - 40;
      const cy = Math.floor(hy * (0.18 + (i % 3) * 0.14));
      this.pen.drawCloud(cx, cy, span, litCol, bodyCol, shadeCol, layer === 0 ? 0.36 : 0.54);
    }
  }

  drawFarHills(hy, horizonCol, groundFar) {
    const farMix = mixHex(horizonCol, groundFar, 0.42);
    for (let x = 0; x < this.W; x++) {
      const h = Math.floor(14 + Math.sin(x * 0.025) * 8 + Math.cos(x * 0.06) * 4);
      this.px(x, hy - h, 1, h, farMix);
    }
  }

  drawForegroundFraming(hy, darkCol, accentCol) {
    for (let x = 0; x < this.W; x += 3) {
      const gh = 3 + Math.floor(hash(x * 1.7) * 6);
      const sway = Math.round(Math.sin(this.time * 2.1 + x * 0.16));
      this.px(x + sway, this.H - gh, 1, gh, darkCol);
      if (hash(x * 4.3) > 0.87) {
        this.px(x + sway, this.H - gh - 1, 1, 2, accentCol);
      }
    }
  }

  drawBackdrop() {
    const { scene, palette } = this.theme;
    const W = this.W;
    const H = this.H;
    const cx = Math.floor(W / 2);
    const hy = this.horizonY();
    const [gFar, gMid, gNear] = palette.ground;
    const horizonSky = palette.sky[palette.sky.length - 1];
    const farHaze = mixHex(horizonSky, gFar, 0.42);
    const t = this.time;

    // Dedicated living interior & landmark engines
    if (scene === 'cafeInterior') {
      this.cafeSim.render(this.pen, this.theme, W, H, t);
      return;
    }
    if (scene === 'disneyInterior') {
      renderDisneyInterior(this.pen, this.theme, W, H, t);
      return;
    }
    if (scene === 'stadiumInterior') {
      renderStadiumInterior(this.pen, this.theme, W, H, t);
      return;
    }
    if (scene === 'roomScene') {
      renderRoomScene(this.pen, this.theme, W, H, t);
      return;
    }
    if (scene === 'cityScene') {
      renderCityScene(this.pen, this.theme, W, H, t);
      return;
    }
    if (scene === 'fairExtra') {
      renderFairExtra(this.pen, this.theme, W, H, t);
      return;
    }

    switch (scene) {
      case 'ocean': {
        this.drawFarHills(hy, horizonSky, gFar);
        // Distant headland + reeds along left shoreline for depth framing
        this.px(0, hy - 4, Math.floor(W * 0.2), 4, farHaze);
        this.px(Math.floor(W * 0.76), hy - 7, Math.floor(W * 0.24), 7, gFar);
        this.pen.bevelBox(Math.floor(W * 0.83), hy - 14, 24, 7, gMid, mixHex(gMid, '#ffffff', 0.12), gNear);
        // Shoreline reeds
        for (let r = 0; r < 8; r++) {
          const rx = 8 + r * 5;
          const sway = Math.round(Math.sin(t * 2 + r));
          this.px(rx + sway, hy - 10 - (r % 3) * 3, 1, 10 + (r % 3) * 3, gNear);
        }
        break;
      }
      case 'mountains': {
        for (let x = 0; x < W; x++) {
          const h1 = Math.floor(46 + Math.sin(x * 0.02) * 22 + Math.cos(x * 0.05) * 11);
          this.px(x, hy - h1, 1, h1 + 6, farHaze);
          if (h1 > 62) this.px(x, hy - h1, 1, 2, mixHex(palette.accent, '#ffffff', 0.45));
        }
        for (let x = 0; x < W; x++) {
          const h2 = Math.floor(28 + Math.sin(x * 0.032 + 1.8) * 14 + Math.cos(x * 0.075) * 7);
          this.px(x, hy - h2, 1, h2 + 8, gFar);
          this.px(x, hy - h2, 1, 2, mixHex(gFar, palette.accent, 0.25));
        }
        for (let x = 0; x < W; x++) {
          const h3 = Math.floor(13 + Math.sin(x * 0.045 + 4) * 7);
          this.px(x, hy - h3, 1, h3 + 10, gMid);
        }
        // Wooden lookout cabin / pine trees in foreground valley
        this.pen.drawTree(cx - 110, hy, 34, gMid, mixHex(gMid, palette.accent, 0.25), gNear, '#2b1b14');
        this.pen.drawTree(cx + 115, hy, 28, gMid, mixHex(gMid, palette.accent, 0.25), gNear, '#2b1b14');
        this.px(0, hy, W, H - hy, gNear);
        this.drawForegroundFraming(hy, mixHex(gNear, '#000000', 0.4), palette.accent);
        break;
      }
      case 'city': {
        // Far atmospheric towers
        for (let i = 0; i < 18; i++) {
          const bx = i * Math.floor(W / 16);
          const bw = 18 + Math.floor(hash(i * 2.3) * 14);
          const bh = 32 + Math.floor(hash(i * 6.7) * 52);
          this.px(bx, hy - bh, bw - 2, bh, farHaze);
        }
        // Midground shaded skyscrapers with rooftop tanks, antennas & warm lit windows
        let x = 0;
        let idx = 0;
        while (x < W) {
          const bw = 16 + Math.floor(hash(idx * 3.1) * 16);
          const bh = 32 + Math.floor(hash(idx * 7.7) * 72);
          const bCol = idx % 2 === 0 ? gFar : gMid;
          this.pen.bevelBox(x, hy - bh, bw - 2, bh + 4, bCol, mixHex(bCol, palette.accent, 0.22), gNear, '#07080f');
          if (bh > 68) {
            const sx = x + Math.floor(bw / 2);
            this.px(sx, hy - bh - 10, 1, 10, gNear);
            if (Math.sin(t * 3 + idx) > 0) {
              this.pen.glow(sx, hy - bh - 10, 5, palette.accent2, 0.35);
              this.px(sx, hy - bh - 11, 2, 2, palette.accent2);
            }
          }
          for (let wy = hy - bh + 5; wy < hy - 5; wy += 5) {
            for (let wx = x + 3; wx < x + bw - 5; wx += 4) {
              const r = hash(wx * 13 + wy * 7);
              if (r > 0.44) {
                this.px(wx, wy, 2, 3, r > 0.88 ? palette.accent2 : palette.accent);
              }
            }
          }
          x += bw;
          idx++;
        }
        this.px(0, hy, W, H - hy, gNear);
        // Streetlights along foreground boulevard
        for (let lx = 26; lx < W; lx += 64) {
          this.px(lx, hy - 14, 2, 14, '#090910');
          this.pen.glow(lx + 1, hy - 15, 8, palette.accent, 0.25);
          this.px(lx - 1, hy - 16, 4, 2, palette.accent);
        }
        break;
      }
      case 'forest': {
        this.drawFarHills(hy, horizonSky, gFar);
        // Layered pine silhouettes + proportional hero oak/pine trees
        [
          { step: 14, hBase: 32, col: farHaze },
          { step: 18, hBase: 40, col: gFar },
          { step: 24, hBase: 46, col: gMid }
        ].forEach((layer, li) => {
          for (let x = -8; x < W + 8; x += layer.step) {
            const th = layer.hBase + Math.floor(hash(x * 1.9 + li * 30) * 20);
            const tx = x + li * 6;
            for (let row = 0; row < th; row++) {
              const tier = (row % 9) * 0.4;
              const span = Math.max(1, Math.floor((row / th) * 12 + tier));
              this.px(tx - Math.floor(span / 2), hy - th + row, span, 1, layer.col);
            }
          }
        });
        this.pen.drawTree(cx - 95, hy, 42, gMid, mixHex(gMid, palette.accent, 0.28), gNear, '#2b1b14');
        this.pen.drawTree(cx + 100, hy, 46, gMid, mixHex(gMid, palette.accent, 0.28), gNear, '#2b1b14');
        this.px(0, hy, W, H - hy, gNear);
        this.drawForegroundFraming(hy, mixHex(gNear, '#000000', 0.4), palette.accent2);
        break;
      }
      case 'sakura': {
        this.drawFarHills(hy, horizonSky, gFar);
        for (let x = 0; x < W; x++) {
          const hill = Math.floor(11 + Math.sin(x * 0.025) * 7);
          this.px(x, hy - hill, 1, hill + 4, gFar);
        }
        // Detailed Torii gate centered-left
        const gx = cx - 96;
        this.pen.bevelBox(gx, hy - 38, 4, 38, palette.accent2, '#ffffff', '#7f1d1d', '#090910');
        this.pen.bevelBox(gx + 28, hy - 38, 4, 38, palette.accent2, '#ffffff', '#7f1d1d', '#090910');
        this.pen.bevelBox(gx - 7, hy - 42, 46, 4, palette.accent2, '#ffffff', '#7f1d1d', '#090910');
        this.pen.bevelBox(gx - 4, hy - 32, 40, 3, palette.accent2, null, '#7f1d1d');
        // Hero shaded Sakura tree centered-right
        this.pen.drawTree(
          cx + 90, hy, 56,
          palette.accent,
          mixHex(palette.accent, '#ffffff', 0.35),
          mixHex(palette.accent, gNear, 0.45),
          '#3b2318'
        );
        this.px(0, hy, W, H - hy, gNear);
        break;
      }
      case 'desert': {
        [cx - 108, cx + 82].forEach((mx, i) => {
          const mw = 48 + i * 18;
          const mh = 28 + i * 8;
          this.px(mx - mw / 2, hy - mh, mw, mh, farHaze);
          this.px(mx - mw / 2 - 7, hy - mh + 10, mw + 14, mh - 10, farHaze);
        });
        for (let x = 0; x < W; x++) {
          const d1 = Math.floor(20 + Math.sin(x * 0.02) * 11);
          const d2 = Math.floor(11 + Math.sin(x * 0.032 + 1.8) * 7);
          this.px(x, hy - d1, 1, d1 + 6, gFar);
          this.px(x, hy - d1, 1, 2, mixHex(gFar, palette.accent, 0.35));
          this.px(x, hy - d2, 1, d2 + 8, gMid);
        }
        [cx - 118, cx + 22, cx + 124].forEach((sx, idx) => {
          const ch = 20 + idx * 4;
          this.pen.bevelBox(sx, hy - ch, 4, ch, gNear, mixHex(gNear, palette.accent, 0.25), '#07070c');
          this.px(sx - 5, hy - ch + 6, 5, 3, gNear);
          this.px(sx - 5, hy - ch + 2, 3, 6, gNear);
          this.px(sx + 4, hy - ch + 9, 5, 3, gNear);
          this.px(sx + 6, hy - ch + 4, 3, 7, gNear);
        });
        this.px(0, hy, W, H - hy, gNear);
        break;
      }
      case 'cybergrid': {
        this.drawFarHills(hy, horizonSky, gFar);
        const gY = Math.floor(H * 0.6);
        this.px(0, gY, W, H - gY, gNear);
        this.pen.glow(cx, gY, 54, palette.accent, 0.25);
        this.px(0, gY, W, 2, palette.accent);
        for (let i = 1; i <= 11; i++) {
          const ly = gY + Math.floor(Math.pow(i / 11, 1.85) * (H - gY));
          this.px(0, ly, W, 1, rgba(palette.accent2, 0.5 + (i / 11) * 0.5));
        }
        const scroll = (t * 0.55) % 1;
        for (let i = -12; i <= 12; i++) {
          const bx = cx + (i + scroll - 0.5) * 38;
          for (let step = 0; step < H - gY; step++) {
            const p = step / (H - gY);
            this.px(Math.round(cx + (bx - cx) * p), gY + step, 1, 1, palette.accent);
          }
        }
        break;
      }
      case 'space': {
        this.pen.glow(Math.floor(W * 0.3), Math.floor(H * 0.32), 56, palette.accent, 0.16);
        this.pen.glow(Math.floor(W * 0.72), Math.floor(H * 0.42), 46, palette.accent2, 0.16);
        for (let i = 0; i < 30; i++) {
          const ax = Math.floor(hash(i * 4.2) * W);
          const ay = Math.floor(H * 0.42 + Math.sin(ax * 0.025) * 14 + hash(i * 9.1) * 10);
          this.px(ax, ay, 2 + (i % 2), 2, i % 2 === 0 ? palette.accent2 : farHaze);
        }
        for (let x = 0; x < W; x++) {
          const h = Math.floor(24 + Math.sin(x * 0.032) * 8 + Math.cos(x * 0.085) * 3);
          this.px(x, H - h, 1, h, gMid);
          this.px(x, H - h, 1, 2, mixHex(gMid, palette.accent, 0.25));
        }
        this.pen.disc(cx - 72, H - 12, 7, gNear);
        this.pen.disc(cx + 68, H - 10, 9, gNear);
        break;
      }
      case 'island': {
        const islands = [
          { x: cx - 108, y: Math.floor(H * 0.46), w: 62 },
          { x: cx + 32, y: Math.floor(H * 0.35), w: 78 }
        ];
        islands.forEach((isl, idx) => {
          const bob = Math.round(Math.sin(t * 1.4 + idx * 2) * 3);
          const y0 = isl.y + bob;
          this.pen.bevelBox(isl.x, y0, isl.w, 5, palette.accent, '#ffffff', gMid);
          this.px(isl.x + 5, y0 + 5, isl.w - 10, 9, gMid);
          this.px(isl.x + 15, y0 + 14, isl.w - 30, 10, gNear);
          this.pen.drawTree(isl.x + 18, y0, 22, gMid, palette.accent2, gNear, '#3b2318');
          const wfX = isl.x + Math.floor(isl.w * 0.56);
          for (let wy = 0; wy < 56; wy++) {
            const flick = ((wy + Math.floor(t * 18)) % 5) < 2;
            this.px(wfX, y0 + 4 + wy, 3, 1, flick ? '#ffffff' : palette.accent2);
          }
          this.pen.glow(wfX + 2, y0 + 58, 9, '#ffffff', 0.22);
        });
        this.px(0, H - 14, W, 14, gNear);
        break;
      }
      case 'village': {
        this.drawFarHills(hy, horizonSky, gFar);
        [-126, -46, 36, 110].forEach((dx, idx) => {
          const hx = cx + dx;
          const hw = 30 + (idx % 2) * 6;
          const hh = 22 + (idx % 2) * 5;
          this.pen.bevelBox(hx, hy - hh, hw, hh, gMid, mixHex(gMid, '#ffffff', 0.14), gNear, '#090910');
          for (let r = 0; r < 10; r++) {
            this.px(hx - 3 + r, hy - hh - 10 + r, hw + 6 - r * 2, 1, gNear);
          }
          this.pen.glow(hx + 9, hy - hh + 10, 10, palette.accent, 0.22);
          this.pen.drawWindow(hx + 6, hy - hh + 6, 7, 7, gNear, palette.accent, '#ffffff', true);
          this.px(hx + hw - 8, hy - hh - 11, 4, 7, gNear);
          for (let s = 0; s < 4; s++) {
            const prog = (t * 0.45 + s * 0.25 + idx * 0.15) % 1;
            const sx = hx + hw - 6 + Math.round(Math.sin(t * 2 + s) * 3);
            const sy = hy - hh - 13 - Math.floor(prog * 18);
            this.pen.disc(sx, sy, 2 + Math.floor(prog * 1.5), rgba('#e2e8f0', 0.5 * (1 - prog)));
          }
        });
        this.px(0, hy, W, H - hy, gNear);
        break;
      }
      case 'lighthouse': {
        this.drawFarHills(hy, horizonSky, gFar);
        this.px(0, hy - 22, Math.floor(W * 0.34), 22, gMid);
        this.px(0, hy - 32, Math.floor(W * 0.22), 10, gNear);
        const lx = Math.floor(W * 0.13);
        this.pen.bevelBox(lx, hy - 78, 12, 46, '#e2e8f0', '#ffffff', '#94a3b8', '#090910');
        this.px(lx, hy - 66, 12, 8, palette.accent2);
        this.px(lx, hy - 48, 12, 8, palette.accent2);
        this.pen.glow(lx + 6, hy - 84, 15, palette.accent, 0.35);
        this.px(lx + 2, hy - 88, 8, 10, palette.accent);
        this.px(lx - 1, hy - 91, 14, 3, gNear);
        break;
      }
      case 'temple': {
        this.drawFarHills(hy, horizonSky, gFar);
        const tx = cx - 28;
        for (let tier = 0; tier < 3; tier++) {
          const w = 56 - tier * 12;
          const x0 = tx + tier * 6;
          const y0 = hy - 22 - tier * 20;
          this.pen.bevelBox(x0 + 5, y0, w - 10, 16, gMid, mixHex(gMid, '#ffffff', 0.15), gNear, '#090910');
          this.pen.bevelBox(x0 - 3, y0 - 4, w + 6, 4, gNear, mixHex(gNear, palette.accent, 0.2), '#07070c');
          this.pen.glow(x0 + Math.floor(w / 2), y0 + 8, 9, palette.accent, 0.25);
          this.px(x0 + Math.floor(w / 2) - 3, y0 + 4, 6, 7, palette.accent);
        }
        this.px(tx + 27, hy - 76, 2, 14, palette.accent2);
        this.pen.drawTree(cx - 90, hy, 34, gMid, palette.accent, gNear, '#2b1b14');
        this.pen.drawTree(cx + 90, hy, 32, gMid, palette.accent, gNear, '#2b1b14');
        this.px(0, hy, W, H - hy, gNear);
        break;
      }
      case 'arctic': {
        this.drawFarHills(hy, horizonSky, gFar);
        [cx - 115, cx, cx + 115].forEach((ix, i) => {
          const ih = 28 + i * 8;
          for (let r = 0; r < ih; r++) {
            const w = 8 + r * 1.5;
            const col = r < 8 ? '#f8fafc' : mixHex(gFar, '#ffffff', 0.25);
            this.px(ix - w / 2, hy - ih + r, w, 1, col);
          }
        });
        this.px(0, hy, W, H - hy, gMid);
        break;
      }
      case 'arcade': {
        this.drawFarHills(hy, horizonSky, gFar);
        for (let x = 0; x < W; x += 20) {
          this.pen.bevelBox(x, hy, 19, H - hy, gMid, palette.accent, gNear);
          this.px(x, hy, 19, 3, palette.accent);
        }
        this.pen.bevelBox(cx - 88, hy - 44, 54, 7, palette.accent2, '#ffffff', gNear, '#090910');
        this.pen.bevelBox(cx + 38, hy - 56, 60, 7, palette.accent, '#ffffff', gNear, '#090910');
        const kx = cx - 140;
        this.pen.bevelBox(kx, hy - 36, 36, 36, gFar, mixHex(gFar, '#ffffff', 0.2), gNear, '#090910');
        for (let b = 0; b < 36; b += 10) this.px(kx + b, hy - 42, 6, 6, gFar);
        break;
      }
      case 'meadow': {
        this.drawFarHills(hy, horizonSky, gFar);
        for (let x = 0; x < W; x++) {
          const h1 = Math.floor(20 + Math.sin(x * 0.022) * 10);
          const h2 = Math.floor(11 + Math.cos(x * 0.032) * 6);
          this.px(x, hy - h1, 1, h1 + 16, gFar);
          this.px(x, hy - h2 + 5, 1, h2 + 16, gMid);
        }
        this.pen.drawTree(cx - 115, hy - 6, 36, gMid, mixHex(gMid, palette.accent, 0.3), gNear, '#3b2318');
        this.px(0, hy, W, H - hy, gNear);
        this.drawForegroundFraming(hy, mixHex(gNear, '#000000', 0.35), palette.accent);
        for (let i = 0; i < 32; i++) {
          const fx = Math.floor(hash(i * 5.7) * W);
          const fy = hy + 4 + Math.floor(hash(i * 9.3) * (H - hy - 10));
          this.px(fx, fy, 2, 2, i % 2 === 0 ? palette.accent : palette.accent2);
        }
        break;
      }
      case 'subway': {
        this.drawFarHills(hy, horizonSky, gFar);
        const by = Math.floor(H * 0.62);
        this.pen.bevelBox(0, by, W, 9, gMid, palette.accent, gNear);
        for (let x = 20; x < W; x += 50) {
          this.pen.bevelBox(x, by + 9, 8, H - by, gNear, gMid, '#05050a');
        }
        this.px(0, H - 16, W, 16, gNear);
        break;
      }
      case 'cafe': {
        // Exterior sidewalk cafe fallback if ever referenced directly
        this.cafeSim.render(this.pen, this.theme, W, H, t);
        break;
      }
      case 'themepark': {
        renderDisneyInterior(this.pen, this.theme, W, H, t);
        break;
      }
      case 'fairground': {
        this.drawFarHills(hy, horizonSky, gFar);
        for (let x = 0; x < W; x++) {
          const track = Math.floor(22 + Math.sin(x * 0.035) * 14);
          this.px(x, hy - track, 1, 2, farHaze);
          if (x % 12 === 0) this.px(x, hy - track, 1, track, farHaze);
        }
        [cx - 102, cx + 102].forEach((tx, idx) => {
          const tw = idx === 0 ? 58 : 48;
          const th = idx === 0 ? 44 : 36;
          for (let r = 0; r < th; r++) {
            const rowW = Math.floor(6 + (r / th) * tw);
            for (let x = 0; x < rowW; x += 5) {
              this.px(tx - Math.floor(rowW / 2) + x, hy - th + r, 5, 1, ((x / 5) | 0) % 2 === 0 ? palette.accent : '#fff5f8');
            }
          }
          this.px(tx, hy - th - 8, 2, 8, '#ffffff');
          this.px(tx + 2, hy - th - 8, 6, 3, palette.accent2);
        });
        this.px(0, hy, W, H - hy, gNear);
        // Fairground visitors strolling on midway!
        for (let v = 0; v < 5; v++) {
          const vx = ((t * (11 + v * 2) + v * 72) % (W + 40)) - 20;
          this.pen.drawPerson(vx, hy + 14 + (v % 3) * 8, {
            dir: 1, walkPhase: t * 8 + v,
            shirt: v % 2 === 0 ? palette.accent : palette.accent2
          });
        }
        break;
      }
      case 'boardwalk': {
        this.drawFarHills(hy, horizonSky, gFar);
        this.pen.bevelBox(0, hy - 3, W, 8, gMid, mixHex(gMid, '#ffffff', 0.16), gNear);
        for (let x = 10; x < W; x += 26) this.px(x, hy + 5, 4, H - hy, gNear);
        [cx - 120, cx - 30].forEach((bx, i) => {
          this.pen.bevelBox(bx, hy - 40, 46, 37, gFar, mixHex(gFar, '#ffffff', 0.14), gNear, '#090910');
          this.px(bx - 3, hy - 44, 52, 5, i === 0 ? palette.accent : palette.accent2);
          this.pen.glow(bx + 23, hy - 22, 20, palette.accent, 0.24);
          this.px(bx + 7, hy - 30, 32, 16, palette.accent);
        });
        for (let v = 0; v < 4; v++) {
          const vx = W - (((t * 14 + v * 84) % (W + 40)) - 20);
          this.pen.drawPerson(vx, hy + 2, { dir: -1, walkPhase: t * 8 + v, shirt: palette.accent2 });
        }
        break;
      }
      case 'ramen': {
        for (let i = 0; i < 12; i++) this.px(i * 42, hy - 68, 36, 68, farHaze);
        const sx = cx - 88;
        const sw = 176;
        this.pen.bevelBox(sx, hy - 72, sw, 72, gMid, mixHex(gMid, '#ffffff', 0.14), gNear, '#090910');
        this.pen.bevelBox(sx - 10, hy - 80, sw + 20, 11, gNear, palette.accent2, '#07070c');
        this.pen.glow(cx, hy - 28, 40, palette.accent, 0.3);
        this.px(sx + 10, hy - 44, sw - 20, 30, palette.accent);
        for (let nx = sx + 12; nx < sx + sw - 16; nx += 16) {
          this.pen.bevelBox(nx, hy - 56, 12, 14, palette.accent2, '#ffffff', '#7f1d1d');
        }
        [sx + 4, sx + sw - 12].forEach((lx) => {
          this.pen.glow(lx + 4, hy - 60, 14, '#ff4d6d', 0.35);
          this.px(lx, hy - 66, 8, 13, '#ff4d6d');
          this.px(lx + 2, hy - 63, 4, 7, '#ffd166');
        });
        this.px(0, hy, W, H - hy, gNear);
        // Seated customers at ramen counter!
        [cx - 40, cx + 10, cx + 52].forEach((rx, ri) => {
          this.pen.drawPerson(rx, hy + 8, {
            dir: 1, sitting: true, cup: true, walkPhase: t * 2 + ri,
            shirt: ri === 0 ? '#f43f5e' : ri === 1 ? '#3b82f6' : '#eab308'
          });
        });
        break;
      }
      case 'diner': {
        this.drawFarHills(hy, horizonSky, gFar);
        const dx = cx - 96;
        const dw = 192;
        this.pen.bevelBox(dx, hy - 52, dw, 52, gMid, '#e2e8f0', gNear, '#090910');
        this.px(dx - 5, hy - 58, dw + 10, 6, '#e2e8f0');
        this.px(dx - 5, hy - 54, dw + 10, 3, palette.accent);
        this.pen.glow(cx, hy - 30, 42, palette.accent2, 0.25);
        this.px(dx + 14, hy - 40, dw - 28, 22, palette.accent2);
        for (let wx = dx + 38; wx < dx + dw - 24; wx += 30) this.px(wx, hy - 40, 2, 22, gNear);
        this.px(0, hy, W, H - hy, gNear);
        const carX = cx + 44;
        this.pen.bevelBox(carX, hy - 12, 44, 8, palette.accent, '#ffffff', gNear, '#090910');
        this.px(carX + 8, hy - 18, 24, 6, palette.accent2);
        this.pen.disc(carX + 8, hy - 4, 4, '#09090f');
        this.pen.disc(carX + 34, hy - 4, 4, '#09090f');
        break;
      }
      case 'library': {
        this.px(0, 0, Math.floor(W * 0.24), H, gNear);
        this.px(Math.floor(W * 0.76), 0, Math.ceil(W * 0.24), H, gNear);
        for (let y = 20; y < H - 28; y += 24) {
          this.px(6, y, Math.floor(W * 0.21), 3, gMid);
          this.px(Math.floor(W * 0.78), y, Math.floor(W * 0.2), 3, gMid);
          for (let bx = 10; bx < Math.floor(W * 0.21); bx += 7) {
            const bh = 13 + Math.floor(hash(bx + y) * 7);
            this.px(bx, y - bh, 5, bh, (bx + y) % 3 === 0 ? palette.accent : palette.accent2);
          }
          for (let bx = Math.floor(W * 0.78); bx < W - 10; bx += 7) {
            const bh = 13 + Math.floor(hash(bx * 2 + y) * 7);
            this.px(bx, y - bh, 5, bh, (bx + y) % 2 === 0 ? palette.accent2 : gFar);
          }
        }
        this.pen.bevelBox(0, H - 28, W, 28, gMid, palette.accent, gNear);
        const lx = cx - 44;
        this.px(lx, H - 44, 3, 16, gNear);
        this.pen.glow(lx + 1, H - 48, 22, palette.accent, 0.3);
        this.pen.bevelBox(lx - 7, H - 51, 17, 7, palette.accent, '#ffffff', palette.accent2);
        // Reader sitting at library desk!
        this.pen.drawPerson(cx + 12, H - 24, { dir: -1, sitting: true, cup: true, walkPhase: t * 2, shirt: palette.accent2 });
        break;
      }
      case 'greenhouse': {
        for (let x = 28; x < W; x += 58) this.px(x, 0, 2, hy, gFar);
        this.px(0, 22, W, 2, gFar);
        this.px(0, 60, W, 2, gFar);
        for (let x = 0; x < W; x++) {
          const fh = Math.floor(22 + Math.sin(x * 0.04) * 11 + Math.cos(x * 0.1) * 5);
          this.px(x, hy - fh, 1, fh + 10, gMid);
        }
        [cx - 90, cx, cx + 90].forEach((px0, i) => {
          this.px(px0, 24, 2, 22, gNear);
          this.pen.bevelBox(px0 - 6, 46, 14, 8, palette.accent2, '#ffffff', gNear);
          this.pen.disc(px0, 43, 9, i % 2 === 0 ? palette.accent : gFar);
        });
        this.px(0, hy, W, H - hy, gNear);
        break;
      }
      case 'venice': {
        let vx = 0;
        let idx = 0;
        while (vx < W) {
          const hw = 28 + Math.floor(hash(idx * 5.2) * 18);
          const hh = 42 + Math.floor(hash(idx * 9.1) * 36);
          const bCol = idx % 2 === 0 ? gMid : gFar;
          this.pen.bevelBox(vx, hy - hh, hw - 2, hh, bCol, mixHex(bCol, '#ffffff', 0.15), gNear, '#090910');
          this.px(vx, hy - hh - 3, hw - 2, 3, palette.accent2);
          for (let wy = hy - hh + 8; wy < hy - 8; wy += 13) {
            this.pen.drawWindow(vx + 6, wy, 6, 8, gNear, palette.accent, '#ffffff', false);
            if (hw > 32) this.pen.drawWindow(vx + 18, wy, 6, 8, gNear, palette.accent, '#ffffff', false);
          }
          vx += hw;
          idx++;
        }
        for (let dx = -30; dx <= 30; dx++) {
          const arch = Math.floor(Math.cos((dx / 30) * (Math.PI / 2)) * 13);
          this.px(cx + dx, hy - arch - 6, 1, 6, gNear);
        }
        break;
      }
      case 'station': {
        this.drawFarHills(hy, horizonSky, gFar);
        const py = Math.floor(H * 0.62);
        this.px(0, py + 10, W, H - py, gNear);
        this.pen.bevelBox(cx - 140, py - 54, 280, 6, gMid, '#ffffff', gNear, '#090910');
        [cx - 110, cx, cx + 110].forEach((px0) => this.px(px0, py - 48, 4, 58, gMid));
        this.pen.glow(cx, py - 37, 13, '#fff8eb', 0.22);
        this.pen.disc(cx, py - 37, 7, '#fff8eb');
        this.px(cx, py - 41, 1, 4, '#111111');
        this.px(cx, py - 37, 4, 1, '#111111');
        this.pen.bevelBox(cx - 88, py - 7, 34, 5, palette.accent2, '#ffffff', gNear);
        this.pen.drawPerson(cx - 72, py - 2, { dir: 1, sitting: true, shirt: palette.accent });
        this.pen.drawPerson(cx + 42, py + 10, { dir: -1, walkPhase: t * 3, shirt: '#f8fafc' });
        break;
      }
      case 'aquarium': {
        for (let x = 0; x < W; x++) {
          const sh = Math.floor(19 + Math.sin(x * 0.025) * 7);
          this.px(x, H - sh, 1, sh, gMid);
        }
        for (let k = 0; k < 14; k++) {
          const kx = Math.floor(W * (0.04 + k * 0.07));
          const kh = 38 + (k % 3) * 20;
          for (let y = 0; y < kh; y += 2) {
            const sway = Math.round(Math.sin(t * 2 + y * 0.08 + k) * 3);
            this.px(kx + sway, H - 16 - y, 2, 2, k % 2 === 0 ? palette.accent : palette.accent2);
          }
        }
        [cx - 108, cx + 82].forEach((kx) => {
          this.px(kx, H - 35, 16, 19, palette.accent2);
          this.px(kx - 6, H - 42, 10, 13, palette.accent);
          this.px(kx + 10, H - 45, 10, 16, palette.accent);
        });
        break;
      }
      case 'treehouse': {
        this.drawFarHills(hy, horizonSky, gFar);
        const tx = cx - 86;
        this.px(tx, 16, 32, H - 16, gMid);
        this.pen.disc(tx + 16, 14, 36, gFar);
        this.pen.bevelBox(tx - 10, hy - 76, 54, 32, palette.ground[0], palette.accent2, gNear, '#090910');
        for (let r = 0; r < 13; r++) this.px(tx - 16 + r, hy - 89 + r, 66 - r * 2, 1, gNear);
        this.pen.glow(tx + 9, hy - 62, 11, palette.accent, 0.3);
        this.pen.drawWindow(tx + 4, hy - 67, 10, 10, gNear, palette.accent, '#ffffff', true);
        this.pen.glow(tx + 30, hy - 62, 11, palette.accent2, 0.3);
        this.pen.drawWindow(tx + 25, hy - 67, 10, 10, gNear, palette.accent2, '#ffffff', true);
        const tx2 = cx + 68;
        this.px(tx2, 22, 28, H - 22, gMid);
        this.pen.disc(tx2 + 14, 19, 32, gFar);
        for (let bx = tx + 44; bx < tx2; bx += 3) {
          const sag = Math.floor(Math.sin(((bx - tx - 44) / (tx2 - tx - 44)) * Math.PI) * 11);
          this.px(bx, hy - 48 + sag, 2, 2, palette.accent2);
        }
        this.px(0, hy, W, H - hy, gNear);
        break;
      }
      case 'paris': {
        this.drawFarHills(hy, horizonSky, gFar);
        const ex = cx + 86;
        for (let y = 0; y < 90; y++) {
          const half = Math.max(1, Math.floor(Math.pow(y / 90, 1.7) * 22));
          this.px(ex - half, hy - 90 + y, half * 2, 1, gFar);
        }
        this.px(ex - 6, hy - 22, 12, 22, horizonSky);
        this.pen.bevelBox(cx - 148, hy - 90, 150, 90, gMid, mixHex(gMid, '#ffffff', 0.14), gNear, '#090910');
        for (let wy = hy - 78; wy < hy - 22; wy += 21) {
          for (let wx = cx - 134; wx < cx - 10; wx += 22) {
            this.pen.glow(wx + 5, wy + 6, 10, palette.accent, 0.2);
            this.pen.drawWindow(wx, wy, 10, 14, gNear, palette.accent, '#ffffff', true);
            this.px(wx - 2, wy + 11, 14, 2, gNear);
          }
        }
        this.px(0, hy, W, H - hy, gNear);
        break;
      }
      case 'cinema': {
        for (let i = 0; i < 10; i++) this.px(i * 42, hy - 68, 36, 68, farHaze);
        const mx = cx - 88;
        const mw = 176;
        this.pen.bevelBox(mx, hy - 86, mw, 86, gMid, mixHex(gMid, '#ffffff', 0.14), gNear, '#090910');
        this.pen.bevelBox(mx - 6, hy - 60, mw + 12, 19, gNear, '#ffffff', '#05050a');
        this.pen.glow(cx, hy - 51, 42, palette.accent, 0.28);
        this.px(mx - 3, hy - 57, mw + 6, 13, palette.accent);
        const phase = Math.floor(t * 8) % 2;
        for (let bx = mx - 5; bx < mx + mw + 6; bx += 5) {
          if (((bx / 5) + phase) % 2 === 0) {
            this.px(bx, hy - 60, 2, 2, '#ffffff');
            this.px(bx, hy - 43, 2, 2, '#ffffff');
          }
        }
        this.px(mx + Math.floor(mw * 0.35), hy - 35, Math.floor(mw * 0.3), 35, palette.accent2);
        this.px(0, hy, W, H - hy, gNear);
        // Guests arriving at cinema entrance
        this.pen.drawPerson(cx - 28, hy + 8, { dir: 1, walkPhase: t * 6, shirt: palette.accent });
        this.pen.drawPerson(cx + 32, hy + 10, { dir: -1, walkPhase: t * 6 + 1, shirt: '#e2e8f0' });
        break;
      }
    }
  }

  drawSprite() {
    const { sprite, palette } = this.theme;
    if (!sprite || sprite === 'none') return;
    const W = this.W;
    const H = this.H;
    const cx = Math.floor(W / 2);
    const hy = this.horizonY();
    const t = this.time;

    switch (sprite) {
      case 'flamingo': {
        const fx = cx + 52;
        const fy = hy - 2;
        const step = Math.sin(t * 2.2) > 0 ? 2 : 0;
        this.px(fx, fy - 14, 2, 16, '#f4a261');
        this.px(fx + 3, fy - 14, 2, 12 + step, '#f4a261');
        this.pen.disc(fx + 2, fy - 17, 6, '#ff8da1');
        this.pen.disc(fx + 3, fy - 16, 3, '#ffd6e0');
        const bob = Math.round(Math.sin(t * 1.8) * 1.5);
        this.px(fx - 6, fy - 30 + bob, 3, 14, '#ff8da1');
        this.pen.disc(fx - 6, fy - 31 + bob, 3, '#ff7096');
        this.px(fx - 12, fy - 31 + bob, 4, 3, '#ffd166');
        this.px(fx - 13, fy - 29 + bob, 2, 2, '#1a1423');
        break;
      }
      case 'flock': {
        for (let i = 0; i < 6; i++) {
          const bx = ((t * 30 + i * 38) % (W + 48)) - 24;
          const by = Math.floor(H * 0.24 + i * 8 + Math.sin(t * 3 + i) * 4);
          const flap = Math.round(Math.sin(t * 10 + i) * 2.5);
          this.px(bx, by, 3, 2, palette.accent);
          this.px(bx - 3, by - flap, 3, 2, palette.accent);
          this.px(bx + 3, by - flap, 3, 2, palette.accent);
        }
        break;
      }
      case 'train': {
        const tx = ((t * 72) % (W + 200)) - 150;
        const ty = Math.floor(H * 0.62) - 10;
        for (let c = 0; c < 4; c++) {
          const carX = tx + c * 35;
          this.pen.bevelBox(carX, ty, 32, 10, palette.ground[2], palette.accent2, '#05050a');
          for (let w = 3; w < 29; w += 6) {
            this.px(carX + w, ty + 4, 3, 3, palette.accent);
          }
        }
        this.pen.glow(tx + 144, ty + 6, 15, '#ffffff', 0.32);
        this.px(tx + 140, ty + 4, 12, 3, '#ffffff');
        break;
      }
      case 'sailboat': {
        const sx = ((t * 15) % (W + 64)) - 32;
        const bob = Math.round(Math.sin(t * 2.2) * 1.5);
        const sy = hy - 3 + bob;
        this.pen.bevelBox(sx - 10, sy, 22, 4, palette.ground[2], palette.accent2, '#05050a');
        this.px(sx, sy - 21, 2, 21, '#e2e8f0');
        for (let r = 0; r < 16; r++) {
          this.px(sx + 2, sy - 19 + r, Math.floor(r * 0.8) + 2, 1, '#ffffff');
        }
        break;
      }
      case 'campfire': {
        const fx = cx;
        const fy = hy + 8;
        this.pen.glow(fx, fy - 5, 30, palette.accent, 0.34);
        this.px(fx - 10, fy, 20, 4, '#4a2c18');
        for (let f = 0; f < 12; f++) {
          const x0 = fx - 6 + Math.floor(hash(f + Math.floor(t * 10)) * 12);
          const fh = 5 + Math.floor(hash(f * 2 + Math.floor(t * 12)) * 11);
          this.px(x0, fy - fh, 2, fh, fh > 10 ? palette.accent2 : palette.accent);
        }
        break;
      }
      case 'cat': {
        const kx = cx - 28;
        const ky = hy - 2;
        this.px(kx, ky - 11, 11, 11, '#09090f');
        this.px(kx + 2, ky - 18, 8, 7, '#09090f');
        this.px(kx + 2, ky - 21, 2, 3, '#09090f');
        this.px(kx + 8, ky - 21, 2, 3, '#09090f');
        if (Math.floor(t * 2) % 7 !== 0) {
          this.px(kx + 3, ky - 15, 2, 2, palette.accent);
          this.px(kx + 7, ky - 15, 2, 2, palette.accent);
        }
        const sway = Math.round(Math.sin(t * 3) * 3);
        this.px(kx + 11, ky - 3, 6, 2, '#09090f');
        this.px(kx + 16 + sway, ky - 8, 2, 6, '#09090f');
        break;
      }
      case 'ufo': {
        const ux = Math.floor(cx + Math.sin(t * 0.9) * (W * 0.24));
        const uy = Math.floor(H * 0.28 + Math.cos(t * 2.1) * 6);
        if (Math.sin(t * 1.5) > -0.2) {
          for (let r = 0; r < 38; r += 3) {
            this.px(ux - 3 - r * 0.22, uy + 6 + r, 6 + r * 0.44, 2, rgba(palette.accent, 0.35));
          }
        }
        this.pen.glow(ux, uy, 20, palette.accent2, 0.28);
        this.px(ux - 6, uy - 5, 12, 5, palette.accent2);
        this.px(ux - 14, uy, 28, 5, '#cbd5e1');
        const lightOff = Math.floor(t * 8) % 3;
        this.px(ux - 10 + lightOff * 8, uy + 2, 3, 2, palette.accent);
        break;
      }
      case 'jellyfish': {
        for (let i = 0; i < 3; i++) {
          const jx = Math.floor(W * (0.25 + i * 0.26) + Math.sin(t + i * 2) * 12);
          const jy = Math.floor(H * 0.38 + Math.cos(t * 1.4 + i) * 14);
          const pulse = Math.round(Math.sin(t * 3 + i) * 2);
          this.pen.glow(jx, jy, 20, palette.accent, 0.25);
          this.px(jx - 8 - pulse, jy, 16 + pulse * 2, 6, palette.accent);
          this.px(jx - 5, jy - 3, 10, 3, palette.accent2);
          for (let k = -5; k <= 5; k += 3) {
            const wave = Math.round(Math.sin(t * 4 + k + i) * 2.5);
            this.px(jx + k + wave, jy + 6, 2, 13, palette.accent2);
          }
        }
        break;
      }
      case 'koi': {
        for (let i = 0; i < 4; i++) {
          const kx = ((t * (20 + i * 5) + i * 95) % (W + 48)) - 24;
          const ky = hy + 14 + i * 13 + Math.round(Math.sin(t * 2 + i) * 4);
          const wag = Math.round(Math.sin(t * 7 + i) * 2);
          this.px(kx, ky, 9, 3, i % 2 === 0 ? palette.accent : palette.accent2);
          this.px(kx - 3, ky + wag, 3, 3, '#ffffff');
        }
        break;
      }
      case 'windmill': {
        const wx = cx + 82;
        const wy = hy - 36;
        this.pen.bevelBox(wx - 7, wy, 14, 36, palette.ground[2], palette.accent2, '#07070c');
        this.px(wx - 5, wy - 7, 10, 7, palette.accent2);
        const angle = t * 1.4;
        for (let b = 0; b < 4; b++) {
          const a = angle + (b * Math.PI) / 2;
          for (let r = 2; r <= 22; r++) {
            this.px(Math.round(wx + Math.cos(a) * r), Math.round(wy + Math.sin(a) * r), 2, 2, '#ffffff');
          }
        }
        break;
      }
      case 'lanterns': {
        for (let i = 0; i < 9; i++) {
          const lx = Math.floor(W * (0.08 + i * 0.1) + Math.sin(t + i * 1.7) * 7);
          const ly = H - (((t * 14 + i * 32) % (H + 32)));
          this.pen.glow(lx + 3, ly + 4, 12, palette.accent, 0.25);
          this.px(lx, ly, 6, 8, palette.accent);
          this.px(lx + 1, ly + 1, 4, 5, palette.accent2);
          this.px(lx + 2, ly + 8, 2, 2, '#fff3b0');
        }
        break;
      }
      case 'invaders': {
        const stepX = Math.round(Math.sin(t * 1.8) * 26);
        const frame = Math.floor(t * 3) % 2;
        for (let i = 0; i < 4; i++) {
          const ix = Math.floor(cx - 108 + i * 72 + stepX);
          const iy = Math.floor(H * 0.24 + (i % 2) * 16);
          const col = i % 2 === 0 ? palette.accent : palette.accent2;
          this.pen.glow(ix, iy, 13, col, 0.22);
          this.px(ix - 6, iy, 12, 6, col);
          this.px(ix - 3, iy - 3, 6, 3, col);
          this.px(ix - 4, iy + 2, 2, 2, '#000000');
          this.px(ix + 2, iy + 2, 2, 2, '#000000');
          this.px(ix - 6 - frame * 2, iy + 6, 3, 3, col);
          this.px(ix + 3 + frame * 2, iy + 6, 3, 3, col);
        }
        break;
      }
      case 'astronaut': {
        const ax = Math.floor(cx - 48 + Math.sin(t * 0.8) * 18);
        const ay = Math.floor(H * 0.4 + Math.cos(t * 1.1) * 10);
        this.px(ax, ay, 8, 8, '#ffffff');
        this.px(ax + 3, ay + 2, 5, 3, palette.accent);
        this.px(ax, ay + 8, 8, 10, '#e2e8f0');
        this.px(ax - 3, ay + 10, 3, 6, palette.accent2);
        this.px(ax, ay + 18, 3, 5, '#cbd5e1');
        this.px(ax + 5, ay + 18, 3, 5, '#cbd5e1');
        break;
      }
      case 'dragonfly': {
        for (let i = 0; i < 5; i++) {
          const dx = Math.floor(cx + Math.sin(t * (1.2 + i * 0.2) + i * 2) * (W * 0.34));
          const dy = Math.floor(H * 0.55 + Math.cos(t * 2.5 + i) * 20);
          this.px(dx, dy, 6, 2, palette.accent);
          const wing = Math.floor(t * 20) % 2;
          this.px(dx + 1, dy - 3 + wing * 2, 3, 3, '#ffffff');
        }
        break;
      }
      case 'comet': {
        const progress = (t * 0.28) % 1.4;
        if (progress < 1) {
          const cx0 = Math.floor(progress * (W + 64) - 32);
          const cy0 = Math.floor(H * 0.12 + progress * (H * 0.32));
          this.pen.glow(cx0, cy0, 16, palette.accent, 0.32);
          for (let k = 0; k < 20; k++) {
            this.px(cx0 - k * 2.5, cy0 - Math.floor(k * 0.9), 2, 2, k < 5 ? '#ffffff' : palette.accent);
          }
          this.pen.disc(cx0, cy0, 3, '#ffffff');
        }
        break;
      }
      case 'lighthouseBeam': {
        const lx = Math.floor(W * 0.13) + 6;
        const ly = hy - 83;
        const sweep = Math.sin(t * 1.2);
        if (sweep > -0.35) {
          for (let d = 6; d < 155; d += 2) {
            const spread = Math.floor(d * 0.14);
            const bx = lx + d;
            const by = Math.floor(ly + sweep * d * 0.12);
            this.px(bx, by - spread, 2, spread * 2 + 2, rgba(palette.accent, 0.24));
          }
        }
        break;
      }
      case 'slime': {
        for (let i = 0; i < 3; i++) {
          const sx = cx - 64 + i * 64;
          const jump = Math.abs(Math.sin(t * 3.2 + i * 1.3));
          const sy = hy - 7 - Math.floor(jump * 20);
          const col = i === 1 ? palette.accent2 : palette.accent;
          this.px(sx - 6, sy, 12, 8, col);
          this.px(sx - 5, sy - 3, 10, 3, col);
          this.px(sx - 3, sy + 2, 2, 2, '#000000');
          this.px(sx + 1, sy + 2, 2, 2, '#000000');
        }
        break;
      }
      case 'lightning': {
        if (Math.sin(t * 4.7) > 0.92) {
          let lx = cx + 30;
          for (let ly = 0; ly < hy; ly += 3) {
            this.px(lx, ly, 2, 3, '#ffffff');
            lx += Math.round((hash(ly + Math.floor(t * 20)) - 0.5) * 8);
          }
        }
        break;
      }
      case 'steam': {
        const sx = cx;
        const sy = hy - 22;
        for (let i = 0; i < 8; i++) {
          const prog = (t * 0.6 + i * 0.2) % 1.4;
          if (prog < 1) {
            const xOff = Math.round(Math.sin(t * 3 + i * 2) * 4 + (i % 2 === 0 ? -18 : 14));
            const py = sy - Math.floor(prog * 34);
            this.pen.disc(sx + xOff, py, 2 + Math.floor(prog * 1.5), rgba('#ffffff', 0.45 * (1 - prog)));
          }
        }
        break;
      }
      case 'fireworks': {
        this.drawFireworksBurst();
        break;
      }
      case 'ferris': {
        const fx = cx;
        const fy = hy - 56;
        const r = 40;
        for (let d = 0; d < 56; d++) {
          this.px(fx - Math.floor(d * 0.35), fy + d, 2, 1, palette.ground[2]);
          this.px(fx + Math.floor(d * 0.35), fy + d, 2, 1, palette.ground[2]);
        }
        this.pen.glow(fx, fy, 44, palette.accent, 0.16);
        for (let a = 0; a < 64; a++) {
          const ang = (a / 64) * Math.PI * 2;
          this.px(fx + Math.round(Math.cos(ang) * r), fy + Math.round(Math.sin(ang) * r), 2, 2, '#e2e8f0');
        }
        for (let g = 0; g < 10; g++) {
          const ang = t * 0.6 + (g * Math.PI) / 5;
          const gx = fx + Math.round(Math.cos(ang) * r);
          const gy = fy + Math.round(Math.sin(ang) * r);
          for (let s = 3; s < r; s += 3) {
            this.px(fx + Math.round(Math.cos(ang) * s), fy + Math.round(Math.sin(ang) * s), 1, 1, palette.accent2);
          }
          this.pen.glow(gx, gy + 2, 8, g % 2 === 0 ? palette.accent : palette.accent2, 0.3);
          this.px(gx - 3, gy, 7, 7, g % 2 === 0 ? palette.accent : palette.accent2);
          this.px(gx - 2, gy + 2, 3, 2, '#ffffff');
        }
        break;
      }
      case 'coaster': {
        for (let x = 0; x < W; x += 2) {
          const ty = hy - 28 - Math.floor(Math.sin(x * 0.025) * 22 + Math.cos(x * 0.012) * 10);
          this.px(x, ty, 2, 2, palette.accent2);
          if (x % 16 === 0) this.px(x, ty + 2, 1, hy - ty, palette.ground[1]);
        }
        const headX = ((t * 95) % (W + 64)) - 32;
        for (let c = 0; c < 5; c++) {
          const carX = headX - c * 9;
          const cy = hy - 33 - Math.floor(Math.sin(carX * 0.025) * 22 + Math.cos(carX * 0.012) * 10);
          this.px(carX, cy, 7, 4, c === 0 ? '#ffffff' : palette.accent);
        }
        break;
      }
      case 'carousel': {
        const cy = hy - 30;
        this.pen.glow(cx, cy, 40, palette.accent, 0.25);
        this.px(cx - 36, cy - 13, 72, 5, palette.accent2);
        this.px(cx - 39, cy - 8, 78, 5, palette.accent);
        this.px(cx - 32, cy + 22, 64, 7, palette.ground[2]);
        this.px(cx - 3, cy - 8, 6, 30, palette.accent2);
        for (let h = 0; h < 6; h++) {
          const phase = t * 2.2 + (h * Math.PI) / 3;
          const hx = cx + Math.round(Math.sin(phase) * 26);
          const bob = Math.round(Math.cos(t * 4 + h) * 3);
          this.px(hx, cy - 3, 2, 25, '#ffd166');
          this.px(hx - 3, cy + 8 + bob, 7, 5, h % 2 === 0 ? '#ffffff' : palette.accent);
        }
        break;
      }
      case 'gondola': {
        const gx = ((t * 22) % (W + 80)) - 40;
        const gy = hy + 10 + Math.round(Math.sin(t * 2) * 2);
        this.pen.glow(gx - 14, gy - 6, 11, palette.accent, 0.35);
        this.px(gx - 16, gy, 32, 4, '#0b0b12');
        this.px(gx - 19, gy - 3, 5, 5, '#0b0b12');
        this.px(gx + 14, gy - 5, 5, 6, '#0b0b12');
        this.px(gx - 14, gy - 6, 3, 3, palette.accent);
        this.px(gx + 5, gy - 10, 4, 10, '#e2e8f0');
        break;
      }
      case 'neonSign': {
        const nx = cx - 20;
        const ny = Math.floor(H * 0.22);
        const flicker = Math.sin(t * 11) > -0.75;
        this.pen.glow(cx, ny + 11, 28, palette.accent, flicker ? 0.32 : 0.08);
        this.pen.bevelBox(nx - 3, ny - 3, 46, 26, '#090910', palette.accent2, palette.accent2);
        if (flicker) {
          this.px(nx + 7, ny + 5, 26, 3, palette.accent);
          this.px(nx + 10, ny + 11, 20, 3, '#ffffff');
          this.px(nx + 13, ny + 16, 14, 2, palette.accent2);
        }
        break;
      }
      case 'vinyl': {
        const vy = Math.floor(H * 0.44);
        for (let b = -5; b <= 5; b++) {
          const bh = 5 + Math.floor(Math.abs(Math.sin(t * 5 + b * 0.9)) * 22);
          this.px(cx + b * 6, vy + 22 - bh, 4, bh, b % 2 === 0 ? palette.accent : palette.accent2);
        }
        const spin = Math.floor(t * 8) % 4;
        this.pen.disc(cx, vy - 10, 11, '#111118');
        this.pen.disc(cx, vy - 10, 4, palette.accent);
        this.px(cx + (spin < 2 ? -6 : 5), vy - 15 + (spin % 2) * 8, 2, 2, '#ffffff');
        break;
      }
      case 'fishSchool': {
        for (let i = 0; i < 8; i++) {
          const fx = ((t * (22 + i * 4) + i * 54) % (W + 40)) - 20;
          const fy = Math.floor(H * (0.22 + (i % 4) * 0.14) + Math.sin(t * 3 + i) * 5);
          const col = i % 2 === 0 ? palette.accent : palette.accent2;
          this.px(fx, fy, 7, 3, col);
          this.px(fx - 2, fy - 1 + (Math.floor(t * 6 + i) % 2), 2, 4, '#ffffff');
        }
        const mx = W - (((t * 14) % (W + 64)) - 32);
        const my = Math.floor(H * 0.36 + Math.sin(t * 1.6) * 7);
        this.px(mx - 10, my, 20, 4, palette.ground[2]);
        this.px(mx - 3, my - 3, 8, 10, palette.ground[2]);
        this.px(mx + 10, my + 1, 10, 2, palette.ground[2]);
        break;
      }
      case 'balloonCart': {
        const bx = cx - 44;
        const by = hy - 22;
        const colors = [palette.accent, palette.accent2, '#ffffff', '#ff595e', '#8ac926'];
        for (let i = 0; i < 5; i++) {
          const sway = Math.round(Math.sin(t * 2 + i) * 3);
          const px0 = bx + (i - 2) * 6 + sway;
          const py0 = by - 22 - (i % 2) * 6;
          this.px(px0, py0 + 6, 1, 16, '#cbd5e1');
          this.pen.disc(px0, py0 + 2, 4, colors[i]);
          this.px(px0 - 1, py0, 2, 2, '#ffffff');
        }
        break;
      }
      case 'parade': {
        for (let f = 0; f < 3; f++) {
          const fx = ((t * 30 + f * 105) % (W + 130)) - 65;
          const fy = hy - 14;
          this.pen.glow(fx + 20, fy + 3, 18, palette.accent, 0.25);
          this.pen.bevelBox(fx, fy, 38, 11, f % 2 === 0 ? palette.accent : palette.accent2, '#ffffff', '#090910');
          this.px(fx + 6, fy - 8, 22, 8, '#ffffff');
          this.pen.disc(fx + 8, fy + 12, 3, '#0b0b12');
          this.pen.disc(fx + 30, fy + 12, 3, '#0b0b12');
        }
        break;
      }
      case 'clockwork': {
        const cy = Math.floor(H * 0.4);
        this.pen.glow(cx, cy, 26, palette.accent2, 0.26);
        this.pen.disc(cx, cy, 16, palette.ground[2]);
        this.pen.disc(cx, cy, 13, palette.accent2);
        const minA = t * 1.4;
        const hrA = t * 0.25;
        for (let r = 1; r <= 10; r++) {
          this.px(cx + Math.round(Math.cos(minA) * r), cy + Math.round(Math.sin(minA) * r), 2, 2, '#0b0b12');
          if (r <= 6) this.px(cx + Math.round(Math.cos(hrA) * r), cy + Math.round(Math.sin(hrA) * r), 2, 2, '#0b0b12');
        }
        const pend = Math.round(Math.sin(t * 2.5) * 10);
        this.px(cx + pend, cy + 28, 4, 4, palette.accent);
        break;
      }
      case 'butterflyGarden': {
        for (let i = 0; i < 8; i++) {
          const bx = Math.floor(cx + Math.sin(t * (0.9 + i * 0.15) + i * 2) * (W * 0.34));
          const by = Math.floor(H * 0.45 + Math.cos(t * 1.8 + i) * 26);
          const wing = Math.floor(t * 14 + i) % 2;
          const col = i % 2 === 0 ? palette.accent : palette.accent2;
          this.px(bx, by, 2, 3, '#0b0b12');
          this.px(bx - 3, by - wing * 2, 3, 3, col);
          this.px(bx + 2, by - wing * 2, 3, 3, col);
        }
        break;
      }
      case 'fountain': {
        const fy = hy - 3;
        this.pen.bevelBox(cx - 22, fy - 5, 44, 8, palette.ground[2], '#ffffff', '#090910');
        this.px(cx - 6, fy - 19, 12, 14, palette.ground[1]);
        this.pen.glow(cx, fy - 19, 18, palette.accent, 0.25);
        for (let d = 0; d < 20; d++) {
          const prog = (t * 1.5 + d * 0.14) % 1;
          const dir = d % 2 === 0 ? 1 : -1;
          const dx = Math.round(dir * prog * (13 + (d % 4) * 5));
          const dy = Math.round(-Math.sin(prog * Math.PI) * 28);
          this.px(cx + dx, fy - 19 + dy, 2, 2, d % 3 === 0 ? '#ffffff' : palette.accent);
        }
        break;
      }
    }
  }

  drawFireworksBurst() {
    const { palette } = this.theme;
    const W = this.W;
    const H = this.H;
    const t = this.time;
    const bursts = [
      { x: 0.22, y: 0.20, offset: 0 },
      { x: 0.52, y: 0.15, offset: 0.42 },
      { x: 0.78, y: 0.22, offset: 0.84 },
      { x: 0.36, y: 0.26, offset: 1.15 }
    ];
    bursts.forEach((b, bi) => {
      const cycle = (t * 0.65 + b.offset) % 1.5;
      const cx0 = Math.floor(W * b.x);
      const cy0 = Math.floor(H * b.y);
      if (cycle < 0.32) {
        const ry = Math.floor(H * 0.62 - (cycle / 0.32) * (H * 0.62 - cy0));
        this.px(cx0, ry, 2, 4, '#ffffff');
        this.px(cx0, ry + 4, 2, 3, palette.accent);
      } else if (cycle < 1.25) {
        const exp = (cycle - 0.32) / 0.93;
        const r = exp * 32;
        const fade = Math.max(0, 1 - exp * 0.85);
        const col = bi % 2 === 0 ? palette.accent : palette.accent2;
        if (exp < 0.25) this.pen.glow(cx0, cy0, 22, '#ffffff', 0.35);
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * Math.PI * 2;
          const px0 = Math.round(cx0 + Math.cos(a) * r);
          const py0 = Math.round(cy0 + Math.sin(a) * r + exp * exp * 10);
          const spark = k % 3 === 0 ? '#ffffff' : col;
          this.px(px0, py0, 2, 2, rgba(spark, fade));
          this.px(Math.round(cx0 + Math.cos(a) * (r * 0.62)), Math.round(cy0 + Math.sin(a) * (r * 0.62) + exp * exp * 7), 1, 1, rgba(col, fade * 0.7));
        }
      }
    });
  }

  drawFx() {
    const { fx, palette, scene } = this.theme;
    // Indoor rooms & cafes keep weather outside their windows
    if ((scene === 'cafeInterior' || scene === 'roomScene') && (fx === 'rain' || fx === 'snow')) return;

    const W = this.W;
    const H = this.H;
    const t = this.time;
    const pCols = palette.particle;

    if (fx === 'fireworks') {
      this.drawFireworksBurst();
      return;
    }

    if (fx === 'buntingLights') {
      for (let x = 6; x < W - 6; x += 12) {
        const sag = Math.floor(Math.sin((x / W) * Math.PI * 3) * 6 + 11);
        const on = Math.floor(t * 4 + x) % 3 !== 0;
        const col = (x / 12) % 2 === 0 ? palette.accent : palette.accent2;
        if (on) this.pen.glow(x, sag, 6, col, 0.24);
        this.px(x, sag, 2, 2, on ? col : '#ffffff');
      }
      return;
    }

    if (fx === 'sunbeams') {
      for (let b = 0; b < 5; b++) {
        const bx = Math.floor(W * (0.1 + b * 0.2) + Math.sin(t * 0.5 + b) * 6);
        const col = pCols[b % pCols.length];
        for (let y = 0; y < H * 0.72; y += 3) {
          this.px(bx + Math.floor(y * 0.35), y, 5, 2, rgba(col, 0.14));
        }
      }
      return;
    }

    if (fx === 'sparkles') {
      for (let i = 0; i < 36; i++) {
        const sx = Math.floor(hash(i * 17.1) * W);
        const sy = Math.floor(hash(i * 31.4) * (H * 0.8));
        const pulse = Math.sin(t * 4.2 + i * 1.3);
        if (pulse > 0.3) {
          const col = pCols[i % pCols.length];
          this.px(sx, sy, 2, 2, '#ffffff');
          if (pulse > 0.72) {
            this.px(sx - 2, sy, 5, 1, col);
            this.px(sx, sy - 2, 1, 5, col);
          }
        }
      }
      return;
    }

    if (fx === 'stars') {
      for (let i = 0; i < 56; i++) {
        const sx = Math.floor(hash(i * 11.3) * W);
        const sy = Math.floor(hash(i * 23.7) * (H * 0.62));
        if (Math.sin(t * 2.8 + i) > 0.15) {
          const col = pCols[i % pCols.length];
          this.px(sx, sy, 1, 1, col);
          if (i % 9 === 0 && Math.sin(t * 2.8 + i) > 0.75) {
            this.px(sx - 1, sy, 3, 1, rgba(col, 0.6));
            this.px(sx, sy - 1, 1, 3, rgba(col, 0.6));
          }
        }
      }
      return;
    }

    if (fx === 'lightning') {
      if (Math.sin(t * 5.3) > 0.94) {
        let bx = Math.floor(hash(Math.floor(t * 10)) * W * 0.6 + W * 0.2);
        for (let by = 0; by < H * 0.65; by += 3) {
          this.px(bx, by, 2, 3, '#ffffff');
          bx += Math.round((hash(by + t) - 0.5) * 8);
        }
      }
      return;
    }

    if (fx === 'fog') {
      for (let i = 0; i < 6; i++) {
        const fy = Math.floor(H * (0.42 + i * 0.07));
        const fx0 = ((t * (8 + i * 2) + i * 50) % (W + 110)) - 110;
        this.px(fx0, fy, 96, 3, rgba(pCols[i % pCols.length], 0.26));
      }
      return;
    }

    this.particles.forEach((p, idx) => {
      const col = pCols[idx % pCols.length];
      const spd = p.speed * p.depth;
      if (fx === 'rain') {
        const rx = (p.x + t * 34 * spd) % W;
        const ry = (p.y + t * 145 * spd) % H;
        this.px(rx, ry, 1, p.depth > 0.8 ? 6 : 3, rgba(col, p.depth > 0.8 ? 0.72 : 0.4));
      } else if (fx === 'snow') {
        const sx = (p.x + Math.sin(t * 1.4 + p.phase) * 12 + W) % W;
        const sy = (p.y + t * 22 * spd) % H;
        this.px(sx, sy, p.size, p.size, rgba(col, 0.85));
      } else if (fx === 'fireflies') {
        const fx0 = (p.x + Math.sin(t * 0.8 + p.phase) * 20 + W) % W;
        const fy0 = (p.y + Math.cos(t * 1.1 + p.phase) * 14 + H) % H;
        const g = Math.sin(t * 4 + p.phase);
        if (g > -0.15) {
          this.px(fx0, fy0, p.size, p.size, col);
          if (g > 0.65) this.pen.glow(fx0, fy0, 3, col, 0.25);
        }
      } else if (fx === 'petals') {
        const px0 = (p.x + t * 22 * spd + Math.sin(t * 2 + p.phase) * 8) % W;
        const py0 = (p.y + t * 28 * spd) % H;
        this.px(px0, py0, 2, 2, col);
      } else if (fx === 'embers') {
        const ex = (p.x + Math.sin(t * 2 + p.phase) * 7 + W) % W;
        const ey = H - ((p.y + t * 36 * spd) % H);
        this.px(ex, ey, p.size, p.size, col);
      } else if (fx === 'matrix') {
        const mx = Math.floor(p.x / 5) * 5;
        const my = (p.y + t * 58 * spd) % H;
        this.px(mx, my, 2, 4, col);
        this.px(mx, (my - 5 + H) % H, 2, 2, palette.accent2);
      } else if (fx === 'bubbles') {
        const bx = (p.x + Math.sin(t * 1.5 + p.phase) * 6 + W) % W;
        const by = H - ((p.y + t * 20 * spd) % H);
        this.px(bx, by, p.size + 1, p.size + 1, rgba(col, 0.7));
      } else if (fx === 'confetti') {
        const cx = (p.x + Math.sin(t * 3 + p.phase) * 14 + W) % W;
        const cy = (p.y + t * 38 * spd) % H;
        this.px(cx, cy, 2, 2, col);
      } else if (fx === 'shootingStars') {
        if (idx < 6) {
          const prog = (t * 0.55 + idx * 0.23) % 1.8;
          if (prog < 1) {
            const sx = Math.floor(prog * W);
            const sy = Math.floor(idx * 18 + prog * 52);
            this.px(sx, sy, 2, 2, '#ffffff');
            this.px(sx - 5, sy - 2, 5, 1, col);
          }
        } else if (idx % 2 === 0 && Math.sin(t * 2 + idx) > 0) {
          this.px(p.x, p.y * 0.6, 1, 1, col);
        }
      } else if (fx === 'steamMotes') {
        const mx = (p.x + Math.sin(t * 0.9 + p.phase) * 10 + W) % W;
        const my = H - ((p.y + t * 11 * spd) % H);
        if (Math.sin(t * 2 + p.phase) > -0.25) {
          this.px(mx, my, 1, 1, rgba(col, 0.7));
        }
      }
    });
  }

  drawWaterReflection() {
    if (!this.theme.water || this.theme.scene === 'cafeInterior' || this.theme.scene === 'stadiumInterior' || this.theme.scene === 'roomScene') return;
    const W = this.W;
    const H = this.H;
    const hy = Math.floor(H * 0.66);
    const waterH = H - hy;

    const src = this.bctx.getImageData(0, 0, W, hy);
    const dst = this.bctx.createImageData(W, waterH);
    const tint = hexToRgb(this.theme.palette.ground[0]);
    const spec = hexToRgb(this.theme.palette.accent);
    const glints = this.theme.calmWater ? 0.96 : 0.92;
    const calm = this.theme.sprite === 'aurora' ? 0.25 : 0; // an aurora lies still on the water and fades towards the bottom

    for (let y = 0; y < waterH; y++) {
      const mirrorY = Math.max(0, hy - 1 - Math.floor((y / waterH) * (hy * 0.82)));
      const shift = Math.round(Math.sin(y * 0.34 + this.time * 4.0) * (calm ? 1 : 1 + y * 0.04));
      const keep = 0.72 - (calm * y) / waterH;
      for (let x = 0; x < W; x++) {
        const sx = (x + shift + W) % W;
        const sOff = (mirrorY * W + sx) * 4;
        const dOff = (y * W + x) * 4;
        const isGlint = (y + Math.floor(this.time * 5)) % 9 === 0 && hash(x * 0.7 + y) > glints;
        const r = Math.round(src.data[sOff] * keep + tint[0] * (1 - keep));
        const g = Math.round(src.data[sOff + 1] * keep + tint[1] * (1 - keep));
        const b = Math.round(src.data[sOff + 2] * keep + tint[2] * (1 - keep));
        dst.data[dOff] = isGlint ? Math.min(255, Math.round(r * 0.5 + spec[0] * 0.5)) : r;
        dst.data[dOff + 1] = isGlint ? Math.min(255, Math.round(g * 0.5 + spec[1] * 0.5)) : g;
        dst.data[dOff + 2] = isGlint ? Math.min(255, Math.round(b * 0.5 + spec[2] * 0.5)) : b;
        dst.data[dOff + 3] = 255;
      }
    }
    this.bctx.putImageData(dst, 0, hy);
  }

  drawEnvironmentLife(pass) {
    const scene = this.theme.scene;
    const indoor = ['cafeInterior', 'stadiumInterior', 'roomScene', 'fairExtra', 'disneyInterior', 'library', 'greenhouse', 'aquarium', 'space', 'cinema', 'diner', 'ramen'];
    if (indoor.includes(scene)) return;

    const id = this.theme.id || this.theme.worldIndex || 1;
    const t = this.time;
    const W = this.W;
    const H = this.H;
    const hy = this.horizonY();
    const { palette } = this.theme;
    const skyH = Math.max(28, hy - 8);

    if (pass === 'sky') {
      const birds = 6 + (id % 5);
      for (let i = 0; i < birds; i++) {
        const dir = (id + i) % 2 === 0 ? 1 : -1;
        const speed = 16 + (i % 4) * 6 + (id % 3);
        const span = W + 50;
        const raw = (t * speed + i * 53 + id * 17) % span;
        const x = dir > 0 ? raw - 24 : W - (raw - 24);
        const y = 8 + ((i * 13 + id * 7) % skyH);
        const flap = Math.sin(t * 11 + i * 1.7) > 0 ? -2 : 1;
        this.px(x, y, 2, 1, '#14141c');
        this.px(x - 3, y + flap, 3, 1, '#14141c');
        this.px(x + 2, y + flap, 3, 1, '#14141c');
      }
      if (scene === 'mountains' || scene === 'arctic' || scene === 'village') {
        const p = (t * 0.07 + (id % 5) * 0.08) % 1;
        const cx = 24 + p * (W - 48);
        const cy = hy - 30 - Math.sin(p * Math.PI) * 12;
        this.px(24, hy - 30, W - 48, 1, rgba('#ffffff', 0.28));
        this.pen.bevelBox(cx, cy, 8, 5, palette.accent, '#ffffff', '#090910');
      }
      if (scene === 'desert') {
        const tx = ((t * 20 + id * 11) % (W + 36)) - 18;
        const hop = Math.round(Math.abs(Math.sin(t * 5)) * 3);
        this.px(tx, hy - 6 - hop, 6, 3, palette.ground[1]);
        this.px(tx + 5, hy - 8 - hop, 3, 2, palette.ground[2]);
      }
      return;
    }

    if (scene === 'ocean' || scene === 'lighthouse' || scene === 'boardwalk' || scene === 'island' || scene === 'venice') {
      for (let b = 0; b < 3; b++) {
        const bx = ((t * (5 + b * 2) + b * 97 + id * 9) % (W + 40)) - 20;
        const by = hy + 6 + b * 7;
        this.px(bx, by, 9, 2, mixHex(palette.accent2, '#ffffff', 0.35));
        this.px(bx + 4, by - 7, 1, 7, '#f8fafc');
        const sail = Math.round(Math.sin(t * 2 + b) * 2);
        this.px(bx + 5, by - 6 + sail, 6, 5, palette.accent);
      }
      for (let y = hy + 2; y < H; y += 6) {
        const shift = Math.round(Math.sin(t * 2.2 + y * 0.25) * 5);
        for (let x = shift; x < W; x += 16) this.px((x + W) % W, y, 5, 1, rgba('#ffffff', 0.26));
      }
    }

    if (scene === 'forest' || scene === 'sakura' || scene === 'temple' || scene === 'meadow' || scene === 'treehouse') {
      const leaf = scene === 'sakura' || scene === 'temple' ? palette.accent : mixHex(palette.accent2, '#d4a373', 0.45);
      const count = 16 + (id % 6);
      for (let i = 0; i < count; i++) {
        const lx = (hash(i * 4.1 + id) * W + t * (7 + (i % 5) * 3)) % W;
        const ly = (t * (10 + (i % 6)) + hash(i * 2.2 + id) * H) % H;
        const sway = Math.round(Math.sin(t * 2.4 + i) * 3);
        this.px(lx + sway, ly, 2, 2, leaf);
      }
    }

    if (scene === 'city' || scene === 'cybergrid' || scene === 'paris' || scene === 'station') {
      for (let c = 0; c < 5; c++) {
        const dir = (c + id) % 2 === 0 ? 1 : -1;
        const raw = (t * (34 + c * 7) + c * 64) % (W + 48);
        const cx = dir > 0 ? raw - 24 : W - (raw - 24);
        const cy = hy + 4 + (c % 3) * 4;
        this.px(cx, cy, 12, 3, c % 2 === 0 ? palette.accent : palette.accent2);
        this.px(cx + (dir > 0 ? 10 : 0), cy, 2, 2, '#fef08a');
      }
    }

    if (scene === 'meadow' || scene === 'village' || scene === 'fairground' || scene === 'boardwalk') {
      const fx = 10 + (id % 5) * 8;
      this.px(fx, hy - 26, 1, 26, '#3b2318');
      const wave = Math.round(Math.sin(t * 4.2) * 2);
      this.px(fx + 1, hy - 26 + wave, 9, 5, palette.accent);
      this.px(fx + 1, hy - 21 + wave, 6, 3, palette.accent2);
    }

    if (scene === 'forest' || scene === 'meadow') {
      for (let i = 0; i < 8; i++) {
        const bx = (hash(i * 8.3 + id) * W + Math.sin(t * 1.4 + i) * 10 + W) % W;
        const by = hy + 8 + (hash(i * 5.5 + id) * (H - hy - 16));
        const wing = Math.floor(t * 12 + i) % 2;
        this.px(bx, by, 2, 2, palette.accent);
        this.px(bx - 2, by - wing, 2, 2, palette.accent2);
      }
    }
  }

  // Draw the current scene into the low-res buffer (no transition, no upscale)
  renderScene() {
    if (!this.theme) return;
    // Parallax depth: far layers shift 1px, landscape 2px, foreground 3px (never more than the margin)
    const far = this.layerOffset(1);
    const mid = this.layerOffset(2);
    const near = this.layerOffset(3);
    this.drawSkyCached();
    // Behind the moon and the clouds
    if (this.theme.sprite === 'aurora') this.withOffset(far, () => this.aurora.draw(this.bctx, this.W, this.horizonY(), this.time, this.theme.palette));
    this.withOffset(far, () => this.drawCelestial());
    this.withOffset(far, () => this.drawClouds());
    this.withOffset(mid, () => this.drawBackdrop());
    this.withOffset(far, () => this.drawEnvironmentLife('sky'));
    if (this.theme.sprite !== 'koi') {
      this.withOffset(near, () => this.drawSprite());
      this.drawWaterReflection();
    } else {
      this.drawWaterReflection();
      this.withOffset(near, () => this.drawSprite());
    }
    this.withOffset(mid, () => this.drawEnvironmentLife('ground'));
    this.withOffset(near, () => this.drawFx());
    this.drawInteractions();
    this.drawMusicTrail();
    this.drawLyrics();
    this.drawCursorLight();
  }

  render() {
    if (!this.theme) return;
    this.renderScene();
    this.applyTransition();
    const m = this.margin;
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.buf, m, m, this.W - m * 2, this.H - m * 2, 0, 0, this.canvas.width, this.canvas.height);
    if (this.glowOn !== false) this.applyGlow();
    this.hasRendered = true;
  }

  setGlow(on) {
    this.glowOn = !!on;
  }

  // Soft bloom: bright pixels (lamps, windows, moon, neon, sparks) bleed a gentle halo of light.
  // Done on a small copy of the frame, then laid over the full-size picture with "screen".
  applyGlow() {
    const m = this.margin;
    const sw = this.W - m * 2;
    const sh = this.H - m * 2;
    const gw = Math.max(32, Math.round(sw / 3));
    const gh = Math.max(18, Math.round(sh / 3));
    if (!this.glowCanvas || this.glowCanvas.width !== gw || this.glowCanvas.height !== gh) {
      this.glowCanvas = document.createElement('canvas');
      this.glowCanvas.width = gw;
      this.glowCanvas.height = gh;
      this.glowCtx = this.glowCanvas.getContext('2d');
    }
    const g = this.glowCtx;
    g.clearRect(0, 0, gw, gh);
    // keep only the brightest parts, then soften them
    g.filter = 'brightness(0.82) contrast(4.2) saturate(1.25) blur(1.6px)';
    g.imageSmoothingEnabled = true;
    g.drawImage(this.buf, m, m, sw, sh, 0, 0, gw, gh);
    g.filter = 'none';
    const target = this.isNight ? 0.5 : 0.16;
    this.glowLevel = this.glowLevel === undefined ? target : this.glowLevel + (target - this.glowLevel) * 0.05;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = this.glowLevel;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.glowCanvas, 0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();
  }

  // ---------- Parallax ----------
  setParallax(on) {
    this.parallaxOn = !!on;
  }

  layerOffset(amount) {
    const a = Math.min(amount, this.margin);
    return [Math.round(-this.par.x * a), Math.round(-this.par.y * a * 0.5)];
  }

  withOffset([dx, dy], fn) {
    if (!dx && !dy) return fn();
    this.bctx.save();
    this.bctx.translate(dx, dy);
    fn();
    this.bctx.restore();
  }

  // ---------- Pointer ----------
  setPointer(nx, ny, active = true) {
    this.pointer.nx = Math.min(1, Math.max(0, nx));
    this.pointer.ny = Math.min(1, Math.max(0, ny));
    this.pointer.active = active;
  }

  // Map a point on screen to a pixel in the scene buffer
  screenToScene(clientX, clientY, viewW, viewH) {
    const m = this.margin;
    return {
      x: m + (clientX / Math.max(1, viewW)) * (this.W - m * 2),
      y: m + (clientY / Math.max(1, viewH)) * (this.H - m * 2)
    };
  }

  setCursorLight(on) {
    this.lightOn = !!on;
  }

  // ---------- Click effects ----------
  interact(x, y) {
    if (!this.theme) return null;
    const p = this.theme.palette;
    const colors = [p.accent, p.accent2, ...(p.particle || [])];
    const pick = () => colors[Math.floor(Math.random() * colors.length)];
    const scene = this.theme.scene;
    const hy = this.horizonY();
    let kind;
    if (PARTY_SCENES.has(scene)) kind = 'confetti';
    else if (INTERIOR_SCENES.has(scene)) kind = 'sparkle';
    else if (this.theme.water && y > hy) kind = 'ripple';
    else if (y < hy) kind = this.isNight ? 'firework' : 'birds';
    else kind = 'sparkle';

    const add = (q) => this.fxParticles.push({ life: 0, g: 0, drag: 0, size: 1, ...q });
    if (kind === 'ripple') {
      this.ripples.push({ x, y, t: 0 }, { x, y, t: -0.3 }, { x, y, t: -0.6 });
    } else if (kind === 'firework') {
      const main = pick();
      const n = 32;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
        const s = 34 + Math.random() * 30;
        add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 22, drag: 1.3, max: 0.9 + Math.random() * 0.7, color: Math.random() < 0.6 ? main : pick(), size: Math.random() < 0.25 ? 2 : 1, kind: 'spark' });
      }
      add({ x, y, vx: 0, vy: 0, max: 0.18, color: '#ffffff', kind: 'flash' });
    } else if (kind === 'birds') {
      const dark = p.ground[p.ground.length - 1];
      for (let i = 0; i < 6; i++) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        add({ x: x + (Math.random() - 0.5) * 18, y: y + (Math.random() - 0.5) * 8, vx: dir * (22 + Math.random() * 26), vy: -(10 + Math.random() * 16), g: -5, max: 3.5, color: dark, kind: 'bird', phase: Math.random() * 6 });
      }
    } else if (kind === 'confetti') {
      for (let i = 0; i < 36; i++) {
        add({ x, y, vx: (Math.random() - 0.5) * 90, vy: -(30 + Math.random() * 45), g: 70, drag: 0.9, max: 1.4 + Math.random() * 0.6, color: pick(), kind: 'confetti', phase: Math.random() * 6 });
      }
    } else {
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 10 + Math.random() * 24;
        add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 8, g: -6, drag: 2, max: 0.6 + Math.random() * 0.6, color: pick(), size: Math.random() < 0.3 ? 2 : 1, kind: Math.random() < 0.35 ? 'plus' : 'spark' });
      }
    }
    if (this.fxParticles.length > 500) this.fxParticles.splice(0, this.fxParticles.length - 500);
    return kind;
  }

  updateInteractions(dt) {
    this.realTime += dt;
    for (const q of this.fxParticles) {
      q.life += dt;
      if (q.drag) {
        const f = Math.exp(-q.drag * dt);
        q.vx *= f;
        q.vy *= f;
      }
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    if (this.fxParticles.length) this.fxParticles = this.fxParticles.filter((q) => q.life < q.max);
    for (const r of this.ripples) r.t += dt;
    if (this.ripples.length) this.ripples = this.ripples.filter((r) => r.t < 1.8);

    // Music notes float up from the walker while a song plays
    for (const n of this.notes) {
      n.life += dt;
      n.y -= 9 * dt;
      n.x += Math.sin(n.life * 3 + n.phase) * 6 * dt;
    }
    if (this.notes.length) this.notes = this.notes.filter((n) => n.life < 2.2);

    // Ease parallax and lantern toward the pointer
    const k = Math.min(1, dt * 4);
    const tx = this.parallaxOn && this.pointer.active ? this.pointer.nx * 2 - 1 : 0;
    const ty = this.parallaxOn && this.pointer.active ? this.pointer.ny * 2 - 1 : 0;
    this.par.x += (tx - this.par.x) * k;
    this.par.y += (ty - this.par.y) * k;
    const lt = this.lightOn && this.pointer.active ? 1 : 0;
    this.lightLevel += (lt - this.lightLevel) * Math.min(1, dt * 5);
  }

  drawInteractions() {
    const pal = this.theme.palette;
    const ringCol = mixHex((pal.particle && pal.particle[0]) || '#ffffff', '#ffffff', 0.5);
    for (const r of this.ripples) {
      if (r.t < 0) continue;
      const k = r.t / 1.8;
      const rx = 2 + k * 30;
      const ry = rx * 0.28;
      const col = rgba(ringCol, Math.min(1, (1 - k) * 1.1));
      const steps = Math.max(12, Math.round(rx * 2.4));
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        this.px(r.x + Math.cos(a) * rx, r.y + Math.sin(a) * ry, 1, 1, col);
      }
    }
    for (const q of this.fxParticles) {
      const fade = 1 - q.life / q.max;
      const x = Math.round(q.x);
      const y = Math.round(q.y);
      if (q.kind === 'bird') {
        const c = q.color;
        this.px(x, y, 1, 1, c);
        if (Math.sin(this.realTime * 14 + q.phase) > 0) {
          this.px(x - 2, y - 1, 2, 1, c);
          this.px(x + 1, y - 1, 2, 1, c);
        } else {
          this.px(x - 2, y + 1, 1, 1, c);
          this.px(x - 1, y, 1, 1, c);
          this.px(x + 1, y, 1, 1, c);
          this.px(x + 2, y + 1, 1, 1, c);
        }
      } else if (q.kind === 'flash') {
        this.pen.disc(x, y, 1 + 3 * fade, rgba('#ffffff', fade));
      } else if (q.kind === 'confetti') {
        const flip = Math.sin(this.realTime * 10 + q.phase) > 0;
        this.px(x, y, flip ? 2 : 1, flip ? 1 : 2, q.color);
      } else {
        if (fade < 0.3 && Math.random() < 0.4) continue; // twinkle out
        if (q.kind === 'plus') {
          this.px(x - 1, y, 3, 1, q.color);
          this.px(x, y - 1, 1, 3, q.color);
        } else {
          this.px(x, y, q.size, q.size, q.color);
        }
      }
    }
  }

  // Draw a small pixel-art map (rows of chars -> colours) with a 1px dark outline
  drawPixelMap(rows, left, top, colors, outline) {
    const filled = new Set();
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) if (colors[row[rx]]) filled.add(`${rx},${ry}`);
    });
    const ctx = this.bctx;
    ctx.fillStyle = outline;
    filled.forEach((key) => {
      const [rx, ry] = key.split(',').map(Number);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!filled.has(`${rx + dx},${ry + dy}`)) ctx.fillRect(Math.round(left + rx + dx), Math.round(top + ry + dy), 1, 1);
      }
    });
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const c = colors[row[rx]];
        if (c) this.px(left + rx, top + ry, 1, 1, c);
      }
    });
  }

  // ---------- Song progress trail ----------
  setMusicProgress(fn) {
    this.musicProgress = fn;
  }

  trailGeometry() {
    const m = this.margin;
    return { x0: m + 8, x1: this.W - m - 10, y: this.H - m - 3 };
  }

  // Fraction 0..1 if a scene point hits the progress trail, otherwise null
  musicTrailHit(x, y) {
    const info = this.musicProgress && this.musicProgress();
    if (!info) return null;
    const { x0, x1, y: ty } = this.trailGeometry();
    if (Math.abs(y - ty) > 6 || x < x0 - 3 || x > x1 + 3) return null;
    return Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
  }

  drawMusicTrail() {
    const info = this.musicProgress && this.musicProgress();
    if (!info) {
      this.notes = [];
      return;
    }
    const pal = this.theme.palette;
    const { x0, x1, y } = this.trailGeometry();
    const f = Math.min(1, Math.max(0, info.fraction || 0));
    const hx = Math.round(x0 + (x1 - x0) * f);
    const dim = rgba(pal.uiText, 0.3);
    const shadow = rgba('#000000', 0.35);

    // Road ahead: quiet dotted path
    for (let x = hx + 4; x <= x1; x += 3) {
      this.px(x, y + 1, 1, 1, shadow);
      this.px(x, y, 1, 1, dim);
    }
    // Road behind: lit path with a shimmer wave running along it
    for (let x = x0; x < hx - 1; x++) {
      const wave = Math.sin(x * 0.3 - this.realTime * 5);
      this.px(x, y + 1, 1, 1, shadow);
      this.px(x, y, 1, 1, wave > 0.55 ? pal.accent2 : pal.accent);
      this.px(x, y - 1, 1, 1, rgba(pal.accent, wave > 0.55 ? 0.45 : 0.2));
      if (wave > 0.92 && info.playing) this.px(x, y - 2, 1, 1, rgba(pal.accent2, 0.7));
    }
    // Finish flag at the end of the song
    this.px(x1 + 2, y - 6, 1, 7, pal.uiText);
    const flutter = Math.sin(this.realTime * 6) > 0 ? 0 : 1;
    this.px(x1 + 3, y - 6 + flutter, 3, 2, pal.accent2);
    this.px(x1 + 3, y - 4 + flutter, 2, 1, pal.accent2);

    // The walker (with headphones): steps while playing, stands still when paused
    const step = info.playing ? Math.floor(this.realTime / 0.2) % 2 : 0;
    const by = y - 1 - (info.playing && step ? 1 : 0);
    const legsA = info.playing && !step ? ['.l.l.', 'l...l'] : ['.l.l.', '.l.l.'];
    const arms = info.playing ? (step ? ['a...a', '.....'] : ['.....', 'a...a']) : ['.....', 'a...a'];
    const rows = [
      '.hhh.',
      'hsssh',
      'hsssh',
      '.sss.',
      '.bbb.',
      arms[0].replace(/\./g, (c, i) => (i >= 1 && i <= 3 ? 'b' : '.')),
      arms[1].replace(/\./g, (c, i) => (i >= 1 && i <= 3 ? 'b' : '.')),
      legsA[0],
      legsA[1]
    ];
    this.drawPixelMap(rows, hx - 2, by - rows.length + 1, {
      h: pal.accent,
      s: pal.uiText,
      b: pal.accent2,
      a: pal.uiText,
      l: pal.uiMuted || pal.uiText
    }, pal.ground[pal.ground.length - 1]);

    // Floating music notes
    if (info.playing) {
      this.noteTimer -= 1 / 60;
      if (this.noteTimer <= 0) {
        this.noteTimer = 0.7 + Math.random() * 0.6;
        this.notes.push({ x: hx + 3, y: by - 12, life: 0, phase: Math.random() * 6, color: Math.random() < 0.5 ? pal.accent : pal.accent2 });
      }
    }
    for (const n of this.notes) {
      const a = Math.max(0, 1 - n.life / 2.2);
      const c = rgba(n.color, a);
      const nx = Math.round(n.x);
      const ny = Math.round(n.y);
      this.px(nx, ny, 1, 3, c); // stem
      this.px(nx - 1, ny + 2, 2, 1, c); // note head
      this.px(nx + 1, ny, 1, 1, c); // flag
    }
  }

  // ---------- Pixel text (lyrics, timer) ----------
  // Text is drawn small, snapped to hard pixels and outlined, so it reads on any scene
  textSprite(text, color, outline, fontPx) {
    if (!this.textCache) this.textCache = new Map();
    const key = `${fontPx}|${color}|${outline}|${text}`;
    const hit = this.textCache.get(key);
    if (hit) return hit;
    if (fontSupports(text)) {
      // Hand-made pixel font: crisp at every size
      const sprite = renderPixelText(text, { color, outline, pad: 2 });
      if (this.textCache.size > 80) this.textCache.delete(this.textCache.keys().next().value);
      this.textCache.set(key, sprite);
      return sprite;
    }
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const font = `bold ${fontPx}px 'Cascadia Mono', 'Consolas', 'Nirmala UI', 'Courier New', monospace`;
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + 4;
    const h = Math.ceil(fontPx * 1.45) + 4;
    c.width = w;
    c.height = h;
    ctx.font = font;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff';
    ctx.fillText(text, 2, 2);
    const src = ctx.getImageData(0, 0, w, h).data;
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 120;
    const out = ctx.createImageData(w, h);
    const fg = hexToRgb(color);
    const ol = hexToRgb(outline);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let col = null;
        if (on(x, y)) col = fg;
        else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) || on(x - 1, y - 1)) col = ol;
        if (col) {
          const o = (y * w + x) * 4;
          out.data[o] = col[0];
          out.data[o + 1] = col[1];
          out.data[o + 2] = col[2];
          out.data[o + 3] = 255;
        }
      }
    }
    ctx.putImageData(out, 0, 0);
    if (this.textCache.size > 80) this.textCache.delete(this.textCache.keys().next().value);
    this.textCache.set(key, c);
    return c;
  }

  // Split a lyric into rows that fit the scene width
  wrapLyric(text, fontPx, maxW) {
    const charW = fontPx * 0.62;
    const fits = (t) => t.length * charW <= maxW;
    if (fits(text)) return [text];
    const words = text.split(' ');
    let best = [text];
    let bestDiff = Infinity;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ');
      const b = words.slice(i).join(' ');
      const diff = Math.abs(a.length - b.length);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = [a, b];
      }
    }
    return best;
  }

  // ---------- Karaoke lyrics ----------
  setLyrics(fn) {
    this.lyricsInfo = fn;
  }

  // 'auto' fits the scene, 'random' picks a new surface for each scene, or one fixed surface
  setLyricMode(mode) {
    this.lyricMode = mode || 'auto';
  }

  // Which surface in this place carries the lyrics
  lyricStyle() {
    const mode = this.lyricMode || 'auto';
    if (LYRIC_STYLES.includes(mode)) return mode;
    if (mode === 'random') {
      const key = this.theme.id ?? this.theme.name;
      if (this.randomStyleKey !== key) {
        const choices = LYRIC_STYLES.filter((s) => s !== this.randomStyle);
        this.randomStyle = choices[Math.floor(Math.random() * choices.length)];
        this.randomStyleKey = key;
      }
      return this.randomStyle;
    }
    return this.sceneLyricStyle();
  }

  sceneLyricStyle() {
    const th = this.theme;
    const sc = th.scene;
    const cat = th.category;
    if (sc === 'stadiumInterior' || cat === 'stadiums') return 'scoreboard';
    if (sc === 'cinema') return 'subtitle';
    if (sc === 'arcade') return 'marquee';
    if (sc === 'station' || sc === 'subway') return 'splitflap';
    if (sc === 'space' || sc === 'cybergrid') return 'holo';
    if (!th.water && ['temple', 'sakura', 'village'].includes(sc)) return 'lantern';
    if (sc === 'cafeInterior' || cat === 'cafes' || ['diner', 'ramen', 'library', 'greenhouse'].includes(sc)) return 'chalk';
    if (sc === 'roomScene' || cat === 'rooms' || ['treehouse', 'aquarium', 'space'].includes(sc)) return 'screen';
    if (cat === 'cities' || ['city', 'cityScene', 'cybergrid', 'subway', 'station', 'arcade', 'cinema'].includes(sc)) return 'neon';
    if (cat === 'fairs' || ['fairground', 'fairExtra', 'boardwalk', 'disneyInterior'].includes(sc)) return 'banner';
    if (th.water) return 'reflection';
    return 'banner';
  }

  // Lyrics stay in the middle 60% of the screen so they never touch the clock or the Sidebar button
  lyricMaxW(extra) {
    return Math.min(Math.round(this.W * 0.6) - 14, this.W - this.margin * 2 - extra);
  }

  // Size of wrapped lyric rows
  measureRows(rows, px) {
    let w = 0;
    rows.forEach((r) => {
      w = Math.max(w, this.textSprite(r, '#ffffff', '#000000', px).width);
    });
    return { w, h: rows.length * (px + 3) - 3 + 4, lineH: px + 3 };
  }

  // Draw rows with the sung part in `lit` and the rest in `dim` (null = not drawn yet).
  // wave(x) -> dy bends columns (banner); rowShift(y) -> dx wobbles rows (water).
  drawLyricRows(rows, px, cx, top, colors, fill, opts = {}) {
    const ctx = this.bctx;
    const lineH = px + 3;
    const total = rows.reduce((n, r) => n + r.length, 0) || 1;
    let left = fill * total;
    let head = null;
    rows.forEach((r, i) => {
      const lit = this.textSprite(r, colors.lit, colors.outline, px);
      const dim = colors.dim ? this.textSprite(r, colors.dim, colors.outline, px) : null;
      const x = Math.round(cx - lit.width / 2);
      const y = top + i * lineH;
      const part = Math.min(1, Math.max(0, left / (r.length || 1)));
      left -= r.length;
      const fw = part >= 1 ? lit.width : Math.round(2 + (lit.width - 4) * part);
      if (part > 0 && part < 1) head = { x: x + fw, y: y + Math.round(px / 2) };
      if (opts.wave) {
        for (let sx = 0; sx < lit.width; sx++) {
          const src = sx < fw && part > 0 ? lit : dim;
          if (src) ctx.drawImage(src, sx, 0, 1, lit.height, x + sx, y + opts.wave(x + sx), 1, lit.height);
        }
      } else if (opts.rowShift) {
        for (let sy = 0; sy < lit.height; sy++) {
          const dx = opts.rowShift(y + sy);
          if (dim) ctx.drawImage(dim, 0, sy, lit.width, 1, x + dx, y + sy, lit.width, 1);
          if (part > 0) ctx.drawImage(lit, 0, sy, fw, 1, x + dx, y + sy, fw, 1);
        }
      } else {
        if (dim) ctx.drawImage(dim, x, y);
        if (part > 0) ctx.drawImage(lit, 0, 0, fw, lit.height, x, y, fw, lit.height);
      }
    });
    return head;
  }

  patternFor(kind) {
    if (!this.patterns) this.patterns = {};
    if (this.patterns[kind]) return this.patterns[kind];
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,0.38)';
    if (kind === 'led') {
      g.fillRect(1, 0, 1, 1);
      g.fillRect(0, 1, 2, 1);
    } else {
      g.fillRect(0, 1, 2, 1); // scanlines
    }
    this.patterns[kind] = this.bctx.createPattern(c, 'repeat');
    return this.patterns[kind];
  }

  drawLyrics() {
    const info = this.lyricsInfo && this.lyricsInfo();
    if (!info || !info.lines || !info.lines.length) {
      this.lyricState = null;
      return;
    }
    const { lines, ms } = info;
    let idx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].t <= ms) idx = i;
      else break;
    }
    const st = this.lyricState || (this.lyricState = { idx: -2, changedAt: -9, shownAt: this.realTime });
    if (st.idx !== idx) {
      st.idx = idx;
      st.changedAt = this.realTime;
    }
    const cur = idx >= 0 ? lines[idx] : null;
    const next = lines[idx + 1];
    const text = cur && cur.text ? cur.text : '♪ ♪ ♪';
    const span = cur && next ? Math.max(400, next.t - cur.t) : 4000;
    const fill = cur && cur.text ? Math.min(1, Math.max(0, (ms - cur.t) / (span * 0.9))) : 1;
    const age = this.realTime - st.changedAt;
    const appear = Math.min(1, (this.realTime - st.shownAt) / 0.6);
    const style = this.lyricStyle();
    this.bctx.save();
    this.bctx.globalAlpha = appear;
    this.withOffset(this.layerOffset(2), () => {
      this[`lyric_${style}`](text, fill, age, { ...info, idx, count: lines.length });
    });
    this.bctx.restore();
  }

  // City: a neon sign hanging on two cables
  lyric_neon(text, fill, age) {
    const pal = this.theme.palette;
    const px = 9;
    const m = this.margin;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(40));
    const { w, h } = this.measureRows(rows, px);
    const bw = w + 12;
    const bh = h + 8;
    const x = Math.round(this.W / 2 - bw / 2);
    const y = m + 22;
    const t = this.realTime;
    const bg = '#0b0716';
    const tube = mixHex(pal.accent2, '#ffffff', 0.25);
    // cables
    this.px(x + 6, m, 1, y - m, 'rgba(20,20,30,0.9)');
    this.px(x + bw - 7, m, 1, y - m, 'rgba(20,20,30,0.9)');
    // power-on flicker for a new line, plus a rare random buzz
    const flick = age < 0.35 ? Math.random() < 0.45 : Math.random() < 0.006;
    const on = flick ? 0.25 : 1;
    this.pen.glow(this.W / 2, y + bh / 2, bw * 0.55, pal.accent, 0.18 * on);
    this.px(x, y, bw, bh, 'rgba(11,7,22,0.88)');
    // tube border
    const bc = flick ? mixHex(tube, bg, 0.6) : tube;
    this.px(x + 1, y + 1, bw - 2, 1, bc);
    this.px(x + 1, y + bh - 2, bw - 2, 1, bc);
    this.px(x + 1, y + 1, 1, bh - 2, bc);
    this.px(x + bw - 2, y + 1, 1, bh - 2, bc);
    const lit = flick ? mixHex(pal.accent, bg, 0.5) : mixHex(pal.accent, '#ffffff', 0.45);
    const dim = mixHex(pal.accent, bg, 0.72);
    const head = this.drawLyricRows(rows, px, this.W / 2, y + 4, { lit, dim, outline: bg }, fill);
    if (head && !flick) this.pen.glow(head.x, head.y, 6, pal.accent, 0.35 + Math.sin(t * 20) * 0.08);
  }

  // Café: chalk words get written on the menu board as they're sung
  lyric_chalk(text, fill, age, info) {
    const m = this.margin;
    const px = 9;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(50));
    const { w, h } = this.measureRows(rows, px);
    const title = String(info.title || '').replace(/\s*[([].*$/, '').slice(0, 26);
    const bw = Math.max(w, title.length * 4.5) + 18;
    const bh = h + 20;
    const x = Math.round(this.W / 2 - bw / 2);
    const y = m + 22;
    const board = '#1e3a2f';
    const chalk = '#eef2e6';
    // nail and string
    this.px(Math.round(this.W / 2), m + 10, 2, 2, '#9a9a9a');
    for (let i = 0; i <= 12; i++) {
      const k = i / 12;
      this.px(Math.round(this.W / 2 + (x + 4 - this.W / 2) * k), Math.round(m + 11 + (y - m - 11) * k), 1, 1, '#c9b48a');
      this.px(Math.round(this.W / 2 + (x + bw - 5 - this.W / 2) * k), Math.round(m + 11 + (y - m - 11) * k), 1, 1, '#c9b48a');
    }
    this.px(x - 2, y - 2, bw + 4, bh + 4, '#6b4423');
    this.px(x - 1, y - 1, bw + 2, 1, '#8a5a2b');
    this.px(x, y, bw, bh, board);
    // old chalk ghosts on the board
    this.px(x + 4, y + bh - 5, Math.round(bw * 0.3), 1, 'rgba(255,255,255,0.06)');
    if (title) {
      const tsp = this.textSprite(title, mixHex(this.theme.palette.accent, '#ffffff', 0.4), board, 7);
      this.bctx.drawImage(tsp, Math.round(this.W / 2 - tsp.width / 2), y + 2);
      this.px(Math.round(this.W / 2 - tsp.width / 2) + 2, y + 2 + tsp.height - 2, tsp.width - 4, 1, 'rgba(238,242,230,0.35)');
    }
    // eraser smudge when the line changes
    if (age < 0.5) this.px(x + 3, y + 13, bw - 6, h, `rgba(238,242,230,${0.18 * (1 - age / 0.5)})`);
    const head = this.drawLyricRows(rows, px, this.W / 2, y + 14, { lit: chalk, dim: null, outline: board }, fill);
    if (head && Math.random() < 0.5) {
      this.fxParticles.push({ x: head.x, y: head.y + 3, vx: (Math.random() - 0.5) * 6, vy: 2 + Math.random() * 6, g: 20, drag: 0, life: 0, max: 0.5, size: 1, color: 'rgba(238,242,230,0.8)', kind: 'spark' });
    }
    // chalk stick on the ledge
    this.px(x + bw - 14, y + bh, 7, 2, chalk);
  }

  // Stadium: amber LED scoreboard
  lyric_scoreboard(text, fill, age, info) {
    const m = this.margin;
    const px = 9;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(70));
    const { w, h } = this.measureRows(rows, px);
    const bw = Math.max(w + 44, Math.round(this.W * 0.5));
    const bh = h + 12;
    const x = Math.round(this.W / 2 - bw / 2);
    const y = m + 18;
    const amber = '#ffb020';
    this.px(x - 3, y - 3, bw + 6, bh + 6, '#2a2a30');
    this.px(x - 3, y - 3, bw + 6, 1, '#4a4a55');
    [[x - 2, y - 2], [x + bw, y - 2], [x - 2, y + bh], [x + bw, y + bh]].forEach(([bx, by]) => this.px(bx, by, 2, 2, '#77777f'));
    this.px(x, y, bw, bh, '#060606');
    this.px(Math.round(x + bw * 0.3), y + bh + 3, 3, 10, '#2a2a30');
    this.px(Math.round(x + bw * 0.7), y + bh + 3, 3, 10, '#2a2a30');
    // rolling refresh on a new line
    const roll = age < 0.25 ? Math.round((1 - age / 0.25) * bh) : 0;
    this.bctx.save();
    this.bctx.beginPath();
    this.bctx.rect(x, y + roll, bw, bh - roll);
    this.bctx.clip();
    this.pen.glow(this.W / 2, y + bh / 2, bw * 0.4, amber, 0.12);
    this.drawLyricRows(rows, px, this.W / 2, y + 6, { lit: amber, dim: '#3d2a08', outline: '#060606' }, fill);
    // side "score": line number out of total
    const score = this.textSprite(`${Math.max(1, info.idx + 1)}`, '#ff4a3a', '#060606', 7);
    this.bctx.drawImage(score, x + 4, y + Math.round(bh / 2 - score.height / 2));
    const tot = this.textSprite(`${info.count}`, '#ff4a3a', '#060606', 7);
    this.bctx.drawImage(tot, x + bw - tot.width - 4, y + Math.round(bh / 2 - tot.height / 2));
    this.bctx.fillStyle = this.patternFor('led');
    this.bctx.fillRect(x, y, bw, bh);
    this.bctx.restore();
  }

  // Fairs and open country: a little plane towing a waving banner
  lyric_banner(text, fill, age) {
    const m = this.margin;
    const pal = this.theme.palette;
    const t = this.realTime;
    const px = 9;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(90));
    const { w, h } = this.measureRows(rows, px);
    const bw = w + 10;
    const bh = h + 6;
    const drift = Math.sin(t * 0.18) * this.W * 0.03;
    const planeX = Math.round(this.W / 2 - (bw + 26) / 2 + drift);
    const planeY = Math.round(m + 30 + Math.sin(t * 0.7) * 2);
    const bx = planeX + 22;
    const by = planeY - Math.round(bh / 2) + 2;
    const cloth = '#f3e6c4';
    const wave = (cx) => Math.round(Math.sin(cx * 0.22 - t * 5) * 1.2 * Math.min(1, (cx - bx) / 20));
    // rope
    for (let i = 0; i < 8; i++) this.px(planeX + 13 + i, planeY + 1 + Math.round(Math.sin(i * 0.8 + t * 5) * 0.5), 1, 1, '#5a4a3a');
    // banner cloth (bent per column)
    for (let cx = bx; cx < bx + bw; cx++) {
      const dy = wave(cx);
      this.px(cx, by + dy, 1, bh, cloth);
      this.px(cx, by + dy, 1, 1, '#d9c79c');
      this.px(cx, by + dy + bh, 1, 1, 'rgba(0,0,0,0.25)');
    }
    this.px(bx + bw, by + wave(bx + bw - 1), 1, bh, '#d4523e');
    const lit = mixHex(pal.accent, '#000000', 0.3);
    this.drawLyricRows(rows, px, bx + bw / 2, by + 3, { lit, dim: '#9c8c72', outline: cloth }, fill, { wave });
    // the plane (facing left), propeller spinning
    const body = '#d4523e';
    const prop = Math.floor(t * 20) % 2;
    const plane = [
      '..........ww..',
      '.p.bbbbbbbbbt.',
      'ppbbcbbbbbbbbt',
      '.p.bbbbbbbbb..',
      '.....www......'
    ];
    this.drawPixelMap(plane.map((r, i) => (prop || i === 2 ? r : r.replace(/p/g, '.'))), planeX, planeY - 2, {
      b: body,
      w: mixHex(body, '#ffffff', 0.35),
      t: mixHex(body, '#000000', 0.3),
      c: '#bfe6ff',
      p: '#dddddd'
    }, '#2a1a14');
    if (this.isNight && Math.floor(t * 2) % 2) this.px(planeX + 12, planeY - 2, 1, 1, '#ff3030');
  }

  // Water: the words shimmer on the surface
  lyric_reflection(text, fill, age) {
    const m = this.margin;
    const pal = this.theme.palette;
    const t = this.realTime;
    const px = 9;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(30));
    const { h } = this.measureRows(rows, px);
    const hy = this.horizonY();
    const y = Math.round(Math.min(this.H - m - 16 - h, hy + (this.H - m - hy) * 0.35));
    // a ripple runs through the words when a new line arrives, then they settle to a gentle shimmer
    const ripple = age < 0.7 ? (1 - age / 0.7) * 2.5 : 0;
    // a thin shimmer band slides down through the words; the rest of the letters stay straight
    const band = (t * 9) % (h + 10) - 4;
    const rowShift = (yy) => {
      const ry = yy - y;
      if (ripple > 0) return Math.round(Math.sin(ry * 0.9 + t * 6) * ripple);
      return ry >= band && ry < band + 2 ? 1 : 0;
    };
    const water = mixHex(pal.ground[0], '#000000', 0.2);
    const edge = mixHex(water, '#000000', 0.3);
    this.drawLyricRows(rows, px, this.W / 2, y, { lit: '#fff6e0', dim: mixHex(pal.uiText, edge, 0.55), outline: edge }, fill, { rowShift });
    // glints and ripple lines
    for (let i = 0; i < 6; i++) {
      const gx = Math.round(this.W / 2 + Math.sin(t * 0.7 + i * 2.1) * this.W * 0.22);
      const gy = y + h + 2 + (i % 3) * 2;
      const len = 3 + ((i * 7) % 5);
      this.px(gx, gy, len, 1, rgba('#ffffff', 0.25 + 0.2 * Math.sin(t * 3 + i)));
    }
  }

  // Rooms: a little retro TV
  lyric_screen(text, fill, age) {
    const m = this.margin;
    const pal = this.theme.palette;
    const px = 9;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(60));
    const { w, h } = this.measureRows(rows, px);
    const sw = w + 12;
    const sh = h + 10;
    const x = Math.round(this.W / 2 - sw / 2);
    const y = m + 26;
    const t = this.realTime;
    const casing = '#3d3a44';
    const screen = '#0d1a16';
    // antenna
    for (let i = 0; i < 9; i++) {
      this.px(Math.round(this.W / 2 - 2 - i * 0.8), y - 6 - i, 1, 1, '#8a8a92');
      this.px(Math.round(this.W / 2 + 2 + i * 0.8), y - 6 - i, 1, 1, '#8a8a92');
    }
    this.px(Math.round(this.W / 2) - 3, y - 6, 7, 2, casing);
    // casing with knobs
    this.px(x - 5, y - 4, sw + 18, sh + 8, casing);
    this.px(x - 5, y - 4, sw + 18, 1, mixHex(casing, '#ffffff', 0.2));
    this.px(x + sw + 4, y + 2, 4, 4, '#8a8a92');
    this.px(x + sw + 4, y + 9, 4, 4, '#8a8a92');
    this.px(x + sw + 5, y + 3, 1, 2, '#2a2a30');
    this.px(x - 2, y + sh + 4, 3, 3, '#2a2a30');
    this.px(x + sw + 10, y + sh + 4, 3, 3, '#2a2a30');
    // screen
    this.px(x, y, sw, sh, screen);
    this.pen.glow(this.W / 2, y + sh / 2, sw * 0.5, pal.accent, 0.12);
    if (age < 0.22) {
      // static between lines
      for (let i = 0; i < sw * sh * 0.35; i++) {
        this.px(x + Math.floor(Math.random() * sw), y + Math.floor(Math.random() * sh), 1, 1, Math.random() < 0.5 ? '#cfd8d4' : '#56605c');
      }
    } else {
      this.drawLyricRows(rows, px, this.W / 2, y + 5, { lit: mixHex(pal.accent, '#ffffff', 0.5), dim: mixHex(pal.accent, screen, 0.7), outline: screen }, fill);
    }
    this.bctx.fillStyle = this.patternFor('scan');
    this.bctx.fillRect(x, y, sw, sh);
    // rolling bar
    const roll = Math.floor((t * 12) % (sh + 6)) - 3;
    if (roll >= 0 && roll < sh) this.px(x, y + roll, sw, 2, 'rgba(255,255,255,0.05)');
    this.px(x, y, sw, 1, 'rgba(255,255,255,0.12)');
  }

  // Arcade and cinemas: a bulb-bordered theater sign, lights chasing the frame
  lyric_marquee(text, fill, age) {
    const pal = this.theme.palette;
    const px = 9;
    const m = this.margin;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(36));
    const { w, h } = this.measureRows(rows, px);
    const bw = w + 18;
    const bh = h + 14;
    const x = Math.round(this.W / 2 - bw / 2);
    const y = m + 24;
    const t = this.realTime;
    const board = '#1c120c';
    this.px(x + 10, y + bh, 3, 12, '#3a3028');
    this.px(x + bw - 13, y + bh, 3, 12, '#3a3028');
    this.px(x - 1, y - 1, bw + 2, bh + 2, '#4a3824');
    this.px(x, y, bw, bh, board);
    const bulbs = [];
    for (let bx = x + 3; bx < x + bw - 3; bx += 5) {
      bulbs.push([bx, y + 2]);
      bulbs.push([bx, y + bh - 4]);
    }
    for (let by = y + 7; by < y + bh - 5; by += 5) {
      bulbs.push([x + 2, by]);
      bulbs.push([x + bw - 4, by]);
    }
    const chase = Math.floor(t * 10);
    const flash = age < 0.18;
    bulbs.forEach(([bx, by], i) => {
      const on = flash || (chase + i) % 5 < 2;
      this.px(bx, by, 2, 2, on ? '#fff6d0' : '#5c4630');
    });
    const hot = bulbs[(chase % bulbs.length + bulbs.length) % bulbs.length];
    if (hot && !flash) this.pen.glow(hot[0] + 1, hot[1] + 1, 6, pal.accent2, 0.28);
    const lit = mixHex(pal.accent2, '#fff8e4', 0.45);
    const dim = mixHex(pal.accent, board, 0.55);
    this.drawLyricRows(rows, px, this.W / 2, y + 6, { lit, dim, outline: board }, fill);
  }

  // Stations: a split-flap board. A new line flips in from the top hinge
  lyric_splitflap(text, fill, age, info) {
    const px = 9;
    const m = this.margin;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(28));
    const { w, h } = this.measureRows(rows, px);
    const bw = w + 14;
    const bh = h + 10;
    const x = Math.round(this.W / 2 - bw / 2);
    const y = m + 20;
    const frame = '#2a3138';
    const flap = '#12161a';
    const ink = '#f3efe4';
    this.px(x - 4, y - 6, bw + 8, bh + 10, frame);
    this.px(x - 4, y - 6, bw + 8, 1, '#4a545e');
    this.px(x - 3, y - 4, 2, 2, '#d4523e');
    this.px(x + bw + 1, y - 4, 2, 2, Math.floor(this.realTime * 2) % 2 ? '#3ddc97' : '#1a3a28');
    this.px(x, y, bw, bh, flap);
    [[x - 2, y], [x + bw, y], [x - 2, y + bh - 2], [x + bw, y + bh - 2]].forEach(([sx, sy]) => this.px(sx, sy, 2, 2, '#8b939c'));
    const hinge = y + Math.round(bh / 2);
    const colors = { lit: ink, dim: '#6d675c', outline: flap };
    if (age < 0.32) {
      const swing = age / 0.32;
      const ctx = this.bctx;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, bw, hinge - y);
      ctx.clip();
      this.drawLyricRows(rows, px, this.W / 2, y + 5, colors, 1);
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, hinge, bw, y + bh - hinge);
      ctx.clip();
      this.drawLyricRows(rows, px, this.W / 2, y + 5 + Math.round((1 - swing) * (bh / 2)), colors, fill);
      ctx.restore();
    } else {
      this.drawLyricRows(rows, px, this.W / 2, y + 5, colors, fill);
    }
    this.px(x, hinge, bw, 1, '#07090b');
    const label = this.textSprite(`${Math.max(1, (info && info.idx) + 1)}`, '#ffb020', flap, 7);
    this.bctx.drawImage(label, x + bw - label.width - 2, y + bh - label.height - 1);
  }

  // Shrines and villages: a paper lantern on a string, swaying
  lyric_lantern(text, fill, age) {
    const pal = this.theme.palette;
    const px = 9;
    const m = this.margin;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(44));
    const { w, h } = this.measureRows(rows, px);
    const bw = w + 16;
    const bh = h + 12;
    const t = this.realTime;
    const sway = Math.round(Math.sin(t * 1.15) * 4);
    const x = Math.round(this.W / 2 - bw / 2 + sway);
    const y = m + 30;
    const paper = mixHex('#ffd7a1', pal.accent2, 0.28);
    const rib = mixHex(paper, '#6a3418', 0.55);
    const hook = Math.round(this.W / 2);
    const top = y - 4;
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      this.px(Math.round(hook + (x + bw / 2 - hook) * k), Math.round(m + 8 + (top - m - 8) * k), 1, 1, '#d9c7a4');
    }
    this.px(hook - 1, m + 6, 3, 2, '#9a8b74');
    this.px(x + 6, y - 4, bw - 12, 4, rib);
    this.px(x, y, bw, bh, paper);
    this.px(x, y, bw, 1, mixHex(paper, '#ffffff', 0.35));
    this.px(x, y, 1, bh, rib);
    this.px(x + bw - 1, y, 1, bh, rib);
    for (let rx = x + 8; rx < x + bw - 6; rx += 8) this.px(rx, y, 1, bh, rgba(rib, 0.4));
    this.px(x + 6, y + bh, bw - 12, 3, rib);
    const tx = x + Math.round(bw / 2);
    this.px(tx, y + bh + 3, 1, 6, pal.accent);
    this.px(tx - 2, y + bh + 8, 5, 2, pal.accent);
    this.pen.glow(x + bw / 2, y + bh / 2, bw * 0.4, paper, age < 0.25 ? 0.08 : 0.18);
    const ink = '#3a2214';
    this.drawLyricRows(rows, px, x + bw / 2, y + 5, { lit: ink, dim: mixHex(ink, paper, 0.62), outline: paper }, fill);
  }

  // Films: a subtitle bar just above the horizon
  lyric_subtitle(text, fill, age) {
    const px = 9;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(12));
    const { w, h } = this.measureRows(rows, px);
    const bw = w + 18;
    const bh = h + 8;
    const hy = this.horizonY();
    const x = Math.round(this.W / 2 - bw / 2);
    const y = Math.max(this.margin + 36, Math.min(hy - bh - 8, this.H - bh - 12));
    this.px(x, y - 4, 10, 1, 'rgba(255,255,255,0.4)');
    this.px(x + bw - 10, y - 4, 10, 1, 'rgba(255,255,255,0.4)');
    this.px(x, y, bw, bh, 'rgba(6,6,10,0.78)');
    this.px(x, y, bw, 1, 'rgba(255,255,255,0.16)');
    if (age < 0.12) return;
    this.drawLyricRows(rows, px, this.W / 2, y + 4, { lit: '#f6f3ea', dim: '#8d897f', outline: '#101014' }, fill);
  }

  // Space and grids: a small hologram over a floor projector
  lyric_holo(text, fill, age) {
    const pal = this.theme.palette;
    const px = 9;
    const m = this.margin;
    const rows = this.wrapLyric(text, px, this.lyricMaxW(36));
    const { w, h } = this.measureRows(rows, px);
    const bw = w + 12;
    const bh = h + 8;
    const t = this.realTime;
    const bob = Math.round(Math.sin(t * 1.7) * 2);
    const x = Math.round(this.W / 2 - bw / 2);
    const y = m + 20 + bob;
    const glow = pal.accent;
    const baseY = y + bh + 18;
    for (let i = 0; i < 14; i++) {
      const span = 1 + Math.round(i * 0.55);
      this.px(Math.round(this.W / 2) - span, baseY - 3 - i, span * 2, 1, rgba(glow, 0.07 + (i % 3) * 0.02));
    }
    this.px(Math.round(this.W / 2) - 10, baseY, 20, 4, '#232a36');
    this.px(Math.round(this.W / 2) - 10, baseY, 20, 1, '#3d4654');
    this.px(Math.round(this.W / 2) - 3, baseY - 2, 6, 2, mixHex(glow, '#ffffff', 0.4));
    this.pen.glow(this.W / 2, baseY - 1, 12, glow, 0.22);
    const plate = rgba(glow, age < 0.16 ? 0.05 : 0.14);
    this.px(x, y, bw, bh, plate);
    this.px(x, y, bw, 1, mixHex(glow, '#ffffff', 0.55));
    this.px(x, y + bh - 1, bw, 1, rgba(glow, 0.45));
    this.px(x, y, 1, bh, rgba(glow, 0.4));
    this.px(x + bw - 1, y, 1, bh, rgba(glow, 0.4));
    const lit = mixHex(glow, '#ffffff', 0.62);
    const dim = mixHex(glow, '#071018', 0.25);
    if (age >= 0.12) {
      const glitch = age < 0.28 && Math.random() < 0.35 ? (Math.random() < 0.5 ? -1 : 1) : 0;
      this.drawLyricRows(rows, px, this.W / 2 + glitch, y + 4, { lit, dim, outline: '#071018' }, fill);
    }
    const scan = Math.floor((t * 16) % bh);
    this.px(x + 1, y + scan, bw - 2, 1, 'rgba(255,255,255,0.2)');
  }

  // Warm pixel lantern glow that follows the mouse in night scenes
  drawCursorLight() {
    if (!this.isNight || this.lightLevel < 0.02) return;
    const m = this.margin;
    const x = m + this.pointer.nx * (this.W - m * 2);
    const y = m + this.pointer.ny * (this.H - m * 2);
    const warm = mixHex(this.theme.palette.accent2, '#ffd9a0', 0.5);
    const flicker = 1 + Math.sin(this.realTime * 9) * 0.03 + Math.sin(this.realTime * 23) * 0.02;
    const ctx = this.bctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rings = [[30, 0.035], [22, 0.045], [15, 0.06], [9, 0.075], [4, 0.09]];
    for (const [r, a] of rings) this.pen.disc(x, y, r * flicker, rgba(warm, a * this.lightLevel));
    ctx.restore();
  }
}
