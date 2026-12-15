// Pixel pets that live along the bottom of the New Tab page. Every kind has its own "brain":
// what it likes to do, how it moves, and how it reacts to the cursor, to clicks and to other pets.
import { PetSprite, CELL } from './petArt.js';
import { renderPixelText } from './pixelFont.js';
import { Matchmaker } from './petMeetings.js';
import { Friendships } from './petFriends.js';
import { Playground } from './petPlayground.js';
import { Secrets, AWAY_AFTER } from './petSecrets.js';
import { STYLES, danceMove } from './petDances.js';

export const PETS = [
  { id: 'cat', name: 'Cat', desc: 'Stalks and pounces on your cursor, grooms, naps a lot' },
  { id: 'dog', name: 'Dog', desc: 'Chases your cursor and runs to wherever you click' },
  { id: 'dino', name: 'Dino', desc: 'Stomps around and roars, startling the others' },
  { id: 'bunny', name: 'Bunny', desc: 'Hops everywhere, eats carrots, runs from your cursor' },
  { id: 'fox', name: 'Fox', desc: 'Trots, sneaks and dives like it is hunting in snow' },
  { id: 'panda', name: 'Panda', desc: 'Sits eating bamboo, rolls instead of walking' },
  { id: 'penguin', name: 'Penguin', desc: 'Waddles, then slides on its belly' },
  { id: 'duck', name: 'Duck', desc: 'Follows other pets, pecks, quacks and flutters' },
  { id: 'frog', name: 'Frog', desc: 'Sits still, makes big leaps, catches flies' },
  { id: 'turtle', name: 'Turtle', desc: 'Very slow; hides in its shell when you get close' },
  { id: 'dragon', name: 'Dragon', desc: 'Flies about, breathes fire, lands to nap' },
  { id: 'ghost', name: 'Ghost', desc: 'Floats, fades away and says boo' }
];

const PET_IDS = new Set(PETS.map((p) => p.id));
const SIZES = { s: 1, m: 1.3, l: 1.6 };
const PIXEL = 2; // one pet pixel = 2 CSS pixels: much finer than the scene behind it
const GRAVITY = 900;
const FRAME_MS = 30; // ~30 fps is plenty for pixel art and easy on the battery
const DANCE_ON = 10; // seconds to keep dancing when we lose track of what Spotify is doing
const FLYERS = new Set(['dragon', 'ghost']);
const MOUTH_OPEN = new Set(['bark', 'quack', 'meow', 'fire', 'roar', 'boo']);

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// [[weight, fn], ...] -> runs one of them
function choose(options) {
  let r = Math.random() * options.reduce((n, o) => n + o[0], 0);
  for (const [weight, fn] of options) {
    r -= weight;
    if (r <= 0) return fn();
  }
  return options[0][1]();
}

class Pet {
  constructor(kind, zoom) {
    this.kind = kind;
    this.sprite = new PetSprite(zoom);
    this.x = 0;
    this.z = 0; // height above the ground
    this.vx = 0;
    this.vz = 0;
    this.face = Math.random() < 0.5 ? 1 : -1;
    this.air = false;
    this.gait = 0;
    this.clock = rand(0, 10); // drives breathing, tails and wings
    this.blinkAt = rand(1, 4);
    this.cooldown = rand(2, 6); // until it may react to the cursor again
    this.emitAt = 0;
    this.alpha = 1;
    this.lane = 0; // current depth; eases towards laneTo
    this.laneTo = 0;
    this.home = 0; // its own lane
    this.meeting = null; // set while it is acting out a meeting with another pet
    this.move = null; // current dance move
    this.off = { dx: 0, rise: 0, lean: 0 }; // where dancing puts it, relative to x and z
    this.start('idle', { dur: rand(0.4, 2) });
  }

  get flies() {
    return FLYERS.has(this.kind);
  }

  get asleep() {
    return this.act === 'sleep';
  }

  // Begin an action. It ends after `dur` seconds or on arrival at `tx`, then runs `then` (or the brain)
  start(act, { dur = Infinity, tx = null, tz = null, speed = 0, chase = null, stopAt = 4, then = null, anchor = null, routine = 'signature' } = {}) {
    Object.assign(this, { act, t: 0, dur, tx, tz, speed, chase, stopAt, then, routine });
    this.slope = 0; // tilt while climbing
    this.frozen = false;
    this.anchor = anchor ?? this.x; // dance steps go back and forth around this spot
    this.emitAt = 0;
  }

  finish(w) {
    const then = this.then;
    this.then = null;
    if (then) then();
    else if (this.meeting) this.start(this.flies ? 'hover' : 'idle', this.flies ? { tx: this.x, tz: this.z } : {}); // wait for the next cue
    else BRAINS[this.kind].next(this, w);
  }

  walkTo(w, x, speed, act = 'walk', then = null) {
    this.start(act, { tx: clamp(x, w.minX, w.maxX), speed, dur: 14, then });
  }

  wander(w, min, max, speed, act = 'walk') {
    let dir = Math.random() < 0.5 ? -1 : 1;
    if (this.x + dir * min < w.minX) dir = 1;
    else if (this.x + dir * min > w.maxX) dir = -1;
    this.walkTo(w, this.x + dir * rand(min, max), speed, act);
  }

  jump(dx, height, then = null) {
    this.vz = Math.sqrt(2 * GRAVITY * height);
    this.vx = dx / ((2 * this.vz) / GRAVITY);
    if (dx) this.face = dx > 0 ? 1 : -1;
    this.air = true;
    this.start('jump', { then });
  }

  // Several hops in a row with a short rest between them
  hop(w, count, dir, length, height, rest) {
    if (count <= 0) return BRAINS[this.kind].next(this, w);
    let d = dir;
    if (this.x + d * length < w.minX) d = 1;
    else if (this.x + d * length > w.maxX) d = -1;
    this.jump(d * length, height, () => this.start('idle', { dur: rest, then: () => this.hop(w, count - 1, d, length, height, rest) }));
  }

  say(w, text, color = '#ffffff') {
    w.emit({ type: 'text', text, color, x: this.x + this.face * 10, z: this.z + 62 * w.size, lane: this.lane, vz: 16, max: 1.3 });
  }

  // Dance around this spot. Passing one keeps a pet in its place in the line
  dance(dur, { tz = null, ...options } = {}) {
    this.start('dance', { dur, tz: this.flies ? tz ?? Math.max(this.z, 10) : null, ...options });
  }

  // Follow the beat. Steps sideways really move the pet; the rest is a small offset that fades away
  // after the dance, so nothing jumps when somebody interrupts it
  danceStep(dt, w) {
    const o = this.off;
    let want = { dx: 0, rise: 0, lean: this.slope };
    if (this.act === 'dance' && !this.air) {
      const m = danceMove(this.kind, w.beat, w, this.routine);
      const before = this.beat ?? w.beat;
      this.move = m;
      want = { dx: m.dx * w.size, rise: m.rise * w.size, lean: m.lean };
      if (m.face) this.face = m.face;
      const to = clamp(clamp(this.anchor, w.minX + 30, w.maxX - 30) + m.go * w.size, w.minX, w.maxX);
      this.x += clamp(to - this.x, -300 * dt, 300 * dt);
      if (m.stomp && Math.floor(before) !== Math.floor(w.beat)) w.dust(this, 2);
      if (m.fire) this.flame(w);
    }
    this.beat = w.beat;
    const k = 1 - Math.exp(-22 * dt);
    const turn = Math.PI * 2;
    o.dx += (want.dx - o.dx) * k;
    o.rise += (want.rise - o.rise) * k;
    const by = want.lean - o.lean;
    o.lean += (by - Math.round(by / turn) * turn) * k; // the short way round
    o.lean -= Math.round(o.lean / turn) * turn;
    if (Math.abs(o.lean) < 0.004) o.lean = 0;
  }

  // Looks one way and the other: where did the music go?
  lookAround(w) {
    const turn = (n) => {
      this.face = -this.face;
      this.wait(rand(0.4, 0.7), n > 1 ? () => turn(n - 1) : null);
    };
    this.wait(rand(0.1, 0.7), () => {
      this.say(w, '?');
      turn(3);
    });
  }

  // A new song: perks up, then usually starts dancing
  perkUp(w) {
    this.wait(rand(0.05, 0.6), () => {
      if (Math.random() < 0.5) this.say(w, '!');
      else this.note(w);
      const then = () => (w.music && Math.random() < 0.6 ? this.dance(rand(5, 9)) : this.wait(rand(0.5, 1.5)));
      if (this.flies) this.start('happy', { dur: 0.8, tx: this.x, tz: this.z, then });
      else this.jump(0, 12, then);
    });
  }

  wait(dur, then = null) {
    this.start(this.flies ? 'hover' : 'idle', { dur, then, ...(this.flies ? { tx: this.x, tz: this.z } : {}) });
  }

  step(dt, w) {
    if (this.frozen) return; // caught in the act
    this.danceStep(dt, w);
    this.t += dt;
    this.clock += dt;
    this.cooldown -= dt;
    this.blinkAt -= dt;
    if (this.blinkAt < -0.12) this.blinkAt = rand(2, 5);

    if (this.air) {
      this.x = this.within(this.x + this.vx * dt, w);
      this.vz -= GRAVITY * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
        this.air = false;
        this.finish(w);
      }
      return;
    }

    if (this.act === 'dance') {
      if (this.tz !== null) this.z += clamp((this.tz - this.z) * 1.3, -90, 90) * dt;
      this.vx = 0;
    } else if (this.flies) this.flyStep(dt, w);
    else this.groundStep(dt, w);

    const brain = BRAINS[this.kind];
    if (brain.react && !this.meeting && this.cooldown <= 0 && !this.asleep && !this.air && this.act !== 'happy') brain.react(this, w);
    this.emitSteady(w);
    if (!this.air && this.t >= this.dur) this.finish(w);
  }

  // Pets stay on the floor, but one that played further out comes back by itself instead of jumping
  within(x, w) {
    return clamp(x, Math.min(w.minX - 20, this.x), Math.max(w.maxX + 20, this.x));
  }

  groundStep(dt, w) {
    if (this.z < 0 && !this.meeting) this.z = Math.min(0, this.z + 150 * dt); // back up from under the player
    if (this.act === 'slide') {
      this.x += this.vx * dt;
      this.vx *= Math.exp(-1.1 * dt);
      if (this.x < w.minX || this.x > w.maxX || Math.abs(this.vx) < 14) {
        this.x = clamp(this.x, w.minX, w.maxX);
        this.finish(w);
      }
      return;
    }
    if (this.chase) this.tx = clamp(this.chase(), w.minX, w.maxX);
    if (this.tx === null) return;
    const dx = this.tx - this.x;
    if (Math.abs(dx) <= this.stopAt) {
      this.moving = false;
      if (this.act !== 'follow') this.finish(w); // a follower waits for its friend to move on
      return;
    }
    this.moving = true;
    this.face = dx > 0 ? 1 : -1;
    const move = Math.min(Math.abs(dx), this.speed * dt);
    this.x += this.face * move;
    const before = this.gait;
    this.gait += move / (this.act === 'run' ? 11 : 6.5) / w.size;
    if (this.kind === 'dino' && Math.floor(before / Math.PI) !== Math.floor(this.gait / Math.PI)) w.dust(this, 2);
    if (this.act === 'run' && this.kind !== 'dino' && Math.random() < dt * 5) w.dust(this, 1);
  }

  flyStep(dt, w) {
    if (this.chase) this.tx = clamp(this.chase(), w.minX, w.maxX);
    const ease = 1 - Math.exp(-2.2 * dt);
    const dx = this.tx === null ? 0 : this.tx - this.x;
    const want = Math.abs(dx) < 6 ? 0 : Math.sign(dx) * Math.min(this.speed, Math.abs(dx) * 1.4);
    this.vx += (want - this.vx) * ease;
    this.x = this.within(this.x + this.vx * dt, w);
    if (Math.abs(this.vx) > 6) this.face = this.vx > 0 ? 1 : -1;
    if (this.tz !== null) this.z += clamp((this.tz - this.z) * 1.3, -90, 90) * dt;
    const there = Math.abs(dx) < 8 && (this.tz === null || Math.abs(this.tz - this.z) < 5);
    if (there && (this.act === 'fly' || this.act === 'land')) this.finish(w);
  }

  // Things that puff out while an action goes on: Zs, music notes, flames
  emitSteady(w) {
    if (this.t < this.emitAt) return;
    if (this.asleep) {
      this.emitAt = this.t + 1.5;
      w.emit({ type: 'text', text: 'z', color: '#dfe8ff', x: this.x + this.face * 16 * w.size, z: this.z + 26 * w.size, lane: this.lane, vx: this.face * 7, vz: 15, max: 2 });
    } else if (this.act === 'dance') {
      const s = STYLES[w.style];
      if (this.t > 0.3) this.note(w);
      this.emitAt = this.t + ((s.notes * 60) / s.bpm) * rand(0.8, 1.2);
    } else if (this.act === 'fire') {
      this.emitAt = this.t + 0.03;
      this.flame(w);
    }
  }

  note(w) {
    w.emit({ type: 'note', color: Math.random() < 0.5 ? '#ffd166' : '#8be9fd', x: this.x + this.off.dx + rand(-16, 16), z: this.z + this.off.rise + 52 * w.size, lane: this.lane, vx: rand(-8, 8), vz: 24, max: 1.4 });
  }

  flame(w) {
    w.emit({ type: 'flame', x: this.x + this.off.dx + this.face * 30 * w.size, z: this.z + this.off.rise + 29 * w.size, lane: this.lane, vx: this.face * rand(70, 130), vz: rand(-16, 22), max: rand(0.3, 0.6) });
  }

  // Petted by a click
  cuddle(w) {
    w.interrupt(this);
    for (let i = 0; i < 4; i++) {
      w.emit({ type: 'heart', x: this.x + rand(-20, 20), z: this.z + rand(34, 56) * w.size, lane: this.lane, vx: rand(-10, 10), vz: rand(22, 42), max: rand(0.9, 1.4) });
    }
    this.cooldown = Math.max(this.cooldown, 4);
    if (this.air) return;
    const line = BRAINS[this.kind].hello;
    if (line) this.say(w, line);
    if (this.flies) this.start('happy', { dur: 1.2, tx: this.x, tz: Math.max(this.z, 30), speed: 0 });
    else this.jump(0, 12, () => this.start('happy', { dur: 1.3 }));
  }

  pose() {
    const { lean } = this.off;
    if (this.act === 'dance' && this.move) {
      const m = this.move;
      return { ...m, t: this.clock, eye: this.blinkAt < 0 ? 'closed' : m.eye, tilt: 0, lean };
    }
    let eye = this.blinkAt < 0 ? 'closed' : 'open';
    if (this.asleep || this.act === 'hmph' || this.act === 'sad') eye = 'closed';
    if (this.act === 'happy') eye = 'happy';
    let act = this.act;
    if (act === 'follow') act = this.moving ? 'walk' : 'idle';
    else if (act === 'jump') act = 'run';
    else if (act === 'fly' && Math.abs(this.vx) > 60) act = 'run';
    return {
      act,
      // Actions with a beginning (tongue, hiding) need time since start; loops use the running clock
      t: act === 'tongue' || act === 'hide' || (act === 'sleep' && this.kind === 'turtle') ? this.t : this.clock,
      gait: this.gait,
      eye,
      mouth: MOUTH_OPEN.has(act) || (this.kind === 'dog' && act === 'run' && !this.air) ? 1 : 0,
      air: this.air,
      tilt: this.air ? clamp(-this.vz / 620, -0.7, 0.7) : 0,
      lean
    };
  }
}

// ---------- Shared habits ----------
const nap = (p, w, min = 9, max = 22) => p.start('sleep', { dur: rand(min, max) * (w.night ? 0.9 : 0.6) });
const rest = (p, act, min, max) => p.start(act, { dur: rand(min, max) });
const sleepy = (w, base) => base * (w.night ? 0.9 : 0.4) * (w.music ? (w.style === 'calm' ? 1.6 : 0.4) : 1); // lullabies work, rock doesn't

// Dancing joins the menu while a song is playing
const danceOption = (p, w) => [w.music ? 2.6 : 0, () => p.dance(rand(5, 9))];

const cursorNear = (p, w, dx, height) => w.cursor.active && w.cursor.h < height && Math.abs(w.cursor.x - p.x) < dx;

function fleeFrom(p, w, x, speed, distance) {
  let dir = p.x >= x ? 1 : -1;
  if (p.x + dir * 60 > w.maxX || p.x + dir * 60 < w.minX) dir = -dir; // cornered: dash past instead
  p.walkTo(w, p.x + dir * distance, speed, 'run');
}

// ---------- One brain per kind ----------
// next: choose what to do now · react: notice the cursor · scare: something startled it · hello: when petted
const BRAINS = {
  cat: {
    hello: 'purr',
    next(p, w) {
      choose([
        [3, () => rest(p, 'sit', 3, 7)],
        [2.5, () => rest(p, 'groom', 2.5, 5)],
        [3, () => p.wander(w, 60, 320, 46)],
        [0.6, () => p.wander(w, 300, 800, 250, 'run')], // sudden zoomies
        [0.7, () => {
          p.say(w, 'meow');
          p.start('meow', { dur: 0.9 });
        }],
        [sleepy(w, 2), () => nap(p, w, 12, 30)],
        danceOption(p, w)
      ]);
    },
    react(p, w) {
      if (!cursorNear(p, w, 340, 170) || !w.cursor.moved) return;
      p.cooldown = rand(9, 18);
      const pounce = () => p.jump(clamp(w.cursor.x - p.x, -120, 120) || p.face * 40, 34, () => rest(p, 'sit', 1.5, 3));
      p.start('stalk', { chase: () => w.cursor.x, speed: 42, stopAt: 100, dur: 6, then: pounce });
    },
    scare: (p, w, x) => fleeFrom(p, w, x, 260, 260)
  },

  dog: {
    hello: 'woof!',
    next(p, w) {
      choose([
        [3, () => rest(p, 'sit', 2, 5)],
        [3, () => p.wander(w, 80, 400, 78)],
        [1.5, () => p.wander(w, 250, 700, 210, 'run')],
        [1, () => {
          p.say(w, 'woof');
          p.start('bark', { dur: 0.9 });
        }],
        [sleepy(w, 1), () => nap(p, w, 8, 16)],
        danceOption(p, w)
      ]);
    },
    react(p, w) {
      if (!w.cursor.active || !w.cursor.moved || Math.abs(w.cursor.x - p.x) < 160) return;
      p.cooldown = rand(8, 16);
      p.start('run', { chase: () => w.cursor.x, speed: 230, stopAt: 46, dur: 5, then: () => BRAINS.dog.arrive(p, w) });
    },
    arrive(p, w) {
      p.say(w, 'woof!');
      p.start('bark', { dur: 1, then: () => rest(p, 'sit', 2, 4) });
    },
    scare: (p, w, x) => {
      p.face = x > p.x ? 1 : -1;
      BRAINS.dog.arrive(p, w); // barks back
    }
  },

  dino: {
    hello: 'rawr?',
    next(p, w) {
      choose([
        [3, () => rest(p, 'idle', 1.5, 4)],
        [4, () => p.wander(w, 80, 420, 52)],
        [1, () => p.wander(w, 250, 600, 150, 'run')],
        [1.6, () => {
          p.say(w, 'RAWR!', '#ffd166');
          p.start('roar', { dur: 1.4 });
          w.startle(p, 260);
        }],
        [sleepy(w, 1), () => nap(p, w)],
        danceOption(p, w)
      ]);
    }
  },

  bunny: {
    hello: 'boing',
    next(p, w) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      choose([
        [4, () => p.hop(w, Math.ceil(rand(1, 5)), dir, 46, 18, 0.16)],
        [2, () => rest(p, 'freeze', 1.5, 3.5)],
        [2, () => rest(p, 'eat', 3, 6)],
        [2, () => rest(p, 'idle', 1, 3)],
        [0.6, () => p.jump(0, 40, () => p.jump(0, 26))], // happy binky
        [sleepy(w, 1), () => nap(p, w, 6, 14)],
        danceOption(p, w)
      ]);
    },
    react(p, w) {
      if (!cursorNear(p, w, 110, 130)) return;
      p.cooldown = 2.5;
      BRAINS.bunny.scare(p, w, w.cursor.x);
    },
    scare: (p, w, x) => p.hop(w, 4, p.x >= x ? 1 : -1, 84, 26, 0.03)
  },

  fox: {
    hello: 'yip!',
    next(p, w) {
      choose([
        [3.5, () => p.wander(w, 100, 450, 96)],
        [1.5, () => p.wander(w, 80, 220, 34, 'stalk')],
        [2, () => rest(p, 'sit', 2, 5)],
        // Listens, crouches, then dives nose first
        [2, () => rest(p, 'idle', 0.4, 0.8)],
        [2, () => p.start('stalk', { dur: 0.9, then: () => p.jump(p.face * (p.x + p.face * 130 > w.maxX || p.x + p.face * 130 < w.minX ? -120 : 120), 62, () => {
          w.dust(p, 6);
          rest(p, 'sit', 1, 2.5);
        }) })],
        [sleepy(w, 1.3), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    react(p, w) {
      if (!cursorNear(p, w, 80, 90)) return;
      p.cooldown = rand(5, 9);
      fleeFrom(p, w, w.cursor.x, 220, 230); // shy: keeps its distance
    }
  },

  panda: {
    hello: 'hug!',
    next(p, w) {
      const dir = p.x > (w.minX + w.maxX) / 2 ? -1 : 1;
      choose([
        [5, () => rest(p, 'eat', 5, 11)],
        [2, () => p.wander(w, 50, 200, 30)],
        [1.6, () => p.walkTo(w, p.x + dir * rand(120, 320), 88, 'roll', () => rest(p, 'sit', 1.5, 3))],
        [2, () => rest(p, 'sit', 2, 5)],
        [sleepy(w, 1.8), () => nap(p, w, 12, 28)],
        danceOption(p, w)
      ]);
    }
  },

  penguin: {
    hello: 'noot!',
    next(p, w) {
      choose([
        [4, () => p.wander(w, 60, 300, 36)],
        [2.5, () => {
          const dir = p.x > (w.minX + w.maxX) / 2 ? -1 : 1;
          p.walkTo(w, p.x + dir * 40, 70, 'walk', () => {
            p.start('slide');
            p.face = dir;
            p.vx = dir * rand(230, 380);
          });
        }],
        [1.5, () => rest(p, 'flap', 1, 2)],
        [3, () => rest(p, 'idle', 1.5, 4)],
        [sleepy(w, 1), () => nap(p, w)],
        danceOption(p, w)
      ]);
    }
  },

  duck: {
    hello: 'quack!',
    next(p, w) {
      const friends = w.pets.filter((o) => o !== p && !o.flies && !o.asleep);
      const friend = friends[Math.floor(Math.random() * friends.length)];
      choose([
        [friend ? 5 : 0, () => p.start('follow', { chase: () => friend.x - friend.face * 52, speed: 92, stopAt: 8, dur: rand(7, 14) })],
        [2, () => p.wander(w, 50, 240, 44)],
        [2, () => rest(p, 'peck', 1.5, 3)],
        [1, () => {
          p.say(w, 'quack');
          p.start('quack', { dur: 0.8 });
        }],
        [1, () => p.jump(p.face * (p.x + p.face * 120 > w.maxX || p.x + p.face * 120 < w.minX ? -100 : 100), 46)],
        [1.5, () => rest(p, 'idle', 1, 3)],
        [sleepy(w, 1), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    scare: (p, w, x) => {
      p.say(w, 'quack!');
      p.jump((p.x >= x ? 1 : -1) * 110, 44);
    }
  },

  frog: {
    hello: 'ribbit',
    next(p, w) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      choose([
        [5, () => rest(p, 'idle', 2.5, 7)],
        [3, () => p.hop(w, Math.ceil(rand(0, 3)), dir, 120, 54, 0.6)],
        [2, () => {
          w.emit({ type: 'fly', x: p.x + p.face * 62 * w.size, z: 34 * w.size, lane: p.lane, max: 0.95 });
          p.start('idle', { dur: 0.7, then: () => p.start('tongue', { dur: 0.55 }) });
        }],
        [1, () => {
          p.say(w, 'ribbit');
          rest(p, 'idle', 1, 2);
        }],
        [sleepy(w, 0.8), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    react(p, w) {
      if (!cursorNear(p, w, 60, 80)) return;
      p.cooldown = 3;
      p.hop(w, 1, p.x >= w.cursor.x ? 1 : -1, 150, 64, 0.3);
    },
    scare: (p, w, x) => p.hop(w, 1, p.x >= x ? 1 : -1, 150, 64, 0.3)
  },

  turtle: {
    hello: 'hi...',
    next(p, w) {
      choose([
        [6, () => p.wander(w, 40, 160, 12)],
        [2, () => rest(p, 'look', 2, 5)],
        [1.5, () => rest(p, 'idle', 2, 4)],
        [sleepy(w, 1.5), () => nap(p, w, 12, 28)],
        danceOption(p, w)
      ]);
    },
    react(p, w) {
      if (!cursorNear(p, w, 70, 80)) return;
      p.cooldown = 6;
      rest(p, 'hide', 2.5, 4.5);
    },
    scare: (p) => rest(p, 'hide', 3, 5)
  },

  dragon: {
    hello: 'grr?',
    next(p, w) {
      const fly = (then = null) => p.start('fly', { tx: rand(w.minX, w.maxX), tz: rand(70, Math.max(90, w.H * 0.34)), speed: rand(90, 170), dur: 9, then });
      choose([
        [5, () => fly()],
        [1.6, () => p.start('fire', { dur: 1.1, tx: p.x, tz: p.z, speed: 0 })],
        [1.5, () => p.start('hover', { dur: rand(1.5, 3), tx: p.x, tz: p.z, speed: 0 })],
        [sleepy(w, 0.9), () => p.start('land', { tx: p.x, tz: 0, speed: 0, dur: 8, then: () => nap(p, w) })],
        danceOption(p, w)
      ]);
    }
  },

  ghost: {
    hello: 'hehe',
    next(p, w) {
      choose([
        [5, () => p.start('fly', { tx: rand(w.minX, w.maxX), tz: rand(24, 150), speed: rand(30, 62), dur: 12 })],
        [2, () => p.start('hover', { dur: rand(2, 4), tx: p.x, tz: p.z, speed: 0 })],
        // Fades out, then reappears somewhere else
        [1.6, () => p.start('fade', { dur: 1.4, tx: p.x, tz: p.z, speed: 0, then: () => {
          p.x = rand(w.minX, w.maxX);
          p.say(w, 'boo!', '#d9ccff');
          p.start('boo', { dur: 1.2, tx: p.x, tz: p.z, speed: 0 });
          w.startle(p, 110);
        } })],
        [w.night ? 0 : 1.5, () => nap(p, w)], // sleeps by day, haunts by night
        danceOption(p, w)
      ]);
    }
  }
};

// ---------- Little effect sprites ----------
const HEART = ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'];
const NOTE = ['..xx', '..x.', '..x.', 'xxx.', 'xxx.'];

export class PetLayer {
  // getScene() describes the page around the pets: { water, paused, lift, minX } and the music:
  //   player         'playing' | 'paused' | 'unknown' (can't tell right now) | 'off' (not our business)
  //   play           may pets play with the page itself?
  //   secrets        may they put on shows when the user seems to be gone?
  //   song           id of the current song
  //   style, energy  how to dance to it
  // page: the parts of the page pets may play with (see petPlayground.js); left out: they don't
  constructor(canvas, getScene, friends = new Friendships(), page = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.getScene = getScene;
    this.pets = [];
    this.particles = [];
    this.textCache = new Map();
    this.on = false;
    this.raf = null;
    this.last = 0;
    this.sampleAt = 0;
    this.lift = 0;
    this.lastMove = -1e9;
    this.player = 'unknown';
    this.song = null; // last song we know of
    this.danceLeft = 0;
    const self = this;
    // What the brains can see and do
    this.world = {
      W: 0,
      H: 0,
      minX: 40,
      maxX: 800,
      size: 1,
      friends,
      night: false,
      music: false, // is there something to dance to?
      style: 'party',
      energy: 0.7,
      beat: 0, // shared by everyone, so they dance in time with each other
      cursor: { x: 0, h: 1e9, active: false, moved: false },
      get pets() {
        return self.pets;
      },
      emit: (o) => {
        if (self.particles.length >= 220) return null;
        const item = { vx: 0, vz: 0, life: 0, max: 1, ...o };
        self.particles.push(item);
        return item;
      },
      // Between heights above the floor and positions on the screen
      heightOf: (y, lane) => self.world.H - 10 - self.lift - lane - y,
      screenY: (z, lane) => self.world.H - 10 - self.lift - lane - z,
      interrupt: (p) => self.matchmaker.interrupt(p),
      dust: (p, n) => {
        for (let i = 0; i < n; i++) self.world.emit({ type: 'dust', x: p.x + rand(-10, 10), z: 2, lane: p.lane, vx: rand(-22, 22), vz: rand(8, 26), max: rand(0.25, 0.5) });
      },
      startle: (from, radius) => {
        self.pets.forEach((o) => {
          const scare = BRAINS[o.kind].scare;
          if (o !== from && scare && !o.meeting && !o.air && !o.asleep && Math.abs(o.x - from.x) < radius) scare(o, self.world, from.x);
        });
      }
    };
    this.matchmaker = new Matchmaker(this.world);
    this.playground = new Playground(this.world, page, (p) => this.matchmaker.free(p), () => this.secrets.soon);
    this.secrets = new Secrets(this.world, page, (p) => this.playground.able(p), () => !!this.playground.scene || !!this.matchmaker.party);
    this.resize();
  }

  resize() {
    this.dpr = window.devicePixelRatio || 1;
    this.world.W = window.innerWidth;
    this.world.H = window.innerHeight;
    this.canvas.width = Math.round(this.world.W * this.dpr);
    this.canvas.height = Math.round(this.world.H * this.dpr);
    this.unit = Math.max(1, Math.round(PIXEL * this.dpr)); // device pixels per pet pixel
    this.sampleAt = 0;
    this.sampleScene();
    this.pets.forEach((p) => {
      p.x = clamp(p.x, this.world.minX, this.world.maxX);
    });
  }

  configure({ on, list, size }) {
    const zoom = SIZES[size] || SIZES.s;
    if (zoom !== this.world.size) {
      this.world.size = zoom;
      this.pets.forEach((p) => p.sprite.setZoom(zoom));
    }
    const want = [...new Set(list || [])].filter((id) => PET_IDS.has(id));
    this.pets = this.pets.filter((p) => want.includes(p.kind));
    want.forEach((kind) => {
      if (this.pets.some((p) => p.kind === kind)) return;
      const p = new Pet(kind, zoom);
      p.x = rand(this.world.minX, this.world.maxX);
      if (p.flies) p.z = rand(40, 120);
      this.pets.push(p);
    });
    // Each pet walks on its own line, so they pass in front of and behind each other
    this.pets.forEach((p, i) => {
      const lane = ((i * 3) % 5) * 8;
      if (p.home === lane && p.placed) return;
      p.home = lane;
      p.laneTo = lane;
      if (!p.placed) p.lane = lane;
      p.placed = true;
    });
    const run = !!on && this.pets.length > 0;
    if (run && !this.raf) {
      this.last = performance.now();
      this.raf = requestAnimationFrame((ts) => this.tick(ts));
    } else if (!run && this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
      this.matchmaker.clear();
      this.playground.stop();
      this.secrets.stop();
      this.particles = [];
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.on = run;
  }

  setPointer(x, y, active) {
    const c = this.world.cursor;
    c.x = x;
    c.y = y;
    c.active = active;
    this.lastMove = performance.now();
  }

  // Any sign that somebody is there
  touch() {
    this.secrets.touch();
  }

  // Visible again after this many seconds. After a short while that proves nothing: another window may
  // just have covered this one. So it is not a sign of the user, and the time counts as quiet time
  welcomeBack(seconds) {
    if (!this.on || this.paused) return;
    if (seconds < AWAY_AFTER) {
      this.secrets.quiet += seconds;
      return;
    }
    this.matchmaker.clear(); // whatever was going on is long over
    this.playground.stop();
    if (!this.secrets.welcome(this.pets)) return;
    const until = rand(8, 12);
    for (let t = 0; t < until && this.secrets.show; t += 1 / 30) {
      this.secrets.surprise = 3;
      this.secrets.grace = 1.3;
      this.update(1 / 30);
    }
  }

  // Start a show at once. Returns false when there is nobody to perform
  showMe() {
    if (!this.on || this.paused) return false;
    this.matchmaker.clear();
    this.playground.stop();
    this.secrets.stop();
    this.pets.forEach((p) => {
      if (!p.air) p.wait(1); // drop everything
    });
    return this.secrets.demo(this.pets);
  }

  // The pet under a screen point, front-most first
  petAt(x, y) {
    if (!this.on) return null;
    const s = this.world.size;
    const hits = this.pets.filter((p) => {
      if (p.passThrough) return false;
      const feet = this.feetY(p);
      return Math.abs(x - this.screenX(p)) < 30 * s && y < feet + 6 && y > feet - 56 * s;
    });
    return hits.sort((a, b) => a.lane - b.lane)[0] || null;
  }

  // Click on a pet = cuddle. Returns true when a pet was hit
  click(x, y) {
    const pet = this.petAt(x, y);
    if (pet) {
      pet.cuddle(this.world);
      return true;
    }
    return false;
  }

  // Click anywhere else = the dog comes running
  call(x) {
    if (!this.on) return;
    const dog = this.pets.find((p) => p.kind === 'dog');
    if (!dog || dog.air) return;
    this.matchmaker.interrupt(dog);
    dog.cooldown = 6;
    const come = () => dog.start('run', { tx: clamp(x, this.world.minX, this.world.maxX), speed: 260, stopAt: 10, dur: 8, then: () => BRAINS.dog.arrive(dog, this.world) });
    if (dog.air) dog.then = come; // was sitting somewhere high up: land first
    else come();
  }

  // Where the pet is drawn. Shadows and clicks use these too
  screenX(p) {
    return p.x + p.off.dx;
  }

  feetY(p) {
    return this.world.H - 10 - this.lift - p.lane - p.z - p.off.rise;
  }

  sampleScene() {
    const s = this.getScene();
    const w = this.world;
    const hour = new Date().getHours();
    w.night = hour >= 22 || hour < 6;
    w.minX = Math.min(w.W * 0.6, Math.max(44, s.minX || 0));
    w.maxX = Math.max(w.minX + 60, w.W - 70);
    this.water = !!s.water;
    this.paused = !!s.paused;
    this.liftTo = s.lift || 0;
    this.playground.on = !!s.play;
    this.secrets.on = !!s.secrets;
    if (STYLES[s.style]) w.style = s.style;
    w.energy = s.energy ?? 0.7;
    this.listen(s.player || 'unknown', s.song || null);
  }

  // Only a pause that Spotify reported counts as one. 'unknown' is a hidden tab, the gap between two
  // songs or a failed request: carry on for a while, then stop without any fuss
  listen(player, song) {
    const w = this.world;
    const was = this.player;
    this.player = player;
    if (player === 'playing') {
      w.music = true;
      this.danceLeft = DANCE_ON;
      // The first song this tab hears about isn't news
      if (song && this.song && song !== this.song) this.unattached().forEach((p) => p.perkUp(w));
    } else if (player === 'paused') {
      this.stopDancing();
      if (was === 'playing') this.unattached().forEach((p) => p.lookAround(w));
    } else if (player === 'off') this.stopDancing();
    if (song) this.song = song;
  }

  unattached() {
    return this.pets.filter((p) => !p.meeting && !p.air && !p.asleep);
  }

  stopDancing() {
    if (!this.world.music) return;
    this.world.music = false;
    this.matchmaker.endParty();
    this.pets.forEach((p) => {
      if (p.act === 'dance') p.wait(rand(0.3, 1));
    });
  }

  tick(ts) {
    this.raf = requestAnimationFrame((t) => this.tick(t));
    if (ts - this.last < FRAME_MS) return;
    const dt = Math.min(0.06, (ts - this.last) / 1000);
    this.last = ts;
    if (ts > this.sampleAt) {
      this.sampleAt = ts + 500;
      this.sampleScene();
    }
    this.lift += (this.liftTo - this.lift) * Math.min(1, dt * 4);
    if (!this.paused) this.update(dt);
    this.draw();
  }

  update(dt) {
    const w = this.world;
    const c = w.cursor;
    c.moved = performance.now() - this.lastMove < 600;
    c.h = w.H - 10 - this.lift - (c.y || 0);
    if (w.music) {
      w.beat += (dt * STYLES[w.style].bpm) / 60;
      if (this.player === 'unknown' && (this.danceLeft -= dt) <= 0) this.stopDancing();
    }
    this.matchmaker.hold = this.secrets.soon;
    this.matchmaker.update(dt, this.pets);
    this.playground.update(dt, this.pets);
    this.secrets.update(dt, this.pets);
    this.pets.forEach((p) => {
      p.step(dt, w);
      p.lane += (p.laneTo - p.lane) * Math.min(1, dt * 3);
      // The music widget opened on top of it, or the window shrank: stroll back into view
      if (!p.meeting && !p.air && !p.asleep && p.act === 'idle' && (p.x < w.minX - 10 || p.x > w.maxX + 10)) p.walkTo(w, p.x < w.minX ? w.minX + 40 : w.maxX - 40, 80);
      const faded = p.act === 'fade' ? Math.max(0, 1 - p.t / 1.2) : p.act === 'dance' && p.move?.alpha ? p.move.alpha : p.kind === 'ghost' ? 0.88 : 1;
      p.alpha += (faded - p.alpha) * Math.min(1, dt * 6);
    });
    this.particles = this.particles.filter((o) => {
      o.life += dt;
      o.x += o.vx * dt;
      o.z += o.vz * dt;
      return o.life < o.max;
    });
  }

  // Fill a block measured in pet pixels, positioned in device pixels
  block(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), w * this.unit, h * this.unit);
  }

  drawShadow(p) {
    const { ctx, unit, dpr } = this;
    const height = p.z + p.off.rise;
    if (height > 420) return; // climbing about on the page, far from the floor
    const ground = (this.world.H - 10 - this.lift - p.lane - Math.min(0, p.z)) * dpr;
    const lift = clamp(1 - height / 170, 0.25, 1);
    const half = Math.round(13 * this.world.size * lift);
    const x = this.screenX(p) * dpr;
    ctx.globalAlpha = p.alpha;
    if (this.water && height < 4) {
      // On water scenes pets stand in the shallows: ripples instead of a shadow
      const grow = Math.floor((p.clock * 3) % 4);
      const r = half + 2 + grow;
      this.block(x - r * unit, ground, 5, 1, 'rgba(255,255,255,0.55)');
      this.block(x + (r - 5) * unit, ground, 5, 1, 'rgba(255,255,255,0.55)');
      this.block(x - (r - 5) * unit, ground + unit * 2, (r - 5) * 2, 1, 'rgba(255,255,255,0.35)');
    } else {
      const a = 0.3 * lift;
      this.block(x - half * unit, ground, half * 2, 1, `rgba(0,0,0,${a})`);
      this.block(x - (half - 2) * unit, ground + unit, (half - 2) * 2, 1, `rgba(0,0,0,${a})`);
    }
    ctx.globalAlpha = 1;
  }

  drawPet(p) {
    const { ctx, unit, dpr } = this;
    const img = p.sprite.render(p.kind, p.pose());
    let feet = this.feetY(p);
    if (p.kind === 'ghost' || (p.flies && p.z > 8)) feet -= Math.sin(p.clock * 2.4) * 4;
    // Whole pet pixels only, so the art never shimmers while moving
    const x = Math.round(this.screenX(p) * dpr);
    const y = Math.round(feet * dpr) + unit;
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(x, y);
    ctx.scale(p.face, 1);
    ctx.drawImage(img, -p.sprite.ox * unit, -p.sprite.oy * unit, img.width * unit, img.height * unit);
    ctx.restore();
  }

  textSprite(text, color) {
    const key = `${color}|${text}`;
    if (!this.textCache.has(key)) this.textCache.set(key, renderPixelText(text, { color, outline: '#1d1522', pad: 2 }));
    return this.textCache.get(key);
  }

  drawParticle(o) {
    const { ctx, unit, dpr } = this;
    const x = o.x * dpr;
    const y = (this.world.H - 10 - this.lift - o.lane - o.z) * dpr;
    const k = o.life / o.max;
    ctx.globalAlpha = k > 0.6 ? Math.max(0, 1 - k) / 0.4 : 1;
    if (o.type === 'text') {
      const s = this.textSprite(o.text, o.color);
      ctx.drawImage(s, Math.round(x - (s.width * unit) / 2), Math.round(y - s.height * unit), s.width * unit, s.height * unit);
    } else if (o.type === 'heart' || o.type === 'note') {
      const rows = o.type === 'heart' ? HEART : NOTE;
      rows.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) {
          if (row[rx] === 'x') this.block(x + (rx - 2) * unit, y + ry * unit, 1, 1, o.type === 'note' ? o.color : ry === 1 && rx === 1 ? '#ffd3dc' : '#ff5c7c');
        }
      });
    } else if (o.type === 'digit') {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(o.spin);
      ctx.drawImage(o.img, (-o.w / 2) * dpr, (-o.h / 2) * dpr, o.w * dpr, o.h * dpr);
      ctx.restore();
    } else if (o.type === 'flag') {
      // Chequered finish flag, waving
      const s = Math.round(this.world.size * 1.2);
      this.block(x, y - 26 * s * unit, 1, 26 * s, '#f4efe6');
      for (let c = 0; c < 4; c++) {
        const wave = Math.round(Math.sin(o.life * 6 - c) * 1);
        for (let r = 0; r < 3; r++) this.block(x + (1 + c * 3 * s) * unit, y + (-26 * s + r * 3 * s + wave) * unit, 3 * s, 3 * s, (c + r) % 2 ? '#1d1522' : '#ffffff');
      }
    } else if (o.type === 'flame') {
      this.block(x, y, k < 0.5 ? 3 : 2, k < 0.5 ? 3 : 2, k < 0.3 ? '#fff3b0' : k < 0.65 ? '#ffb02e' : '#f2542d');
    } else if (o.type === 'fly') {
      const j = o.life * 30;
      this.block(x + Math.sin(j) * 3 * dpr, y + Math.cos(j * 1.3) * 3 * dpr, 2, 1, '#1d1522');
      this.block(x + Math.sin(j) * 3 * dpr, y + Math.cos(j * 1.3) * 3 * dpr - unit, Math.floor(j) % 2 ? 2 : 1, 1, 'rgba(255,255,255,0.8)');
    } else {
      this.block(x, y, 1, 1, 'rgba(255,246,225,0.8)');
    }
    ctx.globalAlpha = 1;
  }

  draw() {
    const { ctx } = this;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.imageSmoothingEnabled = false;
    const order = [...this.pets].sort((a, b) => b.lane - a.lane); // far lanes first
    order.forEach((p) => this.drawShadow(p));
    order.forEach((p) => this.drawPet(p));
    this.particles.forEach((o) => this.drawParticle(o));
  }
}

// Small portrait for the picker in Settings
export function drawPetIcon(canvas, kind) {
  const sprite = new PetSprite(1);
  const img = sprite.render(kind, { act: 'idle', t: 0.35, gait: 0, eye: 'open', mouth: 0, air: false });
  const size = 46;
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d').drawImage(img, -(CELL.ox - size / 2), -(CELL.oy - size + 8));
}
