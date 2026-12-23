/* 17–19-сабақтардың (жолдар) «Түсіндіру» бөлігі.
   Мәтін мен код осы жерде, интерактивті бөліктері assets/python-strings.js ішінде.
   Өзгерткен соң: node scripts/build-python-theory.mjs, содан кейін node test/python-theory.test.mjs
   (тест барлық мысалды нақты Python-да орындап, нәтижесін салыстырады). */
import { esc } from '../src/studio-render.js';

const KEYWORDS = /("""[\s\S]*?"""|f?"(?:[^"\\]|\\.)*"|f?'(?:[^'\\]|\\.)*'|#.*|\b(?:for|while|if|elif|else|in|and|or|not|True|False|None)\b|\b(?:print|input|int|float|str|len|range|type|enumerate)\b|\b\d+(?:\.\d+)?\b)/g;
export const highlight = code => code.split(KEYWORDS).map((w, i) => {
  if (!(i % 2)) return esc(w);
  const kind = /^f?["']/.test(w) ? 's' : w[0] === '#' ? 'c' : /^\d/.test(w) ? 'n' : 'k';
  return `<span class="st-${kind}">${esc(w)}</span>`;
}).join('');
/* `код` белгісі бар қысқа мәтін */
const md = text => esc(text).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

const examples = [];
const p = text => `<p>${md(text)}</p>`;
/* Әр жолдың нәтижесі сол жолдың оң жағында: ['код', 'нәтиже'] немесе 'код' */
function rows(list) {
  const pairs = list.map(r => Array.isArray(r) ? r : [r]);
  examples.push({ code: pairs.map(r => r[0]).join('\n'), out: pairs.filter(r => r.length > 1).map(r => r[1]).join('\n') });
  return `<div class="st-rows">${pairs.map(([code, out]) => `<div><code>${highlight(code) || ' '}</code>${out === undefined ? '' : `<output>${out === '' ? '<i>бос жол</i>' : esc(out)}</output>`}</div>`).join('')}</div>`;
}
/* Код және астындағы экран */
function block(code, out, input = '') {
  examples.push({ code, out, input });
  return `<div class="st-block"><pre class="st-src"><code>${highlight(code)}</code></pre>${input ? `<p class="st-given">Енгізілгені: <code>${esc(input).replace(/\n/g, '</code> және <code>')}</code></p>` : ''}<pre class="st-screen" aria-label="Экранға шығатыны">${esc(out)}</pre></div>`;
}
const table = (head, body) => `<div class="st-scroll"><table class="st-table"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const demo = (name, data) => `<div class="st-demo" data-demo="${name}">${data ? `<script type="application/json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}<noscript>Бұл бөлік JavaScript қосулы кезде жұмыс істейді.</noscript></div>`;
const note = text => `<p class="st-note">${md(text)}</p>`;
const split = (left, right) => `<div class="st-split"><div>${left}</div><div>${right}</div></div>`;
/* Алдымен болжайды, содан кейін басып тексереді */
function predict(list) {
  for (const [code, out] of list) examples.push({ code, out });
  return `<div class="st-predict">${list.map(([code, out, why]) => `<details><summary><code>${highlight(code)}</code><span>Жауабын көру</span></summary><div><output>${esc(out)}</output><p>${md(why)}</p></div></details>`).join('')}</div>`;
}
/* Қате код, Python жауабы, дұрыс нұсқа. setup — тестке керек дайындық */
function mistakes(list) {
  for (const m of list) {
    examples.push({ code: (m.setup || '') + m.bad, error: m.error || null });
    examples.push({ code: (m.setup || '') + m.fix, runs: true });
  }
  return `<div class="st-bugs">${list.map(m => `<details><summary><code>${highlight(m.bad)}</code><span>${esc(m.error || 'қате шықпайды, бірақ нәтиже бұрыс')}</span></summary><div><p>${md(m.why)}</p><p class="st-fix">Дұрысы: <code>${highlight(m.fix)}</code></p></div></details>`).join('')}</div>`;
}
/* Қадамдап орындау: әр tab — нақты код және дайын кадрлар */
function trace(tabs) {
  for (const t of tabs) examples.push({ code: t.code.join('\n'), out: t.frames.at(-1).out });
  return demo('trace', tabs.map(t => ({ ...t, code: t.code.map(highlight) })));
}
const tasks = groups => `<div class="st-tasks">${groups.map(([level, list]) => `<div><h3>${esc(level)}</h3><ol>${list.map(([text, hint]) => `<li>${md(text)}<details><summary>Кеңес</summary><p>${md(hint)}</p></details></li>`).join('')}</ol></div>`).join('')}</div>`;
const sheet = (list, tip) => `<div class="pt-ideas st-sheet">${table(['Код', 'Не істейді'], list)}</div>${tip ? `<aside class="pt-tip"><b>Есте сақта</b><p>${md(tip)}</p></aside>` : ''}`;

/* ---------- кадрлар ---------- */
const word = 'Python';
const each = (s, fn) => [...s].map(fn);
function loopTabs() {
  const chars = [...word], say = n => chars.slice(0, n).join('\n');
  const pairs = n => chars.slice(0, n).map((c, i) => i + ' ' + c).join('\n');
  return [
    { name: 'for ch in s', text: word, code: ['s = "Python"', 'for ch in s:', '    print(ch)'],
      frames: each(word, (c, i) => ({ line: 3, at: i, vars: [['ch', c]], out: say(i + 1), note: 'ch айнымалысына таңбаның өзі түседі. Индексі белгісіз.' })) },
    { name: 'range(len(s))', text: word, code: ['s = "Python"', 'for i in range(len(s)):', '    print(i, s[i])'],
      frames: each(word, (c, i) => ({ line: 3, at: i, vars: [['i', i], ['s[i]', c]], out: pairs(i + 1), note: 'i — индекс. Таңбаны s[i] арқылы өзіміз аламыз.' })) },
    { name: 'while', text: word, code: ['s = "Python"', 'i = 0', 'while i < len(s):', '    print(s[i])', '    i += 1'],
      frames: [...each(word, (c, i) => ({ line: 4, at: i, vars: [['i', i], ['i < 6', 'True']], out: say(i + 1), note: 'Индексті өзіміз өсіреміз. i += 1 ұмытылса, цикл тоқтамайды.' })),
        { line: 3, at: null, vars: [['i', 6], ['i < 6', 'False']], out: say(6), note: 'i алтыға жетті, шарт жалған. Цикл аяқталды.' }] },
    { name: 'enumerate(s)', text: word, code: ['s = "Python"', 'for i, ch in enumerate(s):', '    print(i, ch)'],
      frames: each(word, (c, i) => ({ line: 3, at: i, vars: [['i', i], ['ch', c]], out: pairs(i + 1), note: 'Индекс те, таңба да бірден дайын.' })) },
  ];
}
function reverseTabs() {
  let r = '';
  const frames = each(word, (c, i) => { const old = r; r = c + r; return { line: 4, at: i, vars: [['ch', c], ['result', r]], out: '', note: `"${c}" + "${old}" = "${r}"` }; });
  frames.push({ line: 5, at: null, vars: [['result', r]], out: r, note: 'Әр жаңа таңба алдына қосылғандықтан, сөз кері жиналды.' });
  return [{ name: 'Кері айналдыру', text: word, code: ['s = "Python"', 'result = ""', 'for ch in s:', '    result = ch + result', 'print(result)'], frames }];
}
function counter(name, s, cond, test, prep = `s = "${s}"`, shown = s) {
  let n = 0; const hits = [];
  const frames = each(shown, (c, i) => {
    const ok = test(c); if (ok) { n++; hits.push(i); }
    return { line: ok ? 5 : 4, at: i, hits: [...hits], vars: [['ch', c], [cond, ok ? 'True' : 'False'], ['count', n]], out: '', note: ok ? 'Шарт орындалды, count бірге өсті.' : 'Шарт жалған, count өзгермейді.' };
  });
  frames.push({ line: 6, at: null, hits: [...hits], vars: [['count', n]], out: String(n), note: 'Барлық таңба тексерілді.' });
  return { name, text: shown, code: [prep, 'count = 0', 'for ch in s:', `    if ${cond}:`, '        count += 1', 'print(count)'], frames };
}
function lettersOnly() {
  const s = 'P1y2t3h4o5n'; let r = ''; const hits = [];
  const frames = each(s, (c, i) => {
    const ok = /[a-z]/i.test(c); if (ok) { r += c; hits.push(i); }
    return { line: ok ? 5 : 4, at: i, hits: [...hits], vars: [['ch', c], ['ch.isalpha()', ok ? 'True' : 'False'], ['result', r]], out: '', note: ok ? 'Әріп екен, result соңына жалғаймыз.' : 'Әріп емес, өткізіп жібереміз.' };
  });
  frames.push({ line: 6, at: null, hits: [...hits], vars: [['result', r]], out: r, note: 'Қажет таңбалардан жаңа жол құралды.' });
  return { name: 'Тек әріптерді қалдыру', text: s, code: [`s = "${s}"`, 'result = ""', 'for ch in s:', '    if ch.isalpha():', '        result += ch', 'print(result)'], frames };
}

/* ---------- сабақтар ---------- */
const lesson17 = () => ({
  lead: 'Мәтінді таңбаларға ажырат, керек бөлігін қиып ал және циклмен аралап шық.',
  sections: [
    ['jol', 'Жол дегеніміз не?', p('Жол (string) — белгілі ретпен тізілген символдар, яғни таңбалар. Оны жіпке тізілген моншақ деп елестет: әр моншақ бір таңба. Әріп те, цифр да, бос орын да бір-бір моншақ алады.')
      + demo('string')
      + split(p('Python-да жолдың типі `str`. Жалғыз немесе қос тырнақшаға жаза бер, айырмасы жоқ. Тырнақшаға алынған сан да мәтінге айналады.')
        + rows(['a = "Сәлем"', "b = 'Python'", 'c = "12345"', ['print(type(a))', "<class 'str'>"], ['print(type(c))', "<class 'str'>"], ['print(len("A B"))', '3'], ['print(len(""))', '0']]),
        p('Мәтін бірнеше қатардан тұрса, үш тырнақша қой.')
        + block('s = """Мен Python\nбағдарламалау тілін\nүйреніп жатырмын."""\nprint(s)', 'Мен Python\nбағдарламалау тілін\nүйреніп жатырмын.'))],
    ['engizu', 'input() әрқашан мәтін береді', p('Пернетақтадан 10 терсең де, Python оны `"10"` деп қабылдайды. Екі ұяшыққа сан жазып, бір енгізуден екі түрлі нәтиже шығатынын көр.')
      + demo('input') + note('Сан керек болса, `int(input())` деп жаз. Мәтін керек болса, `input()` жеткілікті.')],
    ['indeks', 'Индекс: таңбаның мекенжайы', p('Әр таңбаның екі нөмірі бар. Солдан санасақ, 0-ден басталады. Оңнан санасақ, -1-ден басталады. Моншақты бас немесе дайын жазылымды таңда.')
      + demo('index') + note('Алты таңбаның соңғы индексі 5, өйткені санау 0-ден басталды. Сондықтан соңғысы `s[len(s) - 1]`, қысқасы `s[-1]`.')],
    ['kesindi', 'Кесінді: жіптің бөлігін қиып алу', p('`s[start:stop:step]` жолдың бір бөлігін береді. `start` кіреді, `stop` кірмейді, `step` қанша қадаммен жүретінін айтады. Жақша ішіндегі сандарды өзің өзгерт. Бос қалдырсаң, Python шетінен бастайды.')
      + demo('slice') + note('Ұзындықты тез табу: қадам 1 болса, `s[1:4]` ішінде 4 - 1 = 3 таңба болады.')],
    ['amaldar', 'Амалдар: алдымен болжап көр', p('Әр жолдың нәтижесін ойша айт, содан кейін басып тексер.')
      + predict([
        ['print(5 + 5)', '10', 'Екі сан қосылды.'],
        ['print("5" + "5")', '55', 'Тырнақша бар, сондықтан `+` екі мәтінді жалғайды.'],
        ['print("Hello" + "World")', 'HelloWorld', 'Бос орын өздігінен қосылмайды. Керек болса, арасына `" "` жаз.'],
        ['print("-" * 10)', '----------', '`*` мәтінді сонша рет қайталайды. Сызық салуға ыңғайлы.'],
        ['print("th" in "Python")', 'True', '`in` бөліктің бар-жоғын тексереді. Бірнеше таңбаны да іздейді.'],
        ['print("p" in "Python")', 'False', 'Мұнда үлкен P тұр. Python бас әріп пен кіші әріпті бөлек таңба деп біледі.'],
        ['print("a" not in "Python")', 'True', '`not in` керісінше сұрайды: «жоқ па?»'],
        ['print("Alma" == "alma")', 'False', 'Бір ғана әріптің үлкендігі жеткілікті, жолдар тең емес.'],
        ['print("abc" < "abd")', 'True', 'Сөздіктегідей солдан оңға салыстырады. Алғашқы айырма: c әрпі d-дан бұрын тұр.'],
      ])],
    ['ozgermeidi', 'Жолдың таңбасы ауыспайды', p('Жол өзгермейді (immutable). Дайын моншақтың бірін суырып, орнына басқасын қыстыра алмайсың. Бірақ керек бөліктерден жаңа жіп тізе аласың.')
      + demo('rebuild')],
    ['cikl', 'Циклмен аралау', p('Жолды таңбалап өтудің төрт тәсілі бар. Бәрі бір жолмен жүреді, айырмасы — қолыңа не түсетінінде. Тәсілді таңдап, қадамдап көр.')
      + trace(loopTabs()) + note('Таңба ғана керек болса, `for ch in s`. Орны да керек болса, `enumerate(s)` немесе `range(len(s))`.')],
    ['kuru', 'Циклмен жаңа жол құру', p('Бос жолдан баста да, әр айналымда бір таңба қос. Таңбаны алдына қоссаң, сөз кері жиналады.')
      + trace(reverseTabs())
      + p('Енді кері жолды бастапқысымен салыстырсақ, палиндромды табамыз. Ол екі жағынан бірдей оқылады. Сөз жазып көр.')
      + demo('palindrome')
      + block('s = input().lower()\nif s == s[::-1]:\n    print("Палиндром")\nelse:\n    print("Палиндром емес")', 'Палиндром', 'Қазақ')],
    ['qateler', 'Python не деп ренжиді?', p('Жолдармен жұмыста жиі шығатын қателер. Себебін тап та, ашып тексер.')
      + mistakes([
        { bad: 'print("Age " + 18)', error: 'TypeError', why: 'Мәтін мен сан тікелей қосылмайды. Санды алдымен `str()` арқылы мәтінге айналдыр.', fix: 'print("Age " + str(18))' },
        { setup: 's = "Python"\n', bad: 'print(s[len(s)])', error: 'IndexError', why: '`len(s)` 6-ға тең, ал соңғы индекс 5.', fix: 'print(s[-1])' },
        { setup: 's = "Python"\n', bad: 's[0] = "A"', error: 'TypeError', why: 'Жолдың таңбасын орнында ауыстыруға болмайды.', fix: 's = "A" + s[1:]' },
        { setup: 's = "Python"\n', bad: 'print(s[::0])', error: 'ValueError', why: 'Нөл қадаммен ешқайда жылжымайсың.', fix: 'print(s[::1])' },
        { setup: 's = "Python"\n', bad: 'print(s.len())', error: 'AttributeError', why: '`len` — функция, жолдың әдісі емес.', fix: 'print(len(s))' },
      ])],
    ['jattygu', 'Өзің шығарып көр', tasks([
      ['Жеңіл', [
        ['Жолды енгізіп, ұзындығын анықта.', '`input()` және `len()`.'],
        ['Бірінші және соңғы таңбасын шығар.', 'Индекстері 0 және -1.'],
        ['Алғашқы үш таңбасын шығар.', 'Кесіндінің `start` мәнін бос қалдыр.'],
        ['Жолды кері айналдыр.', 'Қадамы -1 кесінді.'],
        ['Жұп индекстегі таңбаларды шығар.', '0-ден бастап 2 қадаммен жүр.']]],
      ['Орташа', [
        ['Жолдың палиндром екенін тексер.', 'Алдымен `lower()`, сосын кері жолмен салыстыр.'],
        ['Бірінші және соңғы таңбаның орнын ауыстыр.', 'Үш бөліктен құра: соңғысы, ортасы, біріншісі. Ұзындығы 2-ден кем жолды бөлек қарастыр.']]],
      ['Күрделі', [
        ['Жолды кесінді қолданбай кері айналдыр.', 'Бос жолдан баста, әр таңбаны алдына қос.'],
        ['Қатар тұрған бірдей таңбаларды біреуге қысқарт: `aaabbccc` → `abc`.', 'Нәтижеге таңбаны ол алдыңғысынан өзгеше болса ғана қос.']]],
    ])],
    ['shpargalka', 'Шпаргалка', sheet([
      ['`len(s)`', 'Таңбалар саны'], ['`s[0]`, `s[-1]`', 'Бірінші және соңғы таңба'], ['`s[a:b]`', 'a-дан b-ға дейін, b кірмейді'], ['`s[::2]`', 'Әр екінші таңба'], ['`s[::-1]`', 'Кері айналдыру'], ['`a + b`', 'Біріктіру'], ['`s * 3`', 'Қайталау'], ['`"th" in s`', 'Бар-жоғын тексеру'], ['`str(x)`, `int(x)`', 'Мәтінге, бүтін санға айналдыру'], ['`for ch in s`', 'Таңбаларды аралау'],
    ], 'Индекс 0-ден басталады, кесіндінің оң шекарасы кірмейді, жолдың өзі өзгермейді.')],
  ],
});

const lesson18 = () => ({
  lead: 'Мәтіннен керегін тап, артығын ауыстыр және құрамын тексер.',
  sections: [
    ['adis', 'Әдіс: жолға берілетін бұйрық', p('Әдіс — белгілі бір мәнге тиесілі функция. Жолдан кейін нүкте қойып шақырасың: `жол.әдіс()`. Мәтін жазып, бұйрық таңда.')
      + demo('case') + p('Байқадың ба: s сол күйінде қалады. Әдіс жаңа жол қайтарады, оны сақтау өз қолыңда.')
      + rows(['s = "python"', 's.upper()', ['print(s)', 'python'], 's = s.upper()', ['print(s)', 'PYTHON']])],
    ['izdeu', 'Іздеу: терезе жылжиды', p('`find()` ізделген бөлікті жолдың басынан бастап, бір-бір таңбадан жылжып салыстырады. Сәйкес келген жерде тоқтап, оның индексін береді. Іздеуді іске қосып қара.')
      + demo('find') + p('Төрт әдіс бір жұмысты әртүрлі аяқтайды:')
      + table(['Әдіс', 'Табылса', 'Табылмаса'], [['`find()`', 'Бірінші сәйкестіктің индексі', '`-1`'], ['`rfind()`', 'Соңғы сәйкестіктің индексі', '`-1`'], ['`index()`', 'Бірінші сәйкестіктің индексі', '`ValueError` қатесі'], ['`count()`', 'Неше рет кездесетіні', '`0`']])
      + rows(['s = "banana"', ['print(s.find("na"))', '2'], ['print(s.rfind("a"))', '5'], ['print(s.index("n"))', '2'], ['print(s.count("a"))', '3'], ['print(s.find("x"))', '-1']])],
    ['auystyru', 'Ауыстыру: replace()', p('`replace(ескі, жаңа)` барлық сәйкестікті ауыстырады. Үшінші мән берсең, тек сонша рет ауысады. Жаңа мәтін бос болса, ескісі жай өшеді.')
      + demo('replace')],
    ['tazalau', 'Шетін тазалау: strip()', p('Адам енгізген мәтіннің шетінде байқалмайтын бос орын қалып қояды. Сонда `"Аян "` мен `"Аян"` тең болмайды. Қай жағын тазалау керегін таңда.')
      + demo('strip') + note('Ортадағы бос орын сақталады. Оны да өшіру керек болса, `s.replace(" ", "")`.')],
    ['quram', 'Жол туралы сұрақтар', p('Бұл әдістер сұраққа `True` немесе `False` деп жауап береді. Мәтінді өзгертіп, қай жауап ауысатынын бақыла.')
      + demo('checks') + p('Басы мен соңын `startswith()` және `endswith()` тексереді. Мысалы, қалтадан керек файлдарды сүзуге болады.')
      + demo('files')],
    ['suzgi', 'Сүзгі: цикл мен шарт бірге', p('Таңбаларды бір-бірден алып, шартқа салып көреміз. Өткендерін санаймыз немесе жаңа жолға жинаймыз. Төрт есептің қаңқасы бірдей, тек шарты басқа.')
      + trace([
        counter('a әрпін санау', 'banana', 'ch == "a"', c => c === 'a'),
        counter('Дауыстыларды санау', 'Hello World', 'ch in "aeiou"', c => 'aeiou'.includes(c), 's = "Hello World".lower()', 'hello world'),
        counter('Цифрларды санау', 'Python123abc45', 'ch.isdigit()', c => /\d/.test(c)),
        lettersOnly(),
      ]) + note('Бір ғана әріпті санау үшін `s.count("a")` жеткілікті. Шарт күрделі болса, цикл керек.')],
    ['qateler', 'Неге дұрыс істемейді?', p('Мұндағы үш қатеде Python ештеңе хабарламайды. Ондай қатені табу қиынырақ.')
      + mistakes([
        { setup: 's = "python"\n', bad: 'print(s.upper)', why: 'Жақша жоқ, сондықтан әдіс шақырылмады. Экранға оның сипаттамасы шығады.', fix: 'print(s.upper())' },
        { setup: 's = "banana"\n', bad: 's.replace("a", "o")', why: 'Жаңа жол жасалды, бірақ еш жерге сақталмады. s бұрынғыдай.', fix: 's = s.replace("a", "o")' },
        { setup: 's = "banana"\n', bad: 'print(s.index("x"))', error: 'ValueError', why: '`index()` таппаса, бағдарламаны тоқтатады. Бар-жоғы белгісіз болса, `find()` қолдан.', fix: 'print(s.find("x"))' },
        { setup: 's = "banana"\n', bad: 'print(s[s.find("x")])', why: '`find()` -1 қайтарды, ал `s[-1]` — соңғы таңба. Бөтен әріп шығады.', fix: 'if "x" in s: print(s[s.find("x")])' },
        { setup: 's = "2026"\n', bad: 'print(s.replace(2, 3))', error: 'TypeError', why: '`replace()` мәтін күтеді, сан емес.', fix: 'print(s.replace("2", "3"))' },
      ])],
    ['jattygu', 'Өзің шығарып көр', tasks([
      ['Жеңіл', [
        ['Барлық әріпті бас әріпке ауыстыр.', '`upper()` нәтижесін шығар немесе сақта.'],
        ['Жолдағы бос орындардың санын тап.', '`count()` ішіне бос орынды тырнақшамен жаз.']]],
      ['Орташа', [
        ['Дауысты әріптердің санын тап.', '`if ch in "..."` ішіне дауыстыларды тізіп жаз. Қазақша мәтінге қазақ дауыстылары керек.'],
        ['Бас әріптердің санын анықта.', 'Әр таңбаға `isupper()` қолдан.'],
        ['Барлық цифрды өшір.', 'Цифр емес таңбаларды ғана жаңа жолға жина.'],
        ['Барлық `a` әрпін `o` әрпіне ауыстыр.', '`replace()` нәтижесін сақтауды ұмытпа.']]],
      ['Күрделі', [
        ['Жолдағы цифрлардың қосындысын тап.', 'Цифр таңбасын қоспас бұрын `int(ch)` арқылы санға айналдыр.'],
        ['Қайталанатын таңбаларды алып таста, алғашқы кездесу ретін сақта.', 'Нәтижеде жоқ таңбаны ғана қос: `ch not in result`.'],
        ['Ең жиі кездесетін таңбаны тап.', 'Әр таңбаға `s.count(ch)` есептеп, ең үлкенін есте сақта.']]],
    ])],
    ['shpargalka', 'Шпаргалка', sheet([
      ['`s.upper()`, `s.lower()`', 'Бәрі бас әріп, бәрі кіші әріп'], ['`s.capitalize()`', 'Бірінші әріп үлкен, қалғаны кіші'], ['`s.title()`', 'Әр сөз бас әріптен'], ['`s.swapcase()`', 'Үлкені кіші, кішісі үлкен болады'], ['`s.find(x)`, `s.rfind(x)`', 'Бірінші және соңғы орны, болмаса -1'], ['`s.count(x)`', 'Неше рет кездеседі'], ['`s.replace(a, b)`', 'a орнына b қою'], ['`s.strip()`', 'Екі шетіндегі бос орынды алу'], ['`s.isdigit()`, `s.isalpha()`, `s.isalnum()`', 'Тек цифр, тек әріп, әріп пен цифр ма?'], ['`s.startswith(x)`, `s.endswith(x)`', 'x-тен басталады ма, x-пен аяқталады ма?'],
    ], 'Әдіс бастапқы жолды өзгертпейді. Нәтиже керек болса, оны айнымалыға сақта: s = s.replace(...).')],
  ],
});

const lesson19 = () => ({
  lead: 'Жолды бөліктерге ажырат, қайта біріктір және дайын мәтінге айналдыр.',
  sections: [
    ['bolu', 'Бөлу: split() жіпті қияды', p('`split()` бөлгіш тұрған жерден қияды да, бөліктерді тізімге салады. Бөлгіштің өзі жоғалады. Мәтінді не бөлгішті ауыстырып көр.')
      + demo('split') + note('Жақша бос болса, қатар тұрған бірнеше бос орын бір бөлгіш саналады. `split(" ")` деп жазсаң, олардың арасынан бос жолдар шығады.')
      + rows([['print("Мен Python үйренемін".split())', "['Мен', 'Python', 'үйренемін']"], ['print("алма,алмұрт,өрік".split(","))', "['алма', 'алмұрт', 'өрік']"]])],
    ['biriktiru', 'Біріктіру: join() қайта түйеді', p('`join()` кері жұмыс істейді. Нүктенің алдында бөлгіш тұрады, жақшада — бөліктер. Бөлгіш тек аралыққа қойылады, шетіне емес.')
      + demo('join') + rows(['s = "Мен Python үйренемін"', ['print("-".join(s.split()))', 'Мен-Python-үйренемін'], ['print("-".join("Python"))', 'P-y-t-h-o-n']])],
    ['sozder', 'Сөйлемде неше сөз бар?', p('Бір жолдық шешімді іштен сыртқа қарай оқы. Әр функция алдыңғысының нәтижесін алады.')
      + `<ol class="st-chain"><li><code>s</code><output>"Мен Python тілін үйренемін"</output></li><li><code>s.split()</code><output>['Мен', 'Python', 'тілін', 'үйренемін']</output></li><li><code>len(s.split())</code><output>4</output></li></ol>`
      + rows(['s = "Мен Python тілін үйренемін"', ['print(len(s.split()))', '4']])],
    ['arnaiy', 'Көрінбейтін таңбалар', p('Жаңа қатар мен табуляцияны пернемен тырнақша ішіне сала алмайсың. Оларды кері қиғаш сызықпен жазады. Батырмаларды басып, код пен экранды қатар салыстыр.')
      + demo('escape')
      + table(['Жазылуы', 'Экранда'], [['`\\n`', 'Жаңа қатарға көшеді'], ['`\\t`', 'Табуляция, бағандарды түзулейді'], ['`\\"`', 'Қос тырнақша'], ["`\\'`", 'Жалғыз тырнақша'], ['`\\\\`', 'Кері қиғаш сызықтың өзі']])
      + split(block('print("Аты\\tЖасы")\nprint("Али\\t18")', 'Аты\tЖасы\nАли\t18'), block('print("Hello\\nWorld")\nprint("Мен \\"Python\\" үйренемін")', 'Hello\nWorld\nМен "Python" үйренемін'))],
    ['fjol', 'f-жол: бос орны бар дайын мәтін', p('Тырнақша алдына `f` қойсаң, `{ }` ішіне айнымалы жаза аласың. Python сол жерге мәнін қояды. Аты мен жасын өзгерт.')
      + demo('fstring')
      + p('Жақша ішінде есептеуге де болады. `:.2f` бөлшекті екі таңбаға дейін дөңгелектеп көрсетеді. Санын жылжытып көр.')
      + demo('digits')
      + rows(['a = 10', 'b = 5', ['print(f"{a} + {b} = {a + b}")', '10 + 5 = 15'], 'x = 3.1415926', ['print(f"{x:.2f}")', '3.14']])],
    ['qateler', 'Қай жерде қате?', p('Ашпай тұрып себебін айтып көр.')
      + mistakes([
        { bad: 'print(",".join([1, 2]))', error: 'TypeError', why: '`join()` тек мәтін бөліктерін қабылдайды.', fix: 'print(",".join(["1", "2"]))' },
        { setup: 'p = ["а", "б"]\n', bad: 'print(p.join("-"))', error: 'AttributeError', why: 'Орындары ауысып кеткен. `join()` бөлгішке тиесілі, тізімге емес.', fix: 'print("-".join(p))' },
        { setup: 'name = "Али"\n', bad: 'print("Сәлем, {name}")', why: 'Алдында `f` жоқ, сондықтан жақша сол күйінде шығады.', fix: 'print(f"Сәлем, {name}")' },
        { bad: 'a, b = "7".split()', error: 'ValueError', why: 'Бөлік біреу, ал айнымалы екеу.', fix: 'a, b = "7 8".split()' },
        { setup: 'p = "4 5".split()\n', bad: 'print(p[0] + p[1])', why: '`split()` мәтін береді, сондықтан 45 шығады. Қосу үшін санға айналдыр.', fix: 'print(int(p[0]) + int(p[1]))' },
      ])],
    ['jattygu', 'Өзің шығарып көр', tasks([
      ['Орташа', [['Сөйлемдегі сөздердің санын анықта.', '`split()` нәтижесінің ұзындығын тап.']]],
      ['Күрделі', [['Сөйлемдегі ең ұзын сөзді анықта.', 'Сөздерді циклмен арала. Ұзындығы бұрынғыдан асқан сөзді есте сақта.']]],
    ])],
    ['shpargalka', 'Жолдар бойынша шпаргалка', sheet([
      ['`len(s)`', 'Ұзындығы'], ['`s[i]`, `s[a:b:c]`', 'Таңба, кесінді'], ['`s[::-1]`', 'Кері айналдыру'], ['`+`, `*`, `in`', 'Біріктіру, қайталау, бар-жоғын тексеру'], ['`s.upper()`, `s.lower()`', 'Регистрін өзгерту'], ['`s.find(x)`, `s.count(x)`', 'Орнын табу, санын табу'], ['`s.replace(a, b)`', 'Ауыстыру'], ['`s.strip()`', 'Шетін тазалау'], ['`s.isdigit()`, `s.isalpha()`', 'Құрамын тексеру'], ['`s.split(x)`', 'Тізімге бөлу'], ['`x.join(list)`', 'Бір жолға біріктіру'], ['`f"{x}"`, `f"{x:.2f}"`', 'Мәнді мәтінге қою, бөлшекті дөңгелектеу'], ['`\\n`, `\\t`', 'Жаңа қатар, табуляция'],
    ], 'split() жолдан тізім жасайды, join() тізімнен жол жасайды.')],
    ['tizim', 'Тізімдерге дайынсың ба?', p('Келесі тақырып — массивтер мен тізімдер. Онда да индекс, кесінді және цикл дәл осылай жұмыс істейді. Мына бесеуін сенімді білсең, белгіле.')
      + `<div class="st-ready">${['Индекстер және теріс индекстер', 'Кесінділер және қадам', 'Жолдың негізгі әдістері', '`for` арқылы таңбаларды аралау', 'Шартпен санау, іздеу және жаңа жол құру'].map((t, i) => `<label><input type="checkbox"><span>${md(t)}</span><a href="/python/${i < 2 || i === 3 ? '17-joldar#' + ['indeks', 'kesindi', '', 'cikl'][i] : '18-joldy-izdeu-auystyru#' + (i === 2 ? 'adis' : 'suzgi')}">Қайталау</a></label>`).join('')}</div>`],
  ],
});

function build(make) {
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
export const stringLessons = new Map([[17, build(lesson17)], [18, build(lesson18)], [19, build(lesson19)]]);
