import M from 'matter-js';
import { rng, shuffle } from '../../core/rng.ts';
export function chamber(food: boolean, stage: number, seed: number) {
  const r = rng(seed),
    engine = M.Engine.create(),
    world = engine.world;
  const kinds = shuffle(
    food
      ? stage < 10
        ? ['meat', 'veg', 'trash']
        : ['meat', 'veg', 'trash', 'raw']
      : stage <= 15
        ? ['water', 'lava', 'gold']
        : ['water', 'lava', 'gold', 'trash'],
    r,
  );
  const enemy = !food && stage % 3 === 0;
  const solution = (
    food
      ? ['meat', 'veg', 'raw']
      : enemy
        ? ['lava', 'water', 'gold']
        : ['water', 'lava', 'gold']
  )
    .map((t) => kinds.indexOf(t))
    .filter((i) => i >= 0);
  const width = 300 / kinds.length;
  function wall(x: number, y: number, w: number, h: number, angle = 0) {
    const b = M.Bodies.rectangle(x, y, w, h, { angle, isStatic: true });
    M.Composite.add(world, b);
    return b;
  }
  const walls = [
    wall(78, 461, 9, 99),
    wall(282, 461, 9, 99),
    wall(180, 510, 324, 14),
    wall(24, 302, 12, 420),
    wall(336, 302, 12, 420),
    wall(77, 383, 140, 12, 0.56),
    wall(283, 383, 140, 12, -0.56),
  ];
  for (let i = 1; i < kinds.length; i++)
    walls.push(wall(30 + i * width, 180, 8, 200));
  const balls: M.Body[] = [];
  const pins = kinds.map((kind, i) => {
    const x = 30 + (i + 0.5) * width,
      y = 180 + r(3) * 42;
    const b = wall(x, y, width, 9);
    const count = kind === 'gold' ? 1 : 8 + r(5);
    for (let j = 0; j < count; j++) {
      const a = M.Bodies.circle(
        x + (count === 1 ? 0 : ((j % 4) - 1.5) * 14),
        y - 18 - Math.floor(j / 4) * 14,
        kind === 'gold' ? 12 : 6,
        { label: kind, friction: 0.001, restitution: 0.12 },
      );
      balls.push(a);
      M.Composite.add(world, a);
    }
    return { x, y, b, kind, out: false, count };
  });
  const total = pins.reduce(
      (a, p) => a + (p.kind === 'trash' ? 0 : p.count),
      0,
    ),
    target = Math.ceil(total * (0.6 + stage * 0.004));
  let defeated = false,
    wrong = false;
  let state = 0,
    water = false,
    safe = false,
    ready = false,
    amount = 0,
    elapsed = 0;
  function pull(i: number) {
    const p = pins[i];
    if (!p || p.out || state) return;
    p.out = true;
    M.Composite.remove(world, p.b);
    elapsed = 0;
    if (p.kind === 'water') {
      water = true;
      if (enemy && !defeated) wrong = true;
      if (defeated) safe = true;
    }
    if (enemy && p.kind === 'lava' && !water) defeated = true;
    if (p.kind === 'lava' && water) safe = true;
    if (p.kind === 'meat' || p.kind === 'veg') ready = true;
    if (p.kind === 'raw' && ready)
      for (const a of balls) if (a.label === 'raw') a.label = 'veg';
    if (safe)
      for (const a of balls)
        if (a.label === 'lava' || a.label === 'water') a.label = 'stone';
  }
  function tick() {
    if (state) return state;
    M.Engine.update(engine, 1000 / 60);
    elapsed++;
    amount = 0;
    for (const a of balls) {
      if (a.position.y < 439) continue;
      if (a.label === 'lava' && defeated) continue;
      if (['trash', 'lava', 'raw'].includes(a.label)) return (state = -1);
      if (a.label === 'gold') return (state = safe && !wrong ? 1 : -1);
      if (food && Math.abs(a.position.x - 180) < 115) amount++;
    }
    if (food && amount >= target && elapsed > 95) state = 1;
    return state;
  }
  return {
    enemy,
    get defeated() {
      return defeated;
    },
    pull,
    tick,
    solution,
    pins,
    walls,
    balls,
    width,
    total,
    target,
    get amount() {
      return amount;
    },
  };
}
