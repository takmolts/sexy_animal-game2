export const counts = [0, 100, 50, 25, 25, 50, 100, 50, 25, 25, 50];
export const timeBonus = (t: number, par: number) =>
  Math.max(0, Math.min(300, Math.floor(450 - (150 * t) / par)));
export const score = (t: number, s: number, h: boolean) =>
  Math.min(h ? 700 : 1000, 500 + t + Math.max(0, Math.min(200, Math.floor(s))));
export const stars = (s: number) => +(s > 0) + +(s >= 700) + +(s >= 900);
export const challenge = (date = new Date()) =>
  new Date(+date + 32400000).toISOString().slice(0, 10).replaceAll('-', '');
