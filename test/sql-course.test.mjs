// SQL курсы: беттегі база нақты MariaDB-мен (outputs.json) бірдей жауап бере ме, есептер мен тест дұрыс па.
import { readFileSync } from 'node:fs';
import { build, flat, QUIZ } from '../scripts/build-sql.mjs';
import { Database, NOW } from '../scripts/sql/engine.mjs';

const problems = [], bad = (...a) => problems.push(a.join(' '));
const { all, files, jobs, missing, cache } = build();
if (missing) bad(missing + ' код нақты базада тексерілмеген: node scripts/build-sql.mjs іске қос');

/* 1. Әр код нақты базада да, беттегі базада да бірдей нәтиже береді */
const norm = r => JSON.stringify(r.type === 'rows' ? [r.cols, r.rows] : r.type === 'ok' ? ['ok', r.affected] : ['err', r.code, r.message]) + JSON.stringify((r.warnings || []).filter(w => !/^Truncated incorrect/.test(w)));
const unordered = r => r.type === 'rows' ? { ...r, rows: [...r.rows].sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1) } : r;
for (const [k, { setup, sql, where }] of jobs) {
  if (!cache[k]) continue;
  const mine = new Database({ setup, now: NOW }).run(sql);
  cache[k].forEach((r, i) => {
    if (!mine[i]) return bad(where, 'нәтиже жетпейді:', sql);
    /* ORDER BY болмаса, базаның қай ретпен шығаруы еркін */
    if (norm(r) !== norm(mine[i]) && (/ORDER\s+BY/i.test(mine[i].sql) || norm(unordered(r)) !== norm(unordered(mine[i])))) bad(where, 'айырма:', mine[i].sql, '\n  MariaDB', norm(r).slice(0, 400), '\n  беттегі', norm(mine[i]).slice(0, 400));
  });
}

/* 2. Мысалдарда күтпеген қате жоқ, «жиі қателердің» дұрысы шынымен дұрыс */
for (const L of all) {
  for (const x of L.examples || []) {
    const e = x.out?.find(r => r.type === 'error');
    if (e && !x.err && !(L.bugs || []).some(b => b.bad === x.code)) bad(L.file, 'мысалда қате:', x.code, e.message);
    if (!e && x.err) bad(L.file, 'мысалда қате күтілген:', x.code);
  }
  for (const b of L.bugs || []) if (b.fixErr) bad(L.file, 'дұрысталған кодта қате:', b.fix, b.fixErr.message);

  /* 3. Есептер: 20 шақты, жартысы A, қалғаны B мен C-ге тең */
  const count = l => L.tasks.filter(t => t.level === l).length;
  if (count('A') !== 10 || count('B') !== 5 || count('C') !== 5) bad(L.file, 'есеп саны A' + count('A'), 'B' + count('B'), 'C' + count('C'));
  if (new Set(L.tasks.map(t => t.title)).size !== L.tasks.length) bad(L.file, 'есеп атауы қайталанған');
  for (const t of L.tasks) {
    if ((t.n === 1) !== t.solve.length > 0) bad(L.file, t.n + '-есеп: шығару жолы тек 1-есепте болады');
    if (t.problem) bad(L.file, t.n + '-есеп:', t.problem, t.ref);
    if (t.must && !new RegExp(t.must, 'i').test(t.ref.replace(/'[^']*'/g, ''))) bad(L.file, t.n + '-есептің өз шешімі !! шартына сай емес');
  }

  /* 4. Тест қоры */
  if (L.questions.length < 20) bad(L.file, 'сұрақ аз:', L.questions.length);
  const keys = new Set();
  for (const q of L.questions) {
    const key = q.prompt + q.code; if (keys.has(key)) bad(L.file, 'сұрақ қайталанған:', key); keys.add(key);
    if (!q.out) continue;
    const got = flat(q.out);
    if (q.check && got !== q.options[0]) bad(L.file, 'тест жауабы:', q.code, '\n  дұрысы:', JSON.stringify(got), '\n  жазылғаны:', JSON.stringify(q.options[0]));
    if (q.options.slice(1).includes(got)) bad(L.file, 'қате жауап дұрыс болып тұр:', q.code, got);
  }
  const text = readFileSync(new URL('../scripts/sql/lessons/' + L.file, import.meta.url), 'utf8').replaceAll('\\n', ' ');
  for (const [w] of text.matchAll(/[A-Za-zА-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһЁё]+/g)) if (/[a-z]/i.test(w) && /[А-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһ]/.test(w)) bad(L.file, 'латын мен кирилл аралас сөз:', w);
}
for (const [name, sql] of Object.entries(QUIZ)) if (new Database().run(sql).some(r => r.type === 'error')) bad('тест кестесі құрылмайды:', name);

/* 5. Ешбір нұсқау өз сабағынан бұрын қолданылмайды: алдымен кесте құру, сосын INSERT, сосын SELECT.
   1-сабақтағы жұмыстар кестесі мен 6-сабақтағы «SELECT * FROM кесте;» әдейі қалдырылған. */
const FROM = [[/CREATE DATABASE|CREATE TABLE|SHOW TABLES|DESCRIBE|DROP TABLE/, 4], [/INSERT INTO/, 6], [/SELECT\s/, 7], [/WHERE|\bAND\b|\bOR\b/, 8], [/\bIN ?\(|\bLIKE\b|BETWEEN|IS (NOT )?NULL|IFNULL/, 9], [/ORDER BY|LIMIT \d/, 10], [/ROUND\(|CONCAT\(|YEAR\(|DATEDIFF\(|\bIF\(/, 11], [/UPDATE \w+ SET|DELETE FROM/, 12], [/ALTER TABLE|TRUNCATE/, 13], [/COUNT\(|SUM\(|AVG\(|MIN\(|MAX\(/, 14], [/GROUP BY|HAVING/, 15], [/FOREIGN KEY \(/, 16], [/\bJOIN\b/, 17], [/LEFT JOIN/, 18], [/\(SELECT|UNION|CREATE VIEW/, 19], [/START TRANSACTION|CREATE INDEX/, 20]];
for (const L of all) {
  const taught = sql => L.n === 6 ? sql.replace(/SELECT \* FROM \w+;?/g, '') : sql;
  const codes = [...(L.examples || []).map(x => ['мысал', x.code]), ...(L.bugs || []).flatMap(b => [['қате', b.bad], ['қате', b.fix]]), ...L.tasks.flatMap(t => [[t.n + '-есеп', t.ref || ''], [t.n + '-есеп шарты', [t.prompt, ...t.solve].join(' ')]]), ...L.questions.map(q => ['тест', [q.prompt, q.code, ...q.options].join(' ')])];
  for (const [where, code] of codes) for (const [re, n] of FROM) if (n > L.n && !(L.n === 1 && n < 13) && re.test(taught(String(code)))) bad(L.file, where + ': ' + n + '-сабақтың нұсқауы ерте қолданылған:', String(code).slice(0, 120));
}

/* 6. Сабақтар арасында есеп, есеп атауы, тест сұрағы қайталанбайды; әр сабақ «Ықшам нұсқаулықпен» аяқталады */
const once = new Map(), uniq = (what, key, where) => { if (once.has(what + key)) bad(where, what + ' қайталанған (' + once.get(what + key) + '):', key); once.set(what + key, where); };
for (const L of all) {
  if (L.sections.at(-1).id !== 'nusqaulyq') bad(L.file, 'соңғы бөлім «Ықшам нұсқаулық» емес');
  for (const t of L.tasks) { uniq('есеп атауы', t.title, L.file); uniq('есеп шарты', t.prompt, L.file); if (t.ref) uniq('есеп шешімі', t.db + t.ref, L.file); }
  for (const q of L.questions) uniq('тест сұрағы', q.prompt + q.code, L.file);
}

/* 7. Дайын беттер мәтіндермен сәйкес */
for (const [path, text] of files) { let now = ''; try { now = readFileSync(new URL('../' + path, import.meta.url), 'utf8').replace(/\r\n/g, '\n'); } catch { /* жоқ */ } if (now !== text) bad('бет ескірген, қайта құр:', path); }
if (process.env.LIST) console.log(problems.join('\n')); 
if (problems.length) { if (!process.env.LIST) console.error(problems.slice(0, 40).join('\n')); throw Error(problems.length + ' мәселе'); }
console.log('SQL курсы: ' + all.length + ' сабақ, ' + jobs.size + ' код MariaDB-мен сәйкес.');
