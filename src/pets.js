// Pixel pets that live along the bottom of the New Tab page. Every kind has its own "brain":
// what it likes to do, how it moves, and how it reacts to the cursor, to clicks and to other pets.
import { PetSprite, CELL, CHAMELEON, OCTOPUS, SPLIT_TIME } from './petArt.js';
import { mixHex } from './pixelHelpers.js';
import { renderPixelText } from './pixelFont.js';
import { Matchmaker } from './petMeetings.js';
import { Friendships } from './petFriends.js';
import { Playground } from './petPlayground.js';
import { GAMES } from './petGames.js';
import { Battle } from './petBattle.js';
import { FX } from './battleFx.js';
import { drawTeams } from './battleRules.js';
import { Secrets, AWAY_AFTER } from './petSecrets.js';
import { costume } from './petCostumes.js';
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
  { id: 'ghost', name: 'Ghost', desc: 'Floats, fades away and says boo' },
  { id: 'octopus', name: 'Octopus', desc: 'Blends in until only its eyes show, squirts ink, loves group hugs' },
  { id: 'raccoon', name: 'Raccoon', desc: 'Steals shiny things, bamboo, bones and the clock' },
  { id: 'sloth', name: 'Sloth', desc: 'Hangs upside down from the page; answers a little later' },
  { id: 'spider', name: 'Spider', desc: 'A little superhero: swings on its web, hangs upside down' },
  { id: 'mole', name: 'Mole', desc: 'Digs down here and comes up over there' },
  { id: 'robot', name: 'Robot', desc: 'Runs on a battery and copies how the others walk' },
  { id: 'chameleon', name: 'Chameleon', desc: 'Changes colour, not always the right one; tastes your cursor' },
  { id: 'slime', name: 'Slime', desc: 'Splits in two when you click it, copies the others, is a trampoline' },
  { id: 'crow', name: 'Crow', desc: 'Brings you little gifts; loves everything that shines' },
  { id: 'woodpecker', name: 'Woodpecker', desc: 'Knocks on the edge of the screen, the clock and the player, in time with the song' },
  { id: 'pigeon', name: 'Pigeon', desc: 'Struts about, begs for crumbs and tells its friends' },
  { id: 'eagle', name: 'Eagle', desc: 'Glides high up, swoops down and gives the others a lift' }
];

const PET_IDS = new Set(PETS.map((p) => p.id));
const SIZES = { s: 1, m: 1.3, l: 1.6 };
const PIXEL = 2; // one pet pixel = 2 CSS pixels: much finer than the scene behind it
const GRAVITY = 900;
const SWING_AIM = 0.3; // seconds the web flies before the spider follows
const SWING_TIME = 1.5;
const CROWD = 12; // more pets than this take turns redrawing
const FRAME_MS = 30; // ~30 fps is plenty for pixel art and easy on the battery
const DANCE_ON = 10; // seconds to keep dancing when we lose track of what Spotify is doing
const FLYERS = new Set(['dragon', 'ghost', 'eagle']);
const BIRDS = new Set(['crow', 'woodpecker', 'pigeon', 'eagle']);
const MOUTH_OPEN = new Set(['bark', 'quack', 'meow', 'fire', 'roar', 'boo', 'wave', 'hug', 'caw']);
const GIFTS = ['coin', 'button', 'shell', 'key']; // from the crow
// Ground pets that are off the ground on purpose
const ALOFT = new Set(['thread', 'wing', 'float', 'perch']);
// Up there, underground, in two pieces: not the moment to notice anything else
const BUSY = new Set([...ALOFT, 'vanish', 'digdown', 'tunnel', 'digup', 'split', 'reboot', 'charge']);
const FROM_START = new Set(['tongue', 'hide', 'split', 'reboot']); // drawings that need the time since they began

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
    this.wear = null; // colour put on for now (octopus, chameleon)
    this.color = null; // colour right now, on its way to that
    this.as = null; // the pet a slime is copying
    this.carry = null; // thing in its mouth
    this.cord = null; // where a robot is plugged in, in screen px
    this.squash = 0;
    this.outfit = null; // id of its costume
    this.trickIn = rand(6, 18); // seconds until it shows off what the costume can do
    this.lastMet = null;
    this.off = { dx: 0, rise: 0, lean: 0 }; // where dancing puts it, relative to x and z
    this.start('idle', { dur: rand(0.4, 2) });
  }

  get flies() {
    return FLYERS.has(this.kind);
  }

  get asleep() {
    return this.act === 'sleep';
  }

  get aloft() {
    return ALOFT.has(this.act);
  }

  get busy() {
    return BUSY.has(this.act);
  }

  // How fast it climbs and dives
  get lift() {
    return this.kind === 'eagle' ? 230 : 90;
  }

  // How deep in the ground: 0 = standing on it, 1 = gone
  get sink() {
    if (this.act === 'tunnel') return 1;
    if (this.act !== 'digdown' && this.act !== 'digup') return 0;
    const k = Math.min(1, this.t / (Number.isFinite(this.dur) ? this.dur : 0.8));
    return this.act === 'digdown' ? k : 1 - k;
  }

  // Begin an action. It ends after `dur` seconds or on arrival at `tx`, then runs `then` (or the brain)
  start(act, { dur = Infinity, tx = null, tz = null, speed = 0, chase = null, stopAt = 4, then = null, anchor = null, routine = 'signature', flip = false, swing = null } = {}) {
    Object.assign(this, { act, t: 0, dur, tx, tz, speed, chase, stopAt, then, routine, flip, swing });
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
    else if (!this.flies && (this.x < w.minX - 10 || this.x > w.maxX + 10)) this.walkTo(w, this.x < w.minX ? w.minX + 40 : w.maxX - 40, 80); // out from behind the player first
    else if (this.outfit && this.trickIn <= 0) this.trick(w);
    else BRAINS[this.kind].next(this, w);
  }

  trick(w) {
    this.trickIn = rand(28, 55);
    costume(this.outfit).trick(this, w);
  }

  // Through the air in a straight line, for pets with and without wings of their own
  soar(w, { x, z, speed, act = 'wing', then = null }) {
    const tx = act === 'float' || act === 'wing' ? clamp(x, 10, w.W - 10) : x;
    if (this.flies) this.start('fly', { tx, tz: Math.max(8, z), speed, dur: 7, then });
    else this.start(act, { tx, tz: z, speed, then });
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
    let want = { dx: 0, rise: 0, lean: this.flip ? Math.PI : this.slope };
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
    this.trickIn -= dt;
    this.blinkAt -= dt;
    if (this.blinkAt < -0.12) this.blinkAt = rand(2, 5);

    const brain = BRAINS[this.kind];
    if (brain.tick) brain.tick(this, dt, w);
    if (brain.color) this.color = blend(this.color || brain.color, this.wear || (this.act === 'camo' ? w.tint : brain.color), dt);
    if (this.squash) this.squash = Math.abs(this.squash) < 0.01 ? 0 : this.squash * Math.exp(-7 * dt);
    // Let go of its thread, for whatever reason
    if (!this.flies && !this.air && !this.meeting && this.z > 0 && !this.aloft) {
      this.air = true;
      this.vx = 0;
      this.vz = 0;
    }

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

    if (brain.react && !this.meeting && !this.busy && this.cooldown <= 0 && !this.asleep && !this.air && this.act !== 'happy') brain.react(this, w);
    this.emitSteady(w);
    const waiting = this.act === 'digdown' && this.meeting; // stays down until the script goes on
    if (!this.air && !waiting && this.t >= this.dur) this.finish(w);
  }

  // Pets stay on the floor, but one that played further out comes back by itself instead of jumping
  within(x, w) {
    return clamp(x, Math.min(w.minX - 20, this.x), Math.max(w.maxX + 20, this.x));
  }

  // On a web from the top of the screen, from one side of it to the other
  swingStep(w) {
    const { x, z, rope, angle, dir } = this.swing;
    const k = clamp((this.t - SWING_AIM) / SWING_TIME, 0, 1);
    const now = -angle * Math.cos(Math.PI * k);
    this.x = this.within(x + dir * rope * Math.sin(now), w);
    this.z = z - rope * Math.cos(now);
    this.slope = -now;
    this.face = dir;
    if (k === 1) this.finish(w);
  }

  groundStep(dt, w) {
    if (this.z < 0 && !this.meeting) this.z = Math.min(0, this.z + 150 * dt); // back up from under the player
    if (this.swing) {
      this.swingStep(w);
      return;
    }
    if (this.act === 'thread') {
      if (this.tz === null) return;
      const up = this.tz - this.z;
      this.z += clamp(up, -this.speed * dt, this.speed * dt);
      if (Math.abs(up) < 1 && this.dur === Infinity) {
        this.z = this.tz;
        this.finish(w);
      }
      return;
    }
    if (this.aloft) {
      if (this.tx === null) return; // staying up there for a while
      const dx = this.tx - this.x;
      const dz = this.tz - this.z;
      const far = Math.hypot(dx, dz);
      const move = Math.min(far, this.speed * dt);
      if (Math.abs(dx) > 2) this.face = dx > 0 ? 1 : -1;
      if (far > 0) {
        this.x += (dx / far) * move;
        this.z += (dz / far) * move;
      }
      this.gait += move / 11 / w.size;
      if (far - move < 0.5) {
        this.x = this.tx;
        this.z = this.tz;
        this.finish(w);
      }
      return;
    }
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
      if (this.act !== 'follow' && !(this.act === 'tunnel' && this.meeting)) this.finish(w); // a follower waits for its friend to move on
      return;
    }
    this.moving = true;
    this.face = dx > 0 ? 1 : -1;
    if (this.act === 'tunnel' && Math.random() < dt * 9) w.dust(this, 1);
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
    if (this.tz !== null) this.z += clamp((this.tz - this.z) * 1.3, -this.lift, this.lift) * dt;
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
    } else if (this.act === 'perch' && !w.music && !this.meeting) {
      this.emitAt = this.t + 1.5;
      this.say(w, 'tok tok');
    } else if (this.act === 'charge') {
      this.emitAt = this.t + 0.5;
      w.sparks(this, 1);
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
    if (this.outfit && (this.flies || this.z < 1)) {
      this.trick(w);
      return;
    }
    const { hello: line, petted } = BRAINS[this.kind];
    if (line) this.say(w, line);
    if (petted && this.z < 1) {
      petted(this, w);
      return;
    }
    if (this.flies) this.start('happy', { dur: 1.2, tx: this.x, tz: Math.max(this.z, 30), speed: 0 });
    else this.jump(0, 12, () => this.start('happy', { dur: 1.3 }));
  }

  pose() {
    const { lean } = this.off;
    const looks = { color: this.color, as: this.as, battery: this.battery, squash: this.squash, sink: this.sink, outfit: this.outfit, knock: this.knock, low: this.flies && this.z < 5 };
    if (this.act === 'dance' && this.move) {
      const m = this.move;
      return { ...looks, ...m, t: this.clock, eye: this.blinkAt < 0 ? 'closed' : m.eye, tilt: 0, lean };
    }
    let eye = this.blinkAt < 0 ? 'closed' : 'open';
    if (this.asleep || this.act === 'hmph' || this.act === 'sad' || this.act === 'hang') eye = 'closed';
    if (this.act === 'happy') eye = 'happy';
    let act = this.act;
    if (act === 'follow') act = this.moving ? 'walk' : 'idle';
    else if (act === 'jump') act = 'run';
    else if (act === 'wing' && !BIRDS.has(this.kind)) act = 'run';
    else if (act === 'float' || act === 'vanish') act = 'idle';
    else if (act === 'fly' && Math.abs(this.vx) > 60) act = 'run';
    return {
      ...looks,
      act,
      // Actions with a beginning (tongue, hiding) need time since start; loops use the running clock
      t: FROM_START.has(act) || (act === 'sleep' && this.kind === 'turtle') ? this.t : this.clock,
      gait: this.gait,
      eye,
      mouth: MOUTH_OPEN.has(act) || (this.kind === 'dog' && act === 'run' && !this.air) ? 1 : 0,
      air: this.air || this.act === 'wing' || this.act === 'float',
      tilt: this.air ? clamp(-this.vz / 620, -0.7, 0.7) : 0,
      lean
    };
  }
}

// Eases one colour towards another
function blend(from, to, dt) {
  if (from === to) return from;
  const next = mixHex(from, to, Math.min(1, dt * 5));
  return next === from ? to : next; // too close to get any closer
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

// Flies up and comes down again at x
function flit(p, w, x, then = null) {
  const to = clamp(x, w.minX, w.maxX);
  const top = clamp(Math.abs(to - p.x) * 0.4, 50, 170);
  p.soar(w, { x: (p.x + to) / 2, z: Math.max(p.z, top), speed: 210, then: () => p.soar(w, { x: to, z: 0, speed: 200, then }) });
}

function flitAway(p, w, x) {
  let dir = p.x >= x ? 1 : -1;
  if (p.x + dir * 150 > w.maxX || p.x + dir * 150 < w.minX) dir = -dir;
  flit(p, w, p.x + dir * rand(240, 420));
}

// ---------- One brain per kind ----------
// next: choose what to do now · react: notice the cursor · scare: something startled it · hello: when petted
export const BRAINS = {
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
  },

  octopus: {
    hello: 'blub',
    color: OCTOPUS,
    next(p, w) {
      choose([
        [3, () => p.wander(w, 60, 260, 52)],
        [2.5, () => rest(p, 'idle', 1.5, 4)],
        [2.4, () => p.start('camo', { dur: rand(5, 9), then: () => {
          p.say(w, 'surprise!');
          p.start('happy', { dur: 1 });
        } })],
        [1, () => rest(p, 'wave', 1.2, 2.2)],
        [sleepy(w, 1), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    react(p, w) {
      if (!cursorNear(p, w, 70, 80) || p.act === 'camo') return;
      p.cooldown = rand(7, 12);
      BRAINS.octopus.scare(p, w, w.cursor.x);
    },
    // Ink, and gone
    scare(p, w, x) {
      w.ink(p, 14);
      p.jump((p.x >= x ? 1 : -1) * 130, 34, () => p.start('camo', { dur: 3 }));
    }
  },

  raccoon: {
    hello: 'heh',
    next(p, w) {
      choose([
        [2.5, () => p.wander(w, 80, 340, 70)],
        [2, () => p.wander(w, 80, 240, 38, 'stalk')],
        [2, () => rest(p, 'groom', 2, 4)], // washing its paws
        [2, () => rest(p, 'sit', 2, 5)],
        // Finds something shiny and carries it off
        [1.6, () => {
          p.say(w, 'ooh, shiny');
          p.start('groom', { dur: 1, then: () => {
            p.carry = 'coin';
            const dir = p.x > (w.minX + w.maxX) / 2 ? -1 : 1;
            p.walkTo(w, p.x + dir * rand(150, 380), 120, 'run', () => {
              p.carry = null;
              w.emit({ type: 'item', item: 'coin', x: p.x + p.face * 20, z: 3, lane: p.lane, max: 9 });
              p.say(w, 'my stash');
              rest(p, 'sit', 1.5, 3);
            });
          } });
        }],
        [w.night ? 0 : 1.6, () => nap(p, w)], // up all night
        danceOption(p, w)
      ]);
    },
    react(p, w) {
      if (!cursorNear(p, w, 80, 90)) return;
      p.cooldown = rand(6, 11);
      const x = w.cursor.x;
      p.say(w, "wasn't me!");
      p.start('freeze', { dur: 0.7, then: () => fleeFrom(p, w, x, 210, 220) });
    },
    scare: (p, w, x) => fleeFrom(p, w, x, 230, 240)
  },

  sloth: {
    hello: 'mmm...',
    next(p, w) {
      choose([
        [4, () => p.wander(w, 20, 70, 7)],
        [3, () => rest(p, 'sit', 5, 10)],
        [1, () => rest(p, 'groom', 3, 5)], // scratching, very slowly
        [sleepy(w, 1) + 3, () => nap(p, w, 16, 34)],
        danceOption(p, w)
      ]);
    },
    react(p, w) {
      if (!cursorNear(p, w, 110, 120)) return;
      p.cooldown = rand(14, 24);
      p.start('sit', { dur: 2.6, then: () => {
        p.say(w, '...oh, hi'); // you may be gone by now
        rest(p, 'happy', 1.5, 2);
      } });
    }
  },

  spider: {
    hello: 'tik tik',
    next(p, w) {
      choose([
        [7, () => p.wander(w, 120, 480, 62)], // mostly on foot: the web stays something special
        [2, () => rest(p, 'idle', 1.5, 3.5)],
        [0.45, () => BRAINS.spider.swing(p, w)],
        [0.55, () => BRAINS.spider.climb(p, w, rand(110, Math.max(140, Math.min(420, w.H * 0.4))), rand(3, 7))],
        [sleepy(w, 0.9), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    // Up a little, then from web to web across the screen
    swing(p, w, dir = p.x < (w.minX + w.maxX) / 2 ? 1 : -1) {
      const low = 44 * w.size;
      const top = w.heightOf(0, p.lane);
      const rope = top - low;
      const room = dir > 0 ? w.maxX - 40 - p.x : p.x - w.minX - 40;
      const swings = clamp(Math.round(room / (rope * 0.75)), 1, 3);
      const wide = Math.min(room / swings, rope * 0.85);
      if (rope < 120 || wide < 90) {
        BRAINS.spider.climb(p, w, Math.max(60, Math.min(200, top / 2)), 3);
        return;
      }
      const angle = Math.asin(wide / 2 / rope);
      const from = p.x;
      const shoot = (n) => {
        p.say(w, 'thwip!');
        p.start('thread', { swing: { x: from + dir * wide * (n + 0.5), z: top, rope, angle, dir }, then: () => {
          if (n + 1 < swings) shoot(n + 1);
          else p.jump(clamp(p.x + dir * 40, w.minX, w.maxX) - p.x, 24, () => p.start('happy', { dur: 1 })); // and a landing
        } });
      };
      p.start('thread', { tz: top - rope * Math.cos(angle), speed: 230, then: () => shoot(0) });
    },
    // Up its thread, hang around upside down, down again
    climb(p, w, height, time) {
      const down = () => p.start('thread', { tz: 0, speed: 70 });
      p.start('thread', { tz: height, speed: 170, then: () => p.start('thread', { tz: height, dur: time, flip: true, then: down }) });
    },
    react(p, w) {
      if (!cursorNear(p, w, 75, 90)) return;
      p.cooldown = rand(8, 14);
      if (Math.random() < 0.3) BRAINS.spider.swing(p, w, p.x >= w.cursor.x ? 1 : -1);
      else fleeFrom(p, w, w.cursor.x, 180, 200);
    },
    scare(p, w) {
      p.say(w, 'eep!');
      BRAINS.spider.climb(p, w, 240, 3);
    }
  },

  mole: {
    hello: 'oh! hi',
    next(p, w) {
      choose([
        [3.4, () => BRAINS.mole.dig(p, w, rand(w.minX, w.maxX))],
        [2, () => p.wander(w, 30, 140, 32)],
        [2, () => rest(p, 'idle', 1.5, 3.5)],
        [1, () => rest(p, 'look', 1.5, 3)],
        [sleepy(w, 1.2), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    dig(p, w, x) {
      w.mound(p);
      const up = () => {
        w.mound(p);
        p.start('digup', { dur: 0.7, then: () => {
          if (Math.random() < 0.4) p.say(w, 'where am I?');
          rest(p, 'idle', 1, 2);
        } });
      };
      const to = clamp(x, w.minX, w.maxX);
      p.start('digdown', { dur: 0.9, then: () => p.start('tunnel', { tx: to, speed: 130, dur: 14, then: up }) });
    },
    react(p, w) {
      if (!cursorNear(p, w, 70, 80)) return;
      p.cooldown = rand(6, 10);
      BRAINS.mole.scare(p, w, w.cursor.x);
    },
    scare: (p, w, x) => BRAINS.mole.dig(p, w, p.x + (p.x >= x ? 1 : -1) * rand(180, 320))
  },

  robot: {
    hello: 'beep!',
    // Runs on a battery; dancing takes more
    tick(p, dt, w) {
      p.battery ??= rand(0.5, 1);
      if (p.act !== 'charge') p.battery = Math.max(0.05, p.battery - (dt / 110) * (p.act === 'dance' ? 1.6 : 1));
      if (p.battery < 0.2 && p.act !== 'charge' && Math.random() < dt * 1.5) w.sparks(p, 1);
    },
    next(p, w) {
      if (p.battery < 0.2) {
        p.say(w, 'low power', '#ff5d5d');
        p.start('charge', { dur: 6, then: () => {
          p.battery = 0.8;
          p.say(w, 'beep!', '#5cf2e3');
          p.start('happy', { dur: 1 });
        } });
        return;
      }
      choose([
        [4, () => BRAINS.robot.walk(p, w)],
        [2, () => rest(p, 'scan', 1.5, 3)],
        [2, () => rest(p, 'idle', 1, 3)],
        [0.8, () => {
          p.say(w, 'beep boop', '#5cf2e3');
          rest(p, 'happy', 1, 1.6);
        }],
        [sleepy(w, 0.8), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    // Walks the way the last pet it met does
    walk(p, w) {
      const like = p.lastMet;
      const k = 0.45 + 0.55 * p.battery;
      if (['bunny', 'frog', 'slime'].includes(like)) p.hop(w, 3, Math.random() < 0.5 ? -1 : 1, 60 * k, 22, 0.25);
      else if (['turtle', 'sloth'].includes(like)) p.wander(w, 30, 110, 13);
      else if (like === 'panda') p.wander(w, 120, 300, 88 * k, 'roll');
      else if (['raccoon', 'cat'].includes(like)) p.wander(w, 80, 220, 40 * k, 'stalk');
      else if (['dog', 'fox'].includes(like)) p.wander(w, 160, 460, 170 * k, 'run');
      else if (['dragon', 'ghost'].includes(like)) p.hop(w, 1, Math.random() < 0.5 ? -1 : 1, 130 * k, 90, 0.3); // tries to fly
      else p.wander(w, 80, 320, 58 * k);
    },
    react(p, w) {
      if (!cursorNear(p, w, 130, 140) || !w.cursor.moved) return;
      p.cooldown = rand(10, 18);
      p.face = w.cursor.x >= p.x ? 1 : -1;
      p.start('scan', { dur: 1.6, then: () => {
        p.say(w, 'human found', '#5cf2e3');
        p.start('happy', { dur: 1.2 });
      } });
    },
    scare(p, w) {
      p.say(w, 'bzzzt', '#ff5d5d');
      w.sparks(p, 5);
      p.start('reboot', { dur: 2.2, then: () => p.say(w, 'hello world', '#5cf2e3') });
    }
  },

  chameleon: {
    hello: 'eek',
    color: CHAMELEON,
    next(p, w) {
      p.wear = null;
      choose([
        [3, () => p.wander(w, 30, 150, 26)],
        [2, () => rest(p, 'idle', 2, 5)],
        [2.6, () => BRAINS.chameleon.blend(p, w)],
        [1.4, () => {
          w.emit({ type: 'fly', x: p.x + p.face * 70 * w.size, z: 34 * w.size, lane: p.lane, max: 0.95 });
          p.start('idle', { dur: 0.7, then: () => p.start('tongue', { dur: 0.55 }) });
        }],
        [sleepy(w, 1), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    // Blending in, though not always with the right thing
    blend(p, w) {
      const wrong = Math.random() < 0.35;
      p.wear = wrong ? '#ff5fa2' : w.tint;
      p.start(wrong ? 'idle' : 'camo', { dur: wrong ? 2 : rand(4, 7), then: () => {
        p.wear = wrong ? '#ff8f8f' : null;
        p.say(w, wrong ? 'oops' : 'ta-da!');
        rest(p, wrong ? 'sad' : 'happy', 1, 1.6);
      } });
    },
    // The cursor sparkles, and sparkling things are food
    react(p, w) {
      if (!cursorNear(p, w, 150, 130) || !w.cursor.moved) return;
      p.cooldown = rand(7, 13);
      const { x, h } = w.cursor;
      p.face = x >= p.x ? 1 : -1;
      p.start('tongue', { dur: 0.6, then: () => {
        p.say(w, 'sparkly!');
        rest(p, 'happy', 0.8, 1.3);
      } });
      const mouth = { x: p.x + p.face * 36 * w.size, z: 24 * w.size };
      for (let i = 0; i < 5; i++) {
        const time = 0.45 + i * 0.05;
        const from = { x: x + rand(-8, 8), z: h - p.lane + rand(-8, 8) };
        w.emit({ type: 'spark', color: i % 2 ? '#ffffff' : '#ffd166', x: from.x, z: from.z, lane: p.lane, vx: (mouth.x - from.x) / time, vz: (mouth.z - from.z) / time, max: time });
      }
    },
    petted(p) {
      p.wear = '#ff8fb0'; // blushing
      p.start('happy', { dur: 2 });
    },
    scare(p, w, x) {
      p.wear = '#f4f0e6'; // pale with fear
      let dir = p.x >= x ? 1 : -1;
      if (p.x + dir * 60 > w.maxX || p.x + dir * 60 < w.minX) dir = -dir;
      p.walkTo(w, p.x + dir * 170, 130, 'run');
    }
  },

  slime: {
    hello: 'blorp',
    next(p, w) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      choose([
        [4, () => p.hop(w, Math.ceil(rand(1, 4)), dir, 40, 16, 0.35)],
        [2.5, () => rest(p, 'idle', 1.5, 4)],
        [1.6, () => rest(p, 'flat', 2, 4)], // melting a bit
        [0.8, () => p.start('split', { dur: SPLIT_TIME })],
        [sleepy(w, 1), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    // Poked: falls apart in two, then pulls itself together
    petted(p, w) {
      p.start('split', { dur: SPLIT_TIME, then: () => {
        p.squash = 0.4;
        p.say(w, 'whole again');
        p.start('happy', { dur: 1 });
      } });
    },
    scare(p) {
      p.squash = 0.5;
      p.start('flat', { dur: 1.8 });
    }
  },

  crow: {
    hello: 'caw!',
    next(p, w) {
      choose([
        [6, () => p.wander(w, 80, 340, 48)],
        [1.4, () => p.hop(w, 2, Math.random() < 0.5 ? -1 : 1, 44, 14, 0.2)],
        [2, () => rest(p, 'idle', 1.5, 3.5)],
        [1.2, () => rest(p, 'peck', 1.2, 2.4)],
        [1, () => {
          p.say(w, 'caw!');
          p.start('caw', { dur: 0.9 });
        }],
        [0.6, () => flit(p, w, rand(w.minX, w.maxX))],
        [1.2, () => BRAINS.crow.gift(p, w)],
        [sleepy(w, 1), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    // Fetches something from outside and leaves it where you are
    gift(p, w) {
      const you = w.cursor.active ? w.cursor.x : rand(w.minX, w.maxX);
      const to = clamp(you, w.minX + 40, w.maxX - 40);
      const away = p.x > (w.minX + w.maxX) / 2 ? w.maxX - 10 : w.minX + 10;
      p.soar(w, { x: away, z: rand(150, 220), speed: 230, then: () => {
        p.carry = GIFTS[Math.floor(Math.random() * GIFTS.length)];
        flit(p, w, to, () => {
          const item = p.carry;
          p.carry = null;
          if (item) w.emit({ type: 'item', item, x: p.x + p.face * 26 * w.size, z: 2, lane: p.lane, max: 25 });
          p.say(w, 'for you!', '#ffd166');
          rest(p, 'happy', 1.2, 1.8);
        });
      } });
    },
    react(p, w) {
      if (!cursorNear(p, w, 70, 90)) return;
      p.cooldown = rand(9, 15);
      BRAINS.crow.scare(p, w, w.cursor.x);
    },
    scare(p, w, x) {
      p.say(w, 'caw!');
      flitAway(p, w, x);
    }
  },

  woodpecker: {
    hello: 'tik!',
    // Knocks in bursts, or along with the song
    tick(p, dt, w) {
      if (p.act !== 'perch') {
        p.knock = 0;
        return;
      }
      p.knock = w.music ? Math.max(0, Math.sin(w.beat * Math.PI * 4)) : p.t % 1.5 < 0.8 ? Math.max(0, Math.sin(p.t * 40)) : 0;
    },
    next(p, w) {
      choose([
        [6, () => p.wander(w, 80, 320, 44)],
        [2, () => rest(p, 'idle', 1.2, 3)],
        [1.4, () => rest(p, 'peck', 1.2, 2.6)],
        [1.3, () => BRAINS.woodpecker.drum(p, w)],
        [0.5, () => flit(p, w, rand(w.minX, w.maxX))],
        [sleepy(w, 0.9), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    // The edge of the screen sounds best
    drum(p, w) {
      p.soar(w, { x: w.W - 24 * w.size, z: rand(110, Math.max(130, w.H * 0.4)), speed: 210, then: () => {
        p.face = 1;
        p.start('perch', { dur: rand(4, 8), then: () => flit(p, w, w.maxX - rand(40, 400)) });
      } });
    },
    react(p, w) {
      if (!cursorNear(p, w, 70, 90)) return;
      p.cooldown = rand(8, 14);
      flitAway(p, w, w.cursor.x);
    },
    scare: (p, w, x) => flitAway(p, w, x)
  },

  pigeon: {
    hello: 'coo!',
    next(p, w) {
      choose([
        [5, () => p.wander(w, 60, 300, 40)], // strutting, head first
        [2.2, () => rest(p, 'peck', 1.5, 3.2)],
        [1.6, () => rest(p, 'idle', 1, 2.6)],
        [1, () => {
          p.say(w, 'coo coo');
          p.start('caw', { dur: 1 });
        }],
        [0.5, () => flit(p, w, rand(w.minX, w.maxX))],
        [sleepy(w, 1), () => nap(p, w)],
        danceOption(p, w)
      ]);
    },
    // Somebody! Perhaps with bread
    react(p, w) {
      if (!cursorNear(p, w, 340, 170) || !w.cursor.moved) return;
      p.cooldown = rand(12, 20);
      const side = p.x >= w.cursor.x ? 1 : -1;
      p.walkTo(w, w.cursor.x + side * 34, 74, 'walk', () => {
        p.face = -side;
        p.say(w, 'crumbs?');
        rest(p, 'idle', 1.6, 2.4);
      });
    },
    // Clicking it drops some crumbs
    petted(p, w) {
      p.say(w, 'crumbs!', '#ffd166');
      w.emit({ type: 'item', item: 'crumbs', x: p.x + p.face * 26 * w.size, z: 0, lane: p.lane, max: 4 });
      p.start('peck', { dur: 3, then: () => p.start('happy', { dur: 0.8 }) });
    },
    scare: (p, w, x) => flitAway(p, w, x)
  },

  eagle: {
    hello: 'screee',
    next(p, w) {
      const high = () => rand(Math.min(160, w.H * 0.3), Math.max(170, w.H * 0.52));
      choose([
        [5, () => p.start('fly', { tx: rand(w.minX, w.maxX), tz: high(), speed: rand(130, 230), dur: 11 })],
        // Down like a stone, along the ground and up again
        [1.5, () => {
          const dir = p.x > (w.minX + w.maxX) / 2 ? -1 : 1;
          p.say(w, 'screee!');
          p.start('fly', { tx: clamp(p.x + dir * 320, w.minX, w.maxX), tz: 26, speed: 300, dur: 7, then: () => {
            w.dust(p, 6);
            p.start('fly', { tx: clamp(p.x + dir * 380, w.minX, w.maxX), tz: high(), speed: 260, dur: 9 });
          } });
        }],
        [1.6, () => p.start('land', { tx: p.x, tz: 0, speed: 0, dur: 8, then: () => p.start('idle', { dur: rand(3, 6), tx: p.x, tz: 0 }) })],
        [sleepy(w, 0.8), () => p.start('land', { tx: p.x, tz: 0, speed: 0, dur: 8, then: () => nap(p, w) })],
        danceOption(p, w)
      ]);
    }
  }
};

// ---------- Little effect sprites ----------
const HEART = ['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'];
const ITEMS = {
  bamboo: { rows: ['.....ll', '...gll.', '..gg...', '.gg....', 'gg.....'], colors: { g: '#7cc24a', l: '#4f9a34' } },
  bone: { rows: ['w.....w', 'wwwwwww', 'wwwwwww', 'w.....w'], colors: { w: '#fff6e0' } },
  coin: { rows: ['.yy.', 'yoyy', 'yoyy', '.yy.'], colors: { y: '#ffd166', o: '#fff3b0' } },
  button: { rows: ['.rrr.', 'rwrwr', 'rrrrr', 'rwrwr', '.rrr.'], colors: { r: '#e8606e', w: '#7a2836' } },
  shell: { rows: ['..p..', '.pwp.', 'pwpwp', 'pwpwp', '.ppp.'], colors: { p: '#ffb3c1', w: '#fff0ea' } },
  key: { rows: ['.yy....', 'y..yyyy', 'y..y.y.', '.yy....'], colors: { y: '#ffd166' } },
  carrot: { rows: ['..g.g..', '...g...', '..ooo..', '..odo..', '..ooo..', '..doo..', '...o...', '...o...'], colors: { g: '#7cc24a', o: '#ff9a3c', d: '#e07a20' } },
  can: { rows: ['...ss...', 'ssssssss', '.dsdsds.', '.dsdsds.', '.dsdsds.', '.dsdsds.', '.ssssss.'], colors: { s: '#aab4c4', d: '#76808f' } },
  bubble: { rows: ['..bbbb..', '.b....b.', 'b.ww...b', 'b.w....b', 'b......b', 'b......b', '.b....b.', '..bbbb..'], colors: { b: '#9fdcf7', w: '#ffffff' } },
  dirt: { rows: ['.dd..', 'dddd.', 'dbddd', '.dddd'], colors: { d: '#7d583d', b: '#94694a' } },
  crumbs: { rows: ['..c...c..', 'c..cc..c.', '.cc..cc.c'], colors: { c: '#e9c98f' } },
  chest: { rows: ['.bbbbbbbbb.', 'bbbbbbbbbbb', 'gggggyggggg', 'bbbbbybbbbb', 'bbbbbbbbbbb', 'bbbbbbbbbbb'], colors: { b: '#8a5a35', g: '#ffd166', y: '#fff3b0' } },
  cake: { rows: ['.....y.....', '.....r.....', '..wwwwwww..', '..wpwwpww..', '..ccccccc..', '.wwwwwwwww.', '.pwwpwwpww.', '.ccccccccc.', 'sssssssssss'], colors: { y: '#ffe066', r: '#e23b4e', w: '#fff6f0', p: '#ff9ecb', c: '#d99a5b', s: '#cfd6e4' } }
};
const BITS = ['#ff5fa2', '#ffe066', '#5cf2e3', '#7be36b', '#b07cf2'];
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
    this.onMoment = null; // called with { label, kinds, box } right after a moment worth a photo was drawn
    this.shot = null;
    this.battle = null; // see petBattle.js
    this.planned = null; // a battle that starts as soon as everybody has time: { last }
    this.onBattle = null; // called with the battle when one starts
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
      tint: '#6f8f6a', // the ground around here, for those who like to blend in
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
      has: (type) => self.particles.some((o) => o.type === type),
      mound: (p) => {
        self.world.dust(p, 5);
        self.world.emit({ type: 'mound', x: p.x, z: 0, lane: p.lane, max: 8 });
      },
      ink: (p, n) => {
        for (let i = 0; i < n; i++) self.world.emit({ type: 'ink', x: p.x + rand(-14, 14), z: rand(4, 34), lane: p.lane, vx: rand(-34, 34), vz: rand(-6, 22), max: rand(0.8, 1.9) });
      },
      smoke: (p, n) => {
        for (let i = 0; i < n; i++) self.world.emit({ type: 'ink', color: i % 2 ? '#e8ecf4' : '#b9c0d0', x: p.x + rand(-16, 16), z: p.z + rand(2, 44) * self.world.size, lane: p.lane, vx: rand(-26, 26), vz: rand(2, 24), max: rand(0.5, 1.1) });
      },
      confetti: (p, n) => {
        for (let i = 0; i < n; i++) self.world.emit({ type: 'bit', color: BITS[i % BITS.length], x: p.x + rand(-90, 90), z: p.z + rand(70, 170), lane: p.lane, vx: rand(-14, 14), vz: rand(-70, -38), max: rand(1.4, 2.4) });
      },
      snap: (label, pets) => {
        if (self.onMoment && !self.shot) self.shot = { label, pets: [...pets] };
      },
      sparks: (p, n) => {
        for (let i = 0; i < n; i++) self.world.emit({ type: 'spark', color: Math.random() < 0.5 ? '#ffe97a' : '#ffffff', x: p.x + rand(-14, 14), z: p.z + rand(24, 60) * self.world.size, lane: p.lane, vx: rand(-40, 40), vz: rand(-10, 40), max: rand(0.25, 0.5) });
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
          if (o !== from && scare && !o.meeting && !o.air && !o.asleep && !o.busy && Math.abs(o.x - from.x) < radius) scare(o, self.world, from.x);
        });
      }
    };
    this.matchmaker = new Matchmaker(this.world);
    this.playground = new Playground(this.world, page, (p) => this.matchmaker.free(p), () => this.secrets.soon || !!this.planned, GAMES);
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

  configure({ on, list, size, outfits = {} }) {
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
    this.pets.forEach((p) => {
      const id = costume(outfits?.[p.kind]) ? outfits[p.kind] : null;
      if (id && id !== p.outfit) p.trickIn = rand(4, 12); // can't wait to show it
      p.outfit = id;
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
      this.stopBattle();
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
    if (!this.on || this.paused || this.battle) return;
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
    this.stopBattle();
    this.dropEverything();
    return this.secrets.demo(this.pets);
  }

  dropEverything() {
    this.matchmaker.clear();
    this.playground.stop();
    this.secrets.stop();
    this.pets.forEach((p) => {
      if (p.air) return;
      p.wait(1);
      if (!p.flies && p.z > 0) p.air = true;
    });
  }

  // ---------- Battles ----------
  // A battle right now. last: the match before, which won't come straight back
  startBattle({ last = null, teams = null } = {}) {
    if (!this.on || this.paused || this.pets.length < 2) return false;
    this.stopBattle();
    this.dropEverything();
    this.battle = new Battle(this.pets, this.world, teams || drawTeams(this.pets.map((p) => p.kind), last));
    if (this.onBattle) this.onBattle(this.battle);
    return true;
  }

  // A battle as soon as nothing else is going on
  planBattle(last = null) {
    if (this.on && !this.battle) this.planned = { last };
  }

  stopBattle() {
    this.planned = null;
    if (!this.battle) return;
    this.battle.end();
    this.battle = null;
  }

  updateBattle(dt) {
    const b = this.battle;
    const gone = b.members.filter((p) => !this.pets.includes(p)); // switched off in Settings
    if (gone.some((p) => b.fighterOf.has(p))) {
      this.stopBattle();
      return;
    }
    gone.forEach((p) => b.leave(p));
    this.pets.forEach((p) => {
      if (p.meeting !== b) b.join(p); // new here: come and watch
    });
    if (!b.step(dt)) this.stopBattle();
  }

  // The pet under a screen point, front-most first
  petAt(x, y) {
    if (!this.on) return null;
    const s = this.world.size;
    const hits = this.pets.filter((p) => {
      if (p.passThrough || p.sink > 0.9) return false;
      const feet = this.feetY(p);
      return Math.abs(x - this.screenX(p)) < 30 * s && y < feet + 6 && y > feet - 56 * s;
    });
    return hits.sort((a, b) => a.lane - b.lane)[0] || null;
  }

  // Click on a pet = cuddle. Returns true when a pet was hit
  click(x, y) {
    const pet = this.petAt(x, y);
    if (pet) {
      if (this.battle) this.battle.hearts(pet, 3); // just a pat: they are busy
      else pet.cuddle(this.world);
      return true;
    }
    return false;
  }

  // Click anywhere else = the dog comes running
  call(x) {
    if (!this.on || this.battle) return;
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
    if (s.tint) w.tint = s.tint;
    this.paused = !!s.paused;
    this.occupied = !!s.occupied; // the user is typing or reading something: no surprises now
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
    return this.pets.filter((p) => !p.meeting && !p.air && !p.asleep && !p.busy);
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
    if (this.shot) this.develop();
  }

  // Hands over the moment that was just drawn, with the part of the screen it happened in
  develop() {
    const { label, pets } = this.shot;
    this.shot = null;
    const { W, H, size } = this.world;
    // Up close: whoever is far away from the star stays out of the picture
    const there = pets.filter((p) => this.pets.includes(p) && Math.abs(p.x - pets[0].x) < 420 * size);
    if (!there.length || !this.onMoment) return;
    const xs = there.map((p) => this.screenX(p));
    const ys = there.map((p) => this.feetY(p));
    const left = Math.min(...xs) - 70 * size;
    const right = Math.max(...xs) + 70 * size;
    const top = Math.min(...ys) - 110 * size;
    const bottom = Math.max(...ys) + 24;
    const w = Math.min(W, Math.max(440, right - left, (bottom - top) * 1.6));
    const h = Math.min(H, w / 1.6);
    this.onMoment({
      label,
      kinds: there.map((p) => p.kind),
      box: { x: clamp((left + right - w) / 2, 0, W - w), y: clamp(bottom - h, 0, H - h), w, h }
    });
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
    if (this.battle) this.updateBattle(dt);
    else {
      this.matchmaker.hold = this.secrets.soon || !!this.planned;
      this.secrets.hold = !!this.planned;
      this.matchmaker.update(dt, this.pets);
      this.playground.update(dt, this.pets);
      this.secrets.update(dt, this.pets);
      const quiet = !this.matchmaker.active.length && !this.matchmaker.party && !this.playground.scene && !this.secrets.show;
      if (this.planned && quiet && !this.occupied) {
        const { last } = this.planned;
        this.planned = null;
        this.startBattle({ last });
      }
    }
    this.pets.forEach((p) => {
      p.step(dt, w);
      p.lane += (p.laneTo - p.lane) * Math.min(1, dt * 3);
      // The music widget opened on top of it, or the window shrank: stroll back into view
      if (!p.meeting && !p.air && !p.asleep && p.act === 'idle' && (p.x < w.minX - 10 || p.x > w.maxX + 10)) p.walkTo(w, p.x < w.minX ? w.minX + 40 : w.maxX - 40, 80);
      const faded = p.act === 'fade' ? Math.max(0, 1 - p.t / 1.2) : p.act === 'vanish' ? 0 : p.act === 'camo' ? 0.4 : p.act === 'dance' && p.move?.alpha ? p.move.alpha : p.kind === 'ghost' ? 0.88 : 1;
      p.alpha += (faded - p.alpha) * Math.min(1, dt * (p.act === 'vanish' ? 14 : 6));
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
    if (p.sink > 0.4) return;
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
    const pose = p.pose();
    const sink = pose.sink || 0;
    if (p.act === 'thread' || p.cord) this.drawLine(p);
    if (sink > 0.02) this.drawHole(p);
    if (sink >= 1) return;
    // In a crowd the pets take turns: each picture is redrawn every second or third frame, though everybody still moves in every frame
    const look = `${p.act}|${p.as}|${p.outfit}|${p.sprite.zoom}`;
    const turns = this.pets.length > CROWD ? Math.ceil(this.pets.length / 10) : 1;
    const mine = (this.frame + this.pets.indexOf(p)) % turns === 0;
    if (mine || p.look !== look || p.alpha < 0.8) p.sprite.render(p.kind, pose);
    p.look = p.alpha < 0.8 ? null : look; // see-through ones are drawn in two layers: start afresh afterwards
    const img = p.sprite.canvas;
    let feet = this.feetY(p);
    if (p.kind === 'ghost' || (p.flies && p.z > 8)) feet -= Math.sin(p.clock * 2.4) * 4;
    // Whole pet pixels only, so the art never shimmers while moving
    const x = Math.round(this.screenX(p) * dpr);
    const y = Math.round(feet * dpr) + unit;
    const put = (alpha) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      if (sink) {
        // Only what sticks out of the ground
        ctx.beginPath();
        ctx.rect(-60 * unit, -200 * unit, 120 * unit, 199 * unit);
        ctx.clip();
        ctx.translate(0, Math.round(sink * 34 * this.world.size) * unit);
      }
      ctx.scale(p.face * (p.grow || 1), p.grow || 1);
      ctx.drawImage(img, -p.sprite.ox * unit, -p.sprite.oy * unit, img.width * unit, img.height * unit);
      ctx.restore();
    };
    put(p.alpha);
    if (p.kind === 'octopus' && p.alpha < 0.8) {
      p.sprite.render(p.kind, { ...pose, only: 'eyes' }); // draws into the same little canvas
      put(1);
    }
    if (p.carry) this.drawItem(p.carry, x + p.face * 19 * this.world.size * unit, y - 13 * this.world.size * unit);
  }

  // A thread up to the top of the screen, or a cord to the player
  drawLine(p) {
    const { unit, dpr } = this;
    const x = this.screenX(p) * dpr;
    const y = this.feetY(p) * dpr;
    if (p.swing) {
      // The web shoots out from the spider and sticks to the top of the screen
      const k = Math.min(1, p.t / SWING_AIM);
      const from = y - 18 * this.world.size * unit;
      this.ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      this.ctx.lineWidth = unit;
      this.ctx.beginPath();
      this.ctx.moveTo(x, from);
      this.ctx.lineTo(x + (p.swing.x * dpr - x) * k, from * (1 - k));
      this.ctx.stroke();
    } else if (p.act === 'thread') this.block(x, 0, 1, Math.max(1, Math.round((y - 14 * this.world.size * unit) / unit)), 'rgba(255,255,255,0.6)');
    if (!p.cord) return;
    const from = { x: x + p.face * 8 * unit, y: y - 14 * this.world.size * unit };
    for (let i = 0; i <= 24; i++) {
      const k = i / 24;
      this.block(from.x + (p.cord.x * dpr - from.x) * k, from.y + (p.cord.y * dpr - from.y) * k + Math.sin(k * Math.PI) * 9 * unit, 2, 1, '#c9d4e0');
    }
  }

  drawHole(p, k = 1) {
    const { unit, dpr } = this;
    const x = this.screenX(p) * dpr;
    const y = (this.world.H - 10 - this.lift - p.lane) * dpr;
    this.drawDirt(x, y + unit, k);
  }

  drawDirt(x, y, k) {
    const { unit } = this;
    const half = Math.round(11 * this.world.size * k);
    [['#6b4a33', 0, 0], ['#7d583d', 1, 3], ['#94694a', 2, 7]].forEach(([color, row, inset]) => {
      const w = (half - inset) * 2;
      if (w > 0) this.block(x - (w / 2) * unit, y - (row + 1) * 2 * unit, w, 2, color);
    });
  }

  drawItem(name, x, y) {
    const { rows, colors } = ITEMS[name];
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (colors[row[rx]]) this.block(x + (rx - row.length / 2) * this.unit, y + (ry - rows.length) * this.unit, 1, 1, colors[row[rx]]);
      }
    });
  }

  // What battleFx.js draws with: screen px, heights above the floor, everything on a coarse grid
  brush(lane) {
    const { ctx, dpr } = this;
    const { W, H, size } = this.world;
    const floor = H - 10 - this.lift - lane;
    const grid = 3;
    const snap = (v) => Math.round(v / grid) * grid * dpr;
    const px = (x, z, w, h, color, down = false) => {
      ctx.fillStyle = color;
      const wide = Math.max(grid, Math.round(w / grid) * grid) * dpr;
      const high = Math.max(grid, Math.round(h / grid) * grid) * dpr;
      ctx.fillRect(snap(x), snap(floor - z) - (down ? high : high / 2), wide, high); // down: stands on z
    };
    return {
      W,
      s: size,
      top: floor,
      px,
      alpha: (a) => {
        ctx.globalAlpha = clamp(a, 0, 1);
      },
      fill: (color) => {
        ctx.fillStyle = color;
        ctx.fillRect(-60, -60, this.canvas.width + 120, this.canvas.height + 120);
      },
      line: (x1, z1, x2, z2, thick, color) => {
        const step = Math.max(grid, thick * 0.6);
        const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / step));
        for (let i = 0; i <= n; i++) px(x1 + ((x2 - x1) * i) / n - thick / 2, z1 + ((z2 - z1) * i) / n, thick, thick, color);
      },
      disc: (x, z, r, color) => {
        const row = Math.max(grid, Math.round(r / 12 / grid) * grid);
        for (let y = -r; y < r; y += row) {
          const half = Math.sqrt(Math.max(0, r * r - (y + row / 2) ** 2));
          if (half > 1) px(x - half, z + y, half * 2, row, color, true);
        }
      },
      circle: (x, z, r, thick, color, flat = 1) => {
        const n = Math.max(12, Math.ceil((r * Math.PI * 2) / thick / 1.2));
        for (let i = 0; i < n; i++) px(x + Math.cos((i / n) * Math.PI * 2) * r - thick / 2, z + Math.sin((i / n) * Math.PI * 2) * r * flat, thick, thick, color);
      },
      text: (text, x, z, scale, color) => {
        const s = this.textSprite(text, color);
        const k = scale * dpr * Math.min(1, W / 1300);
        ctx.drawImage(s, Math.round(x * dpr - (s.width * k) / 2), Math.round((floor - z) * dpr - (s.height * k) / 2), Math.round(s.width * k), Math.round(s.height * k));
      },
      item: (name, x, z, scale, angle) => {
        ctx.save();
        ctx.translate(x * dpr, (floor - z) * dpr);
        ctx.rotate(angle);
        ctx.scale((scale * size) / 2, (scale * size) / 2);
        this.drawItem(name, 0, (ITEMS[name].rows.length / 2) * this.unit);
        ctx.restore();
      }
    };
  }

  // Hangs in a top corner of the screen
  drawWeb(o, x) {
    const s = 160 * this.world.size * this.dpr * o.grow;
    const { ctx, unit } = this;
    const dir = o.right ? -1 : 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = Math.max(1, unit / 2);
    const spokes = [0.02, 0.4, 0.8, 1.2, 1.55];
    const at = (a, r) => [x + dir * Math.cos(a) * r, Math.sin(a) * r];
    ctx.beginPath();
    spokes.forEach((a) => {
      ctx.moveTo(x, 0);
      ctx.lineTo(...at(a, s));
    });
    for (let ring = 1; ring <= 4; ring++) {
      const r = (s * ring) / 4.4;
      ctx.moveTo(...at(spokes[0], r));
      for (let i = 1; i < spokes.length; i++) ctx.quadraticCurveTo(...at((spokes[i - 1] + spokes[i]) / 2, r * 0.86), ...at(spokes[i], r));
    }
    ctx.stroke();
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
    if (o.type === 'fx') {
      ctx.globalAlpha = 1;
      FX[o.fx](this.brush(o.lane), o, Math.min(1, k));
      ctx.globalAlpha = 1;
      return;
    }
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
    } else if (o.type === 'web') this.drawWeb(o, x);
    else if (o.type === 'item') this.drawItem(o.item, x, y);
    else if (o.type === 'mound') this.drawDirt(x, y + unit, 0.8);
    else if (o.type === 'bit') this.block(x + Math.sin(o.life * 7 + o.vx) * 5 * dpr, y, Math.floor(o.life * 8 + o.vx) % 2 ? 2 : 1, 2, o.color);
    else if (o.type === 'bird') {
      // A pigeon that is only visiting
      const s = (this.visitor ??= new PetSprite(this.world.size));
      if (s.zoom !== this.world.size) s.setZoom(this.world.size);
      const img = s.render('pigeon', { act: o.act, t: o.life + o.t, gait: 0, eye: 'open', mouth: 0, air: o.act === 'wing' });
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y) + unit);
      ctx.scale(o.face, 1);
      ctx.drawImage(img, -s.ox * unit, -s.oy * unit, img.width * unit, img.height * unit);
      ctx.restore();
    } else if (o.type === 'ink') {
      const r = Math.round((3 + k * 5) * this.world.size);
      ctx.globalAlpha *= 0.75;
      this.block(x - (r / 2) * unit, y - (r / 2 - 1) * unit, r, Math.max(1, r - 2), o.color || '#2a1b3d');
      this.block(x - (r / 2 - 1) * unit, y - (r / 2) * unit, Math.max(1, r - 2), r, o.color || '#2a1b3d');
    } else if (o.type === 'spark') {
      this.block(x - unit, y, 3, 1, o.color);
      this.block(x, y - unit, 1, 3, o.color);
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
    this.frame = (this.frame || 0) + 1;
    const { ctx } = this;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    const shake = (this.battle?.shake || 0) * 9 * this.dpr;
    if (shake) ctx.translate(Math.round(rand(-shake, shake)), Math.round(rand(-shake, shake)));
    this.particles.forEach((o) => {
      if (o.back) this.drawParticle(o);
    });
    const order = [...this.pets].sort((a, b) => b.lane - a.lane); // far lanes first
    order.forEach((p) => this.drawShadow(p));
    order.forEach((p) => this.drawPet(p));
    this.particles.forEach((o) => {
      if (!o.back) this.drawParticle(o);
    });
    if (this.battle) this.drawMarks();
    ctx.restore();
  }

  // Battle: how much energy everybody has left, an arrow over the pet whose turn it is, stars around the dizzy ones
  drawMarks() {
    const { unit, dpr, battle } = this;
    const s = this.world.size;
    if (!battle.over) {
      battle.petOf.forEach((d, f) => {
        const share = battle.shown.get(f) / f.max;
        const wide = Math.round(26 * s);
        const x = this.screenX(d) * dpr - (wide / 2) * unit;
        const y = this.feetY(d) * dpr - 50 * s * unit;
        this.block(x - unit, y - unit, wide + 2, 5, '#1d1522');
        this.block(x, y, wide, 3, '#4a4152');
        if (share > 0) this.block(x, y, Math.max(1, Math.round(wide * share)), 3, share > 0.5 ? '#7be36b' : share > 0.25 ? '#ffd166' : '#ff6b6b');
      });
    }
    const p = battle.turn;
    if (p && !battle.busy.has(p) && !battle.dizzy.has(p)) {
      const x = this.screenX(p) * dpr;
      const y = this.feetY(p) * dpr - (56 * s + 3 + Math.sin(p.clock * 6) * 1.5) * unit;
      for (let i = 0; i < 4; i++) this.block(x - (4 - i) * unit, y + i * unit, (4 - i) * 2, 1, '#ffd166');
    }
    battle.dizzy.forEach((d) => {
      for (let i = 0; i < 3; i++) {
        const a = d.clock * 3 + (i * Math.PI * 2) / 3;
        const x = this.screenX(d) * dpr + Math.cos(a) * 13 * s * unit;
        const y = this.feetY(d) * dpr - (38 * s + Math.sin(a) * 3) * unit;
        this.block(x - unit, y, 3, 1, '#ffe066');
        this.block(x, y - unit, 1, 3, '#ffe066');
      }
    });
  }
}

// Small portrait for the picker in Settings
export function drawPetIcon(canvas, kind, outfit = null) {
  const sprite = new PetSprite(1);
  const img = sprite.render(kind, { act: 'idle', t: 0.35, gait: 0, eye: 'open', mouth: 0, air: false, outfit, low: true });
  const size = 46;
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d').drawImage(img, -(CELL.ox - size / 2), -(CELL.oy - size + 8));
}
