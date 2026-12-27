/* ЖИ көмекшінің құралдарын кез келген адам көреді, ал ЖИ тек оқытушыға ашық:
   - teacher/ustazai: материал жасау (токенді index.js тексереді);
   - teacher/ustazai/pass: бет оқытушы кіргенін осымен біледі. */
import { ustazaiTask, runUstazaiTask } from './ustazai-ai.js';

export async function ustazaiApi(path, method, body, env, url, json, err) {
  if (method !== 'POST') return err('method', 405);
  if (path === 'ustazai/pass') return json({ ok: true });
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

