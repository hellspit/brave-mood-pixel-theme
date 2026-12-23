// How each pet dances. Every pet has one signature move; the music's style sets the tempo, how big the
// move is, and adds something of its own (headbanging, swaying...). Everything follows one shared beat,
// so pets are in time with each other.

// bpm: shared tempo · size: how big the moves are · eye: expression · notes: beats between music notes
export const STYLES = {
  party: { label: 'Party', bpm: 120, size: 1, eye: 'happy', notes: 2 },
  groove: { label: 'Groove', bpm: 92, size: 0.85, eye: 'happy', notes: 2 },
  smooth: { label: 'Smooth', bpm: 76, size: 0.6, eye: 'closed', notes: 3 },
  rock: { label: 'Rock', bpm: 132, size: 1, eye: 'open', notes: 2 },
  calm: { label: 'Calm', bpm: 60, size: 0.4, eye: 'closed', notes: 4 }
};

const { PI, sin, cos, abs, floor, max } = Math;
const swing = (b) => sin(PI * b); // one way on this beat, the other way on the next
const bounce = (b) => abs(sin(PI * b)); // up between beats, down on the beat
const glide = (k) => (1 - cos(PI * Math.min(1, max(0, k)))) / 2; // 0 to 1, soft at both ends
const FULL_ROLL = (2 * PI) / 0.55; // gait that turns the rolling panda exactly once

// A move is a pure function of the beat `b` and its size `a`. It may return:
//   act, gait, air, mouth, puff, wag  what the drawing should show
//   nod                 head down by this many pet pixels
//   go                  real steps sideways, in px from where the dance started
//   dx, rise, lean      small visual offsets (px, px, radians): shadows and clicks follow them
//   face                1 or -1: turn right or left
//   alpha, stomp, fire  fading, dust on every beat, breathing fire
const SIGNATURE = {
  // Sways along with its tail
  cat: (b, a) => ({ act: b % 8 < 4 ? 'idle' : 'sit', wag: swing(b) * 7 * a, dx: swing(b) * 3 * a, lean: swing(b) * 0.08 * a, nod: bounce(b) * a }),

  // Spins after its own tail, then sits down bouncing
  dog: (b, a) =>
    b % 8 < 4
      ? { act: 'run', gait: b * PI * 2, face: floor(b * 2) % 2 ? -1 : 1, go: sin(PI * b * 2) * 9 * a, rise: bounce(b * 2) * 3 * a, mouth: 1 }
      : { act: 'happy', rise: bounce(b) * 9 * a, lean: swing(b) * 0.05 * a, mouth: 1 },

  // Stomps, head going up and down
  dino: (b, a) => ({ act: 'walk', gait: b * PI, stomp: true, nod: (1 - bounce(b)) * 3 * a, lean: swing(b) * 0.07 * a, mouth: b % 8 >= 7 ? 1 : 0 }),

  // Hops from side to side, landing on the beat
  bunny: (b, a) => ({ act: 'idle', go: -cos(PI * b) * 20 * a, rise: bounce(b) * 17 * a, air: bounce(b) * a > 0.35, face: floor(b) % 2 ? -1 : 1 }),

  // Quick little steps one way, then the other
  fox: (b, a) => ({ act: 'run', gait: b * PI * 2, go: -cos((PI * b) / 2) * 24 * a, rise: bounce(b * 2) * 4 * a, face: b % 4 < 2 ? 1 : -1 }),

  // Rolls over once, sits up, rolls back
  panda: (b, a) => {
    const c = b % 8;
    const there = c < 4 ? glide(c / 3) : 1 - glide((c - 4) / 3);
    const go = (there - 0.5) * 2 * (18 + 14 * a);
    return c % 4 < 3 ? { act: 'roll', gait: there * FULL_ROLL, go, face: 1 } : { act: 'happy', go, face: 1, nod: bounce(b) * 2 };
  },

  // Waddles, then flaps on the spot
  penguin: (b, a) => ({ act: b % 4 < 2 ? 'walk' : 'flap', gait: b * PI, go: -cos((PI * b) / 2) * 11 * a, lean: swing(b) * 0.09 * a, rise: b % 4 < 2 ? 0 : bounce(b) * 5 * a, nod: 0 }),

  // Wiggles its tail twice as fast as everyone else
  duck: (b, a) => ({ act: b % 4 < 3 ? 'idle' : 'flap', lean: swing(b * 2) * 0.16 * a, dx: swing(b * 2) * 3 * a, nod: bounce(b) * 2 * a, mouth: b % 8 >= 7 ? 1 : 0 }),

  // Bounces, puffing out its throat in between
  frog: (b, a) => (b % 2 < 1 ? { act: 'idle', rise: bounce(b) * 20 * a, air: bounce(b) * a > 0.3 } : { act: 'idle', puff: bounce(b) * 3.2, lean: swing(b) * 0.03 }),

  // Nods along, always half a beat late
  turtle: (b, a) => ({ act: 'look', nod: bounce(b - 0.5) * (2 + 3 * a), lean: swing(b / 2 - 0.25) * 0.05 * a }),

  // Flies a loop, then puffs some fire
  dragon: (b, a) => {
    const c = b % 8;
    if (c < 4) {
      const turn = glide(c / 4) * 2 * PI;
      const r = 14 + 14 * a;
      return { act: 'run', go: sin(turn) * r, rise: (1 - cos(turn)) * r, lean: -turn, face: 1 };
    }
    return { act: 'idle', rise: bounce(b) * 5 * a, lean: swing(b) * 0.1 * a, fire: c >= 6.6 && c < 7.2 + a * 0.3, mouth: c >= 6.5 ? 1 : 0, face: 1 };
  },

  // Swirls round, fading out and in again
  ghost: (b, a) => ({ act: 'idle', go: sin((PI * b) / 2) * 18 * a, rise: (1 - cos((PI * b) / 2)) * 9 * a, lean: sin((PI * b) / 2) * 0.24 * a, alpha: 0.6 + 0.3 * cos((PI * b) / 4) }),

  // A one-pet band: drums and maracas at the same time
  octopus: (b, a) => ({ act: 'idle', band: b * 2 + 0.01, rise: bounce(b) * 4 * a, lean: swing(b) * 0.09 * a }),

  // Tiptoes to one side, looks around innocently, tiptoes back
  raccoon: (b, a) => {
    const c = b % 8;
    const there = c < 4 ? glide(c / 3) : 1 - glide((c - 4) / 3);
    const go = (there - 0.5) * 44 * a;
    return c % 4 < 3 ? { act: 'stalk', gait: b * PI, go, face: c < 4 ? 1 : -1 } : { act: 'sit', go, face: floor(b * 2) % 2 ? -1 : 1 };
  },

  // The same dance as everybody else, four times slower
  sloth: (b, a) => ({ act: 'idle', lean: sin((PI * b) / 4) * 0.16 * a, dx: sin((PI * b) / 4) * 5 * a, nod: bounce(b / 4) * 3 * a }),

  // Tap dance: with eight legs that is a lot of tapping
  spider: (b, a) => ({ act: 'walk', gait: b * PI * 2, go: -cos((PI * b) / 2) * 16 * a, rise: bounce(b * 2) * 5 * a }),

  // In and out of its hole
  mole: (b, a) => ({ act: 'happy', sink: b % 4 < 2 ? 0 : bounce(b) * 0.8, rise: b % 4 < 2 ? bounce(b) * 7 * a : 0, face: floor(b / 2) % 2 ? -1 : 1 }),

  // The robot, of course: everything in steps
  robot: (b, a) => {
    const i = floor(b * 2) % 4;
    return { act: 'idle', arm: [-1, 0, 1, 0][i], lean: [-0.12, 0, 0.12, 0][floor(b) % 4] * a, dx: [-3, 0, 3, 0][floor(b) % 4] * a, nod: (i % 2) * 2 * a, eye: 'open' };
  },

  // A new colour on every beat
  chameleon: (b, a) => ({ act: 'idle', color: DISCO[floor(b) % DISCO.length], lean: swing(b) * 0.09 * a, rise: bounce(b) * 5 * a, nod: bounce(b) * 2 * a }),

  // Sidesteps, wings out on the last beat
  crow: (b, a) => ({ act: b % 4 < 3 ? 'walk' : 'flap', gait: b * PI, go: -cos((PI * b) / 2) * 16 * a, nod: bounce(b) * 2.4 * a, mouth: b % 8 >= 7 ? 1 : 0 }),

  // Headbanging comes naturally
  woodpecker: (b, a) => ({ act: 'idle', knock: bounce(b * 2) * a, nod: bounce(b * 2) * 3 * a, lean: swing(b) * 0.06 * a }),

  // Struts there and back, neck first
  pigeon: (b, a) => ({ act: 'walk', gait: b * PI, go: sin((PI * b) / 4) * 26 * a, face: b % 8 < 2 || b % 8 >= 6 ? 1 : -1, nod: bounce(b) * a }),

  // Wide, slow circles
  eagle: (b, a) => ({ act: 'run', low: false, go: sin((PI * b) / 4) * 30 * a, rise: (1 - cos((PI * b) / 2)) * 10 * a, lean: -sin((PI * b) / 4) * 0.22 * a, face: b % 8 < 2 || b % 8 >= 6 ? 1 : -1 }),

  // Squash and stretch
  slime: (b, a) => ({ act: 'idle', squash: cos(2 * PI * b) * 0.26 * a, rise: bounce(b) * 13 * a })
};

const DISCO = ['#ff6b8a', '#ffb02e', '#62c46c', '#4cc9f0', '#b07cf2'];

// The step everyone does together in a dance party: to one side, hop, to the other side, hop
const together = (b, a) => ({ act: 'idle', go: -cos((PI * b) / 2) * 13 * a, rise: bounce(b) * 9 * a, lean: swing(b / 2) * 0.06 * a, nod: bounce(b) * a });

const RESTING = { cat: 'sit', dog: 'sit', fox: 'sit', panda: 'sit', turtle: 'look', raccoon: 'sit' };

// routine: 'signature' (the pet's own move) or 'together' (the shared party step)
export function danceMove(kind, beat, { style, energy }, routine = 'signature') {
  const s = STYLES[style] || STYLES.party;
  const a = s.size * (0.65 + 0.35 * energy);
  const base = { act: 'idle', gait: 0, go: 0, dx: 0, rise: 0, lean: 0, nod: 0, mouth: 0, air: false, eye: s.eye };
  // Calm music: sit and sway gently, all in the same direction
  if (style === 'calm') return { ...base, act: RESTING[kind] || 'idle', lean: swing(beat / 2) * 0.07, dx: swing(beat / 2) * 2, nod: bounce(beat / 2), wag: swing(beat / 2) * 3 };

  const m = { ...base, ...(routine === 'together' ? together : SIGNATURE[kind])(beat, a) };
  const busy = m.act === 'roll' || abs(m.lean) > 0.5; // upside down: no extras on top
  if (busy) return m;
  if (style === 'smooth') m.lean += swing(beat / 2) * 0.06;
  else if (style === 'groove') m.nod += bounce(beat) * 2 * a; // bobbing its head
  else if (style === 'rock') {
    const hit = max(0, cos(2 * PI * beat)); // strongest right on the beat
    m.nod += hit * 4.5 * a;
    m.lean += hit * 0.07 * a;
    if (floor(beat) % 4 === 3) m.rise += bounce(beat) * 15 * a;
  }
  return m;
}
