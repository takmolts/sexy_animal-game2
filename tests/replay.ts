import { check, hashLevel, Submission } from '../src/core/submission';
import { bottles } from '../src/games/sort/logic';
import assert from 'node:assert/strict';
const a: Submission = {
  g: 5,
  n: 1,
  day: '',
  time: 15,
  used: true,
  hits: 0,
  skill: 0,
  moves: bottles(1, 500001).solution,
};
a.levelHash = await hashLevel(a);
assert.deepEqual(await check(a), { points: 700, verified: true });
await assert.rejects(check({ ...a, moves: a.moves.slice(0, -1) }));
await assert.rejects(check({ ...a, levelHash: 'invalid' }));
await assert.rejects(check({ ...a, time: 0 }));
await assert.rejects(check({ ...a, n: 51 }));
import { best, towers } from '../src/games/tower/logic';
import { dojo, path } from '../src/games/dojo/logic';
import { parking, exit, step } from '../src/games/parking/logic';
for (const g of [2, 3, 8]) {
  const moves: number[][] = [];
  if (g === 2) {
    let power = 5;
    towers(25, 200025).t.forEach((col, i) => {
      const [next, ...order] = best(power, col);
      for (const j of order) moves.push([i, j]);
      power = next;
    });
  }
  if (g === 3) {
    const { cars, w, h } = parking(1, 300001);
    let tick = 0;
    while (cars.length) {
      const { c, d } = exit(cars, w, h)!;
      moves.push([tick, cars.indexOf(c), d]);
      while (step(c, d, cars, w, h) !== 'out') {
        tick++;
        c.x += d * (1 - c.v);
        c.y += d * c.v;
      }
      tick++;
      cars.splice(cars.indexOf(c), 1);
    }
  }
  if (g === 8) {
    const { cells, boss, w } = dojo(1, 800001);
    let at = w + 1,
      k = 5;
    while (at !== boss) {
      const j = cells.findIndex(
        (v, i) => +v && +v < k && path(cells, w, at, i).length,
      );
      for (const i of path(cells, w, at, j)) moves.push([i]);
      k += +cells[j];
      cells[j] = '';
      at = j;
    }
  }
  const record = { ...a, g, n: g === 2 ? 25 : 1, moves, time: 150 };
  record.levelHash = await hashLevel(record);
  assert((await check(record)).verified);
  await assert.rejects(check({ ...record, moves: moves.slice(0, -1) }));
}
