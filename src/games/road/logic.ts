import { rng } from '../../core/rng.ts';
export function course(stage: number, seed: number) {
  const r = rng(seed),
    length = 3000 + (stage - 1) * 125,
    items = [];
  let max = 5;
  for (let x = 360; x < length - 50; x += 320 + r(130)) {
    const type =
      x === 360
        ? 'wall'
        : stage >= 13 && r(6) === 0
          ? 'fork'
          : stage >= 7 && r(4) === 0
            ? 'bar'
            : r(5) === 0
              ? 'spike'
              : 'wall';
    const h = type === 'spike' ? 1 : 2 + r(3 + Math.floor(stage / 6)),
      bonus = h + 2 + r(5);
    items.push(
      {
        x: x - 166,
        type: 'cash',
        h: bonus,
        done: false,
        elevation: type === 'wall' ? Math.min(h, 1 + r(3)) : 0,
      },
      { x, type, h, done: false, elevation: 0 },
    );
    max += bonus + (type === 'bar' ? 0 : type === 'fork' ? h : -h);
  }
  return { length, items, max };
}
export function collision(type: string, height: number, h: number) {
  return type === 'bar' ? height >= h && height <= h + 2 : height < h;
}
export const heart = (life: number) => Math.max(1, Math.floor(Math.sqrt(life)));
export function fans(stage: number, seed: number) {
  const r = rng(seed),
    length = 150 + (stage - 1) * 6.25,
    items = [];
  let ref = 16;
  for (let z = 13; z < length - 3; z += 10) {
    const x = r(3) - 1,
      panel = r(4) === 0,
      big = stage > 15 && r(5) === 0,
      c = panel ? 10 : Math.ceil(Math.sqrt(ref) * (big ? 9 : 3 + r(4)));
    items.push({
      x: panel ? (r(2) ? 1 : -1) : x,
      z,
      c,
      panel,
      big,
      amount: 0,
      done: false,
    });
    ref += c;
  }
  return { length, items, ref };
}
