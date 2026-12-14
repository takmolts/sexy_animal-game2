import M from 'matter-js';
import { rng } from '../../core/rng.ts';
import { Point, dist } from '../../core/play.ts';
export function guard(stage: number, seed: number) {
  const r = rng(seed),
    engine = M.Engine.create(),
    world = engine.world;
  const mid = 130 + r(100),
    count = stage < 31 ? 1 : stage < 41 ? 2 : 3;
  const sleepers = Array.from({ length: count }, (_, i) => ({
    x: mid + (i - (count - 1) / 2) * 50,
    y: 472,
  }));
  const hives = [{ x: 40 + r(270), y: 131 }];
  if (stage > 12) hives.push({ x: mid > 180 ? 42 : 318, y: 300 });
  const span = 30 * count + 14,
    ink = 450 + count * 65;
  const sample = [
    { x: mid - span, y: 486 },
    { x: mid - span, y: 412 },
    { x: mid + span, y: 412 },
    { x: mid + span, y: 486 },
  ];
  const bees: M.Body[] = [];
  M.Composite.add(
    world,
    M.Bodies.rectangle(180, 508, 400, 40, { isStatic: true }),
  );
  function launch(points: Point[]) {
    const parts = points.slice(1).map((q, i) => {
      const p = points[i];
      return M.Bodies.rectangle(
        (p.x + q.x) / 2,
        (p.y + q.y) / 2,
        dist(p, q) + 5,
        6,
        { angle: Math.atan2(q.y - p.y, q.x - p.x) },
      );
    });
    if (parts.length)
      M.Composite.add(
        world,
        M.Body.create({ parts, friction: 1, density: 0.02 }),
      );
  }
  const bomb = M.Bodies.circle(mid, 100, 10, {
    density: 0.00015,
    collisionFilter: { group: -1 },
  });
  let fuse = 0,
    falling = false,
    blast = 0;
  let ticks = 0;
  function tick() {
    if (stage >= 11 && ticks === 160) {
      falling = true;
      M.Composite.add(world, bomb);
    }
    if (falling) {
      if (bomb.position.y > 200 && bomb.speed < 1) fuse++;
      if (fuse >= 90) {
        falling = false;
        blast = ticks;
        M.Composite.remove(world, bomb);
        if (sleepers.some((p) => dist(p, bomb.position) < 60)) return -1;
        for (const b of bees)
          if (dist(b.position, bomb.position) < 60)
            M.Body.setVelocity(b, { x: 0, y: -6 });
      }
    }
    if (ticks % 6 === 0 && ticks < 6 * (20 + (stage % 21)))
      for (const p of hives) {
        const b = M.Bodies.circle(p.x + r(12) - 6, p.y, 4, {
          collisionFilter: { group: -1 },
          restitution: 0.55,
          frictionAir: 0.09,
          density: 0.0001,
        });
        bees.push(b);
        M.Composite.add(world, b);
      }
    for (const [index, b] of bees.entries()) {
      if (b.speed > 2.2) M.Body.setSpeed(b, 2.2);
      const p = b.position,
        q = sleepers.reduce((a, c) => (dist(a, p) < dist(c, p) ? a : c));
      if (Math.abs(p.x - q.x) < 21 && Math.abs(p.y - q.y) < 14) return -1;
      const angle =
        Math.atan2(q.y - p.y, q.x - p.x) +
        0.34 * Math.sin(ticks * 0.1 + (index % 7));
      M.Body.applyForce(b, p, {
        x: b.mass * 0.00052 * Math.cos(angle),
        y: b.mass * (0.00052 * Math.sin(angle) - 0.001),
      });
    }
    M.Engine.update(engine, 1000 / 60);
    return ++ticks >= 600 ? 1 : 0;
  }
  return {
    bomb,
    get falling() {
      return falling;
    },
    get explosion() {
      return blast > 0 && ticks - blast < 12;
    },
    sleepers,
    hives,
    ink,
    sample,
    bees,
    launch,
    tick,
    world,
  };
}
