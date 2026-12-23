// What pets do when they think nobody is watching. After a while without any sign of the user they put
// on shows. The moment the user is back they freeze, then scramble to where they were, all innocent.
import { SOCIAL, Script } from './petMeetings.js';
import { Prank, climbTo, ledge } from './petPlayground.js';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const AWAY_AFTER = 60; // seconds without input
const WIND_DOWN = 20; // before that, they stop starting other things so that everybody is free
const PATIENCE = 35; // seconds to wait for the ones who are still busy
const FREEZE = 1.1; // seconds of standing perfectly still
const ROUND = 6; // shows in a row, then they are tired for a while
const BREAK = 240; // seconds

// Sitting height in pet pixels: where the next one sits down in a tower. Heaviest first
const TOWER = { panda: 32, robot: 31, dino: 23, sloth: 26, octopus: 24, slime: 17, turtle: 15, dog: 28, raccoon: 27, fox: 25, cat: 27, penguin: 26, mole: 18, chameleon: 18, spider: 17, crow: 21, woodpecker: 20, pigeon: 21, bunny: 19, duck: 22, frog: 14 };
const SITS = new Set(['panda', 'dog', 'fox', 'cat', 'raccoon', 'sloth']);

class Show extends Prank {
  constructor(cast, w, page) {
    super(cast, w, page);
    this.homes = new Map(cast.map((p) => [p, clamp(p.x, w.minX, w.maxX)])); // where the user last saw them
    this.parts = null; // set once they are caught
  }

  static cast(pets) {
    return pets;
  }

  step(dt) {
    if (!this.parts) return super.step(dt);
    this.age += dt;
    this.dt = dt;
    [...this.parts.values()].forEach((s) => s.step(dt));
    return [...this.parts.values()].some((s) => !s.done) && this.age < this.caughtAt + 40;
  }

  get caught() {
    return !!this.parts;
  }

  // The user is back!
  catch() {
    this.caughtAt = this.age;
    this.members.forEach((p) => {
      p.frozen = true;
    });
    this.members.slice(0, 3).forEach((p) => (p.z > 300 ? this.remark(p, '!', 1) : p.say(this.w, '!')));
    this.props.forEach((o) => {
      o.max = o.life + FREEZE;
    });
    this.parts = new Map(this.members.map((p, i) => [p, new Script(this.scramble(p, i))]));
  }

  *scramble(p, i) {
    const { w } = this;
    yield FREEZE + rand(0, 0.3);
    p.frozen = false;
    p.laneTo = p.home;
    if (p.air || (!p.flies && p.z > 2)) {
      p.then = null;
      if (!p.air) {
        this.drop(p);
        p.vx = rand(-90, 90);
      }
      yield () => !p.air;
    }
    const { run, runAct = 'run' } = SOCIAL[p.kind];
    const start = this.age;
    const home = this.homes.get(p);
    yield* this.travel(p, home, Math.max(run * 1.2, 170, Math.abs(home - p.x) / 6), runAct, () => this.age - start > 9);
    // Nothing happened. Why are you looking at us like that?
    p.face = Math.random() < 0.5 ? 1 : -1;
    if (i === 0) p.start('sleep', p.flies ? { tx: p.x, tz: p.z } : {}); // "has been asleep all along"
    else this.settle(p);
    if (i === 1) {
      yield 0.6;
      p.note(w); // whistles
      yield 0.5;
      p.note(w);
    }
    yield rand(2.5, 4);
  }

  // Once caught, one of them can be cuddled without spoiling it for the rest. In the middle of
  // a show everybody depends on everybody, so there it ends for all
  leave(p) {
    if (!this.caught) {
      this.end();
      return;
    }
    this.parts.delete(p);
    this.members = this.members.filter((o) => o !== p);
    this.release(p);
  }

  release(p) {
    p.frozen = false;
    super.release(p);
  }

  say(p, text, color) {
    if (p.z > 300) this.remark(p, text, 1, color);
    else p.say(this.w, text, color);
  }

  pose(p) {
    this.pause(p, SITS.has(p.kind) ? 'sit' : null);
  }
}

// ---------- A tower, as high as they dare ----------
class Tower extends Show {
  static cast(pets, w) {
    const tall = w.H * 0.6;
    let sum = 0;
    return pets
      .filter((p) => TOWER[p.kind])
      .sort(() => Math.random() - 0.5)
      .slice(0, 6)
      .sort((a, b) => Object.keys(TOWER).indexOf(a.kind) - Object.keys(TOWER).indexOf(b.kind))
      .filter((p) => (sum += TOWER[p.kind] * 2 * w.size) < tall);
  }

  static enough(cast) {
    return cast.length >= 2;
  }

  *play() {
    const { w, members } = this;
    const mid = clamp(rand(w.W * 0.35, w.W * 0.65), w.minX + 60, w.maxX - 60);
    this.mid = mid;
    this.stack = [];
    this.wobble = 1.5;
    const side = (i) => (i % 2 ? 1 : -1) * (80 + 34 * i) * w.size;
    const self = this;
    const gather = function* gather(p, i) {
      p.laneTo = 12;
      yield* self.travel(p, mid + (i ? side(i) : 0), Math.max(SOCIAL[p.kind].run, 160), SOCIAL[p.kind].runAct || 'run');
      p.face = p.x > mid ? -1 : 1;
      self.pose(p);
    };
    yield members.map((p, i) => gather(p, i));
    let height = 0;
    for (const [i, p] of members.entries()) {
      if (i) {
        yield 0.35;
        yield* this.leap(p, height);
      }
      this.stack.push({ p, z: height });
      this.pose(p);
      p.face = i % 2 ? -1 : 1;
      height += TOWER[p.kind] * 2 * w.size;
      this.wobble += 0.35;
    }
    const top = members[members.length - 1];
    yield 0.6;
    this.say(top, 'ta-da!', '#ffd166');
    members.forEach((p) => this.hearts(p, 1));
    yield 2.6;
    this.say(members[0], 'uh oh');
    const from = this.age;
    yield () => {
      this.wobble += this.dt * 7;
      return this.age - from > 1.5;
    };
    this.stack = [];
    members.forEach((p) => {
      this.drop(p);
      p.vx = p === members[0] ? 0 : rand(-150, 150);
    });
    yield () => members.every((p) => !p.air);
    this.say(members[0], 'oof');
    members.forEach((p) => w.dust(p, 4));
    yield 0.7;
    yield members.map((p) => this.act(p, 'happy', 1.5, p === top ? 'again!' : null));
  }

  // Jump onto the swaying top
  *leap(p, z) {
    const start = this.age;
    const from = p.x;
    p.start('jump');
    yield () => {
      const k = Math.min(1, (this.age - start) / 0.7);
      const to = this.mid + this.sway(this.stack.length);
      p.x = from + (to - from) * k;
      p.z = z * k + Math.sin(k * Math.PI) * 46;
      return k === 1;
    };
  }

  sway(i) {
    return Math.sin(this.age * 2.1) * this.wobble * i ** 1.3;
  }

  step(dt) {
    const going = super.step(dt);
    if (!this.caught && this.members.length) {
      this.stack?.forEach(({ p, z }, i) => {
        p.x = this.mid + this.sway(i);
        p.z = z;
      });
    }
    return going;
  }
}

// ---------- A race, and anybody can win ----------
class Race extends Show {
  static enough(cast) {
    return cast.length >= 2;
  }

  *play() {
    const { w, members } = this;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const length = clamp(w.maxX - w.minX - 120, 150, 1200);
    const start = dir > 0 ? w.minX + 20 : w.maxX - 20;
    const finish = start + dir * length;
    const self = this;
    const lineUp = function* lineUp(p, i) {
      p.laneTo = (i % 6) * 7;
      yield* self.travel(p, start + dir * Math.floor(i / 6) * 46 * w.size, Math.max(SOCIAL[p.kind].run, 200), SOCIAL[p.kind].runAct || 'run');
      p.face = dir;
      self.pause(p);
    };
    yield members.map((p, i) => lineUp(p, i));
    this.prop({ type: 'flag', x: finish, z: 0, lane: 20 });
    for (const word of ['3', '2', '1', 'go!']) {
      this.say(members[0], word, word === 'go!' ? '#ffd166' : undefined);
      if (word !== 'go!') yield 0.6;
    }
    let winner = null;
    const run = function* run(p) {
      const { runAct = 'run' } = SOCIAL[p.kind];
      yield* self.travel(p, finish + dir * 24, length / rand(3.4, 5.4), runAct);
      if (!winner) {
        winner = p;
        self.say(p, 'I won!', '#ffd166');
        self.hearts(p, 4);
      }
      yield* self.act(p, p === winner ? 'happy' : 'sad', p === winner ? 2.4 : 1.2);
      if (p !== winner) yield* self.act(p, 'happy', 1);
    };
    yield members.map((p) => run(p));
  }
}

// ---------- Like birds on a wire ----------
class ClockChoir extends Show {
  static cast(pets, w, page) {
    const c = page.clock();
    if (!c) return [];
    const room = Math.floor((c.shelfRight - c.shelfLeft) / (60 * w.size));
    return pets.filter((p) => !p.flies).sort(() => Math.random() - 0.5).slice(0, clamp(room, 1, 4));
  }

  static enough(cast) {
    return cast.length >= 1;
  }

  *play() {
    const { w, page, members } = this;
    const n = members.length;
    const self = this;
    // The first one up goes furthest along
    const spot = (i) => {
      const c = page.clock();
      return c && { x: c.shelfLeft + ((c.shelfRight - c.shelfLeft) * (n - i - 0.5)) / n, y: ledge(c, w) };
    };
    const seated = new Set();
    const part = function* part(p, i) {
      yield i * 0.5;
      yield* climbTo(self, p, () => spot(i));
      if (!page.clock()) return;
      p.face = 1;
      self.pose(p);
      seated.add(p);
    };
    yield members.map((p, i) => part(p, i));
    if (!page.clock()) return;
    this.remark(members[0], 'la la la', 1);
    const from = this.age;
    let beat = 0;
    yield () => {
      const t = this.age - from;
      members.forEach((p) => {
        p.slope = Math.sin(t * 3.2) * 0.13;
      });
      if (Math.floor(t / 0.7) > beat) {
        beat = Math.floor(t / 0.7);
        const p = pick(members);
        w.emit({ type: 'note', color: pick(['#ffd166', '#8be9fd', '#ffb3d1']), x: p.x + 10, z: p.z + 10, lane: p.lane, vx: rand(20, 50), vz: rand(-30, -12), max: 1.6 }); // down, not off the screen
      }
      return t > 9 || !page.clock();
    };
    for (const p of members) {
      this.drop(p);
      yield 0.25;
    }
    yield () => members.every((p) => !p.air);
  }
}

// ---------- Moonwalk ----------
class Moonwalk extends Show {
  static cast(pets, w) {
    return pets.slice(0, Math.max(1, Math.floor(((w.maxX - w.minX) * 0.6) / (84 * w.size))));
  }

  static enough(cast) {
    return cast.length >= 1;
  }

  *play() {
    const { w, members } = this;
    const gap = 84 * w.size;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const line = [...members].sort((a, b) => (b.x - a.x) * dir); // the one in front first
    const tail = dir > 0 ? w.minX + 20 : w.maxX - 20;
    const place = (i) => tail + dir * (line.length - 1 - i) * gap;
    const length = Math.min(560, w.maxX - w.minX - (line.length - 1) * gap - 40);
    const self = this;
    const level = (p) => (p.flies ? SOCIAL[p.kind].height : 0);
    const part = function* part(p, i) {
      p.laneTo = 10;
      yield* self.travel(p, place(i), Math.max(SOCIAL[p.kind].run, 200), SOCIAL[p.kind].runAct || 'run');
      self.pause(p);
      p.face = -dir;
    };
    yield line.map((p, i) => part(p, i));
    this.say(line[0], 'watch this', '#ffd166');
    yield 0.9;
    const slide = function* slide(p, i) {
      yield* self.glide(p, () => ({ x: place(i) + dir * Math.max(0, length), y: w.screenY(level(p), p.lane) }), 74, 'walk', 0, -dir);
      p.face = -dir;
    };
    const tune = function* tune() {
      for (let k = 0; k < 8; k++) {
        yield 0.8;
        pick(line).note(w);
      }
    };
    yield [...line.map((p, i) => slide(p, i)), tune()];
    yield line.map((p) => this.act(p, 'happy', 1.2, p === line[0] ? 'hee!' : null));
  }
}

const SHOWS = { tower: Tower, race: Race, choir: ClockChoir, moonwalk: Moonwalk };

// Notices when the user is gone, and when they come back
export class Secrets {
  constructor(world, page, able, busy) {
    this.world = world;
    this.page = page;
    this.able = able; // may this pet join in?
    this.busy = busy; // is something else going on at the clock?
    this.on = false;
    this.hold = false; // true: start nothing new, a battle is coming up
    this.show = null;
    this.last = null;
    this.quiet = 0; // seconds since the last sign of the user
    this.count = 0;
    this.rest = 0;
    this.waited = 0;
    this.surprise = 0; // seconds until a show staged for the user's return notices them
    this.grace = 0; // seconds in which they don't notice anybody, so there is something to see
  }

  // They are about to perform, or performing: nothing else should start
  get soon() {
    return !!this.show || (this.on && this.quiet > AWAY_AFTER - WIND_DOWN && this.rest < WIND_DOWN);
  }

  // Any sign of life: a mouse move, a click, a key
  touch() {
    if (this.show && this.grace > 0) return;
    this.quiet = 0;
    this.count = 0;
    this.rest = 0;
    this.waited = 0;
    this.surprise = 0;
    if (this.show && !this.show.caught) {
      this.show.snap('Caught in the act');
      this.show.catch();
    }
  }

  // The tab was hidden for a while, and nothing moves in a hidden tab. So pick a show now; the
  // caller plays it up to the middle, and the user walks in on it
  welcome(pets) {
    this.touch();
    if (!this.on || this.show) return false;
    if (!this.start(pets)) return false;
    this.surprise = 3;
    this.grace = 1.3;
    return true;
  }

  // The "Show me" button: a show right now, with some time to take your hand off the mouse
  demo(pets) {
    this.grace = 0;
    this.stop();
    if (!this.start(pets)) return false;
    this.grace = 9;
    return true;
  }

  update(dt, pets) {
    if (!this.page) return;
    this.quiet += dt;
    if (this.show) {
      this.grace -= dt;
      if (this.surprise > 0 && (this.surprise -= dt) <= 0) this.touch(); // no need to wait for the mouse
      const gone = this.show.members.some((p) => !pets.includes(p)); // switched off in Settings
      if (!this.on || gone || !this.show.step(dt)) this.stop();
      return;
    }
    this.rest -= dt;
    if (!this.on || this.hold || this.quiet < AWAY_AFTER || this.rest > 0) return;
    this.waited += dt;
    const most = pets.filter(this.able).length >= Math.max(1, pets.length * 0.7);
    if (this.busy() || (!most && this.waited < PATIENCE)) return;
    this.rest = 2; // too few around right now: try again shortly
    this.start(pets);
  }

  start(pets) {
    const names = Object.keys(SHOWS).sort(() => Math.random() - 0.5);
    names.sort((a, b) => (a === this.last) - (b === this.last)); // not the same one twice in a row
    return names.some((name) => this.begin(name, pets));
  }

  begin(name, pets) {
    const Kind = SHOWS[name];
    const around = pets.filter(this.able);
    const cast = Kind.cast(around, this.world, this.page);
    if (!Kind.enough(cast) || (cast.length < 2 && pets.length > 1)) return null; // alone it looks like an ordinary walk
    this.last = name;
    this.count++;
    this.waited = 0;
    this.show = new Kind(cast, this.world, this.page);
    return this.show;
  }

  stop() {
    if (!this.show) return;
    this.show.end();
    this.show = null;
    this.grace = 0;
    this.rest = rand(7, 15);
    if (this.count < ROUND) return;
    this.count = 0;
    this.rest = BREAK;
  }
}
