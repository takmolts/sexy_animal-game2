import { box, label, hero, yellow } from '../../core/draw';
import { Session } from '../../core/play';
import { bottles, pour, solve, sorted } from './logic';
export function sort(s: Session) {
  let { c, b, solution } = bottles(s.stage, s.seed);
  let pourTime = -1,
    from = 0,
    to = 0;
  const history: number[][][] = [],
    cols = b.length <= 5 ? 5 : Math.ceil(b.length / 2),
    gap = 330 / cols;
  let selected = -1,
    undo = 5,
    hint: number[] = [],
    shake = -1,
    until = 0,
    stuck = false;
  const X = (i: number) =>
    180 +
    gap *
      ((i % cols) -
        (Math.min(cols, b.length - Math.floor(i / cols) * cols) - 1) / 2);
  const Y = (i: number) =>
    b.length <= 5 ? 320 : 230 + Math.floor(i / cols) * 190;
  s.par = solution.length * 3;
  s.hint = () => {
    hint = solve(b, c)?.[0] || [];
    selected = -1;
    stuck = !hint.length;
  };
  s.down = ({ x, y }) => {
    hint = [];
    if (y > 515 && undo && history.length) {
      b = history.pop()!;
      undo--;
      selected = -1;
      stuck = false;
      s.replay.push([-1]);
      return;
    }
    const j = b.findIndex(
      (_, i) => Math.abs(X(i) - x) < gap / 2 && Math.abs(Y(i) - y) < 85,
    );
    if (j < 0) return;
    if (selected === -1) {
      if (b[j].length) selected = j;
      return;
    }
    const i = selected;
    selected = -1;
    if (i === j) return;
    const n = pour(b, i, j, c);
    if (!n) {
      shake = j;
      until = s.time + 0.32;
      return;
    }
    pourTime = s.time;
    from = i;
    to = j;
    s.sound(820);
    s.replay.push([i, j]);
    history.push(b);
    b = n;
    if (sorted(b, c))
      s.end(true, (200 * solution.length) / history.length - 30 * (5 - undo));
    else if (
      !b.some((a, i) => a.length && b.some((_, j) => pour(b, i, j, c)))
    ) {
      stuck = true;
      if (!undo) s.end(false);
    }
  };
  s.frame = () => {
    s.status = history.length + ' 手';
    hero(298, 107, 75, stuck ? 7 : selected < 0 ? 10 : 11);
    label(stuck ? '手詰まり！もどす？' : '味をそろえよう', 136, 102);
    b.forEach((a, i) => {
      const x =
          X(i) +
          (shake === i && s.time < until ? 4 * Math.sin(s.time * 80) : 0),
        y = Y(i) - (selected === i ? 14 : 0),
        w = gap * 0.74;
      box(x, y, w, 139, selected === i ? yellow : '#e9fbff', 12);
      box(x, y, w - 7, 130, '#172759', 10, '');
      a.forEach((v, k) => {
        const h = 126 / c,
          py = y + 63 - (k + 0.5) * h,
          hide = s.stage > 20 && k < a.length - 1 && k === 1;
        box(
          x,
          py,
          w - 9,
          h - 1,
          hide
            ? '#555'
            : '#ff4077 #ac633b #ffefd3 #55c924 #ffdf20 #687aff #682630 #00d8ab #ab58ff #dda37d #ff9023 #0bc8ff'.split(
                ' ',
              )[v],
          4,
          '',
        );
        label(hide ? '？' : '苺茶乳抹香藍炭瓜葡紅芒水'[v], x, py, 13);
      });
      box(x, y - 70, w + 5, 9, 'white');
      if (hint.includes(i))
        label(hint[0] === i ? '①' : '②', x, y - 91, 23, yellow);
    });
    const progress = (s.time - pourTime) * 2;
    if (progress < 1) {
      const x = X(from) + (X(to) - X(from)) * progress,
        y =
          Y(from) +
          (Y(to) - Y(from)) * progress -
          80 -
          39 * Math.sin(progress * Math.PI);
      box(x, y, 13, 18, yellow);
    }
    box(180, 547, 160, 40, 'white');
    label('↶ もどす  × ' + undo, 180, 546, 16, '#152451', '');
  };
}
