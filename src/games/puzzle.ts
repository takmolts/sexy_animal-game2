import { Session, dist } from '../core/play';
import { ctx, box, label, hero, man, ink, yellow, line } from '../core/draw';
import { towers, best, fight } from './tower/logic';
import { parking, exit, occupies, step } from './parking/logic';
import { dojo, path } from './dojo/logic';
export function tower(s: Session) {
  const { t, k } = towers(s.stage, s.seed);
  let power = 5,
    j = 0,
    h = -1,
    until = 0;
  const y = (i: number) => 510 - i * 85;
  s.hint = () => (h = best(power, t[j])[1] ?? -1);
  s.down = (p) => {
    if (s.time < until || Math.abs(p.x - 151) > 47) return;
    const i = Math.round((510 - p.y) / 85),
      a = t[j][i];
    if (!a) return;
    s.replay.push([j, i]);
    power = fight(power, a);
    t[j][i] = '';
    h = -1;
    s.sound(150);
    until = s.time + 0.38;
    if (power <= 0) return s.end(false);
    if (!t[j].some(Boolean)) j++;
    if (j === t.length) s.end(true, (200 * power) / k);
  };
  s.frame = () => {
    if (t[j].length < 5) {
      label('コージの力', 180, 117, 14, yellow);
      label(power, 180, 162, 40);
    }
    s.status = '塔 ' + (j + 1) + ' / ' + t.length;
    box(180, 570, 350, 20, ink);
    hero(52, 515, 78, s.time < until ? 5 : 4);
    label(power, 52, 456, 20, yellow);
    t.slice(j, j + 3).forEach((a, col) => {
      let x = 151 + col * 105;
      ctx.globalAlpha = col ? 0.53 : 1;
      a.forEach((v, i) => {
        box(
          x,
          y(i),
          97,
          83,
          i === h && !col ? yellow : v ? '#effaff' : '#547496',
        );
        if (!v) return;
        if (+v) man(x, y(i) + 13, 43);
        label(
          v,
          x,
          y(i) - (+v ? 22 : 0),
          20,
          +v ? (+v < power ? '#75ff9c' : '#ff6565') : yellow,
        );
      });
      ctx.globalAlpha = 1;
    });
  };
}
export function park(s: Session) {
  let { w, h, cars } = parking(s.stage, s.seed);
  let moves = 0,
    tick = 0,
    person = 0,
    hint: ReturnType<typeof exit>;
  const size = Math.min(312 / w, 415 / h),
    x0 = 180 - (size * w) / 2,
    y0 = 328 - (size * h) / 2,
    optimal = cars.filter((c) => c.l > 1).length;
  const X = (x: number) => x0 + size * x,
    Y = (y: number) => y0 + size * y,
    row = Math.floor(h / 2);
  const pedestrian = () => Math.abs((person % (2 * w - 2)) - (w - 1));
  s.par = optimal * 3;
  s.hint = () => (hint = exit(cars, w, h));
  s.up = (p, q) => {
    let c = cars.find((a) =>
      occupies(a, Math.floor((p.x - x0) / size), Math.floor((p.y - y0) / size)),
    );
    if (!c || c.l === 1 || c.d) return;
    const a = q.x - p.x,
      b = q.y - p.y,
      d = c.v ? b : a;
    if (Math.abs(d) < 14 || Math.abs(d) < Math.abs(c.v ? a : b)) return;
    if (step(c, Math.sign(d), cars, w, h) === 'stop') return;
    moves++;
    hint = undefined;
    c.d = Math.sign(d);
    s.replay.push([tick, cars.indexOf(c), c.d]);
    s.sound(220);
  };
  s.frame = () => {
    while (tick < Math.floor(s.time * 10)) {
      tick++;
      for (const c of [...cars])
        if (c.d) {
          const p = step(c, c.d, cars, w, h);
          if (p === 'out') cars.splice(cars.indexOf(c), 1);
          else if (p === 'stop') c.d = 0;
          else {
            if (s.stage >= 5 && p.x === pedestrian() && p.y === row)
              return s.end(false);
            c.x += c.d * (1 - c.v);
            c.y += c.d * c.v;
          }
        }
      if (tick % 6 === 0) person++;
    }
    if (!cars.some((c) => c.l > 1)) return s.end(true, (200 * optimal) / moves);
    s.status = moves + ' 手';
    hero(180, 87, 55);
    box(180, 328, w * size + 34, h * size + 34, '#283854', 16);
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++)
        box(X(i + 0.5), Y(j + 0.5), size - 1, size - 1, '#607a96', 3, '');
    cars.forEach((c, i) => {
      ctx.save();
      ctx.translate(X(c.x + (c.v ? 1 : c.l) / 2), Y(c.y + (c.v ? c.l : 1) / 2));
      ctx.rotate((c.v * Math.PI) / 2);
      const a = size * c.l - 5,
        b = size - 5;
      box(
        0,
        0,
        a,
        b,
        c.l === 1
          ? '#bbb'
          : hint?.c === c
            ? yellow
            : ['#ff615e', '#00dcbc', '#4dbbff', '#ffad36'][i % 4],
      );
      if (c.l > 1) {
        box(0, 0, a * 0.59, b * 0.86, ink, 5);
        label(hint?.c === c ? (hint.d > 0 ? '→' : '←') : '↔', 0, 0, 19);
        for (const d of [-1, 1])
          line(d * a * 0.43, -b * 0.22, d * a * 0.43, b * 0.22, '#fff', 3);
      }
      ctx.restore();
    });
    if (s.stage >= 5)
      man(X(pedestrian() + 0.5), Y(row + 0.5), size * 0.85, 'white');
    label('▼ EXIT', 180, Y(h) + 24);
  };
}
export function dungeon(s: Session) {
  const { cells, w, boss, k } = dojo(s.stage, s.seed);
  let at = w + 1,
    power = 5,
    iso = true,
    queue: number[] = [],
    next = 0,
    hint = -1;
  const project = (i: number) => {
    const x = (i % w) - (at % w),
      y = Math.floor(i / w) - Math.floor(at / w);
    return {
      x: 180 + (iso ? (x - y) * 32 : x * 39),
      y: 314 + (iso ? (x + y) * 19 : y * 39),
    };
  };
  s.key = (key) => {
    const d: Record<string, number> = {
      w: -w,
      a: -1,
      s: w,
      d: 1,
      ArrowUp: -w,
      ArrowDown: w,
      ArrowLeft: -1,
      ArrowRight: 1,
    };
    if (d[key] && cells[at + d[key]] !== '#') queue = [at + d[key]];
  };
  s.down = (p) => {
    if (p.y < 118) {
      iso = !iso;
      return;
    }
    let id = at;
    cells.forEach((v, i) => {
      if (dist(project(i), p) < dist(project(id), p)) id = i;
    });
    queue = path(cells, w, at, id);
  };
  s.hint = () => {
    const paths = cells
      .map((v, i) => (+v && +v < power ? path(cells, w, at, i) : []))
      .filter((a) => a.length)
      .sort((a, b) => a.length - b.length);
    hint = paths[0]?.[0] ?? -1;
  };
  s.frame = () => {
    if (queue.length && s.time > next) {
      at = queue.shift()!;
      hint = -1;
      s.replay.push([at]);
      next = s.time + 0.18;
      if (cells[at]) {
        power = fight(power, cells[at]);
        cells[at] = '';
        s.sound(240);
      }
      if (power <= 0 || at === boss) return s.end(power > 0, (200 * power) / k);
    }
    s.status = '力 ' + power;
    cells.forEach((v, i) => {
      const { x, y } = project(i);
      if (x < -35 || x > 395 || y < 125 || y > 565) return;
      ctx.save();
      ctx.translate(x, y);
      if (iso) {
        ctx.scale(1.65, 1);
        ctx.rotate(Math.PI / 4);
      }
      box(
        0,
        0,
        iso ? 26 : 38,
        iso ? 26 : 38,
        i === hint ? yellow : v === '#' ? '#354984' : '#fff3c3',
        3,
        '#5375ac',
      );
      ctx.restore();
    });
    cells.forEach((v, i) => {
      const { x, y } = project(i);
      if (!+v || y < 125 || y > 565) return;
      if (v.startsWith('+')) {
        label(v, x, y, 16, yellow);
        return;
      }
      man(x, y, 28);
      label(
        (i === boss ? '王' : '') + v,
        x,
        y - 15,
        14,
        +v < power ? '#74ff90' : '#ff6675',
      );
    });
    hero(180, 308, 43, queue.length ? 13 : 12);
    box(180, 91, 142, 38, 'white');
    label(iso ? '真上から見る' : '斜めから見る', 180, 90, 15, ink, '');
  };
}
