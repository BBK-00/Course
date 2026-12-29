/* «Жасанды интеллект» курсын құрады: scripts/ai/lessons/NN-аты.txt → ai/NN-аты.html, ai/index.html, assets/ai-test/NN.json.
   Мәтіннің пішімі: scripts/ai/README.md. Іске қосу: node scripts/build-ai.mjs */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const here = p => new URL(p, import.meta.url);
const VERSION = '20261228-2';
export const PARTS = [
  [1, 'I бөлім. ЖИ және машиналық оқыту негіздері'],
  [6, 'II бөлім. Классикалық машиналық оқыту алгоритмдері'],
  [10, 'III бөлім. Нейрондық желілер'],
  [16, 'IV бөлім. ЖИ технологиялары'],
  [20, 'V бөлім. ЖИ құралдары және этика']
];
/* Әлі жазылмаған сабақтар. Мәтіні дайын болғанда осыдан алынады. */
export const SOON = [
  [10, 'Перцептронның құрылымы', 'Кіріс, салмақ, қосынды және шешім'],
  [11, 'Перцептронның жұмысын Excel-де модельдеу', 'Салмақтарды кестеде есептеу'],
  [12, 'Нейрондық желінің архитектурасы және белсендіру функциялары', 'Қабаттар, сигмоида, ReLU'],
  [13, 'Шығын функциясы және градиенттік түсу', 'Қатені азайтудың жолы'],
  [14, 'Қатенің кері таралу әдісі', 'Салмақтардың түзетілуі'],
  [15, 'Нейрондық желілер шешетін міндеттер', 'Жіктеу, болжау, тану'],
  [16, 'Компьютерлік көру', 'Суретті сандар арқылы тану'],
  [17, 'Табиғи тілді өңдеу, сөйлеуді тану және синтездеу', 'Мәтін мен дыбыс'],
  [18, 'Күшейтіп оқыту', 'Марапат арқылы үйрену'],
  [19, 'Генеративті модельдер және үлкен тілдік модельдер', 'Мәтін мен сурет жасайтын ЖИ'],
  [20, 'TensorFlow Playground ортасында нейрондық желіні зерттеу', 'Желіні браузерде баптау'],
  [21, 'Teachable Machine арқылы модель құру', 'Өз моделіңді үйрету'],
  [22, 'Промпт-инжиниринг негіздері', 'Сұрауды нақты құру'],
  [23, 'ЖИ құралдарын оқуда қолдану', 'Тиімді әрі адал пайдалану'],
  [24, 'Жасанды интеллект этикасы және қауіпсіздігі', 'Әділдік, дербес дерек, жауапкершілік']
];

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const json = v => JSON.stringify(v).replace(/</g, '\\u003c');
const pad = n => String(n).padStart(2, '0');
/* x̄, ȳ: сызықшаны қаріпке сенбей, өзіміз саламыз */
const BAR = '\u0304', bars = t => t.replaceAll('ȳ', 'y' + BAR);
const md = t => bars(esc(t)).replace(/([xy])\u0304/g, '<span class="ai-bar">$1</span>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${a}</a>`);
const cells = line => line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
const tableHtml = rows => { const [head, ...body] = rows.filter(l => !/^\|[-| ]+$/.test(l)).map(cells); return `<div class="st-scroll"><table class="st-table"><thead><tr>${head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
const ASK = /\?$|(^|[\s«(])(жаз|тап|есепте|сана|анықта|салыстыр|таңда|түсіндір|құр|сал|толтыр|жина|тексер|бөл)(?=[\s.,:!]|$)/i;
const ask = text => text.split(/(?<=[.?!])\s+(?=[А-ЯӘІҢҒҮҰҚӨҺ«`])/).map(s => ASK.test(s) ? `<b class="pk-ask">${md(s)}</b>` : md(s)).join(' ');

/* Формула: {a // b} бөлшек, x_1 төменгі, x^2 жоғарғы индекс, sqrt(...) түбір, sum қосынды */
export function math(src) {
  const T = bars(src).match(/[xy]\u0304|sqrt\(|sum|[{}()|^_]|\/\/|[\d]+(?:[.,]\d+)?|[A-Za-z](?![A-Za-z])|[A-Za-zА-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһЁё][A-Za-zА-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһЁё\d-]*(?: (?=[а-яәіңғүұқөһ])[а-яәіңғүұқөһ-]+)*|[^\s]/g);
  let i = 0;
  const atom = () => {
    const t = T[i++];
    if (t === '{') { const a = row('//'); i++; const b = row('}'); i++; return `<mfrac>${a}${b}</mfrac>`; }
    if (t === 'sqrt(') { const a = row(')'); i++; return `<msqrt>${a}</msqrt>`; }
    if (t === '(') { const a = row(')'); i++; return `<mrow><mo>(</mo>${a}<mo>)</mo></mrow>`; }
    if (t === 'sum') return '<mo>∑</mo>';
    if (/^\d/.test(t)) return `<mn>${t}</mn>`;
    if (t[1] === BAR) return `<mover accent="true"><mi>${t[0]}</mi><mo stretchy="false">‾</mo></mover>`;
    if (/^[A-Za-zŷ]$/.test(t)) return `<mi>${t}</mi>`;
    if (/^[A-Za-zА-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһЁё]/.test(t)) return `<mtext>${t}</mtext>`;
    return `<mo>${t === '-' ? '−' : esc(t)}</mo>`;
  };
  const row = end => {
    let out = '';
    while (i < T.length && T[i] !== end) {
      let a = atom();
      if (T[i] === '_') { i++; a = `<msub>${a}${atom()}</msub>`; if (T[i] === '^') { i++; a = a.replace(/^<msub>/, '<msubsup>').replace(/<\/msub>$/, '') + atom() + '</msubsup>'; } }
      else if (T[i] === '^') { i++; a = `<msup>${a}${atom()}</msup>`; }
      out += a;
    }
    if (end && i >= T.length) throw Error('формула жабылмаған: ' + src);
    return `<mrow>${out}</mrow>`;
  };
  return `<math display="block">${row()}</math>`;
}

const card = (i, badge, open, text, answer) => `<details><summary><span class="st-bar"><b class="st-no">${i}</b>${badge}<span class="st-open"><i>${open}</i><i>Жасыру</i></span></span><span class="ai-ask">${md(text)}</span></summary><div>${answer}</div></details>`;

export function parse(name) {
  const text = readFileSync(here('./ai/lessons/' + name), 'utf8').replace(/\r\n/g, '\n');
  const fail = m => { throw Error(name + ': ' + m); };
  const [main, ...rest] = text.split(/^%% /m), L = { file: name, n: Number(name.slice(0, 2)), slug: name.replace(/\.txt$/, ''), tasks: [], questions: [], demos: [], photos: [], count: 10 };
  const at = main.indexOf('\n## ');
  for (const l of main.slice(0, at).split('\n')) { const m = /^(\w+): (.*)$/.exec(l); if (m) L[m[1]] = m[2]; }
  for (const k of ['title', 'short', 'lead']) if (!L[k]) fail(k + ' жоқ');
  L.sections = main.slice(at + 1).split(/^## /m).slice(1).map(sec => { const nl = sec.indexOf('\n'), [id, title] = sec.slice(0, nl).split(' | '); return { id, title, html: body(L, sec.slice(nl + 1), fail) }; });
  for (const block of rest) {
    const nl = block.indexOf('\n'), kind = block.slice(0, nl).trim(), list = block.slice(nl + 1).split('\n').filter(Boolean);
    if (kind === 'tasks') for (const l of list) { if (l.startsWith('+ ')) L.tasks.at(-1).solve.push(l.slice(2)); else L.tasks.push(task(l, L.tasks.length + 1, fail)); }
    else if (kind === 'test') L.questions = list.map(l => question(l, fail));
    else fail('белгісіз бөлім ' + kind);
  }
  return L;
}

function body(L, text, fail) {
  const lines = text.split('\n'), out = []; let i = 0, open = null;
  const flush = () => { if (open) out.push(`<div class="${open.cls}">${open.items.join('')}</div>`); open = null; };
  const group = (cls, make) => { if (open?.cls !== cls) { flush(); open = { cls, items: [] }; } open.items.push(make(open.items.length + 1)); };
  while (i < lines.length) {
    const l = lines[i];
    if (l === '') { i++; continue; }
    const m = /^@(\w+) ?(.*)$/.exec(l);
    if (m) {
      const [, name, arg] = m, p = arg.split(' :: '); i++;
      if (name === 'scene') {
        const [file, title, detail, alt] = p;
        if (p.length !== 4 || p.some(x => !x.trim()) || !/^[a-z-]+$/.test(file) ||
            !existsSync(here('../assets/ai/examples/' + file + '.webp'))) fail('@scene: ' + arg);
        group('ai-scenes', () => `<figure class="ai-scene"><img src="/assets/ai/examples/${file}.webp" width="480" height="480" loading="lazy" alt="${esc(alt)}"><figcaption><strong>${esc(title)}</strong>${md(detail)}</figcaption></figure>`);
        continue;
      }
      if (name === 'guess') { if (p.length !== 2) fail('@guess: ' + arg); group('st-predict', n => card(n, '<span class="st-badge ask">Қандай нәтиже шығады?</span>', 'Жауабын көру', p[0], `<p>${md(p[1])}</p>`)); continue; }
      if (name === 'bug') { if (p.length !== 3) fail('@bug: ' + arg); group('st-bugs', n => card(n, '<span class="st-badge">Қате тұжырым</span>', 'Талдауын көру', p[0], `<p>${md(p[1])}</p><p class="st-fix">Дұрысы:</p><p>${md(p[2])}</p>`)); continue; }
      if (name === 'step') { if (p.length < 2) fail('@step: ' + arg); group('ai-steps', n => `<div class="ai-step"><b>${n}</b><div><h4>${md(p[0])}</h4><p>${md(p[1])}</p>${p[2] ? math(p[2]) : ''}</div></div>`); continue; }
      if (name === 'art' && open?.cls === 'ai-scenes') {
        const [id, caption] = arg.split(' | ');
        const svg = readFileSync(here('./ai/art/' + id + '.svg'), 'utf8').trim();
        open.items.push(`<figure class="ai-diagram">${svg.replace('<svg ', `<svg role="img" aria-label="${esc(caption)}" `)}<figcaption>${md(caption)}</figcaption></figure>`);
        continue;
      }
      flush();
      if (name === 'demo') { const k = arg.indexOf(' '), n = k < 0 ? arg : arg.slice(0, k), data = k < 0 ? '' : arg.slice(k + 1); if (data) JSON.parse(data); L.demos.push(n); out.push(`<div class="st-demo ai-demo" data-ai="${n}">${data ? `<script type="application/json">${json(JSON.parse(data))}</script>` : ''}<noscript>Бұл бөлік JavaScript қосулы кезде жұмыс істейді.</noscript></div>`); }
      else if (name === 'math') out.push(`<div class="ai-math">${math(arg)}</div>`);
      else if (name === 'tip') out.push(`<aside class="pt-tip"><b>Есте сақта</b><p>${md(arg)}</p></aside>`);
      else if (name === 'sheet') { while (lines[i] === '') i++; const t = []; while (/^\|/.test(lines[i] || '')) t.push(lines[i++]); out.push(`<div class="pt-ideas st-sheet">${tableHtml(t)}</div>`); }
      else if (name === 'art') { const p = arg.split(' | '), f = here('./ai/art/' + p[0] + '.svg'); if (!existsSync(f)) fail('сурет жоқ: ' + p[0]); out.push(`<figure class="ai-art">${readFileSync(f, 'utf8').trim().replace('<svg ', `<svg role="img" aria-label="${esc(p[1])}" `)}<figcaption>${md(p[1])}</figcaption></figure>`); }
      else if (name === 'photo') { /* @photo файл :: ені :: биіктігі :: сипаттама :: авторы. Файл әлі жоқ болса, орны бос қалмайды. */
        const [file, w, h, alt, credit] = p; if (!credit) fail('@photo: ' + arg); L.photos.push(file);
        if (!existsSync(here('../assets/ai/' + file))) { console.warn(L.file + ': фото әлі жоқ, қосылмады: ' + file); continue; }
        group('ai-photos', () => `<figure><img src="/assets/ai/${file}" width="${w}" height="${h}" loading="lazy" alt="${esc(alt)}"><figcaption>${md(alt)}<small>${md(credit)}</small></figcaption></figure>`);
      } else fail('белгісіз @' + name);
      continue;
    }
    flush();
    if (/^\|/.test(l)) { const t = []; while (/^\|/.test(lines[i] || '')) t.push(lines[i++]); out.push(tableHtml(t)); }
    else if (/^(\d+\.|-) /.test(l)) { const tag = /^\d/.test(l) ? 'ol' : 'ul', items = []; while (/^(\d+\.|-) /.test(lines[i] || '')) items.push(lines[i++].replace(/^(\d+\.|-) /, '')); out.push(`<${tag} class="sq-list">${items.map(x => `<li>${md(x)}</li>`).join('')}</${tag}>`); }
    else if (/^### /.test(l)) { out.push(`<h3 class="sq-h3">${md(l.slice(4))}</h3>`); i++; }
    else if (/^! /.test(l)) { out.push(`<p class="st-note">${md(l.slice(2))}</p>`); i++; }
    else { const p = []; while (lines[i] && !/^(@|\||! |#|- |\d+\. )/.test(lines[i])) p.push(lines[i++]); if (!p.length) fail('түсініксіз жол: ' + l); out.push(`<p>${md(p.join(' '))}</p>`); }
  }
  flush();
  return out.join('\n    ');
}

/* A|Атауы|Шарты|=жауап;басқа жазылуы        қысқа жауап
   A|...|=0,8 ## 8/10                        ## соңындағы өрнекті тест есептеп, жауаппен салыстырады
   A|...|~Қалай тексеру керегі               ашық жұмыс
   Шарттағы {{а;б / в;г}} — кесте, бірінші жолы тақырып */
function task(line, n, fail) {
  const p = line.split('|'); if (p.length !== 4) fail('есеп жолы (' + p.length + '): ' + line);
  const [level, title, prompt, ref] = p, t = { n, level, title, solve: [] }, shown = /\{\{(.+?)\}\}/.exec(prompt);
  if (!'ABC'.includes(level)) fail('деңгей: ' + level);
  t.prompt = prompt.replace(/\s*\{\{.+?\}\}/, ''); if (shown) t.table = shown[1].split(' / ').map(r => '|' + r.split(';').join('|') + '|');
  if (ref[0] === '~') return { ...t, see: ref.slice(1) };
  if (ref[0] !== '=') fail('жауап = не ~ белгісінен басталады: ' + line);
  const [answers, check] = ref.slice(1).split(' ## ');
  return { ...t, answers: answers.split(';'), check };
}
/* c — есеп, e — талдау, t — теория | сұрақ | дұрыс | қате | қате | қате | түсіндірме */
function question(line, fail) {
  const p = line.split('|'); if (p.length !== 7 || !'cet'.includes(p[0]) || p.some(x => !x)) fail('тест жолы (' + p.length + '): ' + line);
  const options = p.slice(2, 6); if (new Set(options).size !== 4) fail('жауаптар қайталанған: ' + line);
  const [reason, check] = p[6].split(' ## ');
  return { type: p[0], prompt: p[1], code: '', options, reason, check };
}
const bank = L => { const questions = L.questions.map(({ check, ...q }) => q); return JSON.stringify({ version: createHash('sha1').update(JSON.stringify([L.count, questions])).digest('hex').slice(0, 8), count: L.count, questions }); };

/* ---------- бет ---------- */
const levelNote = { A: 'негізгі есептер', B: 'орташа есептер', C: 'күрделі есептер' };
const taskSheet = L => `<div class="pk sq-tasks">
    <h2>Есептер</h2>
    <p class="sq-tintro">Есепті дәптеріңе шығарып, жауабын өріске жаз да, бірден тексер. Ондық бөлшекті үтірмен де, нүктемен де жазуға болады.</p>
${Object.keys(levelNote).map(level => `    <section class="pk-level">
      <h3>${level} деңгейі <small>${levelNote[level]}</small></h3>
      <ol class="pk-list">
${L.tasks.filter(t => t.level === level).map(t => `      <li class="pk-task" id="esep-${t.n}" value="${t.n}">
        <h4><span class="pk-num" aria-hidden="true">${t.n}.</span> ${md(t.title)}</h4>
        <p>${ask(t.prompt)}</p>${t.table ? tableHtml(t.table) : ''}${t.solve.length ? `
        <div class="pk-solve"><h5>Шығару жолы</h5><ol>${t.solve.map(s => `<li>${md(s)}</li>`).join('')}</ol>${t.answers ? `<p>Жауабы: <b>${esc(t.answers[0])}</b></p>` : ''}</div>` : ''}
        ${t.answers ? `<div class="ai-task" data-answers="${esc(JSON.stringify(t.answers))}"></div>` : `<p class="sq-see"><b>Қалай тексеремін?</b> ${md(t.see)}</p>`}
      </li>`).join('\n')}
      </ol>
    </section>`).join('\n')}
  </div>`;
const partOf = n => PARTS.findLast(([from]) => n >= from)[1];
function rail(all, L) {
  return `<aside class="mint-rail" id="mint-topics" aria-label="Курс тақырыптары"><a class="mint-back" href="/#subjects">← Барлық курстар</a><div class="mint-python-brand"><img src="/assets/ai/course.svg" alt=""><div><strong>Жасанды интеллект</strong><small>${all.length + SOON.length} сабақ</small></div></div>
${PARTS.map(([, title]) => { const list = all.filter(x => partOf(x.n) === title), soon = SOON.filter(x => partOf(x[0]) === title); return `<details${list.includes(L) ? ' open' : ''}><summary>${title}<span>⌄</span></summary>${list.map(x => `<a href="${x.slug}.html"${x === L ? ' aria-current="page"' : ''}><span>${pad(x.n)}</span>${esc(x.title)}</a>`).join('')}${soon.map(x => `<span class="ai-soon"><span>${pad(x[0])}</span>${esc(x[1])}<small>жақында</small></span>`).join('')}</details>`; }).join('\n')}
</aside><script src="/assets/rail-toggle.js?v=1"></script>`;
}
function page(all, L) {
  const near = (n, label, cls) => { const t = all.find(x => x.n === n); return t ? `<a class="btn ${cls}" href="${t.slug}.html">${label}</a>` : '<span></span>'; };
  return `<!doctype html>
<!-- Generated by scripts/build-ai.mjs from scripts/ai/lessons/${L.file} -->
<html lang="kk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${L.n}-сабақ. ${esc(L.title)} — Жасанды интеллект</title>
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
<link rel="stylesheet" href="/assets/sql-course.css?v=20261227">
<link rel="stylesheet" href="/assets/ai-course.css?v=${VERSION}">
<link rel="stylesheet" href="/assets/ai/examples/illustrations.css">
</head>
<body class="v6 student-lesson python-theory python-strings mint-python-page sql-course ai-course" data-page="lesson">
<a class="skip" href="#main">Мазмұнға өту</a>
<header class="mint-header" data-mint-header></header>
<div class="v6-app python-course-layout">
<div class="mint-lesson-toolbar"><a href="/#subjects">← Барлық курстар</a><button type="button" id="mint-topics-open" class="mint-topic-button" aria-controls="mint-topics" aria-expanded="false">☰ Тақырыптар</button></div>
${rail(all, L)}
<main class="v6-main python-course-content" id="main">
  <header class="v6-lhead">
    <div class="v6-crumb"><a href="./">Жасанды интеллект</a> / ${L.n}-сабақ</div>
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
  <section class="v6-pane" id="test" role="tabpanel" hidden><div data-py-test="${L.n}" data-bank="/assets/ai-test/" data-course="ЖИ" data-kinds="Есеп,Талдау,Теория"><div class="t6-card">Тест жүктелуде…</div></div></section>
  <section class="v6-pane" id="task" role="tabpanel" hidden>${taskSheet(L)}</section>
  <section class="v6-pane" id="summary" role="tabpanel" hidden></section>
  <nav class="pt-neighbors" aria-label="Басқа сабақтар">
    ${near(L.n - 1, 'Алдыңғы сабақ', '')}
    ${near(L.n + 1, 'Келесі сабақ', 'primary')}
  </nav>
</main>
</div>
<script src="/assets/lesson-core.js?v=20261111"></script>
<script src="/assets/join.js?v=20261223"></script>
<script src="/assets/ai-course.js?v=${VERSION}"></script>
<script src="/assets/v6-lesson.js?v=20261227"></script>
<script src="/assets/lesson-accordion.js?v=1"></script>
<script src="/assets/mint-exam.js?v=9"></script>
<script src="/assets/mint-learning.js?v=5"></script>
</body>
</html>
`;
}
function catalog(all) {
  return `<!doctype html>
<!-- Generated by scripts/build-ai.mjs -->
<html lang="kk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Жасанды интеллект — Оқу кеңістігі</title>
<meta name="description" content="Жасанды интеллект нөлден: ұғымдар, машиналық оқыту алгоритмдері, нейрондық желілер. Әр тақырып қозғалатын модельмен түсіндіріледі.">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/assets/lesson.css">
<link rel="stylesheet" href="/assets/mint-learning.css?v=2">
<link rel="stylesheet" href="/assets/mint-catalog.css?v=2">
</head>
<body class="mint-home mint-catalog">
<header class="mint-header" data-mint-header></header>
<main class="mint-container" id="main">
  <a class="mint-back" href="/#subjects">← Барлық курстар</a>
  <section class="mint-course-head" data-course="ai" style="background:#ece8fd">
    <div>
      <h1>Жасанды интеллект</h1>
      <p>Машина деректен қалай үйренеді? Әр алгоритмді өз қолыңмен қозғап көріп, қағазда есептеп, тестпен тексересің.</p>
      <div class="stats"><div class="stat"><b>${all.length + SOON.length}</b><span>сабақ</span></div><div class="stat"><b>${all.length}</b><span>ашық</span></div><div class="stat"><b>${all.reduce((n, L) => n + L.tasks.length, 0)}</b><span>есеп</span></div><div class="stat"><b>${all.reduce((n, L) => n + L.questions.length, 0)}</b><span>тест сұрағы</span></div></div>
      <a class="mint-button" href="${all[0].slug}.html">1-сабақтан бастау</a>
    </div>
    <img src="/assets/ai/course.svg" alt="">
  </section>
  <div>
${PARTS.map(([, title]) => `    <h3 class="sec-title">${title}</h3>
    <ol class="topics">
${[...all.filter(x => partOf(x.n) === title).map(x => `    <li><a class="topic" href="${x.slug}.html">
      <div class="topic-top"><span class="num">${pad(x.n)}</span></div>
      <span class="t">${esc(x.title)}</span><span class="s">${esc(x.short)}</span>
    </a></li>`), ...SOON.filter(x => partOf(x[0]) === title).map(x => `    <li><div class="topic soon">
      <div class="topic-top"><span class="num">${pad(x[0])}</span><span class="badge soon">Жақында</span></div>
      <span class="t">${esc(x[1])}</span><span class="s">${esc(x[2])}</span>
    </div></li>`)].join('\n')}
    </ol>`).join('\n')}
  </div>
</main>
<script src="/assets/lesson-core.js?v=20261111"></script>
<script src="/assets/join.js?v=20261223"></script>
<script src="/assets/mint-learning.js?v=5"></script>
</body>
</html>
`;
}

export function build() {
  const all = readdirSync(here('./ai/lessons/')).filter(f => /^\d\d-.*\.txt$/.test(f)).sort().map(parse);
  const files = new Map([['ai/index.html', catalog(all)]]);
  for (const L of all) { files.set('ai/' + L.slug + '.html', page(all, L)); files.set('assets/ai-test/' + pad(L.n) + '.json', bank(L)); }
  return { all, files };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { all, files } = build();
  for (const d of ['../ai/', '../assets/ai-test/', '../assets/ai/']) mkdirSync(here(d), { recursive: true });
  for (const [path, text] of files) { const u = here('../' + path); if (!existsSync(u) || readFileSync(u, 'utf8') !== text) writeFileSync(u, text); }
  console.log('ЖИ: ' + all.length + ' сабақ, ' + all.reduce((n, L) => n + L.tasks.length, 0) + ' есеп, ' + all.reduce((n, L) => n + L.questions.length, 0) + ' сұрақ.');
}
