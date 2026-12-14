export function rng(seed: number) {
  return (n: number) => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
  };
}
export function shuffle<T>(a: T[], r: ReturnType<typeof rng>) {
  for (let i = a.length - 1; i; i--) {
    let j = r(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
