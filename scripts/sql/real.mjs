// Нақты MariaDB (XAMPP) нәтижесі. Іске қосылған бөлек сервер керек, нұсқаулығы: scripts/sql/README.md
import { spawnSync } from 'node:child_process';
import { split } from './engine.mjs';
const php = process.env.PHP || 'C:/xampp/php/php.exe';
export function runReal(jobs) {
  const input = JSON.stringify(jobs.map(j => ({ setup: split(j.setup), run: split(j.sql), reads: split(j.sql).every(s => /^\s*(--.*\n\s*)*(select|show|desc)/i.test(s)) })));
  const r = spawnSync(php, [new URL('./real.php', import.meta.url).pathname.replace(/^\/(?=\w:)/, '').replace(/%[0-9A-F]{2}(?:%[0-9A-F]{2})*/g, decodeURIComponent)], { input, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status) throw new Error(r.stderr || r.stdout || String(r.error));
  return JSON.parse(r.stdout);
}
