export function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    ((1 << 24) + (clamp(r) << 16) + (clamp(g) << 8) + clamp(b))
      .toString(16)
      .slice(1)
  );
}

export function mixHex(hexA, hexB, t) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export class PixelPen {
  constructor(ctx) {
    this.ctx = ctx;
  }

  px(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  bevelBox(x, y, w, h, fill, hi, sh, border = null) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    if (border) {
      this.ctx.fillStyle = border;
      this.ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
    }
    this.ctx.fillStyle = fill;
    this.ctx.fillRect(rx, ry, rw, rh);
    if (hi && rw > 2 && rh > 2) {
      this.ctx.fillStyle = hi;
      this.ctx.fillRect(rx, ry, rw, 1);
      this.ctx.fillRect(rx, ry, 1, rh - 1);
    }
    if (sh && rw > 2 && rh > 2) {
      this.ctx.fillStyle = sh;
      this.ctx.fillRect(rx, ry + rh - 1, rw, 1);
      this.ctx.fillRect(rx + rw - 1, ry + 1, 1, rh - 1);
    }
  }

  disc(cx, cy, r, color) {
    this.ctx.fillStyle = color;
    const x0 = Math.round(cx);
    const y0 = Math.round(cy);
    const ri = Math.round(r);
    for (let dy = -ri; dy <= ri; dy++) {
      const span = Math.floor(Math.sqrt(ri * ri - dy * dy));
      this.ctx.fillRect(x0 - span, y0 + dy, span * 2 + 1, 1);
    }
  }

  glow(cx, cy, radius, color, maxAlpha = 0.24) {
    const steps = 4;
    for (let i = steps; i >= 1; i--) {
      const r = Math.round((radius * i) / steps);
      const a = maxAlpha * (1 - (i - 1) / steps) * 0.55;
      this.disc(cx, cy, r, rgba(color, a));
    }
  }

  lightCone(cx, topY, topW, botW, height, color, alpha = 0.14) {
    const steps = Math.max(4, Math.floor(height / 3));
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const y = topY + t * height;
      const w = topW + (botW - topW) * t;
      const a = alpha * (1 - t * 0.72);
      this.px(cx - w / 2, y, w, Math.ceil(height / steps), rgba(color, a));
    }
  }

  drawWindow(x, y, w, h, frameCol, glassCol, glintCol, dividers = true) {
    this.bevelBox(x, y, w, h, glassCol, mixHex(frameCol, '#ffffff', 0.2), mixHex(frameCol, '#000000', 0.35), frameCol);
    // Diagonal specular glass glint
    for (let i = 0; i < Math.min(w - 4, h - 4); i += 2) {
      this.px(x + 2 + i, y + 2 + Math.floor(i * 0.8), 1, 2, rgba(glintCol, 0.35));
    }
    if (dividers && w >= 12 && h >= 12) {
      this.px(x + Math.floor(w / 2), y, 1, h, frameCol);
      this.px(x, y + Math.floor(h / 2), w, 1, frameCol);
    }
  }

  drawTree(cx, baseY, height, leafCol, hiCol, shCol, trunkCol) {
    const trunkH = Math.max(8, Math.floor(height * 0.38));
    const trunkW = Math.max(3, Math.floor(height * 0.14));
    this.px(cx - trunkW / 2, baseY - trunkH, trunkW, trunkH, trunkCol);
    this.px(cx - trunkW / 2, baseY - trunkH, 1, trunkH, mixHex(trunkCol, '#ffffff', 0.18));

    const rMain = Math.max(7, Math.floor(height * 0.34));
    const cy = baseY - trunkH - Math.floor(rMain * 0.55);
    this.disc(cx, cy + 2, rMain, shCol);
    this.disc(cx - Math.floor(rMain * 0.45), cy + 1, Math.floor(rMain * 0.72), shCol);
    this.disc(cx + Math.floor(rMain * 0.45), cy + 1, Math.floor(rMain * 0.72), shCol);

    this.disc(cx, cy, rMain - 1, leafCol);
    this.disc(cx - Math.floor(rMain * 0.45), cy - 1, Math.floor(rMain * 0.65), leafCol);
    this.disc(cx + Math.floor(rMain * 0.42), cy, Math.floor(rMain * 0.62), leafCol);

    // Sunlit top-left highlights
    this.disc(cx - 2, cy - Math.floor(rMain * 0.42), Math.floor(rMain * 0.48), hiCol);
    this.disc(cx - Math.floor(rMain * 0.45), cy - 3, Math.floor(rMain * 0.34), hiCol);
  }

  drawCloud(cx, cy, span, litCol, bodyCol, shadeCol, alpha = 0.72) {
    const rx = Math.round(cx);
    const ry = Math.round(cy);
    // Flat shaded underside + stepped pixel puffs
    this.ctx.fillStyle = rgba(shadeCol, alpha);
    this.ctx.fillRect(rx + 2, ry + 5, span - 4, 4);
    this.ctx.fillStyle = rgba(bodyCol, alpha);
    this.ctx.fillRect(rx, ry + 2, span, 5);
    this.ctx.fillRect(rx + 6, ry - 2, span - 14, 5);
    this.ctx.fillRect(rx + Math.floor(span * 0.28), ry - 6, Math.floor(span * 0.38), 5);
    // Crisp top-edge pixel highlight
    this.ctx.fillStyle = rgba(litCol, Math.min(1, alpha + 0.12));
    this.ctx.fillRect(rx + Math.floor(span * 0.3), ry - 6, Math.floor(span * 0.32), 2);
    this.ctx.fillRect(rx + 7, ry - 2, 8, 2);
  }

  /**
   * Articulated 15px-tall pixel-art human character with floor shadow,
   * walking cycle, sitting pose, drinking, paying, tray carrying, or sports action.
   */
  drawPerson(x, y, opts = {}) {
    const {
      dir = 1,
      walkPhase = 0,
      sitting = false,
      shirt = '#e63946',
      pants = '#1d3557',
      hair = '#2b1b17',
      skin = '#f1c27d',
      hat = null,
      tray = false,
      cup = false,
      racket = false,
      apron = false,
      outline = '#090910'
    } = opts;

    const px0 = Math.round(x);
    const py0 = Math.round(y);
    const stride = sitting ? 0 : Math.round(Math.sin(walkPhase) * 2.2);
    const bob = sitting ? 0 : Math.abs(Math.round(Math.sin(walkPhase) * 0.9));

    // Floor contact shadow
    this.px(px0 - 4, py0 - 1, 8, 2, 'rgba(0,0,0,0.34)');

    if (sitting) {
      // Seated legs bent forward
      this.px(px0 - 3, py0 - 5, 5, 3, pants);
      this.px(px0 + (dir > 0 ? 1 : -3), py0 - 3, 2, 3, pants);
      // Torso
      this.bevelBox(px0 - 3, py0 - 11, 6, 6, shirt, mixHex(shirt, '#ffffff', 0.2), mixHex(shirt, '#000000', 0.25), outline);
      // Arm reaching forward (to cup or table)
      const sip = cup ? Math.round(Math.max(0, Math.sin(walkPhase)) * 2) : 0;
      this.px(px0 + (dir > 0 ? 2 : -4), py0 - 10 - sip, 3, 2, skin);
      // Head & hair
      this.bevelBox(px0 - 2, py0 - 16, 5, 5, skin, null, null, outline);
      this.px(px0 - 3, py0 - 17, 6, 2, hair);
      this.px(px0 + (dir > 0 ? -3 : 2), py0 - 15, 2, 3, hair);
      if (hat) this.px(px0 - 3, py0 - 18, 7, 2, hat);
      return;
    }

    // Standing / Walking legs
    const legL = py0 - 5;
    this.px(px0 - 2 + stride, legL, 2, 5, pants);
    this.px(px0 + 1 - stride, legL, 2, 5, mixHex(pants, '#000000', 0.2));

    // Torso (shifted slightly by walk bob)
    const ty = py0 - 11 - bob;
    this.bevelBox(px0 - 3, ty, 6, 6, shirt, mixHex(shirt, '#ffffff', 0.2), mixHex(shirt, '#000000', 0.25), outline);
    if (apron) {
      this.px(px0 - 2, ty + 2, 4, 5, '#f8fafc');
    }

    // Arms & props
    if (tray) {
      const armX = dir > 0 ? px0 + 2 : px0 - 6;
      this.px(armX, ty + 2, 4, 2, skin);
      this.px(armX - 1, ty, 7, 2, '#94a3b8'); // silver tray
      this.px(armX + 1, ty - 2, 2, 2, '#fff8eb'); // cup on tray
    } else if (racket) {
      const rx = dir > 0 ? px0 + 4 : px0 - 7;
      const swing = Math.round(Math.sin(walkPhase) * 3);
      this.px(rx, ty + 1 - swing, 3, 2, skin);
      this.px(rx + (dir > 0 ? 2 : -2), ty - 3 - swing, 2, 5, '#e2e8f0');
      this.px(rx + (dir > 0 ? 2 : -3), ty - 6 - swing, 4, 4, '#f43f5e');
    } else {
      this.px(px0 - 4, ty + 1 + Math.round(stride * 0.5), 1, 4, shirt);
      this.px(px0 + 3, ty + 1 - Math.round(stride * 0.5), 1, 4, shirt);
    }

    // Head & hair
    const hy = ty - 5;
    this.bevelBox(px0 - 2, hy, 5, 5, skin, null, null, outline);
    this.px(px0 - 3, hy - 1, 6, 2, hair);
    this.px(px0 + (dir > 0 ? -3 : 2), hy + 1, 2, 3, hair);
    if (hat) this.px(px0 - 3, hy - 2, 7, 2, hat);
  }
}

export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

// A scene counts as "night" when the top of its sky is dark
export function isNightTheme(theme) {
  const sky = theme?.palette?.sky;
  if (!sky || sky.length < 2) return false;
  return (luminance(sky[0]) + luminance(sky[1])) / 2 < 0.2;
}
