/* ЖИ көмекші тек оқытушыға ашық:
   - teacher/ustazai: материал жасау (токенді index.js тексереді);
   - teacher/ustazai/pass: құралдардың кодын жүктеуге рұқсат беретін cookie;
   - /tools/ustazai/app/*: сол cookie болмаса, файл берілмейді. */
import { sign, verify } from './auth.js';
import { ustazaiTask, runUstazaiTask } from './ustazai-ai.js';

const PASS = 'ustaz_pass', HOURS = 12;

export async function ustazaiApi(path, method, body, env, url, json, err) {
  if (method !== 'POST') return err('method', 405);
  if (path === 'ustazai/pass') {
    const response = json({ ok: true });
    response.headers.set('Set-Cookie', `${PASS}=${await sign(env, { r: 'u' }, HOURS * 3600)}; Path=/tools/ustazai/; Max-Age=${HOURS * 3600}; HttpOnly; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}`);
    return response;
  }
  if (path !== 'ustazai') return err('not_found', 404);
  const task = ustazaiTask(body);
  if (!task) return err('fields');
  const window = Math.floor(Date.now() / 900000);
  const row = await env.DB.prepare(`INSERT INTO learner_attempts(scope, window, attempts) VALUES ('ustazai:teacher', ?, 1)
    ON CONFLICT(scope) DO UPDATE SET attempts=CASE WHEN window=excluded.window THEN min(attempts+1,99) ELSE 1 END, window=excluded.window
    RETURNING attempts`).bind(window).first();
  if (row.attempts > 60) return err('wait', 429);
  try { return json({ ok: true, data: await runUstazaiTask(env, task) }); }
  catch (error) {
    console.error('ustazai', error.kind || error.message, JSON.stringify(error.attempts || []));
    return err(error.kind === 'config' ? 'ai_config' : error.kind === 'quota' ? 'ai_quota' : 'ai_unavailable', 503);
  }
}

export function isUstazaiFile(path) {
  try { path = decodeURIComponent(path); } catch {}
  return /^\/+tools\/+ustazai\/+app(\/|$)/i.test(path);
}
export async function ustazaiFile(request, env) {
  const token = (request.headers.get('Cookie') || '').split(';').map(part => part.trim()).find(part => part.startsWith(PASS + '='))?.slice(PASS.length + 1);
  const pass = token ? await verify(env, token) : null;
  if (pass?.r !== 'u') return new Response('Бұл құрал тек оқытушыға ашық.', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  const file = await env.ASSETS.fetch(request);
  const response = new Response(file.body, file);
  response.headers.set('Cache-Control', 'private, max-age=0, must-revalidate');
  return response;
}
