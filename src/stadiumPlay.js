import { rgba } from './pixelHelpers.js';

const HAIRS = ['#1b1412', '#4a2c18', '#8d5524', '#d4a373', '#2b2d42', '#6d2e46'];
const SKINS = ['#f5cfa0', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];

const DIGITS = [
  ['111', '101', '101', '101', '111'],
  ['010', '110', '010', '010', '111'],
  ['111', '001', '111', '100', '111'],
  ['111', '001', '111', '001', '111'],
  ['101', '101', '111', '001', '001'],
  ['111', '100', '111', '001', '111'],
  ['111', '100', '111', '101', '111'],
  ['111', '001', '001', '001', '001'],
  ['111', '101', '111', '101', '111'],
  ['111', '101', '111', '001', '111']
];

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function lerp(a, b, p) {
  return a + (b - a) * p;
}

function smooth(p) {
  const x = clamp(p, 0, 1);
  return x * x * (3 - 2 * x);
}

function playHead(t, seconds) {
  const cycle = Math.floor(t / seconds);
  let phase = (t - cycle * seconds) / seconds;
  if (phase < 0) phase += 1;
  return { cycle, phase };
}

function span(phase, a, b) {
  if (phase < a || phase >= b) return null;
  return (phase - a) / (b - a);
}

function drawDigit(pen, x, y, n, col) {
  const g = DIGITS[Math.abs(n) % 10];
  for (let ry = 0; ry < 5; ry++) {
    for (let rx = 0; rx < 3; rx++) {
      if (g[ry][rx] === '1') pen.px(x + rx * 2, y + ry * 2, 2, 2, col);
    }
  }
}

function tally(cycle, phase, scoreAt, scorerOf) {
  let home = 0;
  let away = 0;
  const add = (i) => {
    const s = scorerOf(i);
    if (s === 'home') home += 1;
    else if (s === 'away') away += 1;
  };
  for (let i = 0; i < cycle; i++) add(i);
  if (phase >= scoreAt) add(cycle);
  return { home: home % 10, away: away % 10 };
}

// Match score board: top-right, below the Sidebar button (the clock lives top-left)
function drawScore(pen, W, home, away, homeCol, awayCol, label) {
  const x = W - 92;
  const y = 18;
  pen.bevelBox(x, y, 78, 18, '#0b1020', '#e2e8f0', '#020617', '#020617');
  pen.px(x + 4, y + 4, 6, 8, homeCol);
  pen.px(x + 32, y + 4, 6, 8, awayCol);
  drawDigit(pen, x + 14, y + 3, home, '#f8fafc');
  drawDigit(pen, x + 42, y + 3, away, '#f8fafc');
  pen.px(x + 62, y + 8, 10, 2, label);
}

function drawCrowd(pen, W, standsTop, t, ballX, energy, home, away) {
  for (let row = 0; row < 6; row++) {
    const sy = standsTop + 3 + row * 7;
    pen.px(0, sy + 5, W, 2, row % 2 === 0 ? '#12162a' : '#0b0e18');
    if (row === 0) {
      for (let aisle = 28; aisle < W - 10; aisle += 46) {
        pen.px(aisle, standsTop, 4, 42, '#1e293b');
      }
    }
    for (let sx = 4; sx < W - 4; sx += 5) {
      if (sx % 46 > 24 && sx % 46 < 32) continue;
      const sideHome = sx < W * 0.5;
      const kit = (sx + row) % 7 === 0 ? '#f8fafc' : (sideHome ? home : away);
      let lift = 0;
      if (energy >= 2) {
        const wave = Math.sin(t * 6.2 - sx * 0.08 + row * 0.35);
        lift = wave > 0 ? -6 : -1;
      } else if (energy >= 1) {
        lift = Math.sin(t * 2.8 + row) > 0 ? -2 : -1;
      } else if (Math.sin(t * 1.3 + sx * 0.04 + row) > 0.93) {
        lift = -1;
      }
      const gaze = ballX > sx + 8 ? 1 : ballX < sx - 8 ? -1 : 0;
      const skin = SKINS[(sx + row) % SKINS.length];
      pen.px(sx, sy + 1 + lift, 3, 3, kit);
      pen.px(sx + 1 + gaze, sy - 1 + lift, 2, 2, skin);
      if (energy >= 2) {
        const up = Math.sin(t * 6.2 - sx * 0.08) > 0;
        if (up) {
          pen.px(sx - 1, sy - 1 + lift, 1, 2, kit);
          pen.px(sx + 3, sy - 1 + lift, 1, 2, kit);
        }
        if ((sx + row) % 3 === 0) {
          const flap = Math.round(Math.sin(t * 9 + sx * 0.2) * 3);
          pen.px(sx + flap, sy - 4 + lift, 4, 2, sideHome ? '#fef08a' : '#ffffff');
        }
      } else if (energy >= 1 && (sx + row) % 4 === 0) {
        pen.px(sx + gaze, sy - 3 + lift, 3, 1, '#f8fafc');
      }
    }
  }
}

function drawBall(pen, x, y, z, color, mark) {
  const lift = Math.round(z);
  pen.px(x - 2, y + 1, 5, 2, 'rgba(0,0,0,0.38)');
  pen.disc(x, y - lift, 3, color);
  if (mark) pen.px(x - 1, y - lift - 1, 2, 1, mark);
}

function person(pen, x, y, t, i, shirt, pants, dir, speed = 11) {
  pen.drawPerson(x, y, {
    dir,
    walkPhase: t * speed + i,
    shirt,
    pants,
    hair: HAIRS[Math.abs(i) % HAIRS.length]
  });
}

export function renderStadiumInterior(pen, theme, W, H, t) {
  const { palette, sport = 'soccer' } = theme;
  const home = theme.home || '#ef4444';
  const away = theme.away || '#2563eb';
  const cx = Math.floor(W / 2);
  const standsTop = Math.floor(H * 0.22);
  const pitchTop = Math.floor(H * 0.46);
  const pitchH = H - pitchTop;
  const midY = pitchTop + pitchH * 0.52;

  pen.px(0, standsTop, W, pitchTop - standsTop, '#141829');
  [0.1, 0.32, 0.68, 0.9].forEach((p) => {
    const lx = Math.floor(W * p);
    pen.px(lx - 1, standsTop - 22, 3, 24, '#334155');
    pen.bevelBox(lx - 8, standsTop - 28, 16, 7, '#f8fafc', '#ffffff', '#94a3b8', '#090910');
    pen.glow(lx, standsTop - 24, 22, '#ffffff', 0.28);
    pen.lightCone(lx, standsTop - 20, 12, 78, pitchTop + 40, '#ffffff', 0.06);
  });

  const script = scriptFor(sport, t, { W, H, cx, pitchTop, pitchH, midY, padX: sport === 'tennis' ? 56 : 24 });
  drawCrowd(pen, W, standsTop, t, script.ball.x, script.energy, home, away);

  pen.px(0, pitchTop - 5, W, 5, '#090910');
  for (let bx = 0; bx < W; bx += 28) {
    const flash = script.energy >= 2 && ((bx / 28) | 0) % 2 === (Math.floor(t * 8) % 2);
    pen.px(bx + 2, pitchTop - 4, 24, 3, flash ? '#fef08a' : palette.accent);
  }
  drawScore(pen, W, script.score.home, script.score.away, home, away, script.energy >= 2 ? '#fef08a' : palette.accent2);

  if (sport === 'soccer') drawSoccer(pen, theme, W, H, t, script, home, away);
  else if (sport === 'cricket') drawCricket(pen, theme, W, H, t, script, home, away);
  else if (sport === 'basketball') drawBasketball(pen, theme, W, H, t, script, home, away);
  else if (sport === 'tennis') drawTennis(pen, theme, W, H, t, script, home, away);
  else if (sport === 'hockey') drawHockey(pen, theme, W, H, t, script, home, away);
  else if (sport === 'volleyball') drawVolleyball(pen, theme, W, H, t, script, home, away);
  else drawBaseball(pen, theme, W, H, t, script, home, away);
}

function scriptFor(sport, t, g) {
  if (sport === 'basketball') return basketballScript(t, g);
  if (sport === 'tennis') return tennisScript(t, g);
  if (sport === 'cricket') return cricketScript(t, g);
  if (sport === 'baseball') return baseballScript(t, g);
  if (sport === 'hockey') return hockeyScript(t, g);
  if (sport === 'volleyball') return volleyballScript(t, g);
  return soccerScript(t, g);
}

function soccerScript(t, g) {
  const { cycle, phase } = playHead(t, 16);
  const homeAttack = cycle % 2 === 0;
  const isGoal = cycle % 3 !== 2;
  const { W, cx, midY, pitchTop, pitchH } = g;
  const padX = 24;
  const left = padX + 30;
  const right = W - padX - 30;
  const own = homeAttack ? left + 36 : right - 36;
  const mid = cx + (homeAttack ? -28 : 28);
  const box = homeAttack ? right - 34 : left + 34;
  const goalX = homeAttack ? right + 4 : left - 4;
  const missX = homeAttack ? right - 8 : left + 8;

  let x;
  let y;
  let z;
  const pass = span(phase, 0, 0.16);
  const dribble = span(phase, 0.16, 0.42);
  const shot = span(phase, 0.42, 0.58);
  const after = span(phase, 0.58, 0.8);
  const reset = span(phase, 0.8, 1);
  if (pass !== null) {
    const p = smooth(pass);
    x = lerp(cx, mid, p);
    y = lerp(midY, midY + (homeAttack ? 14 : -14), p);
    z = Math.sin(p * Math.PI) * 8;
  } else if (dribble !== null) {
    const p = smooth(dribble);
    x = lerp(mid, box, p);
    y = lerp(midY + (homeAttack ? 14 : -14), midY - 4, p);
    z = Math.abs(Math.sin(t * 11)) * 3;
  } else if (shot !== null) {
    const p = shot;
    x = lerp(box, isGoal ? goalX : missX, smooth(p));
    y = lerp(midY - 4, isGoal ? midY - 2 : midY + 16, p);
    z = Math.sin(p * Math.PI) * 20;
  } else if (after !== null) {
    const p = smooth(after);
    if (isGoal) {
      x = goalX;
      y = midY;
      z = 3;
    } else {
      x = lerp(missX, cx, p);
      y = lerp(midY + 16, midY, p);
      z = Math.sin(p * Math.PI) * 8;
    }
  } else {
    const p = smooth(reset || 0);
    x = lerp(isGoal ? goalX : cx, cx, p);
    y = midY;
    z = 1;
  }

  const attackPush = phase > 0.12 && phase < 0.58 ? 0.1 : 0;
  const dir = homeAttack ? 1 : -1;
  const homeSlots = [
    [0.24, 0.34],
    [0.32, 0.62],
    [0.48, 0.4],
    [0.6, 0.68]
  ].map(([fx, fy]) => [fx + attackPush * dir, fy]);
  const awaySlots = [
    [0.76, 0.32],
    [0.68, 0.58],
    [0.84, 0.44],
    [0.62, 0.72]
  ].map(([fx, fy]) => [fx + attackPush * dir * 0.4, fy]);

  const slotXY = (fx, fy) => [
    padX + clamp(fx, 0.08, 0.92) * (W - padX * 2),
    pitchTop + 18 + fy * (pitchH - 36)
  ];

  const players = [];
  const carrierTeam = homeAttack ? 'home' : 'away';
  homeSlots.forEach((s, i) => {
    let [px, py] = slotXY(s[0], s[1]);
    if (carrierTeam === 'home' && i === 1 && phase < 0.5) {
      px = x - 8 * dir;
      py = y + 2;
    }
    if (homeAttack && i === 3 && phase >= 0.4 && phase < 0.62) {
      px = lerp(px, goalX - 16, smooth((phase - 0.4) / 0.2));
    }
    players.push({ x: px, y: py, team: 'home', i });
  });
  awaySlots.forEach((s, i) => {
    let [px, py] = slotXY(s[0], s[1]);
    if (carrierTeam === 'away' && i === 1 && phase < 0.5) {
      px = x - 8 * dir;
      py = y + 2;
    }
    if (!homeAttack && i === 3 && phase >= 0.4 && phase < 0.62) {
      px = lerp(px, goalX + 16, smooth((phase - 0.4) / 0.2));
    }
    const ballPull = phase > 0.2 && phase < 0.6 ? 0.22 : 0.08;
    px = lerp(px, x, ballPull);
    players.push({ x: px, y: py, team: 'away', i });
  });

  const defendLeft = x < cx;
  const dive = span(phase, 0.45, 0.62);
  let leftY = lerp(midY, y, defendLeft ? 0.45 : 0.12);
  let rightY = lerp(midY, y, defendLeft ? 0.12 : 0.45);
  if (dive !== null) {
    if (homeAttack) rightY = lerp(midY, isGoal ? midY - 20 : y, smooth(dive));
    else leftY = lerp(midY, isGoal ? midY + 20 : y, smooth(dive));
  }

  const energy = isGoal && phase >= 0.56 && phase < 0.84 ? 2 : phase >= 0.38 && phase < 0.6 ? 1 : 0;
  const score = tally(cycle, phase, 0.58, (i) => (i % 3 === 2 ? null : i % 2 === 0 ? 'home' : 'away'));
  return {
    ball: { x, y, z, color: '#ffffff', mark: '#111111' },
    players,
    keepers: [
      { x: padX + 6, y: leftY, shirt: '#facc15' },
      { x: W - padX - 6, y: rightY, shirt: '#4ade80' }
    ],
    energy,
    score,
    isGoal,
    phase,
    homeAttack
  };
}

function drawSoccer(pen, theme, W, H, t, script, home, away) {
  const pitchTop = Math.floor(H * 0.46);
  const pitchH = H - pitchTop;
  const cx = Math.floor(W / 2);
  const padX = 24;
  const stripeW = 24;
  for (let x = 0; x < W; x += stripeW) {
    pen.px(x, pitchTop, stripeW, pitchH, ((x / stripeW) | 0) % 2 === 0 ? '#1b6b3a' : '#217d44');
  }
  pen.px(padX, pitchTop + 8, W - padX * 2, 2, '#f8fafc');
  pen.px(padX, H - 10, W - padX * 2, 2, '#f8fafc');
  pen.px(cx - 1, pitchTop + 8, 2, pitchH - 18, '#f8fafc');
  const ringY = pitchTop + Math.floor(pitchH * 0.5);
  for (let a = 0; a < 48; a++) {
    const ang = (a / 48) * Math.PI * 2;
    pen.px(cx + Math.round(Math.cos(ang) * 26), ringY + Math.round(Math.sin(ang) * 16), 2, 1, '#f8fafc');
  }
  const goalY = pitchTop + Math.floor(pitchH * 0.34);
  const goalH = 34;
  pen.bevelBox(padX - 10, goalY, 10, goalH, rgba('#ffffff', 0.25), '#ffffff', '#cbd5e1', '#ffffff');
  pen.bevelBox(W - padX, goalY, 10, goalH, rgba('#ffffff', 0.25), '#ffffff', '#cbd5e1', '#ffffff');
  if (script.isGoal && script.phase > 0.55 && script.phase < 0.66) {
    const gx = script.homeAttack ? W - padX : padX;
    pen.glow(gx, goalY + 16, 18, '#ffffff', 0.45);
  }

  script.keepers.forEach((k, i) => {
    person(pen, k.x, k.y, t, i + 3, k.shirt, '#0f172a', i === 0 ? 1 : -1, 6);
  });
  script.players.forEach((p) => {
    const shirt = p.team === 'home' ? home : away;
    const pants = p.team === 'home' ? '#f8fafc' : '#e2e8f0';
    person(pen, p.x, p.y, t, p.i + (p.team === 'home' ? 0 : 4), shirt, pants, script.ball.x > p.x ? 1 : -1);
  });
  drawBall(pen, script.ball.x, script.ball.y, script.ball.z, '#ffffff', '#111111');
}

function basketballScript(t, g) {
  const { cycle, phase } = playHead(t, 12);
  const toRight = cycle % 2 === 0;
  const scored = cycle % 3 !== 2;
  const { W, midY, pitchTop } = g;
  const padX = 28;
  const rimY = pitchTop + 42;
  const startX = toRight ? padX + 36 : W - padX - 36;
  const wingX = toRight ? W - padX - 78 : padX + 78;
  const rimX = toRight ? W - padX - 4 : padX + 4;
  const laneY = midY + (cycle % 2 === 0 ? -10 : 12);

  let x;
  let y;
  let z;
  const drive = span(phase, 0, 0.42);
  const pass = span(phase, 0.42, 0.55);
  const shot = span(phase, 0.55, 0.74);
  const finish = span(phase, 0.74, 1);
  if (drive !== null) {
    const p = smooth(drive);
    x = lerp(startX, wingX, p);
    y = lerp(midY + 8, laneY, p);
    z = Math.abs(Math.sin(t * 10)) * 7;
  } else if (pass !== null) {
    const p = pass;
    x = lerp(wingX, toRight ? rimX - 22 : rimX + 22, smooth(p));
    y = lerp(laneY, rimY + 6, p);
    z = 6 + Math.sin(p * Math.PI) * 10;
  } else if (shot !== null) {
    const p = shot;
    x = lerp(toRight ? rimX - 22 : rimX + 22, rimX, smooth(p));
    y = rimY + 4;
    z = Math.sin(p * Math.PI) * 28 + 4;
  } else {
    const p = smooth(finish || 0);
    if (scored) {
      x = rimX;
      y = rimY + lerp(4, 18, p);
      z = lerp(6, 0, p);
    } else {
      x = lerp(rimX, toRight ? rimX - 30 : rimX + 30, p);
      y = rimY + 10;
      z = Math.abs(Math.sin(p * Math.PI)) * 8;
    }
  }

  const players = [];
  for (let i = 0; i < 3; i++) {
    const handler = i === 0 && phase < 0.5;
    const shooter = i === 1 && phase >= 0.42;
    let px = handler || (shooter && phase < 0.74) ? x - (toRight ? 8 : -8) : (toRight ? padX + 50 + i * 28 : W - padX - 50 - i * 28);
    let py = handler || shooter ? y + 4 : pitchTop + 30 + i * 18;
    if (!handler && !shooter) {
      px = lerp(px, x, 0.25);
    }
    players.push({ x: px, y: py, team: 'home', i });
    const defX = toRight ? x + 16 : x - 16;
    players.push({
      x: i === 0 ? defX : lerp(defX, toRight ? rimX - 10 : rimX + 10, 0.35 + i * 0.1),
      y: y + (i - 1) * 16,
      team: 'away',
      i
    });
  }

  const energy = scored && phase >= 0.7 && phase < 0.92 ? 2 : phase >= 0.5 && phase < 0.74 ? 1 : 0;
  const score = tally(cycle, phase, 0.74, (i) => (i % 3 === 2 ? null : i % 2 === 0 ? 'home' : 'away'));
  return { ball: { x, y, z, color: '#f97316' }, players, energy, score, scored, phase, toRight, rimX, rimY };
}

function drawBasketball(pen, theme, W, H, t, script, home, away) {
  const pitchTop = Math.floor(H * 0.46);
  const pitchH = H - pitchTop;
  const cx = Math.floor(W / 2);
  const padX = 28;
  pen.px(0, pitchTop, W, pitchH, '#b45309');
  for (let y = pitchTop; y < H; y += 6) pen.px(0, y, W, 1, rgba('#78350f', 0.35));
  pen.px(padX, pitchTop + 8, W - padX * 2, 2, '#fef3c7');
  pen.px(padX, H - 10, W - padX * 2, 2, '#fef3c7');
  pen.px(cx - 1, pitchTop + 8, 2, pitchH - 18, '#fef3c7');
  pen.bevelBox(padX, pitchTop + 26, 44, 48, home, '#fef3c7', '#fef3c7');
  pen.bevelBox(W - padX - 44, pitchTop + 26, 44, 48, away, '#fef3c7', '#fef3c7');
  pen.px(padX - 4, pitchTop + 28, 3, 28, '#e2e8f0');
  pen.px(padX - 1, pitchTop + 40, 8, 3, '#f97316');
  pen.px(W - padX + 1, pitchTop + 28, 3, 28, '#e2e8f0');
  pen.px(W - padX - 7, pitchTop + 40, 8, 3, '#f97316');
  if (script.scored && script.phase > 0.68 && script.phase < 0.8) {
    pen.glow(script.rimX, script.rimY, 12, '#ffffff', 0.4);
  }
  script.players.forEach((p) => {
    person(pen, p.x, p.y, t, p.i + (p.team === 'home' ? 0 : 5), p.team === 'home' ? home : away, '#0f172a', script.ball.x >= p.x ? 1 : -1, 12);
  });
  drawBall(pen, script.ball.x, script.ball.y, script.ball.z, '#f97316', '#7c2d12');
}

function tennisScript(t, g) {
  const { cycle, phase } = playHead(t, 9);
  const { W, cx, midY, pitchTop, pitchH } = g;
  const padX = 56;
  const leftX = padX + 18;
  const rightX = W - padX - 18;
  const shots = [
    { a: 0, b: 0.28, x0: leftX, y0: midY - 8, x1: rightX - 8, y1: midY + 14 },
    { a: 0.28, b: 0.56, x0: rightX - 8, y0: midY + 14, x1: leftX + 6, y1: midY - 16 },
    { a: 0.56, b: 0.82, x0: leftX + 6, y0: midY - 16, x1: rightX, y1: midY + 20 }
  ];
  let x = cx;
  let y = midY;
  let z = 2;
  let active = shots[0];
  shots.forEach((s) => {
    const p = span(phase, s.a, s.b);
    if (p !== null) {
      active = s;
      x = lerp(s.x0, s.x1, smooth(p));
      y = lerp(s.y0, s.y1, p);
      z = Math.sin(p * Math.PI) * 16;
    }
  });
  if (phase >= 0.82) {
    const p = (phase - 0.82) / 0.18;
    x = lerp(rightX, rightX - 10, p);
    y = lerp(midY + 20, midY + 28, p);
    z = Math.max(0, 8 - p * 10);
  }
  const leftY = phase < active.b && active.x0 < cx ? lerp(midY, active.y0, 0.8) : lerp(midY, y, x < cx ? 0.75 : 0.15);
  const rightY = phase < active.b && active.x0 > cx ? lerp(midY, active.y0, 0.8) : lerp(midY, y, x > cx ? 0.75 : 0.15);
  const energy = phase >= 0.78 && phase < 0.95 ? 2 : phase >= 0.5 ? 1 : 0;
  const score = tally(cycle, phase, 0.82, (i) => (i % 2 === 0 ? 'home' : 'away'));
  return {
    ball: { x, y, z, color: '#bef264' },
    players: [
      { x: leftX, y: leftY, team: 'home', i: 0 },
      { x: rightX, y: rightY, team: 'away', i: 1 }
    ],
    energy,
    score,
    phase
  };
}

function drawTennis(pen, theme, W, H, t, script) {
  const pitchTop = Math.floor(H * 0.46);
  const pitchH = H - pitchTop;
  const cx = Math.floor(W / 2);
  const padX = 56;
  pen.px(0, pitchTop, W, pitchH, '#1d4ed8');
  pen.bevelBox(padX, pitchTop + 10, W - padX * 2, pitchH - 22, '#0284c7', '#ffffff', '#ffffff', '#ffffff');
  pen.px(padX + 26, pitchTop + 10, 2, pitchH - 22, '#ffffff');
  pen.px(W - padX - 28, pitchTop + 10, 2, pitchH - 22, '#ffffff');
  pen.px(padX + 26, pitchTop + Math.floor(pitchH * 0.5), W - (padX + 26) * 2, 2, '#ffffff');
  pen.px(cx - 1, pitchTop + 6, 3, pitchH - 12, '#e2e8f0');
  pen.bevelBox(cx - 6, pitchTop - 10, 12, 14, '#334155', '#94a3b8', '#0f172a');
  script.players.forEach((p) => {
    pen.drawPerson(p.x, p.y, {
      dir: p.team === 'home' ? 1 : -1,
      walkPhase: t * 8 + p.i,
      shirt: p.team === 'home' ? '#ffffff' : '#f43f5e',
      pants: p.team === 'home' ? '#0f172a' : '#ffffff',
      racket: true
    });
  });
  drawBall(pen, script.ball.x, script.ball.y, script.ball.z, '#bef264', '#365314');
}

function cricketScript(t, g) {
  const { cycle, phase } = playHead(t, 8);
  const { cx, midY, pitchTop } = g;
  const boundary = cycle % 3 !== 2;
  const stripY = midY;
  let x = cx - 70;
  let y = stripY;
  let z = 1;
  const run = span(phase, 0, 0.32);
  const flight = span(phase, 0.32, 0.5);
  const hit = span(phase, 0.5, 0.78);
  if (run !== null) {
    x = lerp(cx - 78, cx - 36, smooth(run));
    y = stripY + 8;
    z = 1;
  } else if (flight !== null) {
    x = lerp(cx - 36, cx + 34, flight);
    y = stripY + 4;
    z = Math.sin(flight * Math.PI) * 7;
  } else if (hit !== null) {
    const p = hit;
    x = lerp(cx + 34, boundary ? cx - 120 : cx + 70, smooth(p));
    y = lerp(stripY, boundary ? pitchTop + 18 : stripY + 20, p);
    z = Math.sin(p * Math.PI) * (boundary ? 26 : 10);
  } else {
    x = cx - 70;
    y = stripY;
    z = 1;
  }
  const field = [
    [cx - 110, pitchTop + 24],
    [cx + 96, pitchTop + 26],
    [cx - 90, g.H - 18],
    [cx + 100, g.H - 20],
    [cx, pitchTop + 16]
  ].map(([fx, fy], i) => {
    const chase = hit !== null ? 0.55 : 0.05;
    return { x: lerp(fx, x, chase), y: lerp(fy, y, chase * 0.4), i };
  });
  const energy = boundary && phase >= 0.62 && phase < 0.9 ? 2 : phase >= 0.45 && phase < 0.7 ? 1 : 0;
  const score = tally(cycle, phase, 0.7, (i) => (i % 3 === 2 ? null : 'home'));
  return {
    ball: { x, y, z, color: '#dc2626' },
    field,
    bowlerX: run !== null ? lerp(cx - 78, cx - 36, smooth(run)) : cx - 36,
    batterSwing: phase >= 0.48 && phase < 0.6,
    energy,
    score,
    phase,
    stripY
  };
}

function drawCricket(pen, theme, W, H, t, script, home) {
  const pitchTop = Math.floor(H * 0.46);
  const pitchH = H - pitchTop;
  const cx = Math.floor(W / 2);
  pen.px(0, pitchTop, W, pitchH, '#166534');
  pen.disc(cx, pitchTop + Math.floor(pitchH * 0.52), Math.floor(pitchH * 0.42), '#15803d');
  const stripW = 86;
  const stripY = script.stripY - 8;
  pen.bevelBox(cx - stripW / 2, stripY, stripW, 18, '#d4a373', '#faedcd', '#b07d4f');
  pen.px(cx - stripW / 2 + 12, stripY, 2, 18, '#ffffff');
  pen.px(cx + stripW / 2 - 14, stripY, 2, 18, '#ffffff');
  pen.px(cx - stripW / 2 + 6, stripY + 3, 2, 8, '#fef3c7');
  pen.px(cx + stripW / 2 - 8, stripY + 3, 2, 8, '#fef3c7');
  person(pen, script.bowlerX, stripY + 12, t, 1, '#f8fafc', '#f8fafc', 1, 12);
  pen.drawPerson(cx + stripW / 2 - 12, stripY + 14, {
    dir: -1,
    walkPhase: script.batterSwing ? t * 16 : 0,
    shirt: home,
    pants: '#f8fafc',
    racket: true
  });
  script.field.forEach((f) => {
    person(pen, f.x, f.y, t, f.i, '#f8fafc', '#e2e8f0', f.x < script.ball.x ? 1 : -1, 7);
  });
  drawBall(pen, script.ball.x, script.ball.y, script.ball.z, '#dc2626', '#fff');
}

function baseballScript(t, g) {
  const { cycle, phase } = playHead(t, 11);
  const { cx, pitchTop, H } = g;
  const dy = pitchTop + Math.floor((H - pitchTop) * 0.55);
  const caught = cycle % 3 === 2;
  let x = cx + 46;
  let y = dy;
  let z = 2;
  const pitch = span(phase, 0.08, 0.28);
  const fly = span(phase, 0.28, 0.62);
  const back = span(phase, 0.62, 0.88);
  if (phase < 0.08) {
    x = cx + 46;
    y = dy - 2;
    z = 2;
  } else if (pitch !== null) {
    x = lerp(cx + 46, cx - 2, smooth(pitch));
    y = lerp(dy - 2, dy + 30, pitch);
    z = 4 + Math.sin(pitch * Math.PI) * 6;
  } else if (fly !== null) {
    x = lerp(cx, caught ? cx + 70 : cx - 64, smooth(fly));
    y = lerp(dy + 28, caught ? dy - 6 : pitchTop + 14, fly);
    z = Math.sin(fly * Math.PI) * 34;
  } else if (back !== null) {
    x = lerp(caught ? cx + 70 : cx - 64, cx + 46, smooth(back));
    y = lerp(caught ? dy - 6 : pitchTop + 18, dy, back);
    z = 3 + Math.sin(back * Math.PI) * 8;
  }
  const fielderX = lerp(cx + 62, x, fly !== null || (back !== null && back < 0.35) ? 0.8 : 0.1);
  const fielderY = lerp(dy - 8, y, fly !== null ? 0.7 : 0.1);
  const energy = !caught && phase >= 0.5 && phase < 0.8 ? 2 : phase >= 0.25 && phase < 0.55 ? 1 : 0;
  const score = tally(cycle, phase, 0.55, (i) => (i % 3 === 2 ? null : 'home'));
  return { ball: { x, y, z, color: '#ffffff' }, fielderX, fielderY, dy, energy, score, phase, caught };
}

function drawBaseball(pen, theme, W, H, t, script, home, away) {
  const pitchTop = Math.floor(H * 0.46);
  const pitchH = H - pitchTop;
  const cx = Math.floor(W / 2);
  const dy = script.dy;
  pen.px(0, pitchTop, W, pitchH, '#15803d');
  for (let r = -36; r <= 36; r++) {
    const spanW = 54 - Math.abs(r) * 1.35;
    if (spanW > 0) pen.px(cx - spanW, dy + r, spanW * 2, 1, '#b45309');
  }
  [[0, 32], [46, -2], [0, -34], [-50, -2]].forEach(([dx, dry]) => {
    pen.px(cx + dx, dy + dry, 5, 4, '#ffffff');
  });
  pen.disc(cx, dy, 4, '#92400e');
  person(pen, cx + 8, dy + 4, t, 0, home, '#f8fafc', 1, 4);
  pen.drawPerson(cx - 6, dy + 32, { dir: 1, walkPhase: script.phase > 0.22 && script.phase < 0.34 ? t * 14 : t * 2, shirt: away, pants: '#f8fafc', racket: true });
  const rx = script.phase < 0.28 ? cx + 48 : script.phase < 0.5 ? cx - 40 : script.phase < 0.75 ? cx - 48 : cx + 40;
  const ry = script.phase < 0.28 ? dy + 30 : script.phase < 0.5 ? dy - 20 : script.phase < 0.75 ? dy - 30 : dy + 8;
  person(pen, rx, ry, t, 2, away, '#f8fafc', script.phase < 0.5 ? 1 : -1, 13);
  person(pen, script.fielderX, script.fielderY, t, 4, away, '#f8fafc', script.ball.x > script.fielderX ? 1 : -1, 12);
  drawBall(pen, script.ball.x, script.ball.y, script.ball.z, '#ffffff', '#dc2626');
}

function hockeyScript(t, g) {
  const { cycle, phase } = playHead(t, 10);
  const scored = cycle % 3 !== 2;
  const toRight = cycle % 2 === 0;
  const { W, cx, midY } = g;
  const padX = 26;
  const a = toRight ? padX + 40 : W - padX - 40;
  const b = toRight ? cx - 10 : cx + 10;
  const c = toRight ? W - padX - 36 : padX + 36;
  const net = toRight ? W - padX - 4 : padX + 4;
  let x = a;
  let y = midY;
  const pass1 = span(phase, 0.05, 0.24);
  const pass2 = span(phase, 0.28, 0.48);
  const shot = span(phase, 0.5, 0.68);
  if (pass1 !== null) {
    x = lerp(a, b, smooth(pass1));
    y = lerp(midY + 12, midY - 8, pass1);
  } else if (phase < 0.28) {
    x = b;
    y = midY - 8;
  } else if (pass2 !== null) {
    x = lerp(b, c, smooth(pass2));
    y = lerp(midY - 8, midY + 6, pass2);
  } else if (phase < 0.5) {
    x = c;
    y = midY + 6;
  } else if (shot !== null) {
    x = lerp(c, scored ? net : (toRight ? net - 14 : net + 14), smooth(shot));
    y = lerp(midY + 6, scored ? midY : midY - 14, shot);
  } else {
    const p = smooth((phase - 0.68) / 0.32);
    x = lerp(scored ? net : c, cx, p);
    y = midY;
  }
  const z = shot !== null ? Math.sin(shot * Math.PI) * 4 : 1;
  const spots = [a, b, c].map((sx, i) => {
    const hold = (i === 0 && phase < 0.26) || (i === 1 && phase >= 0.22 && phase < 0.5) || (i === 2 && phase >= 0.46);
    return { x: hold ? x - (toRight ? 8 : -8) : sx, y: hold ? y : midY + (i - 1) * 14, i, team: 'home' };
  });
  const goalieX = toRight ? W - padX - 8 : padX + 8;
  const goalieY = lerp(midY, y, phase > 0.48 ? 0.7 : 0.2);
  const energy = scored && phase >= 0.64 && phase < 0.88 ? 2 : phase >= 0.48 && phase < 0.68 ? 1 : 0;
  const score = tally(cycle, phase, 0.66, (i) => (i % 3 === 2 ? null : i % 2 === 0 ? 'home' : 'away'));
  return { ball: { x, y, z, color: '#111111' }, spots, goalieX, goalieY, energy, score, phase, toRight };
}

function drawHockey(pen, theme, W, H, t, script, home, away) {
  const pitchTop = Math.floor(H * 0.46);
  const pitchH = H - pitchTop;
  const cx = Math.floor(W / 2);
  const padX = 26;
  pen.px(0, pitchTop, W, pitchH, '#e0f2fe');
  for (let y = pitchTop; y < H; y += 5) pen.px(0, y, W, 1, rgba('#7dd3fc', 0.35));
  pen.px(cx - 1, pitchTop + 6, 3, pitchH - 14, '#dc2626');
  pen.px(cx - 70, pitchTop + 8, 2, pitchH - 18, '#1d4ed8');
  pen.px(cx + 68, pitchTop + 8, 2, pitchH - 18, '#1d4ed8');
  pen.bevelBox(padX - 8, pitchTop + 28, 10, 36, rgba('#ffffff', 0.4), '#ffffff', '#94a3b8');
  pen.bevelBox(W - padX - 2, pitchTop + 28, 10, 36, rgba('#ffffff', 0.4), '#ffffff', '#94a3b8');
  pen.disc(cx, pitchTop + pitchH * 0.5, 16, rgba('#ffffff', 0.35));
  script.spots.forEach((p) => {
    person(pen, p.x, p.y, t, p.i, home, '#0f172a', script.toRight ? 1 : -1, 10);
  });
  [[script.toRight ? padX + 48 : W - padX - 48, script.ball.y - 16], [script.toRight ? W - padX - 40 : padX + 40, script.ball.y + 12]].forEach(([x, y], i) => {
    person(pen, x, y, t, i + 4, away, '#e2e8f0', script.ball.x > x ? 1 : -1, 9);
  });
  person(pen, script.goalieX, script.goalieY, t, 8, '#f8fafc', '#334155', script.toRight ? -1 : 1, 4);
  drawBall(pen, script.ball.x, script.ball.y, script.ball.z, '#111827', '#e2e8f0');
}

function volleyballScript(t, g) {
  const { cycle, phase } = playHead(t, 8);
  const { W, cx, midY } = g;
  const padX = 36;
  const left = padX + 28;
  const right = W - padX - 28;
  const toRight = cycle % 2 === 0;
  const x0 = toRight ? left : right;
  const x1 = toRight ? cx - 16 : cx + 16;
  const x2 = toRight ? right : left;
  let x = x0;
  let y = midY;
  let z = 2;
  const serve = span(phase, 0.04, 0.28);
  const set = span(phase, 0.28, 0.5);
  const spike = span(phase, 0.5, 0.74);
  if (serve !== null) {
    x = lerp(x0, x1, smooth(serve));
    y = midY - 6;
    z = Math.sin(serve * Math.PI) * 18;
  } else if (set !== null) {
    x = lerp(x1, toRight ? cx + 10 : cx - 10, set);
    y = midY + 4;
    z = 8 + Math.sin(set * Math.PI) * 14;
  } else if (spike !== null) {
    x = lerp(toRight ? cx + 10 : cx - 10, x2, smooth(spike));
    y = lerp(midY - 8, midY + 10, spike);
    z = Math.sin(Math.min(1, spike * 1.2) * Math.PI) * 22;
  } else if (phase >= 0.74) {
    x = x2;
    y = midY + 16;
    z = 0;
  }
  const recv = spike !== null ? lerp(x2, x, 0.85) : x2;
  const energy = phase >= 0.7 && phase < 0.92 ? 2 : phase >= 0.45 ? 1 : 0;
  const score = tally(cycle, phase, 0.74, (i) => (i % 2 === 0 ? 'home' : 'away'));
  return {
    ball: { x, y, z, color: '#f8fafc' },
    left: [
      { x: left, y: midY - 16, i: 0 },
      { x: phase < 0.5 && toRight ? x : left + 16, y: midY + 8, i: 1 }
    ],
    right: [
      { x: right, y: midY - 12, i: 2 },
      { x: !toRight && phase < 0.5 ? x : recv, y: midY + 10, i: 3 }
    ],
    energy,
    score,
    phase
  };
}

function drawVolleyball(pen, theme, W, H, t, script, home, away) {
  const pitchTop = Math.floor(H * 0.46);
  const pitchH = H - pitchTop;
  const cx = Math.floor(W / 2);
  const padX = 36;
  pen.px(0, pitchTop, W, pitchH, '#f59e0b');
  pen.px(padX, pitchTop + 12, W - padX * 2, pitchH - 24, '#fde68a');
  pen.px(padX, pitchTop + 12, W - padX * 2, 2, '#ffffff');
  pen.px(padX, H - 14, W - padX * 2, 2, '#ffffff');
  pen.px(cx - 1, pitchTop + 4, 3, pitchH - 8, '#f8fafc');
  pen.px(cx - 18, pitchTop + 2, 36, 3, '#ffffff');
  script.left.forEach((p) => person(pen, p.x, p.y, t, p.i, home, '#7f1d1d', 1, 8));
  script.right.forEach((p) => person(pen, p.x, p.y, t, p.i, away, '#1e3a8a', -1, 8));
  drawBall(pen, script.ball.x, script.ball.y, script.ball.z, '#ffffff', '#f97316');
}
