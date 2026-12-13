// Procedural ambient soundscapes built with the Web Audio API (no audio files).
// Each scene gets 1-3 layers (rain, waves, wind, cafe, crowd, city, fire, crickets, birds, drone).
// Audio only runs in the visible tab, and only after the user has interacted with the page
// (browser autoplay rules).
import { isNightTheme } from './pixelHelpers.js';

const CAFE_SCENES = new Set(['cafeInterior', 'cafe', 'diner', 'ramen', 'library', 'cinema', 'roomScene']);
const CROWD_SCENES = new Set(['stadiumInterior', 'fairExtra', 'disneyInterior', 'fairground', 'themepark', 'boardwalk', 'arcade']);
const CITY_SCENES = new Set(['city', 'cityScene', 'subway', 'station', 'cybergrid', 'paris', 'venice']);
const WATER_SCENES = new Set(['ocean', 'island', 'lighthouse']);
const COLD_OR_DRY = new Set(['arctic', 'desert']);
const DRONE_SCENES = new Set(['space', 'aquarium']);

export function soundscapeFor(theme) {
  if (!theme) return ['wind'];
  const { scene, fx, sprite, water } = theme;
  const night = isNightTheme(theme);
  const layers = [];

  if (fx === 'rain' || sprite === 'lightning') layers.push('rain');

  const indoor = CAFE_SCENES.has(scene) || CROWD_SCENES.has(scene) || scene === 'cityScene';
  if (CROWD_SCENES.has(scene)) layers.push('crowd');
  else if (CAFE_SCENES.has(scene)) layers.push('cafe');
  else if (CITY_SCENES.has(scene)) layers.push('city');
  else if (DRONE_SCENES.has(scene)) layers.push('drone');

  if (sprite === 'campfire' || fx === 'embers') layers.push('fire');
  if (!indoor && (water || WATER_SCENES.has(scene))) layers.push('waves');
  if (COLD_OR_DRY.has(scene) || fx === 'snow') layers.push('wind');

  const outdoor = !indoor && !CITY_SCENES.has(scene) && !DRONE_SCENES.has(scene);
  if (outdoor && layers.length < 2 && !COLD_OR_DRY.has(scene) && fx !== 'snow' && fx !== 'rain') {
    layers.push(night ? 'crickets' : 'birds');
  }
  if (!layers.length) layers.push('wind');
  return [...new Set(layers)].slice(0, 3);
}

const rand = (a, b) => a + Math.random() * (b - a);

export class Ambience {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.volume = 0.5;
    this.theme = null;
    this.layers = new Map(); // name -> { out, stop }

    document.addEventListener('visibilitychange', () => this.updateRunning());
    // Inside a user gesture the browser allows audio to start
    const unlock = () => {
      if (this.enabled) {
        this.ensure(true);
        this.sync();
      }
      this.updateRunning();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('click', unlock);
    window.addEventListener('keydown', unlock);
  }

  canStart() {
    return !navigator.userActivation || navigator.userActivation.hasBeenActive;
  }

  ensure(inGesture = false) {
    if (this.ctx || (!inGesture && !this.canStart())) return this.ctx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume * 0.8;
    this.master.connect(this.ctx.destination);
    this.white = this.makeNoise('white');
    this.brown = this.makeNoise('brown');
    return this.ctx;
  }

  makeNoise(type) {
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'brown') {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else {
        d[i] = w;
      }
    }
    return buf;
  }

  running() {
    return this.ctx && this.ctx.state === 'running';
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (this.enabled) {
      this.ensure();
      this.sync();
    }
    this.updateRunning();
  }

  setVolume(v) {
    const n = Number(v);
    this.volume = Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5;
    if (this.master) this.master.gain.setTargetAtTime(this.volume * 0.8, this.ctx.currentTime, 0.08);
  }

  setTheme(theme) {
    this.theme = theme;
    if (this.enabled && this.ctx) this.sync();
  }

  updateRunning() {
    if (!this.ctx) return;
    const should = this.enabled && document.visibilityState === 'visible';
    if (should && this.ctx.state === 'suspended') this.ctx.resume();
    else if (!should && this.ctx.state === 'running') this.ctx.suspend();
  }

  // Crossfade from the current layers to the ones this scene wants
  sync() {
    if (!this.ctx) return;
    const want = new Set(soundscapeFor(this.theme));
    for (const [name, layer] of this.layers) {
      if (!want.has(name)) {
        layer.stop();
        this.layers.delete(name);
      }
    }
    for (const name of want) {
      if (!this.layers.has(name) && this[`layer_${name}`]) {
        this.layers.set(name, this.startLayer(name));
      }
    }
  }

  startLayer(name) {
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.master);
    const sources = [];
    const timers = [];
    const api = {
      ctx,
      out,
      loop: (buffer) => {
        const s = ctx.createBufferSource();
        s.buffer = buffer;
        s.loop = true;
        s.loopStart = 0;
        s.start(0, rand(0, 2.5));
        sources.push(s);
        return s;
      },
      osc: (type, freq) => {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = freq;
        o.start();
        sources.push(o);
        return o;
      },
      every: (minS, maxS, fn) => {
        const tick = () => {
          if (this.running()) fn();
          timers.push(setTimeout(tick, rand(minS, maxS) * 1000));
        };
        timers.push(setTimeout(tick, rand(minS, maxS) * 1000));
      }
    };
    const level = this[`layer_${name}`](api);
    out.gain.setTargetAtTime(level, ctx.currentTime, 0.6);
    return {
      out,
      stop: () => {
        timers.forEach(clearTimeout);
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
        setTimeout(() => {
          sources.forEach((s) => {
            try {
              s.stop();
            } catch {
              // already stopped
            }
          });
          out.disconnect();
        }, 2500);
      }
    };
  }

  filter(type, freq, q = 0.7) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  // Slow sine LFO wired into an AudioParam: param = base +/- depth
  lfo(api, param, rate, depth) {
    const o = api.osc('sine', rate);
    const g = this.ctx.createGain();
    g.gain.value = depth;
    o.connect(g).connect(param);
  }

  // A short enveloped tone (used for clinks, chirps, chimes)
  tone(dest, freq, start, dur, peak, type = 'sine', endFreq = null) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, start);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(dest);
    o.start(start);
    o.stop(start + dur + 0.05);
  }

  // A short burst of filtered noise (used for crackles, pops, booms)
  burst(dest, start, dur, peak, filterType, freq) {
    const ctx = this.ctx;
    const s = ctx.createBufferSource();
    s.buffer = this.white;
    const f = this.filter(filterType, freq, 0.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    s.connect(f).connect(g).connect(dest);
    s.start(start, rand(0, 2));
    s.stop(start + dur + 0.05);
  }

  // ---------- Layers (each returns its target loudness) ----------
  layer_rain(api) {
    const s = api.loop(this.white);
    s.connect(this.filter('highpass', 900)).connect(this.filter('lowpass', 7000)).connect(api.out);
    api.every(0.05, 0.25, () => this.burst(api.out, this.ctx.currentTime, 0.03, 0.25, 'bandpass', rand(2500, 5000)));
    return 0.22;
  }

  layer_waves(api) {
    const s = api.loop(this.brown);
    const amp = this.ctx.createGain();
    amp.gain.value = 0.55;
    s.connect(this.filter('lowpass', 550)).connect(amp).connect(api.out);
    this.lfo(api, amp.gain, 0.11, 0.45);
    return 0.9;
  }

  layer_wind(api) {
    const s = api.loop(this.white);
    const bp = this.filter('bandpass', 500, 0.8);
    const amp = this.ctx.createGain();
    amp.gain.value = 0.25;
    s.connect(bp).connect(amp).connect(api.out);
    this.lfo(api, bp.frequency, 0.06, 260);
    this.lfo(api, amp.gain, 0.09, 0.15);
    return 0.35;
  }

  layer_cafe(api) {
    const s = api.loop(this.brown);
    const amp = this.ctx.createGain();
    amp.gain.value = 0.5;
    s.connect(this.filter('bandpass', 480, 0.6)).connect(amp).connect(api.out);
    api.every(0.25, 0.4, () => amp.gain.setTargetAtTime(rand(0.3, 0.7), this.ctx.currentTime, 0.15));
    api.every(2, 7, () => {
      const t = this.ctx.currentTime;
      const f = rand(2200, 3400);
      this.tone(api.out, f, t, 0.45, 0.05);
      this.tone(api.out, f * 1.5, t, 0.3, 0.02);
    });
    return 0.8;
  }

  layer_crowd(api) {
    const s = api.loop(this.white);
    const amp = this.ctx.createGain();
    amp.gain.value = 0.25;
    s.connect(this.filter('bandpass', 850, 0.45)).connect(this.filter('lowpass', 2500)).connect(amp).connect(api.out);
    api.every(2, 4.5, () => amp.gain.setTargetAtTime(rand(0.12, 0.42), this.ctx.currentTime, 0.6));
    return 0.3;
  }

  layer_city(api) {
    const hum = api.loop(this.brown);
    hum.connect(this.filter('lowpass', 220)).connect(api.out);
    const hiss = api.loop(this.white);
    const g = this.ctx.createGain();
    g.gain.value = 0.025;
    hiss.connect(this.filter('bandpass', 1300, 2)).connect(g).connect(api.out);
    api.every(6, 16, () => {
      const t = this.ctx.currentTime;
      this.tone(api.out, rand(380, 460), t, 0.6, 0.012, 'triangle');
    });
    return 0.8;
  }

  layer_fire(api) {
    const s = api.loop(this.brown);
    const g = this.ctx.createGain();
    g.gain.value = 0.5;
    s.connect(this.filter('lowpass', 320)).connect(g).connect(api.out);
    api.every(0.04, 0.3, () => this.burst(api.out, this.ctx.currentTime, rand(0.01, 0.04), rand(0.1, 0.4), 'highpass', 1600));
    return 0.6;
  }

  layer_crickets(api) {
    api.every(0.7, 1.5, () => {
      const t = this.ctx.currentTime;
      const f = rand(4200, 4700);
      for (let i = 0; i < 3; i++) this.tone(api.out, f, t + i * 0.055, 0.035, 0.03);
    });
    return 0.7;
  }

  layer_birds(api) {
    api.every(2.5, 7, () => {
      const t = this.ctx.currentTime;
      const n = 2 + Math.floor(Math.random() * 3);
      const base = rand(2400, 3200);
      for (let i = 0; i < n; i++) this.tone(api.out, base, t + i * 0.13, 0.09, 0.04, 'sine', base * 1.45);
    });
    const s = api.loop(this.white);
    const g = this.ctx.createGain();
    g.gain.value = 0.04;
    s.connect(this.filter('bandpass', 600, 0.6)).connect(g).connect(api.out);
    return 0.7;
  }

  layer_drone(api) {
    const lp = this.filter('lowpass', 300);
    lp.connect(api.out);
    const a = api.osc('sine', 55);
    const b = api.osc('sine', 82.4);
    const ga = this.ctx.createGain();
    const gb = this.ctx.createGain();
    ga.gain.value = 0.12;
    gb.gain.value = 0.06;
    a.connect(ga).connect(lp);
    b.connect(gb).connect(lp);
    this.lfo(api, ga.gain, 0.05, 0.05);
    return 0.6;
  }

  // ---------- One-shot sounds for click effects ----------
  playEffect(kind) {
    if (!this.enabled || !this.running()) return;
    const t = this.ctx.currentTime;
    const out = this.master;
    if (kind === 'firework') {
      this.burst(out, t, 0.6, 0.5, 'lowpass', 700);
      for (let i = 0; i < 6; i++) this.burst(out, t + 0.25 + Math.random() * 0.5, 0.03, 0.12, 'highpass', 3000);
    } else if (kind === 'ripple') {
      this.tone(out, 900, t, 0.18, 0.08, 'sine', 280);
    } else if (kind === 'birds') {
      for (let i = 0; i < 4; i++) this.burst(out, t + i * 0.05, 0.04, 0.08, 'bandpass', 1800);
      this.tone(out, 2800, t + 0.1, 0.1, 0.03, 'sine', 4000);
    } else if (kind === 'confetti') {
      this.burst(out, t, 0.08, 0.3, 'bandpass', 1200);
      this.tone(out, 1320, t + 0.05, 0.5, 0.04);
      this.tone(out, 1980, t + 0.1, 0.5, 0.03);
    } else {
      this.tone(out, 1320, t, 0.6, 0.04);
      this.tone(out, 1980, t + 0.06, 0.6, 0.025);
    }
  }
}
