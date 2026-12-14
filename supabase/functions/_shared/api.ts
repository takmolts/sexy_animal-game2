import { createClient } from 'npm:@supabase/supabase-js@2.49.4';
import { check } from '../../../src/core/submission.ts';
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};
export function serve(profile: boolean) {
  Deno.serve(async (req) => {
    const send = (status: number) =>
      Response.json({ accepted: status === 200 }, { headers, status });
    if (req.method === 'OPTIONS') return send(200);
    if (req.method !== 'POST') return send(405);
    const db = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );
    const {
      data: { user },
    } = await db.auth.getUser(
      req.headers.get('Authorization')?.replace(/^Bearer /, '') || '',
    );
    if (!user) return send(401);
    const u = user.id;
    const limit = await db.rpc('allow_request', { u });
    if (limit.error) return send(500);
    if (!limit.data) return send(429);
    try {
      const body = await req.text();
      if (body.length > 100000) return send(400);
      const a = JSON.parse(body);
      if (profile) {
        if (
          typeof a.nickname !== 'string' ||
          a.nickname.trim().length < 2 ||
          a.nickname.length > 12 ||
          /[<>&]|死ね|殺す|くそ|バカ/i.test(a.nickname) ||
          ![0, 1, 2, 3, 4].includes(a.skin)
        )
          return send(400);
        const { error } = await db
          .from('profiles')
          .upsert({ id: u, nickname: a.nickname.trim(), skin: String(a.skin) });
        return send(error ? 500 : 200);
      }
      const result = await check(a);
      const { error } = await db.rpc('record_result', {
        u,
        g: 'G' + a.g,
        s: a.n,
        d: a.day || null,
        p: result.points,
        ms: Math.round(1000 * a.time),
        verified_input: result.verified,
      });
      return send(error ? 500 : 200);
    } catch {
      return send(400);
    }
  });
}
