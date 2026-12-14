import { rng, shuffle } from '../../core/rng.ts';
export type Car = { x: number; y: number; v: number; l: number; d: number };
export function occupies(c: Car, x: number, y: number) {
  return (
    x >= c.x &&
    y >= c.y &&
    x < c.x + (c.v ? 1 : c.l) &&
    y < c.y + (c.v ? c.l : 1)
  );
}
export function step(c: Car, d: number, cars: Car[], w: number, h: number) {
  const m = d === 1 ? c.l : -1,
    x = c.x + m * (1 - c.v),
    y = c.y + m * c.v;
  if (x < 0 || y < 0 || x >= w || y >= h) return 'out';
  if (cars.some((a) => occupies(a, x, y))) return 'stop';
  return { x, y };
}
export function exit(cars: Car[], w: number, h: number) {
  for (const c of cars)
    if (c.l > 1)
      for (const d of [-1, 1]) {
        const copy = { ...c };
        for (;;) {
          const p = step(copy, d, cars, w, h);
          if (p === 'out') return { c, d };
          if (p === 'stop') break;
          copy.x += d * (1 - c.v);
          copy.y += d * c.v;
        }
      }
}
export function parking(stage: number, seed: number) {
  const w = 6 + Math.floor(stage / 8),
    h = 8 + Math.floor(stage / 6),
    r = rng(seed);
  const cars: Car[] = [];
  if (stage >= 9) cars.push({ x: 1, y: 2, v: 0, l: 1, d: 0 });
  for (let t = 0; t < 500 && cars.length < 8 + Math.floor(stage * 0.8); t++) {
    let c = { x: r(w), y: r(h), v: r(2), l: r(4) ? 2 : 3, d: 0 };
    if (c.x + (c.v ? 1 : c.l) > w || c.y + (c.v ? c.l : 1) > h) continue;
    if (
      (c.v && c.y <= Math.floor(h / 2) && c.y + c.l > Math.floor(h / 2)) ||
      (!c.v && c.y === Math.floor(h / 2))
    )
      continue;
    if (
      Array.from({ length: c.l }, (_, i) =>
        cars.some((a) => occupies(a, c.x + i * (1 - c.v), c.y + i * c.v)),
      ).some(Boolean)
    )
      continue;
    if (exit([c, ...cars], w, h)?.c === c) cars.push(c);
  }
  return { w, h, cars: shuffle(cars, r) };
}
