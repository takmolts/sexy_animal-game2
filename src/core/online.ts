// ランキング(sexy_animal の server.py の /api/)。miniapp-games(/games/)と同じく名前 + token 方式。
// - API の場所はページからの相対 ../api/(/sexy_animal/<game>/ から /sexy_animal/api/)。VITE_API_BASE で変えられる
// - file:// で開いたとき(オフライン版)は使わない。サーバーにつながらないときは自己ベストだけ出す
import { challenge } from './score';

export interface Pending {
  g: number;
  n: number;
  day: string;
  points: number;
  timeMs: number;
}
export interface Row {
  pos: number;
  nickname: string;
  skin: string;
  mine: boolean;
  points: number;
}

export const api = location.protocol.startsWith('http')
  ? new URL(import.meta.env.VITE_API_BASE || '../api/', location.href)
  : null;

async function call(
  path: string,
  opts: { method?: string; body?: unknown; token?: string } = {},
) {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.token) headers.Authorization = 'Bearer ' + opts.token;
  const res = await fetch(new URL(path, api!), {
    method: opts.method || 'GET',
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok && json !== null, json };
}

let pending: Promise<void> | undefined;
export function sync(
  data: {
    nickname: string;
    skin: number;
    token?: string;
    pendingSubmissions: Pending[];
  },
  save: () => void,
) {
  if (!api || !navigator.onLine) return Promise.resolve();
  return (pending ??= (async () => {
    const profile = { name: data.nickname, skin: data.skin };
    if (data.token) {
      const r = await call('users/me', {
        method: 'PATCH',
        body: profile,
        token: data.token,
      });
      if (r.status === 401) data.token = undefined;
      else if (!r.ok) return;
    }
    if (!data.token) {
      const r = await call('users', { method: 'POST', body: profile });
      if (!r.ok) return;
      data.token = r.json.token;
      save();
    }
    while (data.pendingSubmissions.length) {
      const r = await call('anokoji/scores', {
        method: 'POST',
        body: data.pendingSubmissions[0],
        token: data.token,
      });
      if (r.status === 401) {
        data.token = undefined;
        save();
        break;
      }
      // 400 は受け付けられない記録なので捨てる。それ以外の失敗は次の機会に送り直す
      if (!r.ok && r.status !== 400) break;
      data.pendingSubmissions.shift();
      save();
    }
  })()
    .catch(() => {})
    .finally(() => (pending = undefined)));
}
export async function leaderboard(id: number, token?: string) {
  if (!api) return;
  const q = new URLSearchParams({
    kind: id === 0 ? 'total' : id === 11 ? 'daily' : 'game',
    g: 'G' + id,
    d: challenge(),
  });
  const r = await call('anokoji/ranking?' + q, { token });
  if (r.ok) return r.json.rows as Row[];
}
