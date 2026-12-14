import { Session, Point, dist } from '../core/play';
import { ctx, box, hero, label, line, man, ink, yellow } from '../core/draw';
import { room, bullet, advance } from './shot/logic';
import { collision, course, fans, heart } from './road/logic';
export function shoot(s: Session) {
  const { targets, hp } = room(s.stage, s.seed);
  let b: ReturnType<typeof bullet> | undefined,
    shots = 0,
    tick = 0,
    carry = 0;
  const max = hp + 2;
  const aim = (p: Point, q: Point) => Math.atan2(p.y - q.y, p.x - q.x);
  s.up = (p, q) => {
    if (b || dist(p, q) < 14) return;
    b = bullet(aim(p, q));
    shots++;
    s.sound(265);
  };
  s.frame = (dt) => {
    s.status = '残り ' + (max - shots) + ' 発';
    box(180, 326, 344, 490, '#303876');
    box(180, 326, 328, 472, '#abe6ff');
    hero(82, 484, 60, b ? 5 : 4);
    if (!b && s.start && s.pointer) {
      const test = bullet(aim(s.start, s.pointer));
      let post = 0;
      for (let i = 0; i < 390 && post < 51; i++) {
        advance(test);
        if (test.bounces) post++;
        if (i % 6 === 0) box(test.x, test.y, 5, 5, 'white', 4, '');
      }
      line(s.start.x, s.start.y, s.pointer.x, s.pointer.y, '#ff3e71', 5);
    }
    carry += dt * 240;
    while (carry >= 1) {
      carry--;
      tick++;
      if (!b) continue;
      advance(b);
      if (b.bounces && dist(b, { x: 85, y: 484 }) < 18) return s.end(false);
      for (const a of targets)
        if (a.hp && tick - a.last >= 48 && dist(a, b) < 22) {
          if (a.hp < 0) return s.end(false);
          a.hp--;
          a.last = tick;
          s.sound(130);
          if (targets.every((v) => v.hp <= 0))
            return s.end(true, (200 * hp) / shots);
        }
      if (b.bounces >= 10) {
        b = undefined;
        if (shots === max) return s.end(false);
      }
    }
    if (b) box(b.x, b.y, 11, 11, yellow);
    for (const a of targets)
      if (a.hp) {
        man(a.x, a.y, 44, a.hp < 0 ? 'white' : ink);
        if (a.hp > 1) label(a.hp, a.x, a.y - 29);
        if (a.hp < 0) line(a.x - 9, a.y - 16, a.x + 9, a.y - 16, 'red');
      }
  };
}
function skyline(t: number) {
  for (let i = -1; i < 12; i++) {
    let h = 70 + (((i + 11) * 73) % 108),
      x = i * 42 - ((t * 12) % 42);
    box(x, 492 - h / 2, 41, h, '#639edb', 2, '');
    for (let j = 20; j < h; j += 17)
      line(x - 10, 492 - j, x + 10, 492 - j, '#abeaff', 5);
  }
}
export function money(s: Session) {
  const { items, length, max } = course(s.stage, s.seed);
  let cash = 5,
    height = 0,
    stack = 0,
    reset = 0,
    flash = 0,
    upper = false;
  const steps: Point[] = [];
  s.move = (p) => {
    if (s.start && Math.abs(p.y - s.start.y) > 28) upper = p.y < s.start.y;
  };
  s.frame = (dt) => {
    const pos = s.time * 100;
    skyline(s.time);
    box(180, 548, 380, 112, '#304375');
    line(0, 492, 360, 492, yellow, 8);
    if (s.pointer) {
      stack += dt;
      while (stack >= 0.12 && height < 21 && cash > 0) {
        cash--;
        height++;
        stack -= 0.12;
        steps.push({ x: pos, y: height });
        s.sound(350);
      }
    } else stack = 0;
    if (reset && pos >= reset) {
      height = reset = 0;
    }
    for (const a of steps) {
      const x = a.x - pos + 110;
      if (x > 0) box(x, 492 - a.y * 16 + 8, 21, 15, '#59cb74', 2);
    }
    for (const a of items) {
      const x = a.x - pos + 110,
        h = a.h;
      if (x > 415 || x < -40 || (a.done && a.type === 'cash')) continue;
      if (a.type === 'cash') {
        box(x, 466 - a.elevation * 16, 44, 34, '#17bb6b');
        label('+' + h, x, 465 - a.elevation * 16);
        if (a.elevation)
          label(a.elevation + '段〜', x, 425 - a.elevation * 16, 12);
      } else if (a.type === 'fork') {
        for (const d of [-1, 1]) {
          box(x, 417 + d * 34, 55, 60, d < 0 ? '#08ca75' : '#ff4665');
          label((d < 0 ? '+' : '−') + h, x, 417 + d * 34);
        }
        label(upper ? '▲' : '▼', 111, 245);
      } else {
        const y = 492 - h * 16;
        if (a.type === 'bar') box(x, y - 16, 37, 42, '#ff4981');
        else
          box(
            x,
            492 - h * 8,
            40,
            h * 16,
            a.type === 'spike' ? '#fa4764' : '#e28d41',
            3,
          );
        label(a.type === 'bar' ? h + '–' + (h + 2) : h, x, y - 49, 17, yellow);
      }
      if (x <= 110 && !a.done) {
        a.done = true;
        if (a.type === 'cash') {
          if (height >= a.elevation) {
            cash += h;
            s.sound(780);
          }
        } else if (a.type === 'fork') {
          cash += upper ? h : -h;
          upper = false;
        } else {
          if (collision(a.type, height, h)) {
            cash -= Math.ceil(cash * 0.3);
            s.hits++;
            flash = pos + 48;
            s.sound(120);
          }
          reset = pos + 32;
        }
      }
    }
    hero(110, 459 - height * 16, 68, -1 - (Math.floor(s.time * 24) % 25));
    if (flash > pos) label('−30%', 170, 290, 25, '#ff5076');
    label('あと ' + Math.ceil((length - pos) / 100) + ' 秒', 180, 105, 20);
    s.status = cash * 10 + ' 万円　' + height + ' 段';
    if (cash <= 0 || pos >= length) s.end(cash > 0, (200 * cash) / max);
  };
}
export function hearts(s: Session) {
  const { items, length, ref } = fans(s.stage, s.seed);
  let life = 16,
    x = 0,
    cool = 0,
    followers = 0;
  const shots: { x: number; z: number; p: number }[] = [];
  s.down = s.move = (p) =>
    (x = Math.max(-1.35, Math.min(1.35, (p.x - 180) / 104)));
  s.frame = (dt) => {
    const pos = s.time * 4;
    const project = (lane: number, z: number) => {
      const scale = 1 / (1 + z * 0.105);
      return { x: 180 + lane * 104 * scale, y: 75 + 411 * scale, scale };
    };
    ctx.fillStyle = '#21c49b';
    ctx.fillRect(0, 100, 360, 540);
    for (let i = 0; i < 106; i++) {
      const y = 100 + i * 5,
        w = (y - 75) * 0.85;
      line(180 - w / 2, y, 180 + w / 2, y, '#515784', 6);
    }
    for (let i = 0; i < 25; i++)
      for (const d of [-0.5, 0.5]) {
        const a = project(d, i * 2 - (pos % 2));
        line(a.x, a.y, a.x, a.y + 15 * a.scale, 'white', 4 * a.scale);
      }
    cool -= dt;
    if (cool <= 0) {
      shots.push({ x, z: 0, p: heart(life) });
      cool = 0.25;
    }
    for (const b of shots) {
      b.z += dt * 16;
      if (b.z > 25) continue;
      for (const a of items) {
        if (
          a.done ||
          Math.abs(a.z - pos - b.z) > 0.85 ||
          Math.abs(a.x - b.x) > (a.big ? 0.82 : 0.34) ||
          a.panel
        )
          continue;
        a.amount += b.p;
        b.z = 60;
        if (a.amount >= a.c) {
          life += a.c;
          a.done = true;
          followers++;
          s.sound(900);
        }
        break;
      }
      if (b.z < 25) {
        const p = project(b.x, b.z);
        label('♥', p.x, p.y - 30 * p.scale, 24 * p.scale, '#ff3673', '');
      }
    }
    while (shots.length && shots[0].z >= 25) shots.shift();
    for (const a of items.slice().reverse()) {
      const z = a.z - pos;
      if (a.done || z > 36) continue;
      const p = project(a.x, z),
        h = p.scale * (a.big ? 123 : 69);
      if (a.panel) {
        for (const d of [-1, 1]) {
          const q = project(d * 0.8, z);
          box(q.x, q.y - h / 2, h * 2, h, d === a.x ? '#03d782' : '#ff4765');
          label(d === a.x ? '+10' : '−10', q.x, q.y - h / 2, h * 0.4);
        }
      } else {
        man(p.x, p.y - h / 2, h);
        label(
          a.c - a.amount,
          p.x,
          p.y - h - 14,
          Math.max(11, h * 0.31),
          yellow,
        );
        box(p.x, p.y - h - 3, h, 5, ink);
        if (a.amount)
          box(p.x, p.y - h - 3, (h * a.amount) / a.c, 4, '#ff386e', 3, '');
      }
      if (z <= 0) {
        a.done = true;
        if (a.panel) life += x * a.x > 0 ? 10 : -10;
        else if (Math.abs(x - a.x) < (a.big ? 0.85 : 0.4)) {
          life -= a.c - a.amount;
          s.hits++;
        }
      }
    }
    for (let i = 0; i < Math.min(followers, 30); i++)
      man(
        180 + x * 50 + ((i % 10) - 4.5) * 19,
        523 + Math.floor(i / 10) * 23,
        28,
      );
    hero(180 + x * 104, 446, 95, Math.floor(s.time * 10) % 4);
    label('♥ ' + life, 180 + x * 104, 382, 18, '#ff72ac');
    s.status = 'あと ' + Math.ceil(length - pos) + ' m';
    if (life <= 0 || pos >= length) s.end(life > 0, (200 * life) / ref);
  };
}
