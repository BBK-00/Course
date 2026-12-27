/* Топты талдау: диаграммалар (формуламен есептелген, ЖИ жоқ) және келесі 2 сабаққа болжам. Сервер: /api/teacher/classes/insights */
window.TeacherInsights = function ({ h, btn, api, toast, openJournal }) {
  const NS = 'http://www.w3.org/2000/svg';
  const fmt = new Intl.NumberFormat('kk-KZ', { maximumFractionDigits: 1 });
  const dm = date => date.slice(8, 10) + '.' + date.slice(5, 7);
  const band = (score, threshold) => score >= 90 ? 'high' : score >= 75 ? 'good' : score >= threshold ? 'mid' : 'low';
  const BIN_COLORS = ['#e6a291', '#ecd391', '#ecd391', '#9cc5b1', '#7fb29b', '#4b806c'];
  const RISK = { high: ['Қауіпті', 'low'], mid: ['Назар аудару', 'mid'], low: ['Тұрақты', 'high'] };
  const state = { course: 0, student: 0, courses: null };

  const svg = (tag, attrs = {}, kids = []) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, v);
    for (const kid of [].concat(kids)) if (kid) el.append(kid);
    return el;
  };
  const title = text => svg('title', {}, document.createTextNode(text));
  const card = (heading, note, ...body) => h('section', { class: 'workspace-card ins-card' }, [h('div', { class: 'ins-head' }, [h('h2', { text: heading }), note ? h('small', { text: note }) : null]), ...body]);
  const empty = text => h('p', { class: 'workspace-empty', text });

  /* Сызықты диаграмма: series = [{name,color,values:[number|null],dash}] */
  function lineChart(labels, series, threshold) {
    const W = 640, H = 230, L = 34, R = 12, T = 12, B = 30, n = labels.length;
    const x = i => n < 2 ? (L + W - R) / 2 : L + i * (W - L - R) / (n - 1), y = v => T + (100 - v) * (H - T - B) / 100;
    const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ins-svg', role: 'img', 'aria-label': 'Орташа баллдың сабақ бойынша өзгерісі' });
    for (const g of [0, 25, 50, 75, 100]) {
      root.append(svg('line', { x1: L, x2: W - R, y1: y(g), y2: y(g), stroke: '#eef4f2' }), svg('text', { x: L - 6, y: y(g) + 4, 'text-anchor': 'end', class: 'ins-axis' }, document.createTextNode(String(g))));
    }
    root.append(svg('line', { x1: L, x2: W - R, y1: y(threshold), y2: y(threshold), stroke: '#b42318', 'stroke-dasharray': '5 4' }),
      svg('text', { x: W - R, y: y(threshold) - 4, 'text-anchor': 'end', class: 'ins-axis', fill: '#b42318' }, document.createTextNode('шек ' + threshold)));
    const step = Math.ceil(n / 12);
    labels.forEach((label, i) => { if (i % step === 0) root.append(svg('text', { x: x(i), y: H - 10, 'text-anchor': 'middle', class: 'ins-axis' }, document.createTextNode(label))); });
    for (const s of series) {
      let d = '';
      s.values.forEach((v, i) => { if (v === null || v === undefined) return; d += (d ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); });
      root.append(svg('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-dasharray': s.dash || null }));
      s.values.forEach((v, i) => { if (v !== null && v !== undefined) root.append(svg('circle', { cx: x(i), cy: y(v), r: 3.5, fill: s.color }, title(s.name + ' · ' + labels[i] + ' · ' + fmt.format(v)))); });
    }
    return root;
  }

  function histogram(bins) {
    const W = 420, H = 190, B = 26, T = 18, max = Math.max(1, ...bins.map(b => b.count)), bw = W / bins.length;
    const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ins-svg', role: 'img', 'aria-label': 'Студенттердің орташа баллдары бойынша бөліну' });
    bins.forEach((b, i) => {
      const bh = (H - B - T) * b.count / max, bx = i * bw + 8;
      root.append(svg('rect', { x: bx, y: H - B - bh, width: bw - 16, height: Math.max(bh, 1), rx: 5, fill: BIN_COLORS[i] }, title(b.lo + '–' + b.hi + ': ' + b.count + ' студент')),
        svg('text', { x: bx + (bw - 16) / 2, y: H - B - bh - 5, 'text-anchor': 'middle', class: 'ins-num' }, document.createTextNode(String(b.count))),
        svg('text', { x: bx + (bw - 16) / 2, y: H - 8, 'text-anchor': 'middle', class: 'ins-axis' }, document.createTextNode(b.lo + '–' + b.hi)));
    });
    return root;
  }

  function donut(parts) {
    const total = parts.reduce((a, p) => a + p.value, 0) || 1, R = 52, C = 2 * Math.PI * R;
    let offset = 0;
    const root = svg('svg', { viewBox: '0 0 140 140', class: 'ins-donut', role: 'img', 'aria-label': 'Қатысу және қалған сабақтар' });
    root.append(svg('circle', { cx: 70, cy: 70, r: R, fill: 'none', stroke: '#eef4f2', 'stroke-width': 22 }));
    for (const p of parts) {
      const len = C * p.value / total;
      if (p.value) root.append(svg('circle', { cx: 70, cy: 70, r: R, fill: 'none', stroke: p.color, 'stroke-width': 22, 'stroke-dasharray': `${len} ${C - len}`, 'stroke-dashoffset': -offset, transform: 'rotate(-90 70 70)' }, title(p.name + ': ' + p.value)));
      offset += len;
    }
    return root;
  }

  const bars = (rows, color, max) => h('div', { class: 'ins-bars' }, rows.map(r => h('div', { class: 'ins-bar' }, [
    h('span', { class: 'ins-bar-name', text: r.name, title: r.name }),
    h('span', { class: 'ins-bar-track' }, h('i', { style: `width:${Math.max(2, r.value / max * 100)}%;background:${r.color || color}` })),
    h('b', { text: r.label ?? String(r.value) })])));

  const short = text => text.length > 22 ? text.slice(0, 21) + '…' : text;
  function heatmap(a, view, student) {
    const head = [h('th', { class: 'ins-heat-name', text: 'Студент' }), ...a.topics.map(t => h('th', { title: (t.n ? t.n + '. ' : '') + t.title, class: 'ins-heat-topic' }, h('span', { text: (t.n ? t.n + '. ' : '') + short(t.title || dm(t.date)) }))), h('th', { text: 'Орт.' })];
    const rows = view.students.map(s => h('tr', {}, [
      h('th', { class: 'ins-heat-name' }, h('button', { type: 'button', class: 'student-ai', on: { click: () => student(s.id) } }, s.name)),
      ...a.topics.map(t => {
        const r = t.results.find(x => x.id === s.id);
        const has = r && (r.score !== null || r.mark);
        const text = !has ? '' : r.score !== null ? String(Math.round(r.score)) : r.mark === 'ж' ? 'н' : 'қ';
        return h('td', { class: has ? 'jc ' + (r.score !== null ? band(r.score, view.threshold) : r.mark === 'ж' ? 'abs' : 'ret') : '', title: has ? (r.score ?? (r.mark === 'ж' ? 'Себепсіз қалған' : 'Себеппен қалған')) + ' · ' + t.title : '', text });
      }),
      h('td', { class: 'ins-heat-avg', text: view.summary[s.id]?.avg == null ? '—' : fmt.format(view.summary[s.id].avg) })]));
    return h('div', { class: 'ins-scroll', tabindex: '0', 'aria-label': 'Студент және тақырып бойынша баллдар' }, h('table', { class: 'ins-heat' }, [h('thead', {}, h('tr', {}, head)), h('tbody', {}, rows)]));
  }

  const STATUS = { good: ['Меңгерілген', 'high'], mid: ['Орташа', 'mid'], hard: ['Қиын', 'low'], none: ['Баға жоқ', 'abs'] };
  /* Тақырыптар бойынша талдау: қиыны жоғарыда, тақырыпты бассаң студенттері ашылады */
  function topicsCard(a, view) {
    const detail = h('div', { class: 'ins-topic-detail' });
    const sorters = {
      n: (x, y) => (x.n ? 0 : 1) - (y.n ? 0 : 1) || (x.n || 0) - (y.n || 0) || String(x.date).localeCompare(String(y.date)),
      hard: (x, y) => (x.avg ?? 101) - (y.avg ?? 101),
      good: (x, y) => (y.avg ?? -1) - (x.avg ?? -1)
    };
    const state = { sort: 'n', status: '' };
    const list = h('div', { class: 'ins-topics' });
    const paintList = () => {
      const rows = a.topics.filter(t => t.n && (!state.status || t.status === state.status)).sort(sorters[state.sort]);
      detail.replaceChildren(); openId = '';
      list.replaceChildren(...(rows.length ? rows.map(rowOf) : [h('p', { class: 'workspace-empty', text: 'Бұл сүзгі бойынша тақырып жоқ.' })]));
    };
    const select = (label, options, key) => h('label', { class: 'workspace-filter ins-filter' }, [h('span', { text: label }),
      h('select', { class: 'field', on: { change: e => { state[key] = e.target.value; paintList(); } } }, options.map(([value, text]) => h('option', { value, text, selected: state[key] === value })))]);
    const filters = h('div', { class: 'ins-filters' }, [
      select('Реті', [['n', 'Тақырып нөмірі бойынша'], ['hard', 'Қиыны бірінші'], ['good', 'Жақсысы бірінші']], 'sort'),
      select('Күйі', [['', 'Барлығы'], ['hard', 'Қиын'], ['mid', 'Орташа'], ['good', 'Меңгерілген'], ['none', 'Баға жоқ']], 'status')]);
    let openId = '';
    const rowOf = t => {
      const total = Math.max(1, t.graded + t.spread.missed);
      const seg = (n, cls) => n ? h('i', { class: cls, style: 'flex:' + n, title: n }) : null;
      const row = h('button', { type: 'button', class: 'ins-topic', 'aria-expanded': 'false' }, [
        h('span', { class: 'ins-topic-n', text: t.n ? String(t.n) : '·' }),
        h('span', { class: 'ins-topic-title' }, [h('b', { text: t.title || dm(t.date) }), h('small', { text: dm(t.date) + ' · бағаланды ' + t.graded + (t.spread.missed ? ' · өткізді ' + t.spread.missed : '') })]),
        h('span', { class: 'ins-stack', 'aria-hidden': 'true' }, [seg(t.spread.high, 'k-high'), seg(t.spread.mid, 'k-mid'), seg(t.spread.low, 'k-low'), seg(t.spread.missed, 'k-miss')]),
        h('b', { class: 'ins-topic-avg', text: t.avg === null ? '—' : fmt.format(t.avg) }),
        h('span', { class: 'jc ' + STATUS[t.status][1], text: STATUS[t.status][0] })]);
      row.onclick = () => {
        if (openId === t.id) { openId = ''; detail.replaceChildren(); return; }
        openId = t.id;
        const people = [...t.results].sort((x, y) => (x.score ?? -1) - (y.score ?? -1));
        detail.replaceChildren(h('div', { class: 'ins-topic-people' }, [
          h('h3', { text: (t.n ? t.n + '. ' : '') + (t.title || dm(t.date)) + ' · ең төмен ' + (t.min ?? '—') + ', ең жоғары ' + (t.max ?? '—') + ', межеден өткендер ' + (t.pass ?? '—') + '%' }),
          h('div', { class: 'ins-chips' }, people.map(r => h('span', { class: 'ins-chip ' + (r.score !== null ? band(r.score, view.threshold) : r.mark ? 'abs' : 'none'), title: r.name },
            [r.name.split(' ').slice(0, 2).join(' ') + ': ', h('b', { text: r.score !== null ? fmt.format(r.score) : r.mark === 'ж' ? 'ж' : r.mark === 'с' ? 'с' : '—' })])))]));
      };
      return row;
    };
    const hard = a.hardTopics.map(t => '«' + (t.title || dm(t.date)) + '» (' + fmt.format(t.avg) + ')'), best = (a.bestTopics || []).map(t => '«' + (t.title || dm(t.date)) + '» (' + fmt.format(t.avg) + ')');
    const lead = [hard.length ? 'Ең қиын: ' + hard.join(', ') + '.' : 'Қиын тақырып жоқ.', best.length ? ' Жақсы меңгерілген: ' + best.join(', ') + '.' : ''].join('');
    paintList();
    return card('Тақырыптар бойынша талдау', 'тақырып нөмірімен · тақырыпты бассаң студенттері көрінеді', h('p', { class: 'ins-lead', text: lead }),
      h('div', { class: 'ins-legend' }, [h('i', { class: 'k-high' }), '75+', h('i', { class: 'k-mid' }), 'шектен өтті', h('i', { class: 'k-low' }), 'шектен төмен', h('i', { class: 'k-miss' }), 'өткізді']),
      filters, list, detail);
  }

  const kpiCard = (name, value, note, tone) => h('div', { class: 'ins-kpi' + (tone ? ' ' + tone : '') }, [h('small', { text: name }), h('strong', { text: String(value) }), note ? h('span', { text: note }) : null]);

  function summaryText(a) {
    const k = a.kpi, risky = a.predictions.filter(p => p.ready && p.risk === 'high'), mid = a.predictions.filter(p => p.ready && p.risk === 'mid');
    const parts = [];
    if (k.avg !== null) parts.push('Топтың орташасы ' + fmt.format(k.avg) + (k.recentAvg !== null && k.earlierAvg !== null ? '; соңғы сабақтарда ' + fmt.format(k.recentAvg) + ' (бұрын ' + fmt.format(k.earlierAvg) + ')' : '') + '.');
    parts.push(risky.length ? 'Келесі 2 сабақта 50 баллдан төмен алуы мүмкін: ' + risky.map(p => p.name).join(', ') + '.' : 'Қазіргі көрсеткіштер бойынша 50 баллдан төмен болжам жоқ.');
    if (mid.length) parts.push('Межеден (' + k.threshold + ') төмен болу қаупі: ' + mid.map(p => p.name).join(', ') + '.');
    if (a.hardTopics.length) parts.push('Қиын тақырыптар: ' + a.hardTopics.map(t => '«' + (t.title || dm(t.date)) + '» (' + fmt.format(t.avg) + ')').join(', ') + '.');
    return parts.join(' ');
  }

  /* 50-ден төмен нақты санды көрсетпейміз: «50-ден төмен» деп жазылады */
  const LOW = '50-ден төмен';
  const fc = v => v < 50 ? LOW : String(v);
  const forecastText = p => p.next[0] < 50 && p.next[1] < 50 ? LOW : fc(p.next[0]) + ' · ' + fc(p.next[1]);
  const gapLabel = g => g.n + '. ' + g.title;
  const gapValue = g => g.score !== null ? fmt.format(g.score) : g.mark;

  /* Себебі: білмейтін тақырыптар ретімен (ж және с — екеуінде де тақырып меңгерілмеген) + жалпы белгілер */
  function reasonsCell(p) {
    if (!p.ready) return 'Баға жоқ, болжам жасалмады';
    const nodes = [];
    if (p.gaps.length) {
      nodes.push(h('p', { class: 'ins-sub', text: 'Білмейтін тақырыптар:' }));
      p.gaps.forEach(g => nodes.push(h('div', { class: 'ins-gap-line' }, [gapLabel(g) + ' — ', h('b', { text: gapValue(g) })])));
    }
    if (p.reasons.length) nodes.push(h('p', { class: 'ins-sub', text: p.reasons.join('; ') + '.' }));
    return nodes.length ? nodes : '—';
  }

  /* Не істеу керек: сол тақырыптардан тапсырма + «Тапсырманы қарау» батырмасы */
  /* Үздік студент: болжам жоғары, білмейтін тақырыбы жоқ — оған олимпиадалық есеп беріп, үздіктермен бірге отырғызамыз */
  const isStrong = p => p.ready && p.risk === 'low' && !p.gaps.length && p.next[0] >= 85;
  const shortName = n => n.split(' ').slice(0, 2).join(' ');

  function advice(p, next, peers = []) {
    if (!p.ready) return [];
    if (isStrong(p)) {
      const mates = peers.filter(x => x.id !== p.id).map(x => shortName(x.name));
      return [
        h('p', { class: 'ins-sub', text: 'Олимпиадалық деңгейдегі, барынша қиын есептер беріңіз.' }),
        mates.length ? h('p', { class: 'ins-sub', text: 'Үздік студенттермен бірге отырғызып, бірлесіп шешуге ұсыныңыз: ' + mates.join(', ') + '.' }) : h('p', { class: 'ins-sub', text: 'Басқа студенттерге көмектесіп, есепті түсіндіруге тапсырма беріңіз.' })
      ];
    }
    const nodes = [];
    if (p.gaps.length) {
      nodes.push(h('p', { class: 'ins-sub', text: 'Осы тақырыптардан тапсырма беріңіз:' }));
      p.gaps.forEach(g => nodes.push(h('div', { class: 'ins-gap-line' }, [gapLabel(g),
        g.url ? h('a', { class: 'ins-task-link', href: g.url, target: '_blank', rel: 'noopener', text: 'Тапсырманы қарау' }) : null])));
    }
    if (next?.length && p.risk !== 'low') nodes.push(h('p', { class: 'ins-sub', text: '«' + next[0].title + '» тақырыбына дейін жоғарыдағыларды қайталатыңыз.' }));
    if (!nodes.length) nodes.push(h('p', { text: p.risk === 'low' ? 'Қосымша шара керек емес, қазіргі қарқынды сақтаңыз.' : 'Жеке әңгіме өткізіп, соңғы жұмыстарын бірге қарап шығыңыз.' }));
    return nodes;
  }

  const chip = (c, threshold) => h('span', { class: 'ins-chip ' + (c.score !== null ? band(c.score, threshold) : c.mark ? 'abs' : 'none'), title: c.title },
    [short(c.title) + ': ', h('b', { text: c.score !== null ? fmt.format(c.score) : c.mark === 'ж' ? 'ж' : c.mark === 'с' ? 'с' : 'жоқ' })]);

  function forecastTable(a, view, student) {
    const nextHead = a.nextTopics.length ? 'Болжам (' + a.nextTopics.map(t => t.n).join(' · ') + ' тақырып)' : 'Болжам (1 · 2 сабақ)';
    const peers = a.predictions.filter(isStrong);
    const rows = a.predictions.map(p => h('tr', { class: p.ready ? 'risk-' + p.risk : 'risk-none' }, [
      h('th', { scope: 'row' }, h('button', { type: 'button', class: 'student-ai', on: { click: () => student(p.id) } }, p.name)),
      h('td', { text: p.avg === null ? '—' : fmt.format(p.avg) }),
      p.ready ? h('td', {}, [h('b', { text: forecastText(p) }), p.next[0] < 50 ? '' : h('small', { text: ' (' + Math.max(50, p.range[0]) + '–' + p.range[1] + ')' })]) : h('td', { class: 'ins-muted', text: '—' }),
      h('td', {}, p.ready ? h('span', { class: 'jc ' + RISK[p.risk][1], text: RISK[p.risk][0] }) : '—'),
      h('td', { class: 'ins-chips' }, p.chips.map(c => chip(c, view.threshold))),
      h('td', { class: 'ins-reasons' }, reasonsCell(p)),
      h('td', { class: 'ins-advice' }, p.ready && (p.risk !== 'low' || p.gaps.length || isStrong(p)) ? advice(p, a.nextTopics, peers) : '')]));
    return h('div', { class: 'ins-scroll' }, h('table', { class: 'classes-table ins-forecast' }, [
      h('thead', {}, h('tr', {}, ['Студент', 'Орташа', nextHead, 'Қауіп', 'Алғы тақырыптар', 'Себебі', 'Не істеу керек'].map(t => h('th', { scope: 'col', text: t })))), h('tbody', {}, rows)]));
  }

  function studentCard(a, view, id, close) {
    const s = view.students.find(x => x.id === id), p = a.predictions.find(x => x.id === id);
    if (!s || !p) return null;
    const lessons = view.lessons.filter(l => l.source !== 'practice');
    const own = lessons.map(l => { const c = view.cells[s.id]?.[l.key]; return c && c.score !== null ? c.score : null; });
    const group = a.trend.map(l => l.avg);
    const marks = lessons.map(l => view.cells[s.id]?.[l.key]?.mark).filter(Boolean);
    const practice = view.lessons.filter(l => l.source === 'practice').map(l => ({ name: l.title, value: view.cells[s.id]?.[l.key]?.score ?? 0, label: view.cells[s.id]?.[l.key] ? view.cells[s.id][l.key].score + '%' : '—' }));
    return h('section', { class: 'workspace-card ins-card ins-student', id: 'insStudent' }, [
      h('div', { class: 'ins-head' }, [h('h2', { text: s.name }), h('span', { class: 'sp' }), btn('Жабу', close, 'sm')]),
      h('div', { class: 'ins-kpis' }, [kpiCard('Орташа', p.avg === null ? '—' : fmt.format(p.avg), 'топта ' + (a.kpi.avg === null ? '—' : fmt.format(a.kpi.avg))), kpiCard('Болжам', p.ready ? forecastText(p) : '—', p.ready ? RISK[p.risk][0] : 'дерек аз', p.ready && p.risk === 'high' ? 'bad' : ''),
        kpiCard('Келмеген (н)', marks.filter(m => m === 'ж').length, 'себепсіз'), kpiCard('Себеппен', marks.filter(m => m === 'с').length, 'себеппен қалған')]),
      h('div', { class: 'ins-legend' }, [h('i', { style: 'background:#e2661f' }), s.name.split(' ').slice(0, 2).join(' '), h('i', { style: 'background:#4b806c' }), 'Топ орташасы']),
      lineChart(lessons.map(l => dm(l.date)), [{ name: 'Топ орташасы', color: '#4b806c', values: group, dash: '6 4' }, { name: s.name, color: '#e2661f', values: own }], view.threshold),
      p.ready && p.reasons.length ? h('p', {}, [h('b', { text: 'Белгілер: ' }), p.reasons.join('; ') + '.']) : null,
      h('div', { class: 'ins-advice-box' }, [h('b', { text: 'Ұсыныс' }), ...advice(p, a.nextTopics, a.predictions.filter(isStrong))]),
      h('div', {}, [h('h3', { text: 'Тақырыптар бойынша баллдары' }), bars(a.topics.filter(t => t.results.find(r => r.id === s.id)?.score !== null).map(t => { const r = t.results.find(x => x.id === s.id); return { name: (t.n ? t.n + '. ' : '') + (t.title || dm(t.date)), value: r.score, color: r.score < view.threshold ? '#e8806c' : '#4b806c', label: fmt.format(r.score) + (t.avg !== null ? ' (топ ' + fmt.format(t.avg) + ')' : '') }; }), '#4b806c', 100)]),
      practice.length ? h('div', {}, [h('h3', { text: 'Python жаттығуы' }), bars(practice, '#4fb97c', 100)]) : null]);
  }

  /* ---------- Жаңа талдау (2026-12-27): журналдағы РД, қатысу, сабақтар, студенттер ---------- */
  const PASS = 50;
  const LEVEL = [[85, 'Жақсы', 'high'], [70, 'Орташа', 'good'], [PASS, 'Әлсіз', 'mid'], [-1, 'Жіберілмейді', 'low']];
  const levelOf = v => LEVEL.find(([lo]) => v >= lo);
  const avgOf = list => list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;

  function facts(view) {
    const lessons = view.lessons.filter(l => l.source !== 'practice');
    const cell = (s, l) => view.cells[s.id]?.[l.key];
    const people = view.students.map(s => {
      const row = lessons.map(l => cell(s, l)).filter(c => c && (c.score !== null && c.score !== undefined || c.mark));
      const scores = row.filter(c => c.score !== null && c.score !== undefined).map(c => c.score);
      const absent = row.filter(c => c.mark === 'ж').length, excused = row.filter(c => c.mark === 'с').length;
      const rd = avgOf(scores), last = avgOf(scores.slice(-3)), first = avgOf(scores.slice(0, -3));
      return { id: s.id, name: s.name, rd, count: scores.length, absent, excused, attend: row.length ? (row.length - absent - excused) / row.length : null, change: scores.length >= 5 && first !== null ? last - first : null, last: scores.slice(-1)[0] ?? null };
    });
    const graded = people.filter(p => p.rd !== null);
    const perLesson = lessons.map(l => {
      const cs = view.students.map(s => cell(s, l)).filter(Boolean);
      const sc = cs.filter(c => c.score !== null && c.score !== undefined).map(c => c.score);
      return { ...l, avg: avgOf(sc), n: sc.length, absent: cs.filter(c => c.mark === 'ж').length, excused: cs.filter(c => c.mark === 'с').length };
    }).filter(l => l.n || l.absent || l.excused);
    const marks = perLesson.reduce((a, l) => a + l.n + l.absent + l.excused, 0);
    const missed = perLesson.reduce((a, l) => a + l.absent + l.excused, 0);
    const scored = perLesson.filter(l => l.avg !== null);
    const half = Math.ceil(scored.length / 2);
    return {
      lessons, perLesson, people, graded,
      rd: avgOf(graded.map(p => p.rd)), pass: graded.filter(p => p.rd >= PASS).length,
      attendance: marks ? Math.round((marks - missed) / marks * 100) : null, absent: perLesson.reduce((a, l) => a + l.absent, 0), excused: perLesson.reduce((a, l) => a + l.excused, 0),
      trend: scored.length >= 4 ? avgOf(scored.slice(half).map(l => l.avg)) - avgOf(scored.slice(0, half).map(l => l.avg)) : null
    };
  }

  const nameShort = n => n.split(' ').slice(0, 2).join(' ');
  function conclusions(f) {
    const out = [];
    const low = f.graded.filter(p => p.rd < PASS), weak = f.graded.filter(p => p.rd >= PASS && p.rd < 70);
    const best = [...f.graded].sort((a, b) => b.rd - a.rd).slice(0, 3);
    out.push(low.length ? 'Емтиханға жіберілмейтіндер (РД < 50): ' + low.map(p => nameShort(p.name)).join(', ') + '.' : 'Барлық студенттің РД 50-ден жоғары, бәрі емтиханға жіберіледі.');
    if (weak.length) out.push('Назар аудару керек (РД 50–70): ' + weak.map(p => nameShort(p.name) + ' ' + fmt.format(p.rd)).join(', ') + '.');
    const miss = f.people.filter(p => p.absent + p.excused >= 3).sort((a, b) => b.absent + b.excused - a.absent - a.excused);
    if (miss.length) out.push('Көп сабақ қалдырғандар: ' + miss.map(p => nameShort(p.name) + ' (' + (p.absent + p.excused) + ')').join(', ') + '. Қалған тақырыптарды тапсыртқан жөн.');
    const down = f.graded.filter(p => p.change !== null && p.change <= -8);
    if (down.length) out.push('Соңғы бағалары төмендеген: ' + down.map(p => nameShort(p.name)).join(', ') + '.');
    const hard = f.perLesson.filter(l => l.avg !== null && l.n >= 3).sort((a, b) => a.avg - b.avg)[0];
    if (hard) out.push('Ең төмен нәтиже ' + dm(hard.date) + (hard.number ? ' (№' + hard.number + ')' : '') + ' сабағында: орташасы ' + fmt.format(hard.avg) + (hard.title ? ', «' + hard.title + '»' : '') + '.');
    if (best.length) out.push('Ең жоғары РД: ' + best.map(p => nameShort(p.name) + ' ' + fmt.format(p.rd)).join(', ') + '.');
    return out;
  }

  function ranking(f, open) {
    const rows = [...f.people].sort((a, b) => (b.rd ?? -1) - (a.rd ?? -1));
    return h('div', { class: 'ins-rank', role: 'table', 'aria-label': 'Студенттердің РД бойынша реті' }, [
      h('div', { class: 'ins-rank-row ins-rank-head', role: 'row' }, ['#', 'Студент', 'РД', 'Баға', 'Қалған', 'Соңғы 3', 'Деңгей'].map(t => h('span', { role: 'columnheader', text: t }))),
      ...rows.map((p, i) => {
        const lv = p.rd === null ? null : levelOf(p.rd);
        const ch = p.change;
        return h('div', { class: 'ins-rank-row' + (lv && lv[2] === 'low' ? ' is-low' : ''), role: 'row' }, [
          h('span', { class: 'ins-rank-n', text: String(i + 1) }),
          h('button', { type: 'button', class: 'student-ai', on: { click: () => open(p.id) } }, p.name),
          h('span', { class: 'ins-rank-rd' }, [h('span', { class: 'ins-bar-track' }, h('i', { class: 'lv-' + (lv ? lv[2] : 'none'), style: 'width:' + (p.rd ?? 0) + '%' })), h('b', { text: p.rd === null ? '—' : fmt.format(p.rd) })]),
          h('span', { text: String(p.count) }),
          h('span', { class: p.absent + p.excused >= 3 ? 'ins-warn' : '', text: p.absent + p.excused ? String(p.absent + p.excused) : '—' }),
          h('span', { class: ch === null ? 'ins-muted' : ch >= 3 ? 'ins-up' : ch <= -3 ? 'ins-down' : '', text: ch === null ? '—' : (ch >= 3 ? '▲ ' : ch <= -3 ? '▼ ' : '') + (ch > 0 ? '+' : '') + fmt.format(ch) }),
          h('span', {}, lv ? h('span', { class: 'jc ' + lv[2], text: lv[1] }) : '—')]);
      })]);
  }

  function lessonChart(f) {
    const L = f.perLesson, W = Math.max(640, L.length * 52), H = 240, B = 40, T = 16, left = 30, bw = (W - left) / Math.max(1, L.length);
    const y = v => T + (100 - v) * (H - T - B) / 100;
    const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ins-svg ins-lessons', role: 'img', 'aria-label': 'Әр сабақтың орташа баллы' });
    for (const g of [0, 50, 100]) root.append(svg('line', { x1: left, x2: W, y1: y(g), y2: y(g), stroke: g === PASS ? '#e3b6a8' : '#eef4f2', 'stroke-dasharray': g === PASS ? '4 4' : null }), svg('text', { x: left - 6, y: y(g) + 4, 'text-anchor': 'end', class: 'ins-axis' }, document.createTextNode(String(g))));
    L.forEach((l, i) => {
      const x = left + i * bw + bw * 0.18, w = bw * 0.64, label = dm(l.date) + (l.number ? ' · №' + l.number : '');
      const tip = label + (l.title ? ' · ' + l.title : '') + '\nОрташа: ' + (l.avg === null ? '—' : fmt.format(l.avg)) + ' · баға ' + l.n + (l.absent + l.excused ? ' · қалған ' + (l.absent + l.excused) : '');
      if (l.avg !== null) root.append(svg('rect', { x, y: y(l.avg), width: w, height: y(0) - y(l.avg), rx: 4, class: 'lv-' + levelOf(l.avg)[2] }, title(tip)), svg('text', { x: x + w / 2, y: y(l.avg) - 4, 'text-anchor': 'middle', class: 'ins-num' }, document.createTextNode(String(Math.round(l.avg)))));
      else root.append(svg('rect', { x, y: y(4), width: w, height: y(0) - y(4), rx: 2, fill: '#dfe7e3' }, title(tip)));
      if (l.absent + l.excused) root.append(svg('text', { x: x + w / 2, y: H - B + 28, 'text-anchor': 'middle', class: 'ins-axis ins-miss' }, document.createTextNode('н' + (l.absent + l.excused))));
      root.append(svg('text', { x: x + w / 2, y: H - B + 15, 'text-anchor': 'middle', class: 'ins-axis' }, document.createTextNode(l.number ? '№' + l.number : dm(l.date))));
    });
    return h('div', { class: 'ins-scroll' }, root);
  }

  function journalHeat(f, view, open) {
    const L = f.perLesson;
    const head = [h('th', { class: 'ins-heat-name', text: 'Студент' }), ...L.map(l => h('th', { title: dm(l.date) + (l.title ? ' · ' + l.title : '') }, [h('div', { text: l.number ? '№' + l.number : '' }), h('small', { text: dm(l.date) })])), h('th', { text: 'РД' })];
    const rows = [...f.people].sort((a, b) => (b.rd ?? -1) - (a.rd ?? -1)).map(p => h('tr', {}, [
      h('th', { class: 'ins-heat-name' }, h('button', { type: 'button', class: 'student-ai', on: { click: () => open(p.id) } }, p.name)),
      ...L.map(l => {
        const c = view.cells[p.id]?.[l.key];
        if (!c || (c.score == null && !c.mark)) return h('td', {});
        if (c.score != null) return h('td', { class: 'jc ' + levelOf(c.score)[2], text: String(Math.round(c.score)) });
        return h('td', { class: 'jc abs', title: c.mark === 'ж' ? 'Келмеді' : 'Себеппен келмеді', text: c.mark === 'ж' ? 'н' : 'с' });
      }),
      h('td', { class: 'ins-heat-avg', text: p.rd === null ? '—' : fmt.format(p.rd) })]));
    return h('div', { class: 'ins-scroll', tabindex: '0', 'aria-label': 'Журнал: студент және сабақ' }, h('table', { class: 'ins-heat' }, [h('thead', {}, h('tr', {}, head)), h('tbody', {}, rows)]));
  }

  async function paint(root, data) {
    const view = data, a = data.analysis;
    if (!view.lessons.length || !view.students.length) { root.append(empty('Талдау үшін журналға баға қойыңыз («Журнал» бөлімі).')); return; }
    const f = facts(view);
    const tr = f.trend;
    const kpis = h('div', { class: 'ins-kpis' }, [
      kpiCard('Топтың РД орташасы', f.rd === null ? '—' : fmt.format(f.rd), tr === null ? 'барлық бағалардың орташасы' : (tr >= 0 ? '▲ ' : '▼ ') + fmt.format(Math.abs(tr)) + ' соңғы сабақтарда', tr !== null && tr < -3 ? 'bad' : ''),
      kpiCard('Емтиханға жіберіледі', f.pass + ' / ' + f.graded.length, 'РД ≥ ' + PASS, f.pass < f.graded.length ? 'bad' : ''),
      kpiCard('Қатысу', f.attendance === null ? '—' : f.attendance + '%', 'баға қойылған сабақтарда'),
      kpiCard('Келмеген', f.absent + f.excused, f.excused ? 'оның себеппен ' + f.excused : 'н белгісі', ''),
      kpiCard('Сабақ саны', f.perLesson.length, 'баға немесе н қойылған')]);
    const summary = card('Қысқаша қорытынды', 'журналдан есептелді', h('ul', { class: 'ins-points' }, conclusions(f).map(t => h('li', { text: t }))));
    const holder = h('div', {});
    const open = id => { state.student = id; const c = studentCard(a, view, id, () => { state.student = 0; holder.replaceChildren(); }); holder.replaceChildren(...(c ? [c] : [])); c?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    const legend = h('div', { class: 'ins-legend' }, LEVEL.map(([lo, name, cls], i) => [h('i', { class: 'lv-' + cls }), name + (i === 0 ? ' 85+' : i === 1 ? ' 70–84' : i === 2 ? ' 50–69' : ' < 50')]).flat());
    const rank = card('Студенттер', 'РД бойынша реті · атын бассаң жеке талдау ашылады', legend, ranking(f, open));
    const lessons = card('Сабақтар бойынша', 'әр сабақтың орташа баллы · астында келмегендер саны', lessonChart(f));
    const hist = card('РД бойынша бөліну', 'студент саны', histogram(BINS.map(([lo, hi]) => ({ lo, hi, count: f.graded.filter(p => p.rd >= lo && p.rd < hi + 1).length }))));
    const absentTop = f.people.filter(p => p.absent + p.excused).sort((x, y) => y.absent + y.excused - x.absent - x.excused);
    const attend = card('Қатысу', 'кім неше сабаққа келмеді', absentTop.length ? bars(absentTop.map(p => ({ name: nameShort(p.name), value: p.absent + p.excused })), '#c9a77b', absentTop[0].absent + absentTop[0].excused) : empty('Барлығы келген.'));
    root.append(kpis, summary, rank, holder, lessons, h('div', { class: 'ins-grid' }, [hist, attend]), card('Журнал', 'студент × сабақ', journalHeat(f, view, open)));
    if (state.student) open(state.student);
  }
  const BINS = [[0, 49], [50, 59], [60, 69], [70, 79], [80, 89], [90, 100]];

  async function courses() {
    const j = await api('classes');
    if (!j.ok) return [];
    return j.groups.flatMap(g => g.courses.map(c => ({ ...c, group: g })));
  }

  async function render(root, { course, student } = {}) {
    if (course) state.course = course;
    if (student) state.student = student;
    state.courses = await courses();
    if (!state.courses.length) { root.replaceChildren(empty('Алдымен «Топтар» бөлімінде топ пен пәнді қосыңыз.')); return; }
    if (!state.courses.some(c => c.id === state.course)) state.course = state.courses[0].id;
    const pick = h('select', { class: 'field', 'aria-label': 'Топ және пән' }, state.courses.map(c => h('option', { value: c.id, text: c.group.name + ' · ' + c.subject + ' · ' + c.year + '–' + (c.year + 1) })));
    pick.value = String(state.course);
    pick.onchange = () => { state.course = Number(pick.value); state.student = 0; render(root); };
    const bar = h('section', { class: 'workspace-card' }, [h('div', { class: 'classes-journal-bar' }, [h('label', { class: 'workspace-filter' }, [h('span', { text: 'Топ және пән' }), pick]),
      h('div', { class: 'workspace-actions' }, [btn('Журналға өту', () => openJournal(state.course), 'sm'), btn('Басып шығару', () => window.print(), 'sm')])])]);
    const body = h('div', { class: 'ins-page' }, h('p', { class: 'workspace-empty', role: 'status', text: 'Талдау жүктелуде…' }));
    root.replaceChildren(bar, body);
    const ticket = state.course;
    const data = await api('classes/insights?course=' + state.course);
    if (ticket !== state.course) return;
    if (!data.ok) { body.replaceChildren(h('p', { class: 'workspace-empty', role: 'alert', text: 'Талдауды жүктеу мүмкін болмады.' })); return; }
    body.replaceChildren();
    paint(body, data);
  }

  return { render };
};
