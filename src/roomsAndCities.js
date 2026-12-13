import { mixHex, rgba, hash } from './pixelHelpers.js';
import { tryExtraRoom, tryExtraCity, tryExtraFair } from './extraPlaces.js';

export function renderRoomScene(pen, theme, W, H, t) {
  if (tryExtraRoom(pen, theme, W, H, t)) return;
  const layout = theme.roomLayout;
  const cx = Math.floor(W / 2);
  const fy = Math.floor(H * 0.68);
  const { palette } = theme;
  const [gFar, gMid, gNear] = palette.ground;

  switch (layout) {
    case 'room_library': {
      pen.px(0, 0, W, fy, '#241715');
      pen.px(0, fy, W, H - fy, '#3b241c');
      // Tall gothic arched window center
      pen.bevelBox(cx - 42, 16, 84, fy - 24, palette.sky[1], '#d4a373', '#090910', '#090910');
      pen.px(cx - 1, 16, 2, fy - 24, '#d4a373');
      pen.px(cx - 42, 54, 84, 2, '#d4a373');
      // Bookcases left & right + rolling ladder
      [12, W - 92].forEach((bx) => {
        pen.bevelBox(bx, 18, 80, fy - 18, '#3f2318', '#9c6644', '#1a0e09', '#090910');
        for (let y = 34; y < fy - 8; y += 18) {
          pen.px(bx + 3, y, 74, 2, '#7f4f24');
          for (let x = bx + 5; x < bx + 74; x += 6) {
            const bh = 9 + Math.floor(hash(x + y) * 6);
            pen.px(x, y - bh, 4, bh, (x + y) % 3 === 0 ? palette.accent : palette.accent2);
          }
        }
      });
      // Center banker's desk + green lamp + reader
      pen.bevelBox(cx - 38, fy - 18, 76, 20, '#582f0e', '#bc6c25', '#2b1608', '#090910');
      pen.glow(cx - 18, fy - 30, 18, '#4ade80', 0.25);
      pen.bevelBox(cx - 24, fy - 32, 12, 6, '#16a34a', '#86efac', '#14532d');
      pen.px(cx - 19, fy - 26, 2, 8, '#d4a373');
      pen.drawPerson(cx + 10, fy + 2, { dir: -1, sitting: true, cup: true, walkPhase: t * 2, shirt: palette.accent2 });
      break;
    }
    case 'room_vinyl': {
      pen.px(0, 0, W, fy, '#1e1b29');
      pen.px(0, fy, W, H - fy, '#33293a');
      // Wall of colorful album sleeves
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 7; col++) {
          const ax = cx - 126 + col * 38;
          const ay = 18 + row * 28;
          const c1 = (row + col) % 2 === 0 ? palette.accent : palette.accent2;
          pen.bevelBox(ax, ay, 24, 24, c1, '#ffffff', gNear, '#090910');
          pen.disc(ax + 12, ay + 12, 5, '#090910');
        }
      }
      // Record crates on floor + listening booth turntable!
      [-86, -26, 34].forEach((dx) => {
        pen.bevelBox(cx + dx, fy - 12, 46, 18, '#8d5524', '#d4a373', '#4a2c18', '#090910');
        for (let r = cx + dx + 4; r < cx + dx + 42; r += 4) pen.px(r, fy - 16, 2, 5, '#f8fafc');
      });
      // Spinning turntable & customer browsing
      pen.bevelBox(cx + 96, fy - 24, 34, 24, '#475569', '#94a3b8', '#0f172a', '#090910');
      pen.disc(cx + 113, fy - 26, 8, '#090910');
      pen.px(cx + 113 + Math.round(Math.cos(t * 6) * 5), fy - 26 + Math.round(Math.sin(t * 6) * 2), 2, 2, palette.accent);
      pen.drawPerson(cx - 56, fy + 6, { dir: 1, walkPhase: t * 3, shirt: palette.accent });
      break;
    }
    case 'room_greenhouse': {
      // Curved conservatory glass roof ribs + stone center path + stepped potting benches
      pen.px(0, 0, W, fy, palette.sky[1]);
      for (let x = 20; x < W; x += 48) pen.px(x, 0, 2, fy, '#1e293b');
      pen.px(0, 32, W, 2, '#1e293b');
      pen.px(0, fy, W, H - fy, '#334155');
      // Center stone path
      for (let r = 0; r < 6; r++) {
        const y = fy + r * 11;
        const w = 44 + r * 14;
        pen.bevelBox(cx - w / 2, y, w, 9, '#94a3b8', '#e2e8f0', '#475569');
      }
      // Potting benches & lush trees left & right
      pen.bevelBox(12, fy - 20, cx - 54, 20, '#78350f', '#b45309', '#451a03');
      pen.bevelBox(cx + 42, fy - 20, W - cx - 54, 20, '#78350f', '#b45309', '#451a03');
      [34, 72, W - 72, W - 34].forEach((tx, ti) => {
        pen.drawTree(tx, fy - 18, 34 + (ti % 2) * 8, '#2d6a4f', '#52b788', '#1b4332', '#4a2c18');
      });
      // Hanging ferns + misting water droplets
      [cx - 80, cx, cx + 80].forEach((hx) => {
        pen.px(hx, 0, 1, 24, '#090910');
        pen.disc(hx, 28, 9, '#40916c');
      });
      break;
    }
    case 'room_aquarium': {
      // Underwater Glass Tunnel Arch Framing the Viewer!
      pen.px(0, 0, W, H, palette.sky[0]);
      pen.px(0, 0, W, Math.floor(H * 0.55), palette.sky[2]);
      // Seafloor corals & kelp behind glass
      for (let k = 0; k < 12; k++) {
        const kx = 18 + k * 32;
        for (let y = 0; y < 56; y += 3) {
          pen.px(kx + Math.round(Math.sin(t * 2 + y * 0.1 + k) * 3), fy - y, 3, 3, k % 2 === 0 ? palette.accent : palette.accent2);
        }
      }
      // Swimming sharks/rays & reef fish
      const sx = ((t * 22) % (W + 80)) - 40;
      pen.bevelBox(sx, 54, 28, 7, '#64748b', '#94a3b8', '#334155');
      pen.px(sx + 10, 48, 6, 6, '#64748b'); // dorsal fin!
      // Glass tunnel metal arch ribs & floor walkway
      for (let x = 24; x < W; x += 68) pen.px(x, 0, 3, fy, rgba('#0f172a', 0.45));
      pen.px(0, fy, W, H - fy, '#0f172a');
      pen.bevelBox(cx - 72, fy, 144, H - fy, '#1e293b', '#38bdf8', '#090910');
      // Silhouetted visitors inside tunnel watching fish!
      pen.drawPerson(cx - 24, fy + 16, { dir: 1, walkPhase: t * 2, shirt: '#f8fafc' });
      pen.drawPerson(cx + 28, fy + 22, { dir: -1, walkPhase: t * 2, shirt: palette.accent });
      break;
    }
    case 'room_cinema': {
      // Inside Movie Theater Auditorium: Projector Beam + Big Screen + Rows of Red Velvet Seats!
      pen.px(0, 0, W, H, '#09070f');
      // Big glowing movie screen in center-front
      const sw = 188;
      const sh = 84;
      const sx = cx - sw / 2;
      pen.bevelBox(sx - 6, 16, sw + 12, sh + 10, '#1e1b29', '#475569', '#05050a');
      pen.px(sx, 20, sw, sh, palette.sky[1]);
      // Animated pixel movie playing on screen (spaceship/sunset!)
      const sunX = sx + 94 + Math.round(Math.sin(t * 0.8) * 20);
      pen.disc(sunX, 52, 14, palette.accent);
      pen.px(sx, 68, sw, 36, palette.ground[1]);
      const shipX = sx + ((Math.floor(t * 32)) % (sw - 16));
      pen.px(shipX, 44, 14, 5, '#ffffff');
      // Soft projector light cone from top center
      pen.lightCone(cx, 0, 12, sw, 24, '#fef3c7', 0.14);
      // 3 Rows of Red Velvet Cinema Seats + Seated Audience!
      for (let r = 0; r < 3; r++) {
        const sy = 126 + r * 26;
        for (let x = cx - 140; x < cx + 140; x += 22) {
          pen.bevelBox(x, sy, 18, 16, '#991b1b', '#ef4444', '#450a0a', '#090910');
          if ((x + r) % 3 !== 0) {
            pen.disc(x + 9, sy - 2, 4, HAIRS[(x + r) % HAIRS.length]); // head silhouette
          }
        }
      }
      break;
    }
    case 'room_clockwork': {
      // Giant Rotating Interlocking Brass Gears + Grandfather Clocks!
      pen.px(0, 0, W, fy, '#1f1612');
      pen.px(0, fy, W, H - fy, '#332219');
      const gears = [
        { x: cx - 72, y: 74, r: 34, spd: 0.6, col: '#d97706' },
        { x: cx + 8, y: 66, r: 44, spd: -0.45, col: '#f59e0b' },
        { x: cx + 92, y: 82, r: 28, spd: 0.75, col: '#b45309' }
      ];
      gears.forEach((g) => {
        pen.disc(g.x, g.y, g.r, g.col);
        pen.disc(g.x, g.y, Math.floor(g.r * 0.65), '#1f1612');
        pen.disc(g.x, g.y, 6, '#fef3c7');
        for (let k = 0; k < 12; k++) {
          const a = t * g.spd + (k * Math.PI) / 6;
          pen.px(g.x + Math.round(Math.cos(a) * (g.r + 3)) - 2, g.y + Math.round(Math.sin(a) * (g.r + 3)) - 2, 4, 4, g.col);
          pen.px(g.x + Math.round(Math.cos(a) * (g.r * 0.5)), g.y + Math.round(Math.sin(a) * (g.r * 0.5)), 2, 2, g.col);
        }
      });
      // Workbench + glowing lantern
      pen.bevelBox(cx - 88, fy - 20, 176, 22, '#582f0e', '#bc6c25', '#2b1608', '#090910');
      pen.glow(cx, fy - 28, 18, palette.accent, 0.3);
      pen.px(cx - 3, fy - 30, 6, 10, palette.accent);
      break;
    }
    case 'room_studio': {
      // Slanted Attic Skylight + Wooden Easel + Stacked Canvases + Sleeping Cat!
      pen.px(0, 0, W, fy, '#2d2438');
      pen.px(0, fy, W, H - fy, '#4a3525');
      // Giant angled skylight window
      pen.bevelBox(cx - 88, 12, 118, 64, palette.sky[1], '#e2e8f0', '#090910', '#090910');
      pen.lightCone(cx - 28, 76, 84, 140, fy - 64, '#fef3c7', 0.12);
      // Wooden Artist Easel + Canvas Painting
      const ex = cx + 24;
      pen.px(ex - 14, fy + 4, 3, -58, '#8d5524');
      pen.px(ex + 14, fy + 4, 3, -58, '#8d5524');
      pen.bevelBox(ex - 18, fy - 54, 38, 32, '#fff8eb', '#ffffff', '#cbd5e1', '#090910');
      pen.disc(ex - 2, fy - 42, 7, palette.accent);
      pen.px(ex - 14, fy - 34, 30, 10, palette.accent2);
      // Artist standing & painting!
      pen.drawPerson(ex - 26, fy + 6, { dir: 1, walkPhase: t * 2, shirt: '#f8fafc', hat: '#be123c' });
      break;
    }
    case 'room_florist': {
      // Tiered Wooden Flower Stands + Glass Window + Blooming Bouquets!
      pen.px(0, 0, W, fy, '#1e293b');
      pen.bevelBox(cx - 120, 18, 240, 62, palette.sky[2], '#f8fafc', '#090910', '#090910');
      pen.px(0, fy, W, H - fy, '#475569');
      // 3 Stepped flower display stands
      for (let s = 0; s < 3; s++) {
        const sx = cx - 124 + s * 86;
        pen.bevelBox(sx, fy - 24, 72, 24, '#78350f', '#b45309', '#451a03');
        for (let b = 0; b < 5; b++) {
          const bx = sx + 8 + b * 13;
          pen.px(bx, fy - 34, 4, 10, '#166534');
          pen.disc(bx + 2, fy - 36, 4, b % 2 === 0 ? palette.accent : palette.accent2);
        }
      }
      pen.drawPerson(cx, fy + 8, { dir: 1, walkPhase: t * 3, apron: true, shirt: '#10b981' });
      break;
    }
    case 'room_arcade': {
      // Row of Glowing CRT Arcade Cabinets + Players + Claw Machine!
      pen.px(0, 0, W, fy, '#0d0624');
      pen.px(0, fy, W, H - fy, '#1a0b3b');
      for (let y = fy; y < H; y += 12) pen.px(0, y, W, 1, rgba(palette.accent, 0.25));
      for (let i = 0; i < 5; i++) {
        const ax = cx - 128 + i * 52;
        const col = i % 2 === 0 ? palette.accent : palette.accent2;
        pen.bevelBox(ax, fy - 58, 34, 58, '#1e1b4b', col, '#090910', '#090910');
        pen.glow(ax + 17, fy - 38, 16, col, 0.3);
        pen.px(ax + 5, fy - 46, 24, 16, '#05050a');
        // Animated pixels on each CRT screen!
        pen.px(ax + 8 + (Math.floor(t * 6 + i) % 14), fy - 40, 4, 4, col);
        if (i % 2 === 0) {
          pen.drawPerson(ax + 17, fy + 8, { dir: 1, walkPhase: t * 5 + i, shirt: SHIRTS[i] });
        }
      }
      break;
    }
    case 'room_lofi_bed': {
      // Classic Lo-Fi Bedroom: Bed with Fairy Lights Left, Dual-Monitor Desk Right, Rainy Window Center!
      pen.px(0, 0, W, fy, '#241b35');
      pen.px(0, fy, W, H - fy, '#3b2d4d');
      // Center rainy night window
      pen.bevelBox(cx - 46, 20, 92, 64, palette.sky[0], '#a78bfa', '#090910', '#090910');
      pen.px(cx, 20, 2, 64, '#a78bfa');
      pen.px(cx - 46, 52, 92, 2, '#a78bfa');
      // Bed Left + Fairy Lights string
      pen.bevelBox(cx - 156, fy - 24, 92, 26, palette.accent2, '#ffffff', gNear, '#090910');
      pen.bevelBox(cx - 154, fy - 30, 22, 8, '#ffffff', '#ffffff', '#cbd5e1');
      for (let x = cx - 152; x < cx - 54; x += 12) {
        pen.glow(x, 16, 6, '#fde68a', 0.28);
        pen.px(x, 16, 2, 2, '#fef08a');
      }
      // Glowing Dual-Monitor Desk Right + Person at PC!
      pen.bevelBox(cx + 58, fy - 22, 84, 22, '#475569', '#94a3b8', '#1e293b', '#090910');
      pen.glow(cx + 96, fy - 34, 24, palette.accent, 0.3);
      pen.bevelBox(cx + 72, fy - 44, 26, 18, '#0f172a', palette.accent, '#090910');
      pen.bevelBox(cx + 102, fy - 44, 26, 18, '#0f172a', palette.accent2, '#090910');
      pen.drawPerson(cx + 96, fy + 4, { dir: 1, sitting: true, shirt: '#f43f5e' });
      break;
    }
    case 'room_sleeper_train': {
      // Vintage Sleeper Train Cabin Looking Out Wide Window at Passing Snowy Peaks!
      pen.px(0, 0, W, H, '#3b1f16');
      const wx = cx - 128;
      const wy = 24;
      const ww = 256;
      const wh = 104;
      pen.bevelBox(wx, wy, ww, wh, palette.sky[1], '#d4a373', '#090910', '#090910');
      // Scrolling snowy mountains & pine trees rushing past train window!
      for (let x = 2; x < ww - 2; x += 2) {
        const mx = x + t * 55;
        const mh = Math.floor(32 + Math.sin(mx * 0.03) * 18 + Math.cos(mx * 0.08) * 8);
        pen.px(wx + x, wy + wh - mh - 2, 2, mh, '#334155');
        if (mh > 42) pen.px(wx + x, wy + wh - mh - 2, 2, 4, '#f8fafc');
      }
      for (let p = 0; p < 10; p++) {
        const px0 = wx + ww - (((t * 140 + p * 32) % (ww - 8)) + 4);
        pen.px(px0, wy + wh - 24, 3, 22, '#0f172a');
      }
      // Cozy sleeper berth & folding table with steaming mug
      pen.bevelBox(cx - 32, wy + wh + 6, 64, 10, '#d4a373', '#faedcd', '#7f4f24', '#090910');
      pen.px(cx - 4, wy + wh, 7, 6, '#ffffff');
      pen.glow(cx - 110, wy + 22, 16, '#ffd166', 0.3);
      break;
    }
    case 'room_laundromat': {
      // Late Night Laundromat: Spinning Glowing Washer Portholes + Vending Machine + Reader!
      pen.px(0, 0, W, fy, '#0f172a');
      pen.px(0, fy, W, H - fy, '#334155');
      // Flickering ceiling fluorescent bars
      [cx - 80, cx + 40].forEach((fx) => {
        pen.glow(fx + 20, 14, 28, '#bae6fd', 0.25);
        pen.px(fx, 10, 48, 4, '#e0f2fe');
      });
      // Row of 6 Washing Machines with animated spinning drums!
      for (let i = 0; i < 6; i++) {
        const mx = cx - 134 + i * 36;
        pen.bevelBox(mx, fy - 48, 32, 48, '#cbd5e1', '#ffffff', '#64748b', '#090910');
        pen.disc(mx + 16, fy - 24, 10, '#1e293b');
        const ang = t * (4 + (i % 3));
        pen.disc(mx + 16 + Math.round(Math.cos(ang) * 4), fy - 24 + Math.round(Math.sin(ang) * 4), 4, i % 2 === 0 ? palette.accent : '#38bdf8');
      }
      // Glowing Vending Machine Right + Sitting Patron
      pen.glow(cx + 114, fy - 34, 22, palette.accent2, 0.25);
      pen.bevelBox(cx + 96, fy - 64, 36, 64, palette.accent2, '#ffffff', '#090910', '#090910');
      pen.drawPerson(cx - 32, fy + 10, { dir: 1, sitting: true, cup: true, shirt: palette.accent });
      break;
    }
    case 'room_fireplace': {
      // Warm Brick Hearth + Crackling Fire + Patterned Rug + Snow Outside!
      pen.px(0, 0, W, fy, '#2b1c17');
      pen.px(0, fy, W, H - fy, '#4a2c18');
      // Patterned Persian rug
      pen.bevelBox(cx - 92, fy + 8, 184, 38, '#7f1d1d', palette.accent2, '#450a0a', '#fef3c7');
      // Stone chimney & roaring hearth center
      pen.bevelBox(cx - 36, 12, 72, fy - 12, '#64748b', '#94a3b8', '#334155', '#090910');
      pen.px(cx - 18, fy - 32, 36, 32, '#090910');
      pen.glow(cx, fy - 14, 34, '#fb923c', 0.35);
      for (let f = 0; f < 8; f++) {
        const fh = 8 + Math.floor(hash(f + Math.floor(t * 10)) * 14);
        pen.px(cx - 12 + f * 3, fy - fh, 3, fh, fh > 14 ? '#fef08a' : '#f97316');
      }
      pen.drawWindow(cx - 122, 28, 52, 54, '#d4a373', palette.sky[1], '#ffffff', true);
      pen.drawWindow(cx + 70, 28, 52, 54, '#d4a373', palette.sky[1], '#ffffff', true);
      break;
    }
    case 'room_synth_studio': {
      // Rooftop Analog Synth & Radio Studio: Blinking Modular Racks + Tape Reels + Skyline!
      pen.px(0, 0, W, fy, palette.sky[0]);
      for (let x = 0; x < W; x += 26) {
        const bh = 28 + Math.floor(hash(x * 2.1) * 44);
        pen.px(x, fy - bh, 22, bh, '#0f172a');
        pen.px(x + 5, fy - bh + 6, 3, 4, palette.accent);
      }
      pen.px(0, fy, W, H - fy, '#1e1b29');
      // Synth rack desk + blinking patch matrix + spinning tape reels
      pen.bevelBox(cx - 108, fy - 36, 216, 36, '#1e293b', '#475569', '#090910', '#090910');
      for (let k = 0; k < 14; k++) {
        const on = Math.sin(t * 8 + k * 1.4) > 0;
        pen.px(cx - 96 + k * 10, fy - 28, 4, 4, on ? palette.accent : palette.accent2);
      }
      // Spinning reel-to-reel tape machine
      pen.bevelBox(cx + 52, fy - 62, 40, 28, '#334155', '#94a3b8', '#090910');
      pen.disc(cx + 64, fy - 50, 7, '#f8fafc');
      pen.disc(cx + 80, fy - 50, 7, '#f8fafc');
      pen.px(cx + 64 + Math.round(Math.cos(t * 5) * 4), fy - 50 + Math.round(Math.sin(t * 5) * 4), 2, 2, '#090910');
      pen.drawPerson(cx - 14, fy + 8, { dir: 1, sitting: true, shirt: palette.accent });
      break;
    }
    case 'room_observatory':
    default: {
      // Domed Observatory Interior + Open Sky Slit + Giant Brass Telescope!
      pen.px(0, 0, W, H, '#0f172a');
      // Open dome slit showing starry night
      pen.px(cx - 46, 0, 92, fy, palette.sky[0]);
      for (let s = 0; s < 24; s++) {
        pen.px(cx - 42 + Math.floor(hash(s * 5.1) * 84), Math.floor(hash(s * 9.7) * (fy - 20)), 1, 1, '#ffffff');
      }
      // Giant Brass Telescope Aimed at Slit
      pen.px(cx - 6, fy - 42, 12, 42, '#475569');
      for (let d = 0; d < 68; d++) {
        pen.px(cx - 20 + Math.floor(d * 0.7), fy - 34 - Math.floor(d * 0.75), 9, 9, '#d97706');
      }
      pen.px(0, fy, W, H - fy, '#1e293b');
      pen.drawPerson(cx - 28, fy + 6, { dir: 1, shirt: '#f8fafc' });
      break;
    }
  }
}

export function renderCityScene(pen, theme, W, H, t) {
  if (tryExtraCity(pen, theme, W, H, t)) return;
  const layout = theme.cityLayout;
  const cx = Math.floor(W / 2);
  const hy = Math.floor(H * 0.66);
  const { palette } = theme;
  const [gFar, gMid, gNear] = palette.ground;
  const horizonSky = palette.sky[palette.sky.length - 1];
  const farHaze = mixHex(horizonSky, gFar, 0.42);

  switch (layout) {
    case 'city_venice': {
      // Grand Canal Palazzos + Rialto Stone Arch Bridge + Mooring Poles + Gondolas!
      let vx = 0;
      let idx = 0;
      while (vx < W) {
        const hw = 28 + Math.floor(hash(idx * 5.2) * 18);
        const hh = 44 + Math.floor(hash(idx * 9.1) * 34);
        pen.bevelBox(vx, hy - hh, hw - 2, hh, idx % 2 === 0 ? gMid : gFar, '#ffffff', gNear, '#090910');
        for (let wy = hy - hh + 8; wy < hy - 8; wy += 12) pen.drawWindow(vx + 6, wy, 6, 8, gNear, palette.accent, '#ffffff', false);
        vx += hw;
        idx++;
      }
      for (let dx = -36; dx <= 36; dx++) {
        const arch = Math.floor(Math.cos((dx / 36) * (Math.PI / 2)) * 16);
        pen.px(cx + dx, hy - arch - 7, 1, 7, '#e2e8f0');
      }
      // Striped mooring poles in water
      [cx - 88, cx + 92].forEach((px0) => {
        pen.px(px0, hy + 10, 4, 28, '#dc2626');
        pen.px(px0, hy + 16, 4, 5, '#ffffff');
      });
      break;
    }
    case 'city_paris': {
      // Twinkling Eiffel Tower + Seine Stone Embankment + Bookstalls + Couples!
      const ex = cx + 64;
      for (let y = 0; y < 106; y++) {
        const half = Math.max(1, Math.floor(Math.pow(y / 106, 1.75) * 26));
        pen.px(ex - half, hy - 106 + y, half * 2, 1, gFar);
      }
      pen.px(ex - 7, hy - 24, 14, 24, horizonSky);
      // Eiffel sparkle lights
      for (let s = 0; s < 14; s++) {
        if (Math.sin(t * 7 + s * 2) > 0.6) {
          pen.px(ex - 6 + (s % 5) * 3, hy - 94 + s * 6, 2, 2, '#fef08a');
        }
      }
      // Seine stone walkway & green bouquiniste bookstalls left
      pen.bevelBox(0, hy - 12, cx + 14, 14, '#64748b', '#94a3b8', '#334155');
      pen.bevelBox(cx - 118, hy - 26, 36, 14, '#166534', '#4ade80', '#052e16');
      pen.drawPerson(cx - 42, hy - 12, { dir: 1, walkPhase: t * 3, shirt: palette.accent });
      pen.drawPerson(cx - 28, hy - 12, { dir: -1, walkPhase: t * 3, shirt: '#f8fafc' });
      break;
    }
    case 'city_shibuya': {
      // Tokyo Shibuya Scramble Crossing: Giant Video Screens + Diagonal Crosswalk + Crowds!
      const sy = Math.floor(H * 0.62);
      [-118, -32, 54].forEach((dx, i) => {
        pen.bevelBox(cx + dx, 14, 72, sy - 14, '#1e1b29', '#475569', '#090910', '#090910');
        pen.glow(cx + dx + 36, 44, 26, i % 2 === 0 ? palette.accent : palette.accent2, 0.3);
        pen.px(cx + dx + 8, 26, 56, 32, i % 2 === 0 ? palette.accent : palette.accent2);
      });
      pen.px(0, sy, W, H - sy, '#1e293b');
      // Crisp white zebra crosswalk stripes
      for (let z = -120; z <= 120; z += 18) {
        pen.px(cx + z, sy + 14, 10, 4, '#f8fafc');
        pen.px(cx + z + 6, sy + 34, 10, 4, '#f8fafc');
      }
      // Multi-directional crossing pedestrians!
      for (let p = 0; p < 10; p++) {
        const dir = p % 2 === 0 ? 1 : -1;
        const px0 = dir > 0 ? ((t * 16 + p * 42) % (W + 30)) - 15 : W - (((t * 15 + p * 38) % (W + 30)) - 15);
        pen.drawPerson(px0, sy + 16 + (p % 4) * 10, { dir, walkPhase: t * 9 + p, shirt: SHIRTS[p % SHIRTS.length] });
      }
      break;
    }
    case 'city_kyoto': {
      // Narrow Sloping Stone Alley Ascending to Lit 5-Tier Yasaka Pagoda + Hanging Lanterns!
      const tx = cx + 18;
      for (let tier = 0; tier < 5; tier++) {
        const w = 48 - tier * 7;
        const y0 = hy - 18 - tier * 15;
        pen.bevelBox(tx - w / 2, y0, w, 12, gMid, palette.accent, gNear, '#090910');
        pen.px(tx - w / 2 - 4, y0 - 2, w + 8, 3, gNear);
      }
      // Left & right traditional wooden machiya townhouses framing narrow alley
      pen.bevelBox(0, 26, cx - 44, H - 26, '#2b1b14', '#7f4f24', '#090910');
      pen.bevelBox(cx + 68, 26, W - cx - 68, H - 26, '#2b1b14', '#7f4f24', '#090910');
      pen.px(cx - 44, hy, 112, H - hy, '#475569');
      [cx - 38, cx + 62].forEach((lx) => {
        pen.glow(lx, 74, 14, '#ff4d6d', 0.35);
        pen.px(lx - 4, 68, 8, 12, '#ff4d6d');
      });
      break;
    }
    case 'city_london': {
      // Tower Bridge Twin Gothic Towers + Suspension Chains + Red Double-Decker Bus!
      const by = hy - 14;
      [cx - 64, cx + 48].forEach((tx) => {
        pen.bevelBox(tx, by - 68, 20, 82, '#94a3b8', '#f8fafc', '#475569', '#090910');
        pen.px(tx + 4, by - 82, 12, 14, '#3b82f6');
      });
      // High walkway & road deck
      pen.px(cx - 44, by - 52, 92, 6, '#64748b');
      pen.bevelBox(0, by, W, 8, '#334155', '#94a3b8', '#090910');
      // Red London Double-Decker Bus crossing bridge!
      const busX = ((t * 32) % (W + 60)) - 30;
      pen.bevelBox(busX, by - 16, 28, 16, '#dc2626', '#f87171', '#7f1d1d', '#090910');
      pen.px(busX + 3, by - 13, 22, 4, '#fef3c7');
      pen.px(busX + 3, by - 7, 22, 4, '#fef3c7');
      break;
    }
    case 'city_nyc': {
      // Distant Manhattan / Empire State Skyline + Foreground Brooklyn Bridge Cables!
      for (let x = 0; x < W; x += 18) {
        const bh = 28 + Math.floor(hash(x * 4.3) * 58);
        pen.px(x, hy - bh, 15, bh, farHaze);
        pen.px(x + 4, hy - bh + 5, 2, 3, palette.accent);
      }
      // Empire State Spire center-right
      pen.bevelBox(cx + 46, hy - 86, 20, 86, gFar, palette.accent, gNear);
      pen.px(cx + 55, hy - 106, 2, 20, '#f8fafc');
      // Foreground Brooklyn Bridge Stone Gothic Arch Tower Left
      pen.bevelBox(cx - 118, hy - 78, 34, 92, '#64748b', '#cbd5e1', '#334155', '#090910');
      pen.px(0, hy, W, 10, '#1e293b');
      for (let d = 0; d < 140; d += 3) {
        pen.px(cx - 84 + d, hy - 74 + Math.floor(d * 0.45), 2, 1, '#94a3b8');
      }
      break;
    }
    case 'city_santorini': {
      // Cascading Whitewashed Cliffside Houses + Iconic Blue Domes + Sunset Sea!
      for (let step = 0; step < 5; step++) {
        const bx = cx - 140 + step * 44;
        const by = hy - 58 + step * 10;
        pen.bevelBox(bx, by, 42, 48, '#f8fafc', '#ffffff', '#cbd5e1', '#94a3b8');
        if (step === 1 || step === 3) {
          pen.disc(bx + 21, by, 14, '#0284c7'); // iconic blue dome!
        }
        pen.px(bx + 14, by + 16, 8, 10, '#0284c7');
      }
      break;
    }
    case 'city_seoul': {
      // Namsan Mountain + Glowing N Seoul Tower + Curved Hanok Tiled Roofs Foreground!
      for (let x = 0; x < W; x++) {
        const h = Math.floor(24 + Math.sin(x * 0.02) * 14);
        pen.px(x, hy - h, 1, h, farHaze);
      }
      // N Seoul Tower on hill peak
      pen.px(cx + 38, hy - 96, 4, 62, '#e2e8f0');
      pen.bevelBox(cx + 30, hy - 78, 20, 10, palette.accent, '#ffffff', palette.accent2);
      pen.glow(cx + 40, hy - 74, 18, palette.accent, 0.35);
      // Traditional Hanok Curved Roofs in Foreground
      [-120, -40, 60].forEach((dx) => {
        pen.bevelBox(cx + dx, hy - 22, 64, 22, '#f1f5f9', '#ffffff', '#64748b');
        pen.bevelBox(cx + dx - 6, hy - 30, 76, 9, '#1e293b', '#475569', '#090910');
      });
      break;
    }
    case 'city_amsterdam': {
      // Narrow Stepped-Gable Dutch Canal Houses + Brick Bridge + Parked Bicycles!
      let ax = cx - 150;
      for (let i = 0; i < 8; i++) {
        const hw = 34;
        const hh = 56 + (i % 3) * 12;
        const col = i % 2 === 0 ? '#7f1d1d' : '#1e293b';
        pen.bevelBox(ax, hy - hh, hw, hh, col, '#f8fafc', '#090910', '#090910');
        pen.px(ax + 6, hy - hh - 6, hw - 12, 6, col); // stepped gable
        for (let wy = hy - hh + 8; wy < hy - 10; wy += 14) pen.drawWindow(ax + 8, wy, 7, 9, '#f8fafc', palette.accent, '#ffffff', false);
        ax += hw + 2;
      }
      pen.px(0, hy - 6, W, 6, '#78350f');
      // Bicycle silhouettes on bridge railing!
      [cx - 32, cx + 44].forEach((bx) => {
        pen.disc(bx, hy - 10, 4, '#090910');
        pen.disc(bx + 10, hy - 10, 4, '#090910');
        pen.px(bx, hy - 12, 10, 2, palette.accent);
      });
      break;
    }
    case 'city_hongkong': {
      // Vertical Neon Kanji Signs + Futuristic Skyline + Red-Sailed Junk Boat!
      for (let x = 0; x < W; x += 24) {
        const bh = 42 + Math.floor(hash(x * 3.3) * 56);
        pen.bevelBox(x, hy - bh, 21, bh, gMid, palette.accent, gNear);
      }
      [-110, -48, 36, 98].forEach((dx, i) => {
        const col = i % 2 === 0 ? palette.accent : palette.accent2;
        pen.glow(cx + dx, 58, 18, col, 0.3);
        pen.bevelBox(cx + dx - 6, 34, 12, 44, '#090910', col, col);
        pen.px(cx + dx - 3, 40, 6, 30, col);
      });
      // Red-sailed junk boat crossing harbor
      const jx = ((t * 16) % (W + 60)) - 30;
      pen.px(jx, hy - 3, 24, 5, '#451a03');
      pen.px(jx + 4, hy - 22, 9, 18, '#dc2626');
      pen.px(jx + 14, hy - 18, 7, 14, '#b91c1c');
      break;
    }
    case 'city_prague': {
      // Gothic Twin Spires of Tyn Church + Ornate Golden Astronomical Clock!
      [cx - 54, cx + 22].forEach((sx) => {
        pen.bevelBox(sx, hy - 64, 22, 64, '#d6ccc2', '#ffffff', '#64748b', '#090910');
        for (let r = 0; r < 26; r++) {
          const rw = Math.max(2, Math.floor((r / 26) * 20));
          pen.px(sx + 11 - Math.floor(rw / 2), hy - 90 + r, rw, 1, '#1e293b');
        }
      });
      // Ornate Astronomical Clock Tower Center!
      pen.bevelBox(cx - 24, hy - 78, 44, 78, '#9c6644', '#faedcd', '#582f0e', '#090910');
      pen.glow(cx - 2, hy - 48, 16, '#fbbf24', 0.3);
      pen.disc(cx - 2, hy - 48, 13, '#1e3a8a');
      pen.disc(cx - 2, hy - 48, 7, '#f59e0b');
      pen.px(0, hy, W, H - hy, '#475569');
      break;
    }
    case 'city_cairo': {
      // Three Great Pyramids + Sphinx + Camel Caravan Across Golden Dunes!
      [
        { x: cx - 78, h: 68 },
        { x: cx + 10, h: 82 },
        { x: cx + 92, h: 52 }
      ].forEach((py) => {
        for (let r = 0; r < py.h; r++) {
          const hw = Math.floor((r / py.h) * py.h);
          pen.px(py.x - hw, hy - py.h + r, hw, 1, '#d97706');
          pen.px(py.x, hy - py.h + r, hw, 1, '#92400e');
        }
      });
      pen.px(0, hy, W, H - hy, '#b45309');
      // Camel caravan silhouette
      for (let c = 0; c < 3; c++) {
        const kx = ((t * 10 + c * 32) % (W + 40)) - 20;
        pen.px(kx, hy + 10, 10, 6, '#2b1608');
        pen.disc(kx + 4, hy + 9, 3, '#2b1608');
        pen.px(kx + 9, hy + 4, 3, 7, '#2b1608');
      }
      break;
    }
    case 'city_sf': {
      // Golden Gate Red Suspension Bridge in Bay Fog + Steep Hill Cable Car Left!
      [cx + 12, cx + 106].forEach((tx) => {
        pen.bevelBox(tx, hy - 74, 8, 74, '#dc2626', '#f87171', '#7f1d1d');
      });
      pen.px(cx - 30, hy - 20, W - cx + 30, 4, '#dc2626');
      for (let dx = 0; dx < 94; dx += 3) {
        const sag = Math.floor(Math.sin((dx / 94) * Math.PI) * 34);
        pen.px(cx + 16 + dx, hy - 72 + sag, 2, 2, '#ef4444');
      }
      // Steep hill & San Francisco Cable Car Left!
      for (let x = 0; x < cx; x++) {
        const slope = Math.floor(((cx - x) / cx) * 44);
        pen.px(x, hy - slope, 1, slope + 40, gMid);
      }
      const ccY = hy - 28 + Math.round(Math.sin(t * 0.8) * 14);
      const ccX = cx - 48 - Math.round((hy - ccY) * 2);
      pen.bevelBox(ccX, ccY - 14, 28, 14, '#b91c1c', '#fef3c7', '#450a0a', '#090910');
      break;
    }
    case 'city_sydney': {
      // Iconic White Interlocking Opera House Shells + Harbor Ferry!
      [cx - 72, cx - 22, cx + 28].forEach((ox, i) => {
        const h = 36 + (i === 1 ? 14 : 0);
        for (let r = 0; r < h; r++) {
          const w = Math.floor((r / h) * 44);
          pen.px(ox, hy - h + r, w, 1, '#f8fafc');
        }
      });
      const fx = ((t * 14) % (W + 60)) - 30;
      pen.bevelBox(fx, hy + 14, 26, 6, '#15803d', '#facc15', '#052e16');
      break;
    }
    case 'city_marrakech': {
      // Moorish Horseshoe Arches + Glowing Pierced-Brass Star Lanterns + Spice Stalls!
      pen.px(0, 0, W, hy, '#7c2d12');
      for (let x = 24; x < W - 24; x += 64) {
        pen.bevelBox(x, 12, 52, hy - 12, '#9a3412', '#fdba74', '#431407');
        pen.disc(x + 26, 40, 18, palette.sky[0]);
        pen.glow(x + 26, 36, 12, '#fbbf24', 0.35);
        pen.px(x + 24, 30, 4, 8, '#fde68a');
      }
      pen.px(0, hy, W, H - hy, '#431407');
      break;
    }
    case 'city_reykjavik': {
      // Stepped Basalt Hallgrimskirkja Church + Colorful Harbor Cottages + Dancing Aurora!
      for (let x = 0; x < W; x += 3) {
        const wy = Math.floor(24 + Math.sin(x * 0.03 + t * 1.4) * 10);
        pen.px(x, wy, 3, 18, rgba('#34d399', 0.38));
      }
      // Stepped basalt tower center
      for (let s = 0; s < 5; s++) {
        const sh = 66 - s * 10;
        pen.bevelBox(cx - 28 + s * 5, hy - sh, 56 - s * 10, sh, '#cbd5e1', '#ffffff', '#64748b');
      }
      [cx - 110, cx - 72, cx + 68, cx + 104].forEach((hx, i) => {
        pen.bevelBox(hx, hy - 22, 28, 22, SHIRTS[i], '#ffffff', '#090910');
      });
      break;
    }
    case 'city_singapore': {
      // Glowing Futuristic Vertical Supertrees + Aerial Skyway + Lush Bay!
      [cx - 92, cx, cx + 92].forEach((tx, i) => {
        pen.bevelBox(tx - 5, hy - 74, 10, 74, '#3b0764', '#c084fc', '#090910');
        pen.glow(tx, hy - 74, 24, i === 1 ? '#22d3ee' : '#e879f9', 0.34);
        pen.px(tx - 24, hy - 76, 48, 5, i === 1 ? '#22d3ee' : '#e879f9');
      });
      pen.px(cx - 92, hy - 44, 184, 3, '#f8fafc'); // OCBC Skyway!
      break;
    }
    case 'city_rio':
    default: {
      // Dramatic Sugarloaf Peak + Cable Car + Illuminated Hilltop Statue + Curving Beach!
      for (let x = 0; x < W; x++) {
        const m1 = Math.floor(42 + Math.sin(x * 0.025) * 28);
        pen.px(x, hy - m1, 1, m1, farHaze);
      }
      // Illuminated hilltop statue
      pen.glow(cx - 48, hy - 76, 16, '#fef3c7', 0.35);
      pen.px(cx - 50, hy - 82, 4, 14, '#f8fafc');
      pen.px(cx - 58, hy - 78, 20, 3, '#f8fafc');
      // Sugarloaf cable car gliding across bay!
      const cProg = (Math.sin(t * 0.5) + 1) * 0.5;
      const ccx = cx + 10 + cProg * 76;
      const ccy = hy - 54 + cProg * 18;
      pen.px(cx + 10, hy - 54, 76, 1, '#94a3b8');
      pen.bevelBox(ccx, ccy, 10, 7, palette.accent, '#ffffff', '#090910');
      break;
    }
  }
}

export function renderFairExtra(pen, theme, W, H, t) {
  if (tryExtraFair(pen, theme, W, H, t)) return;
  const layout = theme.fairLayout;
  const cx = Math.floor(W / 2);
  const fy = Math.floor(H * 0.7);
  const { palette } = theme;

  if (layout === 'fair_circus_inside') {
    // Inside Big Top Circus Tent: Striped Canopy + Spotlight Ring + Acrobats & Jugglers!
    for (let x = 0; x < W; x += 18) {
      pen.px(x, 0, 18, fy, ((x / 18) | 0) % 2 === 0 ? '#991b1b' : '#fef3c7');
    }
    pen.px(0, fy, W, H - fy, '#7c2d12');
    pen.bevelBox(cx - 94, fy - 8, 188, 18, '#b45309', '#facc15', '#451a03'); // center ring!
    pen.lightCone(cx, 0, 18, 130, fy + 8, '#fef08a', 0.18);
    // Trapeze acrobat swinging high!
    const swing = Math.sin(t * 2.5) * 48;
    pen.px(cx + swing, 0, 1, 56, '#f8fafc');
    pen.drawPerson(cx + swing, 68, { dir: swing > 0 ? 1 : -1, shirt: '#f43f5e' });
    // Ringmaster & Juggler inside ring
    pen.drawPerson(cx - 24, fy + 4, { dir: 1, walkPhase: t * 4, shirt: '#dc2626', hat: '#090910' });
    pen.drawPerson(cx + 28, fy + 4, { dir: -1, walkPhase: t * 8, shirt: '#38bdf8' });
  } else if (layout === 'fair_haunted_hall') {
    // Inside Haunted Mansion Grand Hall: Floating Candles + Glowing Portraits + Ghostly Mist!
    pen.px(0, 0, W, fy, '#140f24');
    pen.px(0, fy, W, H - fy, '#241b38');
    // Grand staircase center + glowing moonlit tall window
    pen.drawWindow(cx - 28, 18, 56, 76, '#64748b', palette.sky[1], '#ffffff', true);
    for (let s = 0; s < 5; s++) pen.bevelBox(cx - 32 - s * 6, fy - 24 + s * 5, 64 + s * 12, 5, '#4c1d95', '#a78bfa', '#090910');
    // Floating haunted candles!
    for (let c = 0; c < 8; c++) {
      const lx = cx - 120 + c * 34;
      const ly = 36 + Math.round(Math.sin(t * 2.2 + c) * 8);
      pen.glow(lx, ly, 10, '#fde047', 0.3);
      pen.px(lx - 1, ly, 3, 7, '#fef9c3');
      pen.px(lx, ly - 3, 2, 3, '#f97316');
    }
  } else if (layout === 'fair_bumper_cars') {
    // Neon Bumper Cars Pavilion: Grid Ceiling Sparks + 6 Bumper Cars Colliding!
    pen.px(0, 0, W, fy - 20, '#090910');
    pen.px(0, 18, W, 3, '#38bdf8'); // conductive spark ceiling
    pen.bevelBox(0, fy - 20, W, H - fy + 20, '#1e293b', '#f43f5e', '#0f172a');
    for (let c = 0; c < 5; c++) {
      const bx = cx + Math.sin(t * (1.4 + c * 0.3) + c * 2) * 110;
      const by = fy - 4 + Math.cos(t * (1.8 + c * 0.2) + c) * 20;
      pen.px(bx, 18, 1, by - 26, '#94a3b8'); // spark pole
      pen.bevelBox(bx - 10, by - 8, 20, 9, SHIRTS[c], '#ffffff', '#090910', '#090910');
      pen.disc(bx, by - 11, 3, SKINS[c % SKINS.length]);
    }
  } else if (layout === 'fair_waterpark') {
    // Tropical Waterpark Lagoon: Curving Waterslide + Splash Pool + Lazy River Tubes!
    pen.px(0, 0, W, fy - 14, palette.sky[1]);
    // Giant curving waterslide left
    for (let r = 0; r < 68; r++) {
      pen.px(cx - 120 + r * 1.4, fy - 72 + Math.floor(Math.pow(r / 68, 1.6) * 64), 12, 5, '#0284c7');
    }
    pen.px(0, fy - 14, W, H - fy + 14, '#0ea5e9');
    // Floating colorful tubes with guests
    [cx - 48, cx + 22, cx + 88].forEach((tx, i) => {
      const rx = tx + Math.round(Math.sin(t * 1.5 + i) * 14);
      const ry = fy + 14 + i * 10;
      pen.disc(rx, ry, 7, SHIRTS[i]);
      pen.disc(rx, ry - 4, 3, SKINS[i]);
    });
  }
}

const SHIRTS = ['#e63946', '#457b9d', '#e9c46a', '#2a9d8f', '#f4a261', '#9b5de5', '#f15bb5'];
const HAIRS = ['#1b1412', '#4a2c18', '#8d5524', '#d4a373', '#2b2d42', '#6d2e46'];
const SKINS = ['#f5cfa0', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
