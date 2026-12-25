/* SQL курсы: беттегі базада код орындау, есептерді тексеру және көрнекі бөліктер.
   Базаның өзі — assets/sql-engine.js, нәтиженің көрінісі — assets/sql-view.js. */
(function () {
  'use strict';
  const { Database, split } = window.SqlEngine, V = window.SqlView;
  const h = (tag, attrs, ...kids) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') node.className = v; else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v === true) node.setAttribute(k, ''); else if (v !== false && v != null) node.setAttribute(k, v);
    }
    node.append(...kids.flat().filter(k => k != null)); return node;
  };
  const btn = (label, click, primary, attrs) => h('button', { type: 'button', class: 'btn' + (primary ? ' primary' : ''), onclick: click, ...attrs }, label);

  /* ---------- тақырыптар тізімі ---------- */
  const rail = document.getElementById('mint-topics'), toggle = document.getElementById('mint-topics-open');
  if (rail && toggle) {
    toggle.addEventListener('click', () => { const open = rail.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open)); toggle.textContent = open ? '× Жабу' : '☰ Тақырыптар'; });
    const active = rail.querySelector('[aria-current]');
    if (active) { const below = active.getBoundingClientRect().bottom - rail.getBoundingClientRect().bottom; if (below > 0) rail.scrollTop += below + 80; }
  }

  /* ---------- базалар ---------- */
  const own = JSON.parse(document.getElementById('sql-setups')?.textContent || '{}'), loaded = { bos: Promise.resolve('') };
  const setup = name => loaded[name] ??= name in own ? Promise.resolve(own[name]) : fetch('/assets/sql/' + name + '.sql').then(r => { if (!r.ok) throw Error(); return r.text(); }).catch(e => { delete loaded[name]; throw e; });
  const fresh = async name => new Database({ setup: await setup(name) });
  const offline = box => { box.hidden = false; box.innerHTML = '<div class="sq-msg bad">База жүктелмеді. Интернетті тексеріп, қайта бас.</div>'; };

  /* ---------- көшіру ---------- */
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* рұқсат жоқ */ }
    const area = h('textarea', { class: 'st-hidden', readonly: true }); area.value = text; document.body.append(area); area.select();
    const ok = document.execCommand('copy'); area.remove(); return ok;
  }
  function copyButton(read) {
    let timer;
    const b = h('button', { type: 'button', class: 'st-copy', 'aria-label': 'Кодты көшіру', onclick: async e => {
      e.stopPropagation(); const ok = await copyText(read()); b.textContent = ok ? 'Көшірілді' : 'Көшірілмеді'; b.classList.toggle('done', ok);
      clearTimeout(timer); timer = setTimeout(() => { b.textContent = 'Көшіру'; b.classList.remove('done'); }, 1500);
    } }, 'Көшіру'); return b;
  }
  document.querySelectorAll('.st-src').forEach(pre => { const wrap = h('div', { class: 'st-copybox' }); pre.replaceWith(wrap); wrap.append(pre, copyButton(() => (pre.closest('.sq-ex')?.querySelector('textarea')?.value ?? pre.textContent).trimEnd())); });

  /* ---------- код редакторы: артында боялған код, үстінде мөлдір жазу өрісі ---------- */
  function editor(value, label, run) {
    const paint = h('pre', { class: 'sq-paint', 'aria-hidden': 'true' }), area = h('textarea', { class: 'sq-input', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', 'aria-label': label, rows: 1 });
    const sync = () => { paint.innerHTML = V.highlight(area.value) + '\n'; };
    area.value = value; area.addEventListener('input', sync);
    area.addEventListener('scroll', () => { paint.scrollLeft = area.scrollLeft; });
    area.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
    sync();
    return { node: h('div', { class: 'sq-editor' }, paint, area), area, set: v => { area.value = v; sync(); } };
  }

  /* ---------- мысалдар: «Өзгертіп көр» ---------- */
  document.querySelectorAll('.sq-ex').forEach(ex => {
    const pre = ex.querySelector('.st-src'), out = ex.querySelector('.sq-out'), first = pre.textContent, was = out.innerHTML, hid = out.hidden;
    let ed = null;
    const bar = h('div', { class: 'sq-bar' });
    const run = async () => {
      let db; try { db = await fresh(ex.dataset.db); } catch { offline(out); return; }
      const list = db.run(ed ? ed.area.value : first);
      out.hidden = false; out.innerHTML = V.results(ex.hasAttribute('data-last') && list.at(-1)?.type !== 'error' ? list.slice(-1) : list);
      out.classList.remove('flash'); void out.offsetWidth; out.classList.add('flash');
    };
    const edit = btn('Өзгертіп көр', () => {
      ed = editor(first, 'SQL коды', run); pre.replaceWith(ed.node); edit.remove();
      bar.append(btn('Орындау', run, true), btn('Бастапқы қалпы', () => { ed.set(first); out.innerHTML = was; out.hidden = hid; }), h('span', {}, 'Ctrl + Enter')); ed.area.focus();
    });
    bar.append(edit); if (hid) bar.prepend(btn('Орындау', run, true));
    ex.querySelector('.st-block').after(bar);
  });

  /* ---------- есептер ---------- */
  const norm = v => v === null ? null : /^-?\d+(\.\d+)?$/.test(v) ? String(Number(v)) : v;
  const lineKey = r => JSON.stringify(r.map(norm));
  function verdict(task, got) {
    const want = task.rows;
    if ((got.rows[0] || []).length !== want[0].length) return 'Баған саны сәйкес емес: ' + want[0].length + ' баған керек, сенде ' + got.cols.length + '.';
    if (got.rows.length !== want.length) return 'Жол саны сәйкес емес: ' + want.length + ' жол керек, сенде ' + got.rows.length + '.';
    const a = got.rows.map(lineKey), b = want.map(lineKey);
    if ([...a].sort().join() !== [...b].sort().join()) return 'Жол саны дұрыс, бірақ мәндері басқа. Кестені үлгімен салыстыр.';
    if (task.ordered && a.join() !== b.join()) return 'Мәндері дұрыс, бірақ реті басқа. ORDER BY бөлігін тексер.';
    return '';
  }
  document.querySelectorAll('.sq-task').forEach(box => {
    const task = JSON.parse(box.dataset.task), out = h('div', { class: 'sq-out', 'aria-live': 'polite', hidden: true });
    const say = (ok, text) => h('div', { class: 'sq-verdict ' + (ok ? 'yes' : 'no') }, h('b', {}, ok ? 'Дұрыс!' : 'Әзірге дұрыс емес'), text ? ' ' + text : null);
    const mark = ok => box.closest('.pk-task').classList.toggle('done', ok);
    if (task.answers) {
      const input = h('input', { type: 'text', class: 'sq-answer', 'aria-label': 'Жауабың', placeholder: 'Жауабың', autocomplete: 'off' });
      const clean = s => s.trim().toLocaleLowerCase('kk').replace(/[.«»"'`]/g, '').replace(/\s+/g, ' ');
      const check = () => { if (!input.value.trim()) return; const ok = task.answers.some(a => clean(a) === clean(input.value)); out.hidden = false; out.replaceChildren(say(ok, ok ? '' : 'Шартты қайта оқып, тағы бір жауап жаз.')); mark(ok); };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
      box.append(h('div', { class: 'sq-ansrow' }, input, btn('Тексеру', check, true)), out); return;
    }
    const run = async () => {
      if (!ed.area.value.trim()) { ed.area.focus(); return; }
      let db; try { db = await fresh(task.db); } catch { offline(out); return; }
      const list = db.run(ed.area.value), last = list.at(-1); let ok = false, text = '', shown = list;
      if (!last || last.type === 'error') text = 'Кодта қате бар.';
      else if (task.probe) { const seen = db.run(task.probe).at(-1); shown = [...list.filter(r => r.type !== 'rows'), seen]; text = seen.type === 'error' ? 'Кестеде керек нәрсе табылмады.' : verdict(task, seen); ok = !text; } else { const rows = list.findLast(r => r.type === 'rows'); if (!rows) text = 'Бұл есепте SELECT керек.'; else { text = verdict(task, rows); ok = !text; } }
      if (ok && task.must && !new RegExp(task.must, 'i').test(ed.area.value.replace(/'[^']*'/g, ''))) { ok = false; text = 'Нәтижесі сәйкес, бірақ шартта басқа тәсіл сұралған: ' + (/SELECT.+SELECT/.test(task.must) ? 'ішкі сұраныс' : task.must.replace(/\\[sb]\+?|\(|\)/g, ' ').trim()) + ' қолдан.'; }
      out.hidden = false; out.innerHTML = V.results(shown); out.prepend(say(ok, text)); mark(ok);
    };
    const ed = editor('', 'Сұранысың', run); ed.area.placeholder = task.probe ? 'Нұсқауды осы жерге жаз' : 'SELECT …';
    box.append(ed.node, h('div', { class: 'sq-bar' }, btn('Тексеру', run, true), h('span', {}, 'Ctrl + Enter')), out);
  });
  document.querySelectorAll('.sq-schema').forEach(d => d.addEventListener('toggle', async () => {
    const box = d.querySelector('[data-sq-schema]'); if (!d.open || box.firstChild) return;
    let db; try { db = await fresh(box.dataset.sqSchema); } catch { offline(box); return; }
    for (const [name] of db.exec('SHOW TABLES').rows) { const r = db.exec('SELECT * FROM ' + name); box.append(h('h4', {}, name), h('div', { html: V.table(r.cols, r.rows) })); }
  }));

  /* ---------- көрнекі бөліктер ---------- */
  function choose(items, onpick, label) {
    const buttons = items.map((name, i) => h('button', { type: 'button', class: 'st-pick', 'aria-pressed': 'false', onclick: () => pick(i) }, name));
    const pick = i => { buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); onpick(i); };
    return { bar: h('div', { class: 'st-picks', role: 'group', 'aria-label': label }, buttons), pick };
  }
  /* Қадамдар: n қадам, paint(k) әр қадамды салады */
  function stepper(paint) {
    let k = 0, n = 1; const back = btn('Артқа', () => go(k - 1)), next = btn('Келесі қадам', () => go(k + 1), true), count = h('span', { class: 'st-count' });
    const go = i => { k = Math.max(0, Math.min(n - 1, i)); back.disabled = k === 0; next.disabled = k === n - 1; count.textContent = (k + 1) + ' / ' + n; paint(k); };
    return { bar: h('div', { class: 'st-steps' }, back, next, count), start: total => { n = total; go(0); }, go };
  }
  const NAMES = { from: 'FROM', join: 'JOIN', where: 'WHERE', group: 'GROUP BY', having: 'HAVING', select: 'SELECT', distinct: 'DISTINCT', order: 'ORDER BY', limit: 'LIMIT' };
  const T = v => window.SqlEngine.text(v);
  const plain = rows => rows.map(r => r.map(T));

  const demos = {
    /* Сұраныстың ішінде не болатыны: әр қадамдағы кестенің күйі */
    flow(root, tabs) {
      let steps = [], tab = tabs[0]; const src = h('pre', { class: 'st-src sq-flowsrc' }), chain = h('div', { class: 'sq-chain' }), view = h('div', { class: 'sq-stage' }), note = h('p', { class: 'st-why', 'aria-live': 'polite' });
      const wide = s => ({ cols: s.srcs.flatMap(x => x.cols.map(c => s.srcs.length > 1 ? x.as + '.' + c.name : c.name)), of: r => s.srcs.flatMap((x, i) => (r[i] || x.cols.map(() => null)).map(T)) });
      function paint(k) {
        const s = steps[k]; let html = '', text = '';
        if (s.step === 'from' || s.step === 'join') { const w = wide(s); html = V.table(w.cols, s.sets.map(w.of), i => s.sets[i].includes(null) ? 'lone' : ''); text = s.step === 'from' ? s.text + ' кестесінің барлық жолы алынды: ' + s.sets.length + ' жол.' : s.text + ' кестесі ON шартына сай жалғанды: ' + s.sets.length + ' жол.' + (s.sets.some(r => r.includes(null)) ? ' Жұбы жоқ жолдың орны NULL болып толды.' : ''); }
        if (s.step === 'where') { const w = wide(s), n = s.keep.filter(Boolean).length; html = V.table(w.cols, s.sets.map(w.of), i => s.keep[i] ? 'keep' : 'drop'); text = 'Шарт әр жолға бөлек тексерілді: ' + n + ' жол өтті, ' + (s.keep.length - n) + ' жол қалып қойды.'; }
        if (s.step === 'group') { const w = wide(s); html = '<div class="sq-groups">' + s.groups.map((g, i) => `<div class="sq-group g${i % 5}"><b>${s.all ? 'Барлық жол' : g.key.map(x => x === null ? 'NULL' : V.esc(x)).join(', ')} <small>${g.rows.length} жол</small></b>${V.table(w.cols, g.rows.map(w.of))}</div>`).join('') + '</div>'; text = s.all ? 'GROUP BY жоқ, сондықтан қалған жолдардың бәрі бір топ. Есептеу функциясы осы топқа бір сан береді.' : 'Мәні бірдей жолдар бір топқа жиналды: ' + s.groups.length + ' топ. Енді әр топтан бір ғана жол шығады.'; }
        if (s.step === 'having' || s.step === 'limit') { const n = s.keep.filter(Boolean).length; html = V.table(s.cols, plain(s.rows), i => s.keep[i] ? 'keep' : 'drop'); text = s.step === 'having' ? 'Дайын топтар тексерілді: ' + n + ' топ өтті.' : 'Осы реттен ' + n + ' жол ғана алынды.'; }
        if (['select', 'distinct', 'order'].includes(s.step)) { html = V.table(s.cols, plain(s.rows)); text = { select: 'SELECT-те аталған бағандар ғана қалды.', distinct: 'Қайталанған жолдар алынып тасталды: ' + s.rows.length + ' жол қалды.', order: 'Жолдар ORDER BY бойынша реттелді.' }[s.step]; }
        view.innerHTML = html; note.textContent = text + (k === steps.length - 1 ? ' Бұл — сұраныстың нәтижесі.' : '');
        [...chain.children].forEach((c, i) => { c.classList.toggle('now', i === k); c.classList.toggle('past', i < k); });
        src.querySelectorAll('.sq-line').forEach(l => l.classList.toggle('now', l.dataset.step === s.step));
      }
      const st = stepper(paint);
      const load = async i => {
        tab = tabs[i]; let db; try { db = await fresh(tab.db); } catch { offline(view); return; }
        steps = db.steps(tab.sql); let cur = 'select';
        src.innerHTML = tab.sql.split('\n').map(l => { const m = /^\s*(FROM|(?:LEFT |RIGHT |INNER )?JOIN|ON|WHERE|GROUP BY|HAVING|SELECT|ORDER BY|LIMIT)\b/i.exec(l); if (m && m[1].toUpperCase() !== 'ON') cur = /JOIN/i.test(m[1]) ? 'join' : Object.keys(NAMES).find(k => NAMES[k] === m[1].toUpperCase()); return `<span class="sq-line" data-step="${cur}">${V.highlight(l)}</span>`; }).join('');
        chain.replaceChildren(...steps.map((s, i) => h('button', { type: 'button', onclick: () => st.go(i) }, NAMES[s.step]))); st.start(steps.length);
      };
      const pick = choose(tabs.map(t => t.name), load, 'Мысалды таңда');
      if (tabs.length > 1) root.append(pick.bar);
      root.append(src, chain, view, note, st.bar); pick.pick(0);
    },
    /* Дәптердегі жазу мен кесте: сол сұраққа жауап іздеу */
    ask(root) {
      const notes = ['Айгерім 2 нан алды, 1 сүт те', 'Нұрлан — Астанадан, калькулятор сұрады, 4500', 'Сүттің бағасы 450 тг болды', 'Дана рюкзак алды!! телефонын жазбадым', 'нан 180 тг, шай 1200', 'Ержанға 3 нан, 6 су жеткізу керек'];
      const qs = [['Нан қанша тұрады?', [4], "SELECT name, price\nFROM products\nWHERE name = 'Нан';"], ['Қай тауар таусылған?', [], 'SELECT name, stock\nFROM products\nWHERE stock = 0;'], ['Алматыдан кім бар?', [], "SELECT name, city\nFROM customers\nWHERE city = 'Алматы';"], ['Барлық тауардың орташа бағасы?', [2, 4], 'SELECT AVG(price) AS ortasha\nFROM products;']];
      const paper = h('ul', { class: 'sq-paper' }, notes.map(n => h('li', {}, n))), out = h('div', { class: 'sq-out' }), why = h('p', { class: 'st-why' });
      const pick = choose(qs.map(q => q[0]), async i => {
        const [, hit, sql] = qs[i]; [...paper.children].forEach((l, k) => l.classList.toggle('hit', hit.includes(k)));
        why.textContent = ['Дәптерде бар екен, бірақ оны табу үшін бәрін оқып шықтың.', 'Дәптерде мұндай дерек жоқ. Ешкім оны үнемі жазып отырмаған.', 'Қала тек бір адамға жазылған, қалғаны белгісіз.', 'Дәптерде екі-үш баға ғана бар, орташасын дұрыс есептеу мүмкін емес.'][i] + ' База бір сұранысқа бірден жауап берді.';
        try { out.innerHTML = V.results((await fresh('dukan')).run(sql)); } catch { offline(out); }
      }, 'Сұрақты таңда');
      root.append(pick.bar, h('div', { class: 'sq-two' }, h('div', {}, h('p', { class: 'lx-cap' }, 'Дәптер'), paper), h('div', {}, h('p', { class: 'lx-cap' }, 'Деректер базасы'), out)), why); pick.pick(0);
    },
    /* Кестенің бөліктері */
    anatomy(root) {
      const parts = [['Кесте', 'Бір түрдегі нәрселердің тізімі. products — тек тауарлар. Тапсырыс берушілер бөлек кестеде тұрады.', () => true], ['Жол', 'Бір жол — бір нәрсе туралы толық мәлімет. Белгіленгені: Сүт деген бір тауар.', (r, c) => r === 1], ['Баған', 'Бір баған — бір қасиет. price бағанында тек баға тұрады, басқа ештеңе емес.', (r, c) => c === 3], ['Ұяшық', 'Жол мен баған қиылысқан жерде бір ғана мән болады: сүттің бағасы — 450.', (r, c) => r === 1 && c === 3], ['Бастапқы кілт', 'id әр жолда әртүрлі. Аты бірдей екі тауар болса да, оларды id арқылы ажыратамыз.', (r, c) => c === 0]];
      const cols = ['id', 'name', 'category', 'price', 'stock'], rows = [[1, 'Нан', 'Тағам', 180, 40], [2, 'Сүт', 'Тағам', 450, 25], [3, 'Шай', 'Сусын', 1200, 18], [5, 'Дәптер', 'Кеңсе', 120, 200]];
      const t = h('table', { class: 'sq-table big' }, h('thead', {}, h('tr', {}, cols.map(c => h('th', {}, c)))), h('tbody', {}, rows.map(r => h('tr', {}, r.map(v => h('td', {}, String(v))))))), why = h('p', { class: 'st-why', 'aria-live': 'polite' });
      const pick = choose(parts.map(p => p[0]), i => { const [, text, on] = parts[i]; why.textContent = text; [...t.tBodies[0].rows].forEach((r, a) => [...r.cells].forEach((c, b) => c.classList.toggle('on', on(a, b)))); [...t.tHead.rows[0].cells].forEach((c, b) => c.classList.toggle('on', i === 0 || (i === 2 && b === 3) || (i === 4 && b === 0))); }, 'Бөлігін таңда');
      root.append(pick.bar, h('div', { class: 'sq-scroll' }, t), why); pick.pick(1);
    },
    /* Бірінен біріне өтетін сұраныс жолы. data: {nodes:[[аты, сипаты]], steps:[[қайда, 'мәтін', 'код']]} */
    route(root, d) {
      const nodes = d.nodes.map(([a, b]) => h('div', { class: 'sq-node' }, h('b', {}, a), h('small', {}, b))), why = h('p', { class: 'st-why', 'aria-live': 'polite' }), code = h('pre', { class: 'st-src' });
      const st = stepper(k => { const [at, text, c] = d.steps[k]; nodes.forEach((n, i) => n.classList.toggle('now', [].concat(at).includes(i))); why.textContent = text; code.hidden = !c; code.innerHTML = c ? V.highlight(c) : ''; });
      root.append(h('div', { class: 'sq-route' }, nodes.flatMap((n, i) => i ? [h('i', { 'aria-hidden': 'true' }, '⇄'), n] : [n])), code, why, st.bar); st.start(d.steps.length);
    },
    /* Бағандарды таңдап, CREATE TABLE жинау */
    builder(root) {
      const types = ['INT', 'VARCHAR(100)', 'DECIMAL(10,2)', 'DATE', 'BOOLEAN', 'TEXT']; let table = 'books';
      let cols = [['id', 0, 'pk'], ['title', 1, 'nn'], ['price', 0, ''], ['published', 3, '']];
      const list = h('div', { class: 'sq-build' }), code = h('pre', { class: 'st-src' }), out = h('div', { class: 'sq-out' });
      const sql = () => 'CREATE TABLE ' + (table || 'keste') + ' (\n' + cols.map(([n, t, o]) => '  ' + n + ' ' + types[t] + { pk: ' AUTO_INCREMENT PRIMARY KEY', nn: ' NOT NULL', '': '' }[o]).join(',\n') + '\n);';
      const paint = () => { code.innerHTML = V.highlight(sql()); const db = new Database(); db.run('CREATE DATABASE d; USE d;'); out.innerHTML = V.results(db.run(sql() + ' DESCRIBE ' + table + ';')); };
      const draw = () => { list.replaceChildren(...cols.map((c, i) => h('div', {}, input(c[0], 'Баған аты', v => { c[0] = v; paint(); }), sel(types, c[1], 'Типі', v => { c[1] = Number(v); paint(); }), sel(['міндетті емес', 'NOT NULL', 'бастапқы кілт'], ['', 'nn', 'pk'].indexOf(c[2]), 'Ережесі', v => { c[2] = ['', 'nn', 'pk'][v]; paint(); }), h('button', { type: 'button', class: 'st-pick', 'aria-label': c[0] + ' бағанын алып тастау', onclick: () => { if (cols.length > 1) { cols.splice(i, 1); draw(); } } }, '×')))); paint(); };
      const input = (v, label, on) => { const x = h('input', { type: 'text', value: v, 'aria-label': label, maxlength: 20, spellcheck: 'false', autocapitalize: 'off' }); x.addEventListener('input', () => on(x.value.trim())); return x; };
      const sel = (items, at, label, on) => { const x = h('select', { 'aria-label': label }, items.map((t, i) => h('option', { value: i, selected: i === at }, t))); x.addEventListener('change', () => on(x.value)); return x; };
      root.append(h('label', { class: 'st-field' }, h('span', {}, 'Кестенің аты'), input(table, 'Кестенің аты', v => { table = v; paint(); })), list, btn('Баған қосу', () => { if (cols.length < 7) { cols.push(['bagan' + (cols.length + 1), 1, '']); draw(); } }), h('div', { class: 'st-copybox' }, code, copyButton(sql)), out); draw();
    },
    /* Мәнге тип таңдау */
    types(root, items) {
      let at = 0; const names = ['INT', 'DECIMAL', 'VARCHAR', 'TEXT', 'DATE', 'BOOLEAN'], q = h('p', { class: 'sq-ask' }), why = h('p', { class: 'st-why', 'aria-live': 'polite' }), next = btn('Келесі дерек', () => { at = (at + 1) % items.length; show(); }, true);
      const bs = names.map(n => h('button', { type: 'button', class: 'st-pick code', onclick: () => { const [, , right, text] = items[at], ok = n === right; bs.forEach(b => b.classList.remove('right', 'wrong')); bs[names.indexOf(n)].classList.add(ok ? 'right' : 'wrong'); why.textContent = (ok ? 'Дұрыс. ' : 'Ойланып көр. ') + (ok ? text : 'Бұл мәнмен есеп шығара ма? Ұзындығы қандай?'); } }, n));
      const show = () => { q.replaceChildren(items[at][0] + ': ', h('b', {}, items[at][1])); bs.forEach(b => b.classList.remove('right', 'wrong')); why.textContent = 'Осы дерекке лайық типті бас.'; };
      root.append(q, h('div', { class: 'st-picks' }, bs), why, h('div', { class: 'st-steps' }, next)); show();
    },
    /* LIKE үлгісі: сәйкес келген сөз жанады */
    like(root) {
      const words = ['Нан', 'Сүт', 'Су', 'Шай', 'Шоколад', 'Алма шырыны', 'Дәптер', 'Қалам', 'Калькулятор', 'Рюкзак'], db = new Database(), presets = ["С%", "%р", "%ал%", "___", "_а%", "%"];
      const box = h('input', { type: 'text', value: 'С%', maxlength: 12, spellcheck: 'false', autocapitalize: 'off' }), chips = h('div', { class: 'sq-words' }, words.map(w => h('span', {}, w))), code = h('pre', { class: 'st-src' }), why = h('p', { class: 'st-why', 'aria-live': 'polite' });
      const paint = () => { const p = box.value.replace(/'/g, "''").replace(/\\/g, ''); let n = 0; words.forEach((w, i) => { const r = db.exec("SELECT '" + w + "' LIKE '" + p + "'"), on = r.rows?.[0][0] === '1'; n += on; chips.children[i].classList.toggle('on', on); }); code.innerHTML = V.highlight("SELECT name FROM products\nWHERE name LIKE '" + p + "';"); why.textContent = n + ' атау сәйкес келді. % — кез келген таңбалар (мүлде болмауы да мүмкін), _ — дәл бір таңба.'; };
      box.addEventListener('input', paint);
      root.append(h('label', { class: 'st-field' }, h('span', {}, 'Үлгі'), box), h('div', { class: 'st-picks' }, presets.map(p => h('button', { type: 'button', class: 'st-pick code', onclick: () => { box.value = p; paint(); } }, p))), chips, code, why); paint();
    },
    /* Екі кестенің жұптасуы */
    join(root, data) {
      const L = [[1, 'Айгерім'], [2, 'Нұрлан'], [3, 'Дана'], [4, 'Ержан'], [5, 'Сәуле']], R = [[1, 1], [2, 2], [3, 1], [4, 3], [5, 4], [6, 1]], colors = ['#008578', '#0a62b8', '#a04a00', '#6a3fc0'];
      const kinds = [['INNER JOIN', 'Жұбы бар жолдар ғана шығады. Сәуленің тапсырысы жоқ, сондықтан ол нәтижеде жоқ.'], ['LEFT JOIN', 'Сол жақтағы кестенің бәрі қалады. Сәуледе жұп жоқ, оның тапсырысы NULL болып шығады.']];
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), H = 34, why = h('p', { class: 'st-why', 'aria-live': 'polite' }), code = h('pre', { class: 'st-src' }), out = h('div', { class: 'sq-out' });
      svg.setAttribute('viewBox', '0 0 100 ' + 6 * H); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = R.map(([, c], j) => `<path d="M0 ${(c - .5) * H} C50 ${(c - .5) * H} 50 ${(j + .5) * H} 100 ${(j + .5) * H}" fill="none" stroke="${colors[c - 1]}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`).join('');
      const side = (title, rows, key) => h('div', { class: 'sq-side' }, h('b', {}, title), rows.map(r => h('div', { style: '--c:' + (colors[key(r) - 1] || '#8a99a8') }, r)));
      const left = side('customers\nid, name', L.map(r => r.join('  ')), r => Number(r[0])), right = side('orders\nid, customer_id', R.map(r => '№' + r[0] + '  →  ' + r[1]), r => Number(r.at(-1)));
      const pick = choose(kinds.map(k => k[0]), async i => { why.textContent = kinds[i][1]; left.lastChild.classList.toggle('off', i === 0); const sql = 'SELECT customers.name, orders.id AS tapsyrys\nFROM customers\n' + kinds[i][0] + ' orders ON orders.customer_id = customers.id\nORDER BY customers.id, orders.id;'; code.innerHTML = V.highlight(sql); try { out.innerHTML = V.results((await fresh('dukan')).run(sql)); } catch { offline(out); } }, 'Қосу түрі');
      root.append(pick.bar, h('div', { class: 'sq-join' }, left, svg, right), h('div', { class: 'sq-two' }, code, out), why); pick.pick(data?.start || 0);
    },
    /* Индекспен және индекссіз іздеу */
    index(root) {
      const N = 1000, target = 742, view = h('div', { class: 'sq-find' }), why = h('p', { class: 'st-why', 'aria-live': 'polite' });
      const st = stepper(k => { const [lo, hi, mid] = halves[k]; view.innerHTML = `<div class="sq-ruler"><i style="left:${(lo - 1) / N * 100}%;width:${Math.max(.6, (hi - lo + 1) / N * 100)}%"></i><b style="left:${mid / N * 100}%"></b></div>`; why.textContent = (k + 1) + '-қадам: ' + mid + '-орынды қарадық. ' + (mid === target ? 'Таптық! Индекссіз ' + target + ' жолды бірінен соң бірін оқыр едік, индекспен ' + (k + 1) + ' қадам жетті.' : 'Іздегеніміз ' + (mid < target ? 'оң' : 'сол') + ' жағында, екінші жартысын енді қарамаймыз.'); });
      const halves = []; let lo = 1, hi = N; for (;;) { const mid = Math.floor((lo + hi) / 2); halves.push([lo, hi, mid]); if (mid === target) break; if (mid < target) lo = mid + 1; else hi = mid - 1; }
      root.append(h('p', { class: 'sq-ask' }, '1000 тауардың ішінен ', h('b', {}, '742-орындағы'), ' атауды іздейміз'), view, why, st.bar); st.start(halves.length);
    },
    /* Ақша аудару: транзакциямен және онсыз */
    transfer(root) {
      const plans = [['Транзакциясыз', [[10000, 2000, 'Айданың 10000, Бектің 2000 теңгесі бар. 3000 аударамыз.', ''], [7000, 2000, 'Бірінші UPDATE орындалды: Айдадан 3000 алынды.', "UPDATE accounts SET balance = balance - 3000 WHERE name = 'Айда';"], [7000, 2000, 'Осы сәтте жарық өшті. Екінші UPDATE орындалмады, 3000 теңге жоғалды.', '']]], ['Транзакциямен', [[10000, 2000, 'Сол аударым, бірақ алдымен START TRANSACTION жаздық.', 'START TRANSACTION;'], [7000, 2000, 'Айдадан 3000 алынды. Бірақ бұл әзірге уақытша өзгеріс.', "UPDATE accounts SET balance = balance - 3000 WHERE name = 'Айда';"], [10000, 2000, 'Жарық өшті. COMMIT болмағандықтан, база өзгерісті өзі кері қайтарды. Ақша орнында.', '']]]]; let p = plans[0][1];
      const cards = h('div', { class: 'sq-cards' }), code = h('pre', { class: 'st-src' }), why = h('p', { class: 'st-why', 'aria-live': 'polite' });
      const st = stepper(k => { const [a, b, t, c] = p[k]; cards.replaceChildren(...[['Айда', a], ['Бек', b], ['Барлығы', a + b]].map(([n, v], i) => h('div', { class: i === 2 && v !== 12000 ? 'lost' : '' }, h('small', {}, n), h('b', {}, v + ' ₸')))); code.hidden = !c; code.innerHTML = V.highlight(c); why.textContent = t; });
      const pick = choose(plans.map(x => x[0]), i => { p = plans[i][1]; st.start(p.length); }, 'Жағдайды таңда'); root.append(pick.bar, cards, code, why, st.bar); pick.pick(0);
    },
    /* XAMPP басқару терезесінің үлгісі */
    xampp(root) {
      const on = { Apache: false, MySQL: false }, port = { Apache: '80, 443', MySQL: '3306' }, body = h('tbody'), why = h('p', { class: 'st-why', 'aria-live': 'polite' });
      const paint = () => { body.replaceChildren(...['Apache', 'MySQL'].map(n => h('tr', { class: on[n] ? 'up' : '' }, h('td', {}, n), h('td', {}, on[n] ? port[n] : ''), h('td', {}, h('button', { type: 'button', onclick: () => { on[n] = !on[n]; paint(); } }, on[n] ? 'Stop' : 'Start')), h('td', {}, h('button', { type: 'button', disabled: !on[n] }, 'Admin'))))); const c = on.Apache + on.MySQL; why.textContent = c === 2 ? 'Екеуі де жасыл: база да, phpMyAdmin де дайын. Енді MySQL тұсындағы Admin батырмасы phpMyAdmin ашады.' : c === 0 ? 'Екі Start батырмасын бас.' : on.MySQL ? 'База қосылды. phpMyAdmin — веб-бет, сондықтан Apache те керек.' : 'Apache қосылды. Енді базаның өзін, MySQL-ді қос.'; };
      root.append(h('div', { class: 'sq-panel' }, h('p', {}, 'XAMPP Control Panel'), h('table', {}, h('thead', {}, h('tr', {}, ['Module', 'Port(s)', 'Actions', ''].map(x => h('th', {}, x)))), body)), why); paint();
    }
  };
  document.querySelectorAll('[data-sq]').forEach(root => { const data = root.querySelector('script'); root.replaceChildren(); demos[root.dataset.sq](root, data ? JSON.parse(data.textContent) : null); });
})();
