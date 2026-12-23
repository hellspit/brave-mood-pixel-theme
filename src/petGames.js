// Games and habits of single pets and whole groups: a heist, hide and seek, a living trampoline, a
// group hug, spinning a web, hanging upside down from the page, plugging into the music player, and
// digging up under somebody. The Playground starts them, one at a time.
import { SOCIAL } from './petMeetings.js';
import { ClockPrank, Prank } from './petPlayground.js';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const SLOW = new Set(['sloth', 'turtle']);

const near = (p, reach, ok = () => true) => (o) => !o.flies && Math.abs(o.x - p.x) < reach && ok(o);
const nearest = (p, list) => [...list].sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));

// A game says who plays with cast(p, w, page, others): the pets, the star first, or null
class Game extends Prank {
  static possible(p, w, page, others) {
    return !!this.cast(p, w, page, others);
  }

  hurry(p, x, late) {
    const { run, runAct = 'run' } = SOCIAL[p.kind];
    return this.travel(p, x, Math.max(run, 150, Math.abs(x - p.x) / 7), runAct, late);
  }

  // Jump in an arc to (x, z) and stay there
  *arc(p, x, z, height, dur) {
    const from = { x: p.x, z: p.z };
    const start = this.age;
    p.start('jump');
    if (Math.abs(x - p.x) > 4) p.face = x > p.x ? 1 : -1;
    yield () => {
      const k = Math.min(1, (this.age - start) / dur);
      p.x = from.x + (x - from.x) * k;
      p.z = from.z + (z - from.z) * k + 4 * height * k * (1 - k);
      return k === 1;
    };
  }
}

// ---------- The heist ----------
// The raccoon steals a digit, the fox keeps watch, somebody honest investigates
class Heist extends ClockPrank {
  static needs = ['raccoon'];
  static usesClock = true;

  static possible(p, w, page) {
    return !!page.clock();
  }

  static cast(p, w, page, others) {
    const fox = others.find((o) => o.kind === 'fox');
    return fox ? [p, fox] : [p];
  }

  *play() {
    const { star, w, page } = this;
    const fox = this.members[1];
    if (fox) {
      star.say(w, 'psst!');
      fox.say(w, 'hehe');
      yield 0.8;
    } else star.say(w, 'hehe');
    const parts = [this.climb(star)];
    if (fox) parts.push(this.watch(fox));
    yield parts;
    if (!page.clock()) return;
    const digit = this.take();
    if (!digit) return;
    this.carrier = star;
    this.remark(star, 'mine!', 1, '#ffd166');
    yield 0.35;
    const hero = this.findHelper(digit);
    if (hero) this.join(hero);
    this.drop(star);
    yield () => !star.air;
    const den = clamp(star.x + rand(260, 420), w.minX + 30, w.maxX - 30);
    const chase = [this.stash(star, den)];
    if (hero) chase.push(this.investigate(hero, den));
    if (fox) chase.push(this.whistle(fox));
    yield chase;
    if (hero) {
      this.lookAt(star, hero);
      hero.say(w, 'aha!');
      star.start('sad');
      yield 0.5;
      star.say(w, 'aww');
      yield* this.deliver(hero, digit);
    } else {
      star.say(w, 'fine...'); // a guilty conscience
      yield 0.6;
      yield* this.deliver(star, digit);
    }
  }

  *watch(fox) {
    const { w } = this;
    yield* this.travel(fox, w.minX + 120 * w.size, 190, 'run');
    fox.start('sit');
    for (let i = 0; i < 2; i++) {
      fox.face = -fox.face;
      yield 0.6;
    }
    fox.say(w, 'all clear');
  }

  *whistle(fox) {
    fox.note(this.w); // never seen that raccoon before
    yield 0.5;
    fox.note(this.w);
  }

  *stash(p, x) {
    yield* this.travel(p, x, 300, 'run');
    p.say(this.w, 'shh...');
    p.start('groom');
    yield 0.8;
  }

  *investigate(hero, den) {
    const { w } = this;
    hero.say(w, '?');
    yield 0.4;
    const side = hero.x > den ? 1 : -1;
    const { run, runAct = 'run' } = SOCIAL[hero.kind];
    yield* this.travel(hero, den + side * 70 * w.size, Math.max(run, 200, Math.abs(den - hero.x) / 4), runAct);
  }
}

// ---------- Hide and seek ----------
const TRICKS = new Set(['octopus', 'chameleon', 'mole', 'ghost', 'turtle']);

class HideAndSeek extends Game {
  static needs = ['dog'];

  static cast(p, w, page, others) {
    const hiders = nearest(p, others.filter((o) => Math.abs(o.x - p.x) < 1100 && o.kind !== 'sloth'));
    const tricky = hiders.filter((o) => TRICKS.has(o.kind));
    const all = [...tricky, ...hiders.filter((o) => !TRICKS.has(o.kind))].slice(0, 4);
    return tricky.length && all.length >= 2 ? [p, ...all] : null;
  }

  *play() {
    const { star: dog, w } = this;
    const hiders = this.members.slice(1);
    dog.say(w, 'hide and seek!', '#ffd166');
    yield* this.bounce(dog, 18);
    // Places on both sides, handed out from left to right
    const step = clamp((w.maxX - w.minX - 80) / (hiders.length + 1), 70, 230);
    const left = clamp(dog.x - (step * (hiders.length + 1)) / 2, w.minX, Math.max(w.minX, w.maxX - step * (hiders.length + 1)));
    const line = [...hiders].sort((a, b) => a.x - b.x);
    dog.face = -1;
    dog.start('sad'); // eyes closed, no peeking
    yield [this.count(dog), ...line.map((p, i) => this.hide(p, left + step * (i + 0.8)))];
    dog.say(w, 'coming!');
    yield 0.4;
    for (const p of nearest(dog, line)) {
      const side = dog.x > p.x ? 1 : -1;
      yield* this.hurry(dog, p.x + side * 60 * w.size);
      this.lookAt(dog, p);
      dog.start('stalk');
      dog.say(w, 'sniff?');
      yield 0.9;
      yield* this.found(p, dog);
    }
    this.hearts(dog, 2);
    yield this.members.map((p) => this.act(p, 'happy', 1.4, p === line[line.length - 1] ? 'again!' : null));
  }

  *count(dog) {
    for (const n of ['3', '2', '1']) {
      yield 1;
      dog.say(this.w, n);
    }
    yield 0.8;
  }

  *hide(p, x) {
    const start = this.age;
    if (p.kind === 'mole') yield* this.travel(p, p.x, 60);
    else yield* this.hurry(p, x, () => this.age - start > 6);
    if (p.air) yield () => !p.air;
    if (p.kind === 'octopus') p.start('camo');
    else if (p.kind === 'chameleon') {
      p.wear = this.w.tint;
      p.start('camo');
    } else if (p.kind === 'turtle') p.start('hide');
    else if (p.flies) p.start('fade', { tx: p.x, tz: SOCIAL[p.kind].height });
    else if (p.kind === 'mole') {
      this.w.mound(p);
      yield* this.act(p, 'digdown', 0.8);
      p.start('tunnel', { tx: x, speed: 200 });
      yield 1;
    } else p.start(p.kind === 'slime' ? 'flat' : p.kind === 'bunny' ? 'freeze' : 'sleep'); // "I'm not here"
  }

  *found(p, dog) {
    const { w } = this;
    dog.start('bark');
    dog.say(w, 'found you!');
    if (p.kind === 'mole') yield* this.act(p, 'digup', 0.6);
    p.wear = null;
    this.lookAt(p, dog);
    if (p.kind === 'octopus') w.ink(p, 8);
    yield* this.act(p, 'happy', 0.9, TRICKS.has(p.kind) ? 'hihi' : 'aww');
  }
}

// ---------- Trampoline ----------
class Trampoline extends Game {
  static needs = ['slime'];

  static cast(p, w, page, others) {
    const guests = nearest(p, others.filter(near(p, 900))).slice(0, 4);
    return guests.length ? [p, ...guests] : null;
  }

  *play() {
    const { star: slime, w } = this;
    const guests = this.members.slice(1);
    const x = clamp(slime.x, w.minX + 150 * w.size, Math.max(w.minX + 150 * w.size, w.maxX - 150 * w.size));
    yield* this.hurry(slime, x);
    slime.say(w, 'hop on!', '#c9ffcf');
    slime.laneTo = 8;
    slime.start('flat');
    const left = guests.filter((p) => p.x <= slime.x);
    const right = guests.filter((p) => p.x > slime.x);
    const from = this.age;
    const queue = (list, side) => list.map((p, i) => this.line(p, slime.x + side * (74 + i * 52) * w.size, -side, () => this.age - from > 9));
    yield [...queue(left, -1), ...queue(right, 1)];
    for (const p of guests) yield* this.turn(p, slime);
    slime.start('happy');
    yield this.members.map((p) => this.act(p, 'happy', 1.3, p === slime ? 'blorp!' : null));
  }

  *line(p, x, face, late) {
    p.laneTo = 8;
    yield* this.hurry(p, x, late);
    if (p.air) yield () => !p.air;
    p.face = face;
    p.start('idle');
  }

  *turn(p, slime) {
    const { w } = this;
    const top = 20 * w.size;
    const start = p.x;
    const heavy = SLOW.has(p.kind) || p.kind === 'panda' || p.kind === 'dino';
    yield* this.arc(p, slime.x, top, 46, 0.6);
    for (const height of heavy ? [20, 34] : [44, 78, 120]) {
      slime.squash = 0.4;
      w.dust(slime, 2);
      yield 0.07;
      if (height === 120 || height === 34) p.say(w, 'wheee!');
      yield* this.arc(p, slime.x, top, height, 2 * Math.sqrt((2 * height) / 900));
    }
    slime.squash = 0.4;
    yield* this.arc(p, start, 0, 50, 0.65);
    p.z = 0;
    w.dust(p, 3);
    p.start('happy');
  }
}

// ---------- Eight arms are made for this ----------
class GroupHug extends Game {
  static needs = ['octopus'];

  static cast(p, w, page, others) {
    const friends = nearest(p, others.filter(near(p, 800, (o) => o.kind !== 'sloth'))).slice(0, 4);
    return friends.length >= 2 ? [p, ...friends] : null;
  }

  *play() {
    const { star: octo, w } = this;
    const friends = this.members.slice(1);
    const x = clamp(octo.x, w.minX + 110 * w.size, Math.max(w.minX + 110 * w.size, w.maxX - 110 * w.size));
    yield* this.hurry(octo, x);
    octo.say(w, 'hug?', '#ffb3d1');
    yield* this.act(octo, 'wave', 1);
    const line = [...friends].sort((a, b) => a.x - b.x);
    const from = this.age;
    const half = Math.ceil(line.length / 2);
    const come = (p, i) => {
      const side = i < half ? -1 : 1;
      const place = side < 0 ? half - 1 - i : i - half;
      return this.close(p, octo.x + side * (40 + place * 40) * w.size, -side, 4 + place * 14, () => this.age - from > 8);
    };
    octo.laneTo = 0; // arms in front of everybody
    yield line.map(come);
    octo.start('hug');
    octo.say(w, 'group hug!', '#ffb3d1');
    line.forEach((p) => p.start('happy'));
    for (let i = 0; i < 4; i++) {
      this.members.forEach((p) => this.hearts(p, 1));
      yield 0.8;
    }
    line.forEach((p) => w.friends.add(octo.kind, p.kind, 1));
    yield* this.act(octo, 'happy', 1);
  }

  *close(p, x, face, lane, late) {
    p.laneTo = lane;
    yield* this.hurry(p, x, late);
    if (p.air) yield () => !p.air;
    p.face = face;
    p.start('idle');
  }
}

// ---------- Home sweet web ----------
class Web extends Game {
  static needs = ['spider'];

  static cast(p, w, page) {
    return w.has('web') || !page ? null : [p];
  }

  *play() {
    const { star: spider, w } = this;
    // The clock is in the left corner
    const right = !!this.page.clock() || Math.random() < 0.5;
    const corner = right ? w.W : 0;
    const inward = right ? -1 : 1;
    const at = (dx, dy) => () => ({ x: corner + inward * dx * w.size, y: dy * w.size });
    const up = () => spider.start('thread');
    yield* this.hurry(spider, corner + inward * 130 * w.size);
    spider.say(w, 'up we go');
    yield 0.6;
    yield* this.glide(spider, () => ({ x: spider.x, y: 120 * w.size }), 260, 'thread');
    up();
    yield* this.glide(spider, at(120, 175), 120, 'thread');
    up();
    const web = w.emit({ type: 'web', right, grow: 0, x: corner, z: 0, lane: 0, max: 100 });
    if (!web) return;
    const start = this.age;
    yield () => {
      const t = this.age - start;
      web.grow = Math.min(1, t / 6);
      // Round and round, further out each time
      const a = (Math.sin(t * 2.4) + 1) * 0.7 + 0.1;
      const r = 70 + 75 * web.grow;
      const spot = at(Math.cos(a) * r, Math.sin(a) * r + 34)();
      spider.face = spot.x > spider.x ? 1 : -1;
      spider.x += (spot.x - spider.x) * Math.min(1, this.dt * 6);
      const z = w.heightOf(spot.y, spider.lane);
      spider.z += (z - spider.z) * Math.min(1, this.dt * 6);
      return t > 6.4;
    };
    this.remark(spider, 'home sweet web', inward);
    yield 2.4;
    yield* this.glide(spider, () => ({ x: clamp(spider.x, w.minX, w.maxX), y: w.screenY(0, spider.lane) }), 200, 'thread');
  }
}

// ---------- Hanging around ----------
class Hang extends Game {
  static needs = ['sloth'];

  // Under the music player, or under the clock when that is not too far
  static cast(p, w, page) {
    if (page.player()) return Math.abs(p.x - (page.player().x + page.player().w)) < 600 ? [p] : null;
    return page.clock() && p.x < 800 ? [p] : null;
  }

  *play() {
    const { star: sloth, w, page } = this;
    const low = !!page.player();
    const body = 68 * w.size; // turned upside down, its feet are up here
    const spot = low
      ? () => page.player() && { x: page.player().x + page.player().w * 0.55, y: Math.min(w.H - 6, page.player().y + page.player().h + body) }
      : () => page.clock() && { x: page.clock().shelfLeft + (page.clock().shelfRight - page.clock().shelfLeft) * 0.6, y: page.clock().shelfBottom + body };
    sloth.say(w, 'so... tired...');
    yield 1.4;
    if (low) {
      sloth.passThrough = true; // the song trail is down there
      yield* this.glide(sloth, () => spot() && { x: page.player().x + page.player().w + 10, y: spot().y }, 60);
    } else {
      const wall = 34 * w.size;
      yield* this.glide(sloth, () => ({ x: wall, y: w.screenY(0, sloth.lane) }), 90);
      sloth.face = -1;
      yield* this.glide(sloth, () => spot() && { x: wall, y: spot().y }, 85, 'walk', -Math.PI / 2);
    }
    if (!spot()) return;
    yield* this.glide(sloth, spot, 40, 'walk', Math.PI); // hand over hand
    if (!spot()) return;
    const hang = () => {
      sloth.start('hang');
      sloth.slope = Math.PI;
    };
    hang();
    const until = this.age + rand(12, 20);
    let snore = this.age + 1.5;
    yield () => {
      if (!spot()) return true;
      if (this.age > snore) {
        snore = this.age + 1.8;
        w.emit({ type: 'text', text: 'z', color: '#dfe8ff', x: sloth.x + 20 * w.size, z: sloth.z + 10, lane: sloth.lane, vx: 9, vz: low ? 14 : -10, max: 2 });
      }
      sloth.slope = Math.PI + Math.sin(this.age * 1.4) * 0.07;
      return this.age > until;
    };
    if (low) yield* this.glide(sloth, () => ({ x: Math.max(w.minX, sloth.x), y: w.screenY(0, sloth.lane) }), 60);
    else {
      this.drop(sloth); // lets go...
      yield () => !sloth.air;
      yield 0.8;
      sloth.say(w, '...whoa'); // ...and notices
      yield 1.4;
    }
  }
}

// ---------- Recharging ----------
class PlugIn extends Game {
  static needs = ['robot'];

  static cast(p, w, page) {
    const box = page.player();
    return box && p.battery < 0.75 && Math.abs(p.x - (box.x + box.w)) < 900 ? [p] : null;
  }

  *play() {
    const { star: robot, w, page } = this;
    const box = () => page.player();
    robot.say(w, 'power?');
    yield 0.7;
    const spot = () => box() && box().x + box().w + 62 * w.size;
    yield* this.glide(robot, () => box() && { x: spot(), y: w.screenY(0, robot.lane) }, 130);
    if (!box()) return;
    robot.face = -1;
    robot.start('charge');
    robot.say(w, 'click!', '#5cf2e3');
    const from = robot.battery;
    const start = this.age;
    yield () => {
      const b = box();
      if (!b) return true;
      robot.cord = { x: b.x + b.w, y: b.y + b.h / 2 };
      robot.battery = Math.min(1, from + (this.age - start) / 8);
      return robot.battery >= 1;
    };
    robot.cord = null;
    if (box()) yield* this.act(robot, 'happy', 1.4, 'full power!', '#5cf2e3');
  }
}

// ---------- Wrong turn ----------
class WrongTurn extends Game {
  static needs = ['mole'];

  static cast(p, w, page, others) {
    const sleeper = nearest(p, others.filter(near(p, 900, (o) => o.asleep)))[0];
    return sleeper ? [p, sleeper] : null;
  }

  *play() {
    const { w, members } = this;
    const [mole, sleeper] = members;
    w.mound(mole);
    yield* this.act(mole, 'digdown', 0.8);
    mole.laneTo = sleeper.lane;
    mole.start('tunnel', { tx: sleeper.x, speed: Math.max(150, Math.abs(sleeper.x - mole.x) / 5) });
    yield () => Math.abs(mole.x - sleeper.x) < 6;
    w.dust(sleeper, 4);
    yield 0.5;
    const away = this.openSide(sleeper.x);
    sleeper.jump(away * 74 * w.size, 52);
    sleeper.say(w, '!?');
    w.mound(mole);
    yield* this.act(mole, 'digup', 0.5);
    mole.start('idle');
    yield () => !sleeper.air;
    this.lookAt(mole, sleeper);
    this.lookAt(sleeper, mole);
    yield 0.4;
    yield* this.act(mole, 'sad', 1.2, 'wrong turn!');
    if (Math.random() < 0.6) {
      this.hearts(sleeper, 2);
      yield [this.act(sleeper, 'happy', 1.2, 'haha'), this.act(mole, 'happy', 1.2)];
    } else yield* this.act(sleeper, 'hmph', 1.2, 'hmph');
  }
}

export const GAMES = { heist: Heist, seek: HideAndSeek, trampoline: Trampoline, hug: GroupHug, web: Web, hang: Hang, plug: PlugIn, wrong: WrongTurn };
