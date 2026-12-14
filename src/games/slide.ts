// A turn tilts the whole floor. Resolve the front piece first.
export const dirs = [-6, 1, 6, -1];
export type State = {
  hero: number;
  block: number;
  stars: number;
  open: boolean;
};
export function initial(map: string): State {
  return {
    hero: map.indexOf('@'),
    block: map.indexOf('B'),
    stars: 2 ** map.split('*').length / 2 - 1,
    open: false,
  };
}
export function turn(map: string, s: State, d: number) {
  const next = { ...s };
  function slide(piece: 'hero' | 'block') {
    let i = next[piece];
    if (i < 0) return;
    while (true) {
      const j = i + d;
      if (
        !map[j] ||
        (Math.abs(d) === 1 && Math.floor(i / 6) !== Math.floor(j / 6)) ||
        map[j] === '#' ||
        (map[j] === 'X' && !s.open) ||
        j === next.hero ||
        j === next.block
      )
        break;
      i = j;
      if (piece === 'hero' && map[i] === '*')
        next.stars &= ~(1 << (map.slice(0, i).split('*').length - 1));
      if (map[i] === 'o') break;
    }
    next[piece] = i;
  }
  if ((s.block - s.hero) * d > 0) {
    slide('block');
    slide('hero');
  } else {
    slide('hero');
    slide('block');
  }
  if ([next.hero, next.block].some((i) => map[i] === 'S')) next.open = true;
  return next;
}
export function solveSlide(map: string, start = initial(map)) {
  const queue = [{ s: start, path: '' }],
    seen = new Set<number>();
  for (const { s, path } of queue) {
    if (!s.stars && map[s.hero] === 'G') return path;
    const key =
      ((s.stars * 2 + Number(s.open)) * 37 + s.hero) * 37 + s.block + 1;
    if (seen.has(key)) continue;
    seen.add(key);
    dirs.forEach((d, i) => queue.push({ s: turn(map, s, d), path: path + i }));
  }
}
export const boards = [
  '###@.*' + '..#...' + '..#...' + '...G#.' + '...#..' + '#.....',
  '..*..*' + '......' + '##..@.' + 'G.....' + '.#...#' + '....##',
  '...##G' + '.@*#..' + '....#.' + '*.#.#.' + '...#..' + '#.....',
  '*#.#.G' + '.#.*..' + '...*.#' + '..#...' + '...@.#' + '...#..',
  '#.....' + '..##..' + '..#...' + 'o...*.' + '.#....' + 'G@....',
  '.G#o..' + '......' + '..#...' + '.#....' + '@...*o' + '..#.*.',
  '..*#..' + '.o.#..' + '..#.#.' + '.*..@G' + '....o.' + '.#..*.',
  '.@.#.o' + '..o##.' + '..o..G' + '...*..' + '..#..#' + '**....',
  '..*.B.' + '.#G...' + '....#.' + '.@..#.' + '......' + '#...#.',
  '...B.#' + '*..###' + '.#*#..' + '......' + '......' + '..#G.@',
  '....#.' + '.....#' + '......' + '@.G...' + '.##..*' + '..*.B.',
  '*#.#B.' + '.G#.*.' + '.#.*#.' + '@##..#' + '......' + '......',
  '.@..##' + 'G..XS.' + '.*....' + '..#...' + '....#.' + '##.#..',
  '.#S*G.' + '.....@' + '#.....' + '##..X.' + '*.....' + '.#..o.',
  '.S#...' + 'o..X.G' + '....*.' + '#.#...' + '.@*.#.' + '.....*',
  '#*..GS' + '*.....' + 'o...o.' + 'X.#..@' + '..*.#.' + '..#...',
  'BX...*' + '....G.' + '..#.#.' + '#....S' + '..#...' + '..@...',
  'S@#.o.' + '......' + '*.##*#' + '......' + '.B#.##' + '...X.G',
  'o*G.#.' + '#S...#' + '....oX' + '##..#.' + '..@B..' + '.....*',
  '.@.G.o' + '#B.X..' + '#*o...' + '##....' + '.S.#..' + '#**#..',
];
