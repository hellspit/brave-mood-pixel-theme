// Artwork for the pixel pets. Each pet is drawn from simple jointed shapes into a tiny buffer, then
// snapped to crisp pixels with an outline, so they move smoothly and stay readable at small sizes.
// Units: 1 = one pet pixel at zoom 1. Feet are at (0, 0), up is negative y, facing right.
import { hexToRgb, mixHex } from './pixelHelpers.js';
import { costume } from './petCostumes.js';

export const CELL = { w: 92, h: 80, ox: 46, oy: 70 };

const MIDDLE = 17; // height pets turn around when they lean or fly a loop

const darker = (c, t = 0.25) => mixHex(c, '#1a1020', t);
const TAU = Math.PI * 2;
const INK = '#1d1522';

class Brush {
  constructor(ctx, zoom) {
    this.ctx = ctx;
    this.zoom = zoom;
  }

  el(x, y, rx, ry, color, rot = 0) {
    const c = this.ctx;
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
    c.fill();
  }

  // Whatever the pet has on its head: every drawing says where that is and half its size
  wear(x, y, rx, ry) {
    if (this.costume) this.costume.draw(this, x, y, rx, ry, this.time);
  }

  // Thick rounded line through 2 points, or a bend through 3
  line(pts, w, color) {
    const c = this.ctx;
    c.strokeStyle = color;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    if (pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    else c.lineTo(pts[2], pts[3]);
    c.stroke();
  }

  poly(pts, color) {
    const c = this.ctx;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fill();
  }

  // Detail snapped to whole pixels (eyes, noses) so it never blurs
  dot(x, y, w, h, color) {
    const c = this.ctx;
    const m = c.getTransform();
    const px = m.a * x + m.c * y + m.e;
    const py = m.b * x + m.d * y + m.f;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = color;
    c.fillRect(Math.round(px), Math.round(py), Math.max(1, Math.round(w * this.zoom)), Math.max(1, Math.round(h * this.zoom)));
    c.restore();
  }

  at(x, y, rot, fn) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    fn();
    c.restore();
  }
}

function eye(b, x, y, p, color = INK, h = 3) {
  if (p.eye === 'closed') b.dot(x - 1, y + 1, 3, 1, color);
  else if (p.eye === 'happy') {
    b.dot(x - 1, y + 1, 1, 1, color);
    b.dot(x, y, 1, 1, color);
    b.dot(x + 1, y + 1, 1, 1, color);
  } else {
    b.dot(x, y - 1, 2, h, color);
    b.dot(x, y - 1, 1, 1, '#ffffff');
  }
}

const MOVING = new Set(['walk', 'run', 'stalk']);
const SITTING = new Set(['sit', 'groom', 'eat', 'bark', 'happy', 'swat', 'sad']);

// Shared four-legged body. `s` gives proportions and the species' own head, tail and markings.
function quad(b, p, s) {
  const { L, R, leg, legW, col } = s;
  const head = (x, y, pose) => {
    s.head(b, x, y, pose);
    b.wear(x + 0.6, y, s.headR, s.headR * 0.84);
  };
  const near = col.leg || col.body;
  const far = darker(near, 0.28);
  const foot = col.foot || near;

  if (p.act === 'sleep') {
    const br = Math.sin(p.t * 2) * 0.5;
    b.el(-1, -R * 0.85 - br / 2, L + 1, R * 0.9 + br, col.body);
    if (s.marks) s.marks(b, -1, -R * 0.85, 'sleep');
    s.tail(b, -L + 1, -3, p, 'sleep');
    head(L * 0.62, -s.headR * 0.8, { ...p, eye: 'closed' });
    return;
  }

  if (SITTING.has(p.act) && !p.air) {
    s.tail(b, -L * 0.55, -3, p, 'sit');
    b.line([3, -leg - 3, 5.5, -1], legW, far);
    b.el(-1.5, -R - 2.5, R * 0.95, R + 3, col.body, 0.28);
    b.el(-L * 0.35, -R * 0.62, R * 0.85, R * 0.68, col.body);
    if (s.marks) s.marks(b, -1.5, -R - 3, 'sit');
    b.line([-L * 0.4, -1.2, L * 0.1, -1.2], 2.6, foot);
    if (p.act === 'groom') {
      const k = Math.sin(p.t * 9) * 1.6;
      b.line([3, -leg - 2, 8, -leg - 4, 8, -leg - 8 + k], legW, near);
    } else if (p.act === 'swat') {
      const k = Math.sin(p.t * 22) * 3.5;
      b.line([3, -leg - 3, 9, -leg - 5, 14, -leg - 5 + k], legW, near);
      b.line([14, -leg - 5 + k, 15, -leg - 5 + k], legW + 0.6, foot);
    } else {
      b.line([2, -leg - 2, 3, -1.2], legW, near);
      b.line([3, -1.2, 4.2, -1.2], legW, foot);
    }
    const nod = (p.nod || 0) + (p.act === 'groom' ? 1.5 + Math.sin(p.t * 9) : p.act === 'eat' ? Math.sin(p.t * 8) * 0.6 : p.act === 'sad' ? 3.5 : 0);
    head(3.5, -R * 2 - s.headR * 0.95 - 2 + nod, p);
    return;
  }

  const moving = MOVING.has(p.act);
  const low = p.act === 'stalk' ? leg * 0.42 : 0;
  const stride = p.act === 'run' ? 5 : 3;
  const bob = moving ? Math.abs(Math.sin(p.gait)) * (p.act === 'run' ? 2 : 0.9) : Math.sin(p.t * 2.2) * 0.3;
  const by = -leg - R * 0.72 + low - bob;
  const tilt = p.air ? p.tilt || 0 : 0;

  b.at(0, 0, tilt, () => {
    s.tail(b, -L + 1.5, by - 1, p, p.air ? 'air' : 'stand');
    const drawLeg = (x, off, color, pad) => {
      let fx = x;
      let fy = -1;
      if (p.air) {
        fx = x + (x > 0 ? 5 : -5);
        fy = -2.5;
      } else if (moving) {
        fx = x + Math.sin(p.gait + off) * stride;
        fy = -1 - Math.max(0, Math.cos(p.gait + off)) * (p.act === 'run' ? 3 : 1.8);
      }
      b.line([x, by + 1, fx, fy], legW, color);
      b.line([fx, fy, fx + 1.1, fy], legW, pad);
    };
    const padFar = col.foot ? darker(col.foot, 0.2) : far;
    drawLeg(-L * 0.5 + 2, Math.PI, far, padFar);
    drawLeg(L * 0.55 + 2, 0, far, padFar);
    b.el(0, by, L, R, col.body);
    if (s.marks) s.marks(b, 0, by, 'stand');
    drawLeg(-L * 0.6, 0, near, foot);
    drawLeg(L * 0.5, Math.PI, near, foot);
    const reach = p.act === 'stalk' ? 3 : 0;
    head(L * 0.78 + reach, by - s.headR * 0.85 + reach * 1.2 + (p.nod || 0), p);
  });
}

// ---------- Cat: orange tabby ----------
function cat(b, p) {
  const C = { body: '#f4a24c', dark: '#cf7429', light: '#ffe9cf', foot: '#ffe9cf' };
  quad(b, p, {
    L: 11, R: 6, leg: 6, legW: 3, headR: 8, col: C,
    marks(b2, x, y, pose) {
      if (pose === 'sit') {
        b2.el(x + 4, y + 2, 2.6, 5, C.light, 0.2);
        [-4, -0.5, 3].forEach((d) => b2.line([x - 6, y + d, x - 3, y + d + 0.6], 1.4, C.dark));
      } else {
        [-5, -1, 3].forEach((d) => b2.line([x + d, y - 5.4, x + d - 0.6, y - 1.8], 1.5, C.dark));
        b2.el(x + 2, y + 4.4, 7, 1.6, C.light);
      }
    },
    tail(b2, x, y, p2, pose) {
      const w = p2.wag ?? Math.sin(p2.t * (p2.act === 'stalk' ? 9 : 2.4)) * 3;
      if (pose === 'sleep') b2.line([x, y, x + 2, y + 4, x + 14, y + 2], 3, C.dark);
      else if (pose === 'sit') b2.line([x, y + 1, x - 9, y + 2, x - 9 + w, y - 6], 3, C.body);
      else {
        b2.line([x, y, x - 8, y - 1, x - 7 + w, y - 12], 3, C.body);
        b2.line([x - 7 + w, y - 12, x - 7 + w, y - 11], 3, C.dark);
      }
    },
    head(b2, x, y, p2) {
      b2.poly([x - 7.5, y - 2, x - 6.6, y - 11, x - 0.5, y - 6], C.body);
      b2.poly([x + 7.5, y - 2, x + 7.2, y - 11, x + 1.5, y - 6], C.body);
      b2.poly([x - 5.8, y - 4, x - 5.4, y - 8.6, x - 2, y - 5.6], '#ff9fa8');
      b2.poly([x + 6.2, y - 4, x + 6, y - 8.6, x + 3, y - 5.6], '#ff9fa8');
      b2.el(x, y, 8.4, 7, C.body);
      b2.line([x + 0.5, y - 6.6, x + 0.5, y - 4], 1.4, C.dark);
      b2.line([x - 2.4, y - 6.2, x - 2.2, y - 4.4], 1.2, C.dark);
      b2.line([x + 3.4, y - 6.2, x + 3.2, y - 4.4], 1.2, C.dark);
      b2.el(x + 2, y + 3.2, 4, 2.6, C.light);
      eye(b2, x - 3, y - 1, p2);
      eye(b2, x + 5, y - 1, p2);
      b2.dot(x + 1, y + 1, 2, 1, '#e8606e');
      if (p2.mouth) b2.dot(x + 1, y + 3, 2, 2, '#8c2f3f');
    }
  });
}

// ---------- Dog: floppy-eared puppy ----------
function dog(b, p) {
  const C = { body: '#f8eedd', patch: '#b9733c', ear: '#7c4a29', foot: '#ffffff' };
  quad(b, p, {
    L: 11.5, R: 6.4, leg: 7, legW: 3.4, headR: 8, col: C,
    marks(b2, x, y, pose) {
      if (pose === 'sit') b2.el(x - 3.4, y - 1, 3.8, 5.5, C.patch, 0.3);
      else b2.el(x - 3.5, y - 1.8, 6, 4.2, C.patch);
    },
    tail(b2, x, y, p2, pose) {
      const happy = p2.act === 'run' || p2.act === 'bark' || p2.act === 'happy' || p2.act === 'sit';
      const w = Math.sin(p2.t * (happy ? 20 : 6)) * (happy ? 3.4 : 1.4);
      if (pose === 'sleep') b2.line([x, y, x - 4, y + 1.5, x - 1, y + 2], 3.2, C.patch);
      else {
        b2.line([x, y, x - 5, y - 2, x - 6 + w, y - 8], 3.2, C.patch);
        b2.line([x - 6 + w, y - 8, x - 6 + w, y - 8.4], 2.8, '#ffffff');
      }
    },
    head(b2, x, y, p2) {
      const flop = p2.act === 'run' ? -3 + Math.sin(p2.gait * 2) * 2 : 0;
      b2.line([x - 5, y + 6.6, x + 3, y + 7], 2.4, '#e23b4e');
      b2.el(x, y, 8, 7.2, C.body);
      b2.el(x - 3.4, y - 2, 4.6, 4.8, C.patch);
      b2.el(x + 5, y + 2.8, 4.8, 3.4, '#ffffff');
      b2.el(x - 6.6, y + 1 + flop * 0.6, 2.9, 5.8, C.ear, 0.25 - flop * 0.12);
      b2.el(x + 5.6, y - 4.8 + flop * 0.3, 2.3, 3.6, C.ear, -0.5);
      eye(b2, x - 2, y - 1, p2);
      eye(b2, x + 4, y - 1, p2);
      b2.dot(x + 7, y + 1, 3, 2, INK);
      if (p2.mouth) {
        b2.dot(x + 4, y + 5, 4, 1, '#7a2836');
        b2.dot(x + 5, y + 6, 2, 3, '#ff7f93');
      }
    }
  });
}

// ---------- Fox ----------
function fox(b, p) {
  const C = { body: '#ee6b2d', foot: '#3b2430', light: '#fff3e4', dark: '#c34e1c' };
  quad(b, p, {
    L: 11, R: 5.4, leg: 7, legW: 2.8, headR: 7.4, col: C,
    marks(b2, x, y, pose) {
      if (pose === 'sit') b2.el(x + 4, y, 3, 6, C.light, 0.2);
      else b2.el(x + 8, y + 1.8, 3.6, 3, C.light);
    },
    tail(b2, x, y, p2, pose) {
      const w = Math.sin(p2.t * 2.6) * 1.6;
      if (pose === 'sleep') {
        b2.el(x + 8, -3, 9, 3.4, C.dark);
        b2.el(x + 16, -3, 3.4, 2.8, C.light);
      } else if (pose === 'sit') {
        b2.el(x - 7, y - 2 + w * 0.4, 8, 4, C.body, 0.5);
        b2.el(x - 12.5, y - 5 + w * 0.6, 3.4, 3, C.light, 0.5);
      } else {
        b2.el(x - 7, y - 1 + w * 0.4, 8.6, 4, C.body, pose === 'air' ? 0 : 0.28);
        b2.el(x - 13.5, y - (pose === 'air' ? 1 : 3) + w * 0.7, 3.6, 3, C.light, 0.28);
      }
    },
    head(b2, x, y, p2) {
      b2.poly([x - 7, y - 1, x - 6.6, y - 12, x - 0.6, y - 5], C.body);
      b2.poly([x + 6.4, y - 1, x + 6.2, y - 12, x + 0.8, y - 5], C.body);
      b2.poly([x - 6.6, y - 9, x - 6.6, y - 12, x - 4, y - 9], C.foot);
      b2.poly([x + 6.2, y - 9, x + 6.2, y - 12, x + 4, y - 9], C.foot);
      b2.el(x, y, 7.6, 6.2, C.body);
      b2.poly([x - 6.6, y + 1, x + 10.5, y + 2, x + 3, y + 6.4, x - 3, y + 6], C.light);
      b2.poly([x + 1, y - 2.4, x + 11, y + 2.4, x + 2, y + 2.4], C.body);
      eye(b2, x - 2, y - 1, p2);
      eye(b2, x + 4, y - 1, p2);
      b2.dot(x + 9, y + 1, 2, 2, INK);
    }
  });
}

// ---------- Panda ----------
function panda(b, p) {
  const C = { body: '#fbf8f2', leg: '#2e2a38', foot: '#2e2a38' };
  if (p.act === 'roll') {
    b.at(0, -10, p.gait * 0.55, () => {
      b.el(0, 0, 10.5, 10, C.body);
      b.line([-8, 4, -5, 8], 5, C.leg);
      b.line([6, 6, 8, 2], 5, C.leg);
      b.el(4, -5, 6.6, 6, C.body);
      b.el(-0.6, -10, 2.6, 2.6, C.leg);
      b.el(8.6, -9, 2.6, 2.6, C.leg);
      b.dot(2, -6, 2, 2, INK);
      b.dot(6, -5, 2, 2, INK);
    });
    return;
  }
  quad(b, p, {
    L: 12, R: 8, leg: 5, legW: 5, headR: 8.8, col: C,
    marks(b2, x, y, pose) {
      if (pose === 'stand') b2.el(x + 6, y - 0.5, 4, 7.6, C.leg, 0.1);
      else if (pose === 'sit') b2.el(x + 1, y - 3, 7.2, 4.4, C.leg, 0.2);
    },
    tail(b2, x, y) {
      b2.el(x - 1, y, 2.6, 2.4, C.body);
    },
    head(b2, x, y, p2) {
      b2.el(x - 6.6, y - 6, 3.2, 3.2, C.leg);
      b2.el(x + 6.6, y - 6, 3.2, 3.2, C.leg);
      b2.el(x, y, 9.4, 7.8, C.body);
      b2.el(x - 3, y, 2.5, 3.1, C.leg, 0.5);
      b2.el(x + 5.4, y, 2.5, 3.1, C.leg, -0.5);
      if (p2.eye === 'open') {
        b2.dot(x - 3, y - 1, 1, 1, '#ffffff');
        b2.dot(x + 5, y - 1, 1, 1, '#ffffff');
      } else {
        b2.dot(x - 4, y, 2, 1, '#8d879a');
        b2.dot(x + 5, y, 2, 1, '#8d879a');
      }
      b2.dot(x + 1, y + 2, 2, 1, INK);
      b2.dot(x + 1, y + 4, 2, 1, p2.mouth ? '#c2506a' : '#b9b0b4');
      if (p2.act === 'eat') {
        const k = Math.sin(p2.t * 8) * 0.8;
        b2.line([x + 3, y + 4 + k, x + 13, y - 3 + k], 2, '#7cc24a');
        b2.el(x + 13.6, y - 4.6 + k, 3, 1.4, '#4f9a34', -0.9);
        b2.el(x + 11, y - 4.4 + k, 2.6, 1.2, '#4f9a34', -1.9);
        b2.line([x + 5, y + 10, x + 7, y + 3 + k], 4, C.leg);
      }
    }
  });
}

// ---------- Bunny ----------
function bunny(b, p) {
  const C = { body: '#f3e7dc', light: '#ffffff', dark: '#d9c2b1', pink: '#ffb3c1' };
  const alert = p.act === 'freeze';
  const sleeping = p.act === 'sleep';
  const eating = p.act === 'eat';
  b.at(0, 0, p.air ? p.tilt || 0 : 0, () => {
    const up = alert ? 4 : 0;
    const br = sleeping ? Math.sin(p.t * 2) * 0.4 : 0;
    const hx = alert ? 4 : 7;
    const hy = sleeping ? -8 : -14 - up + (eating ? 3 + Math.sin(p.t * 10) * 0.6 : 0) + (p.nod || 0);
    const ear = p.air ? -1.15 : sleeping ? -1.5 : alert ? 0 : -0.35 + Math.sin(p.t * 1.7) * 0.08;
    [[-2.6, ear - 0.1, C.dark], [1.6, ear + 0.14, C.body]].forEach(([dx, r, c], i) => {
      b.at(hx + dx, hy - 4, r, () => {
        b.el(0, -6.4, 2.4, 7, c);
        if (i) b.el(0.3, -6, 1.1, 5, C.pink);
      });
    });
    b.el(-10, -6, 3.2, 3.2, C.light); // cotton tail
    if (p.air) {
      b.line([-6, -5, -11, -1], 3.4, C.dark);
      b.line([5, -6, 10, -3], 3, C.dark);
    }
    b.el(-2, -7 - up * 0.5 - br, 8.6, 6.8 + up * 0.45 + br, C.body, alert ? -0.5 : 0);
    b.el(-4.6, -4.6, 5, 4.4, C.body);
    b.el(-3.4, -1.4, 5, 1.7, C.light);
    if (!p.air) b.line([5, -6 - up * 0.4, 6, -1.2], 2.8, C.light);
    b.el(hx, hy, 6.4, 5.8, C.body);
    b.el(hx + 3, hy + 2.6, 3.2, 2.4, C.light);
    eye(b, hx + 1, hy - 1, p);
    b.dot(hx + 5, hy + 1, 2, 1, '#f0788c');
    b.el(hx - 1.2, hy + 2.6, 1.5, 1, C.pink);
    b.wear(hx, hy, 6.4, 5.8);
    if (eating) {
      b.poly([hx + 4, hy + 4, hx + 13, hy + 2, hx + 5, hy + 7], '#ff8a3c');
      b.line([hx + 13, hy + 2, hx + 16, hy], 1.6, '#63b04a');
    }
  });
}

// ---------- Dino: little green T-rex ----------
function dino(b, p) {
  const C = { body: '#5fbf63', dark: '#3f9650', light: '#d9f2a9', spike: '#ff9d3f' };
  if (p.act === 'sleep') {
    const br = Math.sin(p.t * 1.8) * 0.5;
    b.line([-8, -4, -16, -2, -20, -2], 5, C.body);
    [-8, -3, 2].forEach((x) => b.poly([x - 2.4, -11 - br, x, -15 - br, x + 2.4, -11 - br], C.spike));
    b.el(-2, -6 - br / 2, 11, 6.4 + br, C.body);
    b.el(11, -5, 7, 4.8, C.body);
    eye(b, 11, -6, { eye: 'closed' });
    b.wear(11, -5, 7, 4.8);
    return;
  }
  const moving = MOVING.has(p.act);
  const roar = p.act === 'roar';
  const bob = moving ? Math.abs(Math.sin(p.gait)) * 1.6 : Math.sin(p.t * 2) * 0.35;
  const lean = p.act === 'run' ? 0.22 : roar ? -0.16 : 0;
  const step = (off) => (moving ? [Math.sin(p.gait + off) * 4, Math.max(0, Math.cos(p.gait + off)) * 3] : [0, 0]);
  const legAt = (x, off, c) => {
    const [sx, sy] = p.air ? [off ? 3 : -3, 1] : step(off);
    b.line([x, -10, x + sx, -2 - sy], 5, c);
    b.line([x + sx, -1.5 - sy, x + sx + 3, -1.5 - sy], 3, c);
  };
  legAt(3, Math.PI, darker(C.body, 0.28));
  b.at(0, -8 - bob, lean, () => {
    const w = Math.sin(p.t * 3 + (moving ? p.gait : 0)) * 2;
    b.line([-5, -1, -13, 4, -20, -1 + w], 6, C.body);
    b.line([-13, 1.6, -21, -2 + w], 3, C.body);
    [[-12, -1.5], [-8, -6], [-5.6, -11.5], [-3, -17]].forEach(([x, y]) => b.poly([x - 2.6, y + 3, x - 2.8, y - 3, x + 2.6, y - 0.6], C.spike));
    b.el(-1, -6, 7.4, 10, C.body, 0.18);
    b.el(2.4, -4.4, 4.2, 7.4, C.light, 0.18);
    const hy = -18 - (roar ? 1 : 0) + (p.nod || 0);
    const open = roar ? 3.6 + Math.sin(p.t * 22) * 0.5 : p.mouth ? 2 : 0;
    if (open) {
      b.el(8, hy + 4 + open * 0.6, 6.4, 2.6, C.body, 0.12);
      b.el(8, hy + 3 + open * 0.2, 5.6, 1 + open * 0.5, '#a5304a');
    }
    b.el(3.4, hy, 7.6, 6.6, C.body);
    b.el(9, hy + 1.2, 6.4, 4.4, C.body);
    if (open) [7, 10, 13].forEach((x) => b.dot(x, hy + 4, 1, 2, '#ffffff'));
    else b.line([8, hy + 3.4, 14, hy + 3], 0.9, C.dark);
    eye(b, 5, hy - 2, p);
    b.dot(13, hy - 1, 1, 1, C.dark);
    const arm = roar ? -3 : Math.sin(p.t * 4) * 0.8;
    b.line([5, -8, 9.5, -7 + arm], 2.4, C.dark);
    b.wear(4.4, hy, 7.6, 6.4);
  });
  legAt(-2, 0, C.body);
}

// ---------- Penguin ----------
function penguin(b, p) {
  const C = { body: '#2f3b5c', light: '#fbfaf5', beak: '#ffa62b', scarf: '#e8475f' };
  if (p.act === 'slide' || p.act === 'sleep') {
    const asleep = p.act === 'sleep';
    const br = asleep ? Math.sin(p.t * 2) * 0.4 : 0;
    b.line([-11, -4, -15, -5], 2.6, C.beak);
    b.line([-11, -2, -15, -1.6], 2.6, C.beak);
    b.el(-1, -6 - br / 2, 12, 5.8 + br, C.body);
    b.el(1, -3.2, 11, 3, C.light);
    b.line([0, -7, -8, -11 + (asleep ? 3 : Math.sin(p.t * 14))], 3, darker(C.body, 0.2));
    b.line([6.5, -11, 7.5, -2], 2.6, C.scarf);
    b.el(12, -8, 5.8, 5.6, C.body);
    b.el(14, -6.6, 3.8, 3.8, C.light);
    eye(b, 13, -8, { eye: asleep ? 'closed' : 'happy' });
    b.poly([16.6, -7.6, 21, -5.8, 16.6, -4.6], C.beak);
    b.wear(12, -8, 5.8, 5.6);
    return;
  }
  const moving = MOVING.has(p.act);
  const lift = moving ? Math.sin(p.gait) : 0;
  const sway = moving ? lift * 0.13 : Math.sin(p.t * 1.6) * 0.02;
  b.el(-2.6, -1.2 - Math.max(0, lift) * 2, 3.4, 1.6, C.beak);
  b.el(4, -1.2 - Math.max(0, -lift) * 2, 3.4, 1.6, C.beak);
  b.at(0, 0, sway, () => {
    const flap = p.act === 'flap' || p.act === 'happy' ? Math.sin(p.t * 18) * 0.7 - 0.9 : moving ? -0.45 + lift * 0.2 : -0.12;
    b.at(6.4, -15, flap, () => b.el(0, 5, 2, 5.6, darker(C.body, 0.28)));
    b.el(0, -11, 8, 10, C.body);
    b.el(2.2, -9.6, 5.8, 8.2, C.light);
    const nod = (p.nod || 0) * 0.6; // not much of a neck
    b.el(0.6, -20.6 + nod, 7, 6.4, C.body);
    b.el(3.6, -19.6 + nod, 4.6, 4.4, C.light);
    b.line([-5.4, -15, 6.6, -14.6], 2.8, C.scarf);
    b.line([-4, -14, -6, -8 + Math.sin(p.t * 3)], 2.6, darker(C.scarf, 0.15));
    eye(b, 3, -21 + nod, p);
    b.poly([6.2, -20.4 + nod, 11.6, -18.6 + nod, 6.2, -17 + nod], C.beak);
    b.at(-5.8, -15, -flap, () => b.el(0, 5.4, 2.4, 6, darker(C.body, 0.12)));
    b.wear(1, -20.6 + nod, 7, 6.2);
  });
}

// ---------- Duckling ----------
function duck(b, p) {
  const C = { body: '#ffd84a', dark: '#f0b429', light: '#fff0a8', beak: '#ff8b2b' };
  const moving = MOVING.has(p.act);
  const sleeping = p.act === 'sleep';
  const lift = moving ? Math.sin(p.gait) : 0;
  const peck = p.act === 'peck' ? Math.max(0, Math.sin(p.t * 9)) : 0;
  if (!sleeping) {
    [[-1, lift], [3, -lift]].forEach(([x, s]) => {
      const fx = x + s * 2;
      const fy = -1 - Math.max(0, s) * 2 + (p.air ? 1 : 0);
      b.line([x, -5, fx, fy], 1.8, C.beak);
      b.line([fx, fy, fx + 3, fy], 1.8, C.beak);
    });
  }
  b.at(0, sleeping ? 4 : 0, lift * 0.08, () => {
    b.poly([-7, -11, -14, -14, -9, -6], C.body);
    b.el(0, -9, 9, 6, C.body);
    b.el(2, -6.6, 6, 3, C.light);
    const hx = 6 + peck * 4;
    const hy = sleeping ? -14 : -18 + peck * 11 + (p.nod || 0);
    b.line([4, -11, hx, hy + 2], 6, C.body);
    b.el(hx, hy, 6, 5.6, C.body);
    b.line([hx - 1, hy - 5, hx - 3, hy - 8], 1.4, C.dark);
    b.line([hx, hy - 5, hx + 0.6, hy - 8.4], 1.4, C.dark);
    if (p.mouth) b.el(hx + 6.6, hy + 3.4, 3, 1.4, darker(C.beak, 0.15), 0.25);
    b.el(hx + 7, hy + 1, 3.6, 1.7, C.beak);
    eye(b, hx + 2, hy - 1, p);
    b.el(hx + 0.6, hy + 2.4, 1.4, 1, '#ffab6b');
    const flapping = p.air || p.act === 'flap' || p.act === 'happy';
    const a = flapping ? Math.sin(p.t * 26) * 0.9 + 0.5 : 0.15;
    b.at(1, -11, a, () => b.el(-4.6, 1, 6, 3.4, C.dark, -0.1));
    b.wear(hx, hy, 6, 5.6);
  });
}

// ---------- Frog ----------
function frog(b, p) {
  const C = { body: '#6cc04a', dark: '#4a9638', light: '#e4f5b5' };
  if (p.air) {
    b.at(0, -6, p.tilt || 0, () => {
      b.line([-5, 1, -14, 5], 3.4, C.dark);
      b.line([-14, 5, -18, 4], 2.4, C.dark);
      b.line([6, 2, 11, 5], 2.6, C.dark);
      b.el(0, 0, 9.4, 5.8, C.body);
      b.el(2, 2.4, 7, 3, C.light);
      b.el(3, -5.6, 3.2, 3.2, C.body);
      b.el(8, -5, 2.8, 2.8, C.body);
      eye(b, 3, -6, p);
      eye(b, 8, -6, p);
      b.wear(5, -5, 6.4, 4);
    });
    return;
  }
  const puff = p.puff ?? (p.act === 'sleep' ? Math.sin(p.t * 1.6) * 0.5 : Math.max(0, Math.sin(p.t * 3.4)) * 0.8);
  b.el(-6, -3.4, 5.4, 3.6, C.dark, -0.3);
  b.line([-7, -1.2, -1, -1.2], 2.4, C.dark);
  b.el(0, -6.4, 9.6, 6 + puff * 0.2, C.body);
  b.el(3, -4 + puff * 0.2, 6.6, 3.4 + puff * 0.7, C.light);
  b.line([5, -4, 6.4, -1.2], 2.4, C.body);
  b.line([6.4, -1.2, 9, -1.2], 2.2, C.body);
  b.el(1.4, -12.4, 3.4, 3.4, C.body);
  b.el(7, -12, 3.2, 3.2, C.body);
  eye(b, 1, -13, p);
  eye(b, 7, -13, p);
  b.line([2, -7.4, 5, -6, 9, -7.6], 1, C.dark);
  b.dot(-5, -9, 2, 1, C.dark);
  b.dot(-2, -11, 2, 1, C.dark);
  b.wear(4.2, -11.4, 6.6, 4.6);
  if (p.act === 'tongue') {
    const k = Math.sin(Math.min(1, p.t / 0.5) * Math.PI);
    if (k > 0.05) {
      b.line([9, -8, 9 + 22 * k, -8 - 9 * k], 1.8, '#ff6f8b');
      b.el(9 + 22 * k, -8 - 9 * k, 1.8, 1.8, '#ff6f8b');
    }
  }
}

// ---------- Turtle ----------
function turtle(b, p) {
  const C = { skin: '#9ccc65', shell: '#8a5a35', plate: '#b98149', rim: '#e0b873' };
  const hidden = p.act === 'hide' || p.act === 'sleep';
  const out = hidden ? Math.max(0, 1 - p.t * 5) : 1;
  const g = MOVING.has(p.act) ? Math.sin(p.gait) : 0;
  if (out > 0.05) {
    b.line([-10, -4, -10 - 4 * out, -3], 2.4, C.skin);
    b.line([-6, -4, -7 - g * 2, -1.4], 4, darker(C.skin, 0.2));
    b.line([8, -4, 9 - g * 2, -1.4], 4, darker(C.skin, 0.2));
    b.line([-4, -4, -5 + g * 2, -1.4], 4, C.skin);
    b.line([6, -4, 6 + g * 2, -1.4], 4, C.skin);
    const hx = 8 + 7 * out;
    const hy = -9 - (p.act === 'look' ? 3 + Math.sin(p.t * 2) : Math.sin(p.t * 1.6) * 0.4) + (p.nod || 0);
    b.line([8, -6, hx, hy + 1], 4.4, C.skin);
    b.el(hx + 1, hy, 5, 4.4, C.skin);
    eye(b, hx + 2, hy - 1, p);
    b.el(hx + 0.6, hy + 1.8, 1.2, 0.8, '#ff9c8a');
    if (out > 0.7) b.wear(hx + 1, hy, 5, 4.4);
  }
  const drop = hidden ? 2.4 * (1 - out) : 0;
  const c = b.ctx;
  c.save();
  c.beginPath();
  c.rect(-20, -30, 40, 26.4 + drop);
  c.clip();
  b.el(0, -4.6 + drop, 12, 11.4, C.shell);
  b.el(0, -10 + drop, 4, 3.4, C.plate);
  b.el(-7.4, -7.4 + drop, 2.6, 2.8, C.plate, 0.5);
  b.el(7.4, -7.4 + drop, 2.6, 2.8, C.plate, -0.5);
  c.restore();
  b.line([-11, -4.2 + drop, 11, -4.2 + drop], 2.8, C.rim);
  if (hidden) {
    b.el(8.5, -5 + drop, 2.8, 1.8, '#2b1d1a');
    if (p.act === 'hide' && p.t > 0.8) {
      b.dot(8, -6 + drop, 1, 1, '#ffffff');
      b.dot(10, -6 + drop, 1, 1, '#ffffff');
    }
  }
}

// ---------- Baby dragon (flies) ----------
function dragon(b, p) {
  const C = { body: '#9b6bdf', light: '#f2d5ff', wing: '#ff8fb8', horn: '#ffe08a' };
  if (p.act === 'sleep') {
    const br = Math.sin(p.t * 1.8) * 0.5;
    b.line([-7, -4, -14, 0, -4, -1.6], 3.6, darker(C.body, 0.15));
    b.el(-1, -6 - br / 2, 10, 6 + br, C.body);
    b.el(-4, -9, 6, 3.4, C.wing, 0.3);
    b.line([9, -10, 6, -14], 2, C.horn);
    b.el(10, -5.6, 7, 4.8, C.body);
    eye(b, 10, -6, { eye: 'closed' });
    b.wear(10, -5.6, 7, 4.8);
    return;
  }
  const flap = Math.sin(p.t * (p.act === 'run' ? 16 : 11));
  const wing = (x, c) => b.poly([x, -13, x - 7, -17 - flap * 9, x - 17, -15 - flap * 11, x - 12, -11 - flap * 4, x - 10, -8 - flap * 2, x - 4, -8], c);
  const ty = Math.sin(p.t * 3) * 2;
  wing(4, darker(C.wing, 0.25));
  b.line([-5, -8, -14, -3, -18, -9 + ty], 4, C.body);
  b.poly([-17, -12 + ty, -23, -13 + ty, -19, -6 + ty], C.horn);
  b.line([-2, -5, -4, -1], 3.2, darker(C.body, 0.2));
  b.line([3, -5, 2, -1], 3.2, C.body);
  b.el(0, -9, 7.6, 6.6, C.body, -0.3);
  b.el(2.6, -7.6, 4.6, 4.6, C.light, -0.3);
  wing(0, C.wing);
  const hx = 7;
  const hy = -18 + (p.nod || 0);
  b.line([3, -12, hx, hy + 3], 6, C.body);
  b.line([hx - 4, hy - 4, hx - 7, hy - 9], 2.2, C.horn);
  b.line([hx, hy - 5, hx - 1.4, hy - 10], 2.2, C.horn);
  if (p.mouth) b.el(hx + 5, hy + 4.6, 4.4, 2, darker(C.body, 0.15), 0.2);
  b.el(hx, hy, 7, 6, C.body);
  b.el(hx + 5.4, hy + 1.6, 4.4, 3.2, C.body);
  eye(b, hx + 2, hy - 1, p);
  b.dot(hx + 8, hy, 1, 1, darker(C.body, 0.5));
  b.el(hx + 0.4, hy + 3, 1.6, 1, '#ff9ecb');
  b.wear(hx, hy, 7, 6);
}

// ---------- Ghost (floats) ----------
function ghost(b, p) {
  const C = { body: '#f4f2ff', shade: '#cfc8f0', ink: '#37305c' };
  const w = p.t * 4;
  const c = b.ctx;
  const shape = (color) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-9, -13);
    c.bezierCurveTo(-9, -27, 9, -27, 9, -13);
    c.lineTo(9, -3 + Math.sin(w) * 1.5);
    for (let i = 1; i <= 6; i++) c.lineTo(9 - i * 3, (i % 2 ? -6.4 : -1.4) + Math.sin(w + i) * 1.4);
    c.closePath();
    c.fill();
  };
  const arm = p.act === 'boo' ? -5 : Math.sin(w * 0.6);
  b.line([-6, -11, -11.4, -10 + arm], 3.4, C.shade);
  shape(C.shade);
  c.save();
  c.beginPath();
  c.rect(-5, -30, 20, 34);
  c.clip();
  shape(C.body);
  c.restore();
  b.line([7, -12, 12.4, -12 + arm], 3.4, C.body);
  eye(b, 0, -16, p, C.ink, 4);
  eye(b, 5, -16, p, C.ink, 4);
  b.el(-1.6, -11.4, 1.7, 1, '#ffb3d1');
  b.el(8, -11.4, 1.4, 1, '#ffb3d1');
  if (p.act === 'boo' || p.mouth) b.el(3.6, -10, 2, 2.6, C.ink);
  else if (p.eye !== 'closed') b.dot(3, -12, 2, 1, C.ink);
  b.wear(1, -16.4, 8, 7);
}

// ---------- Raccoon: masked, with a ringed tail ----------
function raccoon(b, p) {
  const C = { body: '#8f96a6', dark: '#3a3d4d', light: '#eef0f4', foot: '#3a3d4d' };
  quad(b, p, {
    L: 11, R: 6.6, leg: 5.4, legW: 3.2, headR: 8, col: C,
    marks(b2, x, y, pose) {
      if (pose === 'sit') b2.el(x + 4, y + 1, 3, 5.4, C.light, 0.2);
      else b2.el(x + 2, y + 4.4, 7, 1.8, C.light);
    },
    tail(b2, x, y, p2, pose) {
      const w = Math.sin(p2.t * 2.2) * 1.4;
      const at = pose === 'sleep' ? (k) => [x + 2 + k * 14, -2.6] : pose === 'sit' ? (k) => [x - 3 - k * 10, y - k * 7 + w * k] : (k) => [x - k * 14, y - k * 6 + w * k];
      for (let i = 0; i < 6; i++) {
        const [tx, ty] = at(i / 5);
        b2.el(tx, ty, 3, 3.4, i % 2 ? C.dark : C.body);
      }
    },
    head(b2, x, y, p2) {
      [-6, 6].forEach((d) => {
        b2.el(x + d, y - 6, 2.9, 2.9, C.body);
        b2.el(x + d, y - 5.6, 1.4, 1.4, C.dark);
      });
      b2.el(x, y, 8.6, 6.8, C.body);
      b2.el(x + 1.4, y - 2.8, 6.4, 1.7, C.light);
      b2.el(x + 2.4, y + 3.6, 5.4, 2.7, C.light);
      b2.el(x - 2.6, y + 0.2, 3.6, 2.4, C.dark, -0.25);
      b2.el(x + 5.4, y + 0.2, 3, 2.4, C.dark, 0.25);
      eye(b2, x - 2, y, p2, '#ffffff', 2);
      eye(b2, x + 5, y, p2, '#ffffff', 2);
      b2.dot(x + 6, y + 2, 3, 2, INK);
      if (p2.mouth) b2.dot(x + 4, y + 5, 3, 1, '#8c2f3f');
    }
  });
}

// ---------- Sloth: shaggy, long claws, always smiling ----------
function sloth(b, p) {
  const C = { body: '#a58362', dark: '#7a5b42', light: '#ecd9b8', foot: '#4d3a30' };
  quad(b, p, {
    L: 11.5, R: 7, leg: 6, legW: 4, headR: 7.6, col: C,
    marks(b2, x, y) {
      [-7, -3, 1, 5].forEach((d, i) => b2.line([x + d, y - 4 + (i % 2), x + d - 1.4, y + 1], 1.5, C.dark)); // shaggy
      b2.el(x - 4, y - 5, 3, 1.3, '#8aa860'); // a little moss
    },
    tail() {},
    head(b2, x, y, p2) {
      b2.el(x, y, 8, 7, C.dark);
      b2.el(x + 1.6, y + 0.6, 6.6, 5.6, C.light);
      b2.line([x - 3.6, y + 1.8, x - 1.2, y - 0.4], 2.6, C.dark);
      b2.line([x + 7.4, y + 1.8, x + 5.2, y - 0.4], 2.6, C.dark);
      eye(b2, x - 1, y, p2, INK, 2);
      eye(b2, x + 5, y, p2, INK, 2);
      b2.dot(x + 2, y + 1, 2, 1, INK);
      b2.dot(x + 1, y + 3, 1, 1, C.foot);
      b2.dot(x + 2, y + 4, 2, 1, C.foot);
      b2.dot(x + 4, y + 3, 1, 1, C.foot);
    }
  });
}

// ---------- Octopus ----------
export const OCTOPUS = '#f2748c';
function octopus(b, p) {
  const body = p.color || OCTOPUS;
  const dark = darker(body, 0.22);
  const light = mixHex(body, '#ffffff', 0.4);
  const asleep = p.act === 'sleep';
  const moving = MOVING.has(p.act) || p.air;
  const hug = p.act === 'hug';
  const up = p.act === 'happy' || p.act === 'wave' || p.band;
  const h = (asleep ? -10 : -17) + Math.sin(p.t * 2) * 0.5 + (p.nod || 0);
  const eyes = () => {
    eye(b, -2, h + 2, p);
    eye(b, 4, h + 2, p);
  };
  if (p.only === 'eyes') return eyes();
  const arm = (i) => {
    const x = -11 + i * 4.4;
    const wave = Math.sin(p.t * 3 + i * 1.4);
    const c = i % 2 ? dark : body;
    const outer = i === 0 || i === 5;
    const side = i < 3 ? -1 : 1;
    if (hug && (outer || i === 1 || i === 4)) b.line([side * 5, -9, side * 15, -15 + (outer ? 0 : 6), side * 24, -9 + (outer ? 0 : 5) + wave], 3.6, c);
    else if (up && (outer || i === 1 || i === 4)) {
      const k = Math.sin((p.band ? p.band * Math.PI : p.t * 6) + i) * 3;
      const [tx, ty] = outer ? [side * 17, -17 + k] : [side * 14, -8 - k];
      b.line([side * 5, -8, side * 14, -5, tx, ty], 3.2, c);
      if (p.band && outer) {
        b.line([tx, ty, tx + side, ty - 3], 1.4, '#7a4a2c'); // maracas
        b.el(tx + side * 1.4, ty - 5, 2.6, 3, i ? '#ffd166' : '#4cc9f0');
      } else if (p.band) b.line([tx, ty, tx + side * 4, ty - 5], 1.4, '#f4e3c1'); // drumsticks
    } else {
      const s = moving ? Math.sin(p.gait + i * 2.1) * 3 : wave;
      const lift = moving ? Math.max(0, Math.cos(p.gait + i * 2.1)) * 2 : 0;
      b.line([x * 0.5, -7, x, -5, x * 1.3 + s, -1.6 - lift], 3.4, c);
    }
  };
  [1, 3, 5, 0, 2, 4].forEach(arm);
  if (p.band) b.el(0, -3.4, 5, 3, '#e9c46a'); // a little drum
  b.el(0, h + 6, 7.4, 5, body);
  b.el(0, h, 9.4, 8.6, body);
  b.el(-4, h - 4, 2.6, 1.8, light, -0.5);
  b.el(-6.6, h + 1, 1.1, 1.1, dark);
  b.el(1.5, h - 5.6, 1.2, 0.9, dark);
  eyes();
  b.el(-3.4, h + 5.4, 1.4, 0.9, light);
  b.el(6.4, h + 5.4, 1.2, 0.9, light);
  b.dot(1, h + 5, p.mouth ? 2 : 1, p.mouth ? 2 : 1, dark);
  b.wear(0.6, h, 9, 8.4);
}

// ---------- Spider: round, fuzzy and harmless ----------
// A superhero suit: red mask with a web pattern, blue back with a little spider on it, red boots
function spider(b, p) {
  const C = { body: '#e0343c', web: '#8f1a2a', back: '#2f66dd', light: '#7fb0ff', leg: '#2f66dd', dark: '#1f479f', mark: '#10131f' };
  const asleep = p.act === 'sleep';
  const hang = p.act === 'thread';
  const moving = MOVING.has(p.act);
  const y = asleep ? -7 : hang ? -13 + Math.sin(p.t * 3) : -11 - Math.abs(Math.sin(p.gait * 2)) * (moving ? 1 : 0) + Math.sin(p.t * 2.2) * 0.4;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const phase = p.gait * 1.6 + i * 1.7 + (side > 0 ? 1.2 : 0);
      const swing = moving ? Math.sin(phase) * 2.6 : 0;
      const lift = moving ? Math.max(0, Math.cos(phase)) * 2.6 : p.act === 'happy' || p.air ? 3 + Math.sin(p.t * 16 + i) * 2 : 0;
      const reach = 9 + i * 3.4;
      const fx = hang ? side * (5 + i) : side * reach + swing;
      const fy = hang ? y - 9 + i * 6 + Math.sin(p.t * 7 + i) : -1 - lift;
      if (hang) b.line([side * 5, y, side * (9 + i), y - 7 + i * 4, fx, fy], 1.7, i % 2 ? C.dark : C.leg);
      else b.line([side * 4, y + 1, side * reach, y - 8 + i * 1.6, fx, fy], 1.8, i % 2 ? C.dark : C.leg);
      b.dot(fx - 1, fy - 1, 2, 2, C.body);
    }
  }
  b.el(-5.4, y - 3.4, 7.8, 7, C.back);
  b.el(-6, y - 8.4, 2.4, 0.9, C.light);
  const my = Math.round(y);
  const mark = (x, top, w, h) => b.poly([x, my + top, x + w, my + top, x + w, my + top + h, x, my + top + h], C.mark); // turns with the body
  mark(-10, -5, 1, 4);
  mark(-9, -4, 3, 2);
  mark(-8, -6, 1, 5);
  mark(-6, -5, 1, 4);
  b.el(2.4, y + (p.nod || 0) * 0.5, 7.2, 6.4, C.body);
  const ey = Math.round(y + (p.nod || 0) * 0.5);
  b.line([3.4, ey - 6, 3.4, ey + 6], 0.9, C.web);
  b.line([-3.4, ey + 2.6, 3.4, ey + 4.4, 8.6, ey + 2.6], 0.9, C.web);
  // The eyes of the mask: big when open, a squint when happy, a slit when closed
  const h = p.eye === 'open' ? 3.2 : p.eye === 'happy' ? 1.9 : 0.8;
  const lens = (x, side, grow, color) => b.poly([x - side * (1.6 + grow), ey + 0.6, x + side * (2 + grow), ey - h - grow, x + side * (2.2 + grow), ey + h * 0.4 + grow, x, ey + h * 0.6 + 0.6 + grow], color);
  for (const [x, side] of [[0.2, -1], [6.4, 1]]) {
    lens(x, side, 1.1, C.mark);
    lens(x, side, 0, '#ffffff');
  }
  b.wear(2.8, ey, 7, 6.2);
}

// ---------- Birds: one body, four characters ----------
// s: body, dark (wing), belly, leg, R (size), beat (how fast it flaps), tail and head of its own
function bird(b, p, s) {
  const sleeping = p.act === 'sleep';
  const cling = p.act === 'perch';
  const gliding = p.act === 'run' && s.glides;
  const flying = !sleeping && (p.act === 'wing' || p.air || gliding || (s.glides && !p.low));
  const moving = MOVING.has(p.act) && !flying;
  const step = moving ? Math.sin(p.gait) : 0;
  const peck = p.act === 'peck' ? Math.max(0, Math.sin(p.t * 9)) : 0;
  const knock = p.knock || 0;
  const y = sleeping ? -s.R + 0.6 : -s.R - 5;
  if (!sleeping && !cling) {
    [[-1.5, step], [2.5, -step]].forEach(([x, k]) => {
      const fx = flying ? x - 4 : x + k * 2.4;
      const fy = flying ? y + s.R + 1.6 : -1 - Math.max(0, k) * 2;
      b.line([x, y + s.R - 1, fx, fy], 1.6, s.leg);
      b.line([fx, fy, fx + 2.6, fy + (flying ? 1 : 0)], 1.6, s.leg);
    });
  }
  const wide = s.span || 1;
  const wing = (x, color, late) => {
    const k = gliding ? 0.5 + Math.sin(p.t * 2 + late) * 0.14 : Math.sin(p.t * s.beat + late);
    b.poly([x + 3, y - 2, x - 1, y - 7 - k * 9 * wide, x - 9 * wide, y - 8 - k * 13 * wide, x - 13 * wide, y - 3 - k * 9 * wide, x - 7, y + 2], color);
  };
  const body = () => {
    if (flying) wing(3, darker(s.dark, 0.25), 0.3);
    s.tail(b, -s.R - 1, y + 1, p);
    b.el(0, y, s.R + 1.8, s.R, s.body, flying ? 0 : -0.22);
    if (s.belly) b.el(2.6, y + 1.8, s.R - 1, s.R - 2.2, s.belly, -0.2);
    const bob = moving && s.struts ? Math.sin(p.gait * 2) * 2 : 0;
    const hx = (sleeping ? s.R - 1 : s.R + 0.6) + bob + peck * 4 + knock * 3.4;
    const hy = y - (sleeping ? 3 : s.R + 1.6) + peck * (s.R + 7) + (p.nod || 0);
    b.line([s.R * 0.4, y - 1, hx - 0.6, hy + 1.6], s.R * 0.95, s.neck || s.body);
    s.head(b, hx, hy, p);
    if (flying) wing(-1, s.dark, 0);
    else {
      const lift = p.act === 'happy' || p.act === 'flap' ? 0.5 + Math.sin(p.t * 24) * 0.6 : 0;
      b.at(1.6, y - 2, lift, () => {
        b.el(-4.4, 1.6, s.R * 0.95, s.R * 0.56, s.dark, -0.16);
        if (s.bars) [-6.4, -3.4].forEach((x) => b.line([x, 0.4, x - 1, 3.4], 1.2, s.bars));
      });
    }
    b.wear(hx, hy, s.headR, s.headR * 0.92);
  };
  if (cling) b.at(0, y, -1.02, () => b.at(0, -y, 0, body)); // upright against a wall
  else body();
}

const beakShape = (b, x, y, len, thick, color, open, hook = 0) => {
  if (open) b.poly([x, y + 0.6, x + len * 0.8, y + thick + 1.4, x, y + thick + 0.8], darker(color, 0.2));
  b.poly([x, y - thick, x + len, y + hook, x + len - 0.4, y + hook + 0.8, x, y + thick * 0.8], color);
};

function crow(b, p) {
  const C = { body: '#39405e', dark: '#262b45', leg: '#7d839b', beak: '#8a90a8' };
  bird(b, p, {
    ...C, R: 7, headR: 5.8, beat: 17,
    tail: (b2, x, y) => b2.poly([x + 5, y - 3, x - 8, y + 1, x - 7, y + 4.4, x + 5, y + 3], C.dark),
    head(b2, x, y, p2) {
      b2.el(x, y, 5.8, 5.4, C.body);
      b2.el(x - 2, y - 3, 2.4, 1, '#6671a3', -0.4); // that blue shine
      beakShape(b2, x + 4, y + 0.8, 8.4, 2.2, C.beak, p2.mouth);
      eye(b2, x + 2, y - 1, p2, p2.eye === 'open' ? '#0f1222' : '#aeb6d6');
    }
  });
}

function woodpecker(b, p) {
  const C = { body: '#f3efe6', dark: '#2a2c3c', belly: '#ffffff', leg: '#8a8076', beak: '#9aa0b0', red: '#e6303f' };
  bird(b, p, {
    ...C, R: 6.4, headR: 5.4, beat: 20, bars: '#ffffff',
    tail: (b2, x, y) => b2.poly([x + 5, y - 2.6, x - 8, y + 2.4, x - 6, y + 4.6, x + 5, y + 2.6], C.dark),
    head(b2, x, y, p2) {
      b2.poly([x - 5.4, y + 1, x - 9, y - 5.4, x - 3, y - 6.6, x + 3.4, y - 5], C.red); // crest
      b2.el(x, y, 5.4, 5, C.body);
      b2.el(x - 0.6, y - 3.2, 4.8, 2.4, C.red);
      b2.line([x - 4, y + 2, x + 3, y + 2.4], 1.7, C.dark);
      beakShape(b2, x + 4, y + 0.6, 9.6, 1.5, C.beak, p2.mouth);
      eye(b2, x + 2, y - 1, p2);
    }
  });
}

function pigeon(b, p) {
  const C = { body: '#9aa5bd', dark: '#76819c', belly: '#b9c3d6', neck: '#4f9a86', leg: '#f2788c', beak: '#4a4f60' };
  bird(b, p, {
    ...C, R: 7.4, headR: 5, beat: 19, bars: '#454c63', struts: true,
    tail: (b2, x, y) => b2.poly([x + 5, y - 3, x - 7, y, x - 7, y + 3.6, x + 5, y + 3], C.dark),
    head(b2, x, y, p2) {
      b2.el(x - 1.6, y + 5, 4, 2.4, '#a874b8', -0.3); // shimmering collar
      b2.el(x, y, 5, 4.8, '#7d89a6');
      beakShape(b2, x + 3.8, y + 1, 5, 1.4, C.beak, p2.mouth);
      b2.dot(x + 4, y - 1, 2, 1, '#ffffff');
      if (p2.eye === 'open') {
        b2.el(x + 1.6, y - 0.6, 2, 2, '#ff9a3d');
        b2.dot(x + 1, y - 1, 1, 1, INK);
      } else eye(b2, x + 1, y - 1, p2);
    }
  });
}

function eagle(b, p) {
  const C = { body: '#7a5236', dark: '#5a3a26', leg: '#ffc23c', beak: '#ffc23c', white: '#fdf8ec' };
  bird(b, p, {
    ...C, R: 8, headR: 6, beat: 9, span: 1.3, glides: true, neck: C.white,
    tail: (b2, x, y) => b2.poly([x + 6, y - 3.4, x - 8, y - 2, x - 9, y + 3.6, x + 6, y + 3.4], C.white),
    head(b2, x, y, p2) {
      b2.poly([x - 5, y + 3, x - 8, y - 1, x - 3, y - 4], C.white); // ruffled at the back
      b2.el(x, y, 6, 5.6, C.white);
      beakShape(b2, x + 4, y + 0.2, 7, 2.6, C.beak, p2.mouth, 2.6);
      eye(b2, x + 2, y - 1, p2);
      if (p2.eye === 'open') b2.line([x, y - 3.4, x + 5, y - 1.8], 1.2, C.dark); // stern
    }
  });
}

// ---------- Mole: miner's helmet, enormous paws ----------
function mole(b, p) {
  const C = { body: '#5d5468', dark: '#443c4f', light: '#8d8299', paw: '#ffb0a6', hat: '#ffc93c' };
  const asleep = p.act === 'sleep';
  const moving = MOVING.has(p.act);
  const digging = p.act === 'digdown' || p.act === 'digup';
  const g = moving ? Math.sin(p.gait) : 0;
  const y = asleep ? -7 : -9 - Math.abs(g) * 0.8;
  const paw = digging ? Math.sin(p.t * 26) * 4 : p.act === 'happy' ? Math.sin(p.t * 14) * 3 - 5 : 0;
  b.line([-10, y + 3, -14, y + 1 + Math.sin(p.t * 3)], 2, C.paw);
  b.line([-5, -2, -6 - g * 2, -1.3], 3, C.paw);
  b.el(-1, y, 11, 8 + Math.sin(p.t * 2) * 0.3, C.body);
  b.el(1, y + 4, 8, 3, C.light);
  b.line([2, y + 4, 6 - g * 3, digging ? y - 6 - paw : -2 + paw], 4.4, C.dark);
  const hx = 7;
  const hy = y - 3 + (p.nod || 0);
  b.el(hx, hy, 7, 6, C.body);
  b.poly([hx + 3, hy - 3, hx + 12, hy + 1.6, hx + 3, hy + 4], C.light);
  b.el(hx + 11, hy + 1.4, 2, 1.8, '#ff7f93');
  if (p.eye === 'open') b.dot(hx + 3, hy - 1, 2, 2, INK);
  else eye(b, hx + 3, hy - 1, p);
  b.line([hx + 4, hy + 2.4, hx + 1, hy + 3.4], 0.8, C.dark); // whisker
  if (b.costume) b.wear(hx - 0.6, hy - 0.4, 6.6, 5.8);
  else {
    b.el(hx - 1.4, hy - 4, 6.4, 4, C.hat);
    b.line([hx - 7, hy - 2.8, hx + 5.6, hy - 3.6], 1.8, darker(C.hat, 0.2));
    b.el(hx + 3, hy - 5.4, 2, 2, '#fffbe0');
  }
  const px = 7 + g * 3;
  const py = digging ? y - 4 + paw : -2.4 + paw;
  b.line([3, y + 3, px, py], 4.4, C.body);
  b.el(px + 1.4, py, 3.6, 2.6, C.paw);
}

// ---------- Robot ----------
function robot(b, p) {
  const C = { body: '#c9d3df', dark: '#8696a8', screen: '#17233a', trim: '#ff8a3c' };
  const power = p.battery ?? 1;
  const off = p.act === 'reboot' && p.t < 1.3;
  const asleep = p.act === 'sleep' || off;
  const glow = off ? '#33415c' : power < 0.25 ? '#ff5d5d' : '#5cf2e3';
  const moving = MOVING.has(p.act) || p.act === 'roll';
  const box = (x, y, w, h, c) => b.poly([x, y, x + w, y, x + w, y + h, x, y + h], c);
  const g = moving ? Math.sin(p.gait) : 0;
  const drop = asleep ? 3 : 0;
  const all = () => {
    const step = (x, s) => {
      b.line([x, -8, x + s * 3, -2 - Math.max(0, s) * 2], 2.8, C.dark);
      box(x + s * 3 - 2.4, -3 - Math.max(0, s) * 2, 7, 3, C.trim);
    };
    step(-4, -g);
    const y = -19 + drop - Math.abs(g);
    const arm = p.arm !== undefined ? p.arm : p.act === 'happy' ? -1 : asleep ? 0.2 : g * 0.4;
    const hand = (side, a) => {
      b.line([side * 7.4, y + 4, side * 11, y + 7 + a * 5, side * 13, y + 7 + a * 9], 2.4, C.dark);
      b.el(side * 13, y + 7 + a * 9, 2, 2, C.trim);
    };
    hand(-1, p.arm !== undefined ? -arm : arm);
    box(-7.6, y, 15.2, 12, C.body);
    box(-7.6, y + 9.6, 15.2, 2.4, C.dark);
    for (let i = 0; i < 3; i++) box(-4 + i * 3.2, y + 4, 2.2, 3.4, power > (i + 0.4) / 3.4 && !off ? (power < 0.25 ? '#ff5d5d' : '#7be36b') : C.screen);
    step(3, g);
    hand(1, arm);
    const hy = y - 12 + (p.nod || 0) * 0.7;
    b.line([0, hy, 0, hy - 4], 1.4, C.dark);
    b.el(0, hy - 5, 2, 2, off ? C.dark : Math.sin(p.t * 5) > 0 ? C.trim : '#ffd9a8');
    box(-8.6, hy, 18, 11.4, C.body);
    box(-5.6, hy + 2, 13.4, 7.4, C.screen);
    const eyes = asleep ? 'closed' : p.eye;
    if (p.act === 'scan') box(-5 + (Math.sin(p.t * 7) + 1) * 4.6, hy + 2.6, 2.4, 6.2, glow);
    else {
      eye(b, -1, hy + 5, { eye: eyes }, glow);
      eye(b, 4, hy + 5, { eye: eyes }, glow);
    }
    if (p.mouth) b.dot(1, hy + 8, 3, 1, glow);
    b.wear(0.4, hy + 5.6, 8.8, 6.4);
  };
  if (p.act === 'roll') b.at(0, -16, p.gait * 0.55, () => b.at(0, 16, 0, all));
  else all();
}

// ---------- Chameleon ----------
export const CHAMELEON = '#62c46c';
function chameleon(b, p) {
  const body = p.color || CHAMELEON;
  const dark = darker(body, 0.26);
  const light = mixHex(body, '#fff7c8', 0.45);
  const asleep = p.act === 'sleep';
  const moving = MOVING.has(p.act);
  const g = moving ? Math.sin(p.gait) : 0;
  const y = (asleep ? -7 : -11) + Math.sin(p.t * 1.8) * 0.3;
  // Curled tail
  b.line([-7, y + 1, -17, y + 3, -18, y - 4], 3.4, body);
  b.line([-18, y - 4, -17, y - 10, -12.6, y - 7], 2.8, body);
  b.line([-12.6, y - 7, -12.6, y - 4, -14.6, y - 4.6], 2, dark);
  const leg = (x, s, c) => {
    if (asleep) return;
    b.line([x, y + 2, x + s * 2.4, -1.6 - Math.max(0, s) * 2], 2.6, c);
    b.line([x + s * 2.4, -1.4 - Math.max(0, s) * 2, x + s * 2.4 + 2.4, -1.4 - Math.max(0, s) * 2], 2, c);
  };
  leg(-4, -g, dark);
  leg(6, g, dark);
  b.el(0, y, 10.4, 6.4, body, -0.06);
  [-6, -2, 2, 6].forEach((x) => b.poly([x - 1.8, y - 5, x, y - 8.6, x + 1.8, y - 5], dark));
  [-5, 0, 5].forEach((x) => b.line([x, y - 3.6, x - 1, y + 1.8], 1.6, light));
  leg(-6, g, body);
  leg(4, -g, body);
  const hx = 12;
  const hy = y - 3 + (p.nod || 0);
  b.poly([hx - 6, hy - 1, hx - 6, hy - 11, hx + 3, hy - 4], dark); // crest
  b.el(hx, hy, 6.8, 5.4, body);
  b.el(hx + 4, hy + 1.4, 4, 3, body);
  b.line([hx + 1, hy + 3, hx + 7, hy + 2.4], 0.9, dark);
  b.el(hx + 1, hy - 1.6, 3.4, 3.4, light);
  if (asleep || p.eye !== 'open') eye(b, hx + 1, hy - 2, { eye: p.eye === 'happy' ? 'happy' : 'closed' });
  else b.dot(hx + 1 + Math.round(Math.sin(p.t * 1.3)), hy - 2 + Math.round(Math.cos(p.t * 0.9)), 2, 2, INK); // looks everywhere
  b.wear(hx, hy - 0.6, 6.6, 5.4);
  if (p.act === 'tongue') {
    const k = Math.sin(Math.min(1, p.t / 0.5) * Math.PI);
    if (k > 0.05) {
      b.line([hx + 7, hy + 2, hx + 7 + 21 * k, hy - 7 * k], 1.8, '#ff6f8b');
      b.el(hx + 7 + 21 * k, hy - 7 * k, 2.2, 2.2, '#ff6f8b');
    }
  }
}

// ---------- Slime ----------
function slime(b, p) {
  const C = { body: '#6fdc8c', dark: '#3fae6a', light: '#d6ffd9' };
  const blob = (x, y, k, squash) => {
    const w = 11.5 * k * (1 + squash);
    const h = 9.4 * k * (1 - squash * 0.9);
    b.el(x, y - Math.min(3, h) * 0.9, w * 1.08, Math.min(3.4, h), C.dark);
    b.el(x, y - h, w, h, C.body);
    b.el(x - w * 0.42, y - h * 1.45, w * 0.2, h * 0.16, C.light, -0.5);
    b.dot(x - w * 0.66, y - h * 0.9, 1, 1, C.light);
    const ey = Math.round(y - h * 1.05);
    eye(b, Math.round(x + 1 * k), ey, p, '#14402a', k > 0.8 ? 3 : 2);
    eye(b, Math.round(x + 6 * k), ey, p, '#14402a', k > 0.8 ? 3 : 2);
    if (k === 1) b.wear(x + 1.4, y - h, w * 0.76, h);
    if (h > 5) b.dot(x + 3 * k, ey + 3, p.mouth ? 3 : 2, p.mouth ? 2 : 1, '#14402a');
  };
  if (p.act === 'split') {
    const k = Math.sqrt(Math.sin(Math.min(1, p.t / SPLIT_TIME) * Math.PI));
    const hop = Math.abs(Math.sin(p.t * 7)) * 5 * k;
    blob(-17 * k, -hop, 1 - 0.3 * k, 0.12 * Math.sin(p.t * 14));
    blob(17 * k, -5 * k + hop, 1 - 0.3 * k, -0.12 * Math.sin(p.t * 14));
    return;
  }
  const wobble = p.act === 'happy' ? Math.sin(p.t * 14) * 0.16 : Math.sin(p.t * 2.6) * 0.05;
  const pose = p.act === 'flat' ? 0.45 : p.act === 'sleep' ? 0.28 : p.act === 'sad' ? 0.3 : p.air ? -0.2 : 0;
  blob(0, 0, 1, Math.min(0.8, pose + wobble + (p.squash || 0)));
}
export const SPLIT_TIME = 2.8;

// Slime copying somebody: any drawing, all in jelly colours
const JELLY = [hexToRgb('#1f8a55'), hexToRgb('#c9ffcf')];

const PET_ART = {
  cat: { draw: cat, outline: '#5b2c14' },
  dog: { draw: dog, outline: '#4a2c20' },
  dino: { draw: dino, outline: '#1d4a2f' },
  bunny: { draw: bunny, outline: '#6b4a45' },
  fox: { draw: fox, outline: '#52210f' },
  panda: { draw: panda, outline: '#1c1924' },
  penguin: { draw: penguin, outline: '#141a30' },
  duck: { draw: duck, outline: '#7a4a10' },
  frog: { draw: frog, outline: '#234d1c' },
  turtle: { draw: turtle, outline: '#3c2616' },
  dragon: { draw: dragon, outline: '#3a2166' },
  ghost: { draw: ghost, outline: '#6a5fa8' },
  octopus: { draw: octopus, outline: '#7a2440' },
  raccoon: { draw: raccoon, outline: '#22242f' },
  sloth: { draw: sloth, outline: '#3d2c20' },
  spider: { draw: spider, outline: '#241c4d' },
  mole: { draw: mole, outline: '#241f2c' },
  robot: { draw: robot, outline: '#2c3848' },
  chameleon: { draw: chameleon, outline: '#1f4d2c' },
  slime: { draw: slime, outline: '#1c5c38' },
  crow: { draw: crow, outline: '#10121f' },
  woodpecker: { draw: woodpecker, outline: '#1c1a26' },
  pigeon: { draw: pigeon, outline: '#2c3245' },
  eagle: { draw: eagle, outline: '#2e1c12' }
};

// Draws one pet pose into its own small canvas
export class PetSprite {
  constructor(zoom = 1) {
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.setZoom(zoom);
  }

  setZoom(zoom) {
    this.zoom = zoom;
    this.canvas.width = Math.ceil(CELL.w * zoom);
    this.canvas.height = Math.ceil(CELL.h * zoom);
    this.ox = Math.round(CELL.ox * zoom);
    this.oy = Math.round(CELL.oy * zoom);
    this.brush = new Brush(this.ctx, zoom);
  }

  render(kind, pose) {
    const { ctx, canvas, zoom } = this;
    const art = PET_ART[pose.as] || PET_ART[kind];
    const w = canvas.width;
    const h = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(zoom, 0, 0, zoom, this.ox, this.oy);
    this.brush.costume = pose.only ? null : costume(pose.outfit);
    this.brush.time = pose.t || 0;
    // Leaning turns the whole pet around its middle: there is little room below the feet
    if (pose.lean) this.brush.at(0, -MIDDLE, pose.lean, () => this.brush.at(0, MIDDLE, 0, () => art.draw(this.brush, pose)));
    else art.draw(this.brush, pose);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Snap soft edges to whole pixels, light the top edge, shade the bottom edge, add an outline
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < solid.length; i++) solid[i] = d[i * 4 + 3] > 120 ? 1 : 0;
    const ol = hexToRgb(pose.as ? PET_ART[kind].outline : pose.color ? mixHex(pose.color, '#140c1c', 0.68) : art.outline);
    if (pose.as) {
      for (let i = 0; i < d.length; i += 4) {
        const k = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
        for (let c = 0; c < 3; c++) d[i + c] = JELLY[0][c] + (JELLY[1][c] - JELLY[0][c]) * k;
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const o = i * 4;
        if (solid[i]) {
          const lit = y > 0 && !solid[i - w];
          const shade = y < h - 1 && !solid[i + w];
          for (let k = 0; k < 3; k++) {
            const v = d[o + k];
            d[o + k] = lit ? v + (255 - v) * 0.22 : shade ? v * 0.82 : v;
          }
          d[o + 3] = 255;
        } else if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) {
          d[o] = ol[0];
          d[o + 1] = ol[1];
          d[o + 2] = ol[2];
          d[o + 3] = 255;
        } else d[o + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }
}
