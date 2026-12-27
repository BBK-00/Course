const KEY = 'ttok';
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

const messages: Record<string, string> = {
  auth: 'Кіру уақыты аяқталды. Оқытушы панеліне қайта кіріңіз.',
  wait: 'Қысқа уақытта тым көп сұрау жіберілді. 10–15 минуттан кейін қайта көріңіз.',
  fields: 'Тақырып пен қажетті өрістерді толтырыңыз.',
  ai_config: 'Серверде ЖИ кілті бапталмаған.',
  ai_quota: 'ЖИ-дің бүгінгі тегін шегі таусылды. Біраздан кейін қайта көріңіз.',
  ai_unavailable: 'ЖИ толық жауап бере алмады. Қайта басып көріңіз немесе тақырыпты нақтылаңыз.'
};

export class ApiError extends Error {
  constructor(public code: string) { super(messages[code] || 'Байланыс үзілді. Интернетті тексеріп, қайта көріңіз.'); }
}

const token = () => { try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; } };

async function call<T>(path: string, body?: object, signal?: AbortSignal): Promise<T> {
  let answer: { ok: boolean; error?: string };
  try {
    const response = await fetch('/api/teacher/' + path, {
      method: body ? 'POST' : 'GET', signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() },
      body: body && JSON.stringify(body)
    });
    answer = await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('network');
  }
  if (!answer.ok) throw new ApiError(answer.error || 'network');
  return answer as T;
}

/** Сервер оқытушы токенін тексеріп, құралдардың кодын жүктеуге рұқсат береді. */
export async function unlock(): Promise<'open' | 'closed' | 'offline'> {
  if (!token() && LOCAL) {
    try {
      const answer = await (await fetch('/api/teacher/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"local":true}' })).json();
      if (answer.ok) sessionStorage.setItem(KEY, answer.token);
    } catch { /* сынақ көшірмесі құпиясөз сұрайды */ }
  }
  if (!token()) return 'closed';
  try { await call('ustazai/pass', {}); return 'open'; }
  catch (error) { return error instanceof ApiError && error.code === 'auth' ? 'closed' : 'offline'; }
}

export const generate = async <T>(kind: string, input: object, signal?: AbortSignal) =>
  (await call<{ data: T }>('ustazai', { kind, ...input }, signal)).data;

export interface Group { id: number; name: string; students: string[] }
export async function loadGroups(): Promise<Group[]> {
  const { groups } = await call<{ groups: { id: number; name: string; students: { name?: string; full_name?: string; active?: boolean | number }[] }[] }>('roster');
  return groups.map(group => ({ id: group.id, name: group.name, students: group.students.filter(s => s.active !== false && s.active !== 0).map(s => s.full_name || s.name || '').filter(Boolean) }))
    .filter(group => group.students.length);
}
