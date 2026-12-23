import { sceneFor } from './petScenes.js';
import { pairKey } from './petFriends.js';

// What happens when two pets meet. Any pair can do this: they notice each other, each says hello in
// its own style, and their personalities decide how it goes. A meeting is a script (generator) that
// both pets act out; `yield` waits for seconds, for a condition, or for several scripts at once.

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// How much each personality leans towards each outcome
const LEANINGS = {
  playful: { stroll: 3, chase: 6, calm: 1, shy: 0, proud: 0.3 },
  calm: { stroll: 2, chase: 0.5, calm: 5, shy: 0.2, proud: 0.3 },
  shy: { stroll: 2, chase: 1, calm: 1.5, shy: 4, proud: 0 },
  proud: { stroll: 1, chase: 1, calm: 1, shy: 0, proud: 4 }
};

// walk / run: speed in px per second · hop: moves by jumping · rest: how it sits with a friend
// runAct: pose when running · hello: its own greeting
export const SOCIAL = {
  cat: {
    nature: 'proud', walk: 60, run: 220, rest: 'sit',
    *hello(p, m) { yield* m.act(p, 'meow', 0.9, 'mew'); },
    *showOff(p, m) { yield* m.act(p, 'groom', 2.2); }
  },
  dog: {
    nature: 'playful', walk: 110, run: 220, rest: 'sit',
    *hello(p, m) { yield* m.act(p, 'bark', 1, 'woof!'); } // sits and wags
  },
  dino: {
    nature: 'proud', walk: 62, run: 140, rest: 'idle',
    *hello(p, m) { yield* m.act(p, 'meow', 1, 'rawr'); }, // a tiny, polite one
    *showOff(p, m) { yield* m.act(p, 'roar', 1.5, 'RAWR!', '#ffd166'); }
  },
  bunny: {
    nature: 'shy', walk: 70, run: 200, hop: true, rest: 'eat',
    *hello(p, m) {
      yield* m.bounce(p, 15);
      yield* m.bounce(p, 15);
    }
  },
  fox: {
    nature: 'playful', walk: 100, run: 210, rest: 'sit',
    *hello(p, m) { yield* m.act(p, 'stalk', 1.1, 'yip!'); } // a play bow
  },
  panda: {
    nature: 'calm', walk: 48, run: 88, runAct: 'roll', rest: 'eat',
    *hello(p, m) { yield* m.act(p, 'sit', 1.4, 'hi!'); }
  },
  penguin: {
    nature: 'playful', walk: 52, run: 95, runAct: 'walk', rest: 'idle',
    *hello(p, m) { yield* m.act(p, 'flap', 1.2, 'noot!'); }
  },
  duck: {
    nature: 'playful', walk: 64, run: 115, rest: 'idle',
    *hello(p, m) { yield* m.act(p, 'quack', 0.9, 'quack!'); }
  },
  frog: {
    nature: 'calm', walk: 70, run: 170, hop: true, rest: 'idle',
    *hello(p, m) {
      p.say(m.w, 'ribbit');
      yield* m.bounce(p, 24);
    }
  },
  turtle: {
    nature: 'calm', walk: 26, run: 40, runAct: 'walk', rest: 'look',
    *hello(p, m) { yield* m.act(p, 'look', 2, 'hi...'); } // slowly stretches its neck
  },
  dragon: {
    nature: 'proud', walk: 130, run: 190, height: 14, rest: 'idle',
    *hello(p, m) {
      p.say(m.w, 'grr');
      yield* m.float(p, p.z + 32);
      yield* m.float(p, 14);
    },
    *showOff(p, m) {
      p.face = -p.face; // never at a friend
      yield* m.act(p, 'fire', 1.1);
    }
  },
  ghost: {
    nature: 'shy', walk: 70, run: 120, height: 10, rest: 'hover',
    *hello(p, m) {
      yield* m.act(p, 'fade', 0.6);
      yield* m.act(p, 'happy', 1, 'oooh');
    }
  },
  octopus: {
    nature: 'calm', walk: 66, run: 150, rest: 'idle',
    *hello(p, m) { yield* m.act(p, 'wave', 1.4, 'blub!'); } // with four arms
  },
  raccoon: {
    nature: 'playful', walk: 78, run: 205, rest: 'sit',
    *hello(p, m) { yield* m.act(p, 'groom', 1.1, 'heh'); } // rubs its paws together
  },
  sloth: {
    nature: 'calm', walk: 24, run: 44, runAct: 'walk', rest: 'sit',
    *hello(p, m) {
      yield 1.1; // still thinking of something to say
      yield* m.act(p, 'sit', 1.6, 'heeey...');
    }
  },
  spider: {
    nature: 'shy', walk: 84, run: 180, rest: 'idle',
    *hello(p, m) { yield* m.act(p, 'happy', 1, 'tik tik'); }
  },
  mole: {
    nature: 'shy', walk: 46, run: 130, rest: 'idle',
    *hello(p, m) {
      yield* m.act(p, 'digdown', 0.6);
      yield* m.act(p, 'digup', 0.5, 'hi!');
      yield* m.act(p, 'idle', 0.3);
    }
  },
  robot: {
    nature: 'proud', walk: 60, run: 125, rest: 'idle',
    *hello(p, m) { yield* m.act(p, 'scan', 1.3, 'beep boop'); },
    *showOff(p, m) {
      yield* m.act(p, 'scan', 1);
      yield* m.act(p, 'happy', 1, 'bzzt!', '#5cf2e3');
    }
  },
  chameleon: {
    nature: 'shy', walk: 40, run: 120, rest: 'idle',
    *hello(p, m) {
      p.wear = COATS[m.other(p).kind]; // dresses up as its new friend
      yield* m.act(p, 'happy', 1.5, 'like you!');
    }
  },
  crow: {
    nature: 'proud', walk: 54, run: 170, rest: 'idle',
    *hello(p, m) { yield* m.act(p, 'caw', 0.9, 'caw!'); },
    *showOff(p, m) {
      p.carry = 'coin'; // look what I found
      yield* m.act(p, 'happy', 1.6, 'shiny!', '#ffd166');
      p.carry = null;
    }
  },
  woodpecker: {
    nature: 'playful', walk: 56, run: 170, rest: 'idle',
    *hello(p, m) { yield* m.act(p, 'peck', 1, 'tok tok!'); }
  },
  pigeon: {
    nature: 'calm', walk: 48, run: 130, rest: 'peck',
    *hello(p, m) { yield* m.act(p, 'caw', 1, 'coo!'); }
  },
  eagle: {
    nature: 'proud', walk: 150, run: 260, height: 14, rest: 'idle',
    *hello(p, m) { yield* m.act(p, 'caw', 1, 'screee'); },
    *showOff(p, m) { yield* m.act(p, 'happy', 1.6, 'SCREEE!', '#ffd166'); }
  },
  slime: {
    nature: 'playful', walk: 60, run: 150, hop: true, rest: 'idle',
    *hello(p, m) {
      p.say(m.w, 'blorp');
      yield* m.bounce(p, 20);
      yield* m.act(p, 'happy', 0.6);
    }
  }
};

// Everybody's main colour, for the chameleon
const COATS = {
  cat: '#f4a24c', dog: '#e6d3b8', dino: '#5fbf63', bunny: '#f3e7dc', fox: '#ee6b2d', panda: '#f0ede6', penguin: '#4a5a8a', duck: '#ffd84a', frog: '#6cc04a', turtle: '#b98149',
  dragon: '#9b6bdf', ghost: '#e4e0ff', octopus: '#f2748c', raccoon: '#8f96a6', sloth: '#a58362', spider: '#e0343c', mole: '#6f657c', robot: '#c9d3df', slime: '#6fdc8c',
  crow: '#4a5278', woodpecker: '#e6303f', pigeon: '#9aa5bd', eagle: '#8a5f40'
};

const BUSY_OK = new Set(['idle', 'sit', 'walk', 'groom', 'eat', 'freeze', 'flap', 'peck', 'look', 'hover', 'fly', 'follow']);

// Runs a generator script. Scripts may yield: seconds, () => boolean, or [script, script] (all at once)
export class Script {
  constructor(gen) {
    this.gen = gen;
    this.wait = 0;
    this.done = false;
  }

  step(dt) {
    if (this.done) return;
    const w = this.wait;
    if (typeof w === 'number') {
      this.wait -= dt;
      if (this.wait > 0) return;
    } else if (typeof w === 'function') {
      if (!w()) return;
    } else if (Array.isArray(w)) {
      w.forEach((s) => s.step(dt));
      if (w.some((s) => !s.done)) return;
    }
    const r = this.gen.next();
    this.done = r.done;
    this.wait = Array.isArray(r.value) ? r.value.map((g) => new Script(g)) : r.value || 0;
  }
}

// Pets doing something together. Holds on to its members and gives them stage directions
export class Gathering {
  constructor(members, w) {
    this.members = members;
    this.w = w;
    this.props = []; // things put on the ground for the scene
    this.age = 0;
    members.forEach((p) => {
      p.meeting = this;
    });
  }

  // Back to its own life
  release(p) {
    p.meeting = null;
    p.laneTo = p.home;
    p.cooldown = Math.max(p.cooldown, 3);
    p.then = null;
    p.carry = null;
    p.as = null;
    p.wear = null;
    p.cord = null;
    if (!p.air) p.start('idle', { dur: rand(0.3, 1) });
  }

  end() {
    this.props.forEach((o) => {
      o.max = 0;
    });
    this.members.forEach((p) => this.release(p));
    this.members = [];
  }

  // ---------- Stage directions ----------
  still(p) {
    return !p.air && (p.act === 'idle' || p.act === 'hover');
  }

  // Do one thing for a while, optionally saying something
  *act(p, name, dur, text = null, color) {
    if (text) p.say(this.w, text, color);
    p.start(name, p.flies ? { dur, tx: p.x, tz: p.z } : { dur });
    yield dur;
  }

  *bounce(p, height) {
    if (p.flies) {
      yield* this.act(p, 'happy', 0.5);
      return;
    }
    p.jump(0, height);
    yield () => !p.air;
    yield 0.08;
  }

  *float(p, z) {
    p.start('fly', { tx: p.x, tz: z, speed: 40, dur: 2.5 });
    yield () => this.still(p);
  }

  // Go somewhere the way this pet moves: walking, hopping or flying. Gives up once late() is true
  *travel(p, x, speed, act = 'walk', late = () => false) {
    const { w } = this;
    const to = clamp(x, w.minX, w.maxX);
    if (p.flies) {
      p.start('fly', { tx: to, tz: SOCIAL[p.kind].height, speed, dur: 10 });
      yield () => this.still(p) || late();
      return;
    }
    if (!SOCIAL[p.kind].hop) {
      p.start(act, { tx: to, speed, dur: 12 });
      yield () => this.still(p) || late();
      return;
    }
    const height = clamp(speed / 5, 12, 34);
    const airTime = 2 * Math.sqrt((2 * height) / 900);
    for (let i = 0; i < 24 && Math.abs(to - p.x) > 6 && !late(); i++) {
      const reach = clamp(speed * (airTime + 0.1), 26, speed > 230 ? 260 : 110); // longer leaps in a race
      const dx = clamp(to - p.x, -reach, reach);
      p.jump(dx, height);
      yield () => !p.air;
      yield Math.max(0.05, Math.abs(dx) / speed - airTime);
    }
  }

  // Dig in here, come up at x. Anybody can, with a mole around
  *burrow(p, x) {
    const { w } = this;
    const to = clamp(x, w.minX, w.maxX);
    w.mound(p);
    yield* this.act(p, 'digdown', 0.8);
    p.start('tunnel', { tx: to, speed: Math.max(170, Math.abs(to - p.x) / 5) });
    const start = this.age;
    yield () => Math.abs(p.x - to) < 5 || this.age - start > 7;
    w.mound(p);
    yield* this.act(p, 'digup', 0.6);
    p.start('idle');
  }

  // Over the heads of the others, for birds that otherwise walk
  *wingOver(p, x, height) {
    const { w } = this;
    const to = clamp(x, w.minX, w.maxX);
    p.start('wing', { tx: (p.x + to) / 2, tz: height, speed: 220 });
    yield () => p.act !== 'wing';
    p.start('wing', { tx: to, tz: 0, speed: 200 });
    yield () => p.act !== 'wing';
    p.start('idle');
  }

  // This is one for the album
  snap(label) {
    this.w.snap(label, this.members);
  }

  lookAt(p, other) {
    p.face = other.x >= p.x ? 1 : -1;
  }

  // Sit or stand the way this pet likes to
  settle(p) {
    p.start(SOCIAL[p.kind].rest, p.flies ? { tx: p.x, tz: p.kind === 'ghost' ? 8 : 0 } : {});
  }

  // Something that stays on the ground until the meeting ends
  prop(o) {
    const item = this.w.emit({ ...o, max: 90 });
    if (item) this.props.push(item);
  }

  hearts(p, n = 2) {
    for (let i = 0; i < n; i++) {
      this.w.emit({ type: 'heart', x: p.x + rand(-16, 16), z: p.z + rand(40, 56) * this.w.size, lane: p.lane, vx: rand(-8, 8), vz: rand(20, 36), max: rand(0.9, 1.3) });
    }
  }

  // Direction with more open space, as seen from x
  openSide(x) {
    return x - this.w.minX > this.w.maxX - x ? -1 : 1;
  }
}

export class Meeting extends Gathering {
  // outcome / special: force how it goes (left out: decided by personality and luck)
  constructor(a, b, w, { outcome = null, special = null } = {}) {
    super([a, b], w);
    this.a = a;
    this.b = b;
    this.outcome = outcome;
    this.level = w.friends.level(a.kind, b.kind); // 0 new · 1 friends · 2 best friends
    this.scene = sceneFor(a.kind, b.kind);
    if (outcome || !(special ?? Math.random() < 0.5)) this.scene = null; // a surprise, not a routine
    this.gap = 78 * w.size; // nose to nose without overlapping
    const lane = (a.home + b.home) / 2;
    a.laneTo = lane;
    b.laneTo = lane;
    this.script = new Script(this.play());
  }

  // Returns false once it is over
  step(dt) {
    if (this.members.length < 2) return false;
    this.age += dt;
    this.script.step(dt);
    return !this.script.done && this.age < 60;
  }

  // It takes two, so when one leaves it is over for both
  leave() {
    this.end();
  }

  faceEachOther() {
    this.lookAt(this.a, this.b);
    this.lookAt(this.b, this.a);
  }

  pet(kind) {
    return this.a.kind === kind ? this.a : this.b;
  }

  other(p) {
    return p === this.a ? this.b : this.a;
  }

  // The one with the stronger streak of this nature
  most(key) {
    const score = (p) => LEANINGS[SOCIAL[p.kind].nature][key] + Math.random() * 0.1;
    return score(this.a) >= score(this.b) ? this.a : this.b;
  }

  // ---------- The meeting ----------
  *play() {
    let points;
    if (this.scene) points = yield* this.scene(this);
    else {
      yield* this.approach();
      yield* this.greet();
      if (!this.outcome) this.outcome = this.pickOutcome();
      yield* this[this.outcome]();
      points = this.outcome === 'shy' || this.outcome === 'proud' ? 1 : 2;
    }
    yield* this.bond(points);
  }

  // Time together makes friends. Moving up a level is worth celebrating
  *bond(points) {
    const { a, b, w } = this;
    const level = w.friends.add(a.kind, b.kind, points);
    if (!level) return;
    const near = Math.abs(a.x - b.x) < this.gap * 2.5;
    if (!near) yield* this.travel(a, b.x + (a.x >= b.x ? 1 : -1) * this.gap, SOCIAL[a.kind].walk * 1.4);
    this.faceEachOther();
    this.hearts(a, 4);
    this.hearts(b, 4);
    w.emit({
      type: 'text',
      text: level === 2 ? 'best friends!' : 'friends!',
      color: '#ffb3d1',
      x: (a.x + b.x) / 2,
      z: 84 * w.size,
      lane: a.lane,
      vz: 10,
      max: 2.6
    });
    this.snap(level === 2 ? 'Best friends' : 'New friends');
    yield [this.act(a, 'happy', 2), this.act(b, 'happy', 2)];
  }

  *approach() {
    const { a, b, gap, w } = this;
    const rest = SOCIAL[b.kind].rest;
    if (b.flies) b.start('fly', { tx: b.x, tz: SOCIAL[b.kind].height, speed: 60 });
    else b.start(rest); // carries on quietly until it notices
    let side = a.x >= b.x ? 1 : -1;
    const spot = b.x + side * gap;
    if (spot < w.minX || spot > w.maxX) side = -side;
    const far = Math.abs(a.x - b.x) > 300;
    const speed = SOCIAL[a.kind].walk * (far || this.level === 2 ? 1.4 : 1); // best friends can't wait
    yield* this.travel(a, b.x + side * gap, speed);
  }

  *greet() {
    const { a, b, w } = this;
    [a, b].forEach((p) => p.start(p.flies ? 'hover' : 'idle', p.flies ? { tx: p.x, tz: SOCIAL[p.kind].height } : {}));
    this.faceEachOther();
    a.say(w, '!');
    yield 0.45;
    b.say(w, this.level || Math.random() < 0.5 ? '!' : '?');
    if (this.level) {
      this.hearts(a, this.level);
      this.hearts(b, this.level);
    }
    yield 0.7;
    yield* SOCIAL[a.kind].hello(a, this);
    this.faceEachOther();
    yield 0.2;
    yield* SOCIAL[b.kind].hello(b, this);
    this.faceEachOther();
    yield 0.35;
  }

  pickOutcome() {
    const la = LEANINGS[SOCIAL[this.a.kind].nature];
    const lb = LEANINGS[SOCIAL[this.b.kind].nature];
    const both = (k) => Math.sqrt(la[k] * lb[k]); // needs two
    const either = (k) => la[k] + lb[k]; // one is enough
    const closer = 1 + this.level * 0.8;
    const known = this.w.friends.points(this.a.kind, this.b.kind);
    const weights = {
      stroll: both('stroll') * closer,
      chase: both('chase'),
      calm: both('calm') * closer * (this.w.night ? 2 : 1),
      shy: either('shy') / (1 + known * 0.6), // gets braver with pets it knows
      proud: either('proud') / (1 + this.level * 0.6)
    };
    let r = Math.random() * Object.values(weights).reduce((n, v) => n + v, 0);
    for (const [k, v] of Object.entries(weights)) {
      r -= v;
      if (r <= 0) return k;
    }
    return 'stroll';
  }

  // Friendly: hearts, then a walk together
  *stroll() {
    const { a, b, w } = this;
    this.hearts(a);
    this.hearts(b);
    yield 0.8;
    const speed = clamp(Math.min(SOCIAL[a.kind].walk, SOCIAL[b.kind].walk), 26, 62);
    const dir = this.openSide((a.x + b.x) / 2);
    const front = dir > 0 ? Math.max(a.x, b.x) : Math.min(a.x, b.x);
    const room = dir > 0 ? w.maxX - front : front - w.minX;
    const d = dir * Math.min(room, speed * rand(4, 7));
    const leader = a.x * dir > b.x * dir ? a : b;
    const self = this;
    const go = function* go(p) {
      if (p !== leader) yield 0.4; // a step behind, so tails don't overlap
      yield* self.travel(p, p.x + d, speed);
    };
    yield [go(a), go(b)];
    this.faceEachOther();
    yield 0.4;
    this.hearts(a, 1);
    this.hearts(b, 1);
    yield 0.6;
  }

  // Playful: a game of tag, swapping roles in the middle
  *chase() {
    const { w, gap } = this;
    let runner = Math.random() < 0.5 ? this.a : this.b;
    const speed = Math.min(SOCIAL[this.a.kind].run, SOCIAL[this.b.kind].run);
    const pose = (p) => SOCIAL[p.kind].runAct || 'run';
    for (let round = 0; round < 2; round++) {
      const it = this.other(runner);
      let dir = runner.x >= it.x ? 1 : -1;
      const room = dir > 0 ? w.maxX - runner.x : runner.x - w.minX;
      if (room < 130) dir = -dir; // cornered: dash past
      const to = clamp(runner.x + dir * clamp(speed * 2, 130, 420), w.minX, w.maxX);
      const self = this;
      const follow = function* follow() {
        yield 0.3;
        yield* self.travel(it, to - dir * gap, speed, pose(it));
      };
      yield [this.travel(runner, to, speed, pose(runner)), follow()];
      this.faceEachOther();
      if (round === 0) {
        it.say(w, 'tag!');
        yield 0.6;
        runner = it;
      }
    }
    this.hearts(this.a, 1);
    this.hearts(this.b, 1);
    yield [this.act(this.a, 'happy', 1.2), this.act(this.b, 'happy', 1.2)];
  }

  // Calm: sit side by side, sometimes nodding off together
  *calm() {
    const { a, b, w } = this;
    const dir = this.openSide((a.x + b.x) / 2);
    a.face = dir;
    b.face = dir; // enjoying the same view
    this.settle(a);
    this.settle(b);
    this.hearts(Math.random() < 0.5 ? a : b, 1);
    yield rand(3.5, 6);
    if (Math.random() < (w.night ? 0.75 : 0.35) + this.level * 0.15) {
      const sleep = (p) => p.start('sleep', p.flies ? { tx: p.x, tz: p.z } : {});
      sleep(a);
      yield rand(0.6, 1.4);
      sleep(b);
      yield rand(6, 11);
    }
    this.hearts(a, 1);
    this.hearts(b, 1);
  }

  // Shy: one backs off, the other is puzzled
  *shy() {
    const { w } = this;
    const timid = this.most('shy');
    const friend = this.other(timid);
    timid.say(w, 'eep!');
    let dir = timid.x >= friend.x ? 1 : -1;
    const room = dir > 0 ? w.maxX - timid.x : timid.x - w.minX;
    if (room < 70) dir = -dir;
    yield* this.travel(timid, timid.x + dir * 170, Math.min(170, SOCIAL[timid.kind].run), SOCIAL[timid.kind].runAct || 'run');
    this.faceEachOther();
    friend.say(w, '?');
    yield 1.2;
    if (Math.random() < 0.45) {
      // Peeks back and decides it's fine after all
      timid.say(w, 'hi');
      yield 0.5;
      this.hearts(timid, 1);
      this.hearts(friend, 2);
      yield* this.act(friend, 'happy', 1);
    }
  }

  // Proud: shows off, or turns its back and leaves
  *proud() {
    const { w } = this;
    const star = this.most('proud');
    const fan = this.other(star);
    const { showOff } = SOCIAL[star.kind];
    if (showOff && Math.random() < 0.5) {
      yield* showOff(star, this);
      this.faceEachOther();
      yield 0.2;
      fan.say(w, 'wow!');
      yield* this.act(fan, 'happy', 1.1);
      star.say(w, 'hehe');
      yield* this.act(star, 'happy', 0.9);
      return;
    }
    star.face = -star.face;
    yield* this.act(star, 'hmph', 1.2, 'hmph');
    fan.say(w, '...');
    yield* this.travel(star, star.x + star.face * rand(110, 200), SOCIAL[star.kind].walk);
    yield 0.4;
  }
}

const LATE = 8; // seconds to get to the line; after that, dance wherever you are
const TOGETHER = 4; // seconds of the step everybody does
const SOLOS = 6.5; // seconds of signature moves

// Everyone free lines up and dances. Each pet follows its own script, so one can leave at any
// moment (a cuddle, a call for the dog) without holding up or breaking the rest
export class DanceParty extends Gathering {
  constructor(pets, w) {
    const line = [...pets].sort((a, b) => a.x - b.x); // nobody has to cross over
    super(line, w);
    this.ready = new Set();
    this.startAt = null; // when the dancing began
    const spots = this.spots(line);
    this.parts = new Map(line.map((p, i) => [p, new Script(this.part(p, i, spots[i]))]));
  }

  // Places in line, near the slowest pet. Two rows when there isn't enough room for one
  spots(line) {
    const { w } = this;
    const n = line.length;
    const width = w.maxX - w.minX;
    const gap = (w.style === 'calm' ? 70 : 92) * w.size;
    const rows = (n - 1) * gap > width ? 2 : 1;
    const step = Math.min(gap / rows, width / Math.max(1, n - 1));
    const slow = line.reduce((best, p, i) => (SOCIAL[p.kind].run < SOCIAL[line[best].kind].run ? i : best), 0);
    const left = clamp(line[slow].x - slow * step, w.minX, w.maxX - (n - 1) * step);
    // Couples stand a little closer together
    const pull = w.style === 'smooth' && rows === 1 ? gap * 0.1 : 0;
    return line.map((p, i) => {
      const alone = i === n - 1 && n % 2 === 1;
      return { x: clamp(left + i * step + (alone ? 0 : i % 2 ? -pull : pull), w.minX, w.maxX), lane: rows === 2 && i % 2 ? 30 : 8 };
    });
  }

  step(dt) {
    this.age += dt;
    [...this.parts.values()].forEach((s) => s.step(dt));
    // Only counts pets that are still here
    if (this.startAt === null && this.members.every((p) => this.ready.has(p))) this.startAt = this.age;
    if (this.time() > 2.5 && !this.snapped) {
      this.snapped = true;
      this.snap('Dance party');
    }
    const going = this.members.some((p) => !this.parts.get(p).done);
    return this.members.length >= 2 && going && this.age < 45;
  }

  leave(p) {
    this.parts.delete(p); // its script never runs again
    this.members = this.members.filter((o) => o !== p);
    this.release(p);
  }

  release(p) {
    const dozing = p.act === 'sleep';
    super.release(p);
    if (dozing) p.start('sleep', { dur: rand(5, 12) }); // let it sleep
  }

  time() {
    return this.startAt === null ? -1 : this.age - this.startAt;
  }

  // What one pet does from start to finish
  *part(p, i, spot) {
    const { w } = this;
    p.laneTo = spot.lane;
    if (Math.abs(spot.x - p.x) > 5) {
      const { run, runAct = 'run' } = SOCIAL[p.kind];
      yield* this.travel(p, spot.x, run, runAct, () => this.age > LATE);
    }
    const anchor = p.x; // its spot, or wherever it got to in time
    const tz = p.flies ? SOCIAL[p.kind].height : null;
    const couple = this.members.length > 1 && w.style === 'smooth';
    p.face = couple ? (i % 2 ? -1 : 1) : 1;
    p.dance(Infinity, { anchor, tz, routine: 'together' }); // warm up while the others arrive
    this.ready.add(p);
    yield () => this.time() >= TOGETHER + i * 0.25; // the signature moves travel down the line
    p.dance(Infinity, { anchor, tz });
    if (w.style === 'calm' && Math.random() < 0.25) {
      yield rand(2, 4);
      p.start('sleep', p.flies ? { tx: p.x, tz: p.z } : {}); // too cosy
      yield () => this.time() >= TOGETHER + SOLOS;
      return;
    }
    yield () => this.time() >= TOGETHER + SOLOS;
    this.hearts(p, 1);
    if (w.style === 'calm') yield* this.act(p, 'happy', 1.2);
    else {
      yield* this.bounce(p, 26); // all together now
      yield* this.act(p, 'happy', 0.9);
    }
  }
}

// Decides who meets whom, and how often
export class Matchmaker {
  constructor(world) {
    this.world = world;
    this.active = [];
    this.met = new Map(); // "cat+dog" -> when they last met in this tab
    this.clock = 0;
    this.nextAt = rand(4, 8); // the first one soon, so you get to see it
    this.hold = false; // true: start nothing new, everybody is needed elsewhere
    this.party = null;
    this.danced = 0; // seconds of music in this tab
    this.partyAt = rand(13, 17);
  }

  free(p) {
    return !p.meeting && !p.air && BUSY_OK.has(p.act) && p.alpha > 0.8 && (p.flies || p.z < 1);
  }

  update(dt, pets) {
    this.clock += dt;
    [...this.active, this.party].forEach((m) => {
      if (m) m.members.filter((p) => !pets.includes(p)).forEach((p) => m.leave(p)); // switched off in Settings
    });
    this.updateParty(dt, pets);
    this.active = this.active.filter((m) => {
      if (!m.step(dt)) {
        m.end();
        this.nextAt = Math.max(this.nextAt, this.clock + rand(10, 20)); // time apart before the next one
        return false;
      }
      return true;
    });
    if (this.hold || this.clock < this.nextAt || this.active.length >= (pets.length >= 6 ? 2 : 1)) return;
    this.nextAt = this.clock + 1; // nobody free right now: look again shortly
    const pair = this.findPair(pets);
    if (pair) this.begin(...pair);
  }

  // A dance party now and then. Meetings carry on next to it, and it doesn't postpone the next one
  updateParty(dt, pets) {
    if (this.world.music) this.danced += dt;
    if (this.party) {
      if (!this.party.step(dt)) this.endParty();
      return;
    }
    if (!this.world.music || this.danced < this.partyAt || this.hold) return;
    const guests = pets.filter((p) => this.free(p) || (!p.meeting && !p.air && p.act === 'dance'));
    if (guests.length >= 2) this.startParty(guests);
  }

  startParty(guests) {
    this.party = new DanceParty(guests, this.world);
    return this.party;
  }

  endParty() {
    if (!this.party) return;
    this.party.end();
    this.party = null;
    this.partyAt = this.danced + rand(60, 90);
  }

  // Nearby free pets; pairs that met a while ago (or never) come first, and friends seek each other out
  findPair(pets) {
    // A small group is spread thin, so it looks further for company
    const reach = Math.max(420, this.world.W * (pets.length <= 3 ? 0.7 : 0.35));
    const free = pets.filter((p) => this.free(p));
    let best = null;
    let bestScore = Infinity;
    free.forEach((a, i) => {
      free.slice(i + 1).forEach((b) => {
        const gap = Math.abs(a.x - b.x);
        if (gap > reach) return;
        const last = this.met.get(pairKey(a.kind, b.kind));
        const recent = last === undefined ? 0 : Math.max(0, 180 - (this.clock - last)) * 4;
        const score = gap + recent + rand(0, 200) - this.world.friends.level(a.kind, b.kind) * 150;
        if (score < bestScore) {
          bestScore = score;
          best = [a, b];
        }
      });
    });
    return best;
  }

  begin(a, b, options = {}) {
    // The quicker one walks over; the other stays put
    const [from, to] = SOCIAL[a.kind].walk >= SOCIAL[b.kind].walk ? [a, b] : [b, a];
    const meeting = new Meeting(from, to, this.world, options);
    this.active.push(meeting);
    from.lastMet = to.kind;
    to.lastMet = from.kind;
    this.met.set(pairKey(a.kind, b.kind), this.clock);
    this.nextAt = this.clock + rand(15, 30);
    return meeting;
  }

  // The user clicked one of them: that always wins
  interrupt(p) {
    const m = p.meeting;
    if (!m) return;
    m.leave(p);
    if (m !== this.party) this.active = this.active.filter((x) => x !== m);
    else if (m.members.length < 2) this.endParty();
  }

  clear() {
    this.active.forEach((m) => m.end());
    this.active = [];
    this.endParty();
  }
}
