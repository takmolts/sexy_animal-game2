export let ctx: CanvasRenderingContext2D;
let outfits: HTMLImageElement, poses: HTMLImageElement, run: HTMLImageElement;
export function init(
  c: typeof ctx,
  a: typeof poses,
  b: typeof run,
  d: typeof poses,
) {
  outfits = d;
  ctx = c;
  poses = a;
  run = b;
}
export const ink = '#101942',
  yellow = '#ffe441';
export function box(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  r = 8,
  border = ink,
) {
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
export function line(
  x: number,
  y: number,
  u: number,
  v: number,
  col: string,
  w = 3,
) {
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(u, v);
  ctx.stroke();
}
export function label(
  t: string | number,
  x: number,
  y: number,
  size = 17,
  col = 'white',
  edge = ink,
) {
  ctx.font = '900 ' + size + 'px "Noto Sans CJK JP",sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.strokeText(String(t), x, y);
  }
  ctx.fillStyle = col;
  ctx.fillText(String(t), x, y);
}
export function man(x: number, y: number, h = 44, col = ink) {
  box(x, y - h * 0.32, h * 0.35, h * 0.35, col, h);
  for (const [a, b, c, d] of [
    [0, -0.18, 0, 0.2],
    [-0.26, 0.07, 0, -0.1],
    [0.26, 0.07, 0, -0.1],
    [-0.19, 0.48, 0, 0.2],
    [0.19, 0.48, 0, 0.2],
  ])
    line(x + a * h, y + b * h, x + c * h, y + d * h, col, h * 0.09);
}
export let costume = 0;
export function skin(n: number) {
  costume = n;
}
export function hero(x: number, y: number, s: number, f = 4) {
  if (costume >= 3) label(costume === 3 ? '🔥' : '⚡', x, y, s * 0.86);
  if (costume === 1 || costume === 2) {
    const base = costume === 1 ? 4 : 0;
    if (f === 4 || f === 5 || f === 10 || f === 11) {
      f = 16 - costume;
    } else if (f !== 7) {
      const cell =
        base +
        (f >= 0 && f < 4 ? f : f === 8 ? 10 : f === 9 ? 11 : f === 6 ? 9 : 8);
      const w = outfits.width / 4,
        h = outfits.height / 4;
      ctx.drawImage(
        outfits,
        (cell % 4) * w,
        Math.floor(cell / 4) * h,
        w,
        h,
        x - s / 2,
        y - s / 2 + (f < 0 ? Math.sin(f * 1.2) * s * 0.04 : 0),
        s,
        s,
      );
      return;
    }
  }
  const im = f < 0 ? run : poses,
    w = im.width / (f < 0 ? 25 : 4),
    h = im.height / (f < 0 ? 1 : 4);
  ctx.drawImage(
    im,
    f < 0 ? ((-f - 1) % 25) * w : (f % 4) * w,
    f < 0 ? 0 : Math.floor(f / 4) * h,
    w,
    h,
    x - s / 2,
    y - s / 2,
    s,
    s,
  );
}
export function clouds(t: number) {
  ctx.save();
  ctx.globalAlpha = 0.59;
  for (let i = 0; i < 5; i++) {
    const x = ((i * 181 + 50 + t * 7) % 500) - 70,
      y = 130 + i * 72;
    box(x, y, 111, 21, 'white', 16, '');
    box(x - 12, y - 9, 42, 34, 'white', 19, '');
    box(x + 13, y - 7, 51, 28, 'white', 16, '');
  }
  ctx.restore();
}
