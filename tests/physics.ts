import { chamber } from '../src/games/pins/logic';
import { guard } from '../src/games/guard/logic';
import assert from 'node:assert/strict';
for (let n = 1; n <= 100; n++) {
  for (const g of n <= 50 ? [1, 7] : [1]) {
    const a = chamber(g === 7, n, g * 100000 + n);
    let v = 0;
    for (const i of a.solution) {
      a.pull(i);
      for (let t = 0; t < 35; t++) v = a.tick();
    }
    for (let t = 0; t < 180; t++) v = a.tick();
    assert.equal(v, 1, 'G' + g + ' ' + n);
  }
  if (n <= 50)
    for (const ok of [true, false]) {
      const a = guard(n, 1000000 + n);
      a.launch(ok ? a.sample : []);
      let v = 0;
      for (let t = 0; t < 600 && !v; t++) v = a.tick();
      assert.equal(v, ok ? 1 : -1, 'G10 ' + n);
    }
}
console.log('G1 G7 G10 OK');
