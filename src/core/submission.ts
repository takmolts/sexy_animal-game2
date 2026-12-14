import { challenge, counts, timeBonus, score } from './score.ts';
import { rng } from './rng.ts';
import { towers, fight } from '../games/tower/logic.ts';
import { bottles, pour, sorted } from '../games/sort/logic.ts';
import { dojo } from '../games/dojo/logic.ts';
import { parking, step } from '../games/parking/logic.ts';
export interface Submission {
  g: number;
  n: number;
  day: string;
  time: number;
  used: boolean;
  hits: number;
  skill: number;
  moves: number[][];
  levelHash?: string;
}
export async function hashLevel({ g, n, day }: Submission) {
  const bytes = new TextEncoder().encode(
    JSON.stringify({ version: 1, g, n, seed: day ? +day : g * 100000 + n }),
  );
  return Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).slice(0, 8),
    (b) => b.toString(16).padStart(2, '0'),
  ).join('');
}
function requireValid(v: unknown): asserts v {
  if (!v) throw Error('invalid replay');
}
export async function check(a: Submission) {
  const { g, n, day, time, used, hits, moves } = a;
  requireValid(
    Number.isInteger(g) &&
      counts[g] &&
      Number.isInteger(n) &&
      n > 0 &&
      n <= counts[g],
  );
  requireValid(
    day === '' ||
      (day === challenge() &&
        g === [2, 3, 4, 5, 8, 9][rng(+day)(6)] &&
        n === Math.ceil(counts[g] / 2)),
  );
  requireValid(
    time >= 0.15 &&
      time < 7200 &&
      Number.isFinite(time) &&
      Number.isInteger(hits) &&
      hits >= 0 &&
      typeof used === 'boolean' &&
      a.levelHash === (await hashLevel(a)),
  );
  requireValid(
    Array.isArray(moves) &&
      moves.length <= 3000 &&
      moves.every((m) => Array.isArray(m) && m.every(Number.isInteger)),
  );
  const seed = day ? +day : g * 100000 + n;
  let skill = a.skill,
    par = g === 10 ? 3 : 25;
  requireValid(Number.isFinite(skill) && skill >= 0 && skill <= 200);
  if (g === 2) {
    const { t, k } = towers(n, seed);
    let p = 5,
      col = 0;
    for (const [j, i] of moves) {
      requireValid(j === col && t[j]?.[i]);
      p = fight(p, t[j][i]);
      requireValid(p > 0);
      t[j][i] = '';
      if (!t[j].some(Boolean)) col++;
    }
    requireValid(col === t.length && time >= (moves.length - 1) * 0.37);
    skill = (200 * p) / k;
  }
  if (g === 5) {
    const { b, c, solution } = bottles(n, seed);
    let board = b,
      undo = 0;
    const past: number[][][] = [];
    for (const [i, j] of moves) {
      if (i === -1) {
        requireValid(past.length && ++undo <= 5);
        board = past.pop()!;
      } else {
        past.push(board);
        board = pour(board, i, j, c)!;
        requireValid(board);
      }
    }
    requireValid(sorted(board, c) && time >= moves.length * 0.05);
    par = solution.length * 3;
    skill = (200 * solution.length) / past.length - undo * 30;
  }
  if (g === 8) {
    const { cells, w, boss, k } = dojo(n, seed);
    let at = w + 1,
      p = 5;
    for (const [i] of moves) {
      requireValid(
        at !== boss &&
          [1, w].includes(Math.abs(i - at)) &&
          cells[i] !== undefined &&
          cells[i] !== '#',
      );
      if (cells[i]) p = fight(p, cells[i]);
      requireValid(p > 0);
      cells[i] = '';
      at = i;
    }
    requireValid(at === boss && time >= (moves.length - 1) * 0.17);
    skill = (200 * p) / k;
  }
  if (g === 3) {
    const { w, h, cars } = parking(n, seed);
    const optimal = cars.filter((c) => c.l > 1).length;
    let person = 0,
      i = 0;
    for (
      let tick = 0;
      tick <= Math.floor(time * 10) && cars.some((c) => c.l > 1);
      tick++
    ) {
      if (tick) {
        for (const c of [...cars])
          if (c.d) {
            const p = step(c, c.d, cars, w, h);
            if (p === 'out') cars.splice(cars.indexOf(c), 1);
            else if (p === 'stop') c.d = 0;
            else {
              requireValid(
                n < 5 ||
                  p.x !== Math.abs((person % (2 * w - 2)) - (w - 1)) ||
                  p.y !== Math.floor(h / 2),
              );
              c.x += c.d * (1 - c.v);
              c.y += c.d * c.v;
            }
          }
        if (tick % 6 === 0) person++;
      }
      while (moves[i]?.[0] === tick) {
        const [, j, d] = moves[i++],
          c = cars[j];
        requireValid(
          c?.l > 1 &&
            !c.d &&
            Math.abs(d) === 1 &&
            step(c, d, cars, w, h) !== 'stop',
        );
        c.d = d;
      }
    }
    requireValid(i === moves.length && !cars.some((c) => c.l > 1));
    par = optimal * 3;
    skill = (200 * optimal) / i;
  }
  if (g === 4) requireValid(time >= (3000 + (n - 1) * 125) / 100);
  if (g === 9) requireValid(time >= (150 + (n - 1) * 6.25) / 4);
  return {
    points: score(
      g === 4 || g === 9 ? Math.max(0, 300 - hits * 100) : timeBonus(time, par),
      skill,
      used,
    ),
    verified: [2, 3, 5, 8].includes(g),
  };
}
