import assert from 'node:assert/strict';
import { bottles, pour, sorted } from '../src/games/sort/logic';
for (let i = 1; i <= 50; i++) {
  let { b, c, solution } = bottles(i, 500000 + i);
  for (let [x, y] of solution) b = pour(b, x, y, c)!;
  assert(sorted(b, c));
}
console.log('G5 OK');
import { towers, best } from '../src/games/tower/logic';
import { parking, exit } from '../src/games/parking/logic';
import { dojo, path } from '../src/games/dojo/logic';
for (let i = 1; i <= 50; i++) {
  const { t, k } = towers(i, 200000 + i);
  assert(k > 0 && t.reduce((p, a) => best(p, a)[0], 5) === k);
  if (i > 25) continue;
  const { cars, w, h } = parking(i, 300000 + i);
  while (cars.some((c) => c.l > 1))
    cars.splice(cars.indexOf(exit(cars, w, h)!.c), 1);
  const d = dojo(i, 800000 + i);
  let power = 5,
    at = d.w + 1;
  while (at !== d.boss) {
    const j = d.cells.findIndex(
      (v, j) => +v && +v < power && path(d.cells, d.w, at, j).length,
    );
    assert(j >= 0);
    power += +d.cells[j];
    at = j;
    d.cells[j] = '';
  }
}
console.log('G2 G3 G8 OK');
import './physics';
import { room, bullet, advance } from '../src/games/shot/logic';
import { fans, course, heart, collision } from '../src/games/road/logic';
for (let n = 1; n <= 100; n++) {
  const { targets, angle } = room(n, 600000 + n);
  const b = bullet(angle);
  for (let i = 0; i < 850 && targets.some((v) => v.hp > 0); i++) {
    advance(b);
    for (const a of targets)
      if (Math.hypot(a.x - b.x, a.y - b.y) < 22) {
        assert(a.hp >= 0);
        a.hp = 0;
      }
  }
  assert(targets.every((v) => v.hp <= 0));
  if (n <= 25) {
    const a = course(n, 400000 + n);
    assert(a.max >= 10);
    let money = 5;
    for (const v of a.items) {
      if (v.type === 'cash' || v.type === 'fork') {
        assert(money > v.elevation);
        money += v.h;
      } else if (v.type !== 'bar') money -= v.h;
      assert(money > 0);
    }
    assert.equal(money, a.max);
    const f = fans(n, 900000 + n);
    let l = 16;
    for (const v of f.items) {
      assert(v.panel || v.c <= heart(l) * 12);
      l += v.c;
    }
    assert.equal(l, f.ref);
  }
}
assert(collision('bar', 4, 3) && !collision('wall', 4, 4));
console.log('G4 G6 G9 OK');
