import assert from 'node:assert/strict';
import { boards, dirs, initial, solveSlide, turn } from '../src/games/slide';
assert.equal(new Set(boards).size, 20);
for (const [i, map] of boards.entries()) {
  assert.equal(map.length, 36);
  let s = initial(map);
  const path = solveSlide(map)!;
  assert.equal(
    path.length,
    [3, 5, 7, 10, 5, 8, 11, 14, 6, 9, 12, 16, 7, 10, 14, 17, 10, 14, 18, 23][i],
  );
  for (const d of path) {
    s = turn(map, s, dirs[+d]);
    assert.notEqual(s.hero, s.block);
    assert.notEqual(map[s.hero], '#');
  }
  assert.equal(s.stars, 0);
  assert.equal(map[s.hero], 'G');
  if (map.includes('S'))
    assert.equal(solveSlide(map.replace('S', '.')), undefined);
  for (const feature of ['B', 'o'])
    if (map.includes(feature))
      assert(
        (solveSlide(map.replaceAll(feature, '.'))?.length ?? Infinity) >
          path.length,
      );
}
