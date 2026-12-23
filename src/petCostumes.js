// The wardrobe. Any pet can wear any costume, and each costume teaches it one trick.
// draw: on top of the head, given its middle (x, y) and half its width and height
// trick: what the pet does with it, now and then or when clicked
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const nearby = (p, w, reach) => w.pets.filter((o) => o !== p && !o.meeting && !o.air && !o.asleep && !o.busy && (o.flies || o.z < 1) && Math.abs(o.x - p.x) < reach);
const other = (p, w) => (p.x - w.minX > w.maxX - p.x ? -1 : 1); // the side with more room
const at = (p) => (p.flies ? { tx: p.x, tz: p.z } : {});
const cheer = (p, dur = 1.2) => p.start('happy', { dur, ...at(p) });

export const COSTUMES = [
  {
    id: 'ninja', name: 'Ninja', desc: 'Vanishes in a puff of smoke and turns up somewhere else',
    draw(b, x, y, rx, ry, t) {
      const by = y - Math.max(ry * 0.62, Math.min(ry, 4.4));
      b.line([x - rx, by, x - rx - 5, by + 1 + Math.sin(t * 5), x - rx - 8, by - 1 + Math.sin(t * 5 + 1) * 2], 1.6, '#e23b4e');
      b.line([x - rx, by + 0.6, x - rx - 4, by + 4, x - rx - 7, by + 4 + Math.sin(t * 5 + 2)], 1.4, '#a8233a');
      b.line([x - rx * 0.96, by, x + rx * 0.9, by], 2.8, '#e23b4e');
      b.dot(x + rx * 0.15, by - 1, 3, 2, '#dfe6f2');
    },
    trick(p, w) {
      p.say(w, 'nin nin!');
      w.smoke(p, 12);
      p.start('vanish', { dur: 1.1, ...at(p), then: () => {
        p.x = clamp(p.x + other(p, w) * rand(180, 420), w.minX, w.maxX);
        p.anchor = p.x;
        w.smoke(p, 12);
        p.start('happy', { dur: 1, ...at(p) });
        p.say(w, 'hi-ya!');
      } });
    }
  },
  {
    id: 'wizard', name: 'Wizard', desc: 'Casts a spell that makes the others jump for joy',
    draw(b, x, y, rx, ry) {
      const by = y - ry * 0.72;
      b.poly([x - rx * 0.72, by, x - 4, by - 12, x - 0.5, by - 8, x + rx * 0.72, by], '#5b46c9');
      b.line([x - rx - 1, by + 0.4, x + rx + 1, by + 0.4], 2.2, '#4634a3');
      b.line([x - rx * 0.6, by - 1.6, x + rx * 0.6, by - 1.6], 1.4, '#ffd166');
      b.dot(x - 1, by - 6, 2, 2, '#ffe9a8');
    },
    trick(p, w) {
      p.say(w, 'abra...', '#d9ccff');
      p.start(p.flies ? 'hover' : 'idle', { dur: 0.9, ...at(p), then: () => {
        p.say(w, '...cadabra!', '#ffd166');
        w.sparks(p, 16);
        cheer(p);
        nearby(p, w, 420).slice(0, 4).forEach((o) => {
          w.sparks(o, 7);
          if (o.flies) cheer(o);
          else o.jump(0, 40, () => cheer(o, 0.8));
        });
      } });
    }
  },
  {
    id: 'astronaut', name: 'Astronaut', desc: 'Forgets about gravity for a while',
    draw(b, x, y, rx, ry) {
      const c = b.ctx;
      const h = ry + 3.4;
      c.strokeStyle = '#eef3fa';
      c.lineWidth = 1.7;
      c.beginPath();
      c.ellipse(x, y - 1, rx + 2.8, h, 0, 0, Math.PI * 2);
      c.stroke();
      b.line([x - rx * 0.7, y + ry + 1.6, x + rx * 0.7, y + ry + 1.6], 2.4, '#ff8a3c');
      b.line([x - rx * 0.9, y - ry * 0.7, x - rx * 0.4, y - ry - 0.6], 1.3, '#8fd3ff');
    },
    trick(p, w) {
      const down = () => {
        const home = { x: clamp(p.x + p.face * 40, w.minX, w.maxX), z: p.flies ? 14 : 0, speed: 46 };
        p.soar(w, { ...home, act: 'float', then: () => {
          w.dust(p, 5);
          p.say(w, 'one small step');
          cheer(p);
        } });
      };
      p.say(w, '3, 2, 1...');
      p.soar(w, { x: p.x + other(p, w) * rand(60, 160), z: p.z + rand(120, 190), speed: 52, act: 'float', then: down });
    }
  },
  {
    id: 'pirate', name: 'Pirate', desc: 'Digs up treasure',
    draw(b, x, y, rx, ry) {
      const by = y - ry * 0.7;
      b.poly([x - rx - 3, by - 3, x - rx * 0.4, by - 6.5, x + rx * 0.5, by - 6.5, x + rx + 3, by - 3, x + rx * 0.7, by + 1.2, x - rx * 0.7, by + 1.2], '#262a3d');
      b.line([x - rx - 2, by - 2.6, x, by + 0.8, x + rx + 2, by - 2.6], 1.2, '#ffd166');
      b.dot(x - 1, by - 5, 3, 2, '#ffffff');
      b.dot(x, by - 3, 1, 1, '#ffffff');
    },
    trick(p, w) {
      p.say(w, 'X marks it!');
      const dig = (n) => {
        w.dust(p, 6);
        if (n) {
          p.start(p.flies ? 'hover' : 'happy', { dur: 0.45, ...at(p), then: () => dig(n - 1) });
          return;
        }
        w.emit({ type: 'item', item: 'chest', x: p.x + p.face * 34 * w.size, z: 0, lane: p.lane, max: 12 });
        w.sparks({ x: p.x + p.face * 34 * w.size, z: -10, lane: p.lane }, 8);
        p.say(w, 'arrr, gold!', '#ffd166');
        cheer(p, 1.6);
      };
      if (p.flies) p.soar(w, { x: p.x, z: 12, speed: 90, then: () => dig(4) });
      else dig(4);
    }
  },
  {
    id: 'hero', name: 'Hero', desc: 'Puts on a cape and flies to the rescue',
    draw(b, x, y, rx, ry, t) {
      const f = Math.sin(t * 6) * 1.4;
      const top = y + ry * 0.7;
      b.poly([x - rx * 0.2, top, x - rx - 8, top + 2 + f, x - rx - 10, top + 9 + f, x - rx * 0.6, top + 6], '#e23b4e');
      b.line([x - rx * 0.6, top + 0.4, x + rx * 0.5, top + 0.8], 1.8, '#e23b4e');
      b.dot(x + rx * 0.4, top, 2, 2, '#ffd166');
      // A little curl, as heroes have
      b.line([x + rx * 0.1, y - ry, x + rx * 0.5, y - ry - 3, x + rx * 0.75, y - ry + 0.6], 1.3, '#2b2f45');
    },
    trick(p, w) {
      const side = other(p, w);
      const far = clamp(p.x + side * rand(380, 760), w.minX, w.maxX);
      const high = rand(110, 200);
      p.say(w, 'up and away!');
      p.soar(w, { x: p.x + (far - p.x) * 0.25, z: high, speed: 330, act: 'wing', then: () =>
        p.soar(w, { x: p.x + (far - p.x) * 0.75, z: high, speed: 420, act: 'wing', then: () =>
          p.soar(w, { x: far, z: p.flies ? 20 : 0, speed: 330, act: 'wing', then: () => {
            w.dust(p, 8);
            p.say(w, 'ta-da!');
            cheer(p);
          } }) }) });
    }
  },
  {
    id: 'party', name: 'Party', desc: 'Throws confetti, and everybody nearby joins in',
    draw(b, x, y, rx, ry) {
      const by = y - ry * 0.74;
      b.poly([x - 4.6, by + 0.6, x + 0.6, by - 11, x + 4.8, by + 0.6], '#ff5fa2');
      b.line([x - 3, by - 2.4, x + 3.4, by - 3.6], 1.5, '#ffe066');
      b.line([x - 1.4, by - 6, x + 2, by - 6.6], 1.3, '#5cf2e3');
      b.el(x + 0.6, by - 11, 1.9, 1.9, '#ffe066');
    },
    trick(p, w) {
      p.say(w, 'party!', '#ff9ecb');
      w.confetti(p, 26);
      cheer(p, 2);
      nearby(p, w, 360).slice(0, 5).forEach((o) => cheer(o, 1.6));
    }
  },
  {
    id: 'crown', name: 'Royal', desc: 'Expects everybody to bow',
    draw(b, x, y, rx, ry) {
      const by = y - ry * 0.78;
      const h = Math.min(6.4, rx * 0.72);
      b.poly([x - h, by + 1, x - h - 0.6, by - 6, x - h * 0.45, by - 2.6, x, by - 7.4, x + h * 0.45, by - 2.6, x + h + 0.6, by - 6, x + h, by + 1], '#ffcf3f');
      b.dot(x - 0.5, by - 2, 2, 2, '#e23b4e');
      b.dot(x - h * 0.7, by - 1, 1, 1, '#4cc9f0');
      b.dot(x + h * 0.6, by - 1, 1, 1, '#4cc9f0');
    },
    trick(p, w) {
      p.say(w, 'ahem.', '#ffd166');
      const court = nearby(p, w, 380).slice(0, 5);
      court.forEach((o) => {
        o.face = p.x >= o.x ? 1 : -1;
        o.start('sad', { dur: 2, ...at(o), then: () => o.start(o.flies ? 'hover' : 'idle', { dur: 0.5, ...at(o) }) }); // head down
      });
      p.start(p.flies ? 'hover' : 'idle', { dur: 1.1, ...at(p), then: () => {
        p.say(w, court.length ? 'you may rise' : 'nobody?!', '#ffd166');
        if (court.length) cheer(p);
        else p.start('hmph', { dur: 1.4, ...at(p) });
      } });
    }
  },
  {
    id: 'chef', name: 'Chef', desc: 'Bakes a cake and puts it down for everybody',
    draw(b, x, y, rx, ry) {
      const by = y - ry * 0.74;
      b.el(x - 3.4, by - 6.4, 3.8, 3.4, '#ffffff');
      b.el(x + 3.4, by - 6.4, 3.8, 3.4, '#ffffff');
      b.el(x, by - 7.6, 4, 3.6, '#ffffff');
      b.line([x - 3.6, by - 1.8, x + 3.6, by - 1.8], 4, '#eef1f6');
      b.line([x - 4.4, by + 0.4, x + 4.4, by + 0.4], 1.2, '#c4ccda');
    },
    trick(p, w) {
      p.say(w, 'a pinch of...');
      p.start(p.flies ? 'hover' : 'happy', { dur: 1.3, ...at(p), then: () => {
        w.smoke(p, 5);
        w.emit({ type: 'item', item: 'cake', x: p.x + p.face * 36 * w.size, z: 0, lane: p.lane, max: 12 });
        p.say(w, 'cake!', '#ff9ecb');
        cheer(p, 1.6);
        nearby(p, w, 300).slice(0, 3).forEach((o) => o.say(w, 'yum!'));
      } });
    }
  }
];

const BY_ID = new Map(COSTUMES.map((c) => [c.id, c]));

export const costume = (id) => BY_ID.get(id) || null;
