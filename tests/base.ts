import assert from 'node:assert/strict';
import { timeBonus, score, stars } from '../src/core/score';
import { pour } from '../src/games/sort/logic';
assert.deepEqual(
  [1, 2, 3].map((t) => timeBonus(t, 1)),
  [300, 150, 0],
);
assert.equal(score(300, 200, true), 700);
assert.equal(stars(900), 3);
assert.equal(pour([[1], [2]], 0, 1, 4), undefined);
import { fight } from '../src/games/tower/logic';
import { challenge } from '../src/core/score';
import { heart } from '../src/games/road/logic';
assert.equal(fight(5, '5'), 0);
assert.equal(fight(5, '÷2'), 2);
assert.equal(heart(24), 4);
assert.equal(challenge(new Date('2026-12-14T15:00:00Z')), '20261215');
