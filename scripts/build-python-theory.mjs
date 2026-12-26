// Python сабақ беттерін құрады: тізімі python-theory-data.mjs, мәтіні python-full-lessons.mjs (2–16, 20–24) және python-strings-lessons.mjs (17–19).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { esc } from '../src/studio-render.js';
import { parseIndex } from '../src/studio-pages.js';
import { theory, comingSoon } from './python-theory-data.mjs';
import { highlight } from './python-lesson-kit.mjs';
import { stringLessons } from './python-strings-lessons.mjs';
import { fullLessons, extras } from './python-full-lessons.mjs';

const catalogPath = new URL('../python/index.html', import.meta.url);
const original = readFileSync(catalogPath, 'utf8');
const filename = lesson => String(lesson.n).padStart(2, '0') + '-' + lesson.slug + '.html';
const byNumber = new Map(theory.map(lesson => [lesson.n, lesson]));
const version = '20261220-v6';
/* «Тапсырмалар» қойындысындағы есептер парағы: шарттары scripts/python-tasks.json ішінде.
   Бірінші есептің ғана шығару жолы (solve) мен коды көрсетіледі. Қалғандарының шешімі мен сынақ мәндері (ref, cases)
   бетке шықпайды, оларды тек test/python-practice.test.mjs қолданады. */
const sheets = JSON.parse(readFileSync(new URL('python-tasks.json', import.meta.url), 'utf8'));
const levelNote = { A: 'негізгі есептер', B: 'орташа есептер', C: 'күрделі есептер' };
/* Есептің не сұрап тұрғаны қарайтылып тұрады: бұйрық етістігі бар сөйлемдер */
const ASK = /(^|[\s«(])(шығар|тап|жаз|сал|шығарсын|шықсын|көрінсін|есептесін)(?=[\s.,:!]|$)/i;
export const markAsk = text => text.split(/(?<=[.?!»])\s+(?=[А-ЯӘІҢҒҮҰҚӨҺA-Za-z0-9«])/).map(s => ASK.test(s) ? `<b class="pk-ask">${esc(s)}</b>` : esc(s)).join(' ');
const solution = item => `
        <div class="pk-solve">
          <h5>Шығару жолы</h5>
          <ol>${item.solve.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
          <pre class="st-src"><code>${highlight(item.ref)}</code></pre>
        </div>`;
function taskSheet(items) {
  const levels = Object.keys(levelNote).map(level => {
    const list = items.map((item, i) => ({ ...item, n: i + 1 })).filter(item => item.level === level);
    return `    <section class="pk-level">
      <h3>${level} деңгейі <small>${levelNote[level]}</small></h3>
      <ol class="pk-list">
${list.map(({ n, title, prompt, code, solve, ref, cases: [[input, output]] }) => `      <li class="pk-task" id="esep-${n}" value="${n}">
        <h4><span class="pk-num" aria-hidden="true">${n}.</span> ${esc(title)}</h4>
        <p>${markAsk(prompt)}</p>${code ? `\n        <pre class="pk-code"><code>${highlight(code)}</code></pre>` : ''}
        <div class="pk-io">${input ? `<div><b>Кіріс</b><pre>${esc(input)}</pre></div>` : ''}<div><b>Шығыс</b><pre>${esc(output)}</pre></div></div>${solve ? solution({ solve, ref }) : ''}
      </li>`).join('\n')}
      </ol>
    </section>`;
  });
  return `<div class="pk">
    <h2>Есептер</h2>
${levels.join('\n')}
  </div>`;
}
/* Ашылып-жабылатын бөлімдер (2–24-сабақ). false десе, бұрынғы ашық түріне қайтады */
const collapsible = true;
const tasksStyle = '<link rel="stylesheet" href="/assets/python-tasks.css?v=4">';
const lessonStyles = `<link rel="stylesheet" href="/assets/python-strings.css?v=6">
<link rel="stylesheet" href="/assets/python-lessons.css?v=5">`;

/* Каталог (тақырыптар тізімі) python/index.html ішінде parseIndex түсінетін белгілеумен сақталады:
   <h3 class="sec-title"> бөлім атауы, <li><a class="topic"> сабақ. Студия мен сервер осы белгілеуді оқиды. */
const parsed = parseIndex(original, 'python');
/* Бөлім атаулары сабақ бетіндегі тізіммен (assets/python-course-shell.js) бірдей */
const parts = [[20, 'Массивтер'], [17, 'Жолдар'], [12, 'Циклдер'], [7, 'Тармақталу'], [1, 'Негіздер']];
const sections = [];
for (const t of parsed) {
  const lesson = byNumber.get(t.num);
  const item = { ...t, descr: lesson ? lesson.lead || fullLessons.get(lesson.n).lead : t.descr, href: lesson ? filename(lesson) : t.path.replace('/python/', '') + '.html', fallback: !!lesson && !lesson.graded };
  const title = parts.find(([from]) => t.num >= from)[1];
  let sec = sections.at(-1);
  if (!sec || sec.title !== title) sections.push(sec = { title, items: [] });
  sec.items.push(item);
}
const links = parsed;
if (links.length !== 24 || links.some(t => !t.open) || theory.some(lesson => links.find(t => t.num === lesson.n)?.path !== '/python/' + filename(lesson).replace(/\.html$/, ''))) {
  throw new Error('Python catalog must link all 24 lessons, including every generated theory page.');
}

const icon = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
};
const topicsHtml = current => sections.map(sec => `    <h3 class="sec-title">${esc(sec.title)}</h3>
    <ol class="topics">
${sec.items.map(t => `    <li><a class="topic" href="${t.href}"${t.fallback ? ' data-theory-fallback' : ''}${t.num === current ? ' aria-current="page"' : ''}>
      <div class="topic-top"><span class="num">${String(t.num).padStart(2, '0')}</span></div>
      <span class="t">${esc(t.title)}</span><span class="s">${esc(t.descr)}</span>
    </a></li>`).join('\n')}
    </ol>`).join('\n');
const soonHtml = `    <section class="course-soon" aria-labelledby="soon-title">
      <h3 class="sec-title" id="soon-title">Жуырда ашылады</h3>
      <ul>
${comingSoon.map(([title, text]) => `        <li><b>${esc(title)}</b><span>${esc(text)}</span></li>`).join('\n')}
      </ul>
    </section>`;
const sidebar = (current, prefix = '') => `<div class="v6-menu"><button type="button" aria-controls="v6-side" aria-expanded="false" aria-label="Мәзір">☰</button>Python</div>
<aside class="v6-side" id="v6-side" aria-label="Курс тақырыптары">
  <a class="v6-brand" href="/"><b>&gt;_</b>Оқу кеңістігі</a>
  <a class="v6-back" href="/">Басты бет</a>
  <p class="v6-ctitle"><a href="${prefix}./">Python бағдарламалау</a></p>
  <nav class="v6-topics" aria-label="Сабақтар">
${topicsHtml(current)}
  </nav>
  <div class="v6-join"><button type="button"><i>#</i><span>Сабаққа кіру<small>Оқытушы берген кодпен</small></span></button><p class="state" role="status" hidden></p></div>
</aside>`;

const catalog = `<!doctype html>
<!-- Generated by scripts/build-python-theory.mjs: курс беті. parseIndex пен studio-topics.js үшін белгілеу сақталған. -->
<html lang="kk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Python бағдарламалау — Оқу кеңістігі</title>
<meta name="description" content="Python тілінде программалау: ${links.length} сабақ, түсіндіру, қадамдық мысал және әр сабаққа тест.">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="/assets/lesson.css">
<link rel="stylesheet" href="/assets/mint-learning.css?v=2">
<link rel="stylesheet" href="/assets/mint-catalog.css?v=2">
</head>
<body class="mint-home mint-catalog">
<header class="mint-header" data-mint-header></header>
<main class="mint-container" id="main">
  <a class="mint-back" href="/#subjects">← Барлық курстар</a>
  <section class="mint-course-head" data-course="python">
    <div>
      <h1>Python бағдарламалау</h1>
      <p>Алғашқы print()-тен екі өлшемді массивке дейін. Кез келген сабақты ашып оқи бересің, тіркелу керек емес.</p>
      <div class="stats"><div class="stat"><b>${links.length}</b><span>сабақ</span></div></div>
      <a class="mint-button" href="${sections[0].items[0].href}">1-сабақтан бастау</a>
    </div>
    <img src="/assets/learning-art/python.webp" alt="">
  </section>
  <div>
${topicsHtml(0)}
${soonHtml}
  </div>
</main>
<script src="/assets/lesson-core.js?v=20261111"></script>
<script src="/assets/join.js?v=20261223"></script>
<script src="/assets/mint-learning.js?v=3"></script>
<script src="/assets/studio-topics.js?v=20261111"></script>
</body>
</html>
`;

/* Оқытушы сабақ бастағанда осы беттің өзінде бағаланатын тапсырмалар ашылады (assets/py-work.js) */
const liveInfo = `<div class="st-live" data-live-info hidden>
    <h2>Сабақтағы тапсырмалар</h2>
    <p>Әр тапсырманы оқытушы бастайды. Бастамай тұрып жіберуге болмайды. Уақыт бітсе, жауап қабылданбайды.</p>
    <ol>
      <li><b>1. Қарапайым есептер</b><span>15 минут, 20 балл</span></li>
      <li><b>2. Қосынды және көбейтінді</b><span>20 минут, 30 балл</span></li>
      <li><b>3. Цикл және шарт</b><span>15 минут, 30 балл</span></li>
      <li><b>4. Аралас тест</b><span>10 минут, 20 балл</span></li>
    </ol>
    <p><b>Қатемен жұмыс.</b> Әр тапсырма біткен соң оқытушы сол тапсырманың қатемен жұмысын ашады. Қате есепті түзетіп қайта жіберсең, жоғалтқан баллдың 70%-ы қайтады, 30%-ы ұсталады. Кодқа 3 әрекет, тестке 1 әрекет беріледі. Уақытында жібере алмаған есепті де қатемен жұмыс кезінде жіберуге болады, бірақ оған ең көбі 70% (тестте 50%) беріледі. Қатемен жұмыс сол тапсырманың өз ішінде шығады. Оқытушы бір уақытта екі тапсырманы ашып, уақытын ұзарта алады.</p>
  </div>`;
const gradedParts = {
  styles: `<link rel="stylesheet" href="/assets/py-lesson.css">
<link rel="stylesheet" href="/assets/py-work.css?v=20261106-queue">
`,
  tasks: n => `${n === 12 ? liveInfo : ''}<div id="pyTasks" class="pl-tasks" hidden></div>`,
  summary: '<div class="t6-card st-result"><h2>Менің нәтижем</h2><button type="button" class="btn primary" id="pySumBtn">Нәтижемді көрсету</button><div id="pySum"></div></div>',
  scripts: (n, topic) => `<script src="/assets/code-editor.js"></script>
${n === 4 ? '<script src="/assets/py-figs.js"></script>\n' : ''}${n === 12 ? '<script src="/assets/py-trace.js?v=20261109"></script>\n' : ''}<script src="/assets/py-work.js?v=20261224"></script>
<script>PyWork.mount({topic:"${topic}",tasks:document.getElementById("pyTasks"),summary:document.getElementById("pySum"),summaryBtn:document.getElementById("pySumBtn")});</script>
`,
};

function render(lesson) {
  const { n, title, graded } = lesson;
  const strings = stringLessons.get(n);
  const { lead, html } = strings || fullLessons.get(n);
  const neighbor = (number, label, className) => {
    const target = links.find(link => link.num === number);
    return target ? '<a class="btn ' + className + '" href="' + target.path + '">' + label + '</a>' : '';
  };
  return `<!doctype html>
<!-- Generated by scripts/build-python-theory.mjs from scripts/${strings ? 'python-strings-lessons' : 'python-full-lessons'}.mjs -->
<html lang="kk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${n}-сабақ. ${esc(title)} — Python</title>
<meta name="description" content="${esc(lead)}">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="../assets/lesson.css">
<link rel="stylesheet" href="../assets/python-theory.css?v=${version}">
${tasksStyle}
<link rel="stylesheet" href="../assets/v6.css?v=${version}">
<link rel="stylesheet" href="/assets/mint-learning.css?v=2">
<link rel="stylesheet" href="/assets/python-course-shell.css?v=11">
<link rel="stylesheet" href="/assets/mint-exam.css?v=8">
${lessonStyles}
${graded ? gradedParts.styles : ''}</head>
<body class="v6 student-lesson python-theory python-strings" data-page="lesson" data-tone="teal">
<a class="skip" href="#main">Мазмұнға өту</a>
<header class="mint-header" data-mint-header></header>
<div class="v6-app">
${sidebar(n)}
<main class="v6-main" id="main">
  <header class="v6-lhead">
    <div class="v6-crumb"><a href="./">Python</a> / ${n}-сабақ</div>
    <h1 id="title">${esc(title)}</h1>
    <p class="lead pl-lead">${esc(lead)}</p>
  </header>
  <nav class="v6-tabs" role="tablist" aria-label="Сабақ бөлімдері">
    <a href="#theory" role="tab" aria-controls="theory" aria-selected="true">Түсіндіру</a>
    <a href="#test" role="tab" aria-controls="test" aria-selected="false">Тест</a>
    <a href="#task" role="tab" aria-controls="task" aria-selected="false">Тапсырмалар</a>
    <a href="#summary" role="tab" aria-controls="summary" aria-selected="false" data-join hidden>Қорытынды</a>
  </nav>
  <div class="v6-pane" id="theory" role="tabpanel">
${html}
  </div>
  <section class="v6-pane" id="test" role="tabpanel" hidden><div data-py-test="${n}"><div class="t6-card">Тест жүктелуде…</div></div></section>
  <section class="v6-pane" id="task" role="tabpanel" hidden>${taskSheet(sheets[n])}${graded ? gradedParts.tasks(n) : ''}</section>
  <section class="v6-pane" id="summary" role="tabpanel" hidden>${graded ? gradedParts.summary : ''}</section>
  <nav class="pt-neighbors" aria-label="Басқа сабақтар">
    ${neighbor(n - 1, 'Алдыңғы сабақ', '') || '<span></span>'}
    ${neighbor(n + 1, 'Келесі сабақ', 'primary')}
  </nav>
</main>
</div>
<script src="../assets/lesson-core.js?v=20261111"></script>
<script src="../assets/join.js?v=20261223"></script>
<script src="../assets/v6.js?v=${version}"></script>
${strings ? '' : '<script src="/assets/python-lessons.js?v=3"></script>\n'}<script src="/assets/python-strings.js?v=3"></script>
<script src="../assets/v6-lesson.js?v=20261227"></script>
${collapsible ? '<script src="/assets/lesson-accordion.js?v=1"></script>\n' : ''}${graded ? gradedParts.scripts(n, graded) : ''}<script src="/assets/mint-exam.js?v=7"></script>
<script src="/assets/mint-learning.js?v=3"></script>
<script src="/assets/python-course-shell.js?v=9"></script><script src="/assets/rail-toggle.js?v=1"></script>
</body>
</html>
`;
}

for (const lesson of theory) {
  const path = new URL('../python/' + filename(lesson), import.meta.url);
  // The first lesson uses its own expanded layout and is maintained directly.
  if (lesson.n === 1) continue;
  const html = render(lesson);
  if (!existsSync(path) || readFileSync(path, 'utf8') !== html) writeFileSync(path, html);
}
/* Қолмен жасалған беттерге толықтыру: белгілердің арасы ғана жаңарады, қалған мәтінге тимейді */
for (const [n, { html }] of extras) {
  const path = new URL('..' + links.find(link => link.num === n).path + '.html', import.meta.url);
  const before = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const put = (page, name, content, anchor) => {
    const text = `<!-- ${name}:start -->\n${content}\n<!-- ${name}:end -->\n`;
    const old = new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->\\n`);
    if (old.test(page)) return page.replace(old, () => text);
    const at = page.indexOf(anchor);
    if (at < 0) throw new Error(n + '-сабақ: толықтыру қойылатын орын табылмады: ' + anchor);
    return page.slice(0, at) + text + page.slice(at);
  };
  let page = put(before, 'extra-css', lessonStyles + '\n' + tasksStyle, '</head>');
  page = put(page, 'tasks', taskSheet(sheets[n]), '</section>');
  page = put(page, 'extra', `<section class="pt-section mint-topic-section python-strings st-extra" id="more" data-hint="Бірнеше мән шығару, бос жол, қате хабарын оқу">${html}</section>`, '  </div>\n  </div>\n<section class="mint-lesson-end">');
  page = put(page, 'extra-js', '<script src="/assets/python-strings.js?v=3"></script>', '</body>');
  if (page !== before) writeFileSync(path, page);
}
if (catalog !== original) writeFileSync(catalogPath, catalog);
console.log('Python: ' + theory.length + ' theory pages checked, ' + extras.size + ' pages extended, 24 lessons linked.');
