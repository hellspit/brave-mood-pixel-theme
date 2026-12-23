// A friendly battle between two teams of pets: who stands where, how every move looks, and what the
// audience thinks of it. The pets decide everything themselves; the rules are in battleRules.js.
import { Fight, TYPES, matchKey } from './battleRules.js';
import { MOVES } from './battleMoves.js';
import { Gathering, Script, SOCIAL } from './petMeetings.js';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

const CHEERS = ['yay!', 'go!', 'wow', 'hooray', 'ooh!'];

export class Battle extends Gathering {
  // pets: everybody who is out. teams: [[kind, ...], [kind, ...]]
  constructor(pets, w, teams) {
    super([...pets], w);
    this.match = matchKey(teams);
    this.fight = new Fight(teams);
    this.petOf = new Map(this.fight.fighters.map((f) => [f, pets.find((p) => p.kind === f.kind)]));
    this.fighterOf = new Map([...this.petOf].map(([f, p]) => [p, f]));
    this.shown = new Map(this.fight.fighters.map((f) => [f, f.energy])); // what the bars say: follows the picture, not the rules
    const rest = pets.filter((p) => !this.fighterOf.has(p));
    this.referee = rest.length ? pickOne(rest) : null;
    this.dizzy = new Set();
    this.turn = null; // the pet whose turn it is
    this.over = false;
    this.shake = 0; // how much the picture trembles
    this.growing = new Map();
    this.busy = new Set(); // pets the main script is moving right now
    this.tasks = new Map(); // what the others are doing: pet -> Script
    this.main = new Script(this.story());
    this.seat();
  }

  // ---------- Places ----------
  // The teams stand at both ends of the screen. The referee and the audience are in the back row
  seat() {
    const audience = this.members.filter((p) => !this.fighterOf.has(p) && p !== this.referee).sort((a, b) => a.x - b.x);
    this.seats = new Map(audience.map((p, i) => [p, { left: i < Math.ceil(audience.length / 2), i: i < Math.ceil(audience.length / 2) ? i : audience.length - 1 - i, n: Math.ceil(audience.length / 2) }]));
  }

  get layout() {
    const { minX, maxX, size } = this.w;
    const width = maxX - minX;
    const step = clamp(width * 0.09, 30, 130 * size);
    return { mid: (minX + maxX) / 2, gap: width * 0.33, step };
  }

  spot(p) {
    const { minX, maxX } = this.w;
    const { mid, gap, step } = this.layout;
    const f = this.fighterOf.get(p);
    if (f) {
      const place = this.fight.fighters.filter((o) => o.side === f.side).indexOf(f);
      const dir = f.side ? 1 : -1;
      return { x: clamp(mid + dir * (gap + place * step), minX, maxX), lane: place ? 24 : 8, face: -dir };
    }
    if (p === this.referee) return { x: mid, lane: 62, face: 1 };
    const seat = this.seats.get(p);
    if (!seat) return { x: p.x, lane: p.home, face: p.face };
    const off = 70 * this.w.size + (seat.i + 0.5) * ((gap + step - 70 * this.w.size) / Math.max(1, seat.n));
    return { x: clamp(mid + (seat.left ? -off : off), minX, maxX), lane: 54 + (seat.i % 3) * 12, face: seat.left ? 1 : -1 };
  }

  level(p) {
    return p.flies ? (p.kind === 'ghost' ? 8 : 26) : 0;
  }

  // Options for an action on the spot
  stay(p) {
    return p.flies ? { tx: p.x, tz: this.level(p) } : {};
  }

  face(p, other) {
    if (Math.abs(other.x - p.x) > 2) p.face = other.x > p.x ? 1 : -1;
  }

  settled(p) {
    return Math.abs(p.x - this.spot(p).x) < 14;
  }

  // ---------- Stage directions ----------
  *arc(p, x, z, height, dur, act = 'jump') {
    const from = { x: p.x, z: p.z };
    const start = this.age;
    p.start(act);
    p.vx = 0;
    p.air = false;
    if (Math.abs(x - p.x) > 4) p.face = x > p.x ? 1 : -1;
    yield () => {
      const k = Math.min(1, (this.age - start) / dur);
      p.x = from.x + (x - from.x) * k;
      p.z = from.z + (z - from.z) * k + 4 * height * k * (1 - k);
      p.gait += 0.45;
      return k === 1;
    };
  }

  // A pet sent back a bit by a hit, and up in the air
  *shove(p, far, height = 24) {
    const { minX, maxX, size } = this.w;
    const dir = p.x < this.layout.mid ? -1 : 1;
    yield* this.arc(p, clamp(p.x + dir * far * size, minX - 20, maxX + 20), this.level(p), height * size, 0.4, 'sad');
  }

  // Round and round
  *spin(p, dur) {
    const start = this.age;
    let last = start;
    yield () => {
      if (this.age - last > 0.07) {
        last = this.age;
        p.face = -p.face;
      }
      return this.age - start >= dur;
    };
  }

  // On a rope from the top of the screen into t, and on to the ground next to it
  *swing(p, t, dur, rope, contact) {
    const from = { x: p.x, z: p.z };
    const x = t.x;
    this.fx('rope', { x: (from.x + x) / 2, pet: p, ...rope }, dur);
    p.start('jump');
    this.face(p, t);
    const start = this.age;
    yield () => {
      const k = Math.min(1, (this.age - start) / dur);
      const a = (1 - Math.cos(Math.PI * k)) / 2;
      p.x = from.x + (x - from.x) * a;
      p.z = from.z + (t.z + 16 - from.z) * a + this.top * 0.3 * (2 * a - 1) ** 2 * Math.sin(Math.min(1, k * 3) * Math.PI * 0.5) * (k < 0.85 ? 1 : (1 - k) / 0.15);
      return k === 1;
    };
    contact();
    yield* this.shove(t, 70, 40);
  }

  // Does something once, as soon as it is true
  *when(ready, then) {
    const start = this.age;
    yield () => ready() || this.age - start > 2;
    then();
  }

  // Changes the size of a pet
  grow(p, to, dur) {
    this.growing.set(p, { from: p.grow || 1, to, start: this.age, dur });
  }

  // How high the top of the screen is, from the floor
  get top() {
    return this.w.heightOf(0, 0);
  }

  // An effect from battleFx.js, in front of the pets or behind them
  fx(name, options, dur) {
    this.w.emit({ type: 'fx', fx: name, lane: 0, max: dur, ...options });
  }

  back(name, options, dur) {
    this.fx(name, { ...options, back: true }, dur);
  }

  // Up in the air above a pet and its energy bar
  shout(p, text, color, high = 0) {
    this.w.emit({ type: 'text', text, color, x: p.x, z: p.z + (106 + high) * this.w.size, lane: p.lane, vz: 22, max: 1.3 });
  }

  // One hit arrives
  land(from, hit) {
    const p = this.petOf.get(hit.target);
    if (hit.miss) {
      this.shout(p, 'missed!', '#dfe8ff');
      return;
    }
    this.shown.set(hit.target, Math.max(0, this.shown.get(hit.target) - hit.amount));
    this.shout(p, `-${hit.amount}`, hit.lucky ? '#ffd166' : '#ffffff');
    if (hit.lucky) this.shout(p, 'lucky!', '#ffd166', 16);
    else if (hit.how > 1) this.shout(p, 'strong!', TYPES[from.type].color, 16);
    p.alpha = Math.min(p.alpha, 0.35); // blinks
    this.fx('burst', { x: p.x, z: p.z + 24 * this.w.size, r: 26 + hit.amount * 0.9, color: TYPES[from.type].color }, 0.35);
    if (hit.held) this.shout(p, 'stuck!', '#c9c2ff', 30);
    else if (hit.dim) this.shout(p, "can't see!", '#c9c2ff', 30);
    else if (hit.weak) this.shout(p, 'uh-oh', '#c9c2ff', 30);
    if (hit.amount >= 24) this.cheer(2);
  }

  cheer(n) {
    const crowd = this.members.filter((p) => this.seats.has(p) && !this.tasks.has(p) && !p.air && this.settled(p));
    for (let i = 0; i < n && crowd.length; i++) {
      const [p] = crowd.splice(Math.floor(Math.random() * crowd.length), 1);
      this.tasks.set(p, new Script(this.hooray(p)));
    }
  }

  *hooray(p) {
    yield rand(0, 0.4);
    p.say(this.w, pickOne(CHEERS));
    yield* this.bounce(p, 16);
  }

  // Everybody who isn't needed right now goes to its place and stays there
  *goTo(p) {
    const { x } = this.spot(p);
    const start = this.age;
    const { run, runAct = 'run' } = SOCIAL[p.kind];
    yield* this.travel(p, x, Math.max(run, 170, Math.abs(x - p.x) / 4), runAct, () => this.age - start > 6);
    p.face = this.spot(p).face;
  }

  tend() {
    this.members.forEach((p) => {
      if (this.busy.has(p) || p.air) return;
      const task = this.tasks.get(p);
      if (task) return;
      const spot = this.spot(p);
      p.laneTo = spot.lane;
      if (this.dizzy.has(p)) return;
      if (!this.settled(p)) this.tasks.set(p, new Script(this.goTo(p)));
      else {
        p.face = spot.face;
        if (p.act !== 'idle' && p.act !== 'hover') p.start(p.flies ? 'hover' : 'idle', this.stay(p));
      }
    });
  }

  step(dt) {
    this.age += dt;
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.growing.forEach((g, p) => {
      const k = Math.min(1, (this.age - g.start) / g.dur);
      p.grow = g.from + (g.to - g.from) * k;
      if (k === 1) this.growing.delete(p);
    });
    this.tasks.forEach((s, p) => {
      if (this.busy.has(p)) this.tasks.delete(p);
      else {
        s.step(dt);
        if (s.done) this.tasks.delete(p);
      }
    });
    this.main.step(dt);
    if (!this.main.done) this.tend();
    return !this.main.done;
  }

  // ---------- The story ----------
  *story() {
    const { fight } = this;
    const fighters = [...this.petOf.values()];
    const ref = () => (this.members.includes(this.referee) ? this.referee : null);
    const start = this.age;
    yield () => (fighters.every((p) => !p.air && this.settled(p) && !this.tasks.has(p)) && this.age > 1) || this.age - start > 8;
    fighters.forEach((p) => {
      p.x = this.spot(p).x; // the slowest ones are allowed to cheat
    });
    if (ref()) ref().say(this.w, 'ready?');
    yield 0.9;
    if (ref()) ref().say(this.w, 'go!', '#ffd166');
    this.cheer(2);
    yield 0.7;

    for (let next = fight.next(); next; next = fight.next()) {
      const { fighter: f, skip } = next;
      const p = this.petOf.get(f);
      this.turn = p;
      if (skip) {
        p.say(this.w, f.kind === 'robot' ? 'recharging' : '...');
        yield 1.2;
        continue;
      }
      yield* this.perform(f, fight.choose(f));
      yield 0.45;
    }
    this.turn = null;
    yield* this.finale();
  }

  *perform(f, { move, target }) {
    const p = this.petOf.get(f);
    const done = this.fight.play(f, move, target);
    this.shout(p, `${f.moves[done.move].name}!`, TYPES[f.type].color, 16);
    this.busy.add(p);
    this.tasks.delete(p);
    p.start(p.flies ? 'hover' : 'idle', this.stay(p));
    const targets = done.hits.map((h) => this.petOf.get(h.target));
    if (targets.length) this.face(p, targets[0]);
    yield 0.6; // time to read it
    targets.forEach((t) => {
      this.busy.add(t); // the move may throw them about
      this.tasks.delete(t);
    });
    const left = new Set(done.hits);
    const strike = (i) => {
      const hit = done.hits[i];
      if (!hit || !left.delete(hit)) return;
      this.land(f, hit);
    };
    yield* MOVES[f.kind][done.move === 'special' ? 1 : 0](this, p, targets, strike);
    left.forEach((hit) => this.land(f, hit));
    if (done.healed) {
      this.shown.set(f, Math.min(f.max, this.shown.get(f) + done.healed));
      this.shout(p, `+${done.healed}`, '#7be36b');
    }
    this.fight.fighters.forEach((o) => this.shown.set(o, o.energy));
    // Everybody back to their places
    p.carry = null;
    this.grow(p, 1, 0.15);
    const moved = [...new Set([p, ...targets])];
    yield moved.map((o) => this.comeBack(o));
    moved.forEach((o) => this.busy.delete(o));
    done.hits.filter((h) => h.out).forEach((h) => this.knockOut(h.target));
  }

  *comeBack(p) {
    const { x, face } = this.spot(p);
    const far = Math.abs(x - p.x);
    if (far > 4 || Math.abs(p.z - this.level(p)) > 4) yield* this.arc(p, x, this.level(p), Math.min(90, 14 + far * 0.1), 0.3 + far / 3200, p.kind === 'crow' || p.kind === 'pigeon' || p.kind === 'woodpecker' ? 'wing' : 'jump');
    p.start(p.flies ? 'hover' : 'idle', this.stay(p));
    p.face = face;
  }

  // Out of energy: sits down and sees stars
  knockOut(f) {
    const p = this.petOf.get(f);
    this.tasks.delete(p);
    this.dizzy.add(p);
    p.start('sad', p.flies ? { tx: p.x, tz: p.kind === 'ghost' ? 8 : 0 } : {});
    p.say(this.w, 'ow...');
    this.cheer(3);
  }

  *finale() {
    const { fight, w } = this;
    const { winner } = fight;
    this.over = true;
    const team = (side) => fight.fighters.filter((f) => f.side === side).map((f) => this.petOf.get(f));
    const winners = team(winner);
    const losers = team(1 - winner);
    this.winner = winner;
    winners.forEach((p) => {
      this.busy.add(p);
      this.tasks.delete(p);
      this.dizzy.delete(p);
      if (p.act === 'sad') p.start(p.flies ? 'hover' : 'idle', this.stay(p));
      w.confetti(p, 14);
    });
    if (winners.length > 1) w.friends.add(winners[0].kind, winners[1].kind, 1);
    winners[0].say(w, 'we did it!', '#ffd166');
    this.cheer(6);
    yield winners.map((p) => this.bounce(p, 30));
    winners.forEach((p) => p.start('happy', this.stay(p)));
    yield 0.4;
    w.snap('Battle champions', winners);
    yield 0.9;
    // No hard feelings
    this.dizzy.clear();
    [...winners, ...losers].forEach((p) => {
      this.busy.add(p);
      this.tasks.delete(p);
    });
    const { mid } = this.layout;
    const step = 80 * w.size;
    yield winners.flatMap((p, i) => [this.meet(p, mid + (winner ? 1 : -1) * (32 * w.size + i * step)), this.meet(losers[i], mid + (winner ? -1 : 1) * (32 * w.size + i * step))]);
    winners.forEach((p, i) => {
      this.face(p, losers[0]);
      this.face(losers[i], winners[0]);
      p.start('happy', this.stay(p));
      losers[i].start('happy', this.stay(losers[i]));
      this.hearts(p, 2);
      this.hearts(losers[i], 2);
    });
    losers[0].say(w, 'good game!');
    yield 2;
  }

  *meet(p, x) {
    yield* this.arc(p, x, this.level(p), 16, 0.7, 'walk');
    p.start(p.flies ? 'hover' : 'idle', this.stay(p));
  }

  // ---------- Coming and going ----------
  join(p) {
    p.meeting = this;
    this.members.push(p);
    this.seat();
  }

  release(p) {
    p.grow = 1;
    super.release(p);
  }

  leave(p) {
    this.members = this.members.filter((o) => o !== p);
    this.tasks.delete(p);
    this.seats.delete(p);
    this.release(p);
  }

  end() {
    super.end();
    this.tasks.clear();
    this.over = true;
  }
}
