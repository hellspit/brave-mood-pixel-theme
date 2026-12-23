// Special scenes that only certain pairs play. `m` is the Meeting, which provides the stage
// directions (travel, act, bounce, hearts...). Each scene returns the friendship points it earned.
import { pairKey } from './petFriends.js';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The dog wants to play. The cat may need some convincing
function* catAndDog(m) {
  const { w } = m;
  const cat = m.pet('cat');
  const dog = m.pet('dog');
  yield* m.approach();
  m.settle(cat);
  m.faceEachOther();
  dog.say(w, 'play?');
  yield* m.bounce(dog, 16);
  yield* m.bounce(dog, 16);
  dog.say(w, 'play?!');
  yield* m.bounce(dog, 26);
  yield 0.3;

  if (Math.random() < 0.25 + m.level * 0.25) {
    cat.say(w, 'fine...');
    yield* m.act(cat, 'hmph', 1);
    yield* m.chase();
    return 3;
  }
  cat.say(w, 'hss!');
  cat.start('swat');
  yield 0.35;
  const away = dog.x >= cat.x ? 1 : -1;
  dog.jump(away * 44, 16);
  dog.face = -away;
  yield () => !dog.air;
  dog.start('sad');
  yield 0.5;
  cat.start('groom'); // as if nothing happened
  dog.say(w, 'aww...');
  yield 2.6;
  if (Math.random() < 0.4) {
    // Feels a bit bad about it
    yield* m.travel(cat, dog.x - away * m.gap, 50);
    m.faceEachOther();
    cat.say(w, 'mew');
    m.hearts(dog, 2);
    yield* m.act(dog, 'happy', 1.3);
    return 2;
  }
  yield* m.travel(cat, cat.x - away * rand(110, 190), 60);
  return 1;
}

// The old story: the bunny is fast, the turtle doesn't stop
function* bunnyAndTurtle(m) {
  const { w } = m;
  const bunny = m.pet('bunny');
  const turtle = m.pet('turtle');
  yield* m.approach();
  const dir = m.openSide(turtle.x);
  const start = turtle.x;
  const room = dir > 0 ? w.maxX - start : start - w.minX;
  const finish = start + dir * clamp(room - 60, 160, 400);
  const length = Math.abs(finish - start);
  // Side by side on the start line, the turtle in front
  bunny.laneTo = turtle.laneTo + 16;
  yield* m.travel(bunny, start, 70);
  bunny.face = dir;
  turtle.face = dir;
  m.prop({ type: 'flag', x: finish + dir * 30, z: 0, lane: turtle.laneTo + 8 });
  for (const word of ['3', '2', '1']) {
    turtle.say(w, word);
    yield 0.6;
  }
  turtle.say(w, 'go!', '#ffd166');

  const left = () => Math.abs(finish - turtle.x);
  const slow = function* slow() {
    yield* m.travel(turtle, finish, 52, 'walk');
    turtle.say(w, 'yay!', '#ffd166');
    m.hearts(turtle, 3);
    yield* m.act(turtle, 'happy', 1.2);
  };
  const fast = function* fast() {
    yield* m.travel(bunny, start + dir * length * 0.62, 200);
    bunny.say(w, 'easy!');
    yield 0.8;
    bunny.start('sleep');
    yield () => left() < 16;
    bunny.start('freeze');
    bunny.say(w, '!!');
    yield 0.35;
    yield* m.travel(bunny, finish - dir * m.gap * 0.6, 210);
  };
  yield [slow(), fast()];
  m.lookAt(bunny, turtle);
  bunny.say(w, 'again?');
  m.hearts(bunny, 1);
  yield* m.bounce(bunny, 16);
  yield* m.bounce(bunny, 16);
  return 2;
}

// Who is the scariest? Each round is bigger than the last
function* dinoAndDragon(m) {
  const { w } = m;
  const dino = m.pet('dino');
  const dragon = m.pet('dragon');
  yield* m.approach();
  m.faceEachOther();
  dino.say(w, '!');
  yield 0.5;
  const rounds = [['rawr', 0.8, 0.5, 34], ['RAWR!', 1.1, 0.9, 42], ['RAWR!!', 1.6, 1.4, 52]];
  for (const [roar, roarTime, fireTime, height] of rounds) {
    yield* m.act(dino, 'roar', roarTime, roar, '#ffd166');
    w.dust(dino, 3);
    yield 0.2;
    yield* m.float(dragon, height); // high enough for the flames to pass over the dino
    m.lookAt(dragon, dino);
    yield* m.act(dragon, 'fire', fireTime);
    yield 0.25;
  }
  w.startle(dino, 240); // the whole neighbourhood heard that one
  yield* m.float(dragon, 14);
  m.faceEachOther();
  dragon.say(w, '...');
  yield 0.9;
  dino.say(w, 'cool!');
  yield 0.4;
  dragon.say(w, 'cool!');
  m.hearts(dino, 2);
  m.hearts(dragon, 2);
  yield [m.act(dino, 'happy', 1.4), m.act(dragon, 'happy', 1.4)];
  return 3;
}

// Fades out, turns up right behind somebody
function* ghostBoo(m) {
  const { w } = m;
  const ghost = m.pet('ghost');
  const victim = m.other(ghost);
  if (victim.flies) victim.start('hover', { tx: victim.x, tz: Math.max(14, Math.min(victim.z, 60)) });
  else m.settle(victim); // has no idea
  ghost.say(w, 'hehe');
  yield* m.act(ghost, 'fade', 1.5);
  if (victim.x - victim.face * m.gap < w.minX || victim.x - victim.face * m.gap > w.maxX) victim.face = -victim.face;
  ghost.x = victim.x - victim.face * m.gap;
  ghost.z = victim.flies ? victim.z : 10;
  ghost.lane = ghost.laneTo;
  m.lookAt(ghost, victim);
  yield* m.act(ghost, 'hover', 0.7);
  ghost.start('boo', { tx: ghost.x, tz: ghost.z });
  ghost.say(w, 'BOO!', '#d9ccff');
  yield 0.15;
  victim.say(w, '!!');
  const away = victim.x >= ghost.x ? 1 : -1;
  if (victim.kind === 'turtle') victim.start('hide');
  else if (victim.flies) yield* m.travel(victim, victim.x + away * 80, 220);
  else {
    victim.jump(away * 64, 38);
    yield () => !victim.air;
  }
  yield 0.5;
  m.lookAt(victim, ghost);
  yield* m.act(ghost, 'happy', 1.4, 'hehehe');
  if (Math.random() < 0.4 + m.level * 0.25) {
    victim.say(w, 'haha');
    m.hearts(victim, 1);
    m.hearts(ghost, 1);
    yield* m.act(victim, 'happy', 1.2);
    return 2;
  }
  victim.say(w, '...');
  yield* m.act(victim, 'hmph', 1.2);
  return 1;
}

// The panda eats, the raccoon has an idea
function* raccoonAndPanda(m) {
  const { w } = m;
  const thief = m.pet('raccoon');
  const panda = m.pet('panda');
  panda.start('eat');
  const side = thief.x >= panda.x ? 1 : -1;
  yield* m.travel(thief, panda.x + side * m.gap, 74, 'stalk');
  m.lookAt(panda, thief);
  yield 0.5;
  thief.say(w, 'yoink!', '#ffd166');
  thief.carry = 'bamboo';
  panda.start('sad');
  yield 0.3;
  panda.say(w, 'hey!');
  yield* m.travel(thief, thief.x + m.openSide(panda.x) * 230, 210, 'run');
  m.lookAt(thief, panda);
  thief.start('sit');
  yield 1;
  panda.say(w, '...');
  yield 1.2;
  if (Math.random() < 0.55 + m.level * 0.2) {
    thief.say(w, 'sorry');
    yield* m.travel(thief, panda.x + (thief.x >= panda.x ? 1 : -1) * m.gap, 90);
    m.faceEachOther();
    thief.carry = null;
    panda.start('eat');
    thief.start('sit');
    panda.say(w, 'share?');
    m.hearts(panda, 2);
    m.hearts(thief, 2);
    yield 2;
    return 3;
  }
  thief.carry = null;
  m.prop({ type: 'item', item: 'bamboo', x: thief.x + thief.face * 22, z: 3, lane: thief.lane });
  thief.say(w, 'my stash!');
  yield [m.act(thief, 'groom', 1.6), m.act(panda, 'hmph', 1.4)];
  return 1;
}

// Never steal a dog's bone
function* raccoonAndDog(m) {
  const { w } = m;
  const thief = m.pet('raccoon');
  const dog = m.pet('dog');
  dog.carry = 'bone';
  dog.start('sit');
  yield* m.travel(thief, dog.x + (thief.x >= dog.x ? 1 : -1) * m.gap, 80, 'stalk');
  dog.carry = null;
  thief.carry = 'bone';
  thief.say(w, 'mine!', '#ffd166');
  yield 0.25;
  dog.say(w, '!!');
  for (let round = 0; round < 2; round++) {
    const dir = m.openSide(thief.x);
    const to = clamp(thief.x + dir * 330, w.minX, w.maxX);
    const follow = function* follow() {
      yield 0.35;
      yield* m.travel(dog, to - dir * m.gap * 0.8, 215, 'run');
    };
    yield [m.travel(thief, to, 205, 'run'), follow()];
    if (!round) dog.say(w, 'woof!');
  }
  m.faceEachOther();
  thief.say(w, 'ok, ok');
  yield 0.5;
  thief.carry = null;
  dog.carry = 'bone';
  m.hearts(dog, 2);
  yield [m.act(dog, 'happy', 1.5), m.act(thief, 'happy', 1.5, 'fun!')];
  dog.carry = null;
  return 2;
}

// Partners in crime: they have a secret handshake
function* raccoonAndFox(m) {
  const { w } = m;
  const { a, b } = m;
  yield* m.approach();
  m.faceEachOther();
  m.pet('raccoon').say(w, 'psst');
  yield* m.act(m.pet('raccoon'), 'groom', 1);
  m.pet('fox').say(w, 'hehe');
  yield 0.6;
  for (let i = 0; i < 2; i++) {
    yield [m.bounce(a, 18), m.bounce(b, 18)];
    w.emit({ type: 'spark', x: (a.x + b.x) / 2, z: 40 * w.size, lane: a.lane, color: '#ffd166', vz: 20, max: 0.5 });
  }
  // Off on tiptoe, freezing whenever somebody might be looking
  const dir = m.openSide((a.x + b.x) / 2);
  for (let i = 0; i < 2; i++) {
    yield [m.travel(a, a.x + dir * 80, 62, 'stalk'), m.travel(b, b.x + dir * 80, 62, 'stalk')];
    a.start('sit');
    b.start('sit');
    a.face = -dir;
    b.face = dir;
    (i ? b : a).note(w);
    yield 0.9;
  }
  m.hearts(a, 1);
  m.hearts(b, 1);
  return 3;
}

// The slowest race there is
function* slothAndTurtle(m) {
  const { w } = m;
  const sloth = m.pet('sloth');
  const turtle = m.pet('turtle');
  yield* m.approach();
  const dir = m.openSide((sloth.x + turtle.x) / 2);
  sloth.laneTo = turtle.laneTo + 14;
  sloth.face = dir;
  turtle.face = dir;
  const front = dir > 0 ? Math.max(sloth.x, turtle.x) : Math.min(sloth.x, turtle.x);
  m.prop({ type: 'flag', x: clamp(front + dir * 220, w.minX, w.maxX), z: 0, lane: turtle.laneTo + 8 });
  for (const word of ['3', '2', '1']) {
    sloth.say(w, word);
    yield 0.9;
  }
  turtle.say(w, 'go!', '#ffd166');
  yield [m.travel(sloth, sloth.x + dir * 70, 20), m.travel(turtle, turtle.x + dir * 80, 24)];
  sloth.say(w, 'yaaawn');
  yield 1;
  sloth.start('sleep');
  turtle.say(w, 'just a minute');
  yield 1;
  turtle.start('sleep');
  yield 6;
  sloth.start('sit');
  sloth.say(w, 'who won?');
  yield 1.2;
  turtle.start('look');
  turtle.say(w, 'dunno');
  yield 1.2;
  m.hearts(sloth, 2);
  m.hearts(turtle, 2);
  yield [m.act(sloth, 'happy', 1.2), m.act(turtle, 'happy', 1.2)];
  return 3;
}

// Up on its thread, to height z
function* dangle(m, spider, z, time) {
  spider.start('thread', { tz: z, speed: 150 * m.w.size, dur: 1e6 });
  yield time;
}

// Best toy ever: it dangles
function* spiderAndCat(m) {
  const { w } = m;
  const spider = m.pet('spider');
  const cat = m.pet('cat');
  m.settle(cat);
  const side = cat.x + 44 * w.size > w.maxX ? -1 : cat.x - 44 * w.size < w.minX ? 1 : spider.x >= cat.x ? 1 : -1;
  yield* m.travel(spider, cat.x + side * 44 * w.size, 120, 'run');
  yield* dangle(m, spider, 90 * w.size, 0.9);
  m.lookAt(cat, spider);
  cat.say(w, '?');
  yield 0.6;
  for (let i = 0; i < 3; i++) {
    yield* dangle(m, spider, 26 * w.size, 0.55);
    cat.start('swat');
    yield 0.25;
    if (i < 2) spider.say(w, i ? 'missed!' : 'tee hee');
    yield* dangle(m, spider, 80 * w.size, 0.6);
  }
  // Boop
  spider.face = -side;
  cat.start('sit');
  yield* dangle(m, spider, 30 * w.size, 0.6);
  spider.say(w, 'boop');
  m.hearts(cat, 2);
  yield 0.7;
  yield* dangle(m, spider, 0, 0.7);
  spider.z = 0;
  yield [m.act(cat, 'happy', 1.3, 'mew'), m.act(spider, 'happy', 1.3)];
  return 2;
}

// Is it food? Is it a friend?
function* spiderAndFrog(m) {
  const { w } = m;
  const spider = m.pet('spider');
  const frog = m.pet('frog');
  yield* m.approach();
  m.faceEachOther();
  frog.say(w, 'snack?');
  yield 0.9;
  spider.say(w, 'eep!');
  yield* m.bounce(spider, 20);
  frog.start('tongue');
  yield 0.6;
  spider.start('happy');
  spider.say(w, 'that tickles!');
  yield 1.3;
  frog.start('idle');
  frog.say(w, 'hmm...');
  yield 1;
  frog.say(w, 'friend.', '#ffd166');
  m.hearts(frog, 2);
  m.hearts(spider, 3);
  yield* m.bounce(frog, 26);
  yield* m.act(spider, 'happy', 1);
  return 3;
}

// Every bunny wants its own tunnel
function* moleAndBunny(m) {
  const { w } = m;
  const mole = m.pet('mole');
  const bunny = m.pet('bunny');
  yield* m.approach();
  m.faceEachOther();
  yield* m.act(mole, 'happy', 0.8, 'tunnel?');
  yield* m.bounce(bunny, 22);
  bunny.say(w, 'yes!');
  yield 0.4;
  const dir = m.openSide((mole.x + bunny.x) / 2);
  const goal = (dir > 0 ? Math.max(mole.x, bunny.x) : Math.min(mole.x, bunny.x)) + dir * 260;
  const end = clamp(goal, w.minX + m.gap, w.maxX - m.gap);
  const second = function* second() {
    yield 0.7;
    yield* m.burrow(bunny, end - dir * m.gap);
    bunny.say(w, 'again!');
    yield* m.bounce(bunny, 30);
  };
  yield [m.burrow(mole, end), second()];
  m.faceEachOther();
  m.hearts(mole, 2);
  m.hearts(bunny, 2);
  yield [m.act(mole, 'happy', 1.3), m.act(bunny, 'happy', 1.3)];
  return 3;
}

// That roar was too loud for its little circuits
function* robotAndDino(m) {
  const { w } = m;
  const robot = m.pet('robot');
  const dino = m.pet('dino');
  yield* m.approach();
  m.faceEachOther();
  yield* m.act(robot, 'scan', 1.4, 'scanning');
  yield* m.act(dino, 'roar', 1.2, 'RAWR!', '#ffd166');
  robot.say(w, 'bzzzt', '#ff5d5d');
  w.sparks(robot, 8);
  robot.start('reboot');
  yield 0.8;
  dino.say(w, 'oops');
  dino.start('sad');
  yield 1.2;
  robot.say(w, 'hello world', '#5cf2e3');
  yield 1;
  // It learned something
  robot.start('happy');
  robot.say(w, 'RAWR.EXE', '#5cf2e3');
  yield 1;
  m.hearts(dino, 3);
  yield* m.act(dino, 'happy', 1.4, 'haha!');
  return 3;
}

// One fly, two very long tongues
function* chameleonAndFrog(m) {
  const { w } = m;
  const cham = m.pet('chameleon');
  const frog = m.pet('frog');
  yield* m.approach();
  m.faceEachOther();
  for (let round = 0; round < 2; round++) {
    const fly = w.emit({ type: 'fly', x: (cham.x + frog.x) / 2, z: 30 * w.size, lane: cham.lane, max: 2 });
    cham.start('idle');
    frog.start('idle');
    yield 1;
    cham.say(w, '!');
    frog.say(w, '!');
    yield 0.5;
    cham.start('tongue');
    frog.start('tongue');
    yield 0.25;
    if (fly) fly.max = 0;
    if (!round) {
      w.sparks({ x: (cham.x + frog.x) / 2, z: 0, lane: cham.lane }, 5);
      cham.say(w, 'ow!');
      frog.say(w, 'ow!');
      yield 1.2;
    } else yield 0.4;
  }
  const lucky = Math.random() < 0.5 ? cham : frog;
  const other = m.other(lucky);
  if (other === cham) cham.wear = '#4f7fd9'; // blue with envy
  lucky.say(w, 'yum!');
  yield [m.act(lucky, 'happy', 1.2), m.act(other, 'sad', 1.2)];
  other.say(w, 'good one');
  cham.wear = null;
  m.hearts(lucky, 1);
  yield 0.8;
  return 2;
}

// Who has the best colours?
function* octopusAndChameleon(m) {
  const { w } = m;
  const octo = m.pet('octopus');
  const cham = m.pet('chameleon');
  yield* m.approach();
  m.faceEachOther();
  octo.say(w, 'watch!');
  yield 0.6;
  for (const color of ['#4cc9f0', '#ffd166', '#b07cf2']) {
    octo.wear = color;
    yield* m.act(octo, 'wave', 0.8);
    cham.wear = color;
    yield* m.act(cham, 'happy', 0.8);
  }
  octo.wear = '#62c46c';
  cham.wear = '#f2748c'; // each other
  octo.say(w, 'you win!');
  cham.say(w, 'no, you!');
  m.hearts(octo, 2);
  m.hearts(cham, 2);
  yield [m.act(octo, 'happy', 1.8), m.act(cham, 'happy', 1.8)];
  return 3;
}

// Two collectors, one coin
function* crowAndRaccoon(m) {
  const { w } = m;
  const crow = m.pet('crow');
  const thief = m.pet('raccoon');
  yield* m.approach();
  m.faceEachOther();
  thief.carry = 'coin';
  thief.start('sit');
  thief.say(w, 'my coin', '#ffd166');
  yield 1;
  crow.say(w, 'ooh...');
  yield 0.7;
  let owner = thief;
  for (let i = 0; i < 3; i++) {
    const taker = m.other(owner);
    yield* m.bounce(taker, 16);
    owner.carry = null;
    taker.carry = 'coin';
    taker.say(w, 'mine!');
    m.w.sparks(taker, 3);
    owner = taker;
    yield 0.6;
  }
  owner.carry = null; // slips away from both
  m.prop({ type: 'item', item: 'coin', x: (crow.x + thief.x) / 2, z: 2, lane: crow.lane });
  yield* m.act(crow, 'idle', 0.6, '...');
  thief.say(w, 'halves?');
  yield 1;
  m.hearts(crow, 2);
  m.hearts(thief, 2);
  yield [m.act(crow, 'happy', 1.3, 'halves!'), m.act(thief, 'happy', 1.3)];
  return 2;
}

// Somebody is trying to sleep here
function* woodpeckerAndSloth(m) {
  const { w } = m;
  const bird = m.pet('woodpecker');
  const sloth = m.pet('sloth');
  sloth.start('sleep');
  yield* m.travel(bird, sloth.x + (bird.x >= sloth.x ? 1 : -1) * m.gap, 70);
  m.lookAt(bird, sloth);
  for (let i = 0; i < 3; i++) {
    bird.start('peck');
    bird.say(w, 'tok tok tok');
    yield 1.1;
    bird.start('idle');
    yield 0.6;
  }
  sloth.start('sit');
  yield 1.2;
  sloth.say(w, '...come in');
  yield 1.4;
  yield* m.act(bird, 'happy', 1, 'tik!');
  sloth.start('sleep');
  yield 1;
  m.hearts(bird, 2);
  yield 0.8;
  return 2;
}

// Knock knock on a tin tummy
function* woodpeckerAndRobot(m) {
  const { w } = m;
  const bird = m.pet('woodpecker');
  const robot = m.pet('robot');
  yield* m.approach();
  m.faceEachOther();
  for (const word of ['clang!', 'clang clang!']) {
    bird.start('peck');
    robot.say(w, word, '#5cf2e3');
    w.sparks(robot, 4);
    yield 1;
    bird.start('idle');
    yield 0.4;
  }
  yield* m.act(robot, 'scan', 1.1, 'who is there?', '#5cf2e3');
  bird.say(w, 'wood.');
  yield 1;
  robot.say(w, 'ha. ha. ha.', '#5cf2e3');
  m.hearts(bird, 2);
  m.hearts(robot, 2);
  yield [m.act(robot, 'happy', 1.4), m.act(bird, 'happy', 1.4)];
  return 3;
}

// The dog never catches it. That is the game
function* pigeonAndDog(m) {
  const { w } = m;
  const pigeon = m.pet('pigeon');
  const dog = m.pet('dog');
  yield* m.approach();
  m.faceEachOther();
  dog.say(w, 'woof!');
  for (let i = 0; i < 2; i++) {
    dog.start('stalk');
    yield 0.7;
    const to = clamp(pigeon.x + m.openSide(pigeon.x) * 240, w.minX, w.maxX);
    yield [m.wingOver(pigeon, to, 110), m.travel(dog, to, 200, 'run')];
    m.faceEachOther();
    pigeon.say(w, i ? 'coo hoo!' : 'coo?');
  }
  yield 0.5;
  dog.start('sit');
  dog.say(w, 'phew');
  yield 0.8;
  yield* m.wingOver(pigeon, dog.x + (pigeon.x >= dog.x ? 1 : -1) * m.gap, 40);
  m.faceEachOther();
  m.hearts(pigeon, 2);
  m.hearts(dog, 2);
  yield [m.act(dog, 'happy', 1.3), m.act(pigeon, 'happy', 1.3)];
  return 3;
}

// Big shadow, small heart
function* eagleAndPigeon(m) {
  const { w } = m;
  const eagle = m.pet('eagle');
  const pigeon = m.pet('pigeon');
  m.settle(pigeon);
  const side = eagle.x >= pigeon.x ? 1 : -1;
  yield* m.travel(eagle, pigeon.x + side * m.gap, 180);
  m.faceEachOther();
  pigeon.say(w, '!!', '#ff9ecb');
  pigeon.start('freeze');
  m.settle(eagle);
  yield 1.4;
  eagle.say(w, 'do I look big?');
  yield 1.4;
  pigeon.start('idle');
  pigeon.say(w, 'very!');
  yield 0.9;
  m.hearts(eagle, 3);
  yield [m.act(eagle, 'happy', 1.4, 'screee!'), m.act(pigeon, 'flap', 1.4)];
  return 2;
}

// The slime likes you so much that it becomes you
function* slimeMimic(m) {
  const { w } = m;
  const slime = m.pet('slime');
  const model = m.other(slime);
  if (model.flies) model.start('hover', { tx: model.x, tz: 12 });
  else m.settle(model);
  const side = slime.x >= model.x ? 1 : -1;
  const spot = model.x + side * m.gap;
  yield* m.travel(slime, spot < w.minX || spot > w.maxX ? model.x - side * m.gap : spot, 110);
  m.faceEachOther();
  slime.say(w, 'ooh!');
  yield* m.act(slime, 'happy', 0.9);
  slime.as = model.kind;
  w.dust(slime, 6);
  slime.start('idle');
  yield 0.6;
  model.say(w, '?!');
  yield 0.9;
  // Like a mirror, half a beat late
  const copy = function* copy() {
    yield 0.3;
    yield* m.bounce(slime, 18);
    yield* m.act(slime, 'happy', 0.8);
  };
  const lead = function* lead() {
    yield* m.bounce(model, 18);
    yield* m.act(model, 'happy', 0.8);
  };
  yield [lead(), copy()];
  model.say(w, "that's me!");
  yield 1;
  slime.as = null;
  w.dust(slime, 6);
  slime.squash = 0.5;
  slime.say(w, 'blorp!');
  m.hearts(slime, 2);
  m.hearts(model, 1);
  yield* m.act(slime, 'happy', 1);
  return 2;
}

const SCENES = {
  [pairKey('cat', 'dog')]: catAndDog,
  [pairKey('bunny', 'turtle')]: bunnyAndTurtle,
  [pairKey('dino', 'dragon')]: dinoAndDragon,
  [pairKey('raccoon', 'panda')]: raccoonAndPanda,
  [pairKey('raccoon', 'dog')]: raccoonAndDog,
  [pairKey('raccoon', 'fox')]: raccoonAndFox,
  [pairKey('sloth', 'turtle')]: slothAndTurtle,
  [pairKey('spider', 'cat')]: spiderAndCat,
  [pairKey('spider', 'frog')]: spiderAndFrog,
  [pairKey('mole', 'bunny')]: moleAndBunny,
  [pairKey('robot', 'dino')]: robotAndDino,
  [pairKey('chameleon', 'frog')]: chameleonAndFrog,
  [pairKey('octopus', 'chameleon')]: octopusAndChameleon,
  [pairKey('crow', 'raccoon')]: crowAndRaccoon,
  [pairKey('woodpecker', 'sloth')]: woodpeckerAndSloth,
  [pairKey('woodpecker', 'robot')]: woodpeckerAndRobot,
  [pairKey('pigeon', 'dog')]: pigeonAndDog,
  [pairKey('eagle', 'pigeon')]: eagleAndPigeon
};

// The special scene for this pair, or null when they just have ordinary meetings
export function sceneFor(a, b) {
  const has = (kind) => a === kind || b === kind;
  return SCENES[pairKey(a, b)] || (has('ghost') ? ghostBoo : has('slime') ? slimeMimic : null);
}
