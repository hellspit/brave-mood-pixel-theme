import { rgba } from './pixelHelpers.js';

function person(pen, x, y, t, dir, shirt) {
  pen.drawPerson(x, y, { dir, walkPhase: t * 6, shirt });
}

export function tryExtraRoom(pen, theme, W, H, t) {
  const layout = theme.roomLayout;
  const cx = Math.floor(W / 2);
  const fy = Math.floor(H * 0.68);
  const { palette } = theme;

  if (layout === 'room_kitchen') {
    pen.px(0, 0, W, fy, '#f5f0e6');
    for (let y = 12; y < fy; y += 10) pen.px(0, y, W, 1, '#e7e5e4');
    pen.bevelBox(cx - 120, fy - 48, 70, 48, '#44403c', '#d6d3d1', '#1c1917');
    pen.px(cx - 108, fy - 30, 28, 16, '#111');
    const flame = 6 + Math.abs(Math.sin(t * 9)) * 8;
    pen.px(cx - 100, fy - 30 - flame, 5, flame, '#f97316');
    pen.px(cx - 92, fy - 26 - flame * 0.5, 4, flame * 0.5, '#fde68a');
    for (let p = 0; p < 5; p++) {
      const swing = Math.round(Math.sin(t * 2 + p) * 3);
      pen.px(cx + 20 + p * 16, 16, 1, 18, '#a8a29e');
      pen.disc(cx + 20 + p * 16 + swing, 36, 5, p % 2 ? '#94a3b8' : '#44403c');
    }
    pen.px(0, fy, W, H - fy, '#d6d3d1');
    person(pen, cx + 40, fy + 6, t, -1, '#ffffff');
    return true;
  }

  if (layout === 'room_dojo') {
    pen.px(0, 0, W, fy, '#e7e5e4');
    pen.bevelBox(cx - 20, 16, 40, 56, '#1c1917', '#f5f5f4', '#44403c');
    pen.px(cx - 12, 28, 24, 28, '#b91c1c');
    pen.disc(cx, 40, 6, '#111');
    const bagX = cx + 78 + Math.round(Math.sin(t * 2.4) * 10);
    pen.px(cx + 78, 8, 1, 20, '#a8a29e');
    pen.bevelBox(bagX - 8, 28, 16, 28, '#b45309', '#fdba74', '#7c2d12');
    pen.px(0, fy, W, H - fy, '#c4a574');
    for (let x = 0; x < W; x += 28) pen.px(x, fy, 2, H - fy, '#a16207');
    person(pen, cx - 70, fy + 8, t, 1, '#f8fafc');
    return true;
  }

  if (layout === 'room_newsroom') {
    pen.px(0, 0, W, H, '#0f172a');
    for (let i = 0; i < 4; i++) {
      const dx = cx - 130 + i * 68;
      pen.bevelBox(dx, fy - 36, 48, 28, '#1e293b', '#38bdf8', '#020617');
      const bars = Math.floor(t * 4 + i) % 5;
      for (let b = 0; b < 5; b++) {
        pen.px(dx + 6 + b * 7, fy - 28, 4, 8 + ((b + bars) % 4) * 3, b === bars ? palette.accent : '#22c55e');
      }
      person(pen, dx + 16, fy + 4, t, 1, i % 2 ? '#e2e8f0' : palette.accent2);
    }
    return true;
  }

  if (layout === 'room_planetarium') {
    pen.px(0, 0, W, H, '#020617');
    pen.disc(cx, fy - 10, 78, '#0f172a');
    for (let s = 0; s < 40; s++) {
      const ang = (s / 40) * Math.PI * 2 + t * 0.15;
      const rad = 20 + (s % 5) * 12;
      pen.px(cx + Math.cos(ang) * rad, fy - 30 + Math.sin(ang) * rad * 0.55, 1, 1, '#fff');
    }
    const beam = t * 0.8;
    pen.px(cx, fy - 4, 6, 8, '#334155');
    for (let i = 0; i < 28; i++) {
      pen.px(cx + Math.cos(beam) * i * 2, fy - 20 - i * 2, 2, 2, rgba(palette.accent, 0.35));
    }
    person(pen, cx - 48, fy + 8, t, 1, '#e2e8f0');
    return true;
  }

  if (layout === 'room_bakery') {
    pen.px(0, 0, W, fy, '#fff7ed');
    pen.bevelBox(cx - 140, fy - 50, 56, 50, '#44403c', '#d6d3d1', '#1c1917');
    pen.px(cx - 128, fy - 28, 32, 18, '#111');
    pen.glow(cx - 112, fy - 18, 16, '#f97316', 0.45);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        pen.bevelBox(cx - 20 + c * 22, fy - 46 + r * 14, 16, 8, '#f59e0b', '#fde68a', '#b45309');
      }
    }
    pen.px(0, fy, W, H - fy, '#e7e5e4');
    person(pen, cx + 90, fy + 6, t, -1, '#ffffff');
    return true;
  }

  if (layout === 'room_music') {
    pen.px(0, 0, W, fy, '#1e1b4b');
    pen.bevelBox(cx - 70, fy - 28, 140, 28, '#1c1917', '#44403c', '#09090f');
    const note = Math.floor(t * 4) % 14;
    for (let k = 0; k < 14; k++) {
      const white = k % 2 === 0;
      pen.px(cx - 64 + k * 9, fy - 24, 8, white ? 20 : 12, k === note ? palette.accent : white ? '#f8fafc' : '#111');
    }
    pen.px(0, fy, W, H - fy, '#292524');
    person(pen, cx - 90, fy + 4, t, 1, palette.accent2);
    for (let n = 0; n < 5; n++) {
      const ny = fy - 40 - ((t * 18 + n * 12) % 40);
      pen.px(cx + 40 + n * 8, ny, 3, 4, palette.accent);
    }
    return true;
  }

  if (layout === 'room_tea') {
    pen.px(0, 0, W, fy, '#ecfccb');
    pen.drawWindow(cx + 40, 18, 70, 48, '#166534', palette.sky[2], '#fff', true);
    pen.bevelBox(cx - 36, fy - 16, 48, 10, '#44403c', '#d6d3d1', '#1c1917');
    pen.bevelBox(cx - 16, fy - 28, 12, 12, '#1c1917', '#a8a29e', '#111');
    const steam = (t * 12) % 16;
    pen.px(cx - 12, fy - 30 - steam, 2, 3, rgba('#fff', 0.7));
    pen.px(0, fy, W, H - fy, '#d6d3d1');
    person(pen, cx - 70, fy + 6, t, 1, palette.accent);
    return true;
  }

  if (layout === 'room_pottery') {
    pen.px(0, 0, W, fy, '#44403c');
    for (let i = 0; i < 6; i++) {
      pen.bevelBox(16 + i * 22, fy - 40 - (i % 2) * 16, 14, 12 + (i % 3) * 6, ['#b45309', '#0f766e', '#9f1239', '#1d4ed8', '#a16207', '#f5f5f4'][i], '#fff', '#111');
    }
    const spin = t * 4;
    pen.disc(cx + 40, fy - 8, 16, '#d6d3d1');
    pen.px(cx + 40 + Math.cos(spin) * 10, fy - 8 + Math.sin(spin) * 4, 4, 3, '#b45309');
    pen.bevelBox(cx + 28, fy - 28, 24, 16, '#a8a29e', '#f5f5f4', '#57534e');
    pen.px(0, fy, W, H - fy, '#a8a29e');
    person(pen, cx - 10, fy + 4, t, 1, '#fff7ed');
    return true;
  }

  return false;
}

export function tryExtraCity(pen, theme, W, H, t) {
  const layout = theme.cityLayout;
  const cx = Math.floor(W / 2);
  const hy = Math.floor(H * 0.66);
  const { palette } = theme;
  if (!layout || !layout.startsWith('city_') || !EXTRA_CITIES.has(layout)) return false;

  if (layout === 'city_dubai') {
    pen.px(0, hy, W, H - hy, '#0c4a6e');
    for (let y = hy + 4; y < H; y += 6) {
      const shift = Math.round(Math.sin(t * 2 + y) * 4);
      pen.px(shift, y, 8, 1, rgba('#fff', 0.3));
    }
    const peak = hy - 96;
    for (let r = 0; r < 96; r++) {
      const w = Math.max(4, 28 - r * 0.22);
      pen.px(cx - w / 2, peak + r, w, 1, r < 20 ? '#e2e8f0' : '#64748b');
    }
    pen.glow(cx, peak, 14, palette.accent, 0.4);
    for (let j = 0; j < 5; j++) {
      const h = Math.abs(Math.sin(t * 2.2 + j)) * 22;
      pen.px(cx - 40 + j * 16, hy - h, 3, h, '#7dd3fc');
    }
    return true;
  }

  if (layout === 'city_barcelona') {
    pen.px(0, hy, W, H - hy, '#44403c');
    [cx - 70, cx - 24, cx + 20, cx + 64].forEach((sx, i) => {
      const h = 70 + (i % 2) * 24;
      pen.bevelBox(sx, hy - h, 16, h, '#a16207', '#fde68a', '#78350f');
      for (let k = 0; k < 4; k++) pen.px(sx + 4, hy - h - 8 - k * 6, 8, 3, i % 2 ? palette.accent : '#f8fafc');
    });
    return true;
  }

  if (layout === 'city_istanbul') {
    pen.px(0, hy - 8, W, H - hy + 8, '#1e3a5f');
    const boat = ((t * 16) % (W + 30)) - 15;
    pen.px(boat, hy - 4, 22, 4, '#f8fafc');
    pen.px(boat + 8, hy - 16, 2, 12, '#e2e8f0');
    [-80, 40].forEach((dx) => {
      pen.disc(cx + dx, hy - 28, 22, '#e7e5e4');
      pen.px(cx + dx - 2, hy - 70, 4, 42, '#d6d3d1');
      pen.disc(cx + dx, hy - 72, 6, palette.accent);
    });
    pen.bevelBox(cx - 20, hy - 36, 40, 36, '#f5f5f4', '#fff', '#a8a29e');
    return true;
  }

  if (layout === 'city_chicago') {
    for (let i = 0; i < 8; i++) {
      const bw = 28;
      const bh = 40 + (i % 4) * 18;
      pen.bevelBox(i * 40, hy - bh, bw, bh, '#334155', '#94a3b8', '#0f172a');
    }
    pen.px(0, hy - 24, W, 6, '#1c1917');
    const train = ((t * 48) % (W + 80)) - 40;
    pen.bevelBox(train, hy - 36, 70, 12, palette.accent, '#fff', '#111');
    for (let w = 0; w < 4; w++) pen.px(train + 8 + w * 16, hy - 32, 8, 5, '#fef08a');
    pen.px(0, hy, W, H - hy, '#1e293b');
    return true;
  }

  if (layout === 'city_bali') {
    pen.px(0, hy, W, H - hy, '#14532d');
    for (let step = 0; step < 5; step++) {
      const y = hy - 10 - step * 12;
      pen.px(20 + step * 8, y, W - 40 - step * 16, 10, step % 2 ? '#4ade80' : '#86efac');
      pen.px(20 + step * 8, y, W - 40 - step * 16, 2, '#166534');
    }
    pen.bevelBox(cx - 16, hy - 78, 8, 40, '#1c1917', '#44403c', '#111');
    pen.bevelBox(cx + 8, hy - 78, 8, 40, '#1c1917', '#44403c', '#111');
    pen.bevelBox(cx - 22, hy - 82, 44, 8, '#b45309', '#fdba74', '#7c2d12');
    return true;
  }

  if (layout === 'city_edinburgh') {
    for (let x = 0; x < W; x++) {
      const h = x > cx - 40 && x < cx + 50 ? 70 + Math.sin(x * 0.2) * 8 : 18 + Math.sin(x * 0.04) * 8;
      pen.px(x, hy - h, 1, h, '#334155');
    }
    pen.bevelBox(cx - 18, hy - 88, 36, 22, '#1e293b', '#94a3b8', '#020617');
    pen.px(cx - 2, hy - 100, 4, 14, '#e2e8f0');
    pen.px(cx, hy - 104, 8, 3, palette.accent);
    pen.px(0, hy, W, H - hy, '#1c1917');
    return true;
  }

  if (layout === 'city_mumbai') {
    pen.px(0, hy, W, H - hy, '#0c4a6e');
    pen.bevelBox(cx - 28, hy - 48, 56, 48, '#f5f5f4', '#fff', '#a8a29e');
    pen.px(cx - 36, hy - 52, 72, 6, '#d6d3d1');
    for (let a = 0; a < 8; a++) {
      const ang = Math.PI + (a / 7) * Math.PI;
      pen.px(cx + Math.cos(ang) * 18, hy - 28 + Math.sin(ang) * 10, 3, 3, '#f8fafc');
    }
    for (let i = 0; i < 10; i++) {
      const lx = 16 + i * 30;
      const on = Math.sin(t * 2 + i) > 0;
      pen.px(lx, hy + 8, 2, 10, '#fef3c7');
      if (on) pen.glow(lx, hy + 8, 6, '#fde68a', 0.3);
    }
    return true;
  }

  if (layout === 'city_havana') {
    const colors = ['#fb7185', '#fde68a', '#67e8f9', '#86efac', '#fdba74'];
    for (let i = 0; i < 6; i++) {
      pen.bevelBox(i * 54, hy - 48 - (i % 2) * 10, 50, 58, colors[i % colors.length], '#fff', '#111');
      pen.drawWindow(i * 54 + 8, hy - 36, 10, 12, '#111', '#fef08a', '#fff', true);
      pen.drawWindow(i * 54 + 26, hy - 36, 10, 12, '#111', '#fef08a', '#fff', Math.sin(t + i) > 0);
    }
    const car = ((t * 36) % (W + 40)) - 20;
    pen.bevelBox(car, hy + 6, 28, 8, '#be123c', '#fff', '#111');
    pen.disc(car + 6, hy + 14, 3, '#111');
    pen.disc(car + 20, hy + 14, 3, '#111');
    pen.px(0, hy, W, 8, '#44403c');
    return true;
  }

  return false;
}

const EXTRA_CITIES = new Set([
  'city_dubai', 'city_barcelona', 'city_istanbul', 'city_chicago',
  'city_bali', 'city_edinburgh', 'city_mumbai', 'city_havana'
]);

export function tryExtraFair(pen, theme, W, H, t) {
  const layout = theme.fairLayout;
  const cx = Math.floor(W / 2);
  const fy = Math.floor(H * 0.7);
  const { palette } = theme;

  if (layout === 'fair_ice_show') {
    pen.px(0, 0, W, fy, '#0f172a');
    pen.px(0, fy - 8, W, H - fy + 8, '#e0f2fe');
    pen.bevelBox(cx - 100, fy - 4, 200, H - fy, '#bae6fd', '#fff', '#7dd3fc');
    const lap = (t * 0.35) % 1;
    const ang = lap * Math.PI * 2;
    const sx = cx + Math.cos(ang) * 70;
    const sy = fy + 16 + Math.sin(ang) * 18;
    person(pen, sx, sy, t * 2, Math.cos(ang) > 0 ? 1 : -1, '#f43f5e');
    const ang2 = ang + Math.PI;
    person(pen, cx + Math.cos(ang2) * 40, fy + 20 + Math.sin(ang2) * 10, t * 2, Math.cos(ang2) > 0 ? 1 : -1, '#38bdf8');
    return true;
  }

  if (layout === 'fair_rodeo') {
    pen.px(0, 0, W, fy, '#78350f');
    pen.px(0, fy, W, H - fy, '#a16207');
    pen.disc(cx, fy + 10, 70, '#d6d3d1');
    const gallop = (t * 0.4) % 1;
    const gx = cx - 60 + gallop * 120;
    const gy = fy + 8 + Math.sin(gallop * Math.PI * 2) * 8;
    pen.px(gx, gy, 18, 6, '#7c2d12');
    pen.px(gx + 14, gy - 6, 6, 6, '#7c2d12');
    person(pen, gx + 6, gy - 2, t, 1, palette.accent);
    return true;
  }

  if (layout === 'fair_marionette') {
    pen.px(0, 0, W, fy, '#3b0764');
    pen.bevelBox(cx - 80, fy - 70, 160, 80, '#581c87', '#e9d5ff', '#1e1b4b');
    pen.px(cx - 70, fy - 60, 140, 50, '#fef3c7');
    const bob = Math.round(Math.sin(t * 4) * 6);
    pen.px(cx - 10, 8, 1, fy - 70 + bob, '#111');
    pen.px(cx + 12, 8, 1, fy - 78 + bob, '#111');
    person(pen, cx, fy - 20 + bob, t, 1, '#ef4444');
    person(pen, cx - 90, fy + 8, t, 1, '#e2e8f0');
    person(pen, cx + 90, fy + 8, t, -1, '#e2e8f0');
    return true;
  }

  if (layout === 'fair_airshow') {
    pen.px(0, 0, W, H, palette.sky[1]);
    pen.px(0, fy + 10, W, H - fy, '#166534');
    const lap = (t * 0.25) % 1;
    const ang = lap * Math.PI * 2;
    const px = cx + Math.cos(ang) * 90;
    const py = fy - 40 + Math.sin(ang) * 36;
    pen.px(px, py, 14, 3, '#f8fafc');
    pen.px(px + 4, py - 4, 3, 4, palette.accent);
    for (let s = 1; s < 8; s++) {
      const a2 = ang - s * 0.12;
      pen.px(cx + Math.cos(a2) * 90, fy - 40 + Math.sin(a2) * 36, 2, 2, rgba('#fff', 0.45));
    }
    return true;
  }

  if (layout === 'fair_food_stalls') {
    pen.px(0, 0, W, fy, palette.sky[0]);
    const stalls = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#e879f9'];
    stalls.forEach((col, i) => {
      const x = 16 + i * 60;
      pen.bevelBox(x, fy - 40, 48, 40, col, '#fff', '#111');
      pen.px(x + 4, fy - 48, 40, 8, col);
      const steam = (t * 14 + i * 5) % 16;
      pen.px(x + 20, fy - 52 - steam, 2, 4, rgba('#fff', 0.65));
    });
    pen.px(0, fy, W, H - fy, '#44403c');
    const walker = ((t * 18) % (W + 20)) - 10;
    person(pen, walker, fy + 10, t, 1, '#fff');
    return true;
  }

  if (layout === 'fair_parade_route') {
    pen.px(0, 0, W, fy - 20, palette.sky[1]);
    pen.px(0, fy - 10, W, H - fy + 10, '#57534e');
    pen.px(0, fy + 8, W, 16, '#a8a29e');
    const march = (t * 22) % 36;
    for (let i = 0; i < 8; i++) {
      const x = -20 + march + i * 36;
      person(pen, x, fy + 14, t, 1, i % 2 ? palette.accent : palette.accent2);
      if (i % 2 === 0) {
        pen.px(x + 2, fy - 6, 1, 16, '#fff');
        pen.px(x + 2, fy - 8 + Math.round(Math.sin(t * 6 + i)), 8, 4, palette.accent);
      }
    }
    return true;
  }

  return false;
}
