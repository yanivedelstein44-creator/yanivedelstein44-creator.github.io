// איזון הבית – עדכוני האפליקציה המלאה (APK וגרסת האתר שבתוכה).
// The files sit on the "update" branch of the private repo yanivedelstein44-creator/homeizun-app; only this function can read them (GH_UPDATE_TOKEN).
//  POST (signed-in household member) → { latest, urls } with links that work for 15 minutes
//  GET  ?f=<file>&e=<expiry>&s=<signature> → the file itself
// Deployed with verify_jwt = false: POST checks the user's JWT itself, GET checks the signature.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.0';

const SB_URL = Deno.env.get('SUPABASE_URL')!, SR = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, GH = (Deno.env.get('GH_UPDATE_TOKEN') || '').trim().replace(/^["']|["']$/g, '');
const REPO = 'yanivedelstein44-creator/homeizun-app', BRANCH = 'update';
const FILE_RE = /^(latest\.json|web-[0-9.]+\.zip|app-[0-9]+\.apk)$/;
const db = createClient(SB_URL, SR, { auth: { persistSession: false } });
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (b: unknown, st = 200) => new Response(JSON.stringify(b), { status: st, headers: { ...cors, 'Content-Type': 'application/json' } });

async function hmac(msg: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(SR), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg)))].map(x => x.toString(16).padStart(2, '0')).join('');
}
const gh = (f: string) => fetch(`https://api.github.com/repos/${REPO}/contents/${f}?ref=${BRANCH}`, { headers: { Authorization: `Bearer ${GH}`, Accept: 'application/vnd.github.raw', 'User-Agent': 'homeizun-app-update', 'X-GitHub-Api-Version': '2022-11-28' } });
async function link(f: string) {
  const e = Math.floor(Date.now() / 1000) + 900;
  return `${SB_URL}/functions/v1/app-update?f=${encodeURIComponent(f)}&e=${e}&s=${await hmac(f + '|' + e)}`;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!GH) return json({ error: 'not configured' }, 503);
  const u = new URL(req.url);
  try {
    if (req.method === 'GET') {
      const f = u.searchParams.get('f') || '', e = +(u.searchParams.get('e') || 0), s = u.searchParams.get('s') || '';
      if (!FILE_RE.test(f) || e < Date.now() / 1000 || s !== await hmac(f + '|' + e)) return json({ error: 'forbidden' }, 403);
      const r = await gh(f);
      if (!r.ok) return json({ error: 'not found' }, 404);
      const type = f.endsWith('.apk') ? 'application/vnd.android.package-archive' : f.endsWith('.zip') ? 'application/zip' : 'application/json';
      return new Response(r.body, { headers: { ...cors, 'Content-Type': type, 'Cache-Control': 'no-store' } });
    }
    const body = await req.json().catch(() => ({}));
    if (body && body.a === 'ping') { const r = await gh('latest.json'); await r.body?.cancel(); return json({ ok: r.ok, status: r.status, len: GH.length, pat: /^github_pat_[A-Za-z0-9_]+$/.test(GH) }); }   // health check: can the function read the update files? (no data returned)
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: ud, error } = await db.auth.getUser(token);
    if (error || !ud || !ud.user) return json({ error: 'unauthorized' }, 401);
    const { data: m } = await db.from('members').select('user_id').eq('user_id', ud.user.id).maybeSingle();
    if (!m) return json({ error: 'not a member' }, 403);
    const r = await gh('latest.json');
    if (!r.ok) return json({ latest: null });
    const latest = await r.json();
    const urls: Record<string, string> = {};
    if (latest.web && FILE_RE.test(latest.web.file)) urls.web = await link(latest.web.file);
    if (latest.apk && FILE_RE.test(latest.apk.file)) urls.apk = await link(latest.apk.file);
    return json({ latest, urls });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
