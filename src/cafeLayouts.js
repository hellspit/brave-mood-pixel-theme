import { mixHex, rgba, hash } from './pixelHelpers.js';

const SHIRTS = ['#e63946', '#457b9d', '#e9c46a', '#2a9d8f', '#f4a261', '#9b5de5', '#f15bb5'];
const PANTS = ['#1d3557', '#2b2d42', '#3d405b', '#264653', '#4a4e69'];
const HAIRS = ['#1b1412', '#4a2c18', '#8d5524', '#d4a373', '#2b2d42', '#6d2e46'];
const SKINS = ['#f5cfa0', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];

function getLayoutConfig(style, W, H) {
  const cx = Math.floor(W / 2);
  const fy = Math.floor(H * 0.62);

  switch (style) {
    case 'kissaten_rightbar':
      return {
        floorY: fy, doorX: cx - 146, counterX: cx + 102,
        tables: [
          { x: cx - 82, y: fy + 24 },
          { x: cx - 22, y: fy + 24 },
          { x: cx - 54, y: fy + 54 },
          { x: cx + 14, y: fy + 50 }
        ]
      };
    case 'parisian_terrace':
      return {
        floorY: fy + 4, doorX: cx + 16, counterX: cx + 114,
        tables: [
          { x: cx - 122, y: fy + 26 },
          { x: cx - 54, y: fy + 28 },
          { x: cx - 88, y: fy + 56 },
          { x: cx + 62, y: fy + 44 }
        ]
      };
    case 'vienna_island':
      return {
        floorY: fy, doorX: cx + 148, counterX: cx,
        tables: [
          { x: cx - 108, y: fy + 26 },
          { x: cx - 72, y: fy + 54 },
          { x: cx + 76, y: fy + 26 },
          { x: cx + 106, y: fy + 54 }
        ]
      };
    case 'nordic_communal':
      return {
        floorY: fy, doorX: cx - 146, counterX: cx + 108,
        tables: [
          { x: cx - 36, y: fy + 34 },
          { x: cx + 24, y: fy + 34 },
          { x: cx - 6, y: fy + 56 },
          { x: cx + 52, y: fy + 56 }
        ]
      };
    case 'catcafe_tatami':
      return {
        floorY: fy, doorX: cx + 146, counterX: cx - 112,
        tables: [
          { x: cx - 44, y: fy + 30 },
          { x: cx + 52, y: fy + 28 },
          { x: cx - 12, y: fy + 58 },
          { x: cx + 82, y: fy + 56 }
        ]
      };
    case 'jazz_stage':
      return {
        floorY: fy, doorX: cx + 148, counterX: cx + 98,
        tables: [
          { x: cx - 20, y: fy + 28 },
          { x: cx + 36, y: fy + 28 },
          { x: cx - 44, y: fy + 56 },
          { x: cx + 20, y: fy + 56 }
        ]
      };
    case 'mezzanine_bakery':
      return {
        floorY: fy + 4, doorX: cx + 148, counterX: cx - 10,
        tables: [
          { x: cx - 118, y: fy + 32 },
          { x: cx - 68, y: fy + 54 },
          { x: cx + 68, y: fy + 30 },
          { x: cx + 98, y: fy + 54 }
        ]
      };
    case 'glasshouse_atrium':
      return {
        floorY: fy, doorX: cx - 146, counterX: cx - 94,
        tables: [
          { x: cx - 28, y: fy + 30 },
          { x: cx + 56, y: fy + 28 },
          { x: cx + 14, y: fy + 58 },
          { x: cx + 96, y: fy + 54 }
        ]
      };
    case 'matcha_zen':
      return {
        floorY: fy + 2, doorX: cx - 146, counterX: cx - 96,
        tables: [
          { x: cx - 34, y: fy + 28 },
          { x: cx + 24, y: fy + 28 },
          { x: cx - 8, y: fy + 56 },
          { x: cx + 48, y: fy + 56 }
        ]
      };
    case 'rooftop_bistro':
      return {
        floorY: fy + 4, doorX: cx - 146, counterX: cx - 96,
        tables: [
          { x: cx - 22, y: fy + 28 },
          { x: cx + 44, y: fy + 26 },
          { x: cx + 10, y: fy + 54 },
          { x: cx + 88, y: fy + 50 }
        ]
      };
    case 'alpine_chalet':
      return {
        floorY: fy, doorX: cx + 148, counterX: cx - 106,
        tables: [
          { x: cx - 42, y: fy + 34 },
          { x: cx + 42, y: fy + 34 },
          { x: cx - 10, y: fy + 58 },
          { x: cx + 78, y: fy + 56 }
        ]
      };
    case 'bookshop_lounge':
      return {
        floorY: fy, doorX: cx - 146, counterX: cx + 106,
        tables: [
          { x: cx - 86, y: fy + 30 },
          { x: cx - 28, y: fy + 30 },
          { x: cx - 58, y: fy + 56 },
          { x: cx + 24, y: fy + 52 }
        ]
      };
    case 'sakura_courtyard':
      return {
        floorY: fy + 2, doorX: cx + 148, counterX: cx - 108,
        tables: [
          { x: cx - 52, y: fy + 30 },
          { x: cx + 52, y: fy + 30 },
          { x: cx - 24, y: fy + 58 },
          { x: cx + 82, y: fy + 56 }
        ]
      };
    case 'harbor_dock':
      return {
        floorY: fy + 2, doorX: cx - 146, counterX: cx - 98,
        tables: [
          { x: cx - 20, y: fy + 28 },
          { x: cx + 46, y: fy + 28 },
          { x: cx + 10, y: fy + 56 },
          { x: cx + 86, y: fy + 54 }
        ]
      };
    case 'metro_kiosk':
      return {
        floorY: fy + 4, doorX: cx + 148, counterX: cx - 98,
        tables: [
          { x: cx - 24, y: fy + 30 },
          { x: cx + 34, y: fy + 30 },
          { x: cx + 6, y: fy + 54 },
          { x: cx + 74, y: fy + 52 }
        ]
      };
    case 'bus_cafe':
      return {
        floorY: fy + 8, doorX: cx + 106, counterX: cx - 72,
        tables: [
          { x: cx - 14, y: fy + 32 },
          { x: cx + 42, y: fy + 32 },
          { x: cx - 18, y: fy - 34 }, // upstairs upper-deck tables!
          { x: cx + 38, y: fy - 34 }
        ]
      };
    case 'ramen_yatai':
      return {
        floorY: fy + 2, doorX: cx + 146, counterX: cx - 10,
        tables: [
          { x: cx - 52, y: fy + 28 },
          { x: cx + 4, y: fy + 28 },
          { x: cx + 58, y: fy + 28 },
          { x: cx + 92, y: fy + 52 }
        ]
      };
    case 'neon_diner':
      return {
        floorY: fy, doorX: cx - 146, counterX: cx + 98,
        tables: [
          { x: cx - 98, y: fy + 24 },
          { x: cx - 44, y: fy + 24 },
          { x: cx - 72, y: fy + 54 },
          { x: cx + 18, y: fy + 50 }
        ]
      };
    case 'night_market':
      return {
        floorY: fy + 4, doorX: cx + 148, counterX: cx - 102,
        tables: [
          { x: cx - 34, y: fy + 28 },
          { x: cx + 32, y: fy + 28 },
          { x: cx - 4, y: fy + 54 },
          { x: cx + 68, y: fy + 52 }
        ]
      };
    case 'sushi_counter':
      return {
        floorY: fy, doorX: cx + 150, counterX: cx,
        tables: [
          { x: cx - 78, y: fy + 18 },
          { x: cx - 28, y: fy + 18 },
          { x: cx + 28, y: fy + 18 },
          { x: cx + 78, y: fy + 18 }
        ]
      };
    case 'gelato_parlor':
      return {
        floorY: fy, doorX: cx - 150, counterX: cx + 96,
        tables: [
          { x: cx - 96, y: fy + 28 },
          { x: cx - 40, y: fy + 28 },
          { x: cx - 68, y: fy + 56 },
          { x: cx + 16, y: fy + 52 }
        ]
      };
    case 'brewery_taproom':
      return {
        floorY: fy, doorX: cx + 148, counterX: cx - 108,
        tables: [
          { x: cx - 20, y: fy + 30 },
          { x: cx + 40, y: fy + 30 },
          { x: cx + 8, y: fy + 56 },
          { x: cx + 78, y: fy + 54 }
        ]
      };
    case 'riad_courtyard':
      return {
        floorY: fy + 2, doorX: cx - 146, counterX: cx + 110,
        tables: [
          { x: cx - 70, y: fy + 26 },
          { x: cx + 8, y: fy + 26 },
          { x: cx - 36, y: fy + 56 },
          { x: cx + 48, y: fy + 54 }
        ]
      };
    case 'rainforest_canopy':
      return {
        floorY: fy, doorX: cx + 146, counterX: cx - 100,
        tables: [
          { x: cx - 30, y: fy + 24 },
          { x: cx + 36, y: fy + 24 },
          { x: cx + 4, y: fy + 54 },
          { x: cx + 78, y: fy + 50 }
        ]
      };
    case 'art_deco_lounge':
      return {
        floorY: fy, doorX: cx - 148, counterX: cx + 108,
        tables: [
          { x: cx - 88, y: fy + 30 },
          { x: cx - 24, y: fy + 30 },
          { x: cx - 56, y: fy + 56 },
          { x: cx + 22, y: fy + 52 }
        ]
      };
    case 'pizza_trattoria':
      return {
        floorY: fy, doorX: cx + 148, counterX: cx - 20,
        tables: [
          { x: cx - 108, y: fy + 28 },
          { x: cx - 52, y: fy + 50 },
          { x: cx + 62, y: fy + 28 },
          { x: cx + 100, y: fy + 52 }
        ]
      };
    case 'space_cantina':
      return {
        floorY: fy, doorX: cx + 146, counterX: cx - 104,
        tables: [
          { x: cx - 24, y: fy + 26 },
          { x: cx + 36, y: fy + 26 },
          { x: cx + 6, y: fy + 54 },
          { x: cx + 72, y: fy + 50 }
        ]
      };
    case 'drive_in':
      return {
        floorY: fy + 6, doorX: cx + 20, counterX: cx - 110,
        tables: [
          { x: cx - 20, y: fy + 36 },
          { x: cx + 48, y: fy + 36 },
          { x: cx + 110, y: fy + 36 },
          { x: cx + 70, y: fy + 8 }
        ]
      };
    case 'tea_caravan':
      return {
        floorY: fy + 2, doorX: cx - 130, counterX: cx + 96,
        tables: [
          { x: cx - 70, y: fy + 30 },
          { x: cx - 10, y: fy + 30 },
          { x: cx + 20, y: fy + 56 },
          { x: cx - 40, y: fy + 56 }
        ]
      };
    case 'flower_solarium':
      return {
        floorY: fy, doorX: cx + 148, counterX: cx - 108,
        tables: [
          { x: cx - 40, y: fy + 28 },
          { x: cx + 28, y: fy + 28 },
          { x: cx - 8, y: fy + 56 },
          { x: cx + 64, y: fy + 54 }
        ]
      };
    case 'wharf_shack':
      return {
        floorY: fy + 2, doorX: cx - 146, counterX: cx + 90,
        tables: [
          { x: cx - 78, y: fy + 30 },
          { x: cx - 16, y: fy + 30 },
          { x: cx - 48, y: fy + 56 },
          { x: cx + 28, y: fy + 52 }
        ]
      };
    case 'canal_boat':
    default:
      return {
        floorY: fy - 4, doorX: cx + 124, counterX: cx - 92,
        tables: [
          { x: cx - 36, y: fy + 22 },
          { x: cx + 22, y: fy + 22 },
          { x: cx + 76, y: fy + 22 },
          { x: cx + 2, y: fy + 46 }
        ]
      };
  }
}

function cafeFurniture(style, palette) {
  const wood = { leg: '#6c462f', legHi: '#9c6644', top: '#d4a373', topHi: '#faedcd', pendant: true };
  const look = {
    parisian_terrace: { leg: '#7f1d1d', legHi: '#b91c1c', top: '#fff7ed', topHi: '#ffffff', pendant: false },
    vienna_island: { leg: '#78716c', legHi: '#e7e5e4', top: '#f5f5f4', topHi: '#ffffff', pendant: true },
    nordic_communal: { leg: '#44403c', legHi: '#a8a29e', top: '#e7e5e4', topHi: '#fafaf9', pendant: true },
    catcafe_tatami: { leg: '#3f6212', legHi: '#84cc16', top: '#365314', topHi: '#bef264', pendant: true },
    jazz_stage: { leg: '#1c1917', legHi: '#44403c', top: '#292524', topHi: '#78716c', pendant: true },
    mezzanine_bakery: { leg: '#9a3412', legHi: '#fdba74', top: '#ffedd5', topHi: '#ffffff', pendant: true },
    glasshouse_atrium: { leg: '#3f6212', legHi: '#86efac', top: '#ecfccb', topHi: '#ffffff', pendant: false },
    matcha_zen: { leg: '#3f6212', legHi: '#65a30d', top: '#1a2e05', topHi: '#4d7c0f', pendant: true },
    rooftop_bistro: { leg: '#334155', legHi: '#94a3b8', top: '#1e293b', topHi: '#64748b', pendant: false },
    alpine_chalet: { leg: '#78350f', legHi: '#d97706', top: '#7c2d12', topHi: '#fdba74', pendant: true },
    bookshop_lounge: { leg: '#44403c', legHi: '#a16207', top: '#78350f', topHi: '#d6d3d1', pendant: true },
    sakura_courtyard: { leg: '#9f1239', legHi: '#fb7185', top: '#fff1f2', topHi: '#ffffff', pendant: false },
    harbor_dock: { leg: '#1e3a8a', legHi: '#93c5fd', top: '#d6d3d1', topHi: '#f8fafc', pendant: false },
    metro_kiosk: { leg: '#334155', legHi: '#94a3b8', top: '#0f172a', topHi: '#38bdf8', pendant: true },
    bus_cafe: { leg: '#7f1d1d', legHi: '#fca5a5', top: '#fee2e2', topHi: '#ffffff', pendant: false },
    ramen_yatai: { leg: '#7f1d1d', legHi: '#f87171', top: '#1c1917', topHi: '#44403c', pendant: false },
    neon_diner: { leg: '#94a3b8', legHi: '#e2e8f0', top: '#f8fafc', topHi: '#ffffff', pendant: false },
    night_market: { leg: '#7c2d12', legHi: '#fb923c', top: '#431407', topHi: '#ea580c', pendant: false },
    canal_boat: { leg: '#1e3a5f', legHi: '#7dd3fc', top: '#d6d3d1', topHi: '#f8fafc', pendant: false },
    sushi_counter: { leg: '#1c1917', legHi: '#57534e', top: '#292524', topHi: '#a8a29e', pendant: true },
    gelato_parlor: { leg: '#9d174d', legHi: '#f9a8d4', top: '#fce7f3', topHi: '#ffffff', pendant: true },
    brewery_taproom: { leg: '#44403c', legHi: '#a16207', top: '#78350f', topHi: '#fdba74', pendant: true },
    riad_courtyard: { leg: '#115e59', legHi: '#5eead4', top: '#134e4a', topHi: '#99f6e4', pendant: false },
    rainforest_canopy: { leg: '#14532d', legHi: '#4ade80', top: '#166534', topHi: '#86efac', pendant: false },
    art_deco_lounge: { leg: '#1c1917', legHi: '#eab308', top: '#18181b', topHi: '#facc15', pendant: true },
    pizza_trattoria: { leg: '#7f1d1d', legHi: '#fecaca', top: '#fff7ed', topHi: '#ffffff', pendant: true },
    space_cantina: { leg: '#334155', legHi: '#67e8f9', top: '#0f172a', topHi: '#22d3ee', pendant: true },
    drive_in: { leg: '#7f1d1d', legHi: '#fda4af', top: '#fef2f2', topHi: '#ffffff', pendant: false },
    tea_caravan: { leg: '#92400e', legHi: '#fcd34d', top: '#b45309', topHi: '#fde68a', pendant: false },
    flower_solarium: { leg: '#9d174d', legHi: '#fbcfe8', top: '#fdf2f8', topHi: '#ffffff', pendant: false },
    wharf_shack: { leg: '#1e3a8a', legHi: '#bfdbfe', top: '#d6d3d1', topHi: '#f5f5f4', pendant: false }
  };
  const pick = look[style] || wood;
  return { ...wood, glow: palette.accent, ...pick };
}

function drawNamedCafe(sim, pen, style, theme, W, H, t) {
  const known = ['sushi_counter', 'gelato_parlor', 'brewery_taproom', 'riad_courtyard', 'rainforest_canopy', 'art_deco_lounge', 'pizza_trattoria', 'space_cantina', 'drive_in', 'tea_caravan', 'flower_solarium', 'wharf_shack'];
  if (!known.includes(style)) return false;

  const cx = Math.floor(W / 2);
  const floorY = sim.floorY;
  const { palette } = theme;
  const [, , gNear] = palette.ground;

  if (style === 'sushi_counter') {
    pen.px(0, 0, W, floorY, '#1c1917');
    pen.px(0, floorY - 28, W, 28, '#44403c');
    for (let nx = cx - 70; nx <= cx + 70; nx += 46) {
      pen.px(nx, floorY - 70, 2, 42, '#e7e5e4');
      pen.px(nx - 10, floorY - 72, 22, 8, palette.accent);
      pen.px(nx - 8, floorY - 70, 18, 4, '#1c1917');
    }
    sim.drawFloor(pen, W, H, floorY, gNear, 'wood');
    const belt = (t * 28) % 22;
    pen.px(cx - 108, floorY - 8, 216, 8, '#0f172a');
    for (let i = 0; i < 8; i++) {
      const px = cx - 100 + ((i * 26 + belt) % 200);
      const plate = ['#fecdd3', '#bbf7d0', '#fde68a', '#bfdbfe'][i % 4];
      pen.disc(px, floorY - 6, 4, plate);
      pen.disc(px, floorY - 7, 2, '#fff');
    }
  } else if (style === 'gelato_parlor') {
    for (let x = 0; x < W; x += 14) {
      pen.px(x, 0, 14, floorY, ((x / 14) | 0) % 2 === 0 ? '#fbcfe8' : '#a5f3fc');
    }
    pen.bevelBox(cx - 20, floorY - 78, 16, 40, '#fb7185', '#fecdd3', '#9f1239');
    pen.disc(cx - 12, floorY - 86, 14, '#fde68a');
    pen.disc(cx - 18, floorY - 96, 10, '#f9a8d4');
    pen.disc(cx - 8, floorY - 102, 8, '#86efac');
    sim.drawFloor(pen, W, H, floorY, gNear, 'checker');
  } else if (style === 'brewery_taproom') {
    pen.px(0, 0, W, floorY, '#7f1d1d');
    for (let y = 8; y < floorY - 8; y += 8) pen.px(0, y, W, 1, rgba('#450a0a', 0.55));
    [-120, -78, -36].forEach((dx, i) => {
      pen.bevelBox(cx + dx, floorY - 58, 28, 58, '#b45309', '#fdba74', '#78350f', '#09090f');
      pen.disc(cx + dx + 14, floorY - 36, 8, '#f59e0b');
      const bubble = 4 + ((t * 16 + i * 7) % 18);
      pen.px(cx + dx + 12, floorY - 40 - bubble, 2, 2, rgba('#fff', 0.7));
    });
    sim.drawFloor(pen, W, H, floorY, gNear, 'wood');
  } else if (style === 'riad_courtyard') {
    pen.px(0, 0, W, floorY, '#115e59');
    pen.px(cx - 70, 16, 140, floorY - 16, palette.sky[1]);
    pen.bevelBox(cx - 78, 12, 16, floorY - 12, '#0f766e', '#5eead4', '#134e4a');
    pen.bevelBox(cx + 62, 12, 16, floorY - 12, '#0f766e', '#5eead4', '#134e4a');
    sim.drawFloor(pen, W, H, floorY, gNear, 'stone');
    const jet = Math.abs(Math.sin(t * 3)) * 16;
    pen.disc(cx, floorY - 8, 10, '#0e7490');
    pen.px(cx - 1, floorY - 18 - jet, 3, 12 + jet, '#67e8f9');
  } else if (style === 'rainforest_canopy') {
    pen.px(0, 0, W, floorY, '#052e16');
    for (let i = 0; i < 8; i++) {
      const lx = 16 + i * 42;
      const sway = Math.round(Math.sin(t * 1.6 + i) * 4);
      pen.px(lx, 0, 3, floorY - 20, '#166534');
      pen.disc(lx + sway, 18 + (i % 3) * 16, 10, i % 2 ? '#22c55e' : '#4ade80');
    }
    pen.px(cx - 90, floorY - 36, 180, 4, '#a16207');
    sim.drawFloor(pen, W, H, floorY, gNear, 'wood');
    const bird = ((t * 22) % (W + 30)) - 15;
    pen.px(bird, 22, 6, 2, palette.accent);
    pen.px(bird + 6, 20, 4, 2, palette.accent2);
  } else if (style === 'art_deco_lounge') {
    pen.px(0, 0, W, floorY, '#18181b');
    for (let i = 0; i < 7; i++) {
      const y = 10 + i * 8;
      const inset = i * 10;
      pen.px(cx - 80 + inset, y, 160 - inset * 2, 2, i % 2 ? '#eab308' : '#facc15');
    }
    pen.disc(cx, floorY - 48, 16, '#eab308');
    pen.disc(cx, floorY - 48, 8, '#18181b');
    sim.drawFloor(pen, W, H, floorY, gNear, 'checker');
  } else if (style === 'pizza_trattoria') {
    pen.px(0, 0, W, floorY, '#7f1d1d');
    for (let x = 0; x < W; x += 12) pen.px(x, 0, 1, floorY, rgba('#fff', 0.08));
    pen.bevelBox(cx - 130, floorY - 52, 40, 52, '#44403c', '#a8a29e', '#1c1917');
    pen.px(cx - 122, floorY - 28, 24, 20, '#111');
    const fh = 8 + Math.abs(Math.sin(t * 8)) * 10;
    pen.px(cx - 116, floorY - 28 - fh, 6, fh, '#f97316');
    pen.px(cx - 108, floorY - 24 - fh * 0.6, 5, fh * 0.6, '#fde68a');
    sim.drawFloor(pen, W, H, floorY, gNear, 'checker');
  } else if (style === 'space_cantina') {
    pen.px(0, 0, W, floorY, '#0f172a');
    for (let y = 6; y < floorY; y += 10) pen.px(0, y, W, 1, '#1e293b');
    [-90, 10, 100].forEach((dx, i) => {
      pen.disc(cx + dx, 36, 16, '#020617');
      pen.disc(cx + dx, 36, 12, palette.sky[Math.min(3, i + 1)]);
      pen.px(cx + dx - 14, 34, 28, 3, '#94a3b8');
      const star = (Math.floor(t * 3) + i) % 4 === 0;
      if (star) pen.px(cx + dx + 2, 30, 1, 1, '#fff');
    });
    sim.drawFloor(pen, W, H, floorY, gNear, 'stone');
  } else if (style === 'drive_in') {
    pen.px(0, 0, W, floorY + 6, '#0b1020');
    for (let s = 0; s < 20; s++) pen.px((s * 37) % W, (s * 17) % (floorY - 30), 1, 1, '#fff');
    pen.bevelBox(cx - 70, 8, 70, 22, palette.accent, '#fff', '#111');
    const blink = Math.floor(t * 3) % 2 === 0;
    pen.px(cx - 8, 14, 10, 8, blink ? '#fef08a' : palette.accent2);
    sim.drawFloor(pen, W, H, floorY, gNear, 'stone');
    [-80, 20, 110].forEach((dx, i) => {
      pen.bevelBox(cx + dx, floorY - 16, 42, 14, i === 1 ? '#be123c' : '#1d4ed8', '#fff', '#090910');
      pen.disc(cx + dx + 8, floorY + 2, 5, '#111');
      pen.disc(cx + dx + 32, floorY + 2, 5, '#111');
      pen.px(cx + dx + 28, floorY - 8, 4, 2, '#fef08a');
    });
  } else if (style === 'tea_caravan') {
    pen.px(0, 0, W, floorY, '#c2410c');
    for (let x = 0; x < W; x += 16) pen.px(x, 0, 8, floorY - 10, '#b45309');
    pen.px(0, floorY - 18, W, 18, '#fdba74');
    for (let dune = 0; dune < W; dune += 4) {
      const h = 8 + Math.sin(dune * 0.05) * 6;
      pen.px(dune, floorY - 18 - h, 4, h, '#fbbf24');
    }
    sim.drawFloor(pen, W, H, floorY, gNear, 'stone');
    const camel = ((t * 10) % (W + 40)) - 20;
    pen.px(camel, floorY - 28, 16, 6, '#78350f');
    pen.px(camel + 12, floorY - 36, 4, 10, '#78350f');
  } else if (style === 'flower_solarium') {
    sim.drawOutsideWindow(pen, 6, 6, W - 12, floorY - 10, theme, t);
    for (let x = 20; x < W; x += 48) pen.px(x, 6, 2, floorY - 10, '#14532d');
    const blooms = ['#fb7185', '#f472b6', '#facc15', '#a78bfa', '#fb923c', '#ffffff'];
    for (let i = 0; i < 18; i++) {
      const bx = 12 + (i % 9) * 34;
      const by = floorY - 18 - Math.floor(i / 9) * 22;
      const sway = Math.round(Math.sin(t * 1.8 + i) * 2);
      pen.px(bx, by, 1, 16, '#166534');
      pen.disc(bx + sway, by - 2, 4, blooms[i % blooms.length]);
    }
    sim.drawFloor(pen, W, H, floorY, gNear, 'stone');
  } else if (style === 'wharf_shack') {
    pen.px(0, 0, W, floorY, '#0c4a6e');
    pen.px(0, floorY - 22, W, 22, '#0369a1');
    for (let n = 0; n < 6; n++) {
      const nx = 20 + n * 36;
      pen.px(nx, floorY - 40, 1, 28, '#e2e8f0');
      pen.px(nx + 8, floorY - 34, 1, 20, '#e2e8f0');
      pen.px(nx, floorY - 36, 10, 1,5, rgba('#fff', 0.5));
    }
    [-40, 30, 100].forEach((dx, i) => {
      const bob = Math.round(Math.sin(t * 2 + i) * 2);
      pen.disc(cx + dx, floorY - 30 + bob, 5, ['#ef4444', '#facc15', '#22c55e'][i]);
    });
    const gull = ((t * 18) % (W + 20)) - 10;
    pen.px(gull, 16 + Math.round(Math.sin(t * 3) * 3), 5, 2, '#f8fafc');
    sim.drawFloor(pen, W, H, floorY, gNear, 'wood');
  }

  sim.drawDoor(pen, sim.doorX, floorY, palette);
  sim.drawCounterBlock(pen, sim.counterX, floorY, palette, t);
  return true;
}

export class CafeSimulation {
  constructor() {
    this.customers = [];
    this.waiter = null;
    this.barista = null;
    this.cats = [];
    this.doorFlash = 0;
    this.registerSpark = 0;
    this.tables = [];
    this.style = 'kissaten_rightbar';
  }

  reset(W, H, style = this.style) {
    this.style = style;
    const cfg = getLayoutConfig(style, W, H);
    this.floorY = cfg.floorY;
    this.doorX = cfg.doorX;
    this.counterX = cfg.counterX;
    this.tables = cfg.tables.map((t, i) => ({
      x: t.x,
      y: t.y,
      occupied: false,
      hasDrink: false,
      steamSeed: i * 1.1
    }));

    this.customers = [0, 1, 2, 3].map((i) => this.makeCustomer(i, i));
    // Pre-seed lively guests across different states
    this.customers[0].state = 'DRINKING';
    this.customers[0].tableIdx = 0;
    this.customers[0].x = this.tables[0].x - 13;
    this.customers[0].y = this.tables[0].y + 2;
    this.customers[0].timer = 5.0;
    this.tables[0].occupied = true;
    this.tables[0].hasDrink = true;

    this.customers[1].state = 'WAITING';
    this.customers[1].tableIdx = 1;
    this.customers[1].x = this.tables[1].x + 13;
    this.customers[1].y = this.tables[1].y + 2;
    this.customers[1].dir = -1;
    this.tables[1].occupied = true;

    this.customers[2].state = 'TO_TABLE';
    this.customers[2].tableIdx = 2;
    this.customers[2].x = Math.round((this.doorX + this.tables[2].x) / 2);
    this.customers[2].y = this.tables[2].y - 6;
    this.tables[2].occupied = true;

    this.customers[3].state = 'PAYING';
    this.customers[3].x = this.counterX + (this.counterX > W / 2 ? -22 : 24);
    this.customers[3].y = this.floorY + 18;
    this.customers[3].dir = this.counterX > W / 2 ? 1 : -1;
    this.customers[3].timer = 1.5;

    this.waiter = {
      x: this.counterX + (this.counterX > W / 2 ? -18 : 20),
      y: this.floorY + 16,
      dir: 1,
      state: 'IDLE',
      targetCustomer: -1,
      tray: false,
      walk: 0
    };

    this.barista = {
      x: this.counterX,
      y: this.floorY - 2,
      dir: 1,
      walk: 0
    };

    const cx = Math.floor(W / 2);
    this.cats = [
      { x: cx - 50, y: this.floorY - 40, dir: 1, phase: 0, mode: 'shelf' },
      { x: cx + 10, y: this.floorY + 46, dir: -1, phase: 1.5, mode: 'floor' },
      { x: cx + 96, y: this.floorY + 28, dir: 1, phase: 3.1, mode: 'sleep' },
      { x: cx - 6, y: this.floorY - 12, dir: 1, phase: 4.4, mode: 'sleep' }
    ];
  }

  makeCustomer(slot, seedOffset) {
    const s = slot * 17 + seedOffset * 7;
    return {
      slot,
      x: this.doorX,
      y: this.floorY + 16,
      dir: -1,
      state: 'AWAY',
      timer: 1.0 + (slot % 3) * 1.2,
      tableIdx: -1,
      walk: 0,
      shirt: SHIRTS[s % SHIRTS.length],
      pants: PANTS[s % PANTS.length],
      hair: HAIRS[(s + 2) % HAIRS.length],
      skin: SKINS[(s + 1) % SKINS.length]
    };
  }

  moveToward(entity, tx, ty, speed, dt) {
    const dx = tx - entity.x;
    const dy = ty - entity.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= speed * dt || dist < 0.8) {
      entity.x = tx;
      entity.y = ty;
      return true;
    }
    entity.x += (dx / dist) * speed * dt;
    entity.y += (dy / dist) * speed * dt;
    entity.dir = dx >= 0 ? 1 : -1;
    entity.walk += dt * 11;
    return false;
  }

  step(dt, W, H, style) {
    if (style && style !== this.style) {
      this.reset(W, H, style);
    }
    this.doorFlash = Math.max(0, this.doorFlash - dt * 1.5);
    this.registerSpark = Math.max(0, this.registerSpark - dt * 1.4);

    const payOffset = this.counterX > W / 2 ? -22 : 24;

    this.customers.forEach((c, idx) => {
      if (c.state === 'AWAY') {
        c.timer -= dt;
        if (c.timer <= 0) {
          const freeIdx = this.tables.findIndex((t) => !t.occupied);
          if (freeIdx !== -1) {
            this.tables[freeIdx].occupied = true;
            this.tables[freeIdx].hasDrink = false;
            c.tableIdx = freeIdx;
            c.x = this.doorX;
            c.y = this.floorY + 16;
            c.state = 'TO_TABLE';
            this.doorFlash = 1;
          } else {
            c.timer = 1.4;
          }
        }
      } else if (c.state === 'TO_TABLE') {
        const tbl = this.tables[c.tableIdx];
        const seatSide = c.slot % 2 === 0 ? -13 : 13;
        if (this.moveToward(c, tbl.x + seatSide, tbl.y + 2, 26, dt)) {
          c.dir = seatSide < 0 ? 1 : -1;
          c.state = 'WAITING';
        }
      } else if (c.state === 'WAITING') {
        // waiting for waiter
      } else if (c.state === 'DRINKING') {
        c.walk += dt * 2.5;
        c.timer -= dt;
        if (c.timer <= 0) {
          if (c.tableIdx >= 0) {
            this.tables[c.tableIdx].occupied = false;
            this.tables[c.tableIdx].hasDrink = false;
          }
          c.tableIdx = -1;
          c.state = 'TO_COUNTER';
        }
      } else if (c.state === 'TO_COUNTER') {
        if (this.moveToward(c, this.counterX + payOffset, this.floorY + 18, 28, dt)) {
          c.dir = payOffset > 0 ? -1 : 1;
          c.state = 'PAYING';
          c.timer = 1.6;
          this.registerSpark = 1.0;
        }
      } else if (c.state === 'PAYING') {
        c.timer -= dt;
        if (c.timer <= 0) c.state = 'LEAVING';
      } else if (c.state === 'LEAVING') {
        if (this.moveToward(c, this.doorX, this.floorY + 16, 28, dt)) {
          this.doorFlash = 1;
          Object.assign(c, this.makeCustomer(idx, Math.floor(Math.random() * 20)));
        }
      }
    });

    const w = this.waiter;
    const barWaitX = this.counterX + (this.counterX > W / 2 ? -18 : 18);
    if (w.state === 'IDLE') {
      const targetIdx = this.customers.findIndex((c) => c.state === 'WAITING');
      if (targetIdx !== -1) {
        w.targetCustomer = targetIdx;
        w.state = 'TO_BAR';
      } else {
        this.moveToward(w, barWaitX, this.floorY + 16, 22, dt);
      }
    } else if (w.state === 'TO_BAR') {
      if (this.moveToward(w, barWaitX, this.floorY + 14, 30, dt)) {
        w.tray = true;
        w.state = 'DELIVERING';
      }
    } else if (w.state === 'DELIVERING') {
      const cust = this.customers[w.targetCustomer];
      if (!cust || cust.state !== 'WAITING') {
        w.tray = false;
        w.state = 'IDLE';
      } else {
        const tbl = this.tables[cust.tableIdx];
        if (this.moveToward(w, tbl.x, tbl.y - 4, 30, dt)) {
          w.tray = false;
          tbl.hasDrink = true;
          cust.state = 'DRINKING';
          cust.timer = 6.2 + (cust.slot % 3) * 1.5;
          w.state = 'IDLE';
          w.targetCustomer = -1;
        }
      }
    }

    const bxTarget = this.registerSpark > 0.2 ? this.counterX + 6 : this.counterX - 10;
    this.moveToward(this.barista, bxTarget, this.floorY - 2, 16, dt);

    this.cats.forEach((cat) => {
      if (cat.mode === 'floor') {
        cat.x += cat.dir * 9 * dt;
        if (cat.x > W * 0.72) cat.dir = -1;
        if (cat.x < W * 0.28) cat.dir = 1;
      }
      cat.phase += dt * 3;
    });
  }

  drawCounterBlock(pen, x, y, palette, t) {
    const cx0 = x - 34;
    pen.drawPerson(this.barista.x, y - 3, { dir: 1, walkPhase: this.barista.walk, shirt: '#334155', apron: true });
    pen.bevelBox(cx0, y - 10, 68, 22, '#582f0e', '#9c6644', '#2b1608', '#09090f');
    pen.bevelBox(cx0 - 2, y - 13, 72, 4, '#f8edeb', '#ffffff', '#cbd5e1', '#09090f');
    // Espresso machine + steam
    pen.bevelBox(cx0 + 6, y - 25, 18, 12, '#cbd5e1', '#ffffff', '#64748b', '#09090f');
    pen.px(cx0 + 9, y - 21, 12, 2, palette.accent);
    const stY = Math.floor((t * 14) % 12);
    pen.disc(cx0 + 15 + Math.round(Math.sin(t * 4) * 2), y - 27 - stY, 2, rgba('#ffffff', 0.5));
    // Pastry case
    pen.bevelBox(cx0 + 29, y - 23, 18, 10, rgba('#bae6fd', 0.35), '#ffffff', '#64748b', '#475569');
    pen.px(cx0 + 32, y - 17, 4, 3, '#f4a261');
    pen.px(cx0 + 39, y - 18, 4, 4, '#ff758f');
    // Register + coin sparkle
    pen.bevelBox(cx0 + 51, y - 20, 11, 7, '#1e293b', '#475569', '#0f172a', '#09090f');
    pen.px(cx0 + 53, y - 23, 5, 3, this.registerSpark > 0.1 ? '#4ade80' : palette.accent);
    if (this.registerSpark > 0.05) {
      const sy = y - 31 - Math.floor((1 - this.registerSpark) * 12);
      pen.glow(cx0 + 56, sy, 8, '#ffd166', this.registerSpark * 0.45);
      pen.px(cx0 + 54, sy, 4, 4, '#ffd166');
    }
  }

  drawDoor(pen, x, y, palette) {
    pen.bevelBox(x - 13, y - 54, 26, 54, '#2b1d19', palette.accent2, '#09090f', '#09090f');
    const glass = this.doorFlash > 0.1 ? mixHex(palette.sky[2], '#ffffff', 0.45) : palette.sky[1];
    pen.drawWindow(x - 10, y - 50, 20, 32, palette.accent2, glass, '#ffffff', true);
    pen.glow(x, y - 58, 10, palette.accent, 0.25);
    pen.bevelBox(x - 9, y - 62, 18, 6, '#09090f', palette.accent, palette.accent2);
  }

  drawOutsideWindow(pen, x, y, w, h, theme, t) {
    const { palette } = theme;
    pen.bevelBox(x, y, w, h, palette.sky[1], palette.accent2, '#09090f', '#09090f');
    pen.px(x + 2, y + 2, w - 4, Math.floor(h * 0.4), palette.sky[0]);
    pen.px(x + 2, y + Math.floor(h * 0.4), w - 4, Math.floor(h * 0.35), palette.sky[2]);
    pen.px(x + 2, y + Math.floor(h * 0.75), w - 4, Math.floor(h * 0.22), palette.sky[3]);
    for (let bx = x + 6; bx < x + w - 12; bx += 13) {
      const bh = 10 + Math.floor(hash(bx * 3.7) * 20);
      pen.px(bx, y + h - 2 - bh, 10, bh, mixHex(palette.sky[1], '#090910', 0.65));
      pen.px(bx + 3, y + h - bh + 2, 2, 2, palette.accent);
    }
    if (theme.fx === 'rain') {
      for (let r = 0; r < 14; r++) {
        const rx = x + 4 + ((r * 13 + Math.floor(t * 28)) % Math.max(4, w - 8));
        const ry = y + 3 + ((r * 17 + Math.floor(t * 95)) % Math.max(4, h - 8));
        pen.px(rx, ry, 1, 4, rgba('#bae6fd', 0.6));
      }
    }
    pen.px(x + Math.floor(w * 0.5), y, 2, h, palette.accent2);
    pen.px(x, y + Math.floor(h * 0.5), w, 2, palette.accent2);
  }

  drawFloor(pen, W, H, floorY, gNear, mode = 'wood') {
    if (mode === 'checker') {
      const tileH = 10;
      for (let y = floorY; y < H; y += tileH) {
        const row = Math.floor((y - floorY) / tileH);
        const tileW = 14 + row * 2;
        for (let x = -20; x < W + 20; x += tileW) {
          const col = ((Math.floor(x / tileW) + row) % 2 === 0)
            ? mixHex(gNear, '#e2e8f0', 0.16)
            : mixHex(gNear, '#000000', 0.28);
          pen.px(x, y, tileW, tileH, col);
        }
      }
    } else if (mode === 'stone') {
      pen.px(0, floorY, W, H - floorY, mixHex(gNear, '#334155', 0.35));
      for (let y = floorY; y < H; y += 8) {
        const step = 16 + Math.floor((y - floorY) * 0.3);
        for (let x = (y % 16 === 0 ? 0 : -8); x < W; x += step) {
          pen.px(x, y, step - 2, 6, rgba('#ffffff', 0.06));
        }
      }
    } else if (mode === 'tatami') {
      pen.px(0, floorY, W, H - floorY, '#8c9a5b');
      for (let y = floorY; y < H; y += 14) pen.px(0, y, W, 1, '#586434');
      for (let x = 0; x < W; x += 38) pen.px(x, floorY, 2, H - floorY, '#2e3819');
    } else {
      pen.px(0, floorY, W, H - floorY, mixHex(gNear, '#4a2e20', 0.45));
      for (let y = floorY; y < H; y += 9) {
        pen.px(0, y, W, 1, rgba('#000000', 0.25));
        const off = y % 18 === 0 ? 0 : 22;
        for (let x = off; x < W; x += 44) pen.px(x, y, 1, 9, rgba('#000000', 0.22));
      }
    }
  }

  render(pen, theme, W, H, t) {
    const style = theme.cafeStyle || 'kissaten_rightbar';
    if (style !== this.style) this.reset(W, H, style);

    const cx = Math.floor(W / 2);
    const floorY = this.floorY;
    const { palette } = theme;
    const [gFar, gMid, gNear] = palette.ground;
    const wallCol = mixHex(gMid, '#2a1d1a', 0.35);
    const furn = cafeFurniture(style, palette);

    // 1. Distinct Layout Shell per Cafe!
    if (drawNamedCafe(this, pen, style, theme, W, H, t)) {
      // shell, door, and counter already drawn for this style
    } else if (style === 'parisian_terrace') {
      // Split Outdoor Sidewalk Terrace (Left) & Warm Indoor Cafe (Right)
      pen.px(0, 0, cx + 10, floorY, palette.sky[1]);
      pen.px(0, floorY - 40, cx + 10, 40, farHazeCol(palette));
      pen.px(cx + 10, 0, W - cx - 10, floorY, wallCol);
      this.drawFloor(pen, W, H, floorY, gNear, 'checker');
      // Striped red/cream terrace awning spanning Left
      for (let x = 0; x < cx + 10; x += 10) {
        pen.px(x, floorY - 68, 10, 14, ((x / 10) | 0) % 2 === 0 ? palette.accent2 : '#fff5eb');
      }
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'vienna_island') {
      // Grand Vaulted Hall with Marble Pillars + Central Island Espresso Bar
      pen.px(0, 0, W, floorY, mixHex(gMid, '#4a3728', 0.3));
      [-120, -40, 40, 120].forEach((dx) => {
        pen.bevelBox(cx + dx - 6, 12, 12, floorY - 12, '#e2e8f0', '#ffffff', '#94a3b8', '#090910');
      });
      this.drawOutsideWindow(pen, cx - 100, 26, 52, 54, theme, t);
      this.drawOutsideWindow(pen, cx + 48, 26, 52, 54, theme, t);
      this.drawFloor(pen, W, H, floorY, gNear, 'checker');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'nordic_communal') {
      // Angled Skylights + Copper Roaster Left + Communal Oak Table Center
      pen.px(0, 0, W, floorY, '#d6ccc2');
      pen.px(0, 0, W, 16, '#8d7b68');
      this.drawOutsideWindow(pen, cx - 64, 6, 128, 30, theme, t); // overhead skylight
      // Copper coffee roaster machine on left
      pen.bevelBox(cx - 116, floorY - 46, 32, 46, '#b45309', '#f59e0b', '#78350f', '#09090f');
      pen.disc(cx - 100, floorY - 32, 8, '#f59e0b');
      this.drawFloor(pen, W, H, floorY, gNear, 'wood');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'catcafe_tatami') {
      // Tatami Lounge with Wall Catwalks + Central Cat Tree!
      pen.px(0, 0, W, floorY, mixHex(gMid, '#3d2c24', 0.35));
      this.drawOutsideWindow(pen, cx - 32, 24, 96, 56, theme, t);
      // Overhead cat bridges & shelves
      pen.bevelBox(cx - 64, 34, 30, 4, '#d4a373', '#faedcd', '#8c5a3c');
      pen.bevelBox(cx + 68, 42, 34, 4, '#d4a373', '#faedcd', '#8c5a3c');
      this.drawFloor(pen, W, H, floorY, gNear, 'tatami');
      // Central cat scratching tower
      pen.bevelBox(cx + 8, floorY - 32, 8, 32, '#d4a373', '#faedcd', '#8c5a3c');
      pen.bevelBox(cx - 2, floorY - 36, 28, 5, palette.accent, '#ffffff', gNear);
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'jazz_stage') {
      // Intimate Jazz Stage Left (Saxophonist & Bassist!) + Bar Right
      pen.px(0, 0, W, floorY, wallCol);
      pen.bevelBox(cx - 156, floorY - 10, 108, 12, '#3b1d1a', palette.accent2, '#09090f');
      pen.lightCone(cx - 102, 0, 12, 84, floorY, palette.accent, 0.14);
      // Jazz musicians playing on stage
      pen.drawPerson(cx - 122, floorY - 10, { dir: 1, walkPhase: t * 3, shirt: '#1e293b', hat: '#090910' });
      pen.px(cx - 116, floorY - 21, 3, 6, '#facc15'); // golden sax!
      pen.drawPerson(cx - 84, floorY - 10, { dir: -1, walkPhase: t * 2.5, shirt: '#475569' });
      pen.bevelBox(cx - 76, floorY - 26, 6, 16, '#7c2d12', '#d97706', '#451a03'); // upright bass
      this.drawFloor(pen, W, H, floorY, gNear, 'wood');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'mezzanine_bakery') {
      // Two-Level Mezzanine Balcony Left + Center Display Bar!
      pen.px(0, 0, W, floorY, wallCol);
      this.drawOutsideWindow(pen, cx + 44, 24, 80, 52, theme, t);
      // Upper mezzanine balcony + staircase
      pen.bevelBox(cx - 160, 44, 120, 6, '#582f0e', '#d4a373', '#09090f');
      for (let x = cx - 156; x < cx - 44; x += 10) pen.px(x, 34, 2, 10, '#09090f');
      pen.px(cx - 156, 34, 114, 2, palette.accent2);
      pen.drawPerson(cx - 110, 44, { dir: 1, sitting: true, cup: true, walkPhase: t * 2, shirt: palette.accent });
      pen.drawPerson(cx - 72, 44, { dir: -1, sitting: true, cup: true, walkPhase: t * 2.5, shirt: palette.accent2 });
      this.drawFloor(pen, W, H, floorY, gNear, 'checker');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'glasshouse_atrium') {
      // Full Panoramic Glass Conservatory + Palms + Stone Fountain!
      this.drawOutsideWindow(pen, 8, 8, W - 16, floorY - 12, theme, t);
      for (let x = 24; x < W - 20; x += 56) pen.px(x, 8, 2, floorY - 12, '#09090f');
      this.drawFloor(pen, W, H, floorY, gNear, 'stone');
      pen.drawTree(cx + 126, floorY, 44, '#2d6a4f', '#52b788', '#1b4332', '#4a2c18');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'matcha_zen') {
      // Shoji Screen Left + Open Zen Bamboo & Koi Garden Right!
      pen.px(0, 0, cx + 26, floorY, '#e9edc9');
      pen.px(cx + 26, 0, W - cx - 26, floorY, palette.sky[1]);
      for (let bx = cx + 42; bx < W - 12; bx += 14) {
        pen.px(bx, 12, 3, floorY - 12, '#52b788');
      }
      this.drawFloor(pen, W, H, floorY, gNear, 'tatami');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'rooftop_bistro') {
      // Open-Air Rooftop Terrace Overlooking Glowing City Skyline!
      pen.px(0, 0, W, floorY, palette.sky[1]);
      for (let x = 0; x < W; x += 22) {
        const bh = 28 + Math.floor(hash(x * 3.1) * 56);
        pen.px(x, floorY - bh, 19, bh, mixHex(palette.sky[0], '#090910', 0.6));
        pen.px(x + 4, floorY - bh + 6, 3, 4, palette.accent);
        pen.px(x + 11, floorY - bh + 14, 3, 4, palette.accent2);
      }
      // Glass terrace railing
      pen.px(0, floorY - 16, W, 2, '#e2e8f0');
      pen.px(0, floorY - 14, W, 14, rgba('#bae6fd', 0.16));
      this.drawFloor(pen, W, H, floorY, gNear, 'wood');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'alpine_chalet') {
      // Timber A-Frame Chalet + Roaring Stone Fireplace Center Back!
      pen.px(0, 0, W, floorY, '#4a2e20');
      pen.bevelBox(cx - 28, floorY - 62, 56, 62, '#64748b', '#94a3b8', '#334155', '#09090f');
      pen.px(cx - 14, floorY - 26, 28, 26, '#09090f');
      pen.glow(cx, floorY - 12, 24, '#ff9f1c', 0.35);
      for (let f = 0; f < 6; f++) {
        const fh = 6 + Math.floor(hash(f + Math.floor(t * 10)) * 10);
        pen.px(cx - 9 + f * 3, floorY - fh, 3, fh, fh > 10 ? '#ffd166' : '#ff5400');
      }
      this.drawOutsideWindow(pen, cx - 104, 24, 54, 46, theme, t);
      this.drawOutsideWindow(pen, cx + 50, 24, 54, 46, theme, t);
      this.drawFloor(pen, W, H, floorY, gNear, 'wood');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'bookshop_lounge') {
      // Wall-to-Wall Bookshelves + Rolling Ladder + Espresso Cart Right!
      pen.px(0, 0, W, floorY, '#2b1b14');
      for (let sy = 20; sy < floorY - 16; sy += 20) {
        pen.px(12, sy, W - 24, 3, '#7f4f24');
        for (let bx = 18; bx < cx + 56; bx += 7) {
          const bh = 11 + Math.floor(hash(bx + sy) * 6);
          pen.px(bx, sy - bh, 5, bh, (bx + sy) % 3 === 0 ? palette.accent : palette.accent2);
        }
      }
      // Rolling ladder
      const lx = cx - 40 + Math.round(Math.sin(t * 0.4) * 20);
      pen.px(lx, 12, 2, floorY - 12, '#d4a373');
      pen.px(lx + 10, 12, 2, floorY - 12, '#d4a373');
      for (let r = 20; r < floorY - 14; r += 10) pen.px(lx, r, 12, 2, '#d4a373');
      this.drawFloor(pen, W, H, floorY, gNear, 'wood');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'sakura_courtyard') {
      // Courtyard with Blooming Sakura Tree Center + Cafe Eaves Left!
      pen.px(0, 0, W, floorY, palette.sky[1]);
      this.drawFloor(pen, W, H, floorY, gNear, 'stone');
      pen.drawTree(cx, floorY, 64, palette.accent, '#ffffff', mixHex(palette.accent, gNear, 0.4), '#3b2318');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'harbor_dock') {
      // Wooden Boathouse Opening Directly onto Sailboats & Sea!
      pen.px(0, 0, W, floorY, palette.sky[2]);
      pen.px(0, floorY - 26, W, 26, mixHex(palette.sky[2], '#1d3557', 0.5));
      const sx = ((t * 14) % (W + 40)) - 20;
      pen.px(sx, floorY - 18, 18, 4, '#ffffff');
      pen.px(sx + 6, floorY - 32, 2, 14, '#ffffff');
      pen.px(sx + 8, floorY - 30, 10, 10, palette.accent);
      this.drawFloor(pen, W, H, floorY, gNear, 'wood');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'metro_kiosk') {
      // Tiled Underground Subway Platform + Passing Train Behind Kiosk!
      pen.px(0, 0, W, floorY, '#1e293b');
      for (let x = 0; x < W; x += 16) pen.px(x, 0, 1, floorY, rgba('#ffffff', 0.08));
      const tx = ((t * 80) % (W + 180)) - 140;
      for (let c = 0; c < 4; c++) {
        pen.bevelBox(tx + c * 36, floorY - 38, 32, 22, '#cbd5e1', '#ffffff', '#64748b');
        pen.px(tx + c * 36 + 5, floorY - 32, 22, 8, palette.accent);
      }
      this.drawFloor(pen, W, H, floorY, gNear, 'stone');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'bus_cafe') {
      // Cutaway Two-Story Red London Double-Decker Bus Cafe!
      pen.px(0, 0, W, floorY + 8, palette.sky[1]);
      this.drawFloor(pen, W, H, floorY + 8, gNear, 'stone');
      // Bus Exterior & Cutaway Upper/Lower Decks
      const bx = cx - 126;
      const bw = 252;
      pen.bevelBox(bx, floorY - 96, bw, 100, '#dc2626', '#f87171', '#7f1d1d', '#090910');
      pen.px(bx + 8, floorY - 90, bw - 16, 40, '#1e1b18'); // upper deck interior
      pen.px(bx + 8, floorY - 44, bw - 16, 44, '#2b1d19'); // lower deck interior
      pen.disc(bx + 36, floorY + 8, 12, '#090910');
      pen.disc(bx + bw - 36, floorY + 8, 12, '#090910');
      this.drawDoor(pen, this.doorX, floorY + 6, palette);
      this.drawCounterBlock(pen, this.counterX, floorY + 4, palette, t);
    } else if (style === 'ramen_yatai') {
      // Street Ramen Yatai Stall with Lanterns & Steaming Pots Center!
      pen.px(0, 0, W, floorY, palette.sky[0]);
      this.drawFloor(pen, W, H, floorY, gNear, 'stone');
      pen.bevelBox(cx - 108, floorY - 76, 216, 76, '#3b2318', '#9c6644', '#09090f', '#09090f');
      for (let nx = cx - 96; nx < cx + 96; nx += 20) pen.bevelBox(nx, floorY - 58, 14, 16, palette.accent2, '#ffffff', '#7f1d1d');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'neon_diner') {
      // Classic 50s Chrome Diner with Center Glowing Jukebox!
      pen.px(0, 0, W, floorY, '#1e1b4b');
      this.drawOutsideWindow(pen, cx - 110, 22, 86, 48, theme, t);
      this.drawFloor(pen, W, H, floorY, gNear, 'checker');
      // Glowing Wurlitzer Jukebox Center
      pen.glow(cx - 4, floorY - 22, 20, palette.accent, 0.3);
      pen.bevelBox(cx - 16, floorY - 44, 24, 44, palette.accent2, '#ffffff', '#09090f', '#09090f');
      pen.px(cx - 12, floorY - 38, 16, 16, palette.accent);
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'night_market') {
      // Neon Alley Food Court with Hanging Vertical Signs & Wok Fire!
      pen.px(0, 0, W, floorY, palette.sky[0]);
      [-110, -40, 44, 114].forEach((dx, i) => {
        pen.bevelBox(cx + dx, 14, 14, 42, i % 2 === 0 ? palette.accent : palette.accent2, '#ffffff', '#09090f');
      });
      this.drawFloor(pen, W, H, floorY, gNear, 'stone');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else if (style === 'canal_boat') {
      // Floating Houseboat Cafe on Rippling Moonlit Water!
      pen.px(0, 0, W, floorY, palette.sky[1]);
      pen.px(0, floorY - 12, W, H - floorY + 12, mixHex(palette.sky[1], '#0f172a', 0.55));
      pen.bevelBox(cx - 134, floorY - 66, 268, 86, '#3b2318', '#9c6644', '#09090f', '#09090f');
      this.drawOutsideWindow(pen, cx - 44, floorY - 56, 98, 42, theme, t);
      this.drawFloor(pen, W, H, floorY, gNear, 'wood');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    } else {
      // kissaten_rightbar (Bar Right, Rainy Shoji Window Left)
      pen.px(0, 0, W, floorY, wallCol);
      this.drawOutsideWindow(pen, cx - 104, 22, 134, floorY - 54, theme, t);
      this.drawFloor(pen, W, H, floorY, gNear, 'wood');
      this.drawDoor(pen, this.doorX, floorY, palette);
      this.drawCounterBlock(pen, this.counterX, floorY, palette, t);
    }

    // 2. Depth-sorted Tables, Customers, Waiter, and Cats!
    const drawables = [];

    this.tables.forEach((tbl, ti) => {
      drawables.push({
        y: tbl.y,
        render: () => {
          pen.bevelBox(tbl.x - 16, tbl.y - 10, 7, 10, furn.leg, furn.legHi, '#3b2214', '#0b090e');
          pen.bevelBox(tbl.x + 9, tbl.y - 10, 7, 10, furn.leg, furn.legHi, '#3b2214', '#0b090e');
          pen.px(tbl.x - 1, tbl.y - 10, 3, 11, '#2b1b14');
          pen.bevelBox(tbl.x - 11, tbl.y - 14, 22, 4, furn.top, furn.topHi, furn.leg, '#0b090e');
          pen.glow(tbl.x, tbl.y - 17, 7, furn.glow, 0.25);
          pen.px(tbl.x, tbl.y - 17, 2, 3, '#fff3b0');
          if (tbl.hasDrink) {
            pen.px(tbl.x - 6, tbl.y - 17, 4, 3, '#ffffff');
            pen.px(tbl.x + 4, tbl.y - 17, 4, 3, '#fff8eb');
            const s1 = Math.floor((t * 10 + ti * 3) % 8);
            pen.px(tbl.x - 5 + Math.round(Math.sin(t * 4 + ti)), tbl.y - 19 - s1, 1, 2, rgba('#ffffff', 0.65));
          }
        }
      });
    });

    this.customers.forEach((c) => {
      if (c.state === 'AWAY') return;
      const sitting = c.state === 'WAITING' || c.state === 'DRINKING';
      drawables.push({
        y: c.y + (sitting ? 1 : 0),
        render: () => {
          pen.drawPerson(c.x, c.y, {
            dir: c.dir, walkPhase: c.walk, sitting, cup: c.state === 'DRINKING',
            shirt: c.shirt, pants: c.pants, hair: c.hair, skin: c.skin
          });
        }
      });
    });

    drawables.push({
      y: this.waiter.y,
      render: () => {
        pen.drawPerson(this.waiter.x, this.waiter.y, {
          dir: this.waiter.dir, walkPhase: this.waiter.walk,
          shirt: '#f8fafc', pants: '#0f172a', apron: true, tray: this.waiter.tray
        });
      }
    });

    if (style === 'catcafe_tatami') {
      this.cats.forEach((cat) => {
        drawables.push({
          y: cat.y,
          render: () => {
            const x0 = Math.round(cat.x);
            const y0 = Math.round(cat.y);
            pen.px(x0 - 3, y0 - 4, 6, 4, '#f4a261');
            pen.px(x0 + (cat.dir > 0 ? 2 : -4), y0 - 6, 3, 3, '#f4a261');
            pen.px(x0 - cat.dir * 5, y0 - 6 + Math.round(Math.sin(cat.phase) * 2), 2, 3, '#e76f51');
          }
        });
      });
    }

    drawables.sort((a, b) => a.y - b.y);
    drawables.forEach((d) => d.render());

    if (furn.pendant) {
      [cx - 72, cx, cx + 72].forEach((lx) => {
        pen.px(lx, 0, 1, 16, '#0b090e');
        pen.bevelBox(lx - 4, 16, 9, 4, palette.accent2, '#ffffff', '#582f0e');
        pen.glow(lx, 21, 16, palette.accent, 0.22);
        pen.lightCone(lx, 21, 8, 38, floorY + 20, palette.accent, 0.06);
      });
    }
  }
}

function farHazeCol(palette) {
  return mixHex(palette.sky[palette.sky.length - 1], palette.ground[0], 0.45);
}
