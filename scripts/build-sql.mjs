/* «Деректер базасы және SQL» курсын құрады: scripts/sql/lessons/NN-аты.txt → sql/NN-аты.html, sql/index.html, assets/sql-test/NN.json.
   Мәтіннің пішімі: scripts/sql/README.md.
   node scripts/build-sql.mjs         сақталған нәтижелермен құру (outputs.json)
   node scripts/build-sql.mjs --real  барлық SQL-ді нақты MariaDB-де қайта орындап, outputs.json жаңарту */
import '../assets/sql-view.js';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { setups, split } from './sql/engine.mjs';

const { esc, highlight, results, table: grid } = globalThis.SqlView;
const here = p => new URL(p, import.meta.url);
const outputsFile = here('./sql/outputs.json');
export const PARTS = [[20, 'База және сайт'], [16, 'Байланысқан кестелер'], [14, 'Есептеу және топтау'], [12, 'Деректерді өзгерту'], [7, 'Деректерді оқу'], [3, 'Кесте құру'], [1, 'Алғашқы ұғымдар']];
const VERSION = '20261227';

/* Тест сұрақтарындағы шағын кестелер: код алдына [атауы] деп жазылады */
export const QUIZ = {
  goods: `CREATE TABLE goods (id INT PRIMARY KEY, name VARCHAR(30), price INT, stock INT); INSERT INTO goods VALUES (1,'Нан',180,40),(2,'Сүт',450,15),(3,'Шай',900,0),(4,'Қант',520,22);`,
  pupils: `CREATE TABLE pupils (id INT PRIMARY KEY, name VARCHAR(30), city VARCHAR(30), score INT); INSERT INTO pupils VALUES (1,'Айдар','Алматы',85),(2,'Дана','Астана',92),(3,'Ержан','Алматы',70),(4,'Сара','Шымкент',NULL);`,
  shop: `CREATE TABLE clients (id INT PRIMARY KEY, name VARCHAR(30)); CREATE TABLE sales (id INT PRIMARY KEY, client_id INT, total INT); INSERT INTO clients VALUES (1,'Асан'),(2,'Әсел'),(3,'Болат'); INSERT INTO sales VALUES (1,1,5000),(2,1,3000),(3,2,7000);`
};
for (const [k, sql] of Object.entries(QUIZ)) QUIZ[k] = 'CREATE DATABASE test1; USE test1; ' + sql;

/* ---------- нақты нәтижелер ---------- */
const jobs = new Map();
let cache = existsSync(outputsFile) ? JSON.parse(readFileSync(outputsFile, 'utf8')) : {};
const keyOf = (setup, sql) => createHash('sha1').update(setup + '\u0000' + sql).digest('hex').slice(0, 16);
let missing = 0;
function real(setup, sql, where) {
  const k = keyOf(setup, sql); jobs.set(k, { setup, sql, where });
  if (!cache[k]) { missing++; return [{ type: 'ok', affected: 0, sql }]; }
  const parts = split(sql);
  return cache[k].map((r, i) => ({ ...r, ...(r.warnings && { warnings: r.warnings.filter(w => !/^Truncated incorrect/.test(w)) }), sql: parts[i] ?? sql }));
}

/* ---------- мәтінді оқу ---------- */
const md = t => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}${/\.sql$/.test(u) ? ' download' : ''}>${a}</a>`);
/* Есеп шартында не істеу керегін айтатын сөйлем қою жазылады */
const ASK = /\?$|(^|[\s«(])(шығар|тап|жаз|құр|қос|өшір|өзгерт|жой|аудар|орында|жаса|есепте|сана|жүкте|сақта|салыстыр|ауыстыр|сал)(?=[\s.,:!]|$)/i;
const ask = text => text.split(/(?<=[.?!»])\s+(?=[А-ЯӘІҢҒҮҰҚӨҺ«`(])/).reduce((a, s) => { if (a.length && a.at(-1).split('`').length % 2 === 0) a[a.length - 1] += ' ' + s; else a.push(s); return a; }, []).map(s => ASK.test(s.replace(/`[^`]*`/g, '')) ? `<b class="pk-ask">${md(s)}</b>` : md(s)).join(' ');
/* «Нәтижені болжау» мен «Типтік қателерді талдау» карточкаларының басы */
const cardHead = (i, badge, open, code) => `<summary><span class="st-bar"><b class="st-no">${i}</b>${badge}<span class="st-open"><i>${open}</i><i>Жасыру</i></span></span><code>${highlight(code)}</code></summary>`;
const PHP = /(<\?(?:php|=)|\?>|\/\/[^\n]*|&lt;!--[\s\S]*?--&gt;|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\$[A-Za-z_]\w*|\b(?:require|require_once|foreach|as|if|else|elseif|while|echo|new|exit|function|return|true|false|null|fn)\b|\b\d+\b)/g;
const php = code => code.split(PHP).map((w, i) => !(i % 2) ? esc(w) : `<span class="st-${/^\/\//.test(w) ? 'c' : /^['"]/.test(w) ? 's' : w[0] === '$' ? 'f' : /^\d/.test(w) ? 'n' : 'k'}">${esc(w)}</span>`).join('');
const cells = line => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
const tableHtml = lines => { const [head, ...body] = lines.filter(l => !/^\|[-| ]+$/.test(l)).map(cells); return `<div class="st-scroll"><table class="st-table"><thead><tr>${head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };

export function parse(name) {
  const text = readFileSync(here('./sql/lessons/' + name), 'utf8').replace(/\r\n/g, '\n');
  const [main, ...rest] = text.split(/^%% /m);
  const L = { file: name, n: Number(name.slice(0, 2)), slug: name.replace(/\.txt$/, ''), setups: {}, tasks: [], questions: [], db: 'dukan', tdb: 'mektep', count: 10 };
  const fail = m => { throw Error(name + ': ' + m); };
  const at = main.indexOf('\n## ');
  for (const l of main.slice(0, at).split('\n')) { const m = /^(\w+): (.*)$/.exec(l); if (m) L[m[1]] = m[2]; }
  for (const block of rest) {
    const nl = block.indexOf('\n'), [kind, ...arg] = block.slice(0, nl).trim().split(/\s+/), body = block.slice(nl + 1);
    if (kind === 'setup') L.setups[arg[0]] = body.trim();
    else if (kind === 'tasks') { if (arg[0]) L.tdb = arg[0]; L.taskLines = body.split('\n').filter(l => l && !l.startsWith('#')); } else if (kind === 'test') { if (arg[0]) L.count = Number(arg[0]); L.testLines = body.split('\n').filter(l => l && !l.startsWith('#')); } else fail('белгісіз бөлім ' + kind);
  }
  const base = n => { const own = L.setups[n]; if (own !== undefined) { const m = /^@(\w+)\n?/.exec(own); return m ? base(m[1]) + '\n' + own.slice(m[0].length) : own; } if (setups[n] === undefined) fail('дайындық жоқ: ' + n); return setups[n]; };
  L.base = base;
  L.sections = main.slice(at + 1).split(/^## /m).slice(1).map(sec => {
    const nl = sec.indexOf('\n'), [id, title] = sec.slice(0, nl).split(' | ');
    return { id, title, html: body(L, sec.slice(nl + 1), base, fail) };
  });
  const taskRows = []; for (const l of L.taskLines || []) if (l.startsWith('+ ')) taskRows.at(-1).solve.push(l.slice(2)); else taskRows.push({ line: l, solve: [] });
  L.tasks = taskRows.map(({ line, solve }, i) => ({ ...task(L, line, i, base, fail), solve }));
  L.questions = (L.testLines || []).map(line => question(L, line, fail));
  return L;
}

const used = L => (L.used ??= new Set());
function example(L, code, info, base) {
  const [db = L.db] = info.filter(x => x[0] === '@').map(x => x.slice(1));
  used(L).add(db);
  const live = !info.includes('static'), quiet = info.includes('noout');
  const pre = `<pre class="st-src"><code>${highlight(code)}</code></pre>`;
  if (!live) return `<div class="st-block sq-static">${pre}</div>`;
  const out = real(base(db), code, L.file);
  L.examples = (L.examples || []).concat({ setup: base(db), code, out, err: info.includes('err') });
  const shown = info.includes('last') ? out.slice(-1) : out;
  return `<div class="sq-ex" data-db="${db}"${info.includes('last') ? ' data-last' : ''}><div class="st-block">${pre}</div>${quiet ? '<div class="sq-out" hidden></div>' : `<div class="sq-out">${results(shown)}</div>`}</div>`;
}
function body(L, text, base, fail) {
  const lines = text.split('\n'), out = []; let i = 0, flow = null, bug = null, guess = null;
  const fence = () => {
    const [, lang, ...info] = /^```(\w+)\s*(.*)$/.exec(lines[i]).flatMap((x, k) => k === 2 ? x.split(/\s+/).filter(Boolean) : [x]); const code = [];
    for (i++; lines[i] !== '```'; i++) { if (lines[i] === undefined) fail('``` жабылмаған'); code.push(lines[i]); } i++;
    return { lang, info, code: code.join('\n') };
  };
  const flush = () => {
    if (flow) { out.push(`<div class="st-demo" data-sq="flow"><script type="application/json">${json(flow)}</script><noscript>Бұл бөлік JavaScript қосулы кезде жұмыс істейді.</noscript></div>`); flow = null; }
    if (bug) { out.push(`<div class="st-bugs">${bug.join('')}</div>`); bug = null; }
    if (guess) { out.push(`<div class="st-predict sq-predict">${guess.join('')}</div>`); guess = null; }
  };
  const nextFence = () => { while (lines[i] === '') i++; if (!/^```/.test(lines[i] || '')) fail('``` күтілді: ' + lines[i]); return fence(); };
  while (i < lines.length) {
    const l = lines[i];
    if (l === '') { i++; continue; }
    const m = /^@(\w+) ?(.*)$/.exec(l);
    if (!(m && ['flow', 'bug', 'guess'].includes(m[1]) && ({ flow, bug, guess })[m[1]])) flush();
    if (/^```/.test(l)) {
      const f = fence();
      if (f.lang === 'sql') out.push(example(L, f.code, f.info, base));
      else if (f.lang === 'out') out.push(`<pre class="st-screen sq-screen">${esc(f.code)}</pre>`);
      else {
        const file = f.info[0]; if (file) (L.files ??= {})[file + '#' + (L.fileNo = (L.fileNo || 0) + 1)] = f.code;
        out.push(`<div class="st-block sq-static">${file ? `<div class="sq-file">${esc(file)}</div>` : ''}<pre class="st-src"><code>${f.lang === 'php' ? php(f.code) : esc(f.code)}</code></pre></div>`);
      }
    } else if (m) {
      i++; const [, name, arg] = m;
      if (name === 'flow') { const f = nextFence(); const db = (f.info.find(x => x[0] === '@') || '@' + L.db).slice(1); used(L).add(db); real(base(db), f.code, L.file); (L.examples ??= []).push({ setup: base(db), code: f.code, flow: true }); (flow ??= []).push({ name: arg, db, sql: f.code }); } else if (name === 'bug') {
        const a = nextFence(), b = nextFence(), one = f => { const db = (f.info.find(x => x[0] === '@') || '@' + L.db).slice(1); const r = real(base(db), f.code, L.file); (L.examples ??= []).push({ setup: base(db), code: f.code, out: r }); return r; };
        const x = one(a), y = one(b), err = x.find(r => r.type === 'error');
        (bug ??= []).push(`<details>${cardHead((bug?.length || 0) + 1, err ? `<span class="st-badge">Қате #${err.code}</span>` : '<span class="st-badge quiet">Нәтижесі бұрыс</span>', 'Қатесін көру', a.code)}<div>${results(x.slice(-1))}<p>${md(arg)}</p><p class="st-fix">Дұрысы:</p><div class="st-block"><pre class="st-src"><code>${highlight(b.code)}</code></pre></div>${results(y.slice(-1))}</div></details>`);
        L.bugs = (L.bugs || []).concat({ bad: a.code, err: err?.code, fix: b.code, fixErr: y.find(r => r.type === 'error') });
      } else if (name === 'guess') {
        const f = nextFence(), db = (f.info.find(x => x[0] === '@') || '@' + L.db).slice(1), r = real(base(db), f.code, L.file); (L.examples ??= []).push({ setup: base(db), code: f.code, out: r });
        (guess ??= []).push(`<details>${cardHead((guess?.length || 0) + 1, '<span class="st-badge ask">Не шығады?</span>', 'Жауабын көру', f.code)}<div>${results(r.slice(-1))}<p>${md(arg)}</p></div></details>`);
      } else if (name === 'demo') { const [n, ...j] = arg.split(' '); const data = j.join(' '); if (data) JSON.parse(data); if (/^(like|builder)$/.test(n)) used(L).add(L.db); out.push(`<div class="st-demo" data-sq="${n}">${data ? `<script type="application/json">${json(JSON.parse(data))}</script>` : ''}<noscript>Бұл бөлік JavaScript қосулы кезде жұмыс істейді.</noscript></div>`); } else if (name === 'pma') { const items = []; while (lines[i] === '') i++; while (/^\d+\. /.test(lines[i] || '')) items.push(lines[i++].replace(/^\d+\. /, '')); if (!items.length) fail('@pma қадамдары жоқ'); out.push(`<div class="sq-pma"><p><b>phpMyAdmin</b> ${md(arg)}</p><ol>${items.map(x => `<li>${md(x).replace(/«([^»]+)»/g, '<kbd>$1</kbd>')}</li>`).join('')}</ol></div>`); } else if (name === 'img') { const [src, w, h, alt] = arg.split(' | '); if (!existsSync(here('../assets/sql/img/' + src))) console.warn(L.file + ': сурет жоқ ' + src); out.push(`<figure class="sq-shot"><a href="/assets/sql/img/${src}" target="_blank" title="Үлкейтіп ашу"><img src="/assets/sql/img/${src}" width="${w}" height="${h}" loading="lazy" alt="${esc(alt)}"></a><figcaption>${md(alt)}</figcaption></figure>`); } else if (name === 'sheet') { while (lines[i] === '') i++; const t = []; while (/^\|/.test(lines[i] || '')) t.push(lines[i++]); out.push(`<div class="pt-ideas st-sheet">${tableHtml(t)}</div>`); } else if (name === 'tip') out.push(`<aside class="pt-tip"><b>Есте сақта</b><p>${md(arg)}</p></aside>`);
      else fail('белгісіз @' + name);
    } else if (/^\|/.test(l)) { const t = []; while (/^\|/.test(lines[i] || '')) t.push(lines[i++]); out.push(tableHtml(t)); } else if (/^(\d+\.|-) /.test(l)) {
      const ordered = /^\d/.test(l), items = []; while (/^(\d+\.|-) /.test(lines[i] || '')) items.push(lines[i++].replace(/^(\d+\.|-) /, ''));
      out.push(`<${ordered ? 'ol' : 'ul'} class="sq-list">${items.map(x => `<li>${md(x)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
    } else if (/^### /.test(l)) { out.push(`<h3 class="sq-h3">${md(l.slice(4))}</h3>`); i++; } else if (/^! /.test(l)) { out.push(`<p class="st-note">${md(l.slice(2))}</p>`); i++; } else { const p = []; while (lines[i] && !/^(```|@|\||! |#|- |\d+\. )/.test(lines[i])) p.push(lines[i++]); if (!p.length) fail('түсініксіз жол: ' + l); out.push(`<p>${md(p.join(' '))}</p>`); }
  }
  flush();
  return out.join('\n    ');
}
const json = v => JSON.stringify(v).replace(/</g, '\\u003c');
const lines = s => s.replaceAll('\\n', '\n');

/* A|Атауы|Шарты|SELECT ...                  нәтиже кестесі салыстырылады
   A|...|UPDATE ... >> SELECT ...             өзгерістен кейін SELECT нәтижесі салыстырылады
   A|...|=4;төрт                              қысқа жауап
   A|...|~Қалай тексеру керегі                компьютерде орындалатын жұмыс. Соңына !!СӨЗ — сол сөз міндетті
   + Қадам                                    алдыңғы есептің шығару жолы, тек 1-есепте жазылады */
function task(L, line, i, base, fail) {
  const p = line.split('|'); if (p.length !== 4) fail('есеп жолы (' + p.length + '): ' + line);
  const [lv, title, prompt] = p; let ref = lines(p[3]);
  const [level, db = L.tdb] = lv.split('@'); if (!'ABC'.includes(level)) fail('деңгей: ' + lv);
  const shown = /\{\{(.+?)\}\}/.exec(prompt), t = { n: i + 1, level, title, prompt: prompt.replace(/\s*\{\{.+?\}\}/, ''), db };
  if (shown) t.look = real(base(db), lines(shown[1]), L.file)[0];
  if (ref[0] === '~') return { ...t, see: ref.slice(1) };
  if (ref[0] === '=') return { ...t, answers: ref.slice(1).split(';') };
  const must = ref.split(' !!'); ref = must[0]; if (must[1]) t.must = must[1].trim();
  const [code, probe] = ref.split(' >> '); t.ref = code; t.probe = probe;
  used(L).add(db);
  const out = real(base(db), probe ? code + ';\n' + probe : code, L.file), last = out.at(-1);
  t.expected = last.type === 'rows' ? { cols: last.cols, rows: last.rows } : { cols: [], rows: [] };
  t.problem = last.type !== 'rows' ? last.message || 'кесте шықпады' : !last.rows.length ? 'бос нәтиже' : null;
  t.ordered = /ORDER\s+BY[^()]*$/i.test(probe || code);
  if (probe) { const before = real(base(db), probe, L.file).at(-1); if (JSON.stringify(before.rows) === JSON.stringify(last.rows)) t.problem = 'өзгеріс көрінбейді'; }
  t.setup = base(db);
  return t;
}
export const flat = r => r.type === 'error' ? 'Қате #' + r.code : r.type === 'ok' ? String(r.affected) : r.rows.length ? r.rows.map(x => x.map(v => v === null ? 'NULL' : v).join(', ')).join('\n') : 'Бос нәтиже';
function question(L, line, fail) {
  const p = line.split('|').map(lines); if (p[0] === 'c' && p.length === 7) p.splice(1, 0, '');
  if (p.length !== 8 || !'cet'.includes(p[0])) fail('тест жолы (' + p.length + '): ' + line);
  const [type, prompt, raw, ...rest] = p, options = rest.slice(0, 4), reason = rest[4];
  if (options.some(o => !o) || new Set(options).size !== 4 || !reason) fail('төрт түрлі жауап пен түсіндірме керек: ' + line);
  const m = /^\[(\w+)\]\s*/.exec(raw), code = m ? raw.slice(m[0].length) : raw;
  const q = { type, prompt: prompt || 'Нәтижесінде не шығады?', code, options, reason };
  if (m) {
    if (!QUIZ[m[1]]) fail('кесте жоқ: ' + m[1]);
    q.set = m[1]; const names = m[1] === 'shop' ? ['clients', 'sales'] : [m[1]];
    q.tables = names.filter(n => m[1] !== 'shop' || !code || new RegExp('\\b' + n + '\\b').test(code)).map(n => { const r = real(QUIZ[m[1]], 'SELECT * FROM ' + n, L.file)[0]; return { name: n, cols: r.cols, rows: r.rows }; });
    if (code) { q.out = real(QUIZ[m[1]], code, L.file).at(-1); q.check = type === 'c' && !prompt; }
  } else if (type === 'c' && !prompt) { q.out = real('CREATE DATABASE test1; USE test1;', code, L.file).at(-1); q.check = true; }
  return q;
}
export function bank(L) {
  const questions = L.questions.map(({ type, prompt, code, tables, options, reason }) => ({ type, prompt, code, tables, options, reason }));
  const version = createHash('sha1').update(JSON.stringify([L.count, questions])).digest('hex').slice(0, 8);
  return JSON.stringify({ version, count: L.count, questions });
}

/* ---------- бет ---------- */
const levelNote = { A: 'негізгі есептер', B: 'орташа есептер', C: 'күрделі есептер' };
const solution = t => !t.solve.length ? '' : `
        <div class="pk-solve">
          <h5>Шығару жолы</h5>
          <ol>${t.solve.map(s => `<li>${md(s)}</li>`).join('')}</ol>${t.ref ? `
          <pre class="st-src"><code>${highlight(t.ref)}</code></pre>` : t.answers ? `
          <p>Жауабы: <b>${esc(t.answers[0])}</b></p>` : ''}
        </div>`;
function taskSheet(L) {
  const live = L.tasks.some(t => t.ref);
  const dbs = [...new Set(L.tasks.filter(t => t.ref).map(t => t.db))];
  const intro = live ? `<p class="sq-tintro">Сұранысты осы жерде жазып, бірден тексер. Есептер ${dbs.map(d => `<b>${{ mektep: '«Мектеп»', dukan: '«Дүкен»', bos: 'бос' }[d] || 'дайын'}</b>`).filter((x, i, a) => a.indexOf(x) === i).join(' және ')} базасымен жұмыс істейді.${dbs.includes('mektep') ? ' XAMPP ішінде шығарғың келсе: <a href="/assets/sql/mektep.sql" download>mektep.sql</a>.' : ''}</p>` + (dbs.includes('mektep') ? `<details class="sq-schema"><summary>«Мектеп» базасының кестелері</summary><div data-sq-schema="mektep"></div></details>` : '') : '';
  return `<div class="pk sq-tasks">
    <h2>Есептер</h2>
    ${intro}
${Object.keys(levelNote).map(level => `    <section class="pk-level">
      <h3>${level} деңгейі <small>${levelNote[level]}</small></h3>
      <ol class="pk-list">
${L.tasks.filter(t => t.level === level).map(t => `      <li class="pk-task" id="esep-${t.n}" value="${t.n}">
        <h4><span class="pk-num" aria-hidden="true">${t.n}.</span> ${md(t.title)}</h4>
        <p>${ask(t.prompt)}</p>
        ${t.look?.cols ? `<div class="sq-want">${grid(t.look.cols, t.look.rows)}</div>` : ''}${t.ref ? `<div class="sq-want"><b>${t.probe ? 'Соңында кестеде осылай көрінуі керек' : 'Шығуы керек'}</b>${grid(t.expected.cols, t.expected.rows)}</div>${solution(t)}
        <div class="sq-task" data-task='${esc(json({ db: t.db, probe: t.probe, ordered: t.ordered, must: t.must, rows: t.expected.rows }))}'></div>` : t.answers ? `${solution(t)}<div class="sq-task" data-task='${esc(json({ answers: t.answers }))}'></div>` : `<p class="sq-see"><b>Қалай тексеремін?</b> ${md(t.see)}</p>${solution(t)}`}
      </li>`).join('\n')}
      </ol>
    </section>`).join('\n')}
  </div>`;
}
const pad = n => String(n).padStart(2, '0');
const partOf = n => PARTS.find(([from]) => n >= from)[1];
function rail(all, L) {
  const groups = [...PARTS].reverse().map(([, title]) => [title, all.filter(x => partOf(x.n) === title)]);
  return `<aside class="mint-rail" id="mint-topics" aria-label="Курс тақырыптары"><a class="mint-back" href="/#subjects">← Барлық курстар</a><div class="mint-python-brand"><img src="/assets/learning-art/sql.webp" alt=""><div><strong>SQL</strong><small>${all.length} сабақ</small></div></div>
${groups.map(([title, list]) => `<details${list.includes(L) ? ' open' : ''}><summary>${title}<span>⌄</span></summary>${list.map(x => `<a href="${x.slug}.html"${x === L ? ' aria-current="page"' : ''}><span>${pad(x.n)}</span>${esc(x.title)}</a>`).join('')}</details>`).join('\n')}
</aside><script src="/assets/rail-toggle.js?v=1"></script>`;
}
function page(all, L) {
  const near = (n, label, cls) => { const t = all.find(x => x.n === n); return t ? `<a class="btn ${cls}" href="${t.slug}.html">${label}</a>` : '<span></span>'; };
  const own = [...used(L)].filter(n => !['dukan', 'mektep', 'bos'].includes(n));
  return `<!doctype html>
<!-- Generated by scripts/build-sql.mjs from scripts/sql/lessons/${L.file} -->
<html lang="kk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${L.n}-сабақ. ${esc(L.title)} — SQL</title>
<meta name="description" content="${esc(L.lead)}">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/assets/lesson.css">
<link rel="stylesheet" href="/assets/python-theory.css?v=20261220-v6">
<link rel="stylesheet" href="/assets/python-tasks.css?v=4">
<link rel="stylesheet" href="/assets/v6.css?v=20261220-v6">
<link rel="stylesheet" href="/assets/mint-learning.css?v=2">
<link rel="stylesheet" href="/assets/python-course-shell.css?v=11">
<link rel="stylesheet" href="/assets/mint-exam.css?v=8">
<link rel="stylesheet" href="/assets/python-strings.css?v=7">
<link rel="stylesheet" href="/assets/python-lessons.css?v=5">
<link rel="stylesheet" href="/assets/sql-course.css?v=${VERSION}">
</head>
<body class="v6 student-lesson python-theory python-strings mint-python-page sql-course" data-page="lesson">
<a class="skip" href="#main">Мазмұнға өту</a>
<header class="mint-header" data-mint-header></header>
<div class="v6-app python-course-layout">
<div class="mint-lesson-toolbar"><a href="/#subjects">← Барлық курстар</a><button type="button" id="mint-topics-open" class="mint-topic-button" aria-controls="mint-topics" aria-expanded="false">☰ Тақырыптар</button></div>
${rail(all, L)}
<main class="v6-main python-course-content" id="main">
  <header class="v6-lhead">
    <div class="v6-crumb"><a href="./">SQL</a> / ${L.n}-сабақ</div>
    <h1 id="title">${esc(L.title)}</h1>
    <p class="lead pl-lead">${esc(L.lead)}</p>
  </header>
  <nav class="v6-tabs" role="tablist" aria-label="Сабақ бөлімдері">
    <a href="#theory" role="tab" aria-controls="theory" aria-selected="true">Түсіндіру</a>
    <a href="#test" role="tab" aria-controls="test" aria-selected="false">Тест</a>
    <a href="#task" role="tab" aria-controls="task" aria-selected="false">Тапсырмалар</a>
    <a href="#summary" role="tab" aria-controls="summary" aria-selected="false" data-join hidden>Қорытынды</a>
  </nav>
  <div class="v6-pane" id="theory" role="tabpanel">
  <nav class="st-toc" aria-label="Сабақ мазмұны">${L.sections.map(s => `<a href="#${s.id}">${esc(s.title)}</a>`).join('')}</nav>
${L.sections.map(s => `  <section class="st-sec" id="${s.id}">
    <h2>${esc(s.title)}</h2>
    ${s.html}
  </section>`).join('\n')}
  <p class="st-next"><a class="btn primary" href="#test">Тестпен тексеру</a></p>
  </div>
  <section class="v6-pane" id="test" role="tabpanel" hidden><div data-py-test="${L.n}" data-bank="/assets/sql-test/" data-course="SQL"><div class="t6-card">Тест жүктелуде…</div></div></section>
  <section class="v6-pane" id="task" role="tabpanel" hidden>${taskSheet(L)}</section>
  <section class="v6-pane" id="summary" role="tabpanel" hidden></section>
  <nav class="pt-neighbors" aria-label="Басқа сабақтар">
    ${near(L.n - 1, 'Алдыңғы сабақ', '')}
    ${near(L.n + 1, 'Келесі сабақ', 'primary')}
  </nav>
</main>
</div>
${own.length ? `<script type="application/json" id="sql-setups">${json(Object.fromEntries(own.map(n => [n, L.base(n)])))}</script>\n` : ''}<script src="/assets/lesson-core.js?v=20261111"></script>
<script src="/assets/join.js?v=20261223"></script>
<script src="/assets/v6-lesson.js?v=20261227"></script>
<script src="/assets/lesson-accordion.js?v=1"></script>
<script src="/assets/mint-exam.js?v=8"></script>
<script src="/assets/mint-learning.js?v=4"></script>
<script src="/assets/sql-engine.js?v=${VERSION}"></script>
<script src="/assets/sql-view.js?v=${VERSION}"></script>
<script src="/assets/sql-course.js?v=${VERSION}"></script>
</body>
</html>
`;
}
function catalog(all) {
  const groups = [...PARTS].reverse().map(([, title]) => [title, all.filter(x => partOf(x.n) === title)]).filter(g => g[1].length);
  return `<!doctype html>
<!-- Generated by scripts/build-sql.mjs -->
<html lang="kk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Деректер базасы және SQL — Оқу кеңістігі</title>
<meta name="description" content="Деректер базасы мен SQL нөлден: ${all.length} сабақ, бет ішінде орындалатын сұраныстар, XAMPP, phpMyAdmin және PHP сайт.">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/assets/lesson.css">
<link rel="stylesheet" href="/assets/mint-learning.css?v=2">
<link rel="stylesheet" href="/assets/mint-catalog.css?v=2">
</head>
<body class="mint-home mint-catalog">
<header class="mint-header" data-mint-header></header>
<main class="mint-container" id="main">
  <a class="mint-back" href="/#subjects">← Барлық курстар</a>
  <section class="mint-course-head" data-course="sql" style="background:#dff4fd">
    <div>
      <h1>Деректер базасы және SQL</h1>
      <p>«База деген не?» деген сұрақтан бастап, өз компьютеріңде жұмыс істейтін дүкен сайтына дейін. SQL-ді беттің өзінде орындап көресің, тіркелу керек емес.</p>
      <div class="stats"><div class="stat"><b>${all.length}</b><span>сабақ</span></div><div class="stat"><b>${all.reduce((n, L) => n + L.tasks.length, 0)}</b><span>есеп</span></div><div class="stat"><b>${all.reduce((n, L) => n + L.questions.length, 0)}</b><span>тест сұрағы</span></div></div>
      <a class="mint-button" href="${all[0].slug}.html">1-сабақтан бастау</a>
    </div>
    <img src="/assets/learning-art/sql.webp" alt="">
  </section>
  <div>
${groups.map(([title, list]) => `    <h3 class="sec-title">${title}</h3>
    <ol class="topics">
${list.map(x => `    <li><a class="topic" href="${x.slug}.html">
      <div class="topic-top"><span class="num">${pad(x.n)}</span></div>
      <span class="t">${esc(x.title)}</span><span class="s">${esc(x.short)}</span>
    </a></li>`).join('\n')}
    </ol>`).join('\n')}
  </div>
</main>
<script src="/assets/lesson-core.js?v=20261111"></script>
<script src="/assets/join.js?v=20261223"></script>
<script src="/assets/mint-learning.js?v=4"></script>
</body>
</html>
`;
}

export function build() {
  jobs.clear(); missing = 0;
  const all = readdirSync(here('./sql/lessons/')).filter(f => /^\d\d-.*\.txt$/.test(f)).sort().map(parse);
  const files = new Map([['sql/index.html', catalog(all)]]);
  for (const L of all) { files.set('sql/' + L.slug + '.html', page(all, L)); files.set('assets/sql-test/' + pad(L.n) + '.json', bank(L)); }
  return { all, files, jobs: new Map(jobs), missing, cache };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  let r = build();
  if (process.argv.includes('--real') || r.missing) {
    const { runReal } = await import('./sql/real.mjs');
    const fresh = process.argv.includes('--real') ? {} : Object.fromEntries(Object.entries(cache).filter(([k]) => r.jobs.has(k)));
    const todo = [...r.jobs].filter(([k]) => !fresh[k]).sort((a, b) => a[1].setup < b[1].setup ? -1 : a[1].setup > b[1].setup ? 1 : 0);
    const t = Date.now(), answers = runReal(todo.map(([, j]) => j));
    todo.forEach(([k], i) => { fresh[k] = answers[i]; });
    cache = fresh; writeFileSync(outputsFile, JSON.stringify(Object.fromEntries(Object.entries(fresh).sort()), null, 0).replace(/\],"(?=[0-9a-f]{16}":)/g, '],\n"') + '\n');
    console.log('MariaDB: ' + todo.length + ' код орындалды, ' + Math.round((Date.now() - t) / 1000) + ' с');
    r = build();
  }
  mkdirSync(here('../sql/'), { recursive: true }); mkdirSync(here('../assets/sql-test/'), { recursive: true });
  for (const [path, text] of r.files) { const u = here('../' + path); if (!existsSync(u) || readFileSync(u, 'utf8') !== text) writeFileSync(u, text); }
  console.log('SQL: ' + r.all.length + ' сабақ, ' + r.all.reduce((n, L) => n + L.tasks.length, 0) + ' есеп, ' + r.all.reduce((n, L) => n + L.questions.length, 0) + ' сұрақ.');
}
