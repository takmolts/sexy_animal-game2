import { createClient } from '@supabase/supabase-js';
import { hashLevel, Submission } from './submission';
import { challenge } from './score';
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const db = url && key ? createClient(url, key) : null;
let pending: Promise<void> | undefined;
export function sync(
  data: { nickname: string; skin: number; pendingSubmissions: Submission[] },
  save: () => void,
) {
  if (!db || !navigator.onLine) return Promise.resolve();
  return (pending ??= (async () => {
    if (!(await db.auth.getSession()).data.session) {
      const { error } = await db.auth.signInAnonymously();
      if (error) throw error;
    }
    const { nickname, skin } = data;
    if (
      (await db.functions.invoke('set-nickname', { body: { nickname, skin } }))
        .error
    )
      return;
    while (data.pendingSubmissions.length) {
      const a = data.pendingSubmissions[0];
      a.levelHash = await hashLevel(a);
      const { error } = await db.functions.invoke('submit-score', { body: a });
      if (error && error.context?.status !== 400) break;
      data.pendingSubmissions.shift();
      save();
    }
  })()
    .catch(() => {})
    .finally(() => (pending = undefined)));
}
export async function leaderboard(id: number) {
  if (!db) return;
  const { data, error } = await db.rpc('get_leaderboard', {
    kind: id === 0 ? 'total' : id === 11 ? 'daily' : 'game',
    g: 'G' + id,
    d: challenge(),
  });
  if (!error)
    return data as {
      pos: number;
      nickname: string;
      skin: string;
      mine: boolean;
      points: number;
    }[];
}
