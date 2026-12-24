/* Python сабақтарының (2–6, 11–16, 20–24) интерактивті бөліктері.
   Мазмұны: scripts/python-lessons-*.mjs. Іске қосатын: assets/python-strings.js */
window.LessonDemos = kit => {
  'use strict';
  const { h, chars, quote, field, choose, beads, source, program, repr } = kit;
  const bool = v => v ? 'True' : 'False';
  const screen = () => h('pre', { class: 'st-screen', 'aria-label': 'Экран', 'aria-live': 'polite' });
  const why = () => h('p', { class: 'st-why', 'aria-live': 'polite' });
  const lab = (...sides) => h('div', { class: 'st-lab' }, sides.map(s => h('div', {}, s)));
  const print = (node, text) => { node.textContent = text || 'Экранға ештеңе шықпайды'; node.classList.toggle('empty', !text); };
  const slider = (label, min, max, value, oninput) => {
    const shown = h('b', {}, String(value)), input = h('input', { type: 'range', min, max, value });
    const update = () => { shown.textContent = input.value; oninput(Number(input.value)); };
    input.addEventListener('input', update);
    return { node: h('label', { class: 'st-field lx-range' }, h('span', {}, label, ' = ', shown), input), set: v => { input.value = v; shown.textContent = v; } };
  };
  /* Тізім: қатар тұрған ұяшықтар. opt: state(i), onpick(i), neg, index */
  const boxes = (list, opt = {}) => h('div', { class: 'lx-boxes' }, list.map((x, i) => h(opt.onpick ? 'button' : 'div',
    { class: 'lx-box ' + (opt.state && opt.state(i) || ''), type: opt.onpick && 'button', onclick: opt.onpick ? () => opt.onpick(i) : () => {} },
    opt.index === false ? null : h('small', {}, String(i)), h('b', {}, String(x)), opt.neg ? h('small', {}, String(i - list.length)) : null)));
  /* Кесте: жол мен баған нөмірлері жиегінде */
  const grid = (rows, opt = {}) => h('table', { class: 'lx-grid' },
    h('thead', {}, h('tr', {}, h('td'), rows[0].map((_, c) => h('th', { scope: 'col', class: opt.col === c ? 'on' : '' }, String(c))))),
    h('tbody', {}, rows.map((row, r) => h('tr', {}, h('th', { scope: 'row', class: opt.row === r ? 'on' : '' }, String(r)), row.map((x, c) => {
      const state = opt.state && opt.state(r, c) || '';
      return h('td', {}, opt.onpick ? h('button', { type: 'button', class: 'lx-box ' + state, 'aria-label': r + '-жол, ' + c + '-баған: ' + x, onclick: () => opt.onpick(r, c) }, h('b', {}, String(x)))
        : h('div', { class: 'lx-box ' + state }, h('b', {}, x === '' ? r + ', ' + c : String(x))));
    })))));
  const lamps = items => {
    const cells = items.map(([name, ask]) => h('li', {}, h('code', {}, name), h('span', {}, ask), h('b')));
    return { node: h('ul', { class: 'st-lamps', 'aria-live': 'polite' }, cells), set: values => values.forEach((v, i) => { cells[i].className = v ? 'yes' : ''; cells[i].lastChild.textContent = bool(v); }) };
  };
  const pyFloat = v => Object.is(v, -0) ? '-0.0' : !Number.isFinite(v) ? (v < 0 ? '-inf' : 'inf') : v && (Math.abs(v) < 1e-4 || Math.abs(v) >= 1e16) ? v.toExponential().replace(/e([+-])(\d)$/, 'e$10$2') : Number.isInteger(v) ? v + '.0' : String(v);
  /* Әр нәтиженің алдында өрнектің өзі тұрады: print("a > b:", a > b) */
  const labelled = exprs => exprs.map(e => 'print("' + e + ':", ' + e + ')');
  const pyList = list => '[' + list.join(', ') + ']';

  return {
    boxes, grid, /* trace көрінісіне де керек */

    varname(root) {
      const reserved = 'and as assert async await break class continue def del elif else except finally for from global if import in is lambda not or pass raise return try while with yield nonlocal None True False'.split(' ');
      const builtin = 'print input int float str bool list len sum max min type range abs round sorted'.split(' ');
      const view = h('div'), run = program(), note = why();
      const paint = s => {
        const list = chars(s), first = /^\p{Nd}/u.test(s);
        const wrong = list.map((c, i) => !/[\p{L}\p{Nd}_]/u.test(c) || (i === 0 && first));
        const bad = wrong.includes(true), word = reserved.includes(s);
        view.replaceChildren(list.length ? beads(s, { state: i => wrong[i] || word ? 'bad' : 'on' }) : h('p', { class: 'st-empty' }, 'Ат бос болмайды.'));
        const symbol = list.find((c, i) => wrong[i]);
        const reason = !list.length ? 'Кемінде бір таңба жаз.' : first ? 'Ат цифрдан басталмайды. Цифрды соңына қой.' : symbol === ' ' ? 'Ішінде бос орын бар. Орнына _ қой.' : symbol === '-' ? 'Сызықшаны Python азайту деп оқиды. Орнына _ қой.' : bad ? '«' + symbol + '» таңбасы атта тұра алмайды.' : word ? 'Бұл — Python-ның өз сөзі, ол бос емес.' : builtin.includes(s) ? 'Рұқсат, бірақ дайын ' + s + ' функциясын жауып тастайсың. Басқа ат таңда.' : 'Ереже сақталды.';
        const ok = list.length && !bad && !word;
        run.set(list.length ? [s + ' = 5', 'print(' + s + ')'] : null, !ok ? (first || !/^\s/.test(s) ? 'SyntaxError' : 'IndentationError') : s === 'print' ? "TypeError: 'int' object is not callable" : '5', { bad: !ok || s === 'print' });
        note.textContent = (ok ? 'Ат жарайды. ' : 'Ат жарамайды. ') + reason;
      };
      const words = ['total_price', 'age2', '2age', 'my name', 'my-name', 'for', 'sum'];
      const input = field('Айнымалының аты', words[0], 14, v => { pick.clear(); paint(v); });
      const pick = choose(words, i => { input.querySelector('input').value = words[i]; paint(words[i]); }, 'Дайын аттар');
      root.append(input, pick.bar, view, run.node, note); pick.start();
    },
    literal(root) {
      const names = [['int', 'бүтін сан'], ['float', 'бөлшек сан'], ['str', 'мәтін'], ['bool', 'ақиқат не жалған']];
      const cells = names.map(([name, text]) => h('div', { class: 'lx-type' }, h('code', {}, name), h('span', {}, text))), run = program(), note = why();
      const paint = raw => {
        const s = raw.trim();
        const type = /^[+-]?(0+|[1-9]\d*)$/.test(s) ? 'int' : /^[+-]?(\d+\.\d*|\.\d+|\d+(\.\d*)?e[+-]?\d+)$/i.test(s) ? 'float' : /^("[^"\\]*"|'[^'\\]*')$/.test(s) ? 'str' : /^(True|False)$/.test(s) ? 'bool' : null;
        cells.forEach((c, i) => c.classList.toggle('on', names[i][0] === type));
        const reason = type === 'str' && /^.[+-]?\d+(\.\d+)?.$/.test(s) ? 'Іші цифр болса да, тырнақша оны мәтін етеді.' : type === 'float' && /^[+-]?\d+\.0*$/.test(s) ? 'Нүкте бар, сондықтан мәні бүтін болса да float.' : type ? '' : !s ? 'Бір мән жаз.' : /^\d+,\d+$/.test(s) ? 'Бөлшек сан нүктемен жазылады. Үтір екі бөлек мән береді.' : /^[+-]?0\d+$/.test(s) ? 'Бүтін сан 0-ден басталып жазылмайды.' : /^(true|false)$/i.test(s) ? 'Бас әріппен жазылады: True, False.' : /^["']/.test(s) ? 'Тырнақшаның ашылғаны мен жабылғаны бірдей болсын.' : 'Мәтін болса, тырнақшаға ал.';
        const pair = s.match(/^(0|[1-9]\d*),(0|[1-9]\d*)$/);
        const value = type === 'int' ? String(BigInt(s.replace(/^\+/, ''))) : type === 'float' ? pyFloat(Number(s)) : type === 'str' ? s.slice(1, -1) : type ? s : pair ? '(' + pair[1] + ', ' + pair[2] + ')' : null;
        const error = /^[+-]?0\d+$|^["'][^"'\\]*$/.test(s) ? 'SyntaxError' : /^[\p{L}_]+$/u.test(s) && !/^[a-z]+$/.test(s) && s !== 'None' ? 'NameError: name ' + repr(s) + ' is not defined' : null;
        run.set(value !== null || error ? ['x = ' + s, 'print(x)', 'print(type(x))'] : null, value !== null ? value + "\n<class '" + (type || 'tuple') + "'>" : error, { bad: value === null });
        note.textContent = reason || 'Екінші жол мәннің типін айтады: ' + type + '.';
      };
      const values = ['16', '4.5', '"16"', '"Аян"', 'True', '2.0', '4,5'];
      const input = field('Мән', values[0], 14, v => { pick.clear(); paint(v); });
      const pick = choose(values, i => { input.querySelector('input').value = values[i]; paint(values[i]); }, 'Дайын мәндер');
      [...pick.bar.children].forEach(b => b.classList.add('code'));
      root.append(input, pick.bar, h('div', { class: 'lx-types' }, cells), run.node, note); pick.start();
    },
    sepend(root) {
      const seps = [' ', '-', ', ', '', '\n'], ends = ['\n', ' ', '!\n', ''];
      let sep = 0, end = 0;
      const text = h('div'), out = screen(), note = why();
      const paint = () => {
        const s = seps[sep], e = ends[end], extra = (sep ? ', sep=' + quote(s) : '') + (end ? ', end=' + quote(e) : '');
        text.replaceChildren(source(['print("Алма", "Нан", "Шай"' + extra + ')', 'print("Бітті")']));
        out.textContent = ['Алма', 'Нан', 'Шай'].join(s) + e + 'Бітті';
        note.textContent = !sep && !end ? 'Ештеңе көрсетпесең, sep — бос орын, end — жаңа жол.' : (e.endsWith('\n') ? '' : '«Бітті» сол жолда қалды, өйткені end ішінде жаңа жол жоқ. ') + (s === '\n' ? 'Әр мән жаңа жолдан басталды.' : s === '' ? 'Мәндердің арасында ештеңе жоқ.' : '');
      };
      const a = choose(seps.map(quote), i => { sep = i; paint(); }, 'sep'), b = choose(ends.map(quote), i => { end = i; paint(); }, 'end');
      root.append(h('div', { class: 'lx-options' }, h('code', {}, 'sep'), a.bar, h('code', {}, 'end'), b.bar), lab([text], [out, note])); a.start(); b.start();
    },
    convert(root) {
      const one = program(), two = program(), note = why();
      const paint = s => {
        const t = s.trim(), isInt = /^[+-]?\d+$/.test(t), isFloat = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t);
        one.set(['s = ' + quote(s), 'print(int(s))'], isInt ? String(BigInt(t.replace('+', ''))) : 'ValueError: invalid literal for int() with base 10: ' + repr(s), { bad: !isInt });
        two.set(['s = ' + quote(s), 'print(float(s))'], isFloat ? pyFloat(Number(t)) : 'ValueError: could not convert string to float: ' + repr(s), { bad: !isFloat });
        note.textContent = isInt ? (s !== t ? 'Екі шетіндегі бос орын кедергі емес.' : 'Бүтін санға екеуі де жарайды, бірақ float оған .0 қосады.') : isFloat ? 'int() нүктесі бар мәтінді қабылдамайды. Мұнда float() керек.' : t.includes(',') ? 'Бөлшек сан үтірмен емес, нүктемен енгізіледі.' : t ? 'Мәтінде сан емес таңба бар, екеуі де айналдыра алмайды.' : 'Бос мәтінді санға айналдыру мүмкін емес.';
      };
      const values = ['25', '4.5', '-3', ' 7 ', '4,5', 'он'];
      const input = field('Пайдаланушы жазғаны', values[0], 8, v => { pick.clear(); paint(v); });
      const pick = choose(values.map(v => v === ' 7 ' ? '␣7␣' : v), i => { input.querySelector('input').value = values[i]; paint(values[i]); }, 'Мысалдар');
      root.append(input, pick.bar, lab([one.node], [two.node]), note); pick.start();
    },

    compare(root) {
      let a = 7, b = 10;
      const tests = [['a > b', 'үлкен бе?'], ['a < b', 'кіші ме?'], ['a >= b', 'үлкен не тең бе?'], ['a <= b', 'кіші не тең бе?'], ['a == b', 'тең бе?'], ['a != b', 'тең емес пе?']];
      const list = lamps(tests), run = program(), note = why();
      const paint = () => {
        const answers = [a > b, a < b, a >= b, a <= b, a === b, a !== b];
        list.set(answers); run.set(['a = ' + a, 'b = ' + b, ...labelled(tests.map(t => t[0]))], tests.map((t, i) => t[0] + ': ' + bool(answers[i])).join('\n'));
        note.textContent = a === b ? 'Сандар тең: >= пен <= екеуі де True.' : 'Екі санды теңестірсең, қай жауаптар ауысады?';
      };
      root.append(h('div', { class: 'lx-pair' }, slider('a', 0, 20, a, v => { a = v; paint(); }).node, slider('b', 0, 20, b, v => { b = v; paint(); }).node), list.node, run.node, note); paint();
    },
    logic(root) {
      const state = [true, false], names = ['A', 'B'], text = ['билетім бар', 'жасым жетеді'], run = program(), note = why();
      const list = lamps([['A and B', 'екеуі де керек'], ['A or B', 'біреуі жеткілікті'], ['not A', 'A-ның керісі']]);
      const buttons = names.map((n, i) => h('button', { type: 'button', class: 'lx-switch', onclick: () => { state[i] = !state[i]; paint(); } }));
      const paint = () => {
        const [a, b] = state;
        buttons.forEach((el, i) => { el.setAttribute('aria-pressed', String(state[i])); el.replaceChildren(h('code', {}, names[i] + ' = ' + bool(state[i])), h('span', {}, text[i])); });
        list.set([a && b, a || b, !a]);
        run.set(['A = ' + bool(a), 'B = ' + bool(b), ...labelled(['A and B', 'A or B', 'not A'])], 'A and B: ' + bool(a && b) + '\nA or B: ' + bool(a || b) + '\nnot A: ' + bool(!a));
        note.textContent = 'Киноға екі шарт та керек болса, ' + (a && b ? 'кіресің.' : 'кірмейсің.') + ' Біреуі жетсе, ' + (a || b ? 'кіресің.' : 'бәрібір кірмейсің.');
      };
      root.append(h('div', { class: 'lx-pair' }, buttons), list.node, run.node, note); paint();
    },
    ranges(root) {
      const max = 30, all = [
        ['10 <= x <= 20', [[10, 20, 1, 1]], x => x >= 10 && x <= 20], ['10 < x < 20', [[10, 20, 0, 0]], x => x > 10 && x < 20],
        ['x < 10 or x > 20', [[0, 10, null, 0], [20, max, 0, null]], x => x < 10 || x > 20], ['x >= 10', [[10, max, 1, null]], x => x >= 10], ['x != 15', [[0, 15, null, 0], [15, max, 0, null]], x => x !== 15]];
      let m = 0, x = 10;
      const track = h('div', { class: 'lx-track' }), run = program(), note = why(), at = v => v / max * 100 + '%';
      const input = h('input', { type: 'range', min: 0, max, value: x, 'aria-label': 'x мәні' });
      const paint = () => {
        const [text, parts, test] = all[m], ok = test(x), edges = new Map();
        parts.forEach(([a, b, ia, ib]) => { if (ia !== null) edges.set(a, ia); if (ib !== null) edges.set(b, ib); });
        track.replaceChildren(...parts.map(([a, b]) => h('i', { style: 'left:' + at(a) + ';width:' + at(b - a) })),
          ...[...edges].map(([v, full]) => h('u', { class: full ? 'full' : '', style: 'left:' + at(v) })),
          ...[0, 5, 10, 15, 20, 25, 30].map(v => h('small', { style: 'left:' + at(v) }, String(v))));
        input.classList.toggle('yes', ok);
        run.set(['x = ' + x, 'print(' + text + ')'], bool(ok));
        note.textContent = 'x = ' + x + '. ' + (edges.has(x) ? (edges.get(x) ? 'Дәл шекара, ол кіреді.' : 'Дәл шекара, бірақ ол кірмейді.') : ok ? 'Боялған бөлікте тұр.' : 'Боялған бөліктен тыс тұр.');
      };
      input.addEventListener('input', () => { x = Number(input.value); paint(); });
      const pick = choose(all.map(r => r[0]), i => { m = i; paint(); }, 'Шарт');
      [...pick.bar.children].forEach(b => b.classList.add('code'));
      root.append(pick.bar, h('div', { class: 'lx-line' }, track, input), run.node, note); pick.start();
    },

    places(root) {
      const view = h('div', { class: 'lx-places' }), run = program(), note = why();
      const paint = s => {
        if (!/^[1-9]\d\d$/.test(s)) { view.replaceChildren(); run.set(null); note.textContent = 'Үш таңбалы сан жаз.'; return; }
        const [a, b, c] = [...s].map(Number);
        view.replaceChildren(...[[a, 'n // 100', s + ' // 100', 'жүздік'], [b, 'n // 10 % 10', s.slice(0, 2) + ' % 10', 'ондық'], [c, 'n % 10', s + ' % 10', 'бірлік']].map(([d, formula, step, name]) =>
          h('div', {}, h('b', {}, String(d)), h('span', {}, name), h('code', {}, formula), h('small', {}, step + ' = ' + d))));
        run.set(['n = ' + s, 'a = n // 100', 'b = n // 10 % 10', 'c = n % 10', 'print(a, b, c)', 'print(a + b + c)'], a + ' ' + b + ' ' + c + '\n' + (a + b + c));
        note.textContent = 'Екінші жол — цифрлар қосындысы: ' + a + ' + ' + b + ' + ' + c + '.';
      };
      const input = field('n', '583', 3, paint, { inputmode: 'numeric' });
      root.append(input, view, run.node, note); paint('583');
    },
    minutes(root) {
      const view = h('div', { class: 'lx-minutes' }), run = program();
      const paint = s => {
        const m = Math.floor(s / 60), rest = s % 60;
        view.replaceChildren(...Array.from({ length: m }, () => h('div', { class: 'full' }, '60 с')), ...(rest ? [h('div', { style: '--part:' + rest / 60 * 100 + '%' }, rest + ' с')] : []));
        run.set(['s = ' + s, 'print("Минут:", s // 60)', 'print("Секунд:", s % 60)'], 'Минут: ' + m + '\nСекунд: ' + rest);
      };
      root.append(slider('Секунд', 0, 300, 135, paint).node, view, run.node); paint(135);
    },

    branches(root) {
      const good = [[90, '5'], [75, '4'], [60, '3']];
      let score = 85, list = good;
      const text = h('div'), out = screen(), note = why();
      const paint = () => {
        const hit = list.findIndex(([n]) => score >= n), lines = [], marks = [];
        list.forEach(([n, grade], i) => {
          const state = hit === -1 || i < hit ? 'no' : i === hit ? 'now' : 'rest';
          lines.push((i ? 'elif' : 'if') + ' score >= ' + n + ':', '    print("Баға: ' + grade + '")'); marks.push(state, state === 'no' ? 'rest' : state);
        });
        lines.push('else:', '    print("Баға: 2")'); marks.push(...(hit === -1 ? ['now', 'now'] : ['rest', 'rest']));
        text.replaceChildren(source(['score = ' + score, ...lines], ['', ...marks]));
        const got = hit === -1 ? '2' : list[hit][1], right = (good.find(([n]) => score >= n) || [0, '2'])[1];
        print(out, 'Баға: ' + got); out.classList.toggle('bad', got !== right);
        note.textContent = got !== right ? score + ' >= 60 бірінші тексеріліп, ақиқат шықты. Қалғанына кезек жеткен жоқ, ал дұрыс баға — ' + right + '.' : hit === -1 ? 'Ешбір шарт орындалмады, else жұмыс істеді.' : (hit ? 'Алдыңғы шарт жалған шықты. ' : '') + score + ' >= ' + list[hit][0] + ' ақиқат, төменгі тармақтар қаралмайды.';
      };
      const s = slider('score', 0, 100, score, v => { score = v; near.clear(); paint(); });
      const values = [59, 60, 74, 75, 85, 90], near = choose(values.map(String), i => { score = values[i]; s.set(score); paint(); }, 'Шекараға жақын балдар', 4);
      const order = choose(['Реті дұрыс', 'Реті қате'], i => { list = i ? [...good].reverse() : good; paint(); }, 'Шарттардың реті');
      root.append(order.bar, h('div', { class: 'lx-pair' }, s.node, near.bar), lab([text], [out, note])); near.start(); order.start();
    },
    triangle(root) {
      const v = { a: 5, b: 6, c: 8 }, picture = h('div', { class: 'lx-picture' }), run = program(), note = why();
      const list = lamps([['a + b > c', ''], ['a + c > b', ''], ['b + c > a', '']]);
      const paint = () => {
        const { a, b, c } = v, tests = [a + b > c, a + c > b, b + c > a], ok = tests.every(Boolean);
        list.set(tests);
        [...list.node.children].forEach((li, i) => { li.children[1].textContent = [[a, b, c], [a, c, b], [b, c, a]].map(([x, y, z]) => x + ' + ' + y + ' > ' + z)[i]; });
        /* Табаны — ең ұзын қабырға. Құралмаса, қалған екеуі оның бойында жатып, түйіспейді */
        const [x, y, z] = [['a', a], ['b', b], ['c', c]].sort((p, q) => p[1] - q[1]), k = 220 / Math.max(z[1], 6), w = z[1] * k, left = 130 - w / 2, base = 176;
        const px = ok ? (z[1] ** 2 + x[1] ** 2 - y[1] ** 2) / (2 * z[1]) : 0, py = ok ? Math.sqrt(x[1] ** 2 - px ** 2) : 0;
        const line = (x1, y1, x2, y2, name, cls = '') => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><text x="${(x1 + x2) / 2 + (cls === 'l' ? -13 : cls === 'r' ? 13 : 0)}" y="${(y1 + y2) / 2 + (cls === 'b' ? 20 : cls ? 0 : -9)}">${name}</text>`;
        const top = [left + px * k, base - py * k];
        picture.innerHTML = `<svg viewBox="0 0 260 204" role="img" aria-label="${ok ? 'Үшбұрыш құралды' : 'Қабырғалар түйіспейді'}" class="${ok ? 'ok' : 'bad'}">${line(left, base, left + w, base, z[0], 'b')}${ok
          ? line(left, base, ...top, x[0], 'l') + line(left + w, base, ...top, y[0], 'r')
          : line(left, base - 26, left + x[1] * k, base - 26, x[0]) + line(left + w - y[1] * k, base - 26, left + w, base - 26, y[0])}</svg>`;
        run.set(['a, b, c = ' + a + ', ' + b + ', ' + c, 'if a + b > c and a + c > b and b + c > a:', '    print("Үшбұрыш құралады")', 'else:', '    print("Құралмайды")'], ok ? 'Үшбұрыш құралады' : 'Құралмайды', { marks: ok ? ['', '', '', 'rest', 'rest'] : ['', '', 'rest', '', ''] });
        note.textContent = (ok ? 'Үш талап та орындалды.' : a + b === c || a + c === b || b + c === a ? 'Екеуінің қосындысы үшіншісіне тең: олар табанының бойына жатып қалады.' : 'Екі қысқа қабырға бір-біріне жетпейді.');
      };
      const s = Object.keys(v).map(k => slider(k, 1, 10, v[k], n => { v[k] = n; paint(); }).node);
      root.append(h('div', { class: 'st-lab' }, h('div', { class: 'lx-stack' }, s, list.node), picture), run.node, note); paint();
    },

    whilelab(root) {
      const starts = [1, 10], conds = [['n < 6', n => n < 6], ['n > 0', n => n > 0], ['n != 7', n => n !== 7]], steps = [['n += 1', 1], ['n += 2', 2], ['n -= 3', -3], ['өзгертпеу', 0]];
      let a = 0, b = 0, c = 0;
      const text = h('div'), out = screen(), note = why();
      const paint = () => {
        const [expr, test] = conds[b], [step, d] = steps[c], shown = [];
        let n = starts[a], count = 0;
        while (test(n) && count < 200) { if (shown.length < 6) shown.push(n); n += d; count++; }
        const forever = count === 200;
        text.replaceChildren(source(['n = ' + starts[a], 'while ' + expr + ':', '    print(n)', ...(d ? ['    ' + step] : [])]));
        print(out, shown.join('\n') + (forever ? '\n... тоқтамайды' : '')); out.classList.toggle('bad', forever);
        note.textContent = forever ? (d ? 'Шексіз цикл: n өзгереді, бірақ шартты ешқашан жалған қылмайды.' : 'Шексіз цикл: n өзгермейді, шарт мәңгі ақиқат.') : count ? count + ' айналым болды. n = ' + n + ' болғанда шарт жалған шықты.' : 'Шарт бірден жалған, цикл денесі бірде-бір рет орындалған жоқ.';
      };
      const pa = choose(starts.map(n => 'n = ' + n), i => { a = i; paint(); }, 'Бастапқы мән'), pb = choose(conds.map(x => x[0]), i => { b = i; paint(); }, 'Шарт'), pc = choose(steps.map(x => x[0]), i => { c = i; paint(); }, 'Өзгерту');
      [pa, pb, pc].forEach(p => [...p.bar.children].forEach(x => x.textContent !== 'өзгертпеу' && x.classList.add('code')));
      root.append(h('div', { class: 'lx-options' }, h('span', {}, 'Бастапқы мән'), pa.bar, h('span', {}, 'Шарт'), pb.bar, h('span', {}, 'Өзгерту'), pc.bar), lab([text], [out, note])); pa.start(); pb.start(); pc.start();
    },
    skip(root) {
      const all = [1, 2, 3, 4, 5, 6];
      let at = 3, word = 'break';
      const view = h('div'), text = h('div'), out = screen(), note = why();
      const paint = () => {
        const seen = all.filter(i => word === 'break' ? i < at : i !== at);
        view.replaceChildren(boxes(all, { index: false, onpick: i => { at = all[i]; paint(); view.querySelectorAll('button')[i].focus(); }, state: i => all[i] === at ? 'now' : seen.includes(all[i]) ? 'on' : 'dim' }));
        text.replaceChildren(source(['for i in range(1, 7):', '    if i == ' + at + ':', '        ' + word, '    print(i)', 'print("Соңы")']));
        out.textContent = [...seen, 'Соңы'].join('\n');
        note.textContent = word === 'break' ? at + '-ге жеткенде цикл тоқтады.' + (at < 6 ? ' Одан кейінгі сандар қаралған да жоқ.' : '') : 'Тек ' + at + ' шықпай қалды, цикл әрі қарай жүрді.';
      };
      const pick = choose(['break', 'continue'], i => { word = ['break', 'continue'][i]; paint(); }, 'Бұйрық');
      [...pick.bar.children].forEach(x => x.classList.add('code'));
      root.append(pick.bar, view, lab([text], [out, note])); pick.start();
    },
    stars(root) {
      const shapes = [['Төртбұрыш', 'range(n)', (n, i) => n, 0], ['Үшбұрыш', 'range(i + 1)', (n, i) => i + 1, 0], ['Төңкерілген', 'range(n - i)', (n, i) => n - i, 0], ['Сандар', 'range(i + 1)', (n, i) => i + 1, 1]];
      let m = 0, n = 4;
      const text = h('div'), out = screen(), note = why();
      const paint = () => {
        const [, range, width, numbers] = shapes[m], rows = Array.from({ length: n }, (_, i) => Array.from({ length: width(n, i) }, (_, j) => numbers ? j + 1 : '*').join(''));
        text.replaceChildren(source(['n = ' + n, 'for i in range(n):', '    for j in ' + range + ':', '        print(' + (numbers ? 'j + 1' : '"*"') + ', end="")', '    print()'], ['', '', 'now', numbers ? 'now' : '', '']));
        out.textContent = rows.join('\n');
        note.textContent = m === 0 ? 'Әр жолда n таңба бар, ені i-ге байланысты емес.' : m === 2 ? '0-жолда ' + n + ' таңба, әр жолда біреуге азаяды.' : '0-жолда 1 таңба, i өскен сайын біреуге көбейеді.';
      };
      const pick = choose(shapes.map(s => s[0]), i => { m = i; paint(); }, 'Пішін', 1);
      root.append(h('div', { class: 'lx-pair' }, pick.bar, slider('n', 2, 7, n, v => { n = v; paint(); }).node), lab([text], [out, note])); pick.start();
    },
    collect(root) {
      const filters = [['бәрі', null, () => true], ['жұп', 'i % 2 == 0', i => i % 2 === 0], ['3-ке бөлінетін', 'i % 3 == 0', i => i % 3 === 0], ['5-тен үлкен', 'i > 5', i => i > 5]];
      const asks = [['Нешеу?', 'k', 0, 'k += 1', r => r + 1], ['Қосындысы?', 's', 0, 's += i', (r, i) => r + i], ['Көбейтіндісі?', 'p', 1, 'p *= i', (r, i) => r * i]];
      let f = 1, q = 0;
      const all = [1, 2, 3, 4, 5, 6, 7, 8], view = h('div'), text = h('div'), out = screen(), note = why();
      const paint = () => {
        const [, cond, test] = filters[f], [, name, start, step, add] = asks[q], taken = all.filter(test);
        view.replaceChildren(boxes(all, { index: false, state: i => test(all[i]) ? 'on' : 'dim' }));
        text.replaceChildren(source([name + ' = ' + start, 'for i in range(1, 9):', ...(cond ? ['    if ' + cond + ':', '        ' + step] : ['    ' + step]), 'print(' + name + ')'], ['now', '', ...(cond ? ['now'] : []), 'now', '']));
        out.textContent = String(taken.reduce(add, start));
        note.textContent = 'Іріктелгені: ' + taken.join(', ') + '. ' + (q === 0 ? 'Әр сан үшін санауышқа 1 қосылады.' : q === 1 ? taken.join(' + ') : taken.join(' * ') + '. Бастапқы мәні 1, өйткені 0-ге көбейтсе, бәрі 0 болады.');
      };
      const a = choose(filters.map(x => x[0]), i => { f = i; paint(); }, 'Сүзгі', 1), b = choose(asks.map(x => x[0]), i => { q = i; paint(); }, 'Сұрақ');
      root.append(h('div', { class: 'lx-options' }, h('span', {}, 'Қай сандар'), a.bar, h('span', {}, 'Сұрақ'), b.bar), view, lab([text], [out, note])); a.start(); b.start();
    },

    cells(root) {
      const a = [4, 8, 6, 3, 9], view = h('div'), run = program(), note = why();
      const presets = [['a[1]', [1], 'солдан екінші элемент'], ['a[-1]', [4], 'соңғы элемент'], ['a[1:4]', [1, 2, 3], '4-индекс кірмейді'], ['a[:2]', [0, 1], 'алғашқы екеуі'], ['a[2:]', [2, 3, 4], '2-ден соңына дейін'], ['a[::-1]', [4, 3, 2, 1, 0], 'кері ретпен жаңа тізім'], ['a[5]', null, 'Соңғы индекс 4, 5-ұяшық жоқ.']];
      const show = (expr, taken, text) => {
        const focus = view.contains(document.activeElement) && taken;
        view.replaceChildren(boxes(a, { neg: true, state: i => taken && taken.includes(i) ? 'on' : '', onpick: i => { pick.clear(); show('a[' + i + ']', [i], 'Сол ұяшық: a[' + (i - 5) + ']'); } }));
        if (focus) view.querySelectorAll('button')[taken[0]].focus();
        run.set(['a = ' + pyList(a), 'print(' + expr + ')'], !taken ? 'IndexError: list index out of range' : expr.includes(':') ? pyList(taken.map(i => a[i])) : String(a[taken[0]]), { bad: !taken });
        note.textContent = text;
      };
      const pick = choose(presets.map(p => p[0]), i => show(...presets[i]), 'Дайын жазылымдар');
      root.append(pick.bar, view, run.node, note); pick.start();
    },
    stats(root) {
      const view = h('div', { class: 'lx-bars' }), run = program(), note = why();
      const paint = s => {
        const parts = s.trim().split(/\s+/).filter(Boolean);
        if (parts.some(x => !/^-?\d{1,3}$/.test(x))) { run.set(null); note.textContent = 'Бүтін сандарды бос орынмен бөліп жаз.'; return; }
        const a = parts.map(Number), top = Math.max(1, ...a.map(Math.abs)), sum = a.reduce((x, y) => x + y, 0), max = Math.max(...a), min = Math.min(...a);
        view.replaceChildren(...a.map(x => h('div', { class: x === max ? 'max' : x === min ? 'min' : '' }, h('b', {}, String(x)), h('i', { style: 'height:' + (6 + Math.abs(x) / top * 74) + 'px' }))));
        const none = !a.length;
        run.set(['a = ' + pyList(a), 'print("Саны:", len(a))', 'print("Қосындысы:", sum(a))', 'print("Ең үлкені:", max(a))', 'print("Ең кішісі:", min(a))', 'print("Орташасы:", sum(a) / len(a))'],
          'Саны: ' + a.length + '\nҚосындысы: ' + sum + '\n' + (none ? 'ValueError' : 'Ең үлкені: ' + max + '\nЕң кішісі: ' + min + '\nОрташасы: ' + pyFloat(sum / a.length)), { bad: none });
        note.textContent = none ? 'Бос тізімнің ең үлкені де, орташасы да жоқ.' : 'Жасыл — ең үлкені' + (max === min ? '. Барлық элемент тең.' : ', сары — ең кішісі.');
      };
      root.append(field('a тізімінің элементтері', '12 5 18 9', 24, paint), view, run.node, note); paint('12 5 18 9');
    },
    methods(root) {
      const first = [4, 9, 4, 5];
      let a, log, said, fresh;
      const view = h('div'), run = program(), note = why();
      const paint = (words, failed) => {
        view.replaceChildren(a.length ? boxes(a, { state: i => i === fresh ? 'now' : '' }) : h('p', { class: 'st-empty' }, 'Тізім бос: []'));
        const lines = ['a = ' + pyList(first), ...log, ...(failed ? [failed[0]] : []), 'print(a)'];
        run.set(lines, [...said, failed ? failed[1] : pyList(a)].join('\n'), { bad: !!failed, marks: lines.map((_, i) => words && i === lines.length - 2 ? 'now' : '') });
        note.textContent = words || 'Бір бұйрықты басып көр.';
      };
      const reset = () => { a = [...first]; log = []; said = []; fresh = null; paint(); };
      const list = [
        ['a.append(7)', () => { a.push(7); fresh = a.length - 1; return [null, '7 соңына қосылды.']; }],
        ['a.insert(1, 8)', () => { a.splice(1, 0, 8); fresh = Math.min(1, a.length - 1); return [null, '8 керек орынға кірді, қалғаны оңға жылжыды.']; }],
        ['a.pop()', () => a.length ? [a.pop(), 'Соңғы элемент алынып, қайтарылды.'] : [null, 'Бос тізімнен алатын ештеңе жоқ.', 'IndexError: pop from empty list']],
        ['a.pop(0)', () => a.length ? [a.shift(), '0-индекстегі элемент алынып, қайтарылды.'] : [null, 'Бос тізімнен алатын ештеңе жоқ.', 'IndexError: pop from empty list']],
        ['a.remove(4)', () => { const i = a.indexOf(4); if (i < 0) return [null, 'Тізімде 4 қалмады.', 'ValueError: list.remove(x): x not in list']; a.splice(i, 1); return [null, 'Бірінші кездескен 4 өшті.']; }],
        ['a.sort()', () => { a.sort((x, y) => x - y); return [null, 'Тізімнің өзі өсу ретімен тұрды.']; }],
        ['a.reverse()', () => { a.reverse(); return [null, 'Реті аударылды.']; }],
      ];
      const buttons = list.map(([name, act]) => h('button', { type: 'button', class: 'st-pick code', onclick: () => {
        if (a.length > 9 || log.length > 9) reset();
        fresh = null;
        const [value, words, error] = act(), line = name.startsWith('a.pop') ? 'print(' + name + ')' : name;
        if (!error) { log.push(line); if (value !== null) said.push(value); }
        paint(words, error && [line, error]);
      } }, name));
      root.append(h('div', { class: 'st-picks', role: 'group', 'aria-label': 'Әдістер' }, buttons, h('button', { type: 'button', class: 'st-pick', onclick: reset }, 'Басынан')), view, run.node, note); reset();
    },
    comp(root) {
      const a = [1, 2, 3, 4, 5, 6], exprs = [['x', x => x], ['x * 2', x => x * 2], ['x * x', x => x * x]], conds = [['шартсыз', () => true], ['x % 2 == 0', x => x % 2 === 0], ['x > 3', x => x > 3]];
      let e = 2, c = 1;
      const from = h('div'), to = h('div'), one = program(), long = program();
      const paint = () => {
        const [expr, fn] = exprs[e], [cond, test] = conds[c], taken = a.filter(test);
        from.replaceChildren(boxes(a, { index: false, state: i => test(a[i]) ? 'on' : 'dim' })); to.replaceChildren(boxes(taken.map(fn), { index: false, state: () => 'now' }));
        const head = 'a = ' + pyList(a);
        one.set([head, 'b = [' + expr + ' for x in a' + (c ? ' if ' + cond : '') + ']', 'print(b)'], pyList(taken.map(fn)));
        long.set([head, 'b = []', 'for x in a:', ...(c ? ['    if ' + cond + ':'] : []), (c ? '        ' : '    ') + 'b.append(' + expr + ')', 'print(b)'], pyList(taken.map(fn)));
      };
      const pe = choose(exprs.map(x => x[0]), i => { e = i; paint(); }, 'Өрнек', 2), pc = choose(conds.map(x => x[0]), i => { c = i; paint(); }, 'Шарт', 1);
      [...pe.bar.children, ...[...pc.bar.children].slice(1)].forEach(x => x.classList.add('code'));
      root.append(h('div', { class: 'lx-options' }, h('span', {}, 'Өрнек'), pe.bar, h('span', {}, 'Шарт'), pc.bar), h('div', { class: 'lx-flow' }, h('code', {}, 'a'), from, h('code', {}, 'b'), to),
        lab([h('p', { class: 'lx-cap' }, 'Генератормен'), one.node], [h('p', { class: 'lx-cap' }, 'Дәл сол код циклмен'), long.node])); pe.start(); pc.start();
    },
    alias(root) {
      let copy = false, a, b, log;
      const view = h('div', { class: 'lx-alias' }), run = program(), note = why();
      const paint = () => {
        const tag = name => h('code', { class: 'lx-tag' }, name), row = (names, list) => h('div', {}, h('div', {}, names.map(tag)), boxes(list, { index: false, state: i => list[i] !== [5, 2, 8][i] ? 'now' : '' }));
        view.replaceChildren(...(copy ? [row(['a'], a), row(['b'], b)] : [row(['a', 'b'], a)]));
        run.set(['a = [5, 2, 8]', 'b = a' + (copy ? '.copy()' : ''), ...log, 'print(a)', 'print(b)'], pyList(a) + '\n' + pyList(b));
        note.textContent = !copy ? (log.length ? 'b арқылы өзгерттік, бірақ a да өзгерді: тізім біреу-ақ.' : 'Бір тізім, екі ат.') : log.length ? 'Тек b өзгерді, a бұрынғы күйінде.' : 'Екі бөлек тізім.';
      };
      const pick = choose(['b = a', 'b = a.copy()'], i => { copy = !!i; a = [5, 2, 8]; b = copy ? [...a] : a; log = []; paint(); }, 'Тәсіл');
      [...pick.bar.children].forEach(x => x.classList.add('code'));
      const act = (name, fn) => h('button', { type: 'button', class: 'st-pick code', onclick: () => { if (log.includes(name)) return; fn(); log.push(name); paint(); } }, name);
      root.append(h('div', { class: 'lx-options' }, h('span', {}, 'Тәсіл'), pick.bar, h('span', {}, 'Өзгерту'), h('div', { class: 'st-picks' }, act('b[0] = 99', () => { b[0] = 99; }), act('b.append(7)', () => b.push(7)))), lab([view, note], [run.node])); pick.start();
    },

    table(root) {
      const a = [[2, 4, 6, 8], [1, 3, 5, 7], [9, 0, 4, 2]];
      let r = 1, c = 2;
      const view = h('div'), run = program(), note = why();
      const paint = focus => {
        view.replaceChildren(grid(a, { row: r, col: c, state: (i, j) => i === r ? (j === c ? 'now' : 'soft') : '', onpick: (i, j) => { r = i; c = j; paint(true); } }));
        if (focus) view.querySelectorAll('button')[r * 4 + c].focus();
        run.set([...a.map((row, i) => (i ? '     ' : 'a = [') + pyList(row) + (i === a.length - 1 ? ']' : ',')), 'print(a[' + r + '])', 'print(a[' + r + '][' + c + '])'], pyList(a[r]) + '\n' + a[r][c]);
        note.textContent = 'a[' + r + '] — ' + r + '-жол толығымен. a[' + r + '][' + c + '] — сол жолдың ' + c + '-бағаны.';
      };
      root.append(lab([view, note], [run.node])); paint();
    },
    rowsalias(root) {
      let good = false, a, last, log;
      const view = h('div'), run = program(), note = why();
      const paint = focus => {
        view.replaceChildren(grid(a, { state: (r, c) => a[r][c] ? (last && r === last[0] ? 'on' : 'bad') : '', onpick: (r, c) => { a[r][c] = 5; last = [r, c]; const line = 'a[' + r + '][' + c + '] = 5'; if (!log.includes(line)) log.push(line); paint(true); } }));
        if (focus) view.querySelectorAll('button')[last[0] * 3 + last[1]].focus();
        run.set([good ? 'a = [[0] * 3 for i in range(2)]' : 'a = [[0] * 3] * 2', ...log, 'for row in a:', '    print(*row)'], a.map(row => row.join(' ')).join('\n'));
        note.textContent = !last ? 'Кез келген ұяшықты бас, оған 5 жазылады.' : good ? 'Тек сен басқан ұяшық өзгерді: жолдар бөлек.' : 'Екі жолда да 5 пайда болды: бұл бір жолдың екі көрінісі.';
      };
      const pick = choose(['[[0] * 3] * 2', '[[0] * 3 for i in range(2)]'], i => { good = !!i; const row = [0, 0, 0]; a = good ? [[0, 0, 0], [0, 0, 0]] : [row, row]; last = null; log = []; paint(); }, 'Кестені құру');
      root.append(pick.bar, lab([view, note], [run.node])); pick.start();
    },
    params(root) {
      const a = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 1, 2, 3], [4, 5, 6, 7]], n = 4;
      const kinds = [
        ['Жол', (r, c, k) => r === k, k => ['for c in range(n):', '    s += a[' + k + '][c]'], k => 'Жол тұрақты: r = ' + k + '. Баған өзгереді.'],
        ['Баған', (r, c, k) => c === k, k => ['for r in range(n):', '    s += a[r][' + k + ']'], k => 'Баған тұрақты: c = ' + k + '. Жол өзгереді.'],
        ['Негізгі диагональ', (r, c) => r === c, () => ['for i in range(n):', '    s += a[i][i]'], () => 'Жол мен баған нөмірі бірдей: 0 0, 1 1, 2 2, 3 3.'],
        ['Қосымша диагональ', (r, c) => r + c === n - 1, () => ['for i in range(n):', '    s += a[i][n - 1 - i]'], () => 'Екі нөмірдің қосындысы әрқашан 3: 0 3, 1 2, 2 1, 3 0.'],
      ];
      let m = 0, k = 1;
      const view = h('div'), text = h('div'), out = screen(), note = why();
      const paint = () => {
        const [, test, lines, words] = kinds[m];
        view.replaceChildren(grid(a, { state: (r, c) => test(r, c, k) ? 'on' : '' }));
        number.bar.hidden = m > 1;
        text.replaceChildren(source([...a.map((row, i) => (i ? '     ' : 'a = [') + pyList(row) + (i === n - 1 ? ']' : ',')), 'n = len(a)', 's = 0', ...lines(k), 'print(s)'], ['', '', '', '', '', '', 'now', 'now', '']));
        out.textContent = String(a.flatMap((row, r) => row.filter((_, c) => test(r, c, k))).reduce((x, y) => x + y, 0)); note.textContent = words(k);
      };
      const number = choose(['0', '1', '2', '3'], i => { k = i; paint(); }, 'Нөмірі', 1), kind = choose(kinds.map(x => x[0]), i => { m = i; paint(); }, 'Кестенің бөлігі');
      root.append(kind.bar, number.bar, h('div', { class: 'st-lab' }, h('div', {}, view, note), h('div', {}, text, out))); number.start(); kind.start();
    },
  };
};
