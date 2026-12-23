/* HMAC токендер (WebCrypto). Кілт: базада сақталған кездейсоқ құпия + TEACHER_PASSWORD.
   Құпиясөздің өзі ғана кілт болса, студент өз токенінен оны интернетсіз таңдап таба алар еді. */
const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

const secrets = new WeakMap();
async function serverSecret(DB) {
  if (secrets.has(DB)) return secrets.get(DB);
  await DB.prepare('CREATE TABLE IF NOT EXISTS app_secrets (name TEXT PRIMARY KEY, value TEXT NOT NULL)').run();
  const read = () => DB.prepare("SELECT value FROM app_secrets WHERE name='token'").first();
  let row = await read();
  if (!row) {
    await DB.prepare("INSERT OR IGNORE INTO app_secrets (name, value) VALUES ('token', ?)").bind(b64(crypto.getRandomValues(new Uint8Array(32)))).run();
    row = await read();
  }
  secrets.set(DB, row.value);
  return row.value;
}
export async function key(env, purpose = 'bbk-courses') {
  const password = String(env.TEACHER_PASSWORD || '').trim();
  if (!password) throw new Error('no_password');
  return crypto.subtle.importKey('raw', enc.encode([purpose, await serverSecret(env.DB), password].join('|')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function sign(env, payload, ttlSec) {
  const body = b64(enc.encode(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSec })));
  const sig = b64(await crypto.subtle.sign('HMAC', await key(env), enc.encode(body)));
  return body + '.' + sig;
}
export async function verify(env, token) {
  try {
    const [body, sig] = String(token || '').split('.');
    if (!body || !sig) return null;
    if (!(await crypto.subtle.verify('HMAC', await key(env), unb64(sig), enc.encode(body)))) return null;
    const p = JSON.parse(new TextDecoder().decode(unb64(body)));
    return p.exp > Date.now() / 1000 ? p : null;
  } catch (e) { return null; }
}
export async function liveCode(env, sessionId, offset = 0) {
  const w = Math.floor(Date.now() / 600000) + offset;
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await key(env), enc.encode('code|' + sessionId + '|' + w)));
  const n = ((sig[0] << 24) | (sig[1] << 16) | (sig[2] << 8) | sig[3]) >>> 0;
  return String(n % 10000).padStart(4, '0');
}
export function safeEqual(a, b) {
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
export const bearer = req => (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
