// Big pixel effects for the pet battle. Each one draws itself from (g, o, k): g draws in screen px with
// z as the height above the floor, o is the effect ({ x, z, x2, z2, color... }) and k runs from 0 to 1.

const TAU = Math.PI * 2;
const frac = (v) => v - Math.floor(v);
const rnd = (i, seed = 0) => frac(Math.sin(i * 127.1 + seed * 311.7 + 7.3) * 43758.5453);
const out = (k) => 1 - (1 - k) ** 3; // quick start, soft end
const fade = (k, from = 0.7) => (k < from ? 1 : Math.max(0, (1 - k) / (1 - from)));
const between = (a, b, k) => a + (b - a) * k;

export const FX = {
  // ---------- Behind the pets ----------
  dim(g, o, k) {
    g.alpha(Math.min(1, k * 6) * fade(k, 0.75) * (o.strength ?? 0.5));
    g.fill(o.color || '#0a0618');
  },
  moon(g, o, k) {
    g.alpha(Math.min(1, k * 5) * fade(k, 0.8));
    g.disc(o.x, o.z, 74 * g.s, '#fff3c4');
    g.disc(o.x - 22 * g.s, o.z + 18 * g.s, 13 * g.s, '#e8d99a');
    g.disc(o.x + 24 * g.s, o.z - 20 * g.s, 18 * g.s, '#e8d99a');
    for (let i = 0; i < 26; i++) if (frac(rnd(i) + k * 2) > 0.3) g.px(rnd(i, 1) * g.W, g.top * (0.4 + 0.6 * rnd(i, 2)), 6, 6, '#ffffff');
  },
  // A ghost as big as the sky
  phantom(g, o, k) {
    const up = out(Math.min(1, k * 2.4));
    const r = Math.min(g.W * 0.16, g.top * 0.3);
    const z = between(-r, g.top * 0.52, up);
    g.alpha(0.85 * fade(k, 0.75));
    g.disc(o.x, z, r, '#e4e0ff');
    for (let i = -4; i <= 4; i++) g.px(o.x + (i * r) / 4.6 - r / 9, z - r * (1.15 + 0.16 * Math.sin(i * 2 + k * 16)) + r * 0.6, r / 4.4, r * 0.75, '#e4e0ff');
    g.disc(o.x - r * 0.36, z + r * 0.2, r * 0.17, '#1d1522');
    g.disc(o.x + r * 0.36, z + r * 0.2, r * 0.17, '#1d1522');
    g.disc(o.x, z - r * 0.32, r * (0.14 + 0.1 * Math.min(1, k * 3)), '#1d1522');
  },

  // ---------- Hits ----------
  // A comic star, bigger for bigger hits
  burst(g, o, k) {
    const r = (o.r || 40) * g.s * out(k);
    g.alpha(fade(k, 0.5));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.2;
      const long = i % 2 ? 0.65 : 1;
      g.line(o.x + Math.cos(a) * r * 0.45, o.z + Math.sin(a) * r * 0.45, o.x + Math.cos(a) * r * long, o.z + Math.sin(a) * r * long, i % 2 ? 4 : 7, i % 3 ? o.color || '#ffe066' : '#ffffff');
    }
  },
  slash(g, o, k) {
    const r = (o.r || 46) * g.s;
    const on = out(Math.min(1, k * 2.2));
    g.alpha(fade(k, 0.5));
    const d = o.flip ? -1 : 1;
    for (let i = -1; i <= 1; i++) {
      const x = o.x + i * 17 * g.s;
      g.line(x - d * r * 0.5, o.z + r, x - d * r * 0.5 + d * r * on, o.z + r - 2 * r * on, i ? 5 : 8, i ? o.color || '#ffffff' : '#ffffff');
    }
  },
  ring(g, o, k) {
    g.alpha(fade(k, 0.4));
    g.circle(o.x, o.z, (o.r || 90) * g.s * out(k), 7, o.color || '#ffffff', o.flat ? 0.3 : 1);
  },
  // Lumps thrown out of the ground
  erupt(g, o, k) {
    const { colors } = o;
    for (let i = 0; i < 34; i++) {
      const v = 0.5 + rnd(i, 3) * 0.5;
      const x = o.x + (rnd(i, 1) - 0.5) * 260 * g.s * k * v;
      const z = o.z + (o.high || 260) * g.s * v * 4 * k * (1 - k);
      const s = 5 + Math.floor(rnd(i, 2) * 4) * 3;
      if (k < 0.97) g.px(x, z, s, s, colors[i % colors.length]);
    }
  },
  word(g, o, k) {
    const pop = k < 0.15 ? 0.5 + (k / 0.15) * 0.7 : 1.05;
    g.alpha(fade(k, 0.7));
    g.text(o.text, o.x, o.z, (o.big || 4) * pop, o.color || '#ffffff');
  },

  // ---------- Across the screen ----------
  streak(g, o, k) {
    g.alpha(0.8 * fade(k, 0.2));
    for (let i = 0; i < 6; i++) {
      const off = (i - 2.5) * 11 * g.s;
      const a = Math.min(0.85, k + rnd(i) * 0.3);
      const steep = Math.abs(o.z2 - o.z) > Math.abs(o.x2 - o.x);
      g.line(between(o.x, o.x2, a) + (steep ? off : 0), between(o.z, o.z2, a) + (steep ? 0 : off), o.x2 + (steep ? off : 0), o.z2 + (steep ? 0 : off), i % 2 ? 3 : 5, i % 2 ? '#ffffff' : o.color || '#cfe6ff');
    }
  },
  // Something thrown in an arc: an item, or a ball of light
  toss(g, o, k) {
    const x = between(o.x, o.x2, k);
    const z = between(o.z, o.z2, k) + (o.high || 0) * 4 * k * (1 - k) + (o.wobble ? Math.sin(k * 18 + (o.phase || 0)) * o.wobble : 0);
    if (o.item) {
      g.item(o.item, x, z, (o.big || 3) * (o.grow ? 0.4 + k * 0.9 : 1), o.spin ? k * o.spin * TAU : 0);
      return;
    }
    const [dark, mid, light] = o.colors;
    const r = (o.r || 18) * g.s;
    for (let i = 7; i > 0; i--) {
      const b = Math.max(0, k - i * 0.03);
      g.alpha(0.6 - i * 0.07);
      g.disc(between(o.x, o.x2, b) + (rnd(i, k) - 0.5) * 8, between(o.z, o.z2, b) + (o.high || 0) * 4 * b * (1 - b), r * (1 - i * 0.1), dark);
    }
    g.alpha(1);
    g.disc(x, z, r, dark);
    g.disc(x, z, r * 0.72, mid);
    g.disc(x, z, r * 0.4, light);
  },
  beam(g, o, k) {
    const reach = Math.min(1, k * 5);
    const w = (o.r || 12) * g.s * fade(k, 0.75) * (1 + 0.2 * Math.sin(k * 90));
    const x2 = between(o.x, o.x2, reach);
    const z2 = between(o.z, o.z2, reach);
    g.alpha(0.55);
    g.line(o.x, o.z, x2, z2, w * 2, o.colors[0]);
    g.alpha(1);
    g.line(o.x, o.z, x2, z2, w * 1.2, o.colors[1]);
    g.line(o.x, o.z, x2, z2, w * 0.5, o.colors[2]);
  },
  // Fire that gets wider on its way
  flames(g, o, k) {
    const reach = Math.min(1, k * 3);
    for (let i = 0; i < 150; i++) {
      const a = frac(rnd(i, 1) + k * 3.2);
      if (a > reach || (k > 0.8 && a < (k - 0.8) * 5)) continue;
      const wide = (8 + a * 74) * g.s;
      const x = between(o.x, o.x2, a) + (rnd(i, 4) - 0.5) * 20;
      const z = Math.max(2, between(o.z, o.z2, a) + (rnd(i, 2) - 0.5) * wide);
      const s = (7 + a * 17) * (0.6 + rnd(i, 3) * 0.6);
      g.px(x, z, s, s, a < 0.3 ? '#fff3b0' : a < 0.65 ? (i % 2 ? '#ffd166' : '#ffb02e') : i % 3 ? '#f2542d' : '#ffb02e');
    }
  },
  lightning(g, o, k) {
    if (frac(k * 7) > 0.65) return;
    const step = Math.floor(k * 7);
    let x = o.x2 ?? o.x;
    let z = o.top ?? g.top;
    const goal = o.z || 0;
    while (z > goal) {
      const nz = Math.max(goal, z - 46 * g.s);
      const nx = nz === goal ? o.x : x + (rnd(z, step) - 0.5) * 90 * g.s + (o.x - x) * 0.25;
      g.line(x, z, nx, nz, 15, o.color || '#5cf2e3');
      g.line(x, z, nx, nz, 6, '#ffffff');
      if (rnd(z, step + 5) > 0.6) g.line(nx, nz, nx + (rnd(z, 9) - 0.5) * 160 * g.s, nz - 60 * g.s, 4, o.color || '#5cf2e3');
      x = nx;
      z = nz;
    }
  },
  // A wall of water that rolls over everything
  tide(g, o, k) {
    const dir = o.x2 > o.x ? 1 : -1;
    const front = between(o.x, o.x2, k);
    const high = Math.min(1, k * 4) * fade(k, 0.85) * g.top * 0.36;
    const long = g.W * 0.3;
    for (let i = 0; i < 46; i++) {
      const a = i / 45;
      const x = front - dir * a * long;
      const h = high * (1 - a) ** 0.7 * (0.92 + 0.08 * Math.sin(i * 0.9 + k * 30));
      if (h < 6) continue;
      const w = long / 45 + 3;
      g.alpha(0.82);
      g.px(x, 0, w, h, i % 2 ? '#2f8fd0' : '#3a9fdf', true);
      g.px(x, h * 0.55, w, h * 0.16, '#6cc7f2', true);
      g.alpha(1);
      g.px(x, h, w, 9 * g.s, '#f2fcff', true);
      if (i < 7) g.px(x + dir * (14 - i * 2) * g.s, h * (0.9 - i * 0.03), 11 * g.s, 11 * g.s, '#f2fcff');
    }
  },
  // Rocks or ice coming out of the floor, one after another
  spikes(g, o, k) {
    const n = Math.max(6, Math.round(Math.abs(o.x2 - o.x) / (46 * g.s)));
    for (let i = 0; i < n; i++) {
      const a = i / (n - 1);
      const mine = Math.min(1, Math.max(0, (k * 1.9 - a) * 5));
      if (!mine) continue;
      const h = (40 + rnd(i, 1) * 70) * g.s * mine * fade(k, 0.8);
      const x = between(o.x, o.x2, a);
      for (let j = 0; j < 6; j++) {
        const w = (34 - j * 5.4) * g.s;
        g.px(x - w / 2, (h * j) / 6, w, h / 6 + 2, o.colors[(j + i) % 2 ? 0 : 1], true);
      }
      g.px(x - 4, h * 0.94, 8, 8, o.colors[2]);
    }
  },
  // Stays on the floor behind somebody fast
  trail(g, o, k) {
    const reach = Math.min(1, k * 3.5);
    const n = Math.round(Math.abs(o.x2 - o.x) / 22);
    for (let i = 0; i < n * reach; i++) {
      const x = between(o.x, o.x2, i / n);
      if (o.ice) {
        g.alpha(0.85 * fade(k, 0.6));
        g.px(x, 0, 24, 9, i % 3 ? '#bfeaff' : '#ffffff', true);
        if (i % 4 === 0) g.px(x, 9, 8, 14 * g.s, '#e8fbff', true);
      } else {
        const h = (16 + 36 * rnd(i, Math.floor(k * 14))) * g.s * fade(k, 0.35);
        g.px(x, 0, 16, h, '#f2542d', true);
        g.px(x + 3, 0, 10, h * 0.66, '#ffb02e', true);
        g.px(x + 5, 0, 6, h * 0.36, '#fff3b0', true);
      }
    }
  },
  tongue(g, o, k) {
    const a = k < 0.35 ? out(k / 0.35) : k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    const x = between(o.x, o.x2, a);
    const z = between(o.z, o.z2, a);
    g.line(o.x, o.z, x, z, 11 * g.s, '#d9466f');
    g.line(o.x, o.z + 2, x, z + 2, 5 * g.s, '#ff8fb0');
    g.disc(x, z, 13 * g.s, '#ff8fb0');
  },
  // Sound you can see
  shout(g, o, k) {
    const dir = o.x2 > o.x ? 1 : -1;
    for (let i = 0; i < 5; i++) {
      const a = k * 1.35 - i * 0.09;
      if (a <= 0 || a > 1) continue;
      const r = (30 + a * 200) * g.s;
      g.alpha(1 - a * 0.6);
      for (let j = -9; j <= 9; j++) {
        const b = (j / 9) * 0.95;
        g.px(between(o.x, o.x2, a) + dir * Math.cos(b) * r * 0.45, o.z + Math.sin(b) * r, 9, 13, i % 2 ? '#ffffff' : o.color);
      }
    }
  },
  gust(g, o, k) {
    for (let i = 0; i < 26; i++) {
      const a = k * 1.7 - rnd(i) * 0.7;
      if (a <= 0 || a >= 1) continue;
      const x = between(o.x, o.x2, a);
      const z = 8 + rnd(i, 1) * 170 * g.s + Math.sin(a * 9 + i) * 16;
      const long = (60 + rnd(i, 2) * 110) * g.s * Math.sign(o.x - o.x2);
      g.alpha(0.75);
      g.line(x, z, x + long, z + Math.sin(a * 9 + i) * 10, i % 3 ? 3 : 6, i % 4 ? '#ffffff' : '#b9c6dd');
    }
  },
  spiral(g, o, k) {
    g.alpha(fade(k, 0.7));
    const x = between(o.x, o.x2, Math.min(1, k * 1.3));
    for (let i = 0; i < 60; i++) {
      const a = i / 60;
      const r = (12 + a * 80) * g.s;
      g.px(x + Math.cos(a * 26 - k * 40) * r, 6 + a * 250 * g.s, 10, 6, i % 3 ? o.color : '#ffffff');
    }
  },

  // ---------- Around somebody ----------
  cloud(g, o, k) {
    for (let i = 0; i < 26; i++) {
      const grow = out(Math.min(1, k * 2.5));
      const a = rnd(i, 1) * TAU;
      const d = rnd(i, 2) * (o.r || 130) * g.s * grow;
      g.alpha(0.88 * fade(k, 0.6));
      g.disc(o.x + Math.cos(a) * d * 1.3, Math.max(8, o.z + Math.sin(a) * d * 0.8), (16 + rnd(i, 3) * 28) * g.s * grow, o.colors[i % o.colors.length]);
    }
  },
  net(g, o, k) {
    const r = 74 * g.s * out(Math.min(1, k * 3));
    g.alpha(fade(k, 0.8));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      g.line(o.x, o.z, o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, 4, '#ffffff');
      if (i < 4) g.line(o.x + (i - 1.5) * 26 * g.s, o.z + r * 0.6, o.x + (i - 1.5) * 120 * g.s, g.top, 3, '#dfe8ff');
    }
    [0.35, 0.65, 0.95].forEach((q) => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        const b = ((i + 1) / 8) * TAU + 0.2;
        g.line(o.x + Math.cos(a) * r * q, o.z + Math.sin(a) * r * q, o.x + Math.cos(b) * r * q, o.z + Math.sin(b) * r * q, 3, '#ffffff');
      }
    });
  },
  // Octopus arms from below
  arms(g, o, k) {
    const up = Math.sin(Math.min(1, k * 1.1) * Math.PI);
    for (let n = -2; n <= 2; n++) {
      if (!n) continue;
      for (let j = 0; j < 16; j++) {
        const a = j / 16;
        if (a > up) break;
        const bend = Math.sin(a * 3 + k * 9 + n) * 26 * g.s * a - n * a * a * 26 * g.s;
        const w = (24 - a * 15) * g.s;
        g.px(o.x + n * 38 * g.s + bend - w / 2, a * 200 * g.s, w, 14 * g.s, j % 3 === 1 ? '#ffb3c1' : '#f2748c', true);
      }
    }
  },
  dome(g, o, k) {
    const r = 72 * g.s * out(Math.min(1, k * 4));
    g.alpha(0.25 * fade(k, 0.8));
    g.disc(o.x, o.z, r, '#7be3a0');
    g.alpha(fade(k, 0.8));
    g.circle(o.x, o.z, r, 6, '#c8ffd9');
    for (let i = 0; i < 6; i++) g.line(o.x + Math.cos((i / 6) * TAU + k * 2) * r, o.z + Math.sin((i / 6) * TAU + k * 2) * r, o.x + Math.cos(((i + 2) / 6) * TAU + k * 2) * r, o.z + Math.sin(((i + 2) / 6) * TAU + k * 2) * r, 3, '#9ff0bd');
  },
  // Light from above that does good
  glow(g, o, k) {
    const w = 96 * g.s;
    g.alpha(0.28 * Math.sin(Math.min(1, k * 1.05) * Math.PI));
    g.px(o.x - w / 2, 0, w, g.top, o.color || '#b9ffb0', true);
    g.px(o.x - w / 4, 0, w / 2, g.top, '#ffffff', true);
    g.alpha(fade(k, 0.8));
    for (let i = 0; i < 16; i++) {
      const z = frac(rnd(i, 1) + k * 1.2) * 260 * g.s;
      const x = o.x + (rnd(i, 2) - 0.5) * w;
      g.px(x - 9, z, 21, 6, o.color || '#7be36b');
      g.px(x - 2, z - 7, 6, 21, o.color || '#7be36b');
    }
  },
  rope(g, o) {
    if (o.pet) g.line(o.x, g.top + 10, o.pet.x, o.pet.z + 52 * g.s, o.r || 4, o.color || '#ffffff');
  },
  splash(g, o, k) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      const d = (o.r || 80) * g.s * out(k) * (0.6 + rnd(i) * 0.6);
      const s = (15 - 10 * k) * g.s;
      g.px(o.x + Math.cos(a) * d, Math.max(2, o.z + Math.sin(a) * d * 0.8 - 60 * k * k), s, s, o.colors[i % o.colors.length]);
    }
  }
};
