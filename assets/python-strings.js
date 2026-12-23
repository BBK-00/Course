/* Python сабақтарының ортақ интерактивті құралдары: қадамдап орындау, «Көшіру» батырмасы және 17–19-сабақтардың (жолдар) бөліктері.
   Қалған сабақтардың бөліктері: assets/python-lessons.js (осы файлдан бұрын қосылады). */
(function () {
  'use strict';
  const h = (tag, attrs, ...kids) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') node.className = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v === true) node.setAttribute(k, '');
      else if (v !== false && v != null) node.setAttribute(k, v);
    }
    node.append(...kids.flat().filter(k => k != null));
    return node;
  };
  const chars = s => Array.from(s);
  const quote = s => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t') + '"';
  const code = (...kids) => h('code', { class: 'st-live' }, ...kids);
  const result = () => h('output', { class: 'st-result', 'aria-live': 'polite' });
  const field = (label, value, max, oninput, extra) => {
    const input = h('input', { type: 'text', value, maxlength: max, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...extra });
    input.addEventListener('input', () => oninput(input.value));
    return h('label', { class: 'st-field' }, h('span', {}, label), input);
  };
  /* Бірін таңдайтын батырмалар қатары */
  function choose(items, onpick, label, first = 0) {
    const buttons = items.map((name, i) => h('button', { type: 'button', class: 'st-pick' + (/[()[\]"]/.test(name) ? ' code' : ''), 'aria-pressed': 'false', onclick: () => pick(i) }, name));
    const pick = i => { buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); if (i >= 0) onpick(i); };
    const bar = h('div', { class: 'st-picks', role: 'group', 'aria-label': label }, buttons);
    return { bar, start: () => pick(first), clear: () => pick(-1) };
  }
  /* Жіпке тізілген моншақтар. opt: index, neg, state(i), onpick(i) */
  function beads(text, opt = {}) {
    const list = chars(text);
    return h('div', { class: 'st-beads' }, list.map((c, i) => {
      const name = c === ' ' ? 'бос орын' : c;
      const ball = opt.onpick
        ? h('button', { type: 'button', class: 'st-bead', 'aria-label': name + ', индексі ' + i, onclick: () => opt.onpick(i) }, c === ' ' ? '␣' : c)
        : h('span', { class: 'st-bead' }, c === ' ' ? '␣' : c);
      return h('span', { class: 'st-cell ' + (opt.state ? opt.state(i) || '' : ''), 'data-space': c === ' ' },
        opt.index ? h('small', {}, String(i)) : null, ball, opt.neg ? h('small', {}, String(i - list.length)) : null);
    }));
  }

  /* Кодты көшіру. Жолдар мен шегіністер сол қалпында көшеді, экран нәтижесі қосылмайды */
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* рұқсат жоқ не ескі браузер */ }
    const area = h('textarea', { class: 'st-hidden', readonly: true }); area.value = text;
    document.body.append(area); area.select();
    const ok = document.execCommand('copy'); area.remove();
    return ok;
  }
  const codeText = nodes => [...nodes].map(n => n.textContent.trimEnd()).join('\n').trimEnd();
  function copyable(box, read) {
    let timer;
    const button = h('button', { type: 'button', class: 'st-copy', 'aria-label': 'Кодты көшіру', onclick: async event => {
      event.stopPropagation();
      const ok = await copyText(read());
      button.textContent = ok ? 'Көшірілді' : 'Көшірілмеді'; button.classList.toggle('done', ok);
      clearTimeout(timer); timer = setTimeout(() => { button.textContent = 'Көшіру'; button.classList.remove('done'); }, 1500);
    } }, 'Көшіру');
    const wrap = h('div', { class: 'st-copybox' });
    box.replaceWith(wrap); wrap.append(box, button);
    return wrap;
  }
  /* Көрініс ішінде құралатын код. marks: әр жолдың белгісі (now, no, rest) */
  const WORDS = /("(?:[^"\\]|\\.)*"|#.*|\b(?:for|while|if|elif|else|in|and|or|not|break|continue|True|False|None)\b|\b(?:print|input|int|float|str|len|range|sum)\b|\b\d+(?:\.\d+)?\b)/g;
  const paintCode = line => line.split(WORDS).map((w, i) => !(i % 2) ? w : h('span', { class: 'st-' + (w[0] === '"' ? 's' : w[0] === '#' ? 'c' : /^\d/.test(w) ? 'n' : 'k') }, w));
  function source(lines, marks = []) {
    const pre = h('pre', { class: 'st-src' }, lines.map((line, i) => h('span', { class: 'st-line ' + (marks[i] || '') }, paintCode(line))));
    const holder = h('div', {}, pre);
    copyable(pre, () => lines.join('\n'));
    return holder.firstChild;
  }

  /* 17-сабақтағы алғашқы үш көрініс бір сөзбен жұмыс істейді */
  let shared = 'Python';
  const followers = [];
  const setShared = s => { shared = s; followers.forEach(fn => fn()); };

  /* Python кесіндісінің ережесі */
  function sliceIndexes(n, start, stop, step) {
    const clamp = (v, lo, hi) => { if (v < 0) v += n; return Math.min(hi, Math.max(lo, v)); };
    const list = [];
    if (step > 0) {
      const a = start === null ? 0 : clamp(start, 0, n), b = stop === null ? n : clamp(stop, 0, n);
      for (let i = a; i < b; i += step) list.push(i);
    } else {
      const a = start === null ? n - 1 : clamp(start, -1, n - 1), b = stop === null ? -1 : clamp(stop, -1, n - 1);
      for (let i = a; i > b; i += step) list.push(i);
    }
    return list;
  }

  const isAlpha = s => /^\p{L}+$/u.test(s);
  const cap = s => { const [a = '', ...r] = chars(s); return a.toUpperCase() + r.join('').toLowerCase(); };
  const title = s => s.replace(/\p{L}+/gu, cap);
  const upperOnly = s => /\p{Lu}/u.test(s) && !/\p{Ll}/u.test(s);
  const lowerOnly = s => /\p{Ll}/u.test(s) && !/\p{Lu}/u.test(s);
  const splitWords = s => s.split(/\s+/).filter(Boolean);
  const pyList = list => '[' + list.map(x => x.includes("'") && !x.includes('"') ? '"' + x + '"' : "'" + x.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'").join(', ') + ']';

  const extra = window.LessonDemos ? window.LessonDemos({ h, chars, quote, code, result, field, choose, beads, source }) : {};
  const demos = {
    ...extra,
    string(root) {
      const view = h('div'), out = result();
      const paint = () => {
        const list = chars(shared), spaces = list.filter(c => c === ' ').length;
        view.replaceChildren(list.length ? beads(shared) : h('p', { class: 'st-empty' }, 'Бос жол: жіп бар, моншақ жоқ.'));
        out.replaceChildren(code('len(' + quote(shared) + ')'), h('b', {}, String(list.length)), h('span', {}, spaces ? 'Оның ішінде бос орын (␣): ' + spaces + '.' : 'Бос орын қосып көр, ол да саналады.'));
      };
      root.append(field('Өз сөзіңді жаз', shared, 16, setShared), view, out);
      followers.push(paint); paint();
    },
    input(root) {
      let a = '10', b = '20';
      const text = h('b'), sum = h('b');
      const int = v => /^\s*[+-]?\d+\s*$/.test(v) ? BigInt(v.trim().replace('+', '')) : null;
      const paint = () => {
        text.textContent = a + b || '(бос жол)';
        const x = int(a), y = int(b);
        sum.textContent = x === null || y === null ? 'ValueError' : String(x + y);
        sum.classList.toggle('bad', x === null || y === null);
      };
      root.append(h('div', { class: 'st-fields' }, field('a = input()', a, 8, v => { a = v; paint(); }), field('b = input()', b, 8, v => { b = v; paint(); })),
        h('div', { class: 'st-versus', 'aria-live': 'polite' },
          h('div', {}, code('print(a + b)'), text, h('span', {}, 'Мәтіндер қатар жалғанды')),
          h('div', {}, code('print(int(a) + int(b))'), sum, h('span', {}, 'Сандар қосылды'))));
      paint();
    },
    index(root) {
      let at = 2, expr = null;
      const view = h('div'), out = result();
      const paint = () => {
        const list = chars(shared), n = list.length;
        const wrong = at < 0 || at >= n;
        const active = document.activeElement, refocus = view.contains(active);
        view.replaceChildren(n ? beads(shared, { index: true, neg: true, state: i => i === at ? 'on' : '', onpick: i => { at = i; expr = null; pick.clear(); paint(); } }) : h('p', { class: 'st-empty' }, 'Жол бос, алатын таңба жоқ.'));
        if (refocus && view.querySelectorAll('button')[at]) view.querySelectorAll('button')[at].focus();
        if (wrong) out.replaceChildren(code(expr || 's[' + at + ']'), h('b', { class: 'bad' }, 'IndexError'), h('span', {}, n ? 'Ең соңғы индекс ' + (n - 1) + '. ' + at + '-індексте моншақ жоқ.' : 'Бос жолда бірде-бір индекс жоқ.'));
        else out.replaceChildren(code(expr || 's[' + at + ']'), h('b', {}, list[at] === ' ' ? '␣' : list[at]), h('span', {}, 'Сол моншақ: ', h('code', {}, 's[' + at + ']'), ' немесе ', h('code', {}, 's[' + (at - n) + ']')));
      };
      const presets = [['s[0]', () => 0], ['s[-1]', n => n - 1], ['s[len(s) - 1]', n => n - 1], ['s[len(s) // 2]', n => Math.floor(n / 2)], ['s[len(s)]', n => n]];
      const pick = choose(presets.map(p => p[0]), i => { at = presets[i][1](chars(shared).length); expr = presets[i][0]; paint(); }, 'Дайын жазылымдар', -1);
      root.append(view, out, pick.bar);
      followers.push(() => { at = Math.max(0, Math.min(at, chars(shared).length - 1)); expr = null; pick.clear(); paint(); }); paint();
    },
    slice(root) {
      const box = label => h('input', { type: 'text', 'aria-label': label, maxlength: 3, autocomplete: 'off', placeholder: ' ' });
      const inputs = [box('start, басы'), box('stop, соңы'), box('step, қадам')];
      const view = h('div'), out = result(), why = h('p', { class: 'st-why' });
      const paint = () => {
        const raw = inputs.map(i => i.value.trim()), list = chars(shared), n = list.length;
        if (raw.some(v => v && !/^-?\d+$/.test(v))) { out.replaceChildren(h('b', { class: 'bad' }, 'Бүтін сан жаз немесе бос қалдыр')); why.textContent = ''; return; }
        const [start, stop, st] = raw.map(v => v === '' ? null : Number(v)), step = st === null ? 1 : st;
        if (step === 0) { view.replaceChildren(beads(shared, { index: true, neg: true, state: () => 'dim' })); out.replaceChildren(h('b', { class: 'bad' }, 'ValueError')); why.textContent = 'Қадам нөл бола алмайды.'; return; }
        const taken = sliceIndexes(n, start, stop, step), set = new Set(taken);
        const edge = stop === null ? null : stop < 0 ? stop + n : stop;
        view.replaceChildren(beads(shared, { index: true, neg: true, state: i => (set.has(i) ? 'on' : 'dim') + (i === edge ? ' stop' : '') }));
        const text = taken.map(i => list[i]).join('');
        out.replaceChildren(h('b', {}, text === '' ? '""' : text.replace(/ /g, '␣')));
        why.textContent = taken.length ? 'Алынған индекстер: ' + taken.join(', ') + '.' + (edge !== null && edge >= 0 && edge < n ? ' Қызыл сызықтағы ' + edge + '-индекс кірмейді.' : '') + (step < 0 ? ' Қадам теріс, сондықтан оңнан солға жүреді.' : '') : 'Бұл аралықта таңба жоқ, нәтиже — бос жол. Қате шықпайды.';
      };
      inputs.forEach(i => i.addEventListener('input', () => { pick.clear(); paint(); }));
      const presets = [['1', '4', '', 's[1:4]', 'ортасынан'], ['', '3', '', 's[:3]', 'алғашқы үшеуі'], ['-3', '', '', 's[-3:]', 'соңғы үшеуі'], ['1', '', '', 's[1:]', 'біріншісінсіз'], ['', '-1', '', 's[:-1]', 'соңғысынсыз'], ['1', '-1', '', 's[1:-1]', 'екі шетінсіз'], ['', '', '2', 's[::2]', 'жұп индекстер'], ['1', '', '2', 's[1::2]', 'тақ индекстер'], ['', '', '-1', 's[::-1]', 'кері айналдыру'], ['', '', '', 's[:]', 'толық жол']];
      const pick = choose(presets.map(p => p[3] + '  ' + p[4]), i => { inputs.forEach((el, k) => { el.value = presets[i][k]; }); paint(); }, 'Жаттап алуға қажет кесінділер');
      [...pick.bar.children].forEach((b, i) => b.replaceChildren(h('code', {}, presets[i][3]), h('span', {}, presets[i][4])));
      pick.bar.classList.add('two');
      root.append(h('div', { class: 'st-slice' }, h('span', {}, 's['), inputs[0], h('span', {}, ':'), inputs[1], h('span', {}, ':'), inputs[2], h('span', {}, ']')), view, out, why, pick.bar);
      followers.push(paint); pick.start();
    },
    rebuild(root) {
      const view = h('div'), out = result();
      const plans = [
        ['s[0] = "J"', null],
        ['s = "J" + s[1:]', [['J', '"J"', 'new'], ['ython', 's[1:]', 'on']], 'Ескі жіптен ython бөлігі алынды, алдына жаңа J тізілді.'],
        ['s = s[-1] + s[1:-1] + s[0]', [['n', 's[-1]', 'new'], ['ytho', 's[1:-1]', 'on'], ['P', 's[0]', 'new']], 'Бірінші мен соңғы таңба орын ауыстырды. Жолда кемінде екі таңба болуы керек.'],
      ];
      const pick = choose(plans.map(p => p[0]), i => {
        const [expr, parts, why] = plans[i];
        if (!parts) {
          view.replaceChildren(beads('Python', { index: true, state: k => k === 0 ? 'bad' : '' }));
          out.replaceChildren(code(expr), h('b', { class: 'bad' }, 'TypeError'), h('span', {}, 'P орнынан қозғалмайды, жол сол күйінде қалды.'));
        } else {
          view.replaceChildren(h('div', { class: 'st-parts' }, parts.map(([t, from, state]) => h('div', {}, beads(t, { state: () => state }), h('code', {}, from)))));
          out.replaceChildren(code('print(s)'), h('b', {}, parts.map(x => x[0]).join('')), h('span', {}, why));
        }
      }, 'Екі тәсіл');
      root.append(pick.bar, view, out); pick.start();
    },
    palindrome(root) {
      const view = h('div', { class: 'st-mirror' }), out = result();
      const paint = s => {
        const a = chars(s.toLowerCase()), b = [...a].reverse(), same = i => a[i] === b[i] ? 'on' : 'bad', ok = a.join('') === b.join('');
        view.replaceChildren(h('code', {}, 's'), beads(a.join(''), { state: same }), h('code', {}, 's[::-1]'), beads(b.join(''), { state: same }));
        out.replaceChildren(h('b', { class: ok ? '' : 'bad' }, ok ? 'Палиндром' : 'Палиндром емес'), h('span', {}, ok ? 'Барлық жұп сәйкес келді.' : 'Қызыл жұптар сәйкес емес.'));
      };
      const input = field('Сөз', 'Қазақ', 14, paint);
      const words = ['Қазақ', 'ШАЛАШ', 'level', '121', 'Алматы'];
      const pick = choose(words, i => { input.querySelector('input').value = words[i]; paint(words[i]); }, 'Дайын сөздер');
      input.addEventListener('input', () => pick.clear());
      root.append(input, pick.bar, view, out); pick.start();
    },
    trace(root, tabs) {
      let tab = 0, k = 0, timer = null;
      const view = h('div'), src = h('pre', { class: 'st-src' }), given = h('p', { class: 'st-given' }), vars = h('div', { class: 'st-vars' }), note = h('p', { class: 'st-why', 'aria-live': 'polite' }), screen = h('pre', { class: 'st-screen', 'aria-label': 'Экран' });
      const back = h('button', { type: 'button', class: 'btn', onclick: () => move(-1) }, 'Артқа');
      const next = h('button', { type: 'button', class: 'btn primary', onclick: () => move(1) }, 'Келесі қадам');
      const play = h('button', { type: 'button', class: 'btn', onclick: toggle }), count = h('span', { class: 'st-count' });
      const stop = () => { clearInterval(timer); timer = null; };
      function move(d) { stop(); k += d; paint(); }
      function toggle() {
        if (timer) stop();
        else {
          if (k === tabs[tab].frames.length - 1) k = 0;
          timer = setInterval(() => { k++; if (k >= tabs[tab].frames.length - 1) stop(); paint(); }, 900);
        }
        paint();
      }
      function load(i) {
        stop(); tab = i; k = 0;
        src.replaceChildren(...tabs[i].code.map(html => { const line = h('span', { class: 'st-line' }); line.innerHTML = html || ' '; return line; }));
        const input = tabs[i].input; given.hidden = !input; if (input) given.replaceChildren('Енгізілгені: ', h('code', {}, input.trimEnd().replace(/\n/g, ', ')));
        paint();
      }
      function paint() {
        const { text, frames } = tabs[tab], f = frames[k], fresh = f.new || [], hits = new Set(f.hits || []);
        view.hidden = text === undefined && !f.cells && !f.grid;
        if (f.cells) view.replaceChildren(f.cells.length ? extra.boxes(f.cells, { state: i => (fresh.includes(i) ? 'new ' : '') + (f.at.includes(i) ? 'now' : '') }) : h('p', { class: 'st-empty' }, 'Тізім бос: []'));
        else if (f.grid) view.replaceChildren(gridFrame(frames));
        else if (text !== undefined) view.replaceChildren(beads(text, { index: true, state: i => (hits.has(i) ? 'on ' : f.at !== null && i < f.at || f.at === null ? (f.hits ? 'dim ' : '') : '') + (i === f.at ? 'now' : '') }));
        [...src.children].forEach((l, i) => l.classList.toggle('now', i + 1 === f.line));
        vars.replaceChildren(...f.vars.map(([name, value]) => h('div', {}, h('span', {}, name), h('b', { class: value === 'False' ? 'no' : '' }, value === '' ? '""' : value === ' ' ? '" "' : String(value)))));
        note.textContent = f.note; screen.textContent = f.out || 'Экран әзірге бос'; screen.classList.toggle('empty', !f.out);
        back.disabled = k === 0; next.disabled = k === frames.length - 1;
        play.textContent = timer ? 'Кідірту' : k === frames.length - 1 ? 'Қайта ойнату' : 'Ойнату';
        count.textContent = (k + 1) + ' / ' + frames.length;
      }
      function gridFrame(frames) {
        const f = frames[k], [row, col] = f.at.length ? f.at : [-1, -1], empty = f.grid[0][0] === '';
        /* Мәні жоқ кесте циклдің жүрген ізін көрсетеді */
        const seen = new Set(empty ? frames.slice(0, k).filter(x => x.at.length && x.at[1] !== null).map(x => x.at.join()) : []);
        return extra.grid(f.grid, { row, col, state: (r, c) => (f.new || []).some(x => x[0] === r && x[1] === c) ? 'new' : r === row && (col === null || c === col) ? 'now' : seen.has(r + ',' + c) ? 'on' : '' });
      }
      /* Экран биіктігі соңғы кадрға сай, қадам сайын бет секірмейді */
      screen.style.minHeight = 'calc(' + Math.max(...tabs.map(t => t.frames.at(-1).out.split('\n').length)) * 1.55 + 'em + 24px)';
      const pick = choose(tabs.map(t => t.name), load, 'Мысалды таңда');
      if (tabs.length > 1) root.append(pick.bar);
      root.append(view, h('div', { class: 'st-lab' }, h('div', {}, src, given), h('div', {}, vars, note, screen)), h('div', { class: 'st-steps' }, back, next, play, count));
      document.addEventListener('visibilitychange', () => { if (document.hidden && timer) { stop(); paint(); } });
      copyable(src, () => codeText(src.children));
      pick.start();
    },

    case(root) {
      let s = 'Hello World', m = 0;
      const swap = t => chars(t).map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('');
      const list = [['upper', t => t.toUpperCase(), 'бәрі бас әріп'], ['lower', t => t.toLowerCase(), 'бәрі кіші әріп'], ['capitalize', cap, 'тек бірінші әріп үлкен'], ['title', title, 'әр сөз бас әріптен'], ['swapcase', swap, 'үлкені кіші, кішісі үлкен']];
      const name = h('mark'), out = result(), after = h('b'), res = h('b'), why = h('span');
      const paint = () => { name.textContent = list[m][0]; after.textContent = s; res.textContent = list[m][1](s); why.textContent = list[m][2]; };
      const pick = choose(list.map(x => x[0] + '()'), i => { m = i; paint(); }, 'Әдіс');
      out.append(h('span', {}, 'Қайтарғаны'), res, why);
      root.append(field('s', s, 24, v => { s = v; paint(); }), pick.bar,
        h('div', { class: 'st-anatomy' }, h('div', {}, h('code', {}, 's'), h('span', {}, 'қай жол')), h('div', {}, h('code', {}, '.'), h('span', {}, 'нүкте')), h('div', {}, h('code', {}, name), h('span', {}, 'қай бұйрық')), h('div', {}, h('code', {}, '()'), h('span', {}, 'орында'))),
        out, h('div', { class: 'st-result quiet' }, h('span', {}, 's өзі'), after, h('span', {}, 'өзгерген жоқ')));
      pick.start();
    },
    find(root) {
      const text = 'banana', needles = ['a', 'n', 'na', 'x'], methods = ['find', 'rfind', 'index', 'count'];
      let needle = 'na', method = 'find', timer = null;
      const view = h('div'), out = result(), why = h('p', { class: 'st-why' });
      const run = h('button', { type: 'button', class: 'btn primary', onclick: () => scan() }, 'Іздеу');
      const show = (at, hits) => view.replaceChildren(beads(text, { index: true, state: i => (hits.some(p => i >= p && i < p + needle.length) ? 'on ' : '') + (at !== null && i >= at && i < at + needle.length ? 'now' : '') }));
      function reset() { clearInterval(timer); run.disabled = false; show(null, []); out.replaceChildren(code('s.' + method + '(' + quote(needle) + ')'), h('span', {}, '«Іздеу» батырмасын бас.')); why.textContent = ''; }
      function scan() {
        clearInterval(timer);
        const back = method === 'rfind', last = text.length - needle.length, hits = [];
        let at = back ? last : 0;
        run.disabled = true;
        const step = () => {
          if (at < 0 || at > last) return done();
          const ok = text.startsWith(needle, at);
          if (ok) hits.push(at);
          show(at, hits);
          why.textContent = at + '-индексте «' + text.substr(at, needle.length) + '» тұр: ' + (ok ? 'сәйкес келді.' : 'сәйкес емес, терезені жылжытамыз.');
          if (ok && method !== 'count') return done();
          at += method === 'count' && ok ? needle.length : back ? -1 : 1;
        };
        const done = () => {
          clearInterval(timer); run.disabled = false;
          const none = !hits.length, value = method === 'count' ? hits.length : none ? (method === 'index' ? 'ValueError' : -1) : hits[0];
          show(null, hits);
          out.replaceChildren(code('s.' + method + '(' + quote(needle) + ')'), h('b', { class: none && method === 'index' ? 'bad' : '' }, String(value)), h('span', {}, none ? 'Жол соңына дейін қаралды, табылмады.' : method === 'count' ? 'Табылған сайын санап, соңына дейін жүрді.' : back ? 'Оң жақтан іздеді, индексі бәрібір солдан саналады.' : 'Бірінші табылған жерден әрі бармайды.'));
        };
        step(); if (run.disabled) timer = setInterval(step, 700);
      }
      const a = choose(methods.map(m => m + '()'), i => { method = methods[i]; reset(); }, 'Әдіс'), b = choose(needles.map(quote), i => { needle = needles[i]; reset(); }, 'Нені іздейміз', 2);
      root.append(h('div', { class: 'st-choices' }, a.bar, b.bar), view, run, out, why); a.start(); b.start();
    },
    replace(root) {
      const get = {}, view = h('div', { class: 'st-swap', 'aria-live': 'polite' }), line = code(), why = h('p', { class: 'st-why' });
      const names = [['s', 's', 26], ['old', 'ескісі', 12], ['new', 'жаңасы', 12], ['max', 'неше рет', 2]];
      const paint = () => {
        const s = get.s.value, old = get.old.value, fresh = get.new.value, lim = get.max.value.trim();
        const max = /^\d+$/.test(lim) ? Number(lim) : Infinity;
        line.textContent = 's.replace(' + quote(old) + ', ' + quote(fresh) + (max === Infinity ? '' : ', ' + max) + ')';
        const before = h('p'), after = h('p'); let i = 0, n = 0;
        if (!old) { view.replaceChildren(h('p', {}, s)); why.textContent = 'Ауыстырылатын бөлікті жаз.'; return; }
        while (i < s.length) {
          if (n < max && s.startsWith(old, i)) { before.append(h('del', {}, old.replace(/ /g, '␣'))); if (fresh) after.append(h('ins', {}, fresh.replace(/ /g, '␣'))); i += old.length; n++; }
          else { before.append(s[i]); after.append(s[i]); i++; }
        }
        view.replaceChildren(before, after);
        why.textContent = !n ? (max === 0 ? 'Нөл рет ауыстыру — ештеңе өзгермейді.' : 'Ондай бөлік жоқ, жол өзгеріссіз қайтады.') : n + ' рет ауысты.' + (fresh ? '' : ' Орнына бос жол келді, яғни өшті.');
      };
      const presets = [['Мен Java үйренемін', 'Java', 'Python', '', 'Сөзді ауыстыру'], ['banana', 'a', 'o', '', 'Барлық әріпті'], ['banana', 'a', 'o', '1', 'Тек біріншісін'], ['banana', 'a', '', '', 'Әріпті өшіру'], ['Hello World', ' ', '', '', 'Бос орынды өшіру']];
      const pick = choose(presets.map(p => p[4]), i => { names.forEach(([k], j) => { get[k].value = presets[i][j]; }); paint(); }, 'Мысалдар');
      const fields = names.map(([k, label, max]) => { const f = field(label, '', max, () => { pick.clear(); paint(); }); get[k] = f.querySelector('input'); return f; });
      root.append(pick.bar, h('div', { class: 'st-fields four' }, fields), h('div', { class: 'st-result' }, line), view, why); pick.start();
    },
    strip(root) {
      const text = '   Hello World   ', view = h('div'), out = result();
      const list = [['strip', 1, 1], ['lstrip', 1, 0], ['rstrip', 0, 1]];
      const pick = choose(['s', ...list.map(x => 's.' + x[0] + '()')], i => {
        const [, l, r] = list[i - 1] || ['', 0, 0];
        view.replaceChildren(beads(text, { state: k => k < 3 && l || k >= text.length - 3 && r ? 'gone' : '' }));
        const res = text.slice(l ? 3 : 0, r ? -3 : undefined);
        out.replaceChildren(h('b', {}, quote(res).replace(/ /g, '␣')), h('span', {}, 'Ұзындығы ' + res.length + (i ? ', бұрын ' + text.length + ' болған.' : '. Екі шетінде үш-үштен бос орын бар.')));
      }, 'Тазалау');
      root.append(pick.bar, view, out); pick.start();
    },
    checks(root) {
      const tests = [['isdigit', 'Тек цифр ма?', s => /^\p{Nd}+$/u.test(s)], ['isalpha', 'Тек әріп пе?', isAlpha], ['isalnum', 'Әріп пен цифр ғана ма?', s => /^[\p{L}\p{Nd}]+$/u.test(s)], ['isspace', 'Тек бос орын ба?', s => /^\s+$/.test(s)], ['isupper', 'Әріптері үлкен бе?', upperOnly], ['islower', 'Әріптері кіші ме?', lowerOnly], ['istitle', 'Әр сөз бас әріптен бе?', s => /\p{L}/u.test(s) && title(s) === s]];
      const cells = tests.map(([name, ask]) => h('li', {}, h('code', {}, name + '()'), h('span', {}, ask), h('b')));
      const paint = s => tests.forEach(([, , fn], i) => { const ok = fn(s); cells[i].className = ok ? 'yes' : ''; cells[i].lastChild.textContent = ok ? 'True' : 'False'; });
      const samples = ['Python3', '12345', '12a', 'HELLO', 'Hello World', 'Python!', '   ', ''];
      const input = field('s', '', 18, v => { pick.clear(); paint(v); });
      const pick = choose(samples.map(s => s.trim() ? s : s ? '␣␣␣' : 'бос жол'), i => { input.querySelector('input').value = samples[i]; paint(samples[i]); }, 'Мысалдар');
      root.append(input, pick.bar, h('ul', { class: 'st-lamps', 'aria-live': 'polite' }, cells)); pick.start();
    },
    files(root) {
      const files = ['esep_1.py', 'esep_2.py', 'esep.txt', 'Python.py', 'foto.jpg', 'tizim.txt'];
      const rules = [['f.endswith(".py")', f => f.endsWith('.py')], ['f.endswith(".txt")', f => f.endsWith('.txt')], ['f.startswith("esep")', f => f.startsWith('esep')], ['f.startswith("Py")', f => f.startsWith('Py')]];
      const list = files.map(f => h('li', {}, f));
      const pick = choose(rules.map(r => r[0]), i => list.forEach((li, k) => { li.className = rules[i][1](files[k]) ? 'yes' : ''; li.setAttribute('aria-label', files[k] + (li.className ? ', сәйкес' : ', сәйкес емес')); }), 'Шарт');
      root.append(pick.bar, h('ul', { class: 'st-files' }, list)); pick.start();
    },

    split(root) {
      const seps = [[null, 'split()'], [',', 'split(",")'], ['-', 'split("-")'], [' ', 'split(" ")']];
      let sep = 0;
      const view = h('div', { class: 'st-segments' }), out = result();
      const paint = () => {
        const s = box.value, d = seps[sep][0], parts = d === null ? splitWords(s) : s.split(d);
        view.replaceChildren(...parts.map((t, i) => h('div', {}, t ? beads(t, { state: () => 'on' }) : h('p', { class: 'st-empty' }, 'бос жол'), h('code', {}, '[' + i + ']'))));
        out.replaceChildren(code('s.' + seps[sep][1]), h('b', {}, pyList(parts)), h('span', {}, parts.length === 1 && s ? 'Бөлгіш табылмады, тізімде бір ғана бөлік.' : 'Тізімде ' + parts.length + ' бөлік бар.'));
      };
      const samples = [['Мен Python үйренемін', 0, 'Сөйлем'], ['алма,алмұрт,өрік', 1, 'Үтірмен'], ['2026-12-23', 2, 'Күн'], ['бір  екі', 0, 'Қос бос орын']];
      const f = field('s', '', 26, () => { sample.clear(); paint(); }), box = f.querySelector('input');
      const how = choose(seps.map(s => s[1]), i => { sep = i; paint(); }, 'Бөлгіш', 0);
      const sample = choose(samples.map(s => s[2]), i => { box.value = samples[i][0]; how.bar.children[samples[i][1]].click(); }, 'Мысалдар');
      root.append(sample.bar, f, how.bar, view, out); sample.start();
    },
    join(root) {
      const parts = ['Мен', 'Python', 'үйренемін'], glue = ['-', ' ', ', ', '', ' + '];
      const view = h('div', { class: 'st-tied' }), out = result();
      const pick = choose(glue.map(quote), i => {
        const g = glue[i].replace(/ /g, '␣');
        view.replaceChildren(...parts.flatMap((t, k) => [k ? h('i', {}, g) : null, h('span', {}, t)]).filter(Boolean));
        out.replaceChildren(code(quote(glue[i]) + '.join(parts)'), h('b', {}, parts.join(glue[i])), h('span', {}, glue[i] ? 'Үш бөліктің арасында екі түйін бар.' : 'Бөлгіш бос, бөліктер арасыз жалғанды.'));
      }, 'Бөлгіш');
      root.append(h('p', { class: 'st-given' }, h('code', {}, 'parts = ' + pyList(parts))), pick.bar, view, out); pick.start();
    },
    escape(root) {
      const area = h('textarea', { rows: 3, maxlength: 120, spellcheck: 'false', 'aria-label': 'Тырнақша ішіндегі мәтін' }), screen = h('pre', { class: 'st-screen', 'aria-live': 'polite', 'aria-label': 'Экран' }), why = h('p', { class: 'st-why' });
      area.value = 'Аты\\tЖасы\\nАли\\t18';
      const map = { n: '\n', t: '\t', '"': '"', "'": "'", '\\': '\\' };
      const paint = () => {
        const s = area.value.replace(/\n/g, '');
        const bare = s.replace(/\\[\s\S]/g, '').includes('"'), tail = /(^|[^\\])(\\\\)*\\$/.test(s);
        screen.classList.toggle('bad', bare || tail);
        if (bare || tail) { screen.textContent = 'SyntaxError'; why.textContent = bare ? 'Жалаң " мәтінді ерте жауып тастады. Алдына \\ қой.' : 'Соңындағы жалғыз \\ жабатын тырнақшаны «жұтып» қойды.'; return; }
        screen.textContent = s.replace(/\\([nt"'\\])/g, (_, c) => map[c]); why.textContent = 'Кодта бір қатар, экранда ' + screen.textContent.split('\n').length + ' қатар.';
      };
      area.addEventListener('input', paint);
      const keys = ['\\n', '\\t', '\\"', '\\\\'].map(k => h('button', { type: 'button', class: 'st-pick', onclick: () => { area.setRangeText(k, area.selectionStart, area.selectionEnd, 'end'); area.focus(); paint(); } }, h('code', {}, k)));
      root.append(h('div', { class: 'st-picks', role: 'group', 'aria-label': 'Арнайы таңба қосу' }, keys), h('div', { class: 'st-lab' }, h('div', { class: 'st-type' }, h('span', {}, 'print("'), area, h('span', {}, '")')), h('div', {}, screen, why))); paint();
    },
    fstring(root) {
      const a = h('mark'), b = h('mark'), v1 = h('ins'), v2 = h('ins');
      const name = field('name', 'Али', 14, v => { v1.textContent = v; }), age = field('age', '18', 3, v => { v2.textContent = v; }, { inputmode: 'numeric' });
      a.textContent = '{name}'; b.textContent = '{age}'; v1.textContent = 'Али'; v2.textContent = '18';
      root.append(h('div', { class: 'st-fields' }, name, age), h('div', { class: 'st-swap', 'aria-live': 'polite' }, h('p', { class: 'mono' }, 'f"Менің атым ', a, ', ', b, ' жастамын."'), h('p', {}, 'Менің атым ', v1, ', ', v2, ' жастамын.')));
    },
    digits(root) {
      const x = 3.1415926, out = result(), range = h('input', { type: 'range', min: 0, max: 6, value: 2 });
      const paint = () => { out.replaceChildren(code('f"{x:.' + range.value + 'f}"'), h('b', {}, x.toFixed(range.value)), h('span', {}, 'x = 3.1415926 өзі өзгермейді.')); };
      range.addEventListener('input', paint);
      root.append(h('label', { class: 'st-field' }, h('span', {}, 'Нүктеден кейінгі цифр саны'), range), out); paint();
    },
  };

  /* Дайын тұрған код мысалдары */
  document.querySelectorAll('.st-rows').forEach(box => copyable(box, () => codeText(box.querySelectorAll('code'))));
  document.querySelectorAll('.st-src').forEach(box => copyable(box, () => codeText([box])));
  document.querySelectorAll('.st-predict details').forEach(item => {
    const text = codeText(item.querySelectorAll('summary code')), button = copyable(h('span'), () => text).lastChild;
    item.lastElementChild.append(button);
  });
  /* Қолмен жасалған 1 және 12-сабақтардағы дайын код */
  document.querySelectorAll('.pt-code pre').forEach(box => copyable(box, () => codeText(box.querySelectorAll('.pt-line > span:last-child'))));
  document.querySelectorAll('.p12-section pre').forEach(box => { if (/^(for|print)\b/.test(box.textContent)) copyable(box, () => codeText([box])); });
  document.querySelectorAll('.st-table .st-multi').forEach(box => copyable(box, () => codeText([box])));

  document.querySelectorAll('[data-demo]').forEach(root => {
    const data = root.querySelector('script');
    const parsed = data ? JSON.parse(data.textContent) : null;
    root.replaceChildren();
    demos[root.dataset.demo](root, parsed);
  });
})();
