// «Жасанды интеллект» курсы: есеп пен тест жауаптары дұрыс па, қайталану жоқ па, беттер мәтінмен сәйкес пе.
import { readFileSync } from 'node:fs';
import { build, PARTS, SOON } from '../scripts/build-ai.mjs';
import '../assets/ai-course.js';

const problems = [], bad = (...a) => problems.push(a.join(' '));
const { all, files } = build(), AiMath = globalThis.AiMath;
const script = readFileSync(new URL('../assets/ai-course.js', import.meta.url), 'utf8');
const number = s => { const m = /^[−-]?\d+(?:[ \u00a0]\d{3})*(?:,\d+)?/.exec(s); return m ? Number(m[0].replace('−', '-').replace(/[ \u00a0]/g, '').replace(',', '.')) : NaN; };
const value = code => Function('AiMath', 'return (' + code + ')')(AiMath);
const agrees = (code, shown) => { const v = value(code); return typeof v === 'number' ? Math.abs(v - number(shown)) < 1e-6 : String(v) === shown; };

/* 1. Сабақтар мен бөлімдер: 24 сабақ, нөмірі үзілмейді */
const numbers = [...all.map(L => L.n), ...SOON.map(x => x[0])];
if (numbers.length !== 24 || numbers.some((n, i) => n !== i + 1)) bad('сабақ нөмірлері:', numbers.join());
if (PARTS.length !== 5) bad('бөлім саны:', PARTS.length);

const once = new Map(), uniq = (what, key, where) => { if (once.has(what + key)) bad(where, what + ' қайталанған (' + once.get(what + key) + '):', key); once.set(what + key, where); };
let checked = 0;
for (const L of all) {
  /* 2. Есептер */
  if (L.tasks.length < 5 || L.tasks.length > 20) bad(L.file, 'есеп саны', L.tasks.length);
  for (const t of L.tasks) {
    const where = t.n + '-есеп';
    if ((t.n === 1) !== t.solve.length > 0) bad(L.file, where + ': шығару жолы тек 1-есепте болады');
    if (t.check) { checked++; if (!agrees(t.check, t.answers[0])) bad(L.file, where + ':', t.title, 'есебі', value(t.check), 'жазылғаны', t.answers[0]); }
    uniq('есеп атауы', t.title, L.file); uniq('есеп шарты', t.prompt, L.file);
  }
  /* 3. Тест қоры */
  if (L.questions.length < 10 || L.questions.length > 30) bad(L.file, 'сұрақ саны', L.questions.length);
  for (const q of L.questions) {
    uniq('тест сұрағы', q.prompt, L.file);
    if (!q.check) continue;
    checked++;
    if (!agrees(q.check, q.options[0])) bad(L.file, 'тест жауабы:', q.prompt, value(q.check), q.options[0]);
    if (q.options.slice(1).some(o => agrees(q.check, o))) bad(L.file, 'қате нұсқа да дұрыс:', q.prompt);
  }
  /* 4. Түсіндірме */
  if (L.sections.at(-1).id !== 'nusqaulyq') bad(L.file, 'соңғы бөлім «Ықшам нұсқаулық» емес');
  if (new Set(L.sections.map(s => s.id)).size !== L.sections.length) bad(L.file, 'бөлім id қайталанған');
  if (!L.demos.length) bad(L.file, 'анимация жоқ');
  for (const d of L.demos) if (!new RegExp('^    ' + d + '\\(box', 'm').test(script)) bad(L.file, 'белгісіз анимация:', d);
  const text = readFileSync(new URL('../scripts/ai/lessons/' + L.file, import.meta.url), 'utf8');
  for (const [w] of text.matchAll(/[A-Za-zА-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһЁё]+/g)) if (/[a-z]/i.test(w) && /[А-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһЁё]/.test(w)) bad(L.file, 'латын мен кирилл аралас сөз:', w);
}

/* 5. Мәтіндегі есептелген мысалдар модельдің өзімен сәйкес */
const near = (a, b, what) => { if (Math.abs(a - b) > .006) bad(what, a, b); };
const line = AiMath.ols([[1, 50], [2, 55], [3, 65], [4, 70], [5, 80]]);
near(line.k, 7.5, 'еңіс'); near(line.b, 41.5, 'бос мүше');
near(AiMath.gini([1, 1, 1, 1, 1, 1, 0, 0, 0, 0]), .48, 'Джини');
near(.6 * AiMath.gini([1, 1, 1, 1, 1, 0]) + .4 * AiMath.gini([1, 0, 0, 0]), .32, 'салмақты Джини');
const films = [[7, 8, 0], [4, 6, 0], [7, 4, 1], [5, 4, 1], [4, 9, 0]];
if (AiMath.knn(films, [4, 4], 3).cls !== 1 || AiMath.knn(films, [4, 4], 5).cls !== 0) bad('kNN мысалы');
const pts = [2, 4, 10, 12].map(v => [v, 0]), centers = AiMath.kmeans(pts, [[2, 0], [4, 0]]);
near(centers[0][0], 3, 'орталық'); near(centers[1][0], 11, 'орталық'); near(AiMath.sse(pts, centers), 4, 'SSE');

/* 6. Дайын беттер мәтіндермен сәйкес */
for (const [path, text] of files) { let now = ''; try { now = readFileSync(new URL('../' + path, import.meta.url), 'utf8').replace(/\r\n/g, '\n'); } catch { /* жоқ */ } if (now !== text) bad('бет ескірген, қайта құр: node scripts/build-ai.mjs', path); }

if (problems.length) { console.error(problems.join('\n')); throw Error(problems.length + ' мәселе'); }
console.log('ЖИ курсы: ' + all.length + ' сабақ, ' + checked + ' жауап есептеліп тексерілді.');
