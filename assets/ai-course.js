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
  // Score the displayed assignments, including the phase before reassignment.
  function clusterSteps(pts, centers) {
    const frames = [{ cs: centers, phase: 0 }];
    let cs = centers, prev;
    for (let turn = 1; turn <= 60; turn++) {
      const own = pts.map(p => nearest(p, cs));
      const changes = own.filter((v, i) => v !== prev?.[i]).length;
      const lossAt = c => pts.reduce((a, p, i) => a + dist(p, c[own[i]]) ** 2, 0);
      frames.push({ cs, own, turn, changes, phase: changes ? 1 : 3, loss: lossAt(cs) });
      if (!changes) break;
      cs = moved(pts, own, cs);
      frames.push({ cs, own, turn, phase: 2, loss: lossAt(cs) });
      prev = own;
    }
    return frames;
  }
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
    exampleFilms: [[7, 8, 0], [4, 6, 0], [7, 4, 1], [5, 4, 1], [4, 9, 0]],
    films: [[7.5, 1.5, 1], [8.6, 2.6, 1], [6.6, 2.9, 1], [9, 1, 1], [7.2, 4, 1], [5.6, 1.6, 1], [8.2, 4.4, 1], [6.1, 4.6, 1], [1.4, 7.6, 0], [2.6, 8.8, 0], [3.2, 7, 0], [1, 9.1, 0], [2.2, 6, 0], [4.2, 8.4, 0], [3.6, 5.3, 0], [5.3, 6.6, 0]],
    mail: [[.03, 0], [.07, 0], [.11, 0], [.16, 0], [.2, 0], [.26, 0], [.31, 0], [.37, 1], [.42, 0], [.46, 0], [.53, 1], [.58, 0], [.63, 1], [.67, 1], [.72, 0], [.78, 1], [.83, 1], [.89, 1], [.93, 1], [.97, 1]],
    curveTrain: [[.4, 2.6], [1.5, 5.1], [2.6, 5.6], [3.7, 7.7], [4.8, 7.2], [5.9, 7.9], [7, 6.2], [8.2, 5.6], [9.5, 2.3]],
    curveTest: [[1, 3.7], [2.1, 5.7], [3.1, 6.9], [4.2, 7.3], [5.3, 7.9], [6.4, 7.1], [7.6, 5.7], [8.8, 3.9]]
  };
  const blobs = (seed, centers, n, spread) => { const r = rng(seed), g = () => (r() + r() + r() - 1.5) * spread; return centers.flatMap(c => Array.from({ length: n }, () => [Math.min(9.7, Math.max(.3, c[0] + g())), Math.min(9.7, Math.max(.3, c[1] + g()))])); };
  DATA.shop = blobs(11, [[2.2, 2.4], [7.6, 3], [4.8, 7.8]], 11, 1.9);
  { const r = rng(21), make = n => Array.from({ length: n }, () => { const x = .3 + r() * 9.4, y = .3 + r() * 9.4, inside = x > 4.6 && y > 3.6 ? 1 : 0; return [x, y, r() < .13 ? 1 - inside : inside]; }); DATA.treeTrain = make(46); DATA.treeTest = make(200); }
  root.AiMath = { rng, mean, dist, ols, mse, gini, knn, cart, treeClass, nearest, sse, moved, kmeans, clusterSteps, startCenters, polyfit, metrics, DATA };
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
  // All playback stays local to the open activity. Manual navigation stops the timer.
  function stepper(total, paint, delay = 3000) {
    let k = 0, timer;
    const back = btn('Артқа', () => go(k - 1));
    const next = btn('Келесі қадам', () => go(k + 1), true);
    const play = btn('Ойнату', () => {
      if (timer) return pause();
      if (k === total - 1) go(0);
      play.textContent = 'Кідірту';
      timer = setInterval(() => {
        if (document.hidden || !bar.getClientRects().length) return pause();
        render(k + 1);
      }, delay);
    });
    const count = h('span', { class: 'st-count' });
    const range = h('input', { type: 'range', min: 1, max: total, value: 1,
      'aria-label': 'Қадамды таңда', oninput: e => go(+e.target.value - 1) });
    const bar = h('div', { class: 'st-steps ai-player' }, range, back, next, play, count);
    function pause() {
      clearInterval(timer);
      timer = null;
      play.textContent = k === total - 1 ? 'Қайталау' : 'Ойнату';
    }
    function render(i) {
      k = Math.max(0, Math.min(total - 1, i));
      back.disabled = k === 0;
      next.disabled = k === total - 1;
      range.value = k + 1;
      count.textContent = (k + 1) + ' / ' + total;
      if (next.disabled) pause();
      paint(k);
    }
    function go(i) { render(i); pause(); }
    return { bar, go, pause, finish: () => go(total - 1) };
  }
  function slider(label, min, max, step, value, on, show = v => num(v)) {
    const out = h('b', {}, show(value)), input = h('input', { type: 'range', min, max, step, value, 'aria-label': label });
    input.addEventListener('input', () => { out.textContent = show(+input.value); on(+input.value); });
    return { input, node: h('label', { class: 'st-field lx-range ai-slider' }, h('span', {}, label + ': ', out), input), set: v => { input.value = v; out.textContent = show(+v); }, get: () => +input.value };
  }
  /* Координаталық жазықтық */
  function plane({ x = [0, 10], y = [0, 10], xl = '', yl = '', ticksX = [0, 2, 4, 6, 8, 10], ticksY = ticksX, w = 440, H = 340, label }) {
    const L = 44, B = 46, T = 12, R = 12, X = v => L + (v - x[0]) / (x[1] - x[0]) * (w - L - R), Y = v => H - B - (v - y[0]) / (y[1] - y[0]) * (H - T - B);
    const area = s('g'), layer = s('g'), svg = s('svg', { viewBox: `0 0 ${w} ${H}`, class: 'ai-plane', role: 'img', 'aria-label': label || (yl + ', ' + xl) },
      s('rect', { x: L, y: T, width: w - L - R, height: H - T - B, class: 'bg' }), area,
      ticksX.map(t => [s('line', { x1: X(t), x2: X(t), y1: T, y2: H - B, class: 'grid' }), s('text', { x: X(t), y: H - B + 17, 'text-anchor': 'middle' }, String(t))]),
      ticksY.map(t => [s('line', { x1: L, x2: w - R, y1: Y(t), y2: Y(t), class: 'grid' }), s('text', { x: L - 7, y: Y(t) + 5, 'text-anchor': 'end' }, String(t))]),
      s('text', { x: (L + w - R) / 2, y: H - 7, 'text-anchor': 'middle', class: 'name' }, xl), s('text', { transform: `translate(13 ${(T + H - B) / 2}) rotate(-90)`, 'text-anchor': 'middle', class: 'name' }, yl), layer);
    const at = e => { const { x: px, y: py } = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()), c = (v, [a, b]) => Math.min(b, Math.max(a, v)); return [c(x[0] + (px - L) / (w - L - R) * (x[1] - x[0]), x), c(y[0] + (H - B - py) / (H - T - B) * (y[1] - y[0]), y)]; };
    return { svg, area, layer, X, Y, at, clip: v => Math.min(y[1], Math.max(y[0], v)) };
  }
  /* Сынып түспен де, пішінмен де ажыратылады: дөңгелек пен шаршы */
  const mark = (P, p, cls, extra = '') => cls ? s('rect', { x: -6, y: -6, width: 12, height: 12, rx: 2, class: 'pt c1 ' + extra, style: `transform:translate(${P.X(p[0])}px,${P.Y(p[1])}px)` }) : s('circle', { r: 6.5, class: 'pt c0 ' + extra, style: `transform:translate(${P.X(p[0])}px,${P.Y(p[1])}px)` });
  const legend = items => h('p', { class: 'ai-legend' }, items.map(([cls, text]) => h('span', {}, h('i', { class: cls }), text)));
  const tableEl = (head, rows, cellClass = () => '', rowClass = () => '') => h('div', { class: 'sq-scroll' }, h('table', { class: 'sq-table big' }, h('thead', {}, h('tr', {}, head.map(x => h('th', {}, x)))), h('tbody', {}, rows.map((r, i) => h('tr', { class: rowClass(i) }, r.map((v, j) => h('td', { class: cellClass(i, j) }, String(v))))))));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function barRow(label, color) {
    const bar = h('i', { style: 'background:' + color }), value = h('b');
    return {
      node: h('div', {}, h('small', {}, label), h('span', {}, bar), value),
      set(v, ratio) {
        value.textContent = v;
        bar.style.width = Math.max(0, Math.min(100, ratio * 100)) + '%';
      }
    };
  }

  const demos = {
    /* 1: шеңберлер бірінің ішінде бірі */
    nested(box) {
      const items = [['Жасанды интеллект', 'Тану, болжау және шешім қабылдау сияқты міндеттерді орындайтын жүйелер. Мысалы, шахматта тиімді жүрісті іздейтін бағдарлама.', 200, 150, 190, 140], ['Машиналық оқыту', 'Алгоритм деректен заңдылық табады. Мысалы, хаттың спам екенін мыңдаған хаттан үйренеді.', 200, 176, 148, 108], ['Терең оқыту', 'Машиналық оқытудың көп қабатты нейрондық желілерге сүйенген бөлігі. Суретті, дауысты жақсы таниды.', 200, 202, 104, 76], ['ChatGPT', 'Мәтін құрастыратын генеративті ЖИ мысалы. Оның негізінде терең нейрондық желі бар.', 200, 228, 62, 42]];
      const text = why(), rings = items.map(([name, , cx, cy, rx, ry], i) => s('ellipse', { cx, cy, rx, ry, class: 'ring r' + i, onclick: () => pick.pick(i) }));
      const labels = [[44, 'Жасанды интеллект'], [98, 'Машиналық оқыту'], [152, 'Терең оқыту'], [233, 'ChatGPT']].map(([y, t]) => s('text', { x: 200, y, 'text-anchor': 'middle', class: 'ringname' }, t));
      const pick = choose(items.map(i => i[0]), i => { rings.forEach((r, k) => r.classList.toggle('on', k === i)); text.replaceChildren(h('b', {}, items[i][0] + '. '), items[i][1]); }, 'Ұғымды таңда');
      box.append(pick.bar, s('svg', { viewBox: '0 0 400 296', class: 'ai-rings', role: 'img', 'aria-label': 'ChatGPT терең оқытудың, ол машиналық оқытудың, ол жасанды интеллекттің ішінде' }, rings, labels), text); pick.pick(0);
    },
    /* 1: ереже мен үйретілген модель бір хатты қалай тексереді */
    rules(box) {
      const W = { ұтыс: 2, сілтемені: 2, жеңімпаз: 2, картаңызды: 3, тез: 1, сабақта: -3, келесің: -2 };
      const mails = [['Ұтыс, сілтеме', 'Сіз ұтыс ұттыңыз, сілтемені басыңыз', 1], ['Жеңімпаз, карта', 'Сіз жеңімпаз атандыңыз, тез картаңызды жіберіңіз', 1], ['Сабақтағы ұтыс', 'Ұтыс ойыны сабақта өтеді, келесің бе?', 0], ['Кездесу', 'Ертең сабақта кездесеміз', 0]];
      const mail = h('p', { class: 'ai-mail' }), a = h('div', { class: 'ai-side' }), b = h('div', { class: 'ai-side' }), text = why();
      const verdict = (spam, real) => h('p', { class: 'ai-verdict ' + (spam === real ? 'yes' : 'no') }, (spam ? 'Спам' : 'Кәдімгі хат') + (spam === real ? ' · дұрыс' : ' · қателесті'));
      let index = 0;
      const limit = slider('Спам шегі', -4, 7, 1, 3, () => paint(index), String);
      function paint(i) {
        index = i;
        const [, msg, real] = mails[i], words = msg.toLocaleLowerCase('kk').split(/[\s,?]+/), hit = words.filter(w => W[w]), sum = hit.reduce((x, w) => x + W[w], 0), rule = words.includes('ұтыс') ? 1 : 0, learnt = sum >= limit.get() ? 1 : 0;
        mail.replaceChildren(...msg.split(/(\s+)/).map(w => {
          const weight = W[w.toLocaleLowerCase('kk').replace(/[,?]/g, '')];
          return weight ? h('mark', {}, w, h('sup', {}, (weight > 0 ? '+' : '') + num(weight))) : w;
        }));
        a.replaceChildren(h('h4', {}, 'Адам жазған ереже'), h('p', {}, '«ұтыс» сөзі бар болса, спам.'), h('p', {}, 'Бұл хатта ол сөз ', h('b', {}, rule ? 'бар' : 'жоқ'), '.'), verdict(rule, real));
        b.replaceChildren(h('h4', {}, 'Салмақтарға негізделген модель'), h('p', {}, 'Ұпай ' + num(limit.get()) + ' немесе одан жоғары болса, хат спамға түседі.'), h('p', { class: 'ai-sum' }, hit.map((w, k) => (k ? ' + ' : '') + '(' + num(W[w]) + ')').join('') + ' = ', h('b', {}, num(sum))), verdict(learnt, real));
        text.textContent = 'Нақты санат — ' + (real ? 'спам' : 'кәдімгі хат') + '. ' +
          (learnt !== real ? (real ? 'Сүзгі спамды өткізіп жіберді. Шекті төмендетіп көр.' : 'Жалған дабыл. Шекті көтеріп көр.')
            : rule !== real ? 'Бір сөзге сүйенген ереже қателесті. Модель бірнеше сөздің салмағын ескерді.' : 'Екі тәсіл де дұрыс нәтиже берді.');
      }
      const pick = choose(mails.map(m => m[0]), paint, 'Хатты таңда');
      box.append(pick.bar, mail, limit.node, h('div', { class: 'ai-two' }, a, b), text); pick.pick(2);
    },
    /* 1: қабылдау → шешу → әрекет */
    agent(box) {
      const C = 5, R = 3, dirt0 = [[2, 0], [4, 1], [1, 2]], steps = []; let pos = [0, 0], dirt = dirt0.map(d => [...d]);
      const near = () => dirt.reduce((m, d) => !m || Math.abs(d[0] - pos[0]) + Math.abs(d[1] - pos[1]) < Math.abs(m[0] - pos[0]) + Math.abs(m[1] - pos[1]) ? d : m, null);
      const snap = (phase, text, aim) => steps.push({ phase, text, pos: [...pos], dirt: dirt.map(d => d.join()), aim });
      while (dirt.length) {
        const t = near(), n = Math.abs(t[0] - pos[0]) + Math.abs(t[1] - pos[1]);
        snap(0, 'Датчик бөлмені қарады: ' + dirt.length + ' жерде шаң бар.', null);
        snap(1, 'Ең жақын шаңға дейін ' + n + ' қадам. Робот белгіленген ұяшыққа барады.', t.join());
        for (const axis of [0, 1]) {
          while (pos[axis] !== t[axis]) {
            pos[axis] += Math.sign(t[axis] - pos[axis]);
            const left = Math.abs(t[0] - pos[0]) + Math.abs(t[1] - pos[1]);
            if (left) snap(2, 'Робот бір ұяшыққа жылжыды. Шаңға дейін ' + left + ' қадам қалды.', t.join());
          }
        }
        pos = [...t]; dirt = dirt.filter(d => d !== t);
        snap(2, 'Робот белгіленген ұяшыққа жетіп, шаңды жинады.', null);
      }
      snap(0, 'Датчик шаң таппады. Мақсат орындалды, робот тоқтайды.', null);
      const names = ['Қабылдау', 'Шешім қабылдау', 'Әрекет ету'], tabs = names.map(n => h('span', {}, n)), text = why();
      const cells = []; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) cells.push(s('rect', { x: x * 80 + 4, y: y * 80 + 4, width: 72, height: 72, rx: 10, class: 'tile', 'data-c': x + ',' + y }));
      const dust = dirt0.map(d => s('g', { class: 'dust', transform: `translate(${d[0] * 80 + 40} ${d[1] * 80 + 40})` }, [[-12, 6], [4, -9], [13, 9], [-3, 14], [-14, -8]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 5 }))));
      const bot = s('g', { class: 'bot' }, s('circle', { r: 26 }), s('circle', { r: 26, class: 'rim' }), s('circle', { cx: -9, cy: -4, r: 4, class: 'eye' }), s('circle', { cx: 9, cy: -4, r: 4, class: 'eye' }), s('path', { d: 'M-8 8q8 7 16 0', class: 'smile' }));
      const st = stepper(steps.length, k => { const x = steps[k]; tabs.forEach((t, i) => t.classList.toggle('now', i === x.phase)); bot.style.transform = `translate(${x.pos[0] * 80 + 40}px,${x.pos[1] * 80 + 40}px)`; dust.forEach((d, i) => d.classList.toggle('gone', !x.dirt.includes(dirt0[i].join()))); cells.forEach(c => c.classList.toggle('aim', c.dataset.c === x.aim)); text.textContent = x.text; }, 1650);
      box.append(h('div', { class: 'ai-phases' }, tabs), s('svg', { viewBox: '0 0 400 240', class: 'ai-room', role: 'img', 'aria-label': 'Бөлмені тазалап жүрген робот' }, cells, dust, bot), text, st.bar); st.go(0);
    },
    /* 2: уақыт сызығы */
    timeline(box, d) {
      const items = d.items, N = items.length, text = h('div', { class: 'ai-event', 'aria-live': 'polite' }), W = 760, X = i => 36 + i * (W - 72) / (N - 1), Y = v => 150 - v * 120;
      const path = items.map((e, i) => { if (!i) return `M${X(0)} ${Y(e[3])}`; const m = (X(i - 1) + X(i)) / 2; return `C${m} ${Y(items[i - 1][3])} ${m} ${Y(e[3])} ${X(i)} ${Y(e[3])}`; }).join('');
      const dots = items.map((e, i) => s('g', { class: 'ev', onclick: () => st.go(i) }, s('circle', { cx: X(i), cy: Y(e[3]), r: 9 }), s('text', { x: X(i), y: 186, 'text-anchor': 'middle' }, e[0])));
      const st = stepper(N, k => { dots.forEach((g, i) => { g.classList.toggle('on', i === k); g.classList.toggle('past', i < k); }); text.replaceChildren(h('b', {}, items[k][0]), h('div', {}, h('h4', {}, items[k][1]), h('p', {}, items[k][2]))); const wrap = svg.parentNode; wrap.scrollTo?.({ left: X(k) / W * wrap.scrollWidth - wrap.clientWidth / 2, behavior: calm ? 'instant' : 'smooth' }); }, 5200);
      const svg = s('svg', { viewBox: `0 0 ${W} 200`, class: 'ai-time', role: 'img', 'aria-label': 'ЖИ-ге қызығушылықтың өсуі мен бәсеңдеуі' }, s('path', { d: path + `L${X(N - 1)} 160L${X(0)} 160Z`, class: 'fill' }), s('path', { d: path, class: 'line' }), dots);
      box.append(h('div', { class: 'ai-wide' }, svg), h('p', { class: 'ai-cap' }, 'Жылдар оқиғалар ретімен берілген. Қисық қызығушылықтың өзгерісін шартты түрде көрсетеді.'), text, st.bar); st.go(0);
    },
    /* 2: Тьюринг тесті */
    turing(box) {
      const qs = [['Бүгін не жедің?', 'Таңертең бауырсақпен шай іштім, түсте әлі ештеңе жеген жоқпын.', 'Тамақтану — адам денсаулығының маңызды бөлігі. Теңгерімді тамақтану керек.', 1, 'Ә бөлмесіндегі жауапта адам не жегенін айтпай, жалпы кеңес береді.'], ['3487 × 926 нешеге тең?', '3 228 962', 'Ой, калькуляторсыз айта алмаймын.', 0, 'Дәл жауапты адам да калькулятормен таба алады. Бір жауап жеткіліксіз.'], ['Қысты несімен жақсы көресің?', 'Тауға шығып, шана тебеміз. Қолым тоңса да, қайтқым келмейді.', 'Маған қыста қардың сықырлағаны ұнайды, сосын үйге келіп ыстық шай ішу.', 1, 'Екеуі де табиғи. Қазіргі тілдік модельдер осылай жаза алады, сондықтан екі жауапты ажырату қиын.']];
      let at = 0; const ask = h('p', { class: 'ai-mail' }), text = why(), a = h('button', { type: 'button', class: 'ai-answer', onclick: () => judge(0) }), b = h('button', { type: 'button', class: 'ai-answer', onclick: () => judge(1) }), next = btn('Келесі сұрақ', () => { at = (at + 1) % qs.length; show(); }, true);
      const judge = i => { const q = qs[at], right = i === q[3]; [a, b].forEach((x, k) => { x.classList.toggle('machine', k === q[3]); x.disabled = true; }); text.textContent = (right ? 'Таңдауың мысалмен сәйкес келді. ' : 'Бұл мысалда машина басқа бөлмеде. ') + q[4]; next.hidden = false; };
      const show = () => { const q = qs[at]; next.textContent = at === qs.length - 1 ? 'Қайталау' : 'Келесі сұрақ'; ask.replaceChildren(h('b', {}, (at + 1) + '/3 · Төреші: '), q[0]); a.replaceChildren(h('small', {}, 'А бөлмесі'), q[1]); b.replaceChildren(h('small', {}, 'Ә бөлмесі'), q[2]); [a, b].forEach(x => { x.classList.remove('machine'); x.disabled = false; }); text.textContent = 'Қай бөлмеде машина отыр? Сол жауапты бас.'; next.hidden = true; };
      box.append(ask, h('div', { class: 'ai-two' }, a, b), text, h('div', { class: 'st-steps' }, next)); show();
    },
    /* 2: ELIZA тәрізді бағдарлама: ереже ғана, түсіну жоқ */
    eliza(box) {
      const R = [[/сәлем|салем/, '«сәлем» сөзі бар', 'Сәлеметсіз бе! Сізді не мазалайды?'], [/шарша/, '«шарша» бөлігі бар', 'Қашаннан бері шаршап жүрсіз?'], [/емтихан|сабақ|тест/, '«сабақ», «тест» немесе «емтихан» бар', 'Оқу сізді қатты толқыта ма?'], [/(^|\s)(анам|әкем|ағам|әпкем|інім|досым)/, 'жақын адам аталды', 'Ол адам туралы көбірек айтыңызшы.'], [/керек/, '«керек» сөзі бар', 'Ол сізге не үшін керек?'], [/\?\s*$/, 'сұрақ белгісімен аяқталды', 'Неге бұлай сұрап отырсыз?']];
      const log = h('div', { class: 'ai-chat', role: 'log' }), input = h('input', { type: 'text', maxlength: 90, placeholder: 'Хабарың', 'aria-label': 'Хабарың', autocomplete: 'off' }), rule = why();
      const say = t => { if (!t.trim()) return; const m = R.find(r => r[0].test(t.toLocaleLowerCase('kk'))); log.append(h('p', { class: 'me' }, t), h('p', { class: 'it' }, m ? m[2] : 'Түсінікті. Жалғастыра беріңіз.')); while (log.children.length > 6) log.firstChild.remove(); rule.replaceChildren(h('b', {}, 'Іске қосылған ереже: '), (m ? m[1] : 'ешбір ереже сай келмеді, дайын сөйлем айтылды') + '.'); input.value = ''; };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') say(input.value); });
      box.append(h('div', { class: 'st-picks' }, ['Сәлем!', 'Ертең емтихан бар', 'Мен шаршадым', 'Емтихан ұшып кетті'].map(t => h('button', { type: 'button', class: 'st-pick', onclick: () => say(t) }, t))), log, h('div', { class: 'ai-send' }, input, btn('Жіберу', () => say(input.value), true)), rule); say('Сәлем!');
    },
    /* 3: дерек кестесінің бөліктері */
    dataset(box) {
      const parts = [['Үлгі', 'Бір жол — бір үлгі. Мұнда бір жеміс туралы мәлімет.', (r, c) => r === 1], ['Белгі', 'Салмағы, ұзындығы, түсі — белгілер. Модель шешімді осыларға қарап қабылдайды.', (r, c) => c < 3], ['Жауап', 'Соңғы бағанда дұрыс жауап тұр. Мұғаліммен оқыту үшін ол міндетті.', (r, c) => c === 3 && r < 4], ['Жаңа үлгі', 'Белгілері белгілі, жауабы белгісіз. Үйренген модель осы сұрақ белгісінің орнын толтырады.', r => r === 4]];
      const rows = [['150 г', '7 см', 'қызыл', 'алма'], ['120 г', '19 см', 'сары', 'банан'], ['170 г', '8 см', 'жасыл', 'алма'], ['130 г', '20 см', 'сары', 'банан'], ['125 г', '18 см', 'сары', '?']], view = h('div'), text = why();
      const pick = choose(parts.map(p => p[0]), i => { view.replaceChildren(tableEl(['Салмағы', 'Ұзындығы', 'Түсі', 'Жемісі'], rows, (r, c) => parts[i][2](r, c) ? 'on' : '')); text.textContent = parts[i][1]; }, 'Бөлігін таңда');
      const answer = why();
      const quiz = choose(['Алма', 'Банан'], i => {
        answer.textContent = i ? 'Болжам орынды. Сары түсі мен ұзындығы (18 см) екі бананға ұқсайды. Нақты түрін тексеру қажет.' :
          'Салмағы ұқсас болуы мүмкін. Ал ұзындығы 18 см жеміс қай мысалдарға жақын?';
      }, 'Соңғы жолда қандай жеміс болуы мүмкін?');
      box.append(pick.bar, view, text, h('h4', {}, 'Соңғы жолдағы жемісті болжа'), quiz.bar, answer); pick.pick(0);
    },
    /* 3: мұғаліммен және мұғалімсіз оқыту */
    kinds(box) {
      const A = blobs(5, [[2.7, 7]], 9, 1.7), B = blobs(8, [[7.2, 3]], 9, 1.7), all = [...A.map(p => [...p, 0]), ...B.map(p => [...p, 1])], q = [6.2, 4.6];
      const P = plane({ xl: '1-белгі', yl: '2-белгі', label: 'Нүктелердің екі тобы' }), text = why(); let mode = 0;
      const T = [['Әр нүктенің жауабы белгілі: бірі дөңгелек, бірі шаршы. Мұғалім дұрыс жауапты алдын ала берді.', 'Үзік сызық екі сыныпты бөлетін шекараның бір нұсқасын көрсетеді.', 'Жаңа нүкте шекараның шаршылар жағына түсті. Модель оған «шаршы» деген жауап берді.'], ['Барлық нүкте бірдей сұр. Ешкім модельге жауап айтқан жоқ.', 'Модель бір-біріне жақын нүктелерді жинап, екі топ тапты.', 'Топтарға ат қоятын — адам. Модель тек «мыналар бір-біріне ұқсас» дей алады.']];
      const st = stepper(3, k => {
        P.area.replaceChildren(); P.layer.replaceChildren();
        if (!mode && k) P.layer.append(s('line', { x1: P.X(1.3), y1: P.Y(1.5), x2: P.X(8.8), y2: P.Y(9), class: 'border draw' }));
        if (mode && k) [[A, 0], [B, 1]].forEach(([g, i]) => P.area.append(s('ellipse', { cx: P.X(mean(g.map(p => p[0]))), cy: P.Y(mean(g.map(p => p[1]))), rx: 92, ry: 70, fill: COLORS[i], class: 'group g' + i })));
        all.forEach(p => P.layer.append(mode ? s('circle', { r: 6.5, class: 'pt ' + (k ? 'c' + p[2] : 'grey'), style: `transform:translate(${P.X(p[0])}px,${P.Y(p[1])}px)` }) : mark(P, p, p[2])));
        if (!mode && k === 2) P.layer.append(mark(P, q, 1, 'big pop'));
        if (mode && k === 2) [[A, '1-топ'], [B, '2-топ']].forEach(([g, t]) => P.layer.append(s('text', { x: P.X(mean(g.map(p => p[0]))), y: P.Y(mean(g.map(p => p[1]))) - 54, 'text-anchor': 'middle', class: 'tag' }, t)));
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
      const follow = btn('Жолын көру', () => show());
      const stop = () => { clearInterval(timer); timer = null; follow.textContent = 'Жолын көру'; };
      const train = c => { stop(); for (let i = 0; i < c; i++) episode(); paint(); place([0, 0]); const ok = route().at(-1).join() === goal; text.textContent = n + ' талпыныс жасалды. ' + (ok ? 'Робот мақсатқа апаратын жолды тапты. «Жолын көру» батырмасын бас.' : 'Робот әлі адасып жүр, тағы үйрету керек.'); };
      const reset = () => { stop(); r = rng(4); n = 0; Q = {}; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) Q[x + ',' + y] = [0, 0, 0, 0]; paint(); place([0, 0]); text.textContent = 'Робот ештеңе білмейді. Мақсатқа жетсе +10, шұңқырға түссе −10, әр қадамға −0,2 ұпай алады.'; };
      const show = () => {
        if (timer) { stop(); return; }
        const way = route(); let i = 0; place(way[0]);
        follow.textContent = 'Тоқтату';
        timer = setInterval(() => {
          if (!svg.getClientRects().length || document.hidden) return stop();
          if (++i >= way.length) { stop(); text.textContent = way.at(-1).join() === goal ? 'Мақсатқа ' + (way.length - 1) + ' қадамда жетті. Бұл бағытты робот жаттығу кезінде үйренді.' : way.at(-1).join() === pit ? 'Шұңқырға түсті. Тағы үйрету керек.' : 'Бір орында айналып қалды. Тағы үйрету керек.'; return; } place(way[i]);
          text.textContent = i + '-қадам. Қалған қадам саны — ' + (way.length - 1 - i) + '.';
        }, 540); };
      const svg = s('svg', { viewBox: '0 0 360 288', class: 'ai-room', role: 'img', 'aria-label': 'Лабиринттегі робот' });
      for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const k = x + ',' + y, rect = s('rect', { x: x * 72 + 3, y: y * 72 + 3, width: 66, height: 66, rx: 9, class: 'tile' + (walls.includes(k) ? ' wall' : k === pit ? ' pit' : k === goal ? ' goal' : '') }), t = s('text', { x: x * 72 + 36, y: y * 72 + 45, 'text-anchor': 'middle', class: 'arrow' }, k === pit ? '−10' : k === goal ? '+10' : ''); cells[k] = [rect, t]; svg.append(rect, t); }
      svg.append(bot);
      box.append(svg, text, h('div', { class: 'st-steps' }, btn('1 талпыныс', () => train(1)), btn('50 талпыныс', () => train(50), true), follow, btn('Қайта бастау', reset))); reset();
    },
    /* 4: кестені тазалау */
    clean(box) {
      const S = [['Бірінші және төртінші жолдарды салыстыр. Бір сауалнаманы екі рет енгізсек, не өзгереді?', [['Айдар', '172', '16', 'Алматы'], ['Дана', '165', '', 'Астана'], ['Ержан', '1,80', '17', 'Алматы'], ['Айдар', '172', '16', 'Алматы'], ['Сара', '168', '160', 'алматы']], []], ['Бір сауалнаманың екі рет енгізілгенін тексердік. Көшірмені алып тастадық.', null, [[3, -1]], 'cut'], ['Өлшем бірлігі ортақ болды: 1,80 метр → 180 см.', null, [[2, 1]], '180'], ['Жазылуы біріздендірілді: «алматы» → «Алматы». Әйтпесе бағдарлама оларды екі бөлек қала деп санайды.', null, [[3, 3]], 'Алматы'], ['Ауытқыған мән түзетілді: оқушы 160 жаста бола алмайды. Сауалнамадан қаралып, 16 деп жазылды.', null, [[3, 2]], '16'], ['Бос орын медианамен толтырылды: 16, 16, 17 сандарының ортасында 16 тұр.', null, [[1, 2]], '16']];
      const states = [S[0][1]]; for (const [, , [[r, c]], v] of S.slice(1)) { const t = states.at(-1).map(x => [...x]); if (v === 'cut') t.splice(r, 1); else t[r][c] = v; states.push(t); }
      const view = h('div'), text = why(), st = stepper(S.length, k => { const now = k && S[k][3] !== 'cut' ? S[k][2][0] : null, next = S[k + 1]?.[2][0]; view.replaceChildren(tableEl(['Аты', 'Бойы, см', 'Жасы', 'Қаласы'], states[k].map(r => r.map(v => v || '?')), (r, c) => now && r === now[0] && c === now[1] ? 'fixed' : next && r === next[0] && (next[1] < 0 || c === next[1]) ? 'flaw' : '')); text.textContent = S[k][0]; });
      box.append(view, text, st.bar); st.go(0);
    },
    median(box) {
      const chart = h('div', { class: 'ai-money' }), text = why();
      const bars = [0, 1, 2, 3, 4].map(i => h('div', {}, h('b'),
        h('i', { style: 'background:' + COLORS[i === 2 ? 0 : i === 4 ? 1 : 2] })));
      chart.append(...bars);
      const paint = largest => {
        const values = [500, 600, 700, 800, largest];
        const avg = mean(values);
        values.forEach((v, i) => {
          bars[i].firstChild.textContent = v;
          bars[i].lastChild.style.height = 100 * v / 10000 + '%';
        });
        text.replaceChildren(h('b', {}, 'Орташа мән — ' + avg + ' ₸. Медиана — 700 ₸. '),
          'Үшінші мән өзгермейді. Соңғы сома 500 теңгеге өссе, орташа мән 100 теңгеге өседі.');
      };
      const sl = slider('Ең үлкен сома', 800, 10000, 100, 9400, paint, v => v + ' ₸');
      box.append(sl.node, chart, text, btn('Бастапқы сома', () => { sl.set(9400); paint(9400); }));
      paint(9400);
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
      const rows = P.map(([name]) => {
        const age = barRow('жасы', COLORS[0]), pay = barRow('жалақысы', COLORS[1]);
        view.append(h('div', { class: 'ai-person' }, h('h4', {}, name), age.node, pay.node));
        return { age, pay };
      });
      const pick = choose(['Бастапқы сандар', 'Қалыпқа келтірілген'], i => {
        P.forEach(([, a, m], j) => {
          const x = (a - 20) / 40, y = (m - 200000) / 300000;
          rows[j].age.set(i ? num(x) : a, i ? x : a / 500000);
          rows[j].pay.set(i ? num(y) : m.toLocaleString('ru-RU'), i ? y : m / 500000);
        });
        const d = (p, q) => i ? Math.hypot((p[1] - q[1]) / 40, (p[2] - q[2]) / 300000) : Math.hypot(p[1] - q[1], p[2] - q[2]);
        text.textContent = i ? 'Екі белгі де 0 мен 1 аралығында. Асан мен Дананың қашықтығы ' + num(d(P[0], P[1])) + ': енді 40 жас айырма ескерілді.' : 'Жалақы мен жас бір шкалада көрсетілген. Жас жолағы тым қысқа. Асан мен Дананың қашықтығы ' + Math.round(d(P[0], P[1])).toLocaleString('ru-RU') + ', оған негізінен жалақы айырмасы әсер етеді.';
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
      const cm = h('div', { class: 'ai-matrix', 'aria-label': 'Жолдар — нақты санат, бағандар — сүзгі шешімі' }), nums = h('div', { class: 'sq-cards ai-cards' }), text = why();
      const paint = t => {
        const m = metrics(P, t); line.style.transform = `translateX(${X(t)}px)`; zone.setAttribute('x', X(t)); zone.setAttribute('width', W - 8 - X(t));
        P.forEach(([v, real], i) => marks[i].classList.toggle('wrong', (v >= t) !== !!real));
        cm.replaceChildren(h('span'), h('b', {}, 'Спам деді'), h('b', {}, 'Өткізді'), h('b', {}, 'Спам'), cell('TP', m.TP, 'ok'), cell('FN', m.FN, 'bad'), h('b', {}, 'Кәдімгі хат'), cell('FP', m.FP, 'bad'), cell('TN', m.TN, 'ok'));
        nums.replaceChildren(...[['Дұрыстық', m.acc], ['Дәлдік', m.pr], ['Толықтық', m.re], ['F1', m.f1]].map(([n, v]) => h('div', {}, h('small', {}, n), h('b', {}, v === null ? '—' : num(v)))));
        text.textContent = 'Анықталған спам саны — ' + m.TP + ' / ' + (m.TP + m.FN) + '. ' +
          'Өтіп кеткен спам саны — ' + m.FN + '. Қате бұғатталған кәдімгі хат саны — ' + m.FP + '.' +
          (m.pr === null ? ' Бірде-бір хат бұғатталмағандықтан, дәлдік анықталмайды.' : '');
      };
      const cell = (n, v, c) => h('div', { class: c }, h('strong', {}, String(v)), h('small', {}, n));
      const sl = slider('Спам деп санау шегі', 0, 1, .01, .5, paint);
      const graph = s('svg', { viewBox: `0 0 ${W} 132`, class: 'ai-plane', role: 'img', 'aria-label': 'Хаттардың спам болу ықтималдығы' }, s('rect', { x: 8, y: 8, width: W - 16, height: 96, class: 'bg' }), zone, line, marks, s('text', { x: 10, y: 124 }, '0'), s('text', { x: W / 2, y: 124, 'text-anchor': 'middle', class: 'name' }, 'спам болу ықтималдығы'), s('text', { x: W - 10, y: 124, 'text-anchor': 'end' }, '1'));
      const key = legend([['k1 sq', 'спам'], ['k0', 'кәдімгі хат'], ['kx', 'модель қателескен']]);
      const thresholds = [.3, .5, .8];
      const preset = choose(thresholds.map(t => num(t)), i => { sl.set(thresholds[i]); paint(sl.get()); }, 'Шекті салыстыр');
      sl.input.addEventListener('input', () => [...preset.bar.children].forEach((b, i) =>
        b.setAttribute('aria-pressed', String(sl.get() === thresholds[i]))));
      box.append(h('div', { class: 'ai-lab' },
        h('div', { class: 'ai-filter' }, sl.node, preset.bar, graph, key),
        h('div', { class: 'ai-controls' }, cm, nums, text)));
      preset.pick(1);
    },
    /* 5: жеткіліксіз және артық үйрену */
    fit(box) {
      const A = DATA.curveTrain, B = DATA.curveTest, P = plane({ xl: 'х', yl: 'у', label: 'Нүктелер және модель сызығы' }), text = why(), bars = h('div', { class: 'ai-bars' });
      const models = Array.from({ length: 8 }, (_, i) => {
        const f = polyfit(A, i + 1);
        const error = pts => mean(pts.map(([x, y]) => (f(x) - y) ** 2));
        return { f, train: error(A), validation: error(B) };
      });
      const scale = Math.max(...models.flatMap(m => [m.train, m.validation]));
      const best = Math.min(...models.map(m => m.validation));
      const trainBar = barRow('оқыту қатесі', COLORS[0]), validBar = barRow('тексеру қатесі', COLORS[1]);
      bars.append(h('div', { class: 'ai-person' }, trainBar.node, validBar.node));
      // Clip the curve at the bounds instead of drawing artificial horizontal segments.
      const clip = s('clipPath', { id: 'ai-fit-window' }, s('rect', {
        x: P.X(0), y: P.Y(10), width: P.X(10) - P.X(0), height: P.Y(0) - P.Y(10)
      }));
      const line = s('path', { class: 'model', 'clip-path': 'url(#ai-fit-window)' });
      P.layer.append(clip, line, ...A.map(p => mark(P, p, 0)), ...B.map(p => mark(P, p, 1)));
      const paint = d => {
        const { f, train, validation } = models[d - 1];
        line.setAttribute('d', Array.from({ length: 201 }, (_, i) => {
          const x = i / 20;
          return (i ? 'L' : 'M') + P.X(x).toFixed(1) + ' ' + P.Y(f(x)).toFixed(1);
        }).join(''));
        trainBar.set(num(train, 3), train / scale);
        validBar.set(num(validation, 3), validation / scale);
        text.textContent = d === 1 ? 'Түзу нүктелердің иілуін көрсете алмайды. Екі жиында да қате үлкен. Бұл — жеткіліксіз үйрену.' :
          validation === best ? 'Тексеру қатесі ең аз. Сызық нүктелердің жалпы бағытын көрсетеді.' :
          validation < best * 2.5 ? 'Екі қате де аз. Күрделілікті арттыру тексеру нәтижесін жақсартпады.' :
          'Оқыту қатесі азайды, ал тексеру қатесі 2-дәрежелі модельмен салыстырғанда өсті. Бұл — артық үйрену белгісі.';
      };
      const sl = slider('Модельдің күрделілігі (көпмүше дәрежесі)', 1, 8, 1, 1, paint, v => String(v));
      box.append(sl.node, P.svg, legend([['k0', 'оқыту деректері'], ['k1 sq', 'тексеру деректері']]), bars, text); paint(1);
    },
    /* 5: айқас тексеру */
    kfold(box) {
      const acc = [.8, .9, .7, .8, .8], rows = acc.map((a, i) => h('div', { class: 'ai-fold' }, h('small', {}, (i + 1) + '-айналым'), acc.map((_, k) => h('span', { class: k === i ? 'test' : '' }, k === i ? 'сынақ' : 'оқыту')), h('b', {}, num(a)))), text = why();
      const st = stepper(6, k => { rows.forEach((r, i) => { r.classList.toggle('wait', i > k); r.classList.toggle('now', i === k); }); text.textContent = k < 5 ? (k + 1) + '-бөлік тексеруге қалды. Дұрыстық — ' + num(acc[k]) + '. Осыған дейінгі орташа мән — ' + num(mean(acc.slice(0, k + 1))) + '.' : 'Орташасы: (0,8 + 0,9 + 0,7 + 0,8 + 0,8) : 5 = ' + num(mean(acc)) + '. Әр үлгі бір рет тексеруге алынды.'; });
      box.append(h('div', { class: 'ai-folds' }, rows), text, st.bar); st.go(0);
    },
    /* 6: түзуді қолмен келтіру */
    line(box) {
      const base = DATA.hours, odd = [5, 30];
      let pts = base, k = 2, b = 55, raf = 0;
      const P = plane({ x: [0, 6], y: [0, 120], xl: 'дайындық уақыты, сағ', yl: 'балл',
        ticksX: [0, 1, 2, 3, 4, 5, 6], ticksY: [0, 20, 40, 60, 80, 100, 120] });
      const out = h('div', { class: 'sq-cards ai-cards three' }), text = why();
      const sample = h('div', { class: 'ai-residual' });
      const point = slider('Мысал нөмірі', 1, base.length, 1, 3, paint, String);
      const sk = slider('Еңіс, k', -10, 15, .125, k, v => { cancelAnimationFrame(raf); k = v; paint(); }, v => num(v, 3));
      const sb = slider('Бос мүше, b', 20, 90, .125, b, v => { cancelAnimationFrame(raf); b = v; paint(); }, v => num(v, 3));
      const card = (name, value) => h('div', {}, h('small', {}, name), h('b', {}, value));
      function paint() {
        const f = x => k * x + b;
        const end = k > 0 ? Math.min(6, (120 - b) / k) : k < 0 ? Math.min(6, -b / k) : 6;
        const focus = point.get() - 1;
        const [x, y] = pts[focus];
        P.layer.replaceChildren(...pts.map(([x, y]) => s('line', { x1: P.X(x), x2: P.X(x), y1: P.Y(y), y2: P.Y(P.clip(f(x))), class: 'gap' })),
          s('line', { x1: P.X(0), y1: P.Y(b), x2: P.X(end), y2: P.Y(f(end)), class: 'model' }),
          ...pts.map((p, i) => mark(P, p, p === odd ? 1 : 0, i === focus ? 'big' : '')),
          s('circle', { cx: P.X(x), cy: P.Y(P.clip(f(x))), r: 12, fill: 'none', stroke: COLORS[2], 'stroke-width': 2 }));
        const e = mse(pts, k, b), o = ols(pts), m = mse(pts, o.k, o.b);
        out.replaceChildren(card('Болжам', 'ŷ = ' + num(k, 3) + 'x + ' + num(b, 3)), card('MSE', num(e)), card('Ең аз MSE', num(m)));
        sample.replaceChildren(h('b', {}, x + ' сағ · Қалдық '), y + ' − (' + num(f(x), 3) + ') = ' + num(y - f(x), 3));
        text.textContent = e - m < 1e-8 ? 'Осы дерек үшін ең кіші орташа квадраттық қатеге жеттің.' :
          pts.some(([t]) => f(t) < 0 || f(t) > 120) ? 'Болжамның бір бөлігі графиктен тыс жатыр. Еңісті нөлге жақындат.' :
          'Қызыл кесінді нақты балл мен болжамның айырмасын көрсетеді. MSE мәнін азайтып көр.';
      }
      function best() {
        cancelAnimationFrame(raf);
        const o = ols(pts), k0 = k, b0 = b, t0 = performance.now();
        const go = t => {
          const q = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / 800));
          const e = 1 - (1 - q) ** 3;
          sk.set(k0 + (o.k - k0) * e);
          sb.set(b0 + (o.b - b0) * e);
          k = sk.get(); b = sb.get(); paint();
          if (q < 1) raf = requestAnimationFrame(go);
        };
        raf = requestAnimationFrame(go);
      }
      const oddBtn = btn('Ауытқу қосу', () => {
        cancelAnimationFrame(raf);
        pts = pts === base ? [...base, odd] : base;
        oddBtn.textContent = pts === base ? 'Ауытқуды алып тастау' : 'Ауытқу қосу';
        point.input.max = pts.length;
        point.set(pts === base ? 3 : pts.length);
        paint();
      });
      box.append(h('div', { class: 'st-fields' }, sk.node, sb.node), P.svg, out, point.node, sample, text,
        h('div', { class: 'st-steps' }, btn('Ең жақсы түзуді табу', best, true), oddBtn));
      paint();
    },
    /* 6: болжам және оның шегі */
    predict(box) {
      const o = ols(DATA.hours), P = plane({ x: [0, 12], y: [20, 140], xl: 'дайындық уақыты, сағ', yl: 'балл', ticksX: [0, 2, 4, 6, 8, 10, 12], ticksY: [20, 60, 100, 140] }), text = why();
      P.area.append(s('rect', { x: P.X(1), y: P.Y(140), width: P.X(5) - P.X(1), height: P.Y(20) - P.Y(140), class: 'known' }));
      const way = s('path', { class: 'guide' }), dot = s('circle', { r: 8, class: 'pt big c2' }); P.layer.append(s('line', { x1: P.X(0), y1: P.Y(100), x2: P.X(12), y2: P.Y(100), class: 'limit' }), s('line', { x1: P.X(0), y1: P.Y(o.b), x2: P.X(12), y2: P.Y(o.b + 12 * o.k), class: 'model' }), ...DATA.hours.map(p => mark(P, p, 0)), way, dot);
      const paint = x => { const y = o.k * x + o.b; way.setAttribute('d', `M${P.X(x)} ${P.Y(20)}V${P.Y(y)}H${P.X(0)}`); dot.style.transform = `translate(${P.X(x)}px,${P.Y(y)}px)`; text.textContent = '7,5 · ' + num(x, 1) + ' + 41,5 = ' + num(y) + ' балл. ' + (y > 100 ? 'Емтиханда 100-ден артық балл жоқ. Модель өзі көрмеген аймақта қисынсыз жауап берді.' : x > 5 || x < 1 ? 'Экстраполяция. Бұл уақыт 1–5 сағат аралығынан тыс жатыр.' : 'Интерполяция. Бұл уақыт 1–5 сағат аралығында. Нақты балл болжамнан өзгеше болуы мүмкін.'); };
      const sl = slider('Сағат', 0, 12, .5, 3.5, paint, v => num(v, 1)); box.append(sl.node, P.svg, text, h('div', { class: 'st-steps' }, [3.5, 6, 12].map(x =>
        btn(num(x) + ' сағ', () => { sl.set(x); paint(x); })))); paint(3.5);
    },
    /* 7: k-жақын көршілер */
    knn(box) {
      const sets = [DATA.exampleFilms, DATA.films];
      let pts, q, zones = false;
      const P = plane({ xl: 'күлкілі сәттер', yl: 'шайқас сәттері', H: 442, label: 'Фильмнің орнын графиктен немесе жебелермен таңда' });
      const text = why(), votes = h('div', { class: 'ai-votes' }), near = h('div', { class: 'ai-neighbors' });
      const sl = slider('Көршілер саны, k', 1, 5, 2, 3, paint, String);
      const mode = choose(['5 фильм', '16 фильм'], i => {
        pts = sets[i];
        sl.input.max = pts.length === 5 ? 5 : 15;
        sl.set(3); q = i ? [5, 5] : [4, 4]; shade(); paint();
      }, 'Фильмдерді таңда');
      const letter = p => String.fromCharCode(65 + pts.indexOf(p));
      // Two compact paths rather than a DOM element for every sample on the grid.
      let regionKey;
      function shade() {
        const k = sl.get(), key = [zones, pts.length, k].join();
        if (key === regionKey) return;
        regionKey = key;
        P.area.replaceChildren();
        if (!zones) return;
        const paths = ['', ''], size = P.X(.25) - P.X(0) + .4;
        for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) {
          const cls = knn(pts, [(i + .5) / 4, (j + .5) / 4], k).cls;
          paths[cls] += 'M' + P.X(i / 4) + ' ' + P.Y((j + 1) / 4) + 'h' + size + 'v' + size + 'h-' + size + 'Z';
        }
        P.area.append(...paths.map((d, i) => s('path', { d, fill: PALE[i] })));
      }
      function paint() {
        const k = sl.get(), r = knn(pts, q, k);
        shade();
        P.layer.replaceChildren(...r.near.map(({ p }) => s('line', { x1: P.X(q[0]), y1: P.Y(q[1]), x2: P.X(p[0]), y2: P.Y(p[1]), class: 'link' })),
          ...pts.map(p => mark(P, p, p[2], r.near.some(n => n.p === p) ? 'near' : '')),
          ...pts.map(p => s('text', { x: P.X(p[0]), y: P.Y(p[1]) - 12, 'text-anchor': 'middle', class: 'tag' }, letter(p))),
          s('g', { class: 'query k' + r.cls, transform: 'translate(' + P.X(q[0]) + ' ' + P.Y(q[1]) + ')' },
            s('circle', { r: 11 }), s('text', { y: 6, 'text-anchor': 'middle' }, '?')));
        votes.replaceChildren(h('span', {}, 'Комедия · ' + r.ones), h('span', {}, 'Боевик · ' + r.zeros));
        near.replaceChildren(...r.near.map(({ p, d }) => h('span', { class: 'class-' + p[2] }, letter(p) + ' · ' + num(d))));
        text.replaceChildren('Жаңа фильм (' + q.map(x => num(x)).join('; ') + '). Көпшілік дауыспен таңдалған жанр — ', h('b', {}, r.cls ? 'комедия' : 'боевик'), '.');
      }
      function place(p) {
        q = p.map(v => Math.max(0, Math.min(10, Math.round(v * 2) / 2)));
        paint();
      }
      P.svg.classList.add('tap');
      P.svg.addEventListener('click', e => place(P.at(e)));
      const z = btn('Аймақтарды көрсету', () => {
        zones = !zones; z.textContent = zones ? 'Аймақтарды жасыру' : 'Аймақтарды көрсету'; shade();
      });
      const arrows = [['←', -.5, 0], ['→', .5, 0], ['↑', 0, .5], ['↓', 0, -.5]].map(([t, x, y]) => {
        const b = btn(t, () => place([q[0] + x, q[1] + y]));
        b.setAttribute('aria-label', 'Жаңа фильмді жылжыту ' + t); return b;
      });
      box.append(mode.bar, sl.node, P.svg, legend([['k1 sq', 'комедия'], ['k0', 'боевик'], ['kq', 'жаңа фильм']]),
        h('div', { class: 'st-steps' }, arrows, z), votes, text, h('h4', {}, 'Көрші және оған дейінгі қашықтық'), near);
      mode.pick(0);
    },
    /* 7: екі нүктенің қашықтығы */
    distance(box) {
      const A = [1, 1]; let B = [5, 4]; const P = plane({ x: [0, 8], y: [0, 6], ticksX: [0, 1, 2, 3, 4, 5, 6, 7, 8], ticksY: [0, 1, 2, 3, 4, 5, 6], xl: 'х', yl: 'у', H: 346, label: 'A және B нүктелерінің арасы' }), out = h('p', { class: 'ai-calc', 'aria-live': 'polite' });
      const paint = () => { const dx = B[0] - A[0], dy = B[1] - A[1], T = (x, y, t, c = '') => s('text', { x, y, 'text-anchor': 'middle', class: 'tag ' + c }, t); P.layer.replaceChildren(...[s('line', { x1: P.X(A[0]), y1: P.Y(A[1]), x2: P.X(B[0]), y2: P.Y(A[1]), class: 'leg' }), s('line', { x1: P.X(B[0]), y1: P.Y(A[1]), x2: P.X(B[0]), y2: P.Y(B[1]), class: 'leg' }), s('line', { x1: P.X(A[0]), y1: P.Y(A[1]), x2: P.X(B[0]), y2: P.Y(B[1]), class: 'model' }), mark(P, A, 0, 'big'), mark(P, B, 1, 'big'), T(P.X(A[0]) - 14, P.Y(A[1]) + 18, 'A'), T(P.X(B[0]) + 16, P.Y(B[1]) - 9, 'B'), dx ? T(P.X((A[0] + B[0]) / 2), P.Y(A[1]) + 18, String(dx)) : null, dy ? T(P.X(B[0]) + 15, P.Y((A[1] + B[1]) / 2) + 5, String(dy)) : null].filter(Boolean)); out.replaceChildren('d = √(' + dx + '² + ' + dy + '²) = √' + (dx * dx + dy * dy) + (Number.isInteger(Math.hypot(dx, dy)) ? ' = ' : ' ≈ '), h('b', {}, num(Math.hypot(dx, dy)))); };
      const x = slider('B нүктесінің x мәні', 1, 7, 1, 5, v => { B[0] = v; paint(); }, String);
      const y = slider('B нүктесінің y мәні', 1, 5, 1, 4, v => { B[1] = v; paint(); }, String);
      P.svg.classList.add('tap');
      P.svg.addEventListener('click', e => {
        const [a, b] = P.at(e);
        x.set(Math.round(a)); y.set(Math.round(b));
        B = [x.get(), y.get()]; paint();
      });
      box.append(h('div', { class: 'st-fields' }, x.node, y.node), P.svg, out); paint();
    },
    /* 8: ағаш бойымен жүру */
    tree(box) {
      const N = { a: ['Жаңбыр жауып тұр ма?', 215, 34, 'b', 'c'], b: ['Қолшатыр ал', 90, 134], c: ['Аспан бұлтты ма?', 300, 134, 'd', 'e'], d: ['Жаңбыр күтіле ме?', 192, 234, 'f', 'g'], e: ['Қолшатыр алма', 375, 234], f: ['Қолшатыр ал', 92, 330], g: ['Қолшатыр алма', 292, 330] };
      let way = ['a']; const text = why(), svg = s('svg', { viewBox: '0 0 440 366', class: 'ai-tree', role: 'img', 'aria-label': 'Қолшатыр алу туралы шешім ағашы' }), edges = {}, nodes = {};
      for (const k in N) { const [, x, y, yes, no] = N[k]; [[yes, 'иә'], [no, 'жоқ']].forEach(([t, w]) => { if (!t) return; const [, x2, y2] = N[t]; edges[t] = s('g', { class: 'edge' }, s('path', { d: `M${x} ${y + 20}C${x} ${y + 60} ${x2} ${y2 - 60} ${x2} ${y2 - 22}` }), s('text', { x: (x + x2) / 2 + (x2 < x ? -16 : 18), y: (y + y2) / 2 + 2, 'text-anchor': 'middle' }, w)); svg.append(edges[t]); }); }
      for (const k in N) { const [t, x, y, yes] = N[k], w = yes ? 196 : 126; nodes[k] = s('g', { class: 'node ' + (yes ? 'q' : /алма/.test(t) ? 'leaf no' : 'leaf yes') }, s('rect', { x: x - w / 2, y: y - 20, width: w, height: 40, rx: yes ? 20 : 8 }), s('text', { x, y: y + 5, 'text-anchor': 'middle' }, t)); svg.append(nodes[k]); }
      const yes = btn('Иә', () => step(3), true), no = btn('Жоқ', () => step(4), true), again = btn('Қайта бастау', () => { way = ['a']; paint(); });
      const back = btn('Артқа', () => { if (way.length > 1) way.pop(); paint(); });
      const step = i => { way.push(N[way.at(-1)][i]); paint(); };
      const paint = () => { const at = N[way.at(-1)], end = !at[3]; for (const k in N) { nodes[k].classList.toggle('on', way.includes(k)); nodes[k].classList.toggle('now', way.at(-1) === k); edges[k]?.classList.toggle('on', way.includes(k)); } back.disabled = way.length === 1; yes.disabled = no.disabled = end; text.textContent = end ? 'Жапыраққа жеттің: «' + at[0] + '». Ол үшін ' + (way.length - 1) + ' сұрақ жеткілікті болды.' : at[0]; };
      box.append(svg, text, h('div', { class: 'st-steps' }, yes, no, back, again)); paint();
    },
    /* 8: қай сұрақ жақсы бөледі */
    gini(box) {
      const Y = [1, 1, 1, 1, 1, 1, 0, 0, 0, 0], Q = [['Үй жұмысын орындай ма?', [1, 1, 1, 1, 1, 0, 1, 0, 0, 0]], ['Сабаққа ерте келе ме?', [1, 1, 1, 1, 0, 0, 1, 1, 0, 0]], ['Көзілдірік таға ма?', [1, 1, 1, 0, 0, 0, 1, 1, 0, 0]]];
      const view = h('div', { class: 'ai-two' }), text = why(), group = (title, ys) => { const p = ys.filter(Boolean).length; return h('div', { class: 'ai-side' }, h('h4', {}, title), h('div', { class: 'ai-people' }, [...ys].sort((a, b) => b - a).map(y => h('i', { class: y ? 'k0' : 'k1 sq' }))), h('p', {}, p + ' өтті, ' + (ys.length - p) + ' өте алмады'), h('p', { class: 'ai-sum' }, 'Джини = ', h('b', {}, num(gini(ys), 3)))); };
      const res = Q.map(([, a]) => { const L = Y.filter((_, i) => a[i]), R = Y.filter((_, i) => !a[i]); return [L, R, (L.length * gini(L) + R.length * gini(R)) / 10]; }), best = Math.min(...res.map(r => r[2]));
      const pick = choose(Q.map(q => q[0]), i => { const [L, R, g] = res[i]; view.replaceChildren(group('Иә: ' + L.length + ' оқушы', L), group('Жоқ: ' + R.length + ' оқушы', R)); text.replaceChildren(
        h('b', {}, 'Джинидің өзгерісі: 0,48 → ' + num(g, 3)), h('br'),
        L.length + '/10 × ' + num(gini(L), 3) + ' + ' + R.length + '/10 × ' + num(gini(R), 3) + ' ≈ ' + num(g, 3),
        h('br'), 'Азаюы — ' + num(.48 - g, 3), '. ' + (g === best ? 'Бұл — үш сұрақтың ішіндегі ең жақсысы, ағаш осыдан басталады.' : g > .479 ? 'Екі топтағы үлестер бірдей. Бұл сұрақ берілген мысалдарды жақсырақ ажыратпайды.' : 'Аздап жақсарды, бірақ бұдан жақсы сұрақ бар.')); }, 'Сұрақты таңда');
      box.append(pick.bar, view, legend([['k0', 'емтиханнан өтті'], ['k1 sq', 'өте алмады']]), text); pick.pick(1);
    },
    /* 8: ағаштың тереңдігі */
    depth(box) {
      const A = DATA.treeTrain, B = DATA.treeTest, P = plane({ xl: '1-белгі', yl: '2-белгі', label: 'Шешім ағашы бөлген аймақтар' }), text = why(), nums = h('div', { class: 'sq-cards ai-cards two' }); const acc = (t, d) => d.filter(p => treeClass(t, p) === p[2]).length / d.length, tests = Array.from({ length: 9 }, (_, d) => acc(cart(A, d), B)), top = Math.max(...tests);
      const areas = (t, x0, x1, y0, y1) => t.a === undefined ? [s('rect', { x: P.X(x0), y: P.Y(y1), width: P.X(x1) - P.X(x0), height: P.Y(y0) - P.Y(y1), class: 'cellarea', fill: PALE[t.cls] })] : t.a ? [...areas(t.L, x0, x1, y0, t.t), ...areas(t.R, x0, x1, t.t, y1)] : [...areas(t.L, x0, t.t, y0, y1), ...areas(t.R, t.t, x1, y0, y1)];
      P.layer.append(...A.map(p => mark(P, p, p[2])));
      const paint = d => { const t = cart(A, d), r = areas(t, 0, 10, 0, 10); P.area.replaceChildren(...r); const a = acc(t, A), b = tests[d]; nums.replaceChildren(h('div', {}, h('small', {}, 'Оқыту жиынында'), h('b', {}, pct(a))), h('div', {}, h('small', {}, 'Тексеру жиынында'), h('b', {}, pct(b)))); text.textContent = 'Жапырақ саны — ' + r.length + '. ' + (d === 0 ? 'Сұрақ жоқ. Модель барлық нүктеге ең жиі кездесетін сыныпты тағайындайды.' :
          b === top ? 'Осы мысалда тексеру жиынындағы ең жоғары нәтиже осы тереңдікте.' :
          a === 1 ? 'Оқыту жиынында қате жоқ. Бірақ тексеру нәтижесі 2-деңгейдегіден төмен. Бұл артық үйренудің белгісі.' :
          d > 2 ? 'Аймақтар ұсақталды. 2-деңгеймен салыстырғанда оқытудағы көрсеткіш артты, ал тексеруде төмендеді.' :
          'Бір сұрақ нүктелерді екі аймаққа бөлді. Дұрыстық әлі өзгермеді.');
      };
      const sl = slider('Тереңдік шегі', 0, 8, 1, 0, paint, String);
      box.append(sl.node, P.svg, nums, text); paint(0);
    },
    /* 9: K-means қадамдап */
    kmeans(box) {
      const pts = DATA.shop;
      const P = plane({ xl: 'келу жиілігі', yl: 'бір жолғы шығын', H: 442, label: 'Сатып алушылар мен топ орталықтары' });
      const text = why(), stats = h('div', { class: 'ai-neighbors' });
      const phases = ['Бастау', 'Топтау', 'Жылжыту', 'Аяқтау'].map(t => h('span', {}, t));
      const dots = pts.map(p => mark(P, p, 0));
      const threads = pts.map(p => s('line', { x1: P.X(p[0]), y1: P.Y(p[1]), class: 'thread' }));
      const stars = COLORS.map((color, i) => s('g', { class: 'center', style: 'color:' + color },
        s('circle', { r: 13 }), s('text', { y: 5, 'text-anchor': 'middle', class: 'tag' }, i + 1)));
      P.layer.append(...threads, ...dots, ...stars);
      let seed = 7, player;
      function reset(k) {
        player?.pause();
        const frames = clusterSteps(pts, startCenters(pts, k, rng(seed)));
        const paint = i => {
          const { cs, own, phase, turn, changes, loss } = frames[i];
          phases.forEach((p, n) => p.classList.toggle('now', n === phase));
          dots.forEach((dot, j) => {
            const edge = threads[j];
            dot.style.fill = own ? COLORS[own[j]] : '#8b9bab';
            edge.style.opacity = own ? '.55' : '0';
            if (!own) return;
            const c = cs[own[j]];
            edge.setAttribute('stroke', COLORS[own[j]]);
            edge.setAttribute('x2', P.X(c[0])); edge.setAttribute('y2', P.Y(c[1]));
          });
          stars.forEach((star, j) => {
            star.style.display = j < k ? '' : 'none';
            if (j < k) star.style.transform = 'translate(' + P.X(cs[j][0]) + 'px,' + P.Y(cs[j][1]) + 'px)';
          });
          stats.replaceChildren(...cs.map((_, j) => h('span', { style: 'border-color:' + COLORS[j] },
            (j + 1) + '-топ · ' + (own ? own.filter(c => c === j).length : 0))),
            h('b', {}, 'SSE = ' + (own ? num(loss, 1) : '—')));
          text.textContent = phase === 0 ? k + ' бастапқы орталық таңдалды. Нүктелер әлі топтарға бөлінген жоқ.' :
            turn + '-айналым. ' + (phase === 3 ? 'Топ құрамы өзгермеді. Алгоритм тоқтады.' :
            phase === 2 ? 'Орталықтар жаңарды. Әр координата — топтағы сол белгінің орташа мәні.' :
            turn === 1 ? 'Әр нүкте ең жақын орталыққа қосылды.' : 'Тобын ауыстырған нүктелер саны — ' + changes + '.');
        };
        const old = player;
        player = stepper(frames.length, paint, 2400);
        if (old) old.bar.replaceWith(player.bar);
        else box.append(player.bar);
        player.go(0);
      }
      const sl = slider('Топ саны, k', 2, 5, 1, 3, reset, String);
      const finish = btn('Соңына дейін', () => player.finish());
      box.append(sl.node, h('div', { class: 'ai-phases' }, phases), P.svg, stats, text);
      reset(3);
      box.append(h('div', { class: 'st-steps' }, finish, btn('Басқа бастапқы нүкте', () => { seed++; reset(sl.get()); })));
    },
    numberline(box) {
      const pts = [2, 4, 10, 12].map(v => [v, 0]);
      const frames = clusterSteps(pts, pts.slice(0, 2));
      const X = x => 32 + (x - 2) * 35;
      const values = pts.map(([v]) => s('g', { transform: 'translate(' + X(v) + ' 92)' },
        s('circle', { r: 18 }), s('text', { y: 6, 'text-anchor': 'middle' }, v)));
      const centers = [0, 1].map(i => s('g', { class: 'ai-pointer' },
        s('path', { d: 'M-11 32H11L0 49Z', fill: COLORS[i] }),
        s('text', { y: 23, 'text-anchor': 'middle' })));
      const svg = s('svg', { viewBox: '0 0 414 133', class: 'ai-numberline', role: 'img',
        'aria-label': '2, 4, 10 және 12 сандарын екі топқа бөлу' },
        s('path', { d: 'M10 92H404', stroke: '#a7bfc1', 'stroke-width': 3 }), values, centers);
      const text = why();
      const notes = ['Екі орталықтың бастапқы мәндері — 2 және 4.',
        '4 саны екінші орталықпен дәл келеді. 10 мен 12 де соған жақын.',
        'Екінші орталық (4 + 10 + 12) / 3 ≈ 8,67 мәніне жылжыды.',
        '4 саны енді 2-ге жақын. Ол бірінші топқа ауысты.',
        'Бірінші топтың ортасы — 3, екіншісінікі — 11.',
        'Топтар өзгермеді. Төрт санның әрқайсысы өз орталығынан бір бірлікке алшақ.'];
      const st = stepper(frames.length, i => {
        const { cs, own, loss } = frames[i];
        values.forEach((g, j) => { g.firstChild.style.fill = own ? PALE[own[j]] : '#e5edf5'; });
        centers.forEach((g, j) => {
          g.style.transform = 'translateX(' + X(cs[j][0]) + 'px)';
          g.lastChild.textContent = num(cs[j][0]);
        });
        text.replaceChildren(notes[i], own ? h('b', {}, ' SSE ≈ ' + num(loss) + '.') : '');
      });
      box.append(svg, text, st.bar); st.go(0);
    },
    /* 9: шынтақ әдісі */
    elbow(box) {
      const pts = DATA.shop, vals = Array.from({ length: 7 }, (_, i) => { let m = Infinity; for (let t = 1; t <= 30; t++) m = Math.min(m, sse(pts, kmeans(pts, startCenters(pts, i + 1, rng(t * 7 + i))))); return m; }), top = Math.ceil(vals[0] / 100) * 100;
      const P = plane({ x: [.5, 7.5], y: [0, top], ticksX: [1, 2, 3, 4, 5, 6, 7], ticksY: [0, top / 4, top / 2, top * 3 / 4, top], xl: 'топтар саны, k', yl: '', H: 300 }), text = why(), dots = vals.map((v, i) => s('circle', { cx: P.X(i + 1), cy: P.Y(v), r: 7, class: 'pt c0 hit', onclick: () => sl.pick(i) }));
      P.layer.append(s('path', { d: vals.map((v, i) => (i ? 'L' : 'M') + P.X(i + 1) + ' ' + P.Y(v)).join(''), class: 'model' }), ...dots);
      const sl = choose(vals.map((_, i) => 'k = ' + (i + 1)), i => { dots.forEach((d, j) => d.classList.toggle('big', i === j)); const drop = i ? (1 - vals[i] / vals[i - 1]) * 100 : 0; text.textContent = 'SSE = ' + num(vals[i], 1) + '. ' + (!i ? 'Барлық нүкте бір топта.' : 'Алдыңғысынан ' + Math.round(drop) + '% азайды. ' + (i === 2 ? 'Осыдан кейін қисықтың көлбеулігі күрт азаяды. Бұл деректе k = 3 орынды.' : i < 2 ? 'Әлі көп азайып жатыр, топ қосқан тиімді.' : 'Енді жаңа топ аз пайда береді.')); }, 'Топ саны');
      box.append(h('h4', {}, 'Топ санына қарай SSE мәні'), sl.bar, P.svg, text); sl.pick(2);
    }
  };
  document.querySelectorAll('[data-ai]').forEach(box => {
    const data = box.querySelector('script'), run = demos[box.dataset.ai]; box.querySelector('noscript')?.remove();
    if (!run) { console.error('модель жоқ: ' + box.dataset.ai); return; }
    run(box, data ? JSON.parse(data.textContent) : undefined);
    // Keep controls next to the illustration on wide screens, in reading order on phones.
    const diagram = box.querySelector(':scope > :is(.ai-plane,.ai-room,.ai-tree,.ai-rings)');
    if (diagram) {
      const group = h('div', { class: 'ai-lab' });
      diagram.before(group);
      const controls = h('div', { class: 'ai-controls' });
      while (diagram.nextSibling) controls.append(diagram.nextSibling);
      group.append(diagram, controls);
    }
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
