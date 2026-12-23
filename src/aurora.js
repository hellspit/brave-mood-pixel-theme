import { hexToRgb, hash, mixHex } from './pixelHelpers.js';

const CELL = 2; // scene pixels per aurora pixel
const VIOLET = '#a05cff';
const GREEN = '#3dffb0';

// Curtains of light, back to front. foot: height of the lower edge (share of the sky), tall: longest rays (share of the sky)
const CURTAINS = [
  { foot: 0.4, tall: 0.42, power: 0.45, seed: 40, drift: 0.05 },
  { foot: 0.58, tall: 0.55, power: 0.8, seed: 7, drift: -0.035 }
];

// Smooth random curve between 0 and 1
function noise(x, seed) {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i + seed * 57);
  return a + (hash(i + 1 + seed * 57) - a) * f * f * (3 - 2 * f);
}

const smooth = (lo, hi, v) => {
  const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};

// The bright lower edge takes the theme's own accent when that is a cold color; yellow or red light would turn to mud
function footColor(accent) {
  const [r, g, b] = hexToRgb(accent);
  return Math.max(g, b) > r + 40 ? mixHex(accent, GREEN, 0.35) : GREEN;
}

// Slow curtains of light: bright along the lower edge, with rays that fade out upwards and gaps in between
export class Aurora {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.img = null;
  }

  draw(ctx, W, skyH, t, palette) {
    const cols = Math.ceil(W / CELL);
    const rows = Math.ceil((skyH * 0.75) / CELL);
    if (!this.img || this.img.width !== cols || this.img.height !== rows) {
      this.canvas.width = cols;
      this.canvas.height = rows;
      this.img = this.ctx.createImageData(cols, rows);
    }
    const { data } = this.img;
    data.fill(0);
    const low = hexToRgb(footColor(palette.accent));
    const high = hexToRgb(VIOLET);

    CURTAINS.forEach((c) => {
      for (let x = 0; x < cols; x++) {
        const sx = x * CELL;
        const here = smooth(0.3, 0.62, noise(sx * 0.0085 + t * c.drift, c.seed)); // 0 in the gaps
        if (here < 0.02) continue;
        const fold = Math.sin(sx * 0.021 + t * 0.16 + c.seed) * 9 + Math.sin(sx * 0.052 - t * 0.11) * 4;
        const foot = Math.round((skyH * c.foot + fold) / CELL);
        const ray = 0.6 * noise(sx * 0.11 + t * 0.22, c.seed + 1) + 0.4 * noise(sx * 0.33 - t * 0.3, c.seed + 2);
        const tall = Math.max(4, (skyH * c.tall * (0.4 + 0.6 * ray)) / CELL);
        const light = c.power * here * (0.45 + 0.55 * ray);
        for (let up = -2; up < tall; up++) {
          const y = foot - up;
          if (y < 0 || y >= rows) continue;
          const v = Math.max(0, up / tall);
          const a = light * (up < 0 ? 0.3 * (3 + up) : (1 - v) ** 1.7);
          const mix = smooth(0.1, 0.75, v);
          const o = (y * cols + x) * 4;
          const under = data[o + 3] / 255;
          const all = a + under * (1 - a);
          for (let k = 0; k < 3; k++) {
            const col = low[k] + (high[k] - low[k]) * mix;
            data[o + k] = (col * a + data[o + k] * under * (1 - a)) / all;
          }
          data[o + 3] = all * 255;
        }
      }
    });

    this.ctx.putImageData(this.img, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'screen'; // light adds to the sky, it never darkens it
    ctx.drawImage(this.canvas, 0, 0, cols * CELL, rows * CELL);
    ctx.restore();
  }
}
