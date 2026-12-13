import { mixHex, rgba } from './pixelHelpers.js';

const SHIRTS = ['#e63946', '#457b9d', '#e9c46a', '#2a9d8f', '#f4a261', '#9b5de5', '#f15bb5'];
const PANTS = ['#1d3557', '#2b2d42', '#3d405b', '#264653', '#4a4e69'];
const HAIRS = ['#1b1412', '#4a2c18', '#8d5524', '#d4a373', '#2b2d42', '#6d2e46'];
const SKINS = ['#f5cfa0', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];

export function renderDisneyInterior(pen, theme, W, H, t) {
  const { palette, disneyStyle = 'mainstreet' } = theme;
  const cx = Math.floor(W / 2);
  const plazaY = Math.floor(H * 0.56);
  const [gFar, gMid, gNear] = palette.ground;

  // 1. Cobblestone Main Street Avenue & Courtyard
  pen.px(0, plazaY, W, H - plazaY, mixHex(gMid, '#3b2d4a', 0.35));
  for (let y = plazaY + 4; y < H; y += 8) {
    const rowW = 14 + Math.floor((y - plazaY) * 0.25);
    for (let x = ((y % 16 === 0) ? 0 : -7); x < W; x += rowW) {
      pen.px(x, y, rowW - 2, 6, rgba('#ffffff', 0.06));
    }
  }

  // 2. Ornate Disneyland Fairy-Tale Castle at Center-Back
  const castleX = disneyStyle === 'fantasyland' ? cx - 24 : cx;
  const castleBase = plazaY;
  pen.px(castleX - 74, castleBase - 6, 148, 8, mixHex(palette.sky[1], palette.accent2, 0.25));
  pen.bevelBox(castleX - 64, castleBase - 40, 128, 36, mixHex(gFar, '#cbd5e1', 0.25), '#f8fafc', gMid, '#0b0916');
  pen.bevelBox(castleX - 44, castleBase - 68, 88, 32, mixHex(gMid, '#e2e8f0', 0.3), '#ffffff', gFar, '#0b0916');
  pen.bevelBox(castleX - 18, castleBase - 98, 36, 62, mixHex(gFar, '#f1f5f9', 0.35), '#ffffff', gMid, '#0b0916');

  const turrets = [
    { x: castleX - 58, y: castleBase - 66, h: 26, w: 16, col: palette.accent2 },
    { x: castleX - 34, y: castleBase - 92, h: 26, w: 16, col: palette.accent2 },
    { x: castleX, y: castleBase - 134, h: 36, w: 22, col: palette.accent },
    { x: castleX + 34, y: castleBase - 92, h: 26, w: 16, col: palette.accent2 },
    { x: castleX + 58, y: castleBase - 66, h: 26, w: 16, col: palette.accent2 }
  ];
  turrets.forEach((tr) => {
    for (let r = 0; r < tr.h; r++) {
      const rw = Math.max(2, Math.floor((r / tr.h) * tr.w));
      pen.px(tr.x - Math.floor(rw / 2), tr.y + r, rw, 1, tr.col);
      pen.px(tr.x - Math.floor(rw / 2), tr.y + r, 2, 1, mixHex(tr.col, '#ffffff', 0.35));
    }
    const wave = Math.floor(t * 6) % 2;
    pen.px(tr.x, tr.y - 7, 1, 7, '#ffd166');
    pen.px(tr.x + 1, tr.y - 7 + wave, 6, 3, palette.accent);
  });

  pen.glow(castleX, castleBase - 16, 26, palette.accent, 0.35);
  pen.bevelBox(castleX - 9, castleBase - 26, 18, 22, palette.accent, '#ffffff', palette.accent2, '#0b0916');
  pen.disc(castleX, castleBase - 64, 5, palette.accent);

  // Variant extras: Tomorrowland monorail track, Fantasyland spinning teacups, or Frozen ice archway
  if (disneyStyle === 'tomorrowland') {
    pen.px(0, plazaY - 52, W, 4, '#38bdf8');
    const mx = ((t * 68) % (W + 120)) - 60;
    pen.bevelBox(mx, plazaY - 60, 76, 8, '#f8fafc', '#ffffff', '#0284c7', '#090910');
    pen.px(mx + 6, plazaY - 58, 64, 3, '#38bdf8');
  } else if (disneyStyle === 'fantasyland') {
    const tx = cx + 88;
    pen.bevelBox(tx - 24, plazaY - 12, 48, 12, palette.accent2, '#ffffff', gNear);
    for (let c = 0; c < 3; c++) {
      const cx0 = tx + Math.round(Math.sin(t * 2.8 + (c * Math.PI * 2) / 3) * 16);
      pen.bevelBox(cx0 - 6, plazaY - 20, 12, 8, c === 0 ? '#f43f5e' : c === 1 ? '#facc15' : '#38bdf8', '#ffffff', '#090910');
    }
  } else {
    // Main Street USA Victorian Shops Framing Boulevard
    const shops = [
      { x: 0, w: Math.max(46, cx - 105), side: 'L' },
      { x: Math.min(W - 46, cx + 105), w: Math.max(46, W - (cx + 105)), side: 'R' }
    ];
    shops.forEach((sh, si) => {
      pen.bevelBox(sh.x, plazaY - 64, sh.w, 68, gMid, mixHex(gMid, '#ffffff', 0.15), gNear, '#090910');
      for (let ax = sh.x; ax < sh.x + sh.w; ax += 6) {
        pen.px(ax, plazaY - 26, 6, 7, ((ax / 6) | 0) % 2 === 0 ? palette.accent : '#fff5f8');
      }
      for (let wx = sh.x + 8; wx < sh.x + sh.w - 14; wx += 18) {
        pen.drawWindow(wx, plazaY - 52, 11, 14, '#fef3c7', palette.accent, '#ffffff', true);
        pen.glow(wx + 5, plazaY - 45, 10, palette.accent, 0.2);
      }
      const lx = si === 0 ? sh.x + sh.w + 8 : sh.x - 10;
      pen.px(lx, plazaY - 28, 3, 30, '#0b0912');
      pen.glow(lx + 1, plazaY - 32, 14, '#ffd166', 0.34);
      pen.px(lx - 2, plazaY - 34, 7, 6, '#fff8dc');
    });
  }

  // Illuminated Parade Floats + Strolling Guests with Mickey Ears & Balloons
  for (let f = 0; f < 2; f++) {
    const fx = ((t * 24 + f * 190) % (W + 120)) - 60;
    const fy = plazaY + 26 + f * 6;
    pen.glow(fx + 22, fy - 4, 24, palette.accent, 0.26);
    pen.bevelBox(fx, fy - 12, 44, 12, f === 0 ? palette.accent2 : palette.accent, '#ffffff', gNear, '#090910');
    pen.bevelBox(fx + 10, fy - 20, 24, 8, '#fff8eb', '#ffffff', palette.accent2, '#090910');
    pen.disc(fx + 8, fy, 4, '#090910');
    pen.disc(fx + 36, fy, 4, '#090910');
  }

  for (let g = 0; g < 9; g++) {
    const dir = g % 2 === 0 ? 1 : -1;
    const gx = dir > 0
      ? ((t * (10 + (g % 3) * 4) + g * 52) % (W + 40)) - 20
      : W - (((t * (9 + (g % 3) * 3) + g * 48) % (W + 40)) - 20);
    const gy = plazaY + 12 + (g % 4) * 14;
    pen.drawPerson(gx, gy, {
      dir, walkPhase: t * 8 + g,
      shirt: SHIRTS[g % SHIRTS.length], pants: PANTS[g % PANTS.length],
      hair: HAIRS[g % HAIRS.length], skin: SKINS[g % SKINS.length],
      hat: g % 3 === 0 ? '#090910' : null
    });
    if (g % 3 === 0) {
      pen.px(gx - 3, gy - 19, 2, 2, '#090910');
      pen.px(gx + 1, gy - 19, 2, 2, '#090910');
    }
    if (g % 2 === 1) {
      const sway = Math.round(Math.sin(t * 3 + g) * 2);
      pen.px(gx + 4, gy - 26, 1, 14, '#e2e8f0');
      pen.disc(gx + 4 + sway, gy - 28, 4, g % 4 === 1 ? palette.accent : palette.accent2);
    }
  }
}

export { renderStadiumInterior } from './stadiumPlay.js';
