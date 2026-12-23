// The rules of a pet battle: who is good at what, whose turn it is, and how the pets choose by
// themselves. Nothing is drawn here (see petBattle.js), so thousands of battles can be tested in a second.

export const TYPES = {
  water: { beats: 'fire', color: '#5cc8f2' },
  fire: { beats: 'nature', color: '#ff8a4c' },
  nature: { beats: 'water', color: '#7be36b' },
  plain: { beats: null, color: '#d9d2c5' }
};

const RECHARGE = 2; // turns before a special works again
const SPREAD = 0.22; // hits are up to this much stronger or weaker
const LUCKY = 0.08; // chance of a double hit
const TIRED_AFTER = 9; // rounds; from then on every hit counts for more, so that a battle always ends
const LONGER = { 1: 2.1, 2: 1.2 }; // energy by team size: both kinds of battle take about as long

// power: compared with a normal hit. Extras:
//   all      hits every rival            times    hits this often
//   hold     the rival misses a turn     dim      the rival misses more often for 2 turns
//   weaken   the rival hits softer for 2 turns    lucky    chance of a double hit
//   heal     share of its own energy it gets back  drain   share of the hit it keeps as energy
//   guard    takes half until its next turn        dodge   harder to hit until its next turn
//   rests    misses its own next turn
const pet = (type, energy, power, speed, hit, special, extra) => ({ type, energy, power, speed, moves: { hit: { name: hit, power: 1 }, special: { name: special, ...extra } } });

export const FIGHTERS = {
  cat: pet('plain', 93, 20, 9, 'Scratch', 'Midnight pounce', { power: 1.25, lucky: 0.4 }),
  dog: pet('plain', 95, 19, 8, 'Bone throw', 'Big bark', { power: 1.1, weaken: true }),
  dino: pet('fire', 101, 20, 4, 'Tail swipe', 'Earthquake', { power: 1.2, all: true }),
  bunny: pet('nature', 94, 19, 10, 'Kick', 'Carrot break', { power: 0, heal: 0.34 }),
  fox: pet('fire', 89, 20, 9, 'Fire dash', 'Surprise dive', { power: 1.6 }),
  panda: pet('nature', 106, 19, 4, 'Bamboo throw', 'Big roll', { power: 1.6 }),
  penguin: pet('water', 111, 19, 5, 'Snowball', 'Belly slide', { power: 1.2, all: true }),
  duck: pet('water', 101, 19, 7, 'Bubbles', 'Big splash', { power: 1.15, dim: true }),
  frog: pet('water', 94, 19, 8, 'Leap', 'Tongue grab', { power: 0.8, hold: true }),
  turtle: pet('water', 107, 18, 1, 'Shell spin', 'Shell guard', { power: 0, heal: 0.26, guard: true }),
  dragon: pet('fire', 96, 20, 6, 'Fireball', 'Fire breath', { power: 1.6 }),
  ghost: pet('plain', 92, 19, 7, 'Cold touch', 'Boo!', { power: 0.8, hold: true }),
  octopus: pet('water', 103, 19, 6, 'Arm slap', 'Ink cloud', { power: 1.15, dim: true }),
  raccoon: pet('plain', 106, 19, 8, 'Can throw', 'Snack theft', { power: 1.1, drain: 0.6 }),
  sloth: pet('nature', 105, 19, 1, 'Slow swing', 'Power nap', { power: 0, heal: 0.36 }),
  spider: pet('plain', 88, 19, 9, 'Flying kick', 'Web trap', { power: 0.8, hold: true }),
  mole: pet('nature', 102, 20, 3, 'Dirt throw', 'Molehill', { power: 1.6 }),
  robot: pet('fire', 109, 19, 5, 'Laser', 'Overcharge', { power: 2.4, rests: true }),
  chameleon: pet('nature', 108, 19, 6, 'Paint splat', 'Now you see me', { power: 1, dodge: true }),
  slime: pet('nature', 109, 19, 3, 'Splat', 'Two of me', { power: 0.8, times: 2 }),
  crow: pet('plain', 100, 19, 8, 'Swoop', 'Shiny storm', { power: 0.54, times: 3 }),
  woodpecker: pet('plain', 99, 19, 8, 'Drill', 'Drum roll', { power: 0.41, times: 4 }),
  pigeon: pet('plain', 105, 19, 7, 'Wing gust', 'Call the flock', { power: 1.15, all: true }),
  eagle: pet('plain', 98, 20, 8, 'Talons', 'Sky dive', { power: 1.55 })
};

const sum = (list) => list.reduce((a, b) => a + b, 0);

// How well one type does against another
export const effect = (from, to) => (TYPES[from].beats === to ? 1.3 : TYPES[to].beats === from ? 0.8 : 1);

// The same two teams give the same text, whichever side they are on
export const matchKey = (teams) => teams.map((t) => [...t].sort().join('+')).sort().join(' vs ');

// Draws two teams. `last` is the match before this one, which should not come straight back
export function drawTeams(kinds, last = null, random = Math.random) {
  if (kinds.length < 2) return null;
  const size = kinds.length >= 4 ? 2 : 1;
  let teams = null;
  for (let i = 0; i < 40; i++) {
    const pool = [...kinds];
    const pick = () => pool.splice(Math.floor(random() * pool.length), 1)[0];
    teams = [Array.from({ length: size }, pick), Array.from({ length: size }, pick)];
    if (matchKey(teams) !== last) break;
  }
  return teams;
}

export class Fight {
  // teams: [[kind, ...], [kind, ...]]
  constructor(teams, random = Math.random) {
    this.random = random;
    this.round = 0;
    this.queue = [];
    this.fighters = teams.flatMap((team, side) =>
      team.map((kind) => {
        const f = FIGHTERS[kind];
        const max = Math.round(f.energy * LONGER[team.length]);
        // wait: turns until the special works. The rest counts down in its own turns
        return { kind, side, type: f.type, power: f.power, speed: f.speed, moves: f.moves, max, energy: max, wait: 1, held: false, wasHeld: false, dim: 0, weak: 0, guard: false, dodge: false };
      })
    );
  }

  alive(side) {
    return this.fighters.filter((f) => f.side === side && f.energy > 0);
  }

  rivals(f) {
    return this.alive(1 - f.side);
  }

  // 0 or 1, or null while it is going on
  get winner() {
    if (!this.alive(1).length) return 0;
    if (!this.alive(0).length) return 1;
    return null;
  }

  // Whose turn is it? { fighter, skip } or null when the battle is over
  next() {
    if (this.winner !== null) return null;
    this.queue = this.queue.filter((f) => f.energy > 0);
    if (!this.queue.length) {
      this.round++;
      // The fastest first, though not always
      this.queue = this.fighters.filter((f) => f.energy > 0).map((f) => [f, f.speed + this.random() * 5]).sort((a, b) => b[1] - a[1]).map(([f]) => f);
    }
    const f = this.queue.shift();
    f.guard = false;
    f.dodge = false;
    f.wasHeld = f.held;
    if (f.held) {
      f.held = false;
      return { fighter: f, skip: true };
    }
    if (f.wait > 0) f.wait--;
    return { fighter: f, skip: false };
  }

  can(f, move) {
    return move === 'hit' || (move === 'special' && f.wait === 0);
  }

  // Returns what happened: { move, hits: [{ target, amount, miss, lucky, how, out, held, dim, weak }], healed, ... }
  play(f, move, target = null) {
    if (!this.can(f, move)) move = 'hit';
    const m = f.moves[move];
    const rivals = this.rivals(f);
    const aim = rivals.includes(target) ? target : rivals[0];
    const targets = m.power > 0 ? (m.all ? rivals : Array(m.times || 1).fill(aim)) : [];
    const done = { fighter: f, move, hits: [], healed: 0, guard: !!m.guard, dodge: !!m.dodge, rests: !!m.rests };
    // Two rivals at once: each of them gets a little less, one alone gets it all
    const share = m.all ? (rivals.length > 1 ? 0.72 : 1.25) : 1;
    targets.forEach((t) => {
      if (t.energy <= 0) return;
      if (this.random() < 0.06 + (f.dim ? 0.3 : 0) + (t.dodge ? 0.4 : 0)) {
        done.hits.push({ target: t, miss: true, amount: 0 });
        return;
      }
      const how = effect(f.type, t.type);
      const lucky = this.random() < (m.lucky ?? LUCKY);
      const tired = 1 + Math.max(0, this.round - TIRED_AFTER) * 0.2;
      const raw = f.power * m.power * share * how * (1 - SPREAD + this.random() * SPREAD * 2) * (lucky ? 2 : 1) * tired * (f.weak ? 0.65 : 1) * (t.guard ? 0.5 : 1);
      const amount = Math.min(t.energy, Math.max(1, Math.round(raw)));
      t.energy -= amount;
      const hit = { target: t, miss: false, amount, lucky, how, out: t.energy <= 0 };
      if (!hit.out) {
        // Nobody misses two turns in a row
        if (m.hold && !t.wasHeld && !t.held) hit.held = t.held = true;
        if (m.dim) hit.dim = t.dim = 2;
        if (m.weaken) hit.weak = t.weak = 2;
      }
      done.hits.push(hit);
    });
    if (f.dim) f.dim--;
    if (f.weak) f.weak--;
    const back = (m.heal ? f.max * m.heal : 0) + (m.drain ? sum(done.hits.map((h) => h.amount)) * m.drain : 0);
    // Too late in the battle for a long rest
    const fresh = this.round > TIRED_AFTER ? 0.4 : 1;
    done.healed = Math.min(f.max - f.energy, Math.round(back * fresh));
    f.energy += done.healed;
    f.guard = done.guard;
    f.dodge = done.dodge;
    if (m.rests) f.held = true;
    if (move === 'special') f.wait = RECHARGE + 1; // counted down at the start of its turns
    return done;
  }

  // What a pet does: usually something sensible, never quite the same
  choose(f) {
    const options = [];
    ['hit', 'special'].forEach((move) => {
      if (!this.can(f, move)) return;
      const m = f.moves[move];
      const luck = () => 0.65 + this.random() * 0.7;
      if (!m.power) {
        const missing = f.max - f.energy;
        options.push({ move, target: null, score: Math.min(missing, f.max * m.heal) * 1.15 * luck() });
        return;
      }
      const worth = (t) => Math.min(t.energy * 1.15, f.power * m.power * (m.times || 1) * effect(f.type, t.type) * (1 + (m.lucky || 0))) * (t.energy <= f.power ? 1.35 : 1) + (m.hold && !t.wasHeld ? 11 : 0) + (m.dim || m.weaken || m.dodge ? 5 : 0);
      const rivals = this.rivals(f);
      if (m.all) options.push({ move, target: null, score: sum(rivals.map(worth)) * (rivals.length > 1 ? 0.72 : 1.25) * luck() });
      else rivals.forEach((t) => options.push({ move, target: t, score: worth(t) * luck() }));
    });
    return options.sort((a, b) => b.score - a.score)[0];
  }
}
