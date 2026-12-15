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

const SCENES = {
  [pairKey('cat', 'dog')]: catAndDog,
  [pairKey('bunny', 'turtle')]: bunnyAndTurtle,
  [pairKey('dino', 'dragon')]: dinoAndDragon
};

// The special scene for this pair, or null when they just have ordinary meetings
export function sceneFor(a, b) {
  return SCENES[pairKey(a, b)] || (a === 'ghost' || b === 'ghost' ? ghostBoo : null);
}
