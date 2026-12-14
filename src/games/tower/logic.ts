import { rng, shuffle } from '../../core/rng.ts';
export function fight(k: number, t: string) {
  let v = +t.slice(1);
  switch (t[0]) {
    case '×':
      return k * v;
    case '÷':
      return Math.floor(k / v);
    case '−':
      return k - v;
    case '+':
      return k + v;
    default:
      return k > +t ? k + +t : 0;
  }
}
export function best(k: number, rooms: string[]): number[] {
  if (!rooms.some(Boolean)) return [k];
  let out = [0];
  rooms.forEach((v, i) => {
    if (!v) return;
    const next = fight(k, v);
    if (next <= 0) return;
    const a = rooms.slice();
    a[i] = '';
    const [value, ...path] = best(next, a);
    if (value > out[0]) out = [value, i, ...path];
  });
  return out;
}
export function towers(stage: number, seed: number) {
  const r = rng(seed),
    t: string[][] = [];
  let k = 5;
  for (let j = 0; j < 1 + Math.floor(stage / 12); j++) {
    const a = [
      String(k - 1 - r(Math.ceil(k * 0.35))),
      String(k + 1 + r(Math.floor(k / 3))),
    ];
    if (stage >= 2 && stage <= 5) a.push(String(stage - 1));
    if (stage >= 6 && j === 0) a.push('×2');
    if (stage > 20 && j === 1) a.push('÷2');
    if (stage > 10) a.push('+' + (2 + r(9)));
    if (stage > 30 && j < 3) a.push(String(Math.floor(0.7 * k)));
    k = best(k, a)[0];
    t.push(shuffle(a, r));
  }
  return { t, k };
}
