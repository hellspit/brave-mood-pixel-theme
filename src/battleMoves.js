// What the moves of a pet battle look like: [normal, special] for every pet. Each gets the battle b, the
// pet p, its targets and strike(i), which lands hit number i. They may use the whole screen, and all of
// them are over within a few seconds. The effects are in battleFx.js
const mid = (b, p) => ({ x: p.x, z: p.z + 24 * b.w.size });
const mouth = (b, p) => ({ x: p.x + p.face * 26 * b.w.size, z: p.z + 32 * b.w.size });
const side = (p, t) => (p.x < t.x ? -1 : 1); // on which side of t is p?
const near = (b, p, t) => t.x + side(p, t) * 58 * b.w.size;
const beyond = (b, p, t, far = 130) => Math.max(20, Math.min(b.w.W - 20, t.x - side(p, t) * far * b.w.size));

const RAINBOW = ['#ff5fa2', '#ffb02e', '#ffe066', '#7be36b', '#5cc8f2', '#b07cf2'];
const DIRT = ['#6b4a33', '#7d583d', '#94694a'];
const FIRE = ['#f2542d', '#ffb02e', '#fff3b0'];
const SMOKE = ['#e8ecf4', '#b9c0d0', '#cfd5e2'];
const INK = ['#2a1b3d', '#3a2754', '#1d1230'];

// Throws something at t; it lands when this is over
function* toss(b, p, t, options, dur = 0.55) {
  const from = mouth(b, p);
  const to = mid(b, t);
  b.fx('toss', { x: from.x, z: from.z, x2: to.x, z2: to.z, ...options }, dur);
  yield dur;
}

function dash(b, p, x, color) {
  const { z } = mid(b, p);
  b.fx('streak', { x: p.x, z, x2: x, z2: z, color }, 0.5);
}

export const MOVES = {
  cat: [
    function* (b, p, [t], strike) {
      dash(b, p, near(b, p, t));
      yield* b.arc(p, near(b, p, t), 0, 6, 0.3, 'run');
      p.start('swat');
      b.fx('slash', mid(b, t), 0.45);
      strike(0);
      yield 0.45;
    },
    function* (b, p, [t], strike) {
      b.back('dim', {}, 2);
      b.back('moon', { x: b.w.W / 2, z: b.top * 0.72 }, 2);
      yield* b.act(p, 'stalk', 0.5);
      yield* b.arc(p, t.x, t.z + 30 * b.w.size, b.top * 0.62, 0.75);
      b.fx('slash', { ...mid(b, t), r: 90, color: '#fff3c4' }, 0.6);
      b.fx('slash', { ...mid(b, t), r: 90, flip: true, color: '#fff3c4' }, 0.7);
      strike(0);
      yield* b.arc(p, near(b, p, t), 0, 50, 0.35);
    }
  ],
  dog: [
    function* (b, p, [t], strike) {
      yield* b.act(p, 'bark', 0.25);
      yield* toss(b, p, t, { item: 'bone', big: 4, spin: 3, high: 120 }, 0.6);
      strike(0);
      const back = mid(b, p);
      b.fx('toss', { ...mid(b, t), x2: back.x, z2: back.z, item: 'bone', big: 4, spin: -3, high: 160 }, 0.55); // it always comes back
      yield 0.6;
    },
    function* (b, p, [t], strike) {
      b.back('dim', { strength: 0.35 }, 1.5);
      p.start('bark');
      const from = mouth(b, p);
      b.fx('word', { text: 'WOOF!', x: b.w.W / 2, z: b.top * 0.5, big: 9, color: '#ffd166' }, 1.2);
      b.fx('shout', { ...from, x2: t.x, color: '#ffd166' }, 1);
      b.shake = 1;
      yield 0.75;
      strike(0);
      yield* b.shove(t, 70);
      yield 0.2;
    }
  ],
  dino: [
    function* (b, p, [t], strike) {
      yield* b.arc(p, near(b, p, t), 0, 0, 0.6, 'run');
      yield* b.spin(p, 0.3);
      b.fx('ring', { x: t.x, z: 20, r: 110, flat: true, color: '#d8c8a8' }, 0.5);
      strike(0);
      yield* b.shove(t, 50);
    },
    function* (b, p, targets, strike) {
      const far = targets.reduce((a, t) => (Math.abs(t.x - p.x) > Math.abs(a.x - p.x) ? t : a));
      p.start('roar');
      b.fx('word', { text: 'RAWR!', x: p.x, z: 180 * b.w.size, big: 6, color: '#ffd166' }, 0.8);
      yield 0.5;
      yield* b.arc(p, p.x, 0, 150 * b.w.size, 0.55);
      b.shake = 1.6;
      b.w.dust(p, 14);
      b.fx('spikes', { x: p.x - side(p, far) * 60, x2: beyond(b, p, far), colors: ['#7a6552', '#94806a', '#ffb02e'] }, 1.5);
      yield 0.65;
      targets.forEach((t, i) => strike(i));
      yield 0.65;
    }
  ],
  bunny: [
    function* (b, p, [t], strike) {
      const goal = near(b, p, t);
      const from = p.x;
      for (let i = 1; i <= 3; i++) yield* b.arc(p, from + ((goal - from) * i) / 3, 0, [60, 150, 50][i - 1] * b.w.size, 0.26);
      b.fx('burst', { ...mid(b, t), r: 80, color: '#ff9ecb' }, 0.4);
      strike(0);
      yield* b.shove(t, 110, 60);
    },
    function* (b, p) {
      b.fx('toss', { x: p.x + 50 * b.w.size, z: b.top, x2: p.x + 50 * b.w.size, z2: 30, item: 'carrot', big: 9 }, 0.45);
      yield 0.45;
      b.shake = 0.6;
      b.w.dust(p, 8);
      b.fx('toss', { x: p.x + 50 * b.w.size, z: 30, x2: p.x + 50 * b.w.size, z2: 30, item: 'carrot', big: 9 }, 0.9);
      b.fx('glow', { x: p.x, color: '#ffb067' }, 1.4);
      yield* b.act(p, 'eat', 1.1, 'crunch');
      b.hearts(p, 4);
    }
  ],
  fox: [
    function* (b, p, [t], strike) {
      const x = beyond(b, p, t);
      b.fx('trail', { x: p.x, x2: x }, 1.1);
      yield* b.arc(p, x, 0, 4, 0.45, 'run');
      strike(0);
      b.fx('burst', { ...mid(b, t), color: '#ffb02e', r: 60 }, 0.4);
      yield 0.35;
    },
    function* (b, p, [t], strike) {
      yield* b.act(p, 'stalk', 0.35, 'yip!');
      b.fx('streak', { ...mid(b, p), x2: p.x, z2: b.top }, 0.5);
      yield* b.arc(p, p.x, b.top + 120, 0, 0.4);
      p.x = t.x;
      yield 0.45;
      b.fx('streak', { x: t.x, z: b.top, x2: t.x, z2: 20, color: '#ff8a4c' }, 0.6);
      yield* b.arc(p, t.x, 20, 0, 0.28);
      b.shake = 1;
      b.fx('erupt', { x: t.x, z: 0, colors: FIRE }, 0.8);
      strike(0);
      yield* b.arc(p, near(b, p, { x: t.x + 1 }), 0, 60, 0.35);
    }
  ],
  panda: [
    function* (b, p, [t], strike) {
      yield* b.act(p, 'eat', 0.3);
      yield* toss(b, p, t, { item: 'bamboo', big: 5, spin: 4, high: 60 }, 0.5);
      strike(0);
      yield 0.35;
    },
    function* (b, p, [t], strike) {
      const { minX, maxX } = b.w;
      const right = t.x > p.x;
      b.grow(p, 2.3, 0.4);
      yield* b.arc(p, right ? minX : maxX, 0, 0, 0.5, 'roll');
      b.shake = 1.4;
      b.fx('word', { text: 'RUMBLE!', x: b.w.W / 2, z: b.top * 0.4, big: 7, color: '#ffffff' }, 1);
      const roll = b.arc(p, right ? maxX : minX, 0, 0, 1, 'roll');
      yield [roll, b.when(() => Math.abs(p.x - t.x) < 60 * b.w.size, () => {
        b.w.dust(t, 10);
        b.fx('erupt', { x: t.x, z: 0, high: 180, colors: ['#5f9a3c', '#8fce5a', '#d8c8a8'] }, 0.8); // bamboo leaves
        strike(0);
      })];
      b.grow(p, 1, 0.3);
    }
  ],
  penguin: [
    function* (b, p, [t], strike) {
      yield* b.act(p, 'flap', 0.25);
      yield* toss(b, p, t, { r: 24, high: 140, colors: ['#bfd9ee', '#ffffff', '#ffffff'] }, 0.6);
      b.fx('splash', { ...mid(b, t), colors: ['#ffffff', '#dff3ff'] }, 0.5);
      strike(0);
      yield 0.35;
    },
    function* (b, p, targets, strike) {
      const far = targets.reduce((a, t) => (Math.abs(t.x - p.x) > Math.abs(a.x - p.x) ? t : a));
      const x = beyond(b, p, far);
      p.say(b.w, 'noot!');
      b.fx('trail', { x: p.x, x2: x, ice: true }, 2);
      yield* b.arc(p, x, 0, 0, 0.7, 'slide');
      b.fx('spikes', { x: near(b, p, targets[0]), x2: x, colors: ['#8fd0f0', '#bfeaff', '#ffffff'] }, 1);
      yield 0.25;
      targets.forEach((t, i) => strike(i));
      yield 0.6;
    }
  ],
  duck: [
    function* (b, p, [t], strike) {
      p.start('quack');
      const [from, to] = [mouth(b, p), mid(b, t)];
      for (let i = 0; i < 5; i++) b.fx('toss', { ...from, x2: to.x, z2: to.z + (i - 2) * 14, item: 'bubble', big: 2.4 + (i % 3) * 0.7, wobble: 26, phase: i * 1.7 }, 0.6 + i * 0.09);
      yield 0.8;
      b.fx('splash', { ...to, colors: ['#bfeaff', '#ffffff'] }, 0.4);
      strike(0);
      yield 0.35;
    },
    function* (b, p, [t], strike) {
      yield* b.act(p, 'flap', 0.4, 'QUACK!');
      const right = t.x > p.x;
      b.fx('tide', { x: right ? -40 : b.w.W + 40, x2: right ? b.w.W * 1.15 : -b.w.W * 0.15 }, 1.7);
      p.start('happy');
      yield (1.7 * Math.abs(t.x - (right ? 0 : b.w.W))) / (b.w.W * 1.15);
      b.shake = 0.8;
      strike(0);
      yield* b.shove(t, 60, 40);
      yield 0.3;
    }
  ],
  frog: [
    function* (b, p, [t], strike) {
      yield* b.arc(p, t.x, t.z + 26 * b.w.size, b.top * 0.4, 0.7);
      b.fx('ring', { x: t.x, z: 14, r: 120, flat: true, color: '#a6e36b' }, 0.5);
      strike(0);
      yield* b.arc(p, near(b, p, t), 0, 40, 0.3);
    },
    function* (b, p, [t], strike) {
      p.start('idle');
      b.fx('tongue', { ...mouth(b, p), x2: t.x, z2: mid(b, t).z }, 1.3);
      yield 0.45;
      strike(0);
      p.say(b.w, 'slurp');
      // Reeled in, and back it goes
      const home = t.x;
      yield* b.arc(t, t.x + (p.x - t.x) * 0.5, t.z, 30, 0.45, 'sad');
      yield 0.2;
      yield* b.arc(t, home, b.level(t), 90 * b.w.size, 0.4);
    }
  ],
  turtle: [
    function* (b, p, [t], strike) {
      const x = beyond(b, p, t, 90);
      dash(b, p, x, '#b8e0a0');
      yield [b.arc(p, x, 0, 0, 0.6, 'hide'), b.spin(p, 0.6), b.when(() => Math.abs(p.x - t.x) < 50 * b.w.size, () => strike(0))];
      yield* b.spin(p, 0.2);
    },
    function* (b, p) {
      p.start('hide');
      b.fx('dome', mid(b, p), 1.8);
      yield 0.5;
      b.fx('ring', { ...mid(b, p), r: 120, color: '#c8ffd9' }, 0.7);
      yield 1;
      b.hearts(p, 3);
    }
  ],
  dragon: [
    function* (b, p, [t], strike) {
      yield* b.act(p, 'happy', 0.25);
      yield* toss(b, p, t, { r: 24, high: 50, colors: FIRE }, 0.55);
      b.fx('splash', { ...mid(b, t), colors: FIRE }, 0.45);
      strike(0);
      yield 0.35;
    },
    function* (b, p, [t], strike) {
      b.back('dim', { color: '#2a0a08' }, 2.1);
      yield* b.arc(p, p.x + (t.x - p.x) * 0.3, b.top * 0.42, 0, 0.6, 'run');
      b.face(p, t);
      p.start('hover', { tx: p.x, tz: p.z });
      b.fx('flames', { ...mouth(b, p), x2: t.x, z2: 24 * b.w.size }, 1.3);
      yield 0.55;
      b.shake = 1;
      strike(0);
      b.fx('trail', { x: t.x - 90 * b.w.size, x2: t.x + 90 * b.w.size }, 1);
      yield 0.8;
    }
  ],
  ghost: [
    function* (b, p, [t], strike) {
      p.start('boo');
      yield 0.2;
      const [from, to] = [mouth(b, p), mid(b, t)];
      for (let i = 0; i < 3; i++) b.fx('toss', { ...from, x2: to.x, z2: to.z, r: 13, wobble: 60, phase: i * 2.1, high: (i - 1) * 90, colors: ['#8fb8f2', '#cfe6ff', '#ffffff'] }, 0.75);
      yield 0.75;
      b.fx('burst', { ...to, color: '#8fd0f0', r: 55 }, 0.45);
      strike(0);
      yield 0.4;
    },
    function* (b, p, [t], strike) {
      b.back('dim', { strength: 0.72 }, 2);
      b.back('phantom', { x: b.w.W / 2 }, 2);
      p.start('fade');
      yield 0.8;
      b.fx('word', { text: 'BOO!', x: b.w.W / 2, z: b.top * 0.14, big: 9, color: '#c9c2ff' }, 1);
      b.shake = 1.3;
      p.start('boo');
      strike(0);
      yield* b.arc(t, t.x, b.level(t), 70 * b.w.size, 0.4);
      yield 0.6;
    }
  ],
  octopus: [
    function* (b, p, [t], strike) {
      p.start('hug');
      b.w.dust(t, 6);
      b.fx('arms', { x: t.x }, 1.2);
      yield 0.55;
      strike(0);
      yield 0.6;
    },
    function* (b, p, [t], strike) {
      p.start('happy');
      p.say(b.w, 'pfff');
      const to = mid(b, t);
      b.fx('beam', { ...mouth(b, p), x2: to.x, z2: to.z, r: 13, colors: INK }, 0.7);
      yield 0.25;
      b.fx('cloud', { ...to, r: 190, colors: INK }, 1.8);
      yield 0.35;
      strike(0);
      yield 0.9;
    }
  ],
  raccoon: [
    function* (b, p, [t], strike) {
      yield* b.act(p, 'happy', 0.25, 'hup!');
      yield* toss(b, p, t, { item: 'can', big: 4, spin: 2, high: 190 }, 0.7);
      b.shake = 0.4;
      strike(0);
      b.fx('toss', { ...mid(b, t), x2: t.x - side(p, t) * 90, z2: 6, item: 'can', big: 4, spin: 1, high: 30 }, 0.4);
      yield 0.4;
    },
    function* (b, p, [t], strike) {
      b.fx('cloud', { ...mid(b, p), r: 90, colors: SMOKE }, 0.9);
      p.start('vanish');
      yield 0.45;
      p.x = beyond(b, p, t, 60);
      b.fx('cloud', { ...mid(b, t), r: 90, colors: SMOKE }, 0.9);
      yield 0.35;
      p.start('stalk');
      strike(0);
      p.carry = ['bamboo', 'bone', 'coin'][Math.floor(Math.random() * 3)];
      p.say(b.w, 'mine!', '#ffd166');
      yield 0.55;
    }
  ],
  sloth: [
    function* (b, p, [t], strike) {
      p.say(b.w, 'wheee...');
      yield* b.swing(p, t, 1.3, { color: '#5f9a3c', r: 8 }, () => strike(0));
    },
    function* (b, p) {
      b.back('dim', { strength: 0.55, color: '#0a1030' }, 2.4);
      b.back('moon', { x: p.x, z: b.top * 0.62 }, 2.4);
      p.start('sleep');
      for (let i = 0; i < 3; i++) {
        b.fx('word', { text: 'Z', x: p.x + (i * 46 + 30) * b.w.size, z: (90 + i * 70) * b.w.size, big: 4 + i * 2, color: '#dfe8ff' }, 1.4 - i * 0.2);
        yield 0.5;
      }
      b.fx('glow', { x: p.x, color: '#9fc4ff' }, 0.9);
      yield 0.6;
    }
  ],
  spider: [
    function* (b, p, [t], strike) {
      p.say(b.w, 'thwip!');
      yield* b.swing(p, t, 0.75, {}, () => {
        strike(0);
        b.fx('burst', { ...mid(b, t), r: 70, color: '#ff5d5d' }, 0.4);
      });
    },
    function* (b, p, [t], strike) {
      p.say(b.w, 'thwip!');
      b.fx('rope', { x: p.x, pet: p }, 1.6);
      yield* b.arc(p, p.x, b.top * 0.5, 0, 0.45);
      b.face(p, t);
      const to = mid(b, t);
      b.fx('beam', { ...mid(b, p), x2: to.x, z2: to.z, r: 5, colors: ['#cfd8ff', '#ffffff', '#ffffff'] }, 0.6);
      yield 0.25;
      b.fx('net', to, 1.7);
      strike(0);
      yield* b.arc(t, t.x, 60 * b.w.size, 0, 0.35, 'sad');
      yield 0.5;
      yield* b.arc(p, p.x, 0, 0, 0.3);
    }
  ],
  mole: [
    function* (b, p, [t], strike) {
      p.start('digup');
      const [from, to] = [mid(b, p), mid(b, t)];
      for (let i = 0; i < 5; i++) b.fx('toss', { ...from, x2: to.x + (i - 2) * 16, z2: to.z, item: 'dirt', big: 4, spin: 1, high: 90 + i * 60 }, 0.5 + i * 0.07);
      yield 0.65;
      strike(0);
      b.fx('splash', { ...to, colors: DIRT }, 0.45);
      yield 0.45;
    },
    function* (b, p, [t], strike) {
      b.w.mound(p);
      yield* b.act(p, 'digdown', 0.5);
      p.start('tunnel');
      const from = p.x;
      const start = b.age;
      let next = 0;
      yield () => {
        const k = Math.min(1, (b.age - start) / 0.7);
        p.x = from + (t.x - from) * k;
        if (b.age > next) {
          next = b.age + 0.06;
          b.fx('erupt', { x: p.x, z: 0, high: 30, colors: DIRT }, 0.35);
        }
        return k === 1;
      };
      b.shake = 1.2;
      b.fx('erupt', { x: t.x, z: 0, high: 420, colors: DIRT }, 1.1);
      strike(0);
      p.start('digup', { dur: 0.4 });
      yield* b.arc(t, t.x, b.level(t), 170 * b.w.size, 0.6);
    }
  ],
  robot: [
    function* (b, p, [t], strike) {
      p.start('scan');
      yield 0.25;
      const to = mid(b, t);
      b.fx('beam', { ...mouth(b, p), x2: to.x, z2: to.z, r: 6, colors: ['#e23b4e', '#ff6b6b', '#ffffff'] }, 0.55);
      yield 0.2;
      strike(0);
      b.w.sparks(t, 8);
      yield 0.4;
    },
    function* (b, p, [t], strike) {
      b.back('dim', { strength: 0.65 }, 2.4);
      p.say(b.w, 'MAX POWER', '#5cf2e3');
      p.start('scan');
      b.fx('lightning', { x: p.x, z: 50 * b.w.size }, 0.8);
      b.shake = 0.8;
      for (let i = 0; i < 4; i++) {
        b.w.sparks(p, 4);
        yield 0.18;
      }
      const to = mid(b, t);
      b.fx('beam', { ...mouth(b, p), x2: to.x, z2: to.z, r: 34, colors: ['#1fb8c9', '#5cf2e3', '#ffffff'] }, 1);
      yield 0.25;
      b.shake = 1.8;
      b.fx('lightning', { x: t.x, z: 10 }, 0.8);
      strike(0);
      yield 0.8;
    }
  ],
  chameleon: [
    function* (b, p, [t], strike) {
      p.start('tongue', { dur: 0.7 });
      const [from, to] = [mouth(b, p), mid(b, t)];
      RAINBOW.forEach((color, i) => b.fx('toss', { ...from, x2: to.x, z2: to.z + (i - 2.5) * 10, r: 11, high: 30 + i * 22, colors: [color, color, '#ffffff'] }, 0.4 + i * 0.06));
      yield 0.6;
      b.fx('splash', { ...to, r: 100, colors: RAINBOW }, 0.6);
      strike(0);
      yield 0.45;
    },
    function* (b, p, [t], strike) {
      const from = p.x;
      const x = beyond(b, p, t, 60);
      p.start('vanish');
      yield 0.3;
      // Only footprints
      for (let i = 1; i <= 7; i++) {
        p.x = from + ((x - from) * i) / 7;
        b.w.dust(p, 3);
        yield 0.11;
      }
      b.face(p, t);
      p.start('tongue', { dur: 0.6 });
      b.fx('ring', { ...mid(b, p), r: 90, color: '#ff5fa2' }, 0.5);
      b.fx('ring', { ...mid(b, p), r: 130, color: '#5cc8f2' }, 0.6);
      yield 0.25;
      strike(0);
      yield 0.5;
    }
  ],
  slime: [
    function* (b, p, [t], strike) {
      yield* b.act(p, 'flat', 0.25);
      yield* toss(b, p, t, { r: 26, high: 170, colors: ['#3f9a5c', '#6fdc8c', '#d6ffe2'] }, 0.6);
      b.fx('splash', { ...mid(b, t), r: 110, colors: ['#6fdc8c', '#3f9a5c', '#a8f2bd'] }, 0.6);
      strike(0);
      yield 0.4;
    },
    function* (b, p, [t], strike) {
      yield* b.arc(p, t.x, b.top + 60, 0, 0.6);
      b.grow(p, 3, 0.1);
      yield 0.35;
      yield* b.arc(p, t.x, 0, 0, 0.3, 'flat');
      b.shake = 1.8;
      b.fx('ring', { x: t.x, z: 14, r: 220, flat: true, color: '#a8f2bd' }, 0.6);
      strike(0);
      yield 0.35;
      b.grow(p, 1, 0.25);
      p.start('split', { dur: 1 });
      p.say(b.w, 'bloop');
      yield 0.4;
      strike(1);
      yield 0.4;
    }
  ],
  crow: [
    function* (b, p, [t], strike) {
      p.say(b.w, 'caw!');
      yield* b.arc(p, (p.x + t.x) / 2, b.top * 0.45, 0, 0.45, 'wing');
      b.fx('streak', { ...mid(b, p), x2: t.x, z2: 24, color: '#4a5278' }, 0.45);
      yield* b.arc(p, t.x, t.z + 14, 0, 0.3, 'wing');
      strike(0);
      b.fx('splash', { ...mid(b, t), colors: ['#1f2438', '#4a5278'] }, 0.6); // feathers
      yield 0.3;
    },
    function* (b, p, [t], strike) {
      yield* b.arc(p, t.x + side(p, t) * 60, b.top * 0.72, 0, 0.6, 'wing');
      p.start('wing');
      const items = ['coin', 'button', 'key', 'coin', 'shell'];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 9; j++) b.fx('toss', { x: t.x + (Math.random() - 0.5) * 420 * b.w.size, z: b.top + j * 24, x2: t.x + (Math.random() - 0.5) * 240 * b.w.size, z2: 8, item: items[(i + j) % 5], big: 3 + (j % 3), spin: 2 }, 0.42 + j * 0.03);
        yield 0.45;
        strike(i);
      }
      yield 0.2;
    }
  ],
  woodpecker: [
    function* (b, p, [t], strike) {
      yield* b.arc(p, p.x, 30 * b.w.size, 0, 0.25, 'wing');
      const x = near(b, p, t);
      b.fx('spiral', { x: p.x, x2: x, color: '#e6303f' }, 0.6);
      yield [b.arc(p, x, 16 * b.w.size, 0, 0.4, 'wing'), b.spin(p, 0.4)];
      strike(0);
      b.face(p, t);
      yield 0.35;
    },
    function* (b, p, [t], strike) {
      yield* b.arc(p, near(b, p, t), 0, b.top * 0.3, 0.55, 'wing');
      b.face(p, t);
      p.start('peck');
      const to = mid(b, t);
      for (let i = 0; i < 4; i++) {
        b.fx('word', { text: 'TOK!', x: to.x + [-130, 120, -60, 60][i] * b.w.size, z: to.z + [110, 150, 220, 270][i] * b.w.size, big: 4 + i, color: ['#ffffff', '#ffe066', '#ffb02e', '#ff5d5d'][i] }, 0.7);
        b.fx('ring', { ...to, r: 60 + i * 26, color: '#ffe066' }, 0.35);
        b.shake = 0.3 + i * 0.25;
        strike(i);
        yield 0.24;
      }
      yield 0.25;
    }
  ],
  pigeon: [
    function* (b, p, [t], strike) {
      p.start('flap');
      b.fx('gust', { x: p.x, x2: t.x - side(p, t) * 200 }, 1);
      yield 0.65;
      strike(0);
      yield* b.shove(t, 60, 14);
      yield 0.15;
    },
    function* (b, p, targets, strike) {
      yield* b.act(p, 'flap', 0.5, 'COO COO!');
      const dir = targets[0].x > p.x ? 1 : -1;
      const { W, size } = b.w;
      const aim = targets.reduce((n, t) => n + t.x, 0) / targets.length;
      const time = 0.95;
      // From high up behind it, down over the rivals and out of the picture
      for (let i = 0; i < 16; i++) {
        const x = (dir > 0 ? -60 : W + 60) - dir * (i % 8) * 56;
        const z = b.top * (0.35 + 0.5 * Math.random());
        b.w.emit({ type: 'bird', act: 'wing', t: i * 0.13, face: dir, x, z, lane: 0, vx: (aim - x) / time, vz: (30 * size - z) / time, max: time * (1.15 + Math.random() * 0.1) });
      }
      yield time;
      b.shake = 0.9;
      targets.forEach((t, i) => {
        b.fx('splash', { ...mid(b, t), r: 110, colors: ['#9aa5bd', '#cfd6e4', '#7d89a6'] }, 0.6);
        strike(i);
      });
      yield 0.5;
    }
  ],
  eagle: [
    function* (b, p, [t], strike) {
      yield* b.arc(p, t.x, t.z + 44 * b.w.size, b.top * 0.2, 0.55, 'run');
      strike(0);
      // Up they go, and down it comes
      const up = b.top * 0.32;
      b.fx('splash', { ...mid(b, t), r: 90, colors: ['#5a3d28', '#8a6242', '#ffffff'] }, 0.6); // feathers
      b.fx('streak', { ...mid(b, t), x2: t.x, z2: up + 40, color: '#d9b98a' }, 0.5);
      yield [b.arc(p, t.x, up + 44 * b.w.size, 0, 0.4, 'run'), b.arc(t, t.x, up, 0, 0.4, 'sad')];
      yield* b.arc(t, t.x, b.level(t), 0, 0.28);
      b.w.dust(t, 8);
      b.shake = 0.6;
      yield 0.15;
    },
    function* (b, p, [t], strike) {
      p.say(b.w, 'SKREE!');
      yield* b.arc(p, (p.x + t.x) / 2, b.top + 90, 0, 0.65, 'run');
      b.fx('ring', { x: t.x, z: 8, r: 70, flat: true, color: '#ff5d5d' }, 0.5);
      yield 0.5;
      p.x = t.x + side(p, t) * b.top * 0.6;
      b.fx('streak', { x: p.x, z: b.top, x2: t.x, z2: 24, color: '#ffd166' }, 0.6);
      yield* b.arc(p, t.x, t.z + 16, 0, 0.3, 'run');
      b.shake = 1.8;
      b.fx('ring', { x: t.x, z: 14, r: 260, flat: true, color: '#ffffff' }, 0.6);
      b.fx('erupt', { x: t.x, z: 0, high: 200, colors: ['#d8c8a8', '#b8a888', '#ffffff'] }, 0.8);
      strike(0);
      yield 0.4;
    }
  ]
};
