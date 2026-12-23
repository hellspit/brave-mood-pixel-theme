// Pets playing with the page itself: knocking a digit off the clock, peeking out from behind the
// sidebar, sleeping under the music player. `page` (given by newtab.js) says where those things are,
// in screen px, and lends out the digit. Everything here only moves pets, so the page keeps working.
import { Gathering, Script, SOCIAL } from './petMeetings.js';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const GRAVITY = 900;
const UPRIGHT = 0;
const UP_THE_WALL = -Math.PI / 2; // nose up, feet against the left edge of the screen

// One or more pets doing something on the page itself. The first one is the star
export class Prank extends Gathering {
  constructor(cast, w, page) {
    super(cast, w);
    this.star = cast[0];
    this.page = page;
    this.dt = 0;
    this.script = new Script(this.play());
  }

  step(dt) {
    if (!this.members.length) return false;
    this.age += dt;
    this.dt = dt;
    this.script.step(dt);
    return this.members.length > 0 && !this.script.done && this.age < 80;
  }

  leave() {
    this.end();
  }

  // Wherever this pet got to, it has to find its own way back to the ground
  release(p) {
    p.passThrough = false;
    super.release(p);
    if (p.flies) return;
    if (p.air) p.then = () => this.land(p);
    else if (p.z > 2) this.drop(p);
  }

  drop(p) {
    p.jump(0, 1, () => this.land(p));
  }

  land(p) {
    const { w } = this;
    const hidden = !p.meeting && (p.x < w.minX || p.x > w.maxX); // came down behind the music player
    if (hidden) p.walkTo(w, p.x < w.minX ? w.minX + rand(20, 120) : w.maxX - rand(20, 120), SOCIAL[p.kind].walk);
    else p.start('idle', p.meeting ? {} : { dur: rand(0.5, 1.5) });
  }

  join(p) {
    this.members.push(p);
    p.meeting = this;
  }

  // Move freely over the page to to() = { x, y } (where the feet go, in screen px).
  // face: look this way instead of where it is going
  *glide(p, to, speed, act = 'walk', slope = UPRIGHT, face = 0) {
    const { w } = this;
    p.start(p.flies ? 'hover' : act);
    p.slope = slope;
    yield () => {
      const goal = to();
      if (!goal) return true; // the thing we were going to is gone
      const dx = goal.x - p.x;
      const dz = w.heightOf(goal.y, p.lane) - p.z;
      const far = Math.hypot(dx, dz);
      const move = Math.min(far, speed * this.dt);
      if (far > 0.5) {
        p.x += (dx / far) * move;
        p.z += (dz / far) * move;
        p.gait += move / (act === 'run' ? 11 : 6.5) / w.size;
        if (face) p.face = face;
        else if (slope === UPRIGHT && Math.abs(dx) > 2) p.face = dx > 0 ? 1 : -1;
      }
      return far - move < 1;
    };
    this.pause(p);
  }

  // Stay exactly here
  pause(p, act = null) {
    p.start(act || (p.flies ? 'hover' : 'idle'));
  }

  // say() puts words above the head; near the top of the screen they go beside it
  remark(p, text, side, color = '#ffffff') {
    this.w.emit({ type: 'text', text, color, x: p.x + side * (34 + text.length * 6) * this.w.size, z: p.z + 24 * this.w.size, lane: p.lane, vz: 8, max: 1.5 });
  }
}

// Standing height next to the clock: on top of the greeting, or lower if the head wouldn't fit
export function ledge(clock, w) {
  const tall = 68 * w.size;
  return clock.shelfTop >= tall ? clock.shelfTop : Math.min(tall, clock.shelfBottom);
}

// Up the left edge of the screen, then along the top of the greeting to spot()
export function* climbTo(prank, p, spot) {
  const { w, page } = prank;
  const wall = 34 * w.size;
  yield* prank.glide(p, () => ({ x: wall, y: w.screenY(0, p.lane) }), 220, 'run');
  p.face = -1;
  yield* prank.glide(p, () => page.clock() && { x: wall, y: ledge(page.clock(), w) }, 300, 'run', UP_THE_WALL);
  if (page.clock()) yield* prank.glide(p, spot, 70);
}

// ---------- Who pushed that digit? ----------
export class ClockPrank extends Prank {
  static needs = ['cat', 'dragon'];
  static usesClock = true;

  static possible(p, w, page) {
    return !!page.clock();
  }

  constructor(cast, w, page, findHelper) {
    super(cast, w, page);
    this.findHelper = findHelper;
    this.digit = null;
    this.carrier = null;
  }

  *play() {
    const { star } = this;
    yield* star.kind === 'cat' ? this.climb(star) : this.flyUp(star);
    if (!this.page.clock()) return;
    const digit = this.take();
    if (!digit) return;
    // It wobbles... and goes
    const at = digit.x;
    const t0 = this.age;
    yield () => {
      const t = this.age - t0;
      digit.x = at + Math.sin(t * 34) * 2;
      digit.spin = Math.sin(t * 17) * 0.18;
      return t > 0.7;
    };
    const { w } = this;
    const landing = clamp(at + rand(60, 260), w.minX + 30, w.maxX - 30);
    digit.vx = (landing - digit.x) / Math.max(0.5, Math.sqrt((2 * digit.z) / GRAVITY));
    digit.falling = true;
    this.remark(star, star.kind === 'cat' ? 'hehe' : 'oops!', 1);
    this.snap('Who pushed that digit?');
    yield [this.innocent(star), this.rescue(digit)];
    yield 0.6;
  }

  *climb(cat) {
    yield* climbTo(this, cat, () => this.beside(26));
    if (!this.page.clock()) return;
    cat.face = -1;
    this.pause(cat, 'sit');
    yield 0.9;
    this.remark(cat, 'hmm', 1);
    yield 0.8;
    cat.start('swat');
    yield 0.6;
  }

  *flyUp(dragon) {
    yield* this.glide(dragon, () => this.beside(56), 260);
    dragon.face = -1;
    yield 0.8;
    yield* this.glide(dragon, () => this.beside(26), 160); // bump
  }

  beside(gap) {
    const c = this.page.clock();
    return c && { x: c.digit.x + c.digit.w / 2 + gap * this.w.size, y: ledge(c, this.w) };
  }

  // The page hands over its last digit and leaves the place empty
  take() {
    const { w, page } = this;
    const d = page.takeDigit();
    if (!d) return null;
    this.digit = w.emit({ type: 'digit', img: d.img, w: d.w, h: d.h, x: d.x, z: w.heightOf(d.y, 0), lane: 0, spin: 0, max: 1e9 });
    if (!this.digit) page.returnDigit(); // too much going on already
    return this.digit;
  }

  // Nothing to see here
  *innocent(p) {
    if (p.kind === 'cat') {
      yield 0.7;
      if (this.carrier === p) return;
      p.face = 1;
      this.pause(p, 'groom');
    }
  }

  // Somebody fetches the digit and throws it back up. If nobody has time, the culprit has to
  *rescue(digit) {
    const { w } = this;
    let hero = this.findHelper(digit);
    if (hero) this.join(hero);
    else {
      hero = this.star;
      this.carrier = hero;
      if (hero.flies) yield* this.glide(hero, () => ({ x: hero.x, y: w.screenY(14, hero.lane) }), 420);
      else {
        this.drop(hero);
        yield () => !hero.air;
      }
      this.carrier = null;
    }
    const { run, runAct = 'run' } = SOCIAL[hero.kind];
    hero.say(w, '!');
    yield* this.travel(hero, digit.x + digit.vx * 0.4, Math.max(run, 200), runAct);
    yield () => !digit.falling;
    if (Math.abs(hero.x - digit.x) > 24) yield* this.travel(hero, digit.x, Math.max(run, 200), runAct);
    yield* this.deliver(hero, digit);
  }

  // Carry it to the clock and throw it back into its place
  *deliver(hero, digit) {
    const { run, runAct = 'run' } = SOCIAL[hero.kind];
    this.carrier = hero;
    digit.spin = 0;
    const home = this.page.clock();
    if (!home) return;
    yield* this.travel(hero, home.digit.x + 130, Math.max(run, 200), runAct);
    this.carrier = null;
    if (hero.flies) hero.start('happy', { dur: 0.6, tx: hero.x, tz: hero.z });
    else hero.jump(0, 22);
    yield* this.toss(digit);
    this.hearts(hero, 2);
    yield* this.act(hero, 'happy', 1.2);
  }

  *toss(digit) {
    const { w, page } = this;
    const from = { x: digit.x, z: digit.z };
    const start = this.age;
    yield () => {
      const c = page.clock();
      if (!c) return true;
      const k = Math.min(1, (this.age - start) / 1.1);
      const top = w.heightOf(c.digit.y, digit.lane);
      digit.x = from.x + (c.digit.x - from.x) * k;
      digit.z = from.z + (top - from.z) * (1 - (1 - k) ** 2); // slows down on its way up
      digit.spin = (1 - k) * 9;
      return k === 1;
    };
    this.putBack();
  }

  putBack() {
    const { digit, w } = this;
    if (!digit) return;
    this.digit = null;
    digit.max = 0;
    this.page.returnDigit();
    for (let i = 0; i < 10; i++) w.emit({ type: 'dust', x: digit.x + rand(-14, 14), z: digit.z + rand(-16, 16), lane: digit.lane, vx: rand(-50, 50), vz: rand(-40, 60), max: rand(0.3, 0.7) });
  }

  step(dt) {
    const going = super.step(dt);
    const { digit: d, carrier: c, w } = this;
    if (!d) return going;
    // Gone while its place was on loan: the clock was switched off, or the page took the digit back
    if (!this.page.digitAway()) {
      this.putBack();
      return false;
    }
    if (c && !d.falling) {
      d.z += d.lane - c.lane;
      d.lane = c.lane;
      d.x = c.x + c.face * 24 * w.size;
      d.z = c.z + c.off.rise + d.h / 2 + 12 * w.size;
    } else if (d.falling) {
      d.vz -= GRAVITY * dt;
      d.spin += d.vx * 0.04 * dt;
      const floor = d.h / 2;
      if (d.z + d.vz * dt < floor) {
        d.z = floor;
        d.vx *= 0.45;
        d.vz = Math.abs(d.vz) > 160 ? Math.abs(d.vz) * 0.35 : 0;
        for (let i = 0; i < 4; i++) w.emit({ type: 'dust', x: d.x, z: 2, lane: d.lane, vx: rand(-50, 50), vz: rand(10, 50), max: 0.5 });
        if (!d.vz) {
          d.vx = 0;
          d.spin = Math.round(d.spin / (Math.PI / 2)) * (Math.PI / 2);
          d.falling = false;
        }
      }
    }
    return going;
  }

  end() {
    this.putBack();
    super.end();
  }
}

// ---------- Peekaboo ----------
class Peek extends Prank {
  static needs = ['ghost'];

  static possible() {
    return true;
  }

  // Behind the open sidebar, or behind the button that opens it
  spot(out) {
    const { w, page } = this;
    const s = page.sidebar();
    const tall = 26 * w.size;
    if (s.open) return { x: s.x + (out ? -2 : 44) * w.size, y: this.height };
    return { x: out ? s.x - 6 * w.size : s.x + s.w / 2, y: s.y + s.h / 2 + tall };
  }

  *play() {
    const { star: ghost, w } = this;
    this.height = w.cursor.active ? clamp(w.cursor.y, 160, w.H - 220) : w.H * rand(0.3, 0.6);
    this.remark(ghost, 'hehe', -1);
    yield* this.act(ghost, 'fade', 1.3);
    const { x, y } = this.spot(false);
    ghost.x = x;
    ghost.z = w.heightOf(y, ghost.lane);
    this.pause(ghost);
    ghost.face = -1;
    yield 0.8;
    for (const word of ['', 'boo!']) {
      yield* this.glide(ghost, () => this.spot(true), word ? 120 : 34);
      ghost.face = -1;
      if (word) {
        ghost.start('boo');
        this.remark(ghost, word, -1, '#d9ccff');
      }
      yield 1.5;
      yield* this.glide(ghost, () => this.spot(false), 110);
      ghost.face = -1;
      yield rand(0.7, 1.3);
    }
    yield* this.act(ghost, 'fade', 1.2);
    ghost.x = rand(w.minX, w.maxX);
    ghost.z = rand(30, 90);
  }
}

// ---------- A roof over its head ----------
class UnderPlayer extends Prank {
  static needs = ['turtle'];

  static possible(p, w, page) {
    const box = page.player();
    return !!box && Math.abs(p.x - (box.x + box.w)) < 520;
  }

  *play() {
    const { star: turtle, w, page } = this;
    const box = () => page.player();
    const floor = w.H - 12;
    const speed = SOCIAL.turtle.run * 1.2;
    turtle.say(w, 'cosy...');
    yield 0.6;
    yield* this.glide(turtle, () => box() && { x: box().x + box().w + 46 * w.size, y: w.screenY(0, turtle.lane) }, speed);
    turtle.passThrough = true; // the song trail is down there: clicks belong to it
    yield* this.glide(turtle, () => box() && { x: box().x + box().w + 4, y: floor }, speed);
    yield* this.glide(turtle, () => box() && { x: box().x + box().w * 0.6, y: floor }, speed);
    if (box()) {
      turtle.start('sleep');
      const until = this.age + rand(14, 24);
      yield () => {
        turtle.z = w.heightOf(floor, turtle.lane);
        return this.age > until || !box();
      };
    }
    yield* this.glide(turtle, () => ({ x: Math.max(w.minX, turtle.x), y: w.screenY(0, turtle.lane) }), speed);
  }
}

const PRANKS = { clock: ClockPrank, peek: Peek, under: UnderPlayer };
const BAD_HELPERS = new Set(['turtle', 'sloth', 'raccoon']); // too slow, far too slow, can't be trusted
const CLOCK_EVERY = 150; // seconds; people do want to read it

// Decides when somebody gets an idea
export class Playground {
  constructor(world, page, free, busy, games = {}) {
    this.world = world;
    this.kinds = { ...PRANKS, ...games };
    this.page = page;
    this.free = free;
    this.busy = busy; // are pets performing already?
    this.on = false;
    this.scene = null;
    this.last = null;
    this.clock = 0;
    this.clockAt = 0; // no clock pranks before this
    this.nextAt = rand(14, 26); // soon enough to see it in a fresh tab
  }

  update(dt, pets) {
    if (!this.page) return;
    this.clock += dt;
    if (this.scene) {
      const gone = this.scene.members.some((p) => !pets.includes(p)); // switched off in Settings
      if (!this.on || gone || !this.scene.step(dt)) this.stop();
      return;
    }
    if (!this.on || this.clock < this.nextAt || this.busy()) return;
    this.nextAt = this.clock + 1; // nobody has time: ask again shortly
    const ideas = [];
    pets.filter((p) => this.able(p)).forEach((p) => {
      Object.values(this.kinds).forEach((Kind) => {
        if (!Kind.needs.includes(p.kind) || !Kind.possible(p, this.world, this.page, this.others(p, pets))) return;
        if (Kind.usesClock && this.clock < this.clockAt) return;
        ideas.push({ Kind, p });
      });
    });
    const fresh = ideas.filter((i) => i.Kind !== this.last);
    const pick = (fresh.length ? fresh : ideas)[Math.floor(Math.random() * (fresh.length || ideas.length))];
    if (pick) this.begin(pick.Kind, pick.p, pets);
  }

  // Free, or in the middle of nothing more than a nap or a dance
  able(p) {
    return this.free(p) || (!p.meeting && !p.air && (p.act === 'sleep' || p.act === 'dance') && (p.flies || p.z < 1));
  }

  others(p, pets) {
    return pets.filter((o) => o !== p && this.able(o));
  }

  begin(Kind, p, pets) {
    const cast = Kind.cast ? Kind.cast(p, this.world, this.page, this.others(p, pets)) : [p];
    if (!cast) return null;
    this.last = Kind;
    if (Kind.usesClock) this.clockAt = this.clock + CLOCK_EVERY;
    this.scene = new Kind(cast, this.world, this.page, (digit) => this.findHelper(digit, pets, p));
    return this.scene;
  }

  // For tests: 'clock', 'peek', 'under' or one of the games
  beginNamed(name, p, pets) {
    return this.begin(this.kinds[name], p, pets);
  }

  // Whoever can get there soonest; the dog loves this job
  findHelper(digit, pets, culprit) {
    const eta = (p) => (Math.abs(p.x - digit.x) / Math.max(200, SOCIAL[p.kind].run)) * (p.kind === 'dog' ? 0.3 : 1);
    return pets
      .filter((p) => p !== culprit && !p.flies && !BAD_HELPERS.has(p.kind) && (this.free(p) || (p.act === 'dance' && !p.meeting && !p.air)))
      .sort((a, b) => eta(a) - eta(b))[0];
  }

  stop() {
    if (!this.scene) return;
    this.scene.end();
    this.scene = null;
    this.nextAt = this.clock + rand(50, 100);
  }
}
