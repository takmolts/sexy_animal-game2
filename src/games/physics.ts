import { ctx, box, line, label, hero, man, ink, yellow } from '../core/draw';
import { Session, Point, dist } from '../core/play';
import { chamber } from './pins/logic';
import { guard } from './guard/logic';
import type M from 'matter-js';
function block(b: M.Body, color: string) {
  ctx.beginPath();
  for (const v of b.vertices) ctx.lineTo(v.x, v.y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ink;
  ctx.stroke();
}
export function pins(s: Session, food: boolean) {
  const a = chamber(food, s.stage, s.seed);
  let hint = -1,
    steps = 0,
    walk = 0;
  const colors: Record<string, string> = {
    gold: yellow,
    meat: '#ff5264',
    veg: '#7ae545',
    raw: '#969999',
    water: '#00ccff',
    lava: '#ff4900',
    stone: '#968581',
    trash: '#111127',
  };
  s.hint = () => (hint = a.solution.find((i) => !a.pins[i].out) ?? -1);
  s.down = (p) => {
    const i = a.pins.findIndex(
      (v) =>
        !v.out && Math.abs(v.x - p.x) < a.width / 2 && Math.abs(v.y - p.y) < 30,
    );
    if (i < 0 || walk) return;
    hint = -1;
    s.sound(370);
    a.pull(i);
    s.replay.push([i]);
  };
  s.frame = (dt) => {
    let status = 0;
    while (steps < Math.floor(s.time * 60)) {
      status = a.tick();
      steps++;
    }
    if (status < 0) return s.end(false);
    if (status > 0) {
      walk += dt;
      if (walk > 0.85)
        return s.end(true, food ? (200 * a.amount) / a.total : 200);
    }
    s.status = food
      ? a.amount + ' / ' + a.target + ' 個'
      : '残り ' + a.pins.filter((v) => !v.out).length + ' 本';
    box(180, 289, 320, 432, '#233568', 15);
    a.walls.forEach((b) => block(b, '#7484b2'));
    a.pins.forEach(({ x, y, out, kind }, i) => {
      if (out) return;
      const c = hint === i ? '#89ff3c' : yellow;
      box(x, y, a.width, 9, c);
      box(x + a.width * 0.32, y, 23, 23, c, 20);
      box(x + a.width * 0.32, y, 10, 10, ink);
      if (kind === 'raw') label('生', x, y - 65);
      if (i === hint) label('▼', x, y - 78, 20, c);
    });
    for (const b of a.balls) {
      const { x, y } = b.position,
        r = b.circleRadius || 6;
      box(x, y, r * 2, r * 2, colors[b.label], r, '');
      if (b.label === 'gold') {
        box(x, y, 48, 12, '#ff9d22');
        label('★', x, y, 18, yellow);
      }
    }
    hero(
      food ? 180 : 47 + walk * 140,
      food ? 542 : 469,
      food ? 96 : 66,
      food ? 9 : walk ? -1 - Math.floor(walk * 20) : 4,
    );
    if (a.enemy && !a.defeated) {
      man(180, 475, 49);
      label('マグマで敵を倒せ！', 180, 322, 16, yellow);
    }
    if (food && s.stage >= 10)
      label('赤・緑を先に入れて、生の具を煮よう', 180, 322, 14);
  };
}
export function protect(s: Session) {
  const a = guard(s.stage, s.seed),
    points: Point[] = [];
  let left = a.ink,
    active = false,
    t = 0,
    start = 0;
  s.par = 3;
  s.down = (p) => {
    if (!active) {
      start = s.time;
      s.move!(p);
    }
  };
  s.move = (p) => {
    if (active || p.y >= 488 || p.y < 70) return;
    const q = points.at(-1),
      d = q ? dist(p, q) : 0;
    if (
      q &&
      a.sleepers.some((v) => {
        const t = Math.min(
          1,
          Math.max(
            0,
            ((v.x - q.x) * (p.x - q.x) + (v.y - q.y) * (p.y - q.y)) / (d * d),
          ),
        );
        return (
          dist(v, { x: q.x + t * (p.x - q.x), y: q.y + t * (p.y - q.y) }) < 23
        );
      })
    )
      return;
    if (q && d < 5) return;
    if (a.sleepers.some((v) => dist(v, p) < 24)) return;
    if (d > left) {
      s.up?.(p, p);
      return;
    }
    points.push(p);
    left -= d;
  };
  s.up = () => {
    if (!active) {
      active = true;
      a.launch(points);
      s.par = 3;
      start = s.time - start;
    }
  };
  let elapsed = 0;
  s.frame = (dt) => {
    if (active) {
      elapsed += dt;
      while (t < elapsed * 60) {
        const v = a.tick();
        t++;
        if (v) {
          s.time = start;
          return s.end(v > 0, (200 * left) / a.ink);
        }
      }
    }
    s.status = active
      ? Math.ceil(10 - t / 60) + ' 秒'
      : 'インク ' + Math.floor(left);
    box(180, 85, 321, 13, ink);
    if (left > 0)
      box(
        20 + (160 * left) / a.ink,
        85,
        (320 * left) / a.ink,
        9,
        yellow,
        5,
        '',
      );
    box(180, 535, 380, 94, '#58bf71');
    for (const p of a.hives) {
      for (let i = -2; i <= 2; i++)
        box(p.x, p.y + i * 9, 52 - i * i * 6, 13, '#ffa229');
      box(p.x, p.y + 6, 14, 13, ink);
    }
    for (const p of a.sleepers) {
      hero(p.x, p.y - 4, 50, 8);
      label('Zzz', p.x, p.y - 30, 12);
    }
    if (!active)
      points
        .slice(1)
        .forEach((q, i) => line(points[i].x, points[i].y, q.x, q.y, ink, 6));
    for (const b of a.world.bodies)
      if (!b.isStatic && !b.circleRadius)
        for (const part of b.parts.length > 1 ? b.parts.slice(1) : [b])
          block(part, ink);
    if (a.falling || a.explosion) {
      const { x, y } = a.bomb.position;
      if (a.explosion) box(x, y, 120, 120, '#ff6323aa', 60);
      else {
        box(x, y, 21, 21, ink);
        label('✦', x + 6, y - 11, 14, yellow);
      }
    }
    for (const b of a.bees) {
      let { x, y } = b.position;
      box(x, y - 5, 8, 6, 'white', 5, '');
      box(x, y, 12, 8, yellow);
      line(x, y - 3, x, y + 3, ink, 2);
    }
  };
}
