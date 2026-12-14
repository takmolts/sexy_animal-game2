import { rng, shuffle } from '../../core/rng.ts';
export function dojo(stage: number, seed: number) {
  const w = 9 + 2 * Math.floor(stage / 8),
    r = rng(seed),
    cells = Array<string>(w * w).fill('#');
  function dig(i: number) {
    cells[i] = '';
    for (const d of shuffle([1, -1, w, -w], r)) {
      const j = i + d * 2;
      if (
        j > w &&
        j < w * (w - 1) &&
        j % w > 0 &&
        j % w < w - 1 &&
        Math.abs((i % w) - (j % w)) <= 2 &&
        cells[j] === '#'
      ) {
        cells[i + d] = '';
        dig(j);
      }
    }
  }
  dig(w + 1);
  const spaces = shuffle(
    cells.map((_, i) => i).filter((i) => !cells[i] && i !== w + 1),
    r,
  );
  // Keep the boss in a dead end, so it can never block a pickup.
  const boss = spaces.find(
    (i) => [1, -1, w, -w].filter((d) => !cells[i + d]).length === 1,
  )!;
  const items = spaces
    .filter((i) => i !== boss)
    .slice(0, 7 + Math.floor(stage * 0.65));
  let k = 5;
  for (const i of items) {
    cells[i] = String(1 + r(4));
    k += +cells[i];
  }
  if (stage >= 4) {
    const item = items[0];
    cells[item] = '+' + cells[item];
  }
  cells[boss] = String(k - 3);
  return { cells, w, boss, k: k + +cells[boss] };
}
export function path(cells: string[], w: number, start: number, end: number) {
  const q = [[start]],
    seen = new Set([start]);
  for (const a of q) {
    const i = a.at(-1)!;
    if (i === end) return a.slice(1);
    if (cells[i]) continue;
    for (const d of [1, -1, w, -w]) {
      const j = i + d;
      if (!seen.has(j) && cells[j] !== '#') {
        seen.add(j);
        q.push([...a, j]);
      }
    }
  }
  return [];
}
