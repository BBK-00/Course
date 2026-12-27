/* «Жасанды интеллект» курсы: қозғалатын модельдер және есептерді тексеру.
   Модельдердің есебі нағыз: регрессия, kNN, шешім ағашы, K-means, Q-оқыту осы жерде орындалады. */
(function (root) {
  'use strict';

  /* ---------- есептеу бөлігі (test/ai-course.test.mjs те қолданады) ---------- */
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ols = pts => { const mx = mean(pts.map(p => p[0])), my = mean(pts.map(p => p[1])); const k = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0); return { k, b: my - k * mx }; };
  const mse = (pts, k, b) => mean(pts.map(([x, y]) => (y - k * x - b) ** 2));
  const gini = labels => 1 - [...new Set(labels)].reduce((s, c) => s + (labels.filter(x => x === c).length / labels.length) ** 2, 0);
  const knn = (pts, q, k) => { const near = pts.map(p => ({ p, d: dist(p, q) })).sort((a, b) => a.d - b.d).slice(0, k), ones = near.filter(n => n.p[2]).length; return { near, ones, zeros: k - ones, cls: ones * 2 > k ? 1 : 0 }; };
  function cart(pts, depth) {
    const ones = pts.filter(p => p[2]).length, leaf = { cls: ones * 2 > pts.length ? 1 : 0, n: pts.length };
    if (!depth || !ones || ones === pts.length) return leaf;
    let best = null;
    for (const a of [0, 1]) { const vs = [...new Set(pts.map(p => p[a]))].sort((x, y) => x - y); for (let i = 1; i < vs.length; i++) { const t = (vs[i - 1] + vs[i]) / 2, L = pts.filter(p => p[a] < t), R = pts.filter(p => p[a] >= t), g = (L.length * gini(L.map(p => p[2])) + R.length * gini(R.map(p => p[2]))) / pts.length; if (!best || g < best.g - 1e-9) best = { g, a, t, L, R }; } }
    return best ? { a: best.a, t: best.t, L: cart(best.L, depth - 1), R: cart(best.R, depth - 1) } : leaf;
  }
  const treeClass = (t, p) => t.a === undefined ? t.cls : treeClass(p[t.a] < t.t ? t.L : t.R, p);
  const nearest = (p, cs) => cs.reduce((m, c, i) => dist(p, c) < dist(p, cs[m]) ? i : m, 0);
  const sse = (pts, cs) => pts.reduce((s, p) => s + dist(p, cs[nearest(p, cs)]) ** 2, 0);
  const moved = (pts, own, cs) => cs.map((c, i) => { const g = pts.filter((_, j) => own[j] === i); return g.length ? [mean(g.map(p => p[0])), mean(g.map(p => p[1]))] : c; });
  function kmeans(pts, cs) { for (let n = 0; n < 60; n++) { const own = pts.map(p => nearest(p, cs)), next = moved(pts, own, cs); if (next.every((c, i) => dist(c, cs[i]) < 1e-9)) break; cs = next; } return cs; }
  const startCenters = (pts, k, r) => { const pool = [...pts], out = []; while (out.length < k) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0].slice(0, 2)); return out; };
  /* Көпмүше: Лежандр базисі, ең кіші квадраттар */
  const legendre = (x, n) => { const p = [1, x]; for (let i = 2; i <= n; i++) p.push(((2 * i - 1) * x * p[i - 1] - (i - 1) * p[i - 2]) / i); return p.slice(0, n + 1); };
  function polyfit(pts, n) {
    const X = pts.map(p => legendre(p[0] / 5 - 1, n)), m = n + 1, A = Array.from({ length: m }, (_, i) => [...Array.from({ length: m }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0)), X.reduce((s, r, k) => s + r[i] * pts[k][1], 0)]);
    for (let i = 0; i < m; i++) { let p = i; for (let r = i + 1; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for (let r = 0; r < m; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c <= m; c++) A[r][c] -= f * A[i][c]; } }
    const w = A.map((r, i) => r[m] / r[i]);
    return x => legendre(x / 5 - 1, n).reduce((s, v, i) => s + v * w[i], 0);
  }
  const metrics = (items, t) => { const c = (y, p) => items.filter(([v, real]) => real === y && (v >= t) === p).length, TP = c(1, true), FN = c(1, false), FP = c(0, true), TN = c(0, false), pr = TP + FP ? TP / (TP + FP) : null, re = TP / (TP + FN); return { TP, FN, FP, TN, acc: (TP + TN) / items.length, pr, re, f1: pr === null || pr + re === 0 ? 0 : 2 * pr * re / (pr + re) }; };

  const DATA = {
    hours: [[1, 50], [2, 55], [3, 65], [4, 70], [5, 80]],
    films: [[7.5, 1.5, 1], [8.6, 2.6, 1], [6.6, 2.9, 1], [9, 1, 1], [7.2, 4, 1], [5.6, 1.6, 1], [8.2, 4.4, 1], [6.1, 4.6, 1], [1.4, 7.6, 0], [2.6, 8.8, 0], [3.2, 7, 0], [1, 9.1, 0], [2.2, 6, 0], [4.2, 8.4, 0], [3.6, 5.3, 0], [5.3, 6.6, 0]],
    mail: [[.03, 0], [.07, 0], [.11, 0], [.16, 0], [.2, 0], [.26, 0], [.31, 0], [.37, 1], [.42, 0], [.46, 0], [.53, 1], [.58, 0], [.63, 1], [.67, 1], [.72, 0], [.78, 1], [.83, 1], [.89, 1], [.93, 1], [.97, 1]],
    curveTrain: [[.4, 2.6], [1.5, 5.1], [2.6, 5.6], [3.7, 7.7], [4.8, 7.2], [5.9, 7.9], [7, 6.2], [8.2, 5.6], [9.5, 2.3]],
    curveTest: [[1, 3.7], [2.1, 5.7], [3.1, 6.9], [4.2, 7.3], [5.3, 7.9], [6.4, 7.1], [7.6, 5.7], [8.8, 3.9]]
  };
  const blobs = (seed, centers, n, spread) => { const r = rng(seed), g = () => (r() + r() + r() - 1.5) * spread; return centers.flatMap(c => Array.from({ length: n }, () => [Math.min(9.7, Math.max(.3, c[0] + g())), Math.min(9.7, Math.max(.3, c[1] + g()))])); };
  DATA.shop = blobs(11, [[2.2, 2.4], [7.6, 3], [4.8, 7.8]], 11, 1.9);
  { const r = rng(21), make = n => Array.from({ length: n }, () => { const x = .3 + r() * 9.4, y = .3 + r() * 9.4, inside = x > 4.6 && y > 3.6 ? 1 : 0; return [x, y, r() < .13 ? 1 - inside : inside]; }); DATA.treeTrain = make(46); DATA.treeTest = make(200); }
  root.AiMath = { rng, mean, dist, ols, mse, gini, knn, cart, treeClass, nearest, sse, moved, kmeans, startCenters, polyfit, metrics, DATA };
  if (typeof document === 'undefined') return;

  /* ---------- көмекші ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const fill = (node, attrs, kids) => {
    for (const [k, v] of Object.entries(attrs || {})) { if (k === 'html') node.innerHTML = v; else if (k.startsWith('on')) node.addEventListener(k.slice(2), v); else if (v === true) node.setAttribute(k, ''); else if (v !== false && v != null) node.setAttribute(k, v); }
    node.append(...kids.flat(Infinity).filter(k => k != null)); return node;
  };
  const h = (tag, attrs, ...kids) => fill(document.createElement(tag), attrs, kids);
  const s = (tag, attrs, ...kids) => fill(document.createElementNS(NS, tag), attrs, kids);
  const btn = (label, click, primary) => h('button', { type: 'button', class: 'btn' + (primary ? ' primary' : ''), onclick: click }, label);
  const num = (x, n = 2) => String(Number(x.toFixed(n))).replace('.', ',').replace('-', '−');
  const pct = x => Math.round(x * 100) + '%';
  const why = () => h('p', { class: 'st-why', 'aria-live': 'polite' });
  const COLORS = ['#008578', '#d98200', '#0a62b8', '#b0438a', '#6a3fc0'], PALE = ['#cdeae5', '#fde6bd', '#cfe2f6', '#f3d5e7', '#dfd5f5'];
  function choose(items, onpick, label) {
    const buttons = items.map((name, i) => h('button', { type: 'button', class: 'st-pick', 'aria-pressed': 'false', onclick: () => pick(i) }, name));
    const pick = i => { buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); onpick(i); };
    return { bar: h('div', { class: 'st-picks', role: 'group', 'aria-label': label }, buttons), pick };
  }
  function stepper(total, paint) {
    let k = 0; const back = btn('Артқа', () => go(k - 1)), next = btn('Келесі қадам', () => go(k + 1), true), count = h('span', { class: 'st-count' });
    const go = i => { k = Math.max(0, Math.min(total - 1, i)); back.disabled = k === 0; next.disabled = k === total - 1; count.textContent = (k + 1) + ' / ' + total; paint(k); };
    return { bar: h('div', { class: 'st-steps' }, back, next, count), go };
  }
  function slider(label, min, max, step, value, on, show = v => num(v)) {
    const out = h('b', {}, show(value)), input = h('input', { type: 'range', min, max, step, value, 'aria-label': label });
    input.addEventListener('input', () => { out.textContent = show(+input.value); on(+input.value); });
    return { node: h('label', { class: 'st-field lx-range ai-slider' }, h('span', {}, label + ': ', out), input), set: v => { input.value = v; out.textContent = show(+v); }, get: () => +input.value };
  }
  /* Координаталық жазықтық */
  function plane({ x = [0, 10], y = [0, 10], xl = '', yl = '', ticksX = [0, 2, 4, 6, 8, 10], ticksY = ticksX, w = 440, H = 340, label }) {
    const L = 44, B = 46, T = 12, R = 12, X = v => L + (v - x[0]) / (x[1] - x[0]) * (w - L - R), Y = v => H - B - (v - y[0]) / (y[1] - y[0]) * (H - T - B);
    const area = s('g'), layer = s('g'), svg = s('svg', { viewBox: `0 0 ${w} ${H}`, class: 'ai-plane', role: 'img', 'aria-label': label || (yl + ', ' + xl) },
      s('rect', { x: L, y: T, width: w - L - R, height: H - T - B, class: 'bg' }), area,
      ticksX.map(t => [s('line', { x1: X(t), x2: X(t), y1: T, y2: H - B, class: 'grid' }), s('text', { x: X(t), y: H - B + 17, 'text-anchor': 'middle' }, String(t))]),
      ticksY.map(t => [s('line', { x1: L, x2: w - R, y1: Y(t), y2: Y(t), class: 'grid' }), s('text', { x: L - 7, y: Y(t) + 5, 'text-anchor': 'end' }, String(t))]),
      s('text', { x: (L + w - R) / 2, y: H - 7, 'text-anchor': 'middle', class: 'name' }, xl), s('text', { transform: `translate(13 ${(T + H - B) / 2}) rotate(-90)`, 'text-anchor': 'middle', class: 'name' }, yl), layer);
    const at = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * w, py = (e.clientY - r.top) / r.height * H, c = (v, [a, b]) => Math.min(b, Math.max(a, v)); return [c(x[0] + (px - L) / (w - L - R) * (x[1] - x[0]), x), c(y[0] + (H - B - py) / (H - T - B) * (y[1] - y[0]), y)]; };
    return { svg, area, layer, X, Y, at, clip: v => Math.min(y[1], Math.max(y[0], v)) };
  }
  /* Сынып түспен де, пішінмен де ажыратылады: дөңгелек пен шаршы */
  const mark = (P, p, cls, extra = '') => cls ? s('rect', { x: -6, y: -6, width: 12, height: 12, rx: 2, class: 'pt c1 ' + extra, style: `transform:translate(${P.X(p[0])}px,${P.Y(p[1])}px)` }) : s('circle', { r: 6.5, class: 'pt c0 ' + extra, style: `transform:translate(${P.X(p[0])}px,${P.Y(p[1])}px)` });
  const legend = items => h('p', { class: 'ai-legend' }, items.map(([cls, text]) => h('span', {}, h('i', { class: cls }), text)));
  const tableEl = (head, rows, cellClass = () => '', rowClass = () => '') => h('div', { class: 'sq-scroll' }, h('table', { class: 'sq-table big' }, h('thead', {}, h('tr', {}, head.map(x => h('th', {}, x)))), h('tbody', {}, rows.map((r, i) => h('tr', { class: rowClass(i) }, r.map((v, j) => h('td', { class: cellClass(i, j) }, String(v))))))));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const demos = {
    /* 1: шеңберлер бірінің ішінде бірі */
    nested(box) {
      const items = [['Жасанды интеллект', 'Адамның ойлауын қажет ететін міндетті орындайтын жүйелердің бәрі. Шахмат бағдарламасы да, навигатор да осында.', 200, 150, 190, 140], ['Машиналық оқыту', 'Ережені адам жазбайды, бағдарлама оны деректен өзі табады. Мысалы, хаттың спам екенін мыңдаған хаттан үйренеді.', 200, 176, 148, 108], ['Терең оқыту', 'Машиналық оқытудың көп қабатты нейрондық желілерге сүйенген бөлігі. Суретті, дауысты жақсы таниды.', 200, 202, 104, 76], ['Генеративті ЖИ', 'Жаңа мәтін, сурет, дыбыс жасайды. ChatGPT осы топқа жатады.', 200, 228, 62, 42]];
      const text = why(), rings = items.map(([name, , cx, cy, rx, ry], i) => s('ellipse', { cx, cy, rx, ry, class: 'ring r' + i, onclick: () => pick.pick(i) }));
      const labels = [[44, 'Жасанды интеллект'], [98, 'Машиналық оқыту'], [152, 'Терең оқыту'], [233, 'Генеративті']].map(([y, t]) => s('text', { x: 200, y, 'text-anchor': 'middle', class: 'ringname' }, t));
      const pick = choose(items.map(i => i[0]), i => { rings.forEach((r, k) => r.classList.toggle('on', k === i)); text.replaceChildren(h('b', {}, items[i][0] + '. '), items[i][1]); }, 'Ұғымды таңда');
      box.append(pick.bar, s('svg', { viewBox: '0 0 400 296', class: 'ai-rings', role: 'img', 'aria-label': 'Генеративті ЖИ терең оқытудың, ол машиналық оқытудың, ол жасанды интеллекттің ішінде' }, rings, labels), text); pick.pick(0);
    },
    /* 1: ереже мен үйретілген модель бір хатты қалай тексереді */
    rules(box) {
      const W = { ұтыс: 2, сілтемені: 2, жеңімпаз: 2, картаңызды: 3, тез: 1, сабақта: -3, келесің: -2 };
      const mails = [['Ұтыс, сілтеме', 'Сіз ұтыс ұттыңыз, сілтемені басыңыз', 1], ['Жеңімпаз, карта', 'Сіз жеңімпаз атандыңыз, тез картаңызды жіберіңіз', 1], ['Сабақтағы ұтыс', 'Ұтыс ойыны сабақта өтеді, келесің бе', 0], ['Кездесу', 'Ертең сабақта кездесеміз', 0]];
      const mail = h('p', { class: 'ai-mail' }), a = h('div', { class: 'ai-side' }), b = h('div', { class: 'ai-side' }), text = why();
      const verdict = (spam, real) => h('p', { class: 'ai-verdict ' + (spam === real ? 'yes' : 'no') }, (spam ? 'Спам' : 'Кәдімгі хат') + (spam === real ? ' · дұрыс' : ' · қателесті'));
      const pick = choose(mails.map(m => m[0]), i => {
        const [, msg, real] = mails[i], words = msg.toLocaleLowerCase('kk').split(/[\s,]+/), hit = words.filter(w => W[w]), sum = hit.reduce((x, w) => x + W[w], 0), rule = words.includes('ұтыс') ? 1 : 0, learnt = sum >= 3 ? 1 : 0;
        mail.replaceChildren(...msg.split(/(\s+)/).map(w => W[w.toLocaleLowerCase('kk').replace(',', '')] ? h('mark', {}, w) : w));
        a.replaceChildren(h('h4', {}, 'Адам жазған ереже'), h('p', {}, '«ұтыс» сөзі бар болса, спам.'), h('p', {}, 'Бұл хатта ол сөз ', h('b', {}, rule ? 'бар' : 'жоқ'), '.'), verdict(rule, real));
        b.replaceChildren(h('h4', {}, 'Деректен үйренген модель'), h('p', {}, 'Әр сөздің салмағы бар. Қосындысы 3-ке жетсе, спам.'), h('p', { class: 'ai-sum' }, hit.map((w, k) => (k ? ' + ' : '') + '(' + num(W[w]) + ')').join('') + ' = ', h('b', {}, num(sum))), verdict(learnt, real));
        text.textContent = rule === real ? 'Екеуі де дұрыс жауап берді.' : 'Бір ғана ереже алданып қалды, ал модель хаттағы барлық сөзді ескерді.';
      }, 'Хатты таңда');
      box.append(pick.bar, mail, h('div', { class: 'ai-two' }, a, b), text); pick.pick(0);
    },
    /* 1: қабылдау → шешу → әрекет */
    agent(box) {
      const C = 5, R = 3, dirt0 = [[2, 0], [4, 1], [1, 2]], steps = []; let pos = [0, 0], dirt = dirt0.map(d => [...d]);
      const near = () => dirt.reduce((m, d) => !m || Math.abs(d[0] - pos[0]) + Math.abs(d[1] - pos[1]) < Math.abs(m[0] - pos[0]) + Math.abs(m[1] - pos[1]) ? d : m, null);
      const snap = (phase, text, aim) => steps.push({ phase, text, pos: [...pos], dirt: dirt.map(d => d.join()), aim });
      while (dirt.length) {
        const t = near(), n = Math.abs(t[0] - pos[0]) + Math.abs(t[1] - pos[1]);
        snap(0, 'Датчик бөлмені қарады: ' + dirt.length + ' жерде шаң бар.', null);
        snap(1, 'Ең жақын шаң ' + n + ' ұяшық жерде. Сол жаққа баруды шешті.', t.join());
        pos = [...t]; dirt = dirt.filter(d => d !== t);
        snap(2, 'Сол ұяшыққа барып, шаңды сорып алды.', null);
      }
      snap(0, 'Датчик шаң таппады. Мақсат орындалды, робот тоқтайды.', null);
      const names = ['Қабылдау', 'Шешім қабылдау', 'Әрекет ету'], tabs = names.map(n => h('span', {}, n)), text = why();
      const cells = []; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) cells.push(s('rect', { x: x * 80 + 4, y: y * 80 + 4, width: 72, height: 72, rx: 10, class: 'tile', 'data-c': x + ',' + y }));
      const dust = dirt0.map(d => s('g', { class: 'dust', transform: `translate(${d[0] * 80 + 40} ${d[1] * 80 + 40})` }, [[-12, 6], [4, -9], [13, 9], [-3, 14], [-14, -8]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 5 }))));
      const bot = s('g', { class: 'bot' }, s('circle', { r: 26 }), s('circle', { r: 26, class: 'rim' }), s('circle', { cx: -9, cy: -4, r: 4, class: 'eye' }), s('circle', { cx: 9, cy: -4, r: 4, class: 'eye' }), s('path', { d: 'M-8 8q8 7 16 0', class: 'smile' }));
      const st = stepper(steps.length, k => { const x = steps[k]; tabs.forEach((t, i) => t.classList.toggle('now', i === x.phase)); bot.style.transform = `translate(${x.pos[0] * 80 + 40}px,${x.pos[1] * 80 + 40}px)`; dust.forEach((d, i) => d.classList.toggle('gone', !x.dirt.includes(dirt0[i].join()))); cells.forEach(c => c.classList.toggle('aim', c.dataset.c === x.aim)); text.textContent = x.text; });
      box.append(h('div', { class: 'ai-phases' }, tabs), s('svg', { viewBox: '0 0 400 240', class: 'ai-room', role: 'img', 'aria-label': 'Бөлмені тазалап жүрген робот' }, cells, dust, bot), text, st.bar); st.go(0);
    },
    /* 2: уақыт сызығы */
    timeline(box, d) {
      const items = d.items, N = items.length, text = h('div', { class: 'ai-event', 'aria-live': 'polite' }), W = 760, X = i => 36 + i * (W - 72) / (N - 1), Y = v => 150 - v * 120;
      const path = items.map((e, i) => { if (!i) return `M${X(0)} ${Y(e[3])}`; const m = (X(i - 1) + X(i)) / 2; return `C${m} ${Y(items[i - 1][3])} ${m} ${Y(e[3])} ${X(i)} ${Y(e[3])}`; }).join('');
      const dots = items.map((e, i) => s('g', { class: 'ev', onclick: () => st.go(i) }, s('circle', { cx: X(i), cy: Y(e[3]), r: 9 }), s('text', { x: X(i), y: 186, 'text-anchor': 'middle' }, e[0])));
      const st = stepper(N, k => { dots.forEach((g, i) => { g.classList.toggle('on', i === k); g.classList.toggle('past', i < k); }); text.replaceChildren(h('b', {}, items[k][0]), h('div', {}, h('h4', {}, items[k][1]), h('p', {}, items[k][2]))); const wrap = svg.parentNode; wrap.scrollTo?.({ left: X(k) / W * wrap.scrollWidth - wrap.clientWidth / 2, behavior: calm ? 'instant' : 'smooth' }); });
      const svg = s('svg', { viewBox: `0 0 ${W} 200`, class: 'ai-time', role: 'img', 'aria-label': 'ЖИ-ге қызығушылықтың өсуі мен бәсеңдеуі' }, s('path', { d: path + `L${X(N - 1)} 160L${X(0)} 160Z`, class: 'fill' }), s('path', { d: path, class: 'line' }), dots);
      box.append(h('div', { class: 'ai-wide' }, svg), h('p', { class: 'ai-cap' }, 'Сызықтың биіктігі сол кездегі қызығушылықты шартты түрде көрсетеді.'), text, st.bar); st.go(0);
    },
    /* 2: Тьюринг тесті */
    turing(box) {
      const qs = [['Бүгін не жедің?', 'Таңертең бауырсақпен шай іштім, түсте әлі ештеңе жеген жоқпын.', 'Тамақтану — адам денсаулығының маңызды бөлігі. Теңгерімді тамақтану керек.', 1, 'Екінші жауап дұрыс сөйлем, бірақ сұраққа жауап бермейді.'], ['3487 × 926 нешеге тең?', '3 228 962', 'Ой, калькуляторсыз айта алмаймын.', 0, 'Тым жылдам әрі дәл жауап машинаны әшкерелейді. Тьюринг машина әдейі қателесуі мүмкін деп ескерткен.'], ['Қысты несімен жақсы көресің?', 'Тауға шығып, шана тебеміз. Қолым тоңса да, қайтқым келмейді.', 'Маған қыста қардың сықырлағаны ұнайды, сосын үйге келіп ыстық шай ішу.', 1, 'Екеуі де табиғи. Қазіргі тілдік модельдер осылай жаза алады, сондықтан екі жауапты ажырату қиын.']];
      let at = 0; const ask = h('p', { class: 'ai-mail' }), text = why(), a = h('button', { type: 'button', class: 'ai-answer', onclick: () => judge(0) }), b = h('button', { type: 'button', class: 'ai-answer', onclick: () => judge(1) }), next = btn('Келесі сұрақ', () => { at = (at + 1) % qs.length; show(); }, true);
      const judge = i => { const q = qs[at], right = i === q[3]; [a, b].forEach((x, k) => { x.classList.toggle('machine', k === q[3]); x.disabled = true; }); text.textContent = (right ? 'Таптың! ' : 'Алдандың. ') + q[4]; next.hidden = false; };
      const show = () => { const q = qs[at]; ask.replaceChildren(h('b', {}, 'Төреші: '), q[0]); a.replaceChildren(h('small', {}, 'А бөлмесі'), q[1]); b.replaceChildren(h('small', {}, 'Ә бөлмесі'), q[2]); [a, b].forEach(x => { x.classList.remove('machine'); x.disabled = false; }); text.textContent = 'Қай бөлмеде машина отыр? Сол жауапты бас.'; next.hidden = true; };
      box.append(ask, h('div', { class: 'ai-two' }, a, b), text, h('div', { class: 'st-steps' }, next)); show();
    },
    /* 2: ELIZA тәрізді бағдарлама: ереже ғана, түсіну жоқ */
    eliza(box) {
      const R = [[/сәлем|салем/, '«сәлем» сөзі бар', 'Сәлеметсіз бе! Сізді не мазалайды?'], [/шарша/, '«шарша» бөлігі бар', 'Қашаннан бері шаршап жүрсіз?'], [/емтихан|сабақ|тест/, '«сабақ», «тест» немесе «емтихан» бар', 'Оқу сізді қатты толқыта ма?'], [/(^|\s)(анам|әкем|ағам|әпкем|інім|досым)/, 'жақын адам аталды', 'Ол адам туралы көбірек айтыңызшы.'], [/керек/, '«керек» сөзі бар', 'Ол сізге не үшін керек?'], [/\?\s*$/, 'сұрақ белгісімен аяқталды', 'Неге бұлай сұрап отырсыз?']];
      const log = h('div', { class: 'ai-chat', role: 'log' }), input = h('input', { type: 'text', maxlength: 90, placeholder: 'Хабарың', 'aria-label': 'Хабарың', autocomplete: 'off' }), rule = why();
      const say = t => { if (!t.trim()) return; const m = R.find(r => r[0].test(t.toLocaleLowerCase('kk'))); log.append(h('p', { class: 'me' }, t), h('p', { class: 'it' }, m ? m[2] : 'Түсінікті. Жалғастыра беріңіз.')); while (log.children.length > 6) log.firstChild.remove(); rule.replaceChildren(h('b', {}, 'Іске қосылған ереже: '), (m ? m[1] : 'ешбір ереже сай келмеді, дайын сөйлем айтылды') + '.'); input.value = ''; };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') say(input.value); });
      box.append(h('div', { class: 'st-picks' }, ['Сәлем!', 'Ертең емтихан бар', 'Мен шаршадым', 'Көк піл тестті ұшып жеді'].map(t => h('button', { type: 'button', class: 'st-pick', onclick: () => say(t) }, t))), log, h('div', { class: 'ai-send' }, input, btn('Жіберу', () => say(input.value), true)), rule); say('Сәлем!');
    },
    /* 3: дерек кестесінің бөліктері */
    dataset(box) {
      const parts = [['Үлгі', 'Бір жол — бір үлгі. Мұнда бір жеміс туралы мәлімет.', (r, c) => r === 1], ['Белгі', 'Салмағы, ұзындығы, түсі — белгілер. Модель шешімді осыларға қарап қабылдайды.', (r, c) => c < 3], ['Жауап', 'Соңғы бағанда дұрыс жауап тұр. Мұғаліммен оқыту үшін ол міндетті.', (r, c) => c === 3 && r < 4], ['Жаңа үлгі', 'Белгілері белгілі, жауабы белгісіз. Үйренген модель осы сұрақ белгісінің орнын толтырады.', r => r === 4]];
      const rows = [['150 г', '7 см', 'қызыл', 'алма'], ['120 г', '19 см', 'сары', 'банан'], ['170 г', '8 см', 'жасыл', 'алма'], ['130 г', '20 см', 'сары', 'банан'], ['125 г', '18 см', 'сары', '?']], view = h('div'), text = why();
      const pick = choose(parts.map(p => p[0]), i => { view.replaceChildren(tableEl(['Салмағы', 'Ұзындығы', 'Түсі', 'Жемісі'], rows, (r, c) => parts[i][2](r, c) ? 'on' : '')); text.textContent = parts[i][1]; }, 'Бөлігін таңда');
      box.append(pick.bar, view, text); pick.pick(0);
    },
    /* 3: мұғаліммен және мұғалімсіз оқыту */
    kinds(box) {
      const A = blobs(5, [[2.7, 7]], 9, 1.7), B = blobs(8, [[7.2, 3]], 9, 1.7), all = [...A.map(p => [...p, 0]), ...B.map(p => [...p, 1])], q = [6.2, 4.6];
      const P = plane({ xl: '1-белгі', yl: '2-белгі', label: 'Нүктелердің екі тобы' }), text = why(); let mode = 0;
      const T = [['Әр нүктенің жауабы белгілі: бірі дөңгелек, бірі шаршы. Мұғалім дұрыс жауапты алдын ала берді.', 'Модель екі сыныптың арасын бөлетін шекараны тапты.', 'Жаңа нүкте шекараның шаршылар жағына түсті. Модель оған «шаршы» деген жауап берді.'], ['Барлық нүкте бірдей сұр. Ешкім модельге жауап айтқан жоқ.', 'Модель бір-біріне жақын нүктелерді жинап, екі топ тапты.', 'Топтарға ат қоятын — адам. Модель тек «мыналар бір-біріне ұқсас» дей алады.']];
      const st = stepper(3, k => {
        P.area.replaceChildren(); P.layer.replaceChildren();
        if (!mode && k) P.layer.append(s('line', { x1: P.X(1.3), y1: P.Y(1.5), x2: P.X(8.8), y2: P.Y(9), class: 'border draw' }));
        if (mode && k) [[A, 0], [B, 1]].forEach(([g, i]) => P.area.append(s('circle', { cx: P.X(mean(g.map(p => p[0]))), cy: P.Y(mean(g.map(p => p[1]))), r: 82, class: 'group g' + i })));
        all.forEach(p => P.layer.append(mode ? s('circle', { r: 6.5, class: 'pt ' + (k ? 'c' + p[2] : 'grey'), style: `transform:translate(${P.X(p[0])}px,${P.Y(p[1])}px)` }) : mark(P, p, p[2])));
        if (!mode && k === 2) P.layer.append(mark(P, q, 1, 'big pop'));
        if (mode && k === 2) [[A, '1-топ'], [B, '2-топ']].forEach(([g, t]) => P.layer.append(s('text', { x: P.X(mean(g.map(p => p[0]))), y: P.Y(mean(g.map(p => p[1]))) - 62, 'text-anchor': 'middle', class: 'tag' }, t)));
        text.textContent = T[mode][k];
      });
      const pick = choose(['Мұғаліммен оқыту', 'Мұғалімсіз оқыту'], i => { mode = i; st.go(0); }, 'Оқыту түрі');
      box.append(pick.bar, P.svg, text, st.bar); pick.pick(0);
    },
    /* 3: күшейтіп оқыту, нағыз Q-оқыту */
    maze(box) {
      const C = 5, R = 4, walls = ['1,1', '3,1', '1,2'], pit = '3,2', goal = '4,3', moves = [[0, -1, '↑'], [1, 0, '→'], [0, 1, '↓'], [-1, 0, '←']]; let Q, r, n, timer = null;
      const text = why(), cells = {}, bot = s('g', { class: 'bot small' }, s('circle', { r: 17 }), s('circle', { cx: -6, cy: -3, r: 3, class: 'eye' }), s('circle', { cx: 6, cy: -3, r: 3, class: 'eye' }), s('path', { d: 'M-5 6q5 4 10 0', class: 'smile' }));
      const place = p => { bot.style.transform = `translate(${p[0] * 72 + 36}px,${p[1] * 72 + 36}px)`; };
      const go = (p, a) => { const t = [p[0] + moves[a][0], p[1] + moves[a][1]]; return t[0] < 0 || t[1] < 0 || t[0] >= C || t[1] >= R || walls.includes(t.join()) ? p : t; };
      const best = k => Q[k].indexOf(Math.max(...Q[k]));
      const episode = () => { let p = [0, 0]; for (let i = 0; i < 60; i++) { const k = p.join(), a = r() < .25 ? Math.floor(r() * 4) : best(k), t = go(p, a), tk = t.join(), rew = tk === goal ? 10 : tk === pit ? -10 : -.2, end = tk === goal || tk === pit; Q[k][a] += .5 * (rew + (end ? 0 : .9 * Math.max(...Q[tk])) - Q[k][a]); p = t; if (end) break; } n++; };
      const route = () => { let p = [0, 0]; const out = [p]; for (let i = 0; i < 14; i++) { const k = p.join(); if (k === goal || k === pit) break; p = go(p, best(k)); out.push(p); } return out; };
      const paint = () => { for (const k in cells) { const [rect, t] = cells[k]; if (walls.includes(k) || k === pit || k === goal) continue; const m = Math.max(...Q[k]), known = Q[k].some(v => v); t.textContent = known ? moves[best(k)][2] : '·'; rect.style.fill = known ? `rgba(0,133,120,${Math.max(.04, Math.min(.55, m / 14))})` : '#fff'; } };
      const train = c => { clearInterval(timer); for (let i = 0; i < c; i++) episode(); paint(); place([0, 0]); const ok = route().at(-1).join() === goal; text.textContent = n + ' талпыныс жасалды. ' + (ok ? 'Робот мақсатқа апаратын жолды тапты. «Жолын көру» батырмасын бас.' : 'Робот әлі адасып жүр, тағы үйрету керек.'); };
      const reset = () => { clearInterval(timer); r = rng(4); n = 0; Q = {}; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) Q[x + ',' + y] = [0, 0, 0, 0]; paint(); place([0, 0]); text.textContent = 'Робот ештеңе білмейді. Мақсатқа жетсе +10, шұңқырға түссе −10, әр қадамға −0,2 ұпай алады.'; };
      const show = () => { clearInterval(timer); const way = route(); let i = 0; place(way[0]); timer = setInterval(() => { if (++i >= way.length) { clearInterval(timer); text.textContent = way.at(-1).join() === goal ? 'Мақсатқа ' + (way.length - 1) + ' қадамда жетті. Бұл жолды оған ешкім айтқан жоқ.' : way.at(-1).join() === pit ? 'Шұңқырға түсті. Тағы үйрету керек.' : 'Бір орында айналып қалды. Тағы үйрету керек.'; return; } place(way[i]); }, calm ? 60 : 420); };
      const svg = s('svg', { viewBox: '0 0 360 288', class: 'ai-room', role: 'img', 'aria-label': 'Лабиринттегі робот' });
      for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const k = x + ',' + y, rect = s('rect', { x: x * 72 + 3, y: y * 72 + 3, width: 66, height: 66, rx: 9, class: 'tile' + (walls.includes(k) ? ' wall' : k === pit ? ' pit' : k === goal ? ' goal' : '') }), t = s('text', { x: x * 72 + 36, y: y * 72 + 45, 'text-anchor': 'middle', class: 'arrow' }, k === pit ? '−10' : k === goal ? '+10' : ''); cells[k] = [rect, t]; svg.append(rect, t); }
      svg.append(bot);
      box.append(svg, text, h('div', { class: 'st-steps' }, btn('1 талпыныс', () => train(1)), btn('50 талпыныс', () => train(50), true), btn('Жолын көру', show), btn('Қайта бастау', reset))); reset();
    },
    /* 4: кестені тазалау */
    clean(box) {
      const S = [['Бастапқы кесте. Мұнда бес ақау бар, оларды өзің тауып көр.', [['Айдар', '172', '16', 'Алматы'], ['Дана', '165', '', 'Астана'], ['Ержан', '1,80', '17', 'Алматы'], ['Айдар', '172', '16', 'Алматы'], ['Сара', '168', '160', 'алматы']], []], ['Қайталанған жол өшірілді: Айдар екі рет жазылған еді.', null, [[3, -1]], 'cut'], ['Өлшем бірлігі ортақ болды: 1,80 метр → 180 см.', null, [[2, 1]], '180'], ['Жазылуы біріздендірілді: «алматы» → «Алматы». Әйтпесе бағдарлама оларды екі бөлек қала деп санайды.', null, [[3, 3]], 'Алматы'], ['Ауытқыған мән түзетілді: оқушы 160 жаста бола алмайды. Сауалнамадан қаралып, 16 деп жазылды.', null, [[3, 2]], '16'], ['Бос орын медианамен толтырылды: 16, 16, 17 сандарының ортасында 16 тұр.', null, [[1, 2]], '16']];
      const states = [S[0][1]]; for (const [, , [[r, c]], v] of S.slice(1)) { const t = states.at(-1).map(x => [...x]); if (v === 'cut') t.splice(r, 1); else t[r][c] = v; states.push(t); }
      const view = h('div'), text = why(), st = stepper(S.length, k => { const now = k && S[k][3] !== 'cut' ? S[k][2][0] : null, next = S[k + 1]?.[2][0]; view.replaceChildren(tableEl(['Аты', 'Бойы, см', 'Жасы', 'Қаласы'], states[k].map(r => r.map(v => v || '?')), (r, c) => now && r === now[0] && c === now[1] ? 'fixed' : k && next && r === next[0] && (next[1] < 0 || c === next[1]) ? 'flaw' : '')); text.textContent = S[k][0]; });
      box.append(view, text, st.bar); st.go(0);
    },
    /* 4: санатты санға айналдыру */
    onehot(box) {
      const names = ['қызыл', 'сары', 'жасыл'], fills = ['#c2372f', '#ffc93c', '#1e9e63'], out = h('div', { class: 'ai-bits' }), text = why();
      const pick = choose(names, i => { out.replaceChildren(...names.map((n, k) => h('div', { class: k === i ? 'on' : '' }, h('i', { style: 'background:' + fills[k] }), h('small', {}, n), h('b', {}, k === i ? '1' : '0')))); text.textContent = '«' + names[i] + '» сөзі үш санға айналды: ' + names.map((_, k) => k === i ? 1 : 0).join(', ') + '. Дәл бір бағанда 1 тұрады.'; }, 'Түсті таңда');
      box.append(pick.bar, out, text); pick.pick(0);
    },
    /* 4: қалыпқа келтіру */
    scale(box) {
      const P = [['Асан', 20, 200000], ['Дана', 60, 210000], ['Ерлан', 40, 500000]], view = h('div', { class: 'ai-bars' }), text = why();
      const row = (label, v, w, c) => h('div', {}, h('small', {}, label), h('span', {}, h('i', { style: `width:${Math.max(0, w * 100)}%;background:${c}` })), h('b', {}, v));
      const pick = choose(['Бастапқы сандар', 'Қалыпқа келтірілген'], i => {
        view.replaceChildren(...P.map(([n, a, m]) => { const x = (a - 20) / 40, y = (m - 200000) / 300000; return h('div', { class: 'ai-person' }, h('h4', {}, n), i ? [row('жасы', num(x), x, COLORS[0]), row('жалақысы', num(y), y, COLORS[1])] : [row('жасы', a, a / 500000, COLORS[0]), row('жалақысы', m.toLocaleString('ru-RU'), m / 500000, COLORS[1])]); }));
        const d = (p, q) => i ? Math.hypot((p[1] - q[1]) / 40, (p[2] - q[2]) / 300000) : Math.hypot(p[1] - q[1], p[2] - q[2]);
        text.textContent = i ? 'Екі белгі де 0 мен 1 аралығында. Асан мен Дананың қашықтығы ' + num(d(P[0], P[1])) + ': енді 40 жас айырма ескерілді.' : 'Жас жолағы көрінбейді, өйткені жалақы мыңдаған есе үлкен. Асан мен Дананың қашықтығы ' + Math.round(d(P[0], P[1])).toLocaleString('ru-RU') + ', ал бұл — тек жалақы айырмасы.';
      }, 'Көрініс');
      box.append(pick.bar, view, text); pick.pick(0);
    },
    /* 4: оқыту және тест жиыны */
    split(box) {
      let order = Array.from({ length: 20 }, (_, i) => i), seed = 1, share = 80; const cells = order.map(i => h('span', {}, String(i + 1))), text = why(), wrap = h('div', { class: 'ai-split' }, cells);
      const paint = () => { const n = Math.round(20 * share / 100); cells.forEach((c, i) => c.classList.toggle('test', order.indexOf(i) >= n)); text.textContent = 'Оқыту жиыны: ' + n + ' үлгі. Тест жиыны: ' + (20 - n) + ' үлгі. Модель тест үлгілерін оқу кезінде көрмейді.'; };
      const sl = slider('Оқыту үлесі', 50, 90, 5, 80, v => { share = v; paint(); }, v => v + '%');
      box.append(sl.node, wrap, legend([['k0', 'оқыту'], ['k1', 'тест']]), text, h('div', { class: 'st-steps' }, btn('Араластыру', () => { const r = rng(++seed); order = order.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); paint(); }, true))); paint();
    },
    /* 5: шек және қателіктер матрицасы */
    threshold(box) {
      const P = DATA.mail, W = 440, X = v => 16 + v * (W - 32), line = s('g', { class: 'cut' }, s('line', { y1: 8, y2: 104 })), zone = s('rect', { y: 8, height: 96, class: 'zone' }), marks = P.map(([v, real], i) => { const y = real ? 36 : 78; return real ? s('rect', { x: X(v) - 7, y: y - 7, width: 14, height: 14, rx: 2, class: 'pt c1' }) : s('circle', { cx: X(v), cy: y, r: 7.5, class: 'pt c0' }); });
      const cm = h('div', { class: 'ai-matrix' }), nums = h('div', { class: 'sq-cards ai-cards' }), text = why();
      const paint = t => {
        const m = metrics(P, t); line.style.transform = `translateX(${X(t)}px)`; zone.setAttribute('x', X(t)); zone.setAttribute('width', W - 8 - X(t));
        P.forEach(([v, real], i) => marks[i].classList.toggle('wrong', (v >= t) !== !!real));
        cm.replaceChildren(h('span'), h('b', {}, 'Модель: спам'), h('b', {}, 'Модель: кәдімгі'), h('b', {}, 'Шын мәні: спам'), cell('TP', m.TP, 'ok'), cell('FN', m.FN, 'bad'), h('b', {}, 'Шын мәні: кәдімгі'), cell('FP', m.FP, 'bad'), cell('TN', m.TN, 'ok'));
        nums.replaceChildren(...[['Дұрыстық', m.acc], ['Дәлдік', m.pr], ['Толықтық', m.re], ['F1', m.f1]].map(([n, v]) => h('div', {}, h('small', {}, n), h('b', {}, v === null ? '—' : num(v)))));
        text.textContent = t < .35 ? 'Шек төмен: спамның бәрі ұсталды, бірақ кәдімгі хаттар да спамға түсіп кетті.' : t > .7 ? 'Шек жоғары: кәдімгі хаттар аман, бірақ көп спам өтіп кетті.' : 'Екі түрлі қате де бар, бірақ екеуі де көп емес.';
      };
      const cell = (n, v, c) => h('div', { class: c }, h('strong', {}, String(v)), h('small', {}, n));
      const sl = slider('Спам деп санау шегі', .1, .9, .05, .5, paint);
      box.append(sl.node, s('svg', { viewBox: `0 0 ${W} 132`, class: 'ai-plane', role: 'img', 'aria-label': 'Хаттардың спам болу ықтималдығы' }, s('rect', { x: 8, y: 8, width: W - 16, height: 96, class: 'bg' }), zone, line, marks, s('text', { x: 10, y: 124 }, '0'), s('text', { x: W / 2, y: 124, 'text-anchor': 'middle', class: 'name' }, 'спам болу ықтималдығы'), s('text', { x: W - 10, y: 124, 'text-anchor': 'end' }, '1')), legend([['k1 sq', 'спам'], ['k0', 'кәдімгі хат'], ['kx', 'модель қателескен']]), cm, nums, text); paint(.5);
    },
    /* 5: жеткіліксіз және артық үйрену */
    fit(box) {
      const A = DATA.curveTrain, B = DATA.curveTest, P = plane({ xl: 'х', yl: 'у', label: 'Нүктелер және модель сызығы' }), text = why(), bars = h('div', { class: 'ai-bars' });
      const errs = Array.from({ length: 8 }, (_, i) => { const f = polyfit(A, i + 1); return [mean(A.map(p => (f(p[0]) - p[1]) ** 2)), mean(B.map(p => (f(p[0]) - p[1]) ** 2))]; }), bestAt = errs.reduce((m, e, i) => e[1] < errs[m][1] ? i : m, 0);
      const line = s('path', { class: 'model' }); P.layer.append(line, ...A.map(p => mark(P, p, 0)), ...B.map(p => mark(P, p, 1)));
      const paint = d => { const f = polyfit(A, d), pts = []; for (let x = 0; x <= 10; x += .1) pts.push([x, f(x)]); line.setAttribute('d', pts.map(([x, y], i) => (i ? 'L' : 'M') + P.X(x).toFixed(1) + ' ' + P.Y(P.clip(y)).toFixed(1)).join('')); const [a, b] = errs[d - 1], row = (l, v, c) => h('div', {}, h('small', {}, l), h('span', {}, h('i', { style: `width:${Math.min(100, v / errs[0][1] * 100)}%;background:${c}` })), h('b', {}, num(v))); bars.replaceChildren(h('div', { class: 'ai-person' }, row('оқыту қатесі', a, COLORS[0]), row('тест қатесі', b, COLORS[1]))); text.textContent = d === 1 ? 'Түзу сызық тым қарапайым, оқыту деректерінің өзіне сай келмейді. Бұл — жеткіліксіз үйрену.' : d - 1 === bestAt || b < errs[bestAt][1] * 2.5 ? 'Сызық жалпы заңдылықты ұстады: екі қате де аз.' : 'Оқыту қатесі азайды, ал тест қатесі өсті. Модель нүктелерді жаттап алған. Бұл — артық үйрену.'; };
      const sl = slider('Модельдің күрделілігі', 1, 8, 1, 1, paint, v => String(v));
      box.append(sl.node, P.svg, legend([['k0', 'оқыту деректері'], ['k1 sq', 'тест деректері']]), bars, text); paint(1);
    },
    /* 5: айқас тексеру */
    kfold(box) {
      const acc = [.8, .9, .7, .8, .8], rows = acc.map((a, i) => h('div', { class: 'ai-fold' }, h('small', {}, (i + 1) + '-айналым'), acc.map((_, k) => h('span', { class: k === i ? 'test' : '' }, k === i ? 'тест' : 'оқыту')), h('b', {}, num(a)))), text = why();
      const st = stepper(6, k => { rows.forEach((r, i) => { r.classList.toggle('wait', i > k); r.classList.toggle('now', i === k); }); text.textContent = k < 5 ? (k + 1) + '-бөлік тестке қалды, модель қалған төрт бөлікте үйренді. Дұрыстығы: ' + num(acc[k]) + '.' : 'Орташасы: (0,8 + 0,9 + 0,7 + 0,8 + 0,8) : 5 = ' + num(mean(acc)) + '. Әр үлгі бір рет тестте болды.'; });
      box.append(h('div', { class: 'ai-folds' }, rows), text, st.bar); st.go(0);
    },
    /* 6: түзуді қолмен келтіру */
    line(box) {
      const base = DATA.hours, odd = [5, 30]; let pts = base, k = 2, b = 55, raf = 0; const P = plane({ x: [0, 6], y: [20, 100], xl: 'дайындалған сағаты', yl: 'балл', ticksX: [0, 1, 2, 3, 4, 5, 6], ticksY: [20, 40, 60, 80, 100] }), out = h('div', { class: 'sq-cards ai-cards three' }), text = why();
      const paint = () => {
        const f = x => k * x + b; P.layer.replaceChildren(...pts.map(([x, y]) => s('line', { x1: P.X(x), x2: P.X(x), y1: P.Y(y), y2: P.Y(P.clip(f(x))), class: 'gap' })), s('line', { x1: P.X(0), y1: P.Y(P.clip(f(0))), x2: P.X(6), y2: P.Y(P.clip(f(6))), class: 'model' }), ...pts.map(p => mark(P, p, p === odd ? 1 : 0)));
        const e = mse(pts, k, b), o = ols(pts), m = mse(pts, o.k, o.b); out.replaceChildren(h('div', {}, h('small', {}, 'Түзу'), h('b', {}, 'y = ' + num(k, 1) + 'x + ' + num(b, 1))), h('div', {}, h('small', {}, 'MSE'), h('b', {}, num(e, 1))), h('div', {}, h('small', {}, 'Ең аз мүмкін MSE'), h('b', {}, num(m, 1))));
        text.textContent = e <= m + .05 ? 'Дәл осы түзуде қызыл кесінділердің квадраттарының орташасы ең аз.' : 'Қызыл кесінді — қате. Түзуді нүктелерге жақындатып, MSE мәнін азайт.';
      };
      const sk = slider('Еңісі, k', -10, 15, .5, k, v => { cancelAnimationFrame(raf); k = v; paint(); }, v => num(v, 1)), sb = slider('Бос мүшесі, b', 20, 90, .5, b, v => { cancelAnimationFrame(raf); b = v; paint(); }, v => num(v, 1));
      const best = () => { cancelAnimationFrame(raf); const o = ols(pts), k0 = k, b0 = b, t0 = performance.now(), go = t => { const q = calm ? 1 : Math.min(1, (t - t0) / 900), e = 1 - (1 - q) ** 3; k = k0 + (o.k - k0) * e; b = b0 + (o.b - b0) * e; sk.set(k); sb.set(b); paint(); if (q < 1) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); };
      const oddBtn = btn('Ауытқу қосу', () => { pts = pts === base ? [...base, odd] : base; oddBtn.textContent = pts === base ? 'Ауытқу қосу' : 'Ауытқуды алу'; paint(); });
      box.append(h('div', { class: 'st-fields' }, sk.node, sb.node), P.svg, out, text, h('div', { class: 'st-steps' }, btn('Ең жақсы түзуді табу', best, true), oddBtn)); paint();
    },
    /* 6: болжам және оның шегі */
    predict(box) {
      const o = ols(DATA.hours), P = plane({ x: [0, 12], y: [20, 140], xl: 'дайындалған сағаты', yl: 'балл', ticksX: [0, 2, 4, 6, 8, 10, 12], ticksY: [20, 60, 100, 140] }), text = why();
      P.area.append(s('rect', { x: P.X(1), y: P.Y(140), width: P.X(5) - P.X(1), height: P.Y(20) - P.Y(140), class: 'known' }));
      const way = s('path', { class: 'guide' }), dot = s('circle', { r: 8, class: 'pt big c2' }); P.layer.append(s('line', { x1: P.X(0), y1: P.Y(100), x2: P.X(12), y2: P.Y(100), class: 'limit' }), s('line', { x1: P.X(0), y1: P.Y(o.b), x2: P.X(12), y2: P.Y(o.b + 12 * o.k), class: 'model' }), ...DATA.hours.map(p => mark(P, p, 0)), way, dot);
      const paint = x => { const y = o.k * x + o.b; way.setAttribute('d', `M${P.X(x)} ${P.Y(20)}V${P.Y(y)}H${P.X(0)}`); dot.style.transform = `translate(${P.X(x)}px,${P.Y(y)}px)`; text.textContent = '7,5 · ' + num(x, 1) + ' + 41,5 = ' + num(y) + ' балл. ' + (y > 100 ? 'Емтиханда 100-ден артық балл жоқ. Модель өзі көрмеген аймақта қисынсыз жауап берді.' : x > 5 || x < 1 ? 'Бұл мән оқыту деректерінің сыртында, болжамға сенім аз.' : 'Бұл мән оқыту деректерінің ішінде, болжамға сенуге болады.'); };
      const sl = slider('Сағат', 0, 12, .5, 3.5, paint, v => num(v, 1)); box.append(sl.node, P.svg, text); paint(3.5);
    },
    /* 7: k-жақын көршілер */
    knn(box) {
      const pts = DATA.films, P = plane({ xl: 'күлкілі сәттер', yl: 'шайқас сәттері', label: 'Фильмдер. Бос жерді бассаң, жаңа фильм сонда көшеді' }), text = why(); let q = [5, 5.2], k = 3, zones = false; const cache = {};
      const regions = () => cache[k] ??= (() => { const out = []; for (let x = 0; x < 40; x++) for (let y = 0; y < 40; y++) out.push(s('rect', { x: P.X(x / 4), y: P.Y((y + 1) / 4), width: P.X(.25) - P.X(0) + .6, height: P.Y(0) - P.Y(.25) + .6, fill: PALE[knn(pts, [x / 4 + .125, y / 4 + .125], k).cls] })); return s('g', {}, out); })();
      const paint = () => { const r = knn(pts, q, k); P.area.replaceChildren(...(zones ? [regions()] : [])); P.layer.replaceChildren(...r.near.map(n => s('line', { x1: P.X(q[0]), y1: P.Y(q[1]), x2: P.X(n.p[0]), y2: P.Y(n.p[1]), class: 'link' })), ...pts.map(p => mark(P, p, p[2], r.near.some(n => n.p === p) ? 'near' : '')), s('g', { class: 'query k' + r.cls, style: `transform:translate(${P.X(q[0])}px,${P.Y(q[1])}px)` }, s('circle', { r: 13 }), s('text', { y: 6, 'text-anchor': 'middle' }, '?'))); text.replaceChildren(k + ' жақын көрші: ' + r.ones + ' комедия, ' + r.zeros + ' боевик. Жауабы: ', h('b', {}, r.cls ? 'комедия' : 'боевик'), '.'); };
      P.svg.classList.add('tap'); P.svg.addEventListener('pointerdown', e => { q = P.at(e); paint(); });
      const sl = slider('Көршілер саны, k', 1, 15, 2, 3, v => { k = v; paint(); }, v => String(v)), move = (dx, dy) => { q = [Math.min(10, Math.max(0, q[0] + dx)), Math.min(10, Math.max(0, q[1] + dy))]; paint(); };
      const z = btn('Аймақтарды көрсету', () => { zones = !zones; z.textContent = zones ? 'Аймақтарды жасыру' : 'Аймақтарды көрсету'; paint(); });
      box.append(sl.node, P.svg, legend([['k1 sq', 'комедия'], ['k0', 'боевик'], ['kq', 'жаңа фильм']]), text, h('div', { class: 'st-steps' }, z), h('div', { class: 'st-steps' }, [['←', -.5, 0], ['→', .5, 0], ['↑', 0, .5], ['↓', 0, -.5]].map(([t, x, y]) => { const b = btn(t, () => move(x, y)); b.setAttribute('aria-label', 'Жаңа фильмді жылжыту ' + t); return b; }))); paint();
    },
    /* 7: екі нүктенің қашықтығы */
    distance(box) {
      const A = [1, 1]; let B = [5, 4]; const P = plane({ x: [0, 8], y: [0, 6], ticksX: [0, 1, 2, 3, 4, 5, 6, 7, 8], ticksY: [0, 1, 2, 3, 4, 5, 6], xl: 'х', yl: 'у', H: 300, label: 'A және B нүктелерінің арасы' }), out = h('p', { class: 'ai-calc', 'aria-live': 'polite' });
      const paint = () => { const dx = B[0] - A[0], dy = B[1] - A[1], T = (x, y, t, c = '') => s('text', { x, y, 'text-anchor': 'middle', class: 'tag ' + c }, t); P.layer.replaceChildren(...[s('line', { x1: P.X(A[0]), y1: P.Y(A[1]), x2: P.X(B[0]), y2: P.Y(A[1]), class: 'leg' }), s('line', { x1: P.X(B[0]), y1: P.Y(A[1]), x2: P.X(B[0]), y2: P.Y(B[1]), class: 'leg' }), s('line', { x1: P.X(A[0]), y1: P.Y(A[1]), x2: P.X(B[0]), y2: P.Y(B[1]), class: 'model' }), mark(P, A, 0, 'big'), mark(P, B, 1, 'big'), T(P.X(A[0]) - 14, P.Y(A[1]) + 18, 'A'), T(P.X(B[0]) + 16, P.Y(B[1]) - 9, 'B'), dx ? T(P.X((A[0] + B[0]) / 2), P.Y(A[1]) + 18, String(dx)) : null, dy ? T(P.X(B[0]) + 15, P.Y((A[1] + B[1]) / 2) + 5, String(dy)) : null].filter(Boolean)); out.replaceChildren('d = √(' + dx + '² + ' + dy + '²) = √' + (dx * dx + dy * dy) + (Number.isInteger(Math.hypot(dx, dy)) ? ' = ' : ' ≈ '), h('b', {}, num(Math.hypot(dx, dy)))); };
      box.append(h('div', { class: 'st-fields' }, slider('B нүктесінің х мәні', 1, 7, 1, 5, v => { B = [v, B[1]]; paint(); }, String).node, slider('B нүктесінің у мәні', 1, 5, 1, 4, v => { B = [B[0], v]; paint(); }, String).node), P.svg, out); paint();
    },
    /* 8: ағаш бойымен жүру */
    tree(box) {
      const N = { a: ['Жаңбыр жауып тұр ма?', 215, 34, 'b', 'c'], b: ['Қолшатыр ал', 90, 134], c: ['Аспан бұлтты ма?', 300, 134, 'd', 'e'], d: ['Болжамда жаңбыр бар ма?', 192, 234, 'f', 'g'], e: ['Қолшатыр алма', 375, 234], f: ['Қолшатыр ал', 92, 330], g: ['Қолшатыр алма', 292, 330] };
      let way = ['a']; const text = why(), svg = s('svg', { viewBox: '0 0 440 366', class: 'ai-tree', role: 'img', 'aria-label': 'Қолшатыр алу туралы шешім ағашы' }), edges = {}, nodes = {};
      for (const k in N) { const [, x, y, yes, no] = N[k]; [[yes, 'иә'], [no, 'жоқ']].forEach(([t, w]) => { if (!t) return; const [, x2, y2] = N[t]; edges[t] = s('g', { class: 'edge' }, s('path', { d: `M${x} ${y + 20}C${x} ${y + 60} ${x2} ${y2 - 60} ${x2} ${y2 - 22}` }), s('text', { x: (x + x2) / 2 + (x2 < x ? -16 : 18), y: (y + y2) / 2 + 2, 'text-anchor': 'middle' }, w)); svg.append(edges[t]); }); }
      for (const k in N) { const [t, x, y, yes] = N[k], w = yes ? 196 : 126; nodes[k] = s('g', { class: 'node ' + (yes ? 'q' : /алма/.test(t) ? 'leaf no' : 'leaf yes') }, s('rect', { x: x - w / 2, y: y - 20, width: w, height: 40, rx: yes ? 20 : 8 }), s('text', { x, y: y + 5, 'text-anchor': 'middle' }, t)); svg.append(nodes[k]); }
      const yes = btn('Иә', () => step(3), true), no = btn('Жоқ', () => step(4), true), again = btn('Қайта бастау', () => { way = ['a']; paint(); });
      const step = i => { way.push(N[way.at(-1)][i]); paint(); };
      const paint = () => { const at = N[way.at(-1)], end = !at[3]; for (const k in N) { nodes[k].classList.toggle('on', way.includes(k)); nodes[k].classList.toggle('now', way.at(-1) === k); edges[k]?.classList.toggle('on', way.includes(k)); } yes.disabled = no.disabled = end; text.textContent = end ? 'Жапыраққа жеттің: «' + at[0] + '». Ол үшін ' + (way.length - 1) + ' сұрақ жеткілікті болды.' : at[0]; };
      box.append(svg, text, h('div', { class: 'st-steps' }, yes, no, again)); paint();
    },
    /* 8: қай сұрақ жақсы бөледі */
    gini(box) {
      const Y = [1, 1, 1, 1, 1, 1, 0, 0, 0, 0], Q = [['Үй жұмысын орындай ма?', [1, 1, 1, 1, 1, 0, 1, 0, 0, 0]], ['Сабаққа ерте келе ме?', [1, 1, 1, 1, 0, 0, 1, 1, 0, 0]], ['Көзілдірік таға ма?', [1, 1, 1, 0, 0, 0, 1, 1, 0, 0]]];
      const view = h('div', { class: 'ai-two' }), text = why(), group = (title, ys) => { const p = ys.filter(Boolean).length; return h('div', { class: 'ai-side' }, h('h4', {}, title), h('div', { class: 'ai-people' }, [...ys].sort((a, b) => b - a).map(y => h('i', { class: y ? 'k0' : 'k1 sq' }))), h('p', {}, p + ' тапсырды, ' + (ys.length - p) + ' тапсырмады'), h('p', { class: 'ai-sum' }, 'Джини = ', h('b', {}, num(gini(ys))))); };
      const res = Q.map(([, a]) => { const L = Y.filter((_, i) => a[i]), R = Y.filter((_, i) => !a[i]); return [L, R, (L.length * gini(L) + R.length * gini(R)) / 10]; }), best = Math.min(...res.map(r => r[2]));
      const pick = choose(Q.map(q => q[0]), i => { const [L, R, g] = res[i]; view.replaceChildren(group('Иә: ' + L.length + ' оқушы', L), group('Жоқ: ' + R.length + ' оқушы', R)); text.replaceChildren('Бөлуге дейін 0,48 еді. Бөлуден кейінгі орташа Джини: ', h('b', {}, num(g)), '. ' + (g === best ? 'Бұл — үш сұрақтың ішіндегі ең жақсысы, ағаш осыдан басталады.' : g > .479 ? 'Ештеңе өзгерген жоқ, бұл сұрақ пайдасыз.' : 'Аздап жақсарды, бірақ бұдан жақсы сұрақ бар.')); }, 'Сұрақты таңда');
      box.append(pick.bar, view, legend([['k0', 'емтиханды тапсырды'], ['k1 sq', 'тапсырмады']]), text); pick.pick(1);
    },
    /* 8: ағаштың тереңдігі */
    depth(box) {
      const A = DATA.treeTrain, B = DATA.treeTest, P = plane({ xl: '1-белгі', yl: '2-белгі', label: 'Шешім ағашы бөлген аймақтар' }), text = why(), nums = h('div', { class: 'sq-cards ai-cards two' }); const acc = (t, d) => d.filter(p => treeClass(t, p) === p[2]).length / d.length, tests = Array.from({ length: 9 }, (_, d) => acc(cart(A, d), B)), top = Math.max(...tests);
      const areas = (t, x0, x1, y0, y1) => t.a === undefined ? [s('rect', { x: P.X(x0), y: P.Y(y1), width: P.X(x1) - P.X(x0), height: P.Y(y0) - P.Y(y1), class: 'cellarea', fill: PALE[t.cls] })] : t.a ? [...areas(t.L, x0, x1, y0, t.t), ...areas(t.R, x0, x1, t.t, y1)] : [...areas(t.L, x0, t.t, y0, y1), ...areas(t.R, t.t, x1, y0, y1)];
      P.layer.append(...A.map(p => mark(P, p, p[2])));
      const paint = d => { const t = cart(A, d), r = areas(t, 0, 10, 0, 10); P.area.replaceChildren(...r); const a = acc(t, A), b = tests[d]; nums.replaceChildren(h('div', {}, h('small', {}, 'Оқыту деректерінде'), h('b', {}, pct(a))), h('div', {}, h('small', {}, 'Тест деректерінде'), h('b', {}, pct(b)))); text.textContent = d === 0 ? 'Сұрақ жоқ. Модель барлығына ең жиі жауапты береді.' : b >= top - .015 ? 'Ағаш негізгі заңдылықты тапты: тесттегі дұрыстығы ең жоғары.' : a > .97 ? 'Оқыту деректерін жаттап алды, аймақтары ұсақталып кетті, ал тест нәтижесі төмендеді. Бұл — артық үйрену.' : b < a - .05 && d > 2 ? 'Ағаш кездейсоқ нүктелерге де бөлек аймақ аша бастады.' : 'Бір-екі сұрақ заңдылықтың бір бөлігін ғана ұстады.'; };
      const sl = slider('Ағаштың тереңдігі', 0, 8, 1, 0, paint, v => String(v)); box.append(sl.node, P.svg, nums, text); paint(0);
    },
    /* 9: K-means қадамдап */
    kmeans(box) {
      const pts = DATA.shop, P = plane({ xl: 'айына келу саны', yl: 'бір жолғы шығыны, мың ₸', label: 'Дүкен сатып алушылары' }), text = why(); let k = 3, seed = 3, cs, own, phase, turn, done;
      const next = btn('Келесі қадам', () => advance(), true), all = btn('Соңына дейін', () => { while (!done) advance(); });
      const dots = pts.map(p => s('circle', { r: 6.5, class: 'pt grey', style: `transform:translate(${P.X(p[0])}px,${P.Y(p[1])}px)` })), links = s('g'), stars = s('g'); P.layer.append(links, ...dots, stars);
      const paint = msg => { dots.forEach((d, i) => { d.style.fill = own ? COLORS[own[i]] : ''; }); links.replaceChildren(...(own ? pts.map((p, i) => s('line', { x1: P.X(p[0]), y1: P.Y(p[1]), x2: P.X(cs[own[i]][0]), y2: P.Y(cs[own[i]][1]), stroke: COLORS[own[i]], class: 'thread' })) : [])); while (stars.children.length > k) stars.lastChild.remove(); while (stars.children.length < k) stars.append(s('g', { class: 'center' }, s('circle', { r: 13 }), s('path', { d: 'M-7 0H7M0 -7V7' }))); [...stars.children].forEach((g, i) => { g.style.transform = `translate(${P.X(cs[i][0])}px,${P.Y(cs[i][1])}px)`; g.style.color = COLORS[i]; }); text.textContent = msg; next.disabled = all.disabled = done; };
      const advance = () => {
        if (phase === 0) { const now = pts.map(p => nearest(p, cs)), same = own && now.every((c, i) => c === own[i]); own = now; phase = 1; turn++; if (same) { done = true; paint('Ешбір нүкте тобын ауыстырмады. Алгоритм ' + turn + '-айналымда тоқтады. SSE = ' + num(sse(pts, cs), 1) + '.'); } else paint(turn + '-айналым. Әр нүкте ең жақын орталықтың түсіне боялды.'); }
        else { cs = moved(pts, own, cs); phase = 0; paint(turn + '-айналым. Әр орталық өз тобының дәл ортасына жылжыды.'); }
      };
      const reset = () => { cs = startCenters(pts, k, rng(seed)); own = null; phase = 0; turn = 0; done = false; paint(k + ' орталық кездейсоқ қойылды. Нүктелердің тобы әлі жоқ.'); };
      const sl = slider('Топтар саны, k', 2, 5, 1, 3, v => { k = v; reset(); }, v => String(v));
      box.append(sl.node, P.svg, text, h('div', { class: 'st-steps' }, next, all, btn('Басқа бастапқы нүкте', () => { seed++; reset(); }))); reset();
    },
    /* 9: шынтақ әдісі */
    elbow(box) {
      const pts = DATA.shop, vals = Array.from({ length: 7 }, (_, i) => { let m = Infinity; for (let t = 1; t <= 30; t++) m = Math.min(m, sse(pts, kmeans(pts, startCenters(pts, i + 1, rng(t * 7 + i))))); return m; }), top = Math.ceil(vals[0] / 100) * 100;
      const P = plane({ x: [.5, 7.5], y: [0, top], ticksX: [1, 2, 3, 4, 5, 6, 7], ticksY: [0, top / 4, top / 2, top * 3 / 4, top], xl: 'топтар саны, k', yl: '', H: 300 }), text = why(), dots = vals.map((v, i) => s('circle', { cx: P.X(i + 1), cy: P.Y(v), r: 7, class: 'pt c0 hit', onclick: () => sl.pick(i) }));
      P.layer.append(s('path', { d: vals.map((v, i) => (i ? 'L' : 'M') + P.X(i + 1) + ' ' + P.Y(v)).join(''), class: 'model' }), ...dots);
      const sl = choose(vals.map((_, i) => 'k = ' + (i + 1)), i => { dots.forEach((d, j) => d.classList.toggle('big', i === j)); const drop = i ? (1 - vals[i] / vals[i - 1]) * 100 : 0; text.textContent = 'SSE = ' + num(vals[i], 1) + '. ' + (!i ? 'Барлық нүкте бір топта.' : 'Алдыңғысынан ' + Math.round(drop) + '% азайды. ' + (i === 2 ? 'Осыдан кейін сызық күрт жайдақтанады. Шынтақ осы жерде, k = 3 таңдалады.' : i < 2 ? 'Әлі көп азайып жатыр, топ қосқан тиімді.' : 'Енді жаңа топ аз пайда береді.')); }, 'Топ саны');
      box.append(h('h4', {}, 'Топ санына қарай SSE мәні'), sl.bar, P.svg, text); sl.pick(2);
    }
  };
  document.querySelectorAll('[data-ai]').forEach(box => {
    const data = box.querySelector('script'), run = demos[box.dataset.ai]; box.querySelector('noscript')?.remove();
    if (!run) { console.error('модель жоқ: ' + box.dataset.ai); return; }
    run(box, data ? JSON.parse(data.textContent) : undefined);
  });

  /* ---------- есептер ---------- */
  const clean = t => t.trim().toLocaleLowerCase('kk').replace(/[−–—]/g, '-').replace(/[«»"'`!?]/g, '').replace(/(\d)\s*\.\s*(\d)/g, '$1,$2').replace(/\.$/, '').replace(/\s*%$/, '%').replace(/(\d)\s(?=\d{3}(\D|$))/g, '$1').replace(/\s+/g, ' ');
  const same = (a, b) => { const x = clean(a), y = clean(b), n = /^-?\d+(,\d+)?$/; return x === y || (n.test(x) && n.test(y) && Number(x.replace(',', '.')) === Number(y.replace(',', '.'))); };
  document.querySelectorAll('.ai-task').forEach(box => {
    const answers = JSON.parse(box.dataset.answers), out = h('div', { 'aria-live': 'polite' }), input = h('input', { type: 'text', class: 'sq-answer', 'aria-label': 'Жауабың', placeholder: 'Жауабың', autocomplete: 'off' });
    const check = () => { if (!input.value.trim()) { input.focus(); return; } const ok = answers.some(a => same(a, input.value)); out.replaceChildren(h('div', { class: 'sq-verdict ' + (ok ? 'yes' : 'no') }, h('b', {}, ok ? 'Дұрыс!' : 'Әзірге дұрыс емес.'), ok ? null : ' Шартты қайта оқып, есебіңді тексер.')); box.closest('.pk-task').classList.toggle('done', ok); };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
    box.append(h('div', { class: 'sq-ansrow' }, input, btn('Тексеру', check, true)), out);
  });

  /* ---------- тақырыптар тізімі ---------- */
  const rail = document.getElementById('mint-topics'), toggle = document.getElementById('mint-topics-open');
  if (rail && toggle) toggle.addEventListener('click', () => { const open = rail.classList.toggle('open'); toggle.setAttribute('aria-expanded', String(open)); toggle.textContent = open ? '× Жабу' : '☰ Тақырыптар'; });
})(globalThis);
