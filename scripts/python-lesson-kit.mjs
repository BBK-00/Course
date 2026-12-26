/* Python сабақтарының «Түсіндіру» бөлігін құрайтын ортақ құралдар.
   Қолданатындар: python-strings-lessons.mjs (17–19), python-full-lessons.mjs (қалғандары). */
import { existsSync, readFileSync } from 'node:fs';
import { esc } from '../src/studio-render.js';

const KEYWORDS = /("""[\s\S]*?"""|f?"(?:[^"\\]|\\.)*"|f?'(?:[^'\\]|\\.)*'|#.*|\b(?:for|while|if|elif|else|in|and|or|not|True|False|None)\b|\b(?:print|input|int|float|str|len|range|type|enumerate)\b|\b\d+(?:\.\d+)?\b)/g;
export const highlight = code => code.split(KEYWORDS).map((w, i) => {
  if (!(i % 2)) return esc(w);
  const kind = /^f?["']/.test(w) ? 's' : w[0] === '#' ? 'c' : /^\d/.test(w) ? 'n' : 'k';
  return `<span class="st-${kind}">${esc(w)}</span>`;
}).join('');
/* `код` белгісі бар қысқа мәтін */
export const md = text => esc(text).split(/(`[^`]+`)/).map((part, i) => {
  if (!(i % 2)) return part;
  const code = part.slice(1, -1).replace(/\*/g, '&#42;');
  return code.includes('\n') ? `<code class="st-multi">${code}</code>` : `<code>${code}</code>`;
}).join('').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/&#42;/g, '*');

const examples = [];
export const p = text => `<p>${md(text)}</p>`;
/* Әр жолдың нәтижесі сол жолдың оң жағында: ['код', 'нәтиже'] немесе 'код' */
export function rows(list) {
  const pairs = list.map(r => Array.isArray(r) ? r : [r]);
  examples.push({ code: pairs.map(r => r[0]).join('\n'), out: pairs.filter(r => r.length > 1).map(r => r[1]).join('\n') });
  return `<div class="st-rows">${pairs.map(([code, out]) => `<div><code>${highlight(code) || ' '}</code>${out === undefined ? '' : `<output>${out === '' ? '<i>бос жол</i>' : esc(out)}</output>`}</div>`).join('')}</div>`;
}
/* Код және астындағы экран */
export function block(code, out, input = '') {
  examples.push({ code, out, input });
  return `<div class="st-block"><pre class="st-src"><code>${highlight(code)}</code></pre>${input ? `<p class="st-given">Енгізілгені: <code>${esc(input).replace(/\n/g, '</code> және <code>')}</code></p>` : ''}${screen(out)}</div>`;
}
export const table = (head, body) => `<div class="st-scroll"><table class="st-table"><thead><tr>${head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export const demo = (name, data) => `<div class="st-demo" data-demo="${name}">${data ? `<script type="application/json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}<noscript>Бұл бөлік JavaScript қосулы кезде жұмыс істейді.</noscript></div>`;
export const note = text => `<p class="st-note">${md(text)}</p>`;
export const split = (left, right) => `<div class="st-split"><div>${left}</div><div>${right}</div></div>`;
/* Ашылатын карточканың басы: нөмірі, белгісі, батырмасы. Астында код тұрады */
const cardHead = (i, badge, ask, code) => `<summary><span class="st-bar"><b class="st-no">${i + 1}</b>${badge}<span class="st-open"><i>${ask}</i><i>Жасыру</i></span></span><code>${highlight(code)}</code></summary>`;
/* Алдымен болжайды, содан кейін басып тексереді */
export function predict(list) {
  for (const [code, out] of list) examples.push({ code, out });
  return `<div class="st-predict">${list.map(([code, out, why], i) => `<details>${cardHead(i, '<span class="st-badge ask">Не шығады?</span>', 'Жауабын көру', code)}<div><output>${esc(out)}</output><p>${md(why)}</p></div></details>`).join('')}</div>`;
}
/* Дайын кодтың нақты Python-дағы шығысы. Код өзгерсе: node scripts/build-python-traces.mjs */
const outputsFile = new URL('./python-outputs.json', import.meta.url);
const outputs = existsSync(outputsFile) ? JSON.parse(readFileSync(outputsFile, 'utf8')) : {};
function realOutput(code, input = '') {
  const key = JSON.stringify([code, input]);
  if (globalThis.collectOutputs) { globalThis.collectOutputs.push([code, input]); return ''; }
  if (outputs[key] === undefined) throw new Error('Шығысы жоқ мысал. Алдымен: node scripts/build-python-traces.mjs\n' + key);
  return outputs[key];
}
const screen = (text, bad) => text === '' ? '<pre class="st-screen empty">Экранға ештеңе шықпайды</pre>' : `<pre class="st-screen${bad ? ' bad' : ''}" aria-label="Экранға шығатыны">${esc(text)}</pre>`;
/* Қате код пен дұрыс нұсқасы: екеуі де толық жазылады, астында экранға шығатыны. setup — алғашқы жолдары */
export function mistakes(list) {
  return `<div class="st-bugs">${list.map((m, i) => {
    const bad = (m.setup || '') + m.bad, fix = (m.setup || '') + m.fix;
    /* skip — шексіз цикл сияқты, іске қосуға болмайтын код. Экранын shows айтады */
    if (!m.skip) examples.push({ code: bad, error: m.error || null, input: m.input, shown: realOutput(bad, m.input) });
    examples.push({ code: fix, input: m.input, shown: realOutput(fix, m.input) });
    const given = m.input ? `<p class="st-given">Енгізілгені: <code>${esc(m.input)}</code></p>` : '';
    return `<details>${cardHead(i, `<span class="st-badge${m.error ? '' : ' quiet'}">${esc(m.label || m.error || 'Нәтижесі бұрыс')}</span>`, 'Қатесін көру', bad)}<div>${given}${screen(m.skip ? m.shows : realOutput(bad, m.input), m.skip || m.error)}<p>${md(m.why)}</p><p class="st-fix">Дұрысы:</p><div class="st-block"><pre class="st-src"><code>${highlight(fix)}</code></pre>${given}${screen(realOutput(fix, m.input))}</div></div></details>`;
  }).join('')}</div>`;
}
/* Қадамдап орындау: әр tab — нақты код және дайын кадрлар */
export function trace(tabs) {
  for (const t of tabs) examples.push({ code: t.code.join('\n'), out: t.frames.at(-1).out });
  return demo('trace', tabs.map(t => ({ ...t, code: t.code.map(highlight) })));
}
/* Нақты Python орындаған қадамдар. Кадрлары scripts/python-traces.json ішінде дайын тұрады,
   код өзгерсе: node scripts/build-python-traces.mjs
   tab: { name, code: [['жол', 'түсініктеме, {айнымалы} қоюға болады']], vars: 'a b', input, list, at, grid } */
const tracesFile = new URL('./python-traces.json', import.meta.url);
const traces = existsSync(tracesFile) ? JSON.parse(readFileSync(tracesFile, 'utf8')) : {};
export function run(tabs) {
  return demo('trace', tabs.map(tab => {
    const key = JSON.stringify(tab);
    if (globalThis.collectTraces) globalThis.collectTraces.push(tab);
    else if (!traces[key]) throw new Error('Қадамдары жоқ мысал. Алдымен: node scripts/build-python-traces.mjs\n' + key);
    const frames = globalThis.collectTraces ? [{ out: '' }] : traces[key];
    const code = tab.code.map(line => [].concat(line)[0]);
    examples.push({ code: code.join('\n'), out: frames.at(-1).out, input: tab.input });
    return { name: tab.name, input: tab.input, code: code.map(highlight), frames };
  }));
}
export const sheet = (list, tip) => `<p class="st-p">Сабақтың маңызды тұстары бір жерде.</p><div class="pt-ideas st-sheet">${table(['Код', 'Не істейді'], list)}</div>${tip ? `<aside class="pt-tip"><b>Есте сақта</b><p>${md(tip)}</p></aside>` : ''}`;

/* Сабақтарда қайталанатын бөлімдер */
export const bugs = (intro, list) => ['qateler', 'Типтік қателерді талдау', p(intro) + mistakes(list)];
export const guess = (list, intro = 'Нәтижесін ойша айт, содан кейін басып тексер.') => ['boljau', 'Нәтижені болжау', p(intro) + predict(list)];
export const recap = (list, tip) => ['nusqaulyq', 'Ықшам нұсқаулық', sheet(list, tip)];

export function build(make) {
  examples.length = 0;
  const { lead, sections } = make();
  const html = `  <nav class="st-toc" aria-label="Сабақ мазмұны">${sections.map(([id, title]) => `<a href="#${id}">${esc(title)}</a>`).join('')}</nav>
${sections.map(([id, title, body]) => `  <section class="st-sec" id="${id}">
    <h2>${esc(title)}</h2>
    ${body}
  </section>`).join('\n')}
  <p class="st-next"><a class="btn primary" href="#test">Тестпен тексеру</a></p>`;
  return { lead, html, examples: [...examples] };
}
