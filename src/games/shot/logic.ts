import { rng } from '../../core/rng.ts';
export function bullet(angle: number) {
  return {
    x: 85,
    y: 484,
    vx: (Math.cos(angle) * 1400) / 720,
    vy: (Math.sin(angle) * 1400) / 720,
    bounces: 0,
  };
}
export function advance(b: ReturnType<typeof bullet>) {
  b.x += b.vx;
  b.y += b.vy;
  if (b.x < 21 || b.x > 339) {
    b.x = b.x < 21 ? 42 - b.x : 678 - b.x;
    b.vx *= -1;
    b.bounces++;
  }
  if (b.y < 95 || b.y > 557) {
    b.y = b.y < 95 ? 190 - b.y : 1114 - b.y;
    b.vy *= -1;
    b.bounces++;
  }
}
export function room(stage: number, seed: number) {
  const r = rng(seed);
  for (;;) {
    const angle = (-(30 + r(480) / 10) * Math.PI) / 180,
      b = bullet(angle),
      targets: { x: number; y: number; hp: number; last: number }[] = [];
    const hp = 1 + Math.floor(stage / 40),
      count = 2 + Math.floor(stage / 26);
    for (let i = 1; i <= 800 && targets.length < count; i++) {
      advance(b);
      if (
        i > 55 &&
        (stage <= 10 ||
          targets.length === 0 ||
          b.bounces >= Math.ceil(targets.length / 2)) &&
        b.y < 429 &&
        b.x > 46 &&
        b.x < 314 &&
        b.y > 134 &&
        targets.every((a) => Math.hypot(a.x - b.x, a.y - b.y) > 93)
      ) {
        targets.push({ x: b.x, y: b.y, hp, last: -100 });
      }
    }
    if (targets.length < count) continue;
    if (stage > 20) targets.push({ x: 272, y: 500, hp: -1, last: -100 });
    const test = bullet(angle);
    let hit = false;
    for (let i = 0; i < 3500 && test.bounces < 10; i++) {
      advance(test);
      if (
        (stage > 20 && Math.hypot(test.x - 272, test.y - 500) < 23) ||
        (i > 40 && Math.hypot(test.x - 85, test.y - 484) < 20)
      ) {
        hit = true;
        break;
      }
    }
    if (!hit) return { angle, targets, hp };
  }
}
