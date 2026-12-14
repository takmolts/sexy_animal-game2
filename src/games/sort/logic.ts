import { rng, shuffle } from '../../core/rng.ts';
type Board = number[][];
export function pour(b: Board, i: number, j: number, c: number) {
  let a = b[i],
    d = b[j],
    x = a?.at(-1);
  if (
    !d ||
    x === undefined ||
    i === j ||
    d.length >= c ||
    (d.length && d.at(-1) !== x)
  )
    return;
  let next = b.slice();
  a = next[i] = a.slice();
  d = next[j] = d.slice();
  while (a.at(-1) === x && d.length < c) d.push(a.pop()!);
  return next;
}
export const sorted = (b: Board, c: number) =>
  b.every((a) => !a.length || (a.length === c && a.every((x) => x === a[0])));
export function solve(b: Board, c: number, limit = 4000) {
  const seen = new Set<string>();
  function visit(board: Board): number[][] | undefined {
    if (sorted(board, c)) return [];
    if (seen.size >= limit) return;
    const k = board
      .map((a) => a.join('.'))
      .sort()
      .join('/');
    if (seen.has(k)) return;
    seen.add(k);
    for (const empty of [false, true])
      for (let i = 0; i < b.length; i++) {
        const a = board[i];
        if (!a.length || (empty && a.every((x) => x === a[0]))) continue;
        for (let j = 0; j < b.length; j++) {
          if (empty !== !board[j].length) continue;
          const n = pour(board, i, j, c);
          if (n) {
            const path = visit(n);
            if (path) return [[i, j], ...path];
          }
          if (empty) break;
        }
      }
  }
  return visit(b);
}
export function bottles(stage: number, seed: number) {
  const c = stage > 40 ? 5 : 4,
    n =
      stage <= 10
        ? 3 + Math.floor(stage / 4)
        : stage <= 30
          ? 6 + Math.floor((stage - 11) / 7)
          : 9 + Math.floor((stage - 31) / 5),
    r = rng(seed);
  for (let t = 0; ; t++) {
    const colors = shuffle(
      Array.from({ length: n * c }, (_, i) => i % n),
      r,
    );
    const b = Array.from({ length: n }, (_, i) =>
      colors.slice(i * c, i * c + c),
    );
    if (t >= 8) {
      const order = shuffle(
        b.map((_, i) => i),
        r,
      );
      order.forEach(
        (x, i) => (b[i] = [...Array(c - 1).fill(x), order[(i + 1) % n]]),
      );
    }
    if (b.some((a) => new Set(a).size === 1)) continue;
    b.push([], []);
    const solution = solve(b, c, 500);
    if (solution) return { b, c, solution };
  }
}
