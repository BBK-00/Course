/* Python сабағының практикасы: әр есеп жеке жіберіледі, бірден нақты орындалып тексеріледі (әр тест жағдайы бөлек).
   Қате болса, студент түсініктемені оқып, кодты түзетіп қайта жібере алады: жоғалтқан баллдың бір бөлігі қайтады.
   PyWork.mount({ tasks, timer, summary }) — тапсырмалар, таймер және қорытынды орындары.
   Код редакторы: CodeEditor (қою өшірулі). Жоба құрылғыда студент пен сабаққа байланысты сақталады. */
(function(){
'use strict';
const { el } = window.L;
const J = () => window.Join;
const mmss = s => Math.floor(Math.max(0, s) / 60) + ':' + String(Math.floor(Math.max(0, s)) % 60).padStart(2, '0');
const ERR = { not_started:'Оқытушы жұмысты әлі бастаған жоқ.', time_over:'Жұмыс уақыты бітті.', closed:'Сабақ жабылған.', wait:'Тым жиі жіберіп жатырсың. Бірнеше секундтан кейін қайта көр.', full:'Бұл есеп толық дұрыс.', no_tries:'Түзету әрекеттері бітті.', runner:'Бағдарламаны іске қосатын қызмет жауап бермеді. Бірнеше секундтан кейін қайта көр.', auth:'Сабаққа қайта кіріңіз.', bad_request:'Алдымен кодты жаз.', hint_limit:'Кеңес саны бітті (сабақта 6).', ai:'Кеңес беретін қызмет жауап бермеді. Түсініктемені қайта оқып көр.', no_attempt:'Алдымен есепті жіберу керек.', nothing:'Жіберуге болатын есеп жоқ.', no_pair:'Оқытушы әлі жұп құрған жоқ.', already:'Сандық ашылып қойған.' };
const CHIP = { none:['Жіберілмеген', ''], full:['✓ Толық дұрыс', 'ok'], fixed:['✓ Түзетілді', 'ok'], part:['Қатемен жұмыс', 'mid'], zero:['Қатемен жұмыс', 'bad'] };

let D = null, root = null, hosts = {}, items = {}, taskBars = {}, ansBars = {}, quizBars = {}, busy = {}, polling = 0, tick = 0, away = 0, opened = {};
document.addEventListener('visibilitychange', () => { if (document.hidden) away++; });
const me = () => J().get();
const nowS = () => Math.floor(J().serverNow() / 1000);
const phase = () => { if (!D || !D.ready) return 'wait'; const t = nowS(); return t <= D.work_until + 45 ? 'work' : t <= D.revise_until + 45 ? 'revise' : 'over'; };
/* 4-сабақ: әр тапсырма жеке басталады. D.wins: { 1..5: {from, until}, 0: қатемен жұмыс }. Басқа сабақтарда бір ортақ таймер. */
const WIN_TOPICS = ['P4', 'P9', 'P10', 'P12'];   /* әр тапсырма жеке басталатын сабақтар */
const isP4 = () => WIN_TOPICS.includes(hosts.topic) || /^D\d+$/.test(String(hosts.topic));   /* D<id> — студияда жасалған сабақтар */
const perRev = () => hosts.topic === 'P12';   /* 12-сабақ: қатемен жұмыс әр тапсырмаға жеке (wins[10 + n]) */
const revWin = n => perRev() ? D?.wins?.[10 + n] : D?.wins?.[0];
const tphase = n => { if (!isP4() || !D || !D.wins) return phase(); if (perRev()) { const w = D.wins[n], r = D.wins[10 + n], t = nowS(); if (!w) return 'wait'; if (t <= w.until + 45) return 'work'; if (!r) return 'closed'; return t <= r.until + 45 ? 'revise' : 'over'; } const w = D.wins[n], t = nowS(); if (!w) return 'wait'; if(D.wins[0]&&t<=D.wins[0].until)return 'revise'; if (t <= w.until + 45) return 'work'; const r = D.wins[0]; if (!r) return 'closed'; return t <= r.until + 45 ? 'revise' : 'over'; };
const active = ph => ph === 'work' || ph === 'revise';
const revisionActive = n => !!(isP4() && D?.wins && (perRev() ? (n ? !!(D.wins[10 + n] && nowS() <= D.wins[10 + n].until) : [1, 2, 3, 4].some(k => revisionActive(k))) : D.wins[0] && nowS() <= D.wins[0].until));
const lockKey = j => (j.tasks || []).map(t => (t.locked ? 1 : 0)).join('') + (j.hw && (j.hw.open || j.hw.done) ? 'H' : 'h');
const maxTotal = () => Object.values((D && D.scores) || {}).reduce((a, x) => a + x.max, 0) || 100;
const fmt = v => typeof v === 'number' ? String(v) : '«' + v + '»';
const keyOf = id => { const m = me(); return 'pydraft|' + (m && m.session ? m.session.id : 0) + '|' + (m && m.student ? m.student.name : '') + '|' + id; };
const load = id => { try { return localStorage.getItem(keyOf(id)); } catch (e) { return null; } };
const save = (id, v) => { try { localStorage.setItem(keyOf(id), v); } catch (e) {} };

function status(it, s){
  if (!s || !s.done) return CHIP.none;
  if (s.f1 >= 1) return CHIP.full;
  if (s.best >= 1) return CHIP.fixed;
  if (hosts.topic === 'P12') return s.best > 0 ? ['Жартылай дұрыс', 'mid'] : ['Қате', 'bad'];
  return s.best > 0 ? CHIP.part : CHIP.zero;
}

/* ---------- Нәтиже панелі ---------- */
function resultBox(it, s, extra){
  const box = el('div', { class:'py-res', role:'status' });
  if (!s || !s.done) return box;
  const left = s.canRevise && (isP4() ? revisionActive(it.task) : phase() !== 'over');
  box.append(el('div', { class:'py-score' }, [el('b', { text:(it.kind === 'quiz' ? ((s.late ? s.passed >= 1 : s.best >= 1) ? 'Дұрыс' : 'Қате') : s.passed + ' / ' + s.total + ' тест өтті') }), el('span', { text:' · ' + s.pts + ' / ' + it.max + ' балл' })]));
  if (s.late) box.append(el('p', { class:'py-note', text:'Кеш жіберілді: қатемен жұмыс уақытында жіберілген есепке баллдың ' + (it.kind === 'quiz' ? '50' : '70') + '%-ы беріледі.' }));
  if (s.syntax) box.append(el('p', { class:'py-syn', text:'Бағдарлама іске қосылмады: синтаксис қатесі бар.' }));
  if ((s.cases || []).length && s.best < 1){
    const bad = s.cases.filter(c => !c.ok);
    if (bad.length){
      const ul = el('ul', { class:'py-cases' });
      bad.slice(0, 4).forEach(c => {
        const exp = c.exp && c.exp.length ? c.exp.map(fmt).join(' және ') : 'ештеңе шықпауы керек', got = c.err ? 'қате: ' + c.err : (c.got ? '«' + c.got + '»' : 'ештеңе шықпады');
        ul.append(el('li', {}, ['Енгізу: ', el('code', {text:c.in.length ? c.in.join(' · ') : '—'}), ' → күтілген: ', el('b', {text:exp}), '. Сенің бағдарламаң: ', el('b', {text:got}), c.part > 0 ? el('span', { class:'muted', text:' · ішінара дұрыс: ' + c.part + '%' }) : '']));
      });
      box.append(el('div', { class:'py-sub' }, [el('b', { text:'Қай жерде қате:' }), ul]));
    }
  }
  if ((s.diag || []).length && s.best < 1) box.append(el('div', { class:'py-diag' }, [el('b', { text:'💡 Қатені былай түсінуге болады:' }), el('ul', {}, s.diag.map(d => el('li', { text:d.text })))]));
  if (extra && extra.explain && s.best < 1) box.append(el('p', { class:'py-diag', text:'💡 ' + extra.explain }));
  if (s.best < 1 && it.kind === 'quiz' && s.revLeft === 0) box.append(el('p', { class:'py-note', text:'Бұл сұрақты қайта жауап беру әрекеті бітті.' }));
  if (s.best >= 1 && s.f1 < 1) box.append(el('p', { class:'py-ok', text:'✓ Қатені түзеттің. Жоғалтқан баллдың бір бөлігі қайтарылды.' }));
  if (left) box.append(el('p', { class:'py-rev', text:'🔁 Қатемен жұмыс: түзетіп қайта жібер. Жоғалтқан баллдың ' + (it.kind === 'quiz' ? '50' : '70') + '%-ын қайтара аласың. Қалған әрекет: ' + s.revLeft + '.' }));
  return box;
}

/* ---------- Консоль: онлайн компилятор сияқты. input() сұрауы шығыстың өзінде, жауап сол жерде жазылады ----------
   Бағдарлама жауап жазылған сайын басынан қайта орындалады (енгізулер тізімімен): сервер кіріс жетпейтін жерде тоқтап, келесі мәнді сұрайды. */
/* Консоль: Python браузердің өзінде орындалады (Pyodide, assets/py-console-worker.js), сондықтан нәтиже бірден шығады.
   Ортаны жүктей алмаса (желі жоқ, CDN жабық), код бұрынғыдай сервер арқылы орындалады. */
let localPy = null, localId = 0, localOff = false;
function localWorker(){
  if (localOff || localPy) return localPy;
  try {
    const w = new Worker('/assets/py-console-worker.js?v=1', { type:'module' });
    const st = { w, ready:false, wait:new Map() };
    st.loadTimer = setTimeout(() => { if (!st.ready) dropLocal(true); }, 45000);
    w.onmessage = ({ data }) => {
      if (data.ready){ st.ready = true; clearTimeout(st.loadTimer); return; }
      if (data.failed && data.id === undefined){ dropLocal(true); return; }
      const q = st.wait.get(data.id); if (!q) return;
      if (data.started){ q.timer = setTimeout(() => { st.wait.delete(data.id); dropLocal(false); q.resolve({ out:q.partial || '', err:'Бағдарлама 6 секундта аяқталмады. Шексіз цикл бар ма? Цикл шартын тексер.' }); }, 6000); return; }
      clearTimeout(q.timer); st.wait.delete(data.id);
      if (data.failed) q.reject(new Error('local')); else q.resolve(data);
    };
    w.onerror = e => { e.preventDefault(); dropLocal(true); };
    localPy = st;
  } catch (e) { localOff = true; }
  return localPy;
}
function dropLocal(off){
  const st = localPy; localPy = null; if (off) localOff = true;
  if (!st) return;
  clearTimeout(st.loadTimer); st.w.terminate();
  st.wait.forEach(q => { clearTimeout(q.timer); q.reject(new Error('local')); }); st.wait.clear();
}
function runLocal(code, inputs){
  const st = localWorker(); if (!st) return Promise.reject(new Error('local'));
  return new Promise((resolve, reject) => { const id = ++localId; st.wait.set(id, { resolve, reject }); st.w.postMessage({ id, code, inputs }); });
}
function consoleBox(){
  const box = el('div', { class:'py-con', 'aria-label':'Консоль' }), body = el('div', { class:'py-con-body', 'aria-live':'polite' });
  const txt = el('span', { class:'py-con-out' }), errT = el('div', { class:'py-con-err' }), status = el('div', { class:'py-con-st' });
  const inp = el('input', { type:'text', class:'py-con-in', maxlength:'100', autocomplete:'off', autocapitalize:'off', spellcheck:'false', 'aria-label':'Бағдарламаға енгізу', hidden:true });
  body.append(txt, inp); box.append(el('div', { class:'py-con-head' }, [el('i'), el('i'), el('i'), el('span', { text:'Консоль' })]), body, errT, status);
  let inputs = [], code = '', runBtn = null, token = 0; localWorker();
  async function exec(){
    const my = ++token; status.textContent = localPy && localPy.ready ? 'Орындалып жатыр…' : 'Python ортасы жүктелуде, бірінші рет бірнеше секунд кетеді…'; inp.disabled = true; if (runBtn) runBtn.disabled = true;
    let j; try { const r0 = await runLocal(code, inputs); j = { ok:true, run:{ stdout:r0.out || '', stderr:r0.err || '', need:!!r0.need } }; } catch (e) { try { j = await J().api('run', { code, language:'python', console:true, inputs }); } catch (e2) { j = { ok:false, error:'net' }; } }
    if (my !== token) return;
    if (runBtn) runBtn.disabled = false;
    if (!j.ok){ status.textContent = ERR[j.error] || 'Орындау мүмкін болмады. Қайта көр.'; inp.hidden = true; return; }
    const r = j.run || {}; txt.textContent = String(r.stdout || '').split('\r').join(''); errT.textContent = r.need ? '' : String(r.stderr || '').split('\r').join('').trim();
    if (r.need){ inp.hidden = false; inp.disabled = false; inp.value = ''; status.textContent = 'Бағдарлама жауап күтіп тұр: жазып, Enter бас.'; inp.focus(); }
    else { inp.hidden = true; status.textContent = r.infra ? 'Орындау қызметі жауап бермеді. Қайта көр.' : (errT.textContent ? 'Бағдарлама қатемен тоқтады.' : '✓ Бағдарлама аяқталды.'); }
  }
  inp.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); inputs.push(inp.value); inp.disabled = true; txt.textContent += inp.value + '\n'; exec(); });
  body.addEventListener('click', () => { if (!inp.hidden && !inp.disabled) inp.focus(); });
  return { box, bind(getCode, btn){ runBtn = btn; btn.addEventListener('click', () => { code = getCode(); if (!code.trim()) { status.textContent = 'Алдымен кодты жаз.'; return; } inputs = []; txt.textContent = ''; errT.textContent = ''; inp.hidden = true; exec(); }); } };
}

/* ---------- Есеп карточкасы (код және қатені түзету) ---------- */
function codeCard(it, opt){
  const card = el('div', { class:'py-item', id:'pyi' + it.id }), st = { typed:0, assist:0, pasted:0, paste:0, tpl:0 };
  const chip = el('span', { class:'py-chip' });
  const head = el('h4', {}, [el('span', { text:it.title }), el('span', { class:'pt', text:it.max + ' балл' }), chip]);
  const text = el('div', { class:'py-text', html:it.text });
  const fig = it.fig && window.PyFig ? window.PyFig.make(it.fig) : null; if (fig) text.append(fig);
  if (it.formula) { const fm = document.createElement('div'); fm.className = 'pf-formula'; fm.innerHTML = '<b>Формула:</b> '; fm.append(it.formula); text.append(fm); }
  if (it.sample && hosts.topic === 'P12') text.append(el('details', { class:'p12-sample' }, [
    el('summary', {text:'Енгізу және шығару мысалы'}),
    el('div', {class:'p12-sample-grid'}, [
      el('div', {}, [el('b', {text:'Енгізу'}), el('pre', {text:it.sample.in.join('\n') || 'Енгізу жоқ'})]),
      el('div', {}, [el('b', {text:'Шығару'}), el('pre', {text:it.sample.out})])
    ])
  ]));
  else if (it.sample) text.append(el('p', { class:'py-sample' }, [
    el('b', {text:'Мысал.'}), ' Енгізу: ', el('code', {text:it.sample.in.join(' ; ')}),
    ' → шығыс: ', el('code', {text:it.sample.out})
  ]));
  const edHost = el('div', { class:'py-ed' });
  const live = isP4();   /* 4-сабақ: онлайн компилятор сияқты консоль, input() жолдың өзінде сұралады */
  const stdin = el('textarea', { class:'py-stdin', rows:'2', 'aria-label':'Сынақ енгізуі', placeholder:'Сынақ енгізуі: әр жол — бір input() үшін' });
  const out = el('pre', { class:'py-out', hidden:true });
  const con = live ? consoleBox() : null;
  const bRun = el('button', { type:'button', class:'btn', text:'▶ Орындау' }), bSend = el('button', { type:'button', class:'btn primary', text:'✓ Тексеруге жіберу' }), bHint = el('button', { type:'button', class:'btn ghost', text:'💡 Кеңес алу', hidden:true });
  const msg = el('div', { class:'xl-msg', role:'status' }), res = el('div'), hint = el('div');
  if (hosts.topic === 'P12' && live) {
    card.append(el('div', {class:'p12-code-workspace'}, [
      el('div', {class:'p12-code-brief'}, [el('p', {class:'p12-code-label', text:'ЕСЕП ШАРТЫ'}), text]),
      el('div', {}, [el('p', {class:'p12-code-label', text:'PYTHON РЕДАКТОРЫ'}), edHost, el('div', {class:'stepbar'}, [bRun, bSend, bHint]), con.box])
    ]), msg, res, hint);
  }
  else if (live) card.append(head, text, edHost, el('div', { class:'stepbar' }, [bRun, bSend, bHint]), con.box, msg, res, hint);
  else card.append(head, text, edHost, el('div', { class:'py-tools' }, [stdin]), el('div', { class:'stepbar' }, [bRun, bSend, bHint]), out, msg, res, hint);
  const ed = window.CodeEditor.create(edHost, { lang:'python', stats:st, allowPaste:true, onChange:v => { save(it.id, v); } });
  const last = items[it.id] && items[it.id].state, saved = load(it.id);
  ed.setValue(saved !== null ? saved : (last && last.code) || it.starter || '# Жауабыңды осы жерде жаз\n', saved === null && !(last && last.code));
  ed.ta.addEventListener('focus', () => { if (!opened[it.id]){ opened[it.id] = 1; J().api('py/open', { item:it.id }); } });
  const o = items[it.id];
  Object.assign(o, { card, ed, st, bSend, bHint, msg, res, chip, hint, stdin, bRun, single:!!(opt && opt.single) });
  if (live) con.bind(() => ed.getValue(), bRun);
  else bRun.addEventListener('click', async () => {
    bRun.disabled = true; out.hidden = false; out.textContent = 'Орындалып жатыр…';
    const j = await J().api('run', { code:ed.getValue(), language:'python', stdin:stdin.value });
    bRun.disabled = false;
    if (!j.ok){ out.textContent = ERR[j.error] || 'Орындау мүмкін болмады.'; return; }
    const r = j.run || {}; out.textContent = (r.stdout || '') + (r.stderr ? (r.stdout ? '\n' : '') + 'Қате:\n' + r.stderr : '') || '(шығыс жоқ)';
  });
  bSend.hidden = !(opt && opt.single);   /* бірінші жіберу — тапсырманың соңындағы батырма; бұл батырма тек түзетіп қайта жіберу үшін (жұптық кеңес есебінде бірінші жіберу де осы жерде) */
  if (opt && opt.single) bHint.textContent = '🧠 ЖИ-көмек';
  bSend.addEventListener('click', () => submit(it, { code:ed.getValue(), signals:{ ...st, away } }));
  bHint.addEventListener('click', async () => {
    bHint.disabled = true; hint.innerHTML = ''; hint.append(el('p', { class:'py-note', text:'Кеңес дайындалып жатыр…' }));
    const j = await J().api('py/hint', { item:it.id }); bHint.disabled = false; hint.innerHTML = '';
    hint.append(j.ok ? el('div', { class:'py-hint' }, [el('b', { text:'💡 Кеңес' }), el('p', { text:j.hint }), el('small', { text:'Қалған кеңес: ' + j.left })]) : el('p', { class:'errbox', text:ERR[j.error] || 'Кеңес алу мүмкін болмады.' }));
  });
  return card;
}

/* ---------- Тапсырманы бүтін жіберу: барлық есеп бір сұраныспен тексеріледі ---------- */
function taskBar(t){
  const btn = el('button', { type:'button', class:'btn primary' }), msg = el('div', { class:'xl-msg', role:'status' });
  taskBars[t.n] = { t, btn, msg };
  btn.addEventListener('click', () => {
    const codes = {}, sig = { typed:0, assist:0, pasted:0, paste:0, tpl:0 }; let k = 0;
    t.items.forEach(it => {
      const o = items[it.id]; if (o.state && o.state.done) return;
      const code = o.ed.getValue(); if (!code.replace(/#.*$/gm, '').trim()) return;
      codes[it.id] = code; k++; Object.keys(sig).forEach(x => { sig[x] += o.st[x] || 0; });
    });
    if (!k){ msg.className = 'xl-msg bad'; msg.textContent = 'Алдымен кодты жаз.'; return; }
    const confirmation = 'Негізгі баға қойылады. Қате болса, түсініктемені оқып, кейін түзетіп қайта жібере аласың.';
    if (!confirm(t.n + '-тапсырманың ' + k + ' есебін жібересің бе? ' + confirmation)) return;
    submit(null, { codes, signals:{ ...sig, away } }, msg, btn, 't' + t.n);
  });
  return el('div', { class:'py-taskbar' }, [el('div', { class:'stepbar' }, btn), el('p', { class:'py-note', text:'Барлық есепті орындап болған соң жібер. «▶ Орындау» арқылы әр есепті алдын ала сынауға болады.' }), msg]);
}

/* ---------- Тест ---------- */
function quizCard(task){
  const card = el('div', { class:'py-item py-quiz' }), qs = {};
  const send = el('button', { type:'button', class:'btn primary', text:'✓ Тестті жіберу' }), msg = el('div', { class:'xl-msg', role:'status' });
  task.items.forEach((q, index) => {
    const box = el('div', { class:'mq' }), pick = { v:null }, fb = el('div', { class:'py-fb' }), re = el('button', { type:'button', class:'btn sm', text:'Қайта жауап беру', hidden:true });
    box.append(el('p', { text:(index + 1) + '. ' + q.q + (q.diff ? ' · ' + q.diff : '') + (hosts.topic === 'P12' ? ' · ' + q.max + ' балл' : '') }));
    if (q.code) box.append(el('pre', { class:'py-qcode', text:q.code }));
    if (q.typed) {
      const inp = el('input', {type:'text', class:'cf-input py-ans-in', maxlength:'20', placeholder:'Нәтижені жаз', autocomplete:'off', 'aria-label':(index + 1) + '-сұрақтың жауабы'});
      const mark = el('span', {class:'py-ans-mark', 'aria-hidden':'true'});
      const feedback = el('div', {class:'py-ans-fb', role:'status'});
      const row = el('div', {class:'py-ans-row py-quiz-written'}, [inp, mark, feedback]);
      inp.value = load(q.id) || '';
      inp.addEventListener('input', () => save(q.id, inp.value));
      items[q.id].a = {row, inp, mark, fb:feedback, q, sig:''};
      qs[q.id] = { value:() => inp.value.trim() || null };
      box.append(row);
      card.append(box);
      return;
    }
    const btns = q.opts.map(op => { const b = el('button', { type:'button', text:op.t }); b.addEventListener('click', () => { if (b.disabled) return; pick.v = op.i; btns.forEach(x => x.classList.toggle('sel', x === b)); }); box.append(b); return b; });
    box.append(fb, re);
    re.addEventListener('click', () => { if (pick.v === null){ fb.textContent = 'Алдымен жауапты таңда.'; return; } submit(q, { choice:pick.v }, msg); });
    items[q.id].q = { box, pick, fb, re, btns, q };
    qs[q.id] = { value:() => pick.v };
    card.append(box);
  });
  send.addEventListener('click', () => {
    const quiz = {}; let miss = 0;
    task.items.forEach(q => {
      if (items[q.id].state?.done) return;
      const value = qs[q.id].value();
      if (value === null) miss++; else quiz[q.id] = value;
    });
    if (miss){ msg.className = 'xl-msg bad'; msg.textContent = 'Барлық сұраққа жауап бер (' + miss + ' сұрақ қалды).'; return; }
    if (!Object.keys(quiz).length) return;
    if (!confirm('Тестті жібересің бе? Қате жауапты кейін бір рет түзетуге болады.')) return;
    submit(null, { quiz }, msg, send);
  });
  card.append(el('div', { class:'stepbar' }, send), msg);
  quizBars[task.n] = { task, send };
  return card;
}

/* ---------- Жылдам есептер: print(...) жолын оқып, экранға шығатын нәтижені жазу (4-сабақ) ---------- */
function ansCard(task){
  const card = el('div', { class:'py-item py-anslist' }), rows = {}, sum = el('p', { class:'py-ok', hidden:true });
  const send = el('button', { type:'button', class:'btn primary', text:'✓ Жауаптарды жіберу' }), msg = el('div', { class:'xl-msg', role:'status' });
  task.items.forEach((q, i) => {
    const inp = el('input', { type:'text', class:'cf-input py-ans-in', autocomplete:'off', autocapitalize:'off', spellcheck:'false', maxlength:'20', placeholder:'жауабың', 'aria-label':(i + 1) + '-есептің жауабы' });
    const mark = el('span', { class:'py-ans-mark', 'aria-hidden':'true' }), fb = el('div', { class:'py-ans-fb' });
    const row = el('div', { class:'py-ans-row' }, [el('b', { class:'py-ans-n', text:String(i + 1) }), el('code', { class:'py-ans-code', text:q.code }), el('span', { class:'py-ans-arrow', 'aria-hidden':'true', text:'→' }), inp, mark, fb]);
    const saved = load(q.id); if (saved !== null) inp.value = saved;
    inp.addEventListener('input', () => save(q.id, inp.value));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); const nx = task.items[i + 1]; if (nx && rows[nx.id]) rows[nx.id].inp.focus(); } });
    rows[q.id] = { row, inp, mark, fb, q, sig:'' }; items[q.id].a = rows[q.id];
    card.append(row);
  });
  send.addEventListener('click', () => {
    const quiz = {}; let blank = 0;
    task.items.forEach(q => { const s = items[q.id].state; if (s && s.done) return; const v = rows[q.id].inp.value.trim(); if (!v) blank++; else quiz[q.id] = v; });
    if (!Object.keys(quiz).length){ msg.className = 'xl-msg bad'; msg.textContent = 'Алдымен жауап жаз.'; return; }
    if (!confirm((blank ? 'Жауап жазылмаған ' + blank + ' есеп бар. Оларды уақыт біткенше кейін жіберуге болады. ' : '') + 'Жазылған жауаптарды жібересің бе? Жіберілген жауапты өзгертуге болмайды.')) return;
    submit(null, { quiz }, msg, send);
  });
  ansBars[task.n] = { t:task, send, sum };
  card.append(el('div', { class:'stepbar' }, send), sum, msg);
  return card;
}
function paintAns(o, ph){
  const a = o.a, s = o.state, sig = ph + '|' + (s && s.done ? s.best + ':' + s.choice : '');
  if (a.sig === sig) return; a.sig = sig;
  a.fb.innerHTML = '';
  if (s && s.done){
    const good = s.best >= 1; a.inp.value = s.choice !== undefined && s.choice !== null ? s.choice : a.inp.value; a.inp.disabled = true;
    a.row.classList.toggle('ok', good); a.row.classList.toggle('no', !good); a.mark.textContent = good ? '✓' : '✗';
    if (!good) a.fb.append(el('p', { class:'py-diag' }, ['Дұрыс жауап: ', el('b', {text:String(s.ans ?? '')})]), ...(s.diag || []).slice(0, 1).map(d => el('p', { class:'py-note', text:d.text })));
  } else { a.inp.disabled = ph !== 'work'; a.row.classList.remove('ok', 'no'); a.mark.textContent = ''; }
}

/* ---------- Жіберу ---------- */
async function submit(it, body, msgEl, btn, keyArg){
  const key = it ? it.id : (keyArg || 'quiz');
  if (busy[key]) return; busy[key] = true;
  const o = it ? items[it.id] : null, msg = msgEl || (o && o.msg), b = btn || (o && o.bSend);
  if (b) b.disabled = true; if (msg){ msg.className = 'xl-msg'; msg.textContent = 'Нақты орындалып, тексерілуде…'; }
  let j; try { j = await J().api('py/submit', it ? { item:it.id, ...body } : body); } catch (e) { j = { ok:false, error:'net' }; }
  busy[key] = false;
  if (!j.ok){ if (msg){ msg.className = 'xl-msg bad'; msg.textContent = ERR[j.error] || 'Желі қатесі. Қайта көр.'; } if (b) b.disabled = false; paint(); return; }
  j.results.forEach(r => { const o2 = items[r.item]; if (o2){ o2.state = r; o2.explain = r.explain; } });
  D.total = j.total; D.scores = j.scores;
  if (msg){ msg.className = 'xl-msg ok'; msg.textContent = 'Тексерілді.'; }
  paint(); if (it) { const t = (revisionCards[it.id]?.card || items[it.id].card)?.querySelector('.py-res'); if (t) t.scrollIntoView({ block:'nearest', behavior:'smooth' }); }
  if (D.pair && D.pair.has) refreshPair();
}

/* ---------- Жұптық «Сандық»: жұпты оқытушы құрады; сандық және төрт кеңес ---------- */
let winTimer = 0, pairTimer = 0, chestUi = null, hintUi = [];
async function refreshPair(){
  const j = await J().api('py/data'); if (!j.ok || !j.ready || !D) return;
  if (j.pair && j.pair.has && !(D.pair && D.pair.has)){ D = null; loadData(); return; }
  D.pair = j.pair; D.total = j.total; D.scores = j.scores;
  Object.keys(j.state || {}).forEach(id => { if (items[id]) items[id].state = j.state[id]; });
  paint();
}
function chestPanel(){
  const C = D.pair.chest, chip = el('span', { class:'py-chip' }), msg = el('div', { class:'xl-msg', role:'status' }), info = el('p', { class:'py-note' }), win = el('p', { class:'py-ok' });
  const send = async (k, inp, go) => {
    const v = inp.value.trim(); if (!v){ msg.className = 'xl-msg bad'; msg.textContent = 'Жауапты жазыңдар.'; return; }
    go.disabled = true; msg.className = 'xl-msg'; msg.textContent = 'Тексерілуде…';
    const r = await J().api('py/chest', { riddle:k, answer:v }); go.disabled = false;
    if (!r.ok){ msg.className = 'xl-msg bad'; msg.textContent = r.error === 'wait' ? 'Келесі болжамға дейін 10 секунд күтіңіздер.' : (ERR[r.error] || 'Қате. Қайта көріңдер.'); return; }
    D.pair = r.pair; D.total = r.total; D.scores = r.scores; paint();
    if (!r.good){ msg.className = 'xl-msg bad'; msg.textContent = 'Жауап дұрыс емес. Қате жауап сыйлықтан 1 балл алады. Ойланыңдар немесе кеңес алыңдар.'; }
    else if (!r.pair.chest.open){ msg.className = 'xl-msg ok'; msg.textContent = (k + 1) + '-сұрақтың жауабы дұрыс! Екінші сұрақты да тауып, сандықты ашыңдар.'; }
  };
  const ui = C.riddles.map((R, k) => {
    const inp = el('input', { type:'text', maxlength:'60', class:'cf-input py-ans', placeholder:'Жауабың', autocomplete:'off', 'aria-label':(k + 1) + '-сұрақтың жауабы' });
    const go = el('button', { type:'button', class:'btn primary', text:'Тексеру' }), st = el('span', { class:'py-chip' });
    const body = [el('div', { class:'py-rtop' }, [el('b', { text:'❓ ' + (k + 1) + '-сұрақ' }), st])];
    if (R.lines) body.push(el('div', { class:'py-riddle' }, R.lines.map(t => el('p', { text:t }))));
    if (R.img) body.push(el('img', { class:'py-rimg', src:R.img, alt:R.alt || '' }));
    body.push(el('p', { class:'py-text', text:R.ask }));
    const form = el('div', { class:'py-codebox' }, [inp, go]); body.push(form);
    go.addEventListener('click', () => send(k, inp, go));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') send(k, inp, go); });
    return { card:el('div', { class:'py-rcard' }, body), inp, go, st, form };
  });
  chestUi = { chip, msg, info, win, ui };
  return el('div', { class:'py-chest' }, [el('h4', {}, [el('span', { text:'🧰 Сандық' }), el('span', { class:'pt', text:C.max + ' балл' }), chip]), el('p', { class:'py-text', text:C.intro }), ...ui.map(u => u.card), msg, info, win]);
}
function paintChest(){
  if (!chestUi || !D.pair || !D.pair.chest) return;
  const C = D.pair.chest, u = chestUi, ph = phase(), live = ph === 'work' || ph === 'revise';
  u.chip.textContent = C.open ? '🔓 ашылды' : '🔒 жабық'; u.chip.className = 'py-chip ' + (C.open ? 'ok' : '');
  u.ui.forEach((r, k) => { const done = C.riddles[k].solved; r.form.hidden = done; r.go.disabled = !live; r.st.textContent = done ? '✓ жауабы табылды' : 'жауап күтілуде'; r.st.className = 'py-chip ' + (done ? 'ok' : ''); r.card.classList.toggle('done', done); });
  u.info.hidden = C.open; u.info.textContent = 'Қазіргі сыйлық: ' + C.now + ' / ' + C.max + ' балл (кеңес: ' + C.used + ', қате жауап: ' + C.tries + '). Әр кеңес 2 балл, әр қате жауап 1 балл алады.';
  u.win.hidden = !C.open; u.win.textContent = C.open ? '🎉 Сандық ашылды! Сыйлық: ' + C.pts + ' / ' + C.max + ' балл (кеңес: ' + C.used + ', қате жауап: ' + C.tries + ').' : '';
  if (C.open) u.msg.textContent = '';
}
function quizOne(q){
  const card = el('div', { class:'py-item py-quiz' }), box = el('div', { class:'mq' }), pick = { v:null }, fb = el('div', { class:'py-fb' });
  const re = el('button', { type:'button', class:'btn sm', text:'Қайта жауап беру', hidden:true }), go = el('button', { type:'button', class:'btn primary', text:'✓ Жауап беру' }), msg = el('div', { class:'xl-msg', role:'status' });
  box.append(el('p', { text:q.q }));
  if (q.code) box.append(el('pre', { class:'py-qcode', text:q.code }));
  const btns = q.opts.map(op => { const b = el('button', { type:'button', text:op.t }); b.addEventListener('click', () => { if (b.disabled) return; pick.v = op.i; btns.forEach(x => x.classList.toggle('sel', x === b)); }); box.append(b); return b; });
  box.append(fb, re);
  const send = () => { if (pick.v === null){ msg.className = 'xl-msg bad'; msg.textContent = 'Алдымен жауапты таңда.'; return; } submit(q, { choice:pick.v }, msg); };
  re.addEventListener('click', send); go.addEventListener('click', send);
  items[q.id].q = { box, pick, fb, re, go, btns, q, sig:'' };
  card.append(box, el('div', { class:'stepbar' }, go), msg);
  return card;
}
const TAGS = { code:'Код', test:'Тест', bug:'Қатені тап', trace:'Нәтижені тап' };
function hintSlot(it, i){
  const chip = el('span', { class:'py-chip' }), txt = el('div', { class:'py-hint', hidden:true });
  hintUi[i] = { chip, txt };
  return el('div', { class:'py-hcard' }, [el('div', { class:'py-htop' }, [el('b', { text:'💡 Кеңес · ' + (i < 2 ? 1 : 2) + '-сұраққа · ' + (TAGS[it.tag] || '') }), el('span', { class:'pt', text:it.max + ' балл' }), chip]), txt, it.kind === 'quiz' ? quizOne(it) : codeCard(it, { single:true })]);
}
function paintHints(){
  if (!D.pair || !D.pair.hints) return;
  D.pair.hints.forEach((h, i) => { const u = hintUi[i]; if (!u) return; u.txt.hidden = !h.got; u.txt.textContent = h.got ? '🔑 ' + h.text : ''; u.chip.textContent = h.got ? '✓ кеңес ашылды' : '🔒 жабық'; u.chip.className = 'py-chip ' + (h.got ? 'ok' : ''); });
}
function pairSection(sec, t){
  const P = D.pair;
  if (!P || !P.has){ sec.append(el('div', { class:'py-pairbox' }, [el('b', { text:'⏳ Жұп күтілуде' }), el('p', { class:'py-note', text:'Оқытушы жұптарды құрып жатыр. Жұбың белгілі болғанда бет өзі жаңарады (8 секунд сайын тексеріледі).' })])); return; }
  sec.append(el('p', { class:'py-note', text:P.solo ? '👤 Жеке орындап жатырсың.' : '👥 Жұбың: ' + P.partner.name + '. Нәтиже екеуіңе де ортақ: серіктесің шешкен кеңес сенде де ашылады. Кеңес есептерін бөліп алуға болады.' }));
  sec.append(chestPanel(), el('p', { class:'py-note', text:'Жауапты білмесеңдер, кеңес алыңдар. Кеңес есебін дұрыс шешсеңдер, кеңес мәтіні ашылады. Есептерді бөліп алуға болады.' }));
  t.items.forEach((it, i) => { if (i % 2 === 0) sec.append(el('h4', { class:'a2h', text:(i / 2 + 1) + '-сұраққа арналған кеңестер' })); sec.append(hintSlot(it, i)); });
}

/* ---------- Көрсету ---------- */
function paint(){
  if (!D || !D.ready) return;
  paintChest(); paintHints();
  const ph = phase();
  Object.values(items).forEach(o => {
    const it = o.it, s = o.state, ph = tphase(it.task);
    if (it.kind === 'quiz'){ if (it.typed) paintAns(o, ph); else paintQuiz(o, ph); return; }
    const [t, cls] = status(it, s); o.chip.textContent = t; o.chip.className = 'py-chip ' + cls;
    const can = s && s.done ? (s.canRevise && active(ph)) : ph === 'work';
    o.bSend.hidden = isP4() ? true : o.single ? !!(s && s.best >= 1) : !(s && s.done && s.best < 1);
    o.bSend.disabled = !can || !!busy[it.id];
    o.bSend.textContent = s && s.done ? '↻ Түзетіп қайта жіберу (қалды ' + (s ? s.revLeft : 0) + ')' : '✓ Тексеруге жіберу';
    o.bHint.hidden = !(s && s.done && s.best < 1);
    o.ed.setDisabled(isP4()?!(ph==='work'&&!s?.done):!(ph === 'work' || (s && s.done && s.canRevise && ph === 'revise')));
    o.res.innerHTML = ''; o.res.append(resultBox(it, s));
  });
  Object.values(ansBars).forEach(b => {
    const left = b.t.items.filter(i => !(items[i.id].state && items[i.id].state.done)).length, ok = b.t.items.filter(i => items[i.id].state && items[i.id].state.f1 >= 1).length;
    b.send.disabled = !(tphase(b.t.n) === 'work' && left) || !!busy.quiz; b.send.textContent = left ? '✓ Жауаптарды жіберу' + (left < b.t.items.length ? ' (қалған ' + left + ')' : '') : '✓ Жауаптар жіберілді';
    b.sum.hidden = left > 0 || !b.t.items.length; b.sum.textContent = 'Нәтиже: ' + ok + ' / ' + b.t.items.length + ' дұрыс. Қай амалда қателескеніңді «Қорытынды» бөлімінде көресің.';
  });
  Object.values(taskBars).forEach(tb => { const n = tb.t.n, left = tb.t.items.filter(i => !(items[i.id].state && items[i.id].state.done)).length; tb.btn.disabled = !(tphase(n) === 'work' && left) || !!busy['t' + n]; tb.btn.textContent = left ? '✓ ' + n + '-тапсырманы жіберу' + (left < tb.t.items.length ? ' (қалған ' + left + ' есеп)' : '') : '✓ ' + n + '-тапсырма жіберілді'; });
  Object.values(quizBars).forEach(({task, send}) => {
    const left = task.items.some(item => !items[item.id].state?.done);
    send.disabled = !left || tphase(task.n) !== 'work' || !!busy.quiz;
    send.textContent = left ? '✓ Тестті жіберу' : '✓ Тест жіберілді';
  });
  paintBar();paintRevision();
}
function paintQuiz(o, ph){
  const q = o.q, s = o.state, it = o.it, sig = ph + '|' + (s && s.done ? s.tries + ':' + s.best + ':' + (s.choice !== undefined ? s.choice : '') : '');
  if (q.sig === sig) return; q.sig = sig;   /* 8 секундтық жаңартуда таңдалған нұсқа ысырылмауы үшін */
  q.fb.innerHTML = ''; q.re.hidden = true; if (q.go) q.go.hidden = !!(s && s.done);
  if (s && s.done){
    q.btns.forEach(b => { b.disabled = true; });
    const chosen = s.choice !== undefined ? s.choice : null;
    q.btns.forEach((b, i) => { const op = q.q.opts[i]; b.classList.toggle('sel', op.i === chosen); b.classList.toggle('no', op.i === chosen && s.best < 1 && s.f1 < 1); b.classList.toggle('ok', op.i === chosen && s.f1 >= 1); });
    q.fb.append(resultBox(it, s, { explain:o.explain }));
    if (s.canRevise && active(ph) && !isP4()){ q.btns.forEach(b => { b.disabled = false; b.classList.remove('sel'); }); q.re.hidden = false; q.pick.v = null; }
  } else { q.btns.forEach(b => { b.disabled = ph !== 'work'; }); if (q.go) q.go.disabled = ph !== 'work'; }
}
let barEl = null;
function paintBar(){
  if (!barEl || !D) return;
  if (isP4()) { paintRail(); return; }
  const ph = phase(), t = nowS(), left = ph === 'work' ? D.work_until - t : ph === 'revise' ? D.revise_until - t : 0;
  const label = ph === 'work' ? '⏱ Жұмыс: ' + mmss(left) : ph === 'revise' ? '🔁 Қатемен жұмыс: ' + mmss(left) : ph === 'over' ? 'Уақыт бітті' : 'Күтіңіз';
  const tot = barEl.querySelector('.py-bar-t'), sc = barEl.querySelector('.py-bar-s');
  tot.textContent = label; tot.className = 'py-bar-t' + (ph === 'work' && left <= 300 ? ' late' : ph === 'revise' ? ' rev' : '');
  sc.textContent = 'Жиыны: ' + (Math.round((D.total || 0) * 10) / 10) + ' / ' + maxTotal();
  barEl.querySelector('.py-bar-p').innerHTML = '';
  Object.keys(D.scores || {}).forEach(n => { const x = D.scores && D.scores[n]; barEl.querySelector('.py-bar-p').append(el('span', { class:'py-pill' + (x && x.sent ? ' on' : ''), text:n + ': ' + (x && x.sent ? Math.round(x.pts * 10) / 10 : 0) + '/' + (x ? x.max : '') })); });
  if (ph !== D._ph){ D._ph = ph; if (ph === 'revise' || ph === 'over') loadSummary(); }
}

/* 4-сабақ: тапсырма рельсі. Ағымдағы тапсырманың таймері, әр тапсырманың күйі мен баллы */
function paintRail(){
  const t = nowS(), tot = barEl.querySelector('.py-bar-t'), sc = barEl.querySelector('.py-bar-s'), pills = barEl.querySelector('.py-bar-p');
  const open = Object.keys(D.wins || {}).map(Number).filter(n => n >= 1 && n <= 5 && tphase(n) === 'work').sort((a, b) => D.wins[a].until - D.wins[b].until);
  const revUntil = perRev() ? Math.min(...[1, 2, 3, 4].filter(k => revisionActive(k)).map(k => D.wins[10 + k].until), Infinity) : D.wins && D.wins[0] ? D.wins[0].until : 0;
  const rev = perRev() ? revUntil < Infinity : D.wins && D.wins[0] && t <= D.wins[0].until + 45;
  let label = 'Оқытушы тапсырманы бастағанда ол ашылады';
  if (open.length) { const left = D.wins[open[0]].until - t; label = open[0] === 5 && left > 7200 ? '🏠 Үй жұмысы ашық: ' + Math.ceil(left / 3600) + ' сағат қалды' : '⏱ ' + open[0] + '-тапсырма: ' + mmss(left); tot.className = 'py-bar-t' + (left <= 60 ? ' late' : ''); }
  else if (rev) { label = '🔁 Қатемен жұмыс: ' + mmss((perRev() ? revUntil : D.wins[0].until) - t); tot.className = 'py-bar-t rev'; }
  else {
    const finished = hosts.topic === 'P12' && D.tasks.every(task => tphase(task.n) === 'closed');
    if (finished) label = 'Практикалық жұмыс аяқталды';
    else if (D.wins && Object.keys(D.wins).length) label = 'Келесі тапсырманы күтіңіз';
    tot.className = 'py-bar-t';
  }
  tot.textContent = label; sc.textContent = 'Жиыны: ' + (Math.round((D.total || 0) * 10) / 10) + ' / ' + maxTotal();
  pills.innerHTML = '';
  Object.keys(D.scores || {}).forEach(n => { const x = D.scores[n], ph = n === '5' ? (D.hw && D.hw.open ? 'work' : D.hw && D.hw.done ? 'closed' : 'wait') : tphase(+n), ic = ph === 'work' ? '▶' : ph === 'wait' ? '🔒' : '✓';
    pills.append(el('span', { class:'py-pill ' + (ph === 'work' ? 'open' : ph === 'wait' ? 'lock' : 'on'), text:ic + ' ' + n + ': ' + (x && x.sent ? Math.round(x.pts * 10) / 10 : 0) + '/' + (x ? x.max : '') })); });
  hosts.tasks.querySelectorAll('[data-tn]').forEach(c => { const n = +c.dataset.tn, ph = tphase(n); c.className = 'py-tchip ' + ph; c.textContent = ph === 'work' ? '⏱ ' + mmss(D.wins[n].until - t) : ph === 'revise' ? '🔁 қатемен жұмыс' : ph === 'closed' ? 'жабылды' : ph === 'over' ? 'аяқталды' : '🔒 әлі басталған жоқ'; });
  const hc = hosts.tasks.querySelector('[data-hw]'); if (hc && D.hw) { hc.className = 'py-tchip ' + (D.hw.open ? 'work' : D.hw.done ? 'closed' : 'wait'); hc.textContent = D.hw.open ? '● үнемі ашық' : D.hw.done ? 'жабылды' : '🔒 кейін ашылады'; }
  const key = rev ? 'revise' : 'work'; if (key !== D._ph){ D._ph = key; if (key === 'revise') loadSummary(); }
}

/* ---------- 5-тапсырма: үй жұмысы (фото не скриншот), ЖИ бағалайды ---------- */
let hwUi = null, hwBusy = false, hwRevision = 0;
const HW_AI_ERRORS = {quota:'ЖИ сұраныстарының шегі уақытша толды. Кейін қайта тексеріңіз.',auth:'ЖИ кілтін оқытушы тексеруі қажет.',config:'ЖИ кілті бапталмаған.',timeout:'ЖИ уақытында жауап бермеді. Қайта тексеруге болады.',image:'Суретті оқу мүмкін болмады. Басқа фото таңдаңыз.',unavailable:'ЖИ қызметі уақытша бос емес. Қайта тексеруге болады.',model:'ЖИ моделі қолжетімсіз. Қайта тексеріңіз.',invalid_response:'ЖИ дұрыс жауап қайтармады. Қайта тексеріңіз.'};
function shrinkImg(file){
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      let q = 0.78, out = c.toDataURL('image/jpeg', q); while (out.length > 900000 && q > 0.35) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
      URL.revokeObjectURL(url); res(out.split(',')[1]);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    img.src = url;
  });
}
/* P9/P10: үй жұмысының мәтіні серверден (H.spec) келеді; P4-те бұрынғы тұрақты мәтін */
function hwBlocks(H, task, how){
  if (!H.spec) return [task, how];
  return [el('div', { class:'hw-task' }, [el('b', { text:H.spec.title }), el('p', { text:H.spec.lead }), el('ul', {}, H.spec.items.map(t => el('li', { text:t })))]),
    el('div', { class:'hw-how' }, [el('p', { html:'<b>Қалай тапсырамын:</b> ' + H.spec.how.replace(/[<>&]/g, '') + ' Осы жерге жүкте. Жасанды интеллект тексеріп, баллды қояды, оқытушы қаласа өзгертеді.' })])];
}
function hwSection(){
  const H = D.hw || {}, locked = !H.open && !H.done;
  const sec = el('div', { class:'tsk' + (locked ? ' locked' : '') }, [el('h3', {}, [el('span', { class:'num', text:'5' }), (H.spec ? 'Үй жұмысы: ' + H.spec.title.replace(/^Жоба:\s*/, '') : 'Үй жұмысы: «Студент визитқасы»'), el('span', { class:'pt', text:(H.max || 25) + ' балл' }), el('span', { class:'py-tchip wait', 'data-hw':'1' })])]);
  if (locked) { hwUi = null; sec.append(el('p', { class:'muted', text:'Дәптерге орындап, фотосын жібересің.' })); return sec; }
  const task = el('div', { class:'hw-task' }, [el('b', { text:'Жоба: «Студент визитқасы»' }), el('p', { text:'Пайдаланушыдан барлық ақпаратты сұрап, төмендегідей әдемі түрде шығаратын бағдарлама жаз. (Мәтінді өз қалауыңша безендір.)' }),
    el('ul', {}, ['Аты', 'Жасы', 'Қаласы', 'Мамандығы', 'Сүйікті пәні'].map(t => el('li', { text:t })))]);
  const how = el('div', { class:'hw-how' }, [el('p', { html:'<b>Қалай тапсырамын:</b> кодты <code>input()</code> және <code>print()</code> арқылы жаз. <b>Дәптерге жазып фотосын түсір</b> не бағдарламаның <b>скриншотын</b> ал, осы жерге жүкте. Жасанды интеллект тексеріп, баллды бірден қояды, оқытушы қаласа өзгертеді.' })]);
  const fi = el('input', { type:'file', accept:'image/*', class:'hw-file', 'aria-label':'Фото не скриншот таңдау' }), pv = el('img', { class:'hw-prev', alt:'Таңдалған сурет', hidden:true });
  const send = el('button', { type:'button', class:'btn primary', text:'✓ Жіберу', disabled:true }), msg = el('div', { class:'xl-msg', role:'status' }), res = el('div', { class:'hw-res' });
  let photo = '';
  fi.addEventListener('change', async () => {
    photo = ''; send.disabled = true; pv.hidden = true; if (!fi.files[0]) return;
    msg.className = 'xl-msg'; msg.textContent = 'Сурет дайындалып жатыр…';
    try { photo = await shrinkImg(fi.files[0]); pv.src = 'data:image/jpeg;base64,' + photo; pv.hidden = false; msg.textContent = ''; paintHw(); } catch (e) { msg.className = 'xl-msg bad'; msg.textContent = 'Суретті оқу мүмкін болмады. Басқа сурет таңда.'; }
  });
  send.addEventListener('click', async () => {
    if(hwBusy || (!photo && !D.hw?.retryable))return;
    hwBusy=true;hwRevision++;paintHw();msg.className='xl-msg';msg.textContent='Сурет жіберіліп, ЖИ тексеріп жатыр…';
    let r;try{r=await J().api('py/hw',photo?{photo,mime:'image/jpeg'}:{retry:true});}catch(e){r={ok:false,error:'net'};}
    hwBusy=false;hwRevision++;
    if(r.hw)D.hw=r.hw;
    const message=hwUi?.msg||msg;
    if(!r.ok){
      message.className='xl-msg bad';message.textContent=(r.error==='ai'?HW_AI_ERRORS[r.reason]||HW_AI_ERRORS.unavailable:{closed:'Сабақ жабылған. Оқытушыға хабарласыңыз.',auth:'Сабаққа қайта кіріңіз.',no_tries:'Бағаланатын әрекет саны бітті (ең көбі 3).',wait:'Бірнеше секундтан кейін қайта көріңіз.',checking:'Бұл фото қазір тексеріліп жатыр.',bad_request:'Сурет дұрыс емес. Басқа фото таңдаңыз.'}[r.error]||'Байланыс үзілді. Қайта көріңіз.')+(r.saved?' Фото серверде сақталған.':'');paintHw();return;
    }
    D.total=r.total;D.scores=r.scores;message.className='xl-msg ok';message.textContent=r.hw?.status==='graded'?'Тексерілді.':'Фото сақталды. Тексеру кезегіне қосылды.';fi.value='';photo='';pv.hidden=true;paintHw();paintBar();
  });
  hwUi = { fi, send, msg, res, getPhoto:() => photo };
  sec.append(...hwBlocks(H, task, how), el('div', { class:'hw-up' }, [fi, pv, send]), msg, res);
  paintHw();
  return sec;
}
function paintHw(){
  if (!hwUi || !D || !D.hw) return;
  const H = D.hw, u = hwUi, left = Math.max(0, (H.tries || 3) - (H.attempts || 0));
  const checking=hwBusy||H.status==='checking'||H.status==='queued';
  u.send.disabled = checking||!(H.open && left>0 && (u.getPhoto()||H.retryable));
  u.send.textContent=H.status==='queued'?'Кезекте':checking?'Тексерілуде…':!u.getPhoto()&&H.retryable?'↻ Қайта тексеру':'✓ Жіберу';
  u.fi.disabled = checking||!(H.open && left>0);
  u.res.innerHTML = '';
  if(H.status==='queued')u.res.append(el('p',{class:'py-note',text:H.error_kind?'Фото сақталған. ЖИ қызметін күтіп тұр, жүйе тексеруді өзі қайталайды.':'Фото сақталған. Кезегің келгенде автоматты түрде тексеріледі.'}));
  if(H.status==='checking')u.res.append(el('p',{class:'py-note',text:'Фото сақталды. Жасанды интеллект тексеріп жатыр…'}));
  if(H.status==='error')u.res.append(el('p',{class:'py-diag',text:'Фото сақталды. '+(HW_AI_ERRORS[H.error_kind]||HW_AI_ERRORS.unavailable)+' Бұл қате бағаланатын 3 әрекетке кірмейді.'}));
  if (H.done) u.res.append(el('div', { class:'hw-score' }, [el('b', { text:(H.status==='error'||H.status==='checking'||H.status==='queued'?'Алдыңғы баға: ':'Баллың: ') + H.score + ' / ' + H.max }), el('span', { text:' · әрекет: ' + H.attempts + ' / ' + (H.tries || 3) })]), el('p', { class:'py-diag', text:'💡 ' + (H.comment || '') }), el('p', { class:'py-note', text: H.open && left > 0 ? 'Жақсартқың келсе, жаңа фото жүктеп қайта жібер. Соңғы балл есепке алынады.' : 'Бұл баллды оқытушы қарап, қаласа өзгертеді.' }));
}

/* 6-тапсырма: бастапқы тапсырмалардағы қателерді жеке ортада түзету. */
let revisionCards={},revisionHost=null,inlineRev={},taskSecs={};
function inlineList(n){
  if(inlineRev[n])return inlineRev[n].list;
  const clock=el('span',{class:'py-tchip'}),list=el('div',{class:'py-revision-list'});
  const box=el('div',{class:'py-revision py-revision-inline'},[el('h4',{},['🔁 Қатемен жұмыс',clock]),
    el('p',{class:'py-note',text:'Қате жіберген және әлі жібермеген есептерді осы жерде орында. Түзетілген жауапқа жоғалтқан баллдың 70%-ы (тестте 50%-ы) қайтады. Уақытында жіберілмеген есепке ең көбі 70% (тестте 50%) беріледі.'}),list]);
  taskSecs[n].append(box);inlineRev[n]={box,clock,list};return list;
}
function paintRevision(){
  if(!isP4()||!D)return;
  const win=perRev()?[1,2,3,4].map(k=>D.wins?.[10+k]).filter(Boolean).sort((a,b)=>b.until-a.until)[0]:D.wins?.[0];
  if(!win){if(revisionHost)revisionHost.hidden=true;Object.values(inlineRev).forEach(x=>{x.box.hidden=true;});return;}
  if(!revisionHost&&!perRev()){
    revisionHost=el('section',{class:'tsk py-revision',id:'pyRevision','aria-label':'6-тапсырма: қатемен жұмыс'},[
      el('h3',{},[el('span',{class:'num',text:'6'}),'Қатемен жұмыс',el('span',{class:'py-tchip','data-revision-clock':'1'})]),
      el('p',{class:'muted',text:'Қате жіберген есептеріңді осы жерде түзетіп, әрқайсысын қайта жібер. Түзетілген балл бастапқы тапсырмаға қосылады.'}),
      el('p',{class:'py-note',text:'Жылдам есептер мен тестте жоғалтқан баллдың 50%-ын, код есептерінде 70%-ын қайтара аласың.'}),
      el('div',{class:'py-revision-list'})]);
    hosts.tasks.append(revisionHost);
  }
  if(revisionHost)revisionHost.hidden=false;
  const live=revisionActive(),clock=perRev()?{}:revisionHost.querySelector('[data-revision-clock]');
  const nextEnd=perRev()?Math.min(...[1,2,3,4].filter(k=>revisionActive(k)).map(k=>D.wins[10+k].until),Infinity):win.until;
  if(!perRev()){clock.className='py-tchip '+(live?'work':'closed');clock.textContent=live?'⏱ '+mmss(nextEnd-nowS()):'Уақыт аяқталды';}
  else [1,2,3,4].forEach(n=>{const x=inlineRev[n];if(!x)return;const w=revWin(n);x.box.hidden=!w;if(!w)return;const on=revisionActive(n);x.clock.className='py-tchip '+(on?'work':'closed');x.clock.textContent=on?'⏱ '+mmss(w.until-nowS()):'Уақыт аяқталды';});
  const list=perRev()?null:revisionHost.querySelector('.py-revision-list');
  const wrong=Object.values(items).filter(o=>perRev()?(revWin(o.it.task)&&(!o.state?.done||o.state.f1<1)):(o.state?.done&&o.state.f1<1));
  if(!wrong.length){if(list)list.textContent='Қате жауаптар жоқ. Жарайсың!';else Object.values(inlineRev).forEach(x=>{x.box.hidden=true;});return;}
  if(list&&!Object.keys(revisionCards).length)list.replaceChildren();
  wrong.forEach(o=>{
    const it=o.it,s=o.state;let r=revisionCards[it.id];
    if(!r){
      list?.querySelector('.py-revision-empty')?.remove();
      const task=D.tasks.find(t=>t.n===it.task),index=task.items.findIndex(i=>i.id===it.id)+1;
      const card=el('article',{class:'py-item py-revision-item','data-revision-item':String(it.id)});
      card.append(el('h4',{text:it.task+'-тапсырма · '+index+'-есеп · '+(it.title||it.q||'Есеп')}));
      const msg=el('div',{class:'xl-msg',role:'status'}),res=el('div');
      const send=el('button',{type:'button',class:'btn primary',text:'Түзетіп жіберу'});
      r=revisionCards[it.id]={card,msg,res,send,signature:'',buttons:[]};
      if(it.kind==='code'||it.kind==='fix'){
        const text=el('div',{class:'py-text',html:it.text});if(it.fig&&window.PyFig)text.append(window.PyFig.make(it.fig));
        if(it.formula)text.append(el('p',{class:'pf-formula',text:'Формула: '+it.formula}));
        const host=el('div',{class:'py-ed'}),stats={typed:0,assist:0,pasted:0,paste:0,tpl:0};
        card.append(text,host);r.ed=window.CodeEditor.create(host,{lang:'python',stats,allowPaste:true,onChange:v=>save('r'+it.id,v)});
        r.ed.setValue(load('r'+it.id)??o.ed?.getValue()??s.code??it.starter??'');
        const run=el('button',{type:'button',class:'btn',text:'▶ Орындау'}),con=consoleBox();con.bind(()=>r.ed.getValue(),run);
        card.append(el('div',{class:'stepbar'},[run,send]),con.box);
        send.onclick=()=>submit(it,{code:r.ed.getValue(),signals:{...stats,away}},msg,send);
      }else if(it.typed){
        card.append(el('pre',{class:'py-qcode',text:it.code}));
        r.input=el('input',{class:'field py-ans-in',type:'text',maxlength:'20','aria-label':'Түзетілген жауап',placeholder:'Дұрыс нәтижені жаз'});
        r.input.value=String(s.best>=1?s.choice:load('r'+it.id)??s.choice??'');r.input.oninput=()=>save('r'+it.id,r.input.value);
        card.append(r.input,el('div',{class:'stepbar'},send));
        send.onclick=()=>{if(!r.input.value.trim()){msg.textContent='Алдымен жауап жаз.';return;}submit(it,{choice:r.input.value.trim()},msg,send);};
      }else{
        card.append(el('p',{text:it.q}));if(it.code)card.append(el('pre',{class:'py-qcode',text:it.code}));
        const saved=load('r'+it.id);r.choice=saved===null?null:Number(saved);
        it.opts.forEach(op=>{const b=el('button',{type:'button',class:'btn',text:op.t});b.onclick=()=>{r.choice=op.i;save('r'+it.id,String(op.i));r.buttons.forEach(x=>x.b.classList.toggle('sel',x.i===op.i));};r.buttons.push({b,i:op.i});card.append(b);});
        card.append(el('div',{class:'stepbar'},send));send.onclick=()=>{if(r.choice===null){msg.textContent='Жауапты таңда.';return;}submit(it,{choice:r.choice},msg,send);};
      }
      card.append(msg,res);(list||inlineList(it.task)).append(card);
    }
    const liveI=perRev()?revisionActive(it.task):live,can=s.done?s.canRevise:true,enabled=liveI&&can&&!busy[it.id];r.send.disabled=!enabled;
    r.send.textContent=!s.done?'Жіберу (баллдың '+(it.kind==='quiz'?'50':'70')+'%-ы)':s.late?'Кеш жіберілді':s.best>=1?'✓ Түзетілді':!s.canRevise?'Әрекет саны аяқталды':'Түзетіп жіберу ('+s.revLeft+' әрекет)';
    if(!r.hint){r.hint=el('p',{class:'py-note'});r.card.insertBefore(r.hint,r.msg);}
    r.hint.hidden=liveI||!can;r.hint.textContent=revWin(it.task)?'Қатемен жұмыс уақыты аяқталды, бұл есепті енді жіберуге болмайды.':'';
    if(r.ed)r.ed.setDisabled(!enabled);if(r.input)r.input.disabled=!enabled;
    r.buttons.forEach(x=>{x.b.disabled=!enabled;x.b.classList.toggle('sel',x.i===(s.best>=1?s.choice:r.choice));});
    r.card.classList.toggle('fixed',s.best>=1);
    const signature=JSON.stringify([s.tries,s.best,s.pts,liveI]);
    if(r.signature!==signature){r.signature=signature;r.res.replaceChildren(resultBox(it,s));}
  });
}

/* ---------- Құру ---------- */
function build(){
  hosts.tasks.innerHTML = ''; items = {}; ansBars = {}; quizBars = {}; taskBars={};revisionCards={};inlineRev={};taskSecs={};revisionHost=null;chestUi = null; hintUi = [];
  D.tasks.forEach(t => t.items.forEach(it => { items[it.id] = { it, state:D.state[it.id] }; }));
  barEl = el('div', { class:'py-bar', role:'status' }, [el('div', { class:'py-bar-t' }), el('div', { class:'py-bar-s' }), el('div', { class:'py-bar-p' })]);
  hosts.tasks.append(barEl);
  const info = { 1:'Берілген есептерге Python кодын жаз. Әр есеп жеке тексеріледі.', 2:'Күрделірек есептер. Кірістірілген шарттарды қолдан.', 3:'Кодта қате бар. Қатені тауып түзет.', 4:'5 сұрақ. Бір жауап таңда.' };
  D.tasks.forEach(t => {
    const sec = el('div', { class:'tsk' + (t.n === 2 && !isP4() ? ' main' : '') + (t.locked && isP4() ? ' locked' : '') }, [el('h3', {}, [el('span', { class:'num', text:String(t.n) }), t.title, el('span', { class:'pt', text:(t.items.length ? t.items.reduce((a, i) => a + i.max, 0) : (D.scores && D.scores[t.n] ? D.scores[t.n].max : '')) + ' балл' }), isP4() ? el('span', { class:'py-tchip', 'data-tn':String(t.n) }) : null]), el('p', { class:'muted', text:t.locked && isP4() ? 'Оқытушы бастағанда тапсырма осы жерде ашылады. Бет өзі жаңарады.' : (t.info || info[t.n]) })]);
    taskSecs[t.n] = sec;
    if (t.locked && isP4()) { hosts.tasks.append(sec); return; }
    if (t.pair) pairSection(sec, t);
    else if (t.items.every(item => item.typed)) sec.append(ansCard(t));
    else if (t.items[0].kind === 'quiz') sec.append(quizCard(t));
    else {
      t.items.forEach((it, index) => {
        const card = codeCard(it);
        sec.append(hosts.topic === 'P12'
          ? el('details', {class:'p12-exercise', open:index === 0}, [
            el('summary', {}, [el('b', {text:(index + 1) + '. ' + it.title}), el('span', {class:'p12-exercise-meta'}, [el('span', {text:it.max + ' балл'}), items[it.id].chip])]), card
          ])
          : card);
      });
      sec.append(taskBar(t));
    }
    hosts.tasks.append(sec);
  });
  if (isP4() && !(D.hw && D.hw.off)) hosts.tasks.append(hwSection());
  paint(); clearInterval(tick); tick = setInterval(() => { if (!document.hidden) { paintBar();paintRevision(); const p = phase(); if (p !== lastPh){ lastPh = p; paint(); } } }, 1000);
}
let lastPh = '';


/* Мұғалім (қонақ) үшін: тапсырмалардың шарты, балы мен уақыты. Жауап кілті жіберілмейді. */
async function guestPreview(){
  hosts.tasks.innerHTML = '';
  hosts.tasks.append(el('p', { class:'notice', text:'Мұғалім ретінде кірдіңіз. Тапсырмаларды студенттер орындайды, төменде олардың шарты көрсетілген.' }));
  const j = await J().api('py/sample/' + (hosts.topic || 'P7'));
  if (!j.ok || !j.tasks){ hosts.tasks.append(el('p', { class:'muted', text:'Тапсырмалар алдын ала көрсетілмеді.' })); return; }
  j.tasks.forEach(t => {
    const sec = el('section', { class:'tsk' }, [el('h3', {}, [el('span', { class:'num', text:String(t.n) }), t.title, el('span', { class:'pt', text:t.items.reduce((a, i) => a + i.max, 0) + ' балл' })])]);
    if (t.info) sec.append(el('p', { class:'muted', text:t.info }));
    t.items.forEach((it, i) => {
      const card = el('div', { class:'py-item' }, [el('b', { text:(i + 1) + '. ' + (it.title || '') + ' · ' + it.max + ' балл' })]);
      if (it.kind === 'quiz'){
        card.append(el('p', { text:it.q || '' }));
        if (it.code) card.append(el('pre', { class:'py-qcode', text:it.code }));
        (it.opts || []).forEach(o => card.append(el('div', { class:'muted', text:'○ ' + o.t })));
        if (it.typed) card.append(el('div', { class:'muted', text:'Жауап қолмен жазылады' }));
      } else {
        const body = el('div', { class:'py-text' }); body.innerHTML = it.text || '';
        card.append(body);
      }
      sec.append(card);
    });
    hosts.tasks.append(sec);
  });
}
/* Есептер парағы бар бетте тірі тапсырмалар тек осы тақырыптың сабағы ашық кезде парақтың үстінде тұрады.
   Мұғалімге олардың шарты парақтан кейін көрінеді, қалғандарға тек есептер парағы көрінеді. */
function placeTasks(m){
  const sheet = document.querySelector('#task .pk');
  if (!sheet) return;
  const live = !!m && !m.guest && !!m.session && m.session.topic === (hosts.topic || 'P7');
  hosts.tasks.hidden = !live && !(m && m.guest);
  document.querySelectorAll('#task [data-live-info]').forEach(box => { box.hidden = !live; });
  if (live) sheet.before(hosts.tasks); else sheet.after(hosts.tasks);
}
async function loadData(){
  const m = me();
  placeTasks(m);
  if (!m){ hosts.tasks.innerHTML = ''; hosts.tasks.append(el('p', { class:'notice', text:'Тапсырмаларды көру үшін оқытушы көрсеткен кодпен сабаққа кіріңіз.' }), el('div', { class:'stepbar' }, el('button', { type:'button', class:'btn primary', text:'🔑 Сабаққа кіру', onclick:() => J().open() }))); D = null; return; }
  if (m.guest){ await guestPreview(); return; }
  if (!m.session || m.session.topic !== (hosts.topic || 'P7')){ hosts.tasks.innerHTML = ''; hosts.tasks.append(el('p', { class:'notice', text:'Бұл тақырып бойынша сабақ әлі ашылмаған. Оқытушы сабақты бастағанда осы бет жаңарады.' })); D = null; return; }
  const who = m.student.name + '|' + m.session.id;
  if (D && D.ready && D.who === who){ paint(); return; }
  const j = await J().api('py/data');
  if (!j.ok){ hosts.tasks.innerHTML = ''; hosts.tasks.append(el('p', { class:'errbox', text:ERR[j.error] || 'Тапсырмаларды жүктеу мүмкін болмады.' })); return; }
  if (!j.ready){
    D = null; hosts.tasks.innerHTML = ''; hosts.tasks.append(el('p', { class:'notice', text:'✓ Сабаққа кірдіңіз. Оқытушы жұмысты бастағанда тапсырмалар осы жерде ашылады. Бет өзі жаңарады.' }));
    clearTimeout(polling); polling = setTimeout(loadData, 4000); return;
  }
  const first = !D || D.who !== who; D = j; D.who = who; D._lk = lockKey(j);
  if (first || !hosts.tasks.querySelector('.py-bar')) build(); else { Object.keys(j.state).forEach(id => { if (items[id]) items[id].state = j.state[id]; }); paint(); }
}

/* ---------- Қорытынды: дағдылар, уақыт, қайталау ---------- */
async function loadSummary(){
  if (!hosts.summary) return;
  if (!me()){ hosts.summary.innerHTML = ''; hosts.summary.append(el('p', { class:'notice', text:'Нәтижеңді көру үшін алдымен сабаққа кіріңіз.' }), el('div', { class:'stepbar' }, el('button', { type:'button', class:'btn primary', text:'🔑 Сабаққа кіру', onclick:() => J().open() }))); return; }
  if (me().session?.topic !== hosts.topic) { hosts.summary.textContent = 'Бұл сабақтың нәтижесін көру үшін осы тақырыптың кодымен кіріңіз.'; return; }
  const j = await J().api('py/summary'); if (!j.ok) return;
  const box = hosts.summary; box.innerHTML = '';
  const mm = s => s === null ? '—' : mmss(s);
  box.append(el('div', { class:'py-total' }, [el('b', { text:'Жиыны: ' + (Math.round(j.total * 10) / 10) + ' / ' + Object.values(j.scores || {}).reduce((a, x) => a + x.max, 0) }), el('span', { text:' (қатемен жұмыс есепке алынған)' })]));
  const done = j.rows.filter(r => r.done);
  if (!done.length){ box.append(el('p', { class:'muted', text:'Әлі есеп жіберілген жоқ.' })); return; }
  box.append(el('div', { class:'tbwrap' }, el('table', { class:'tb' }, [el('thead', {}, el('tr', {}, ['Есеп', 'Балл', 'Әрекет', 'Бірінші әрекет', 'Уақыт'].map(t => el('th', { text:t })))), el('tbody', {}, j.rows.map(r => el('tr', {}, [el('td', { text:r.task + '.' + (r.k || (r.id % 10)) + ' ' + r.title }), el('td', { text:r.done ? (Math.round(r.pts * 10) / 10) + ' / ' + r.max : '—' }), el('td', { text:r.done ? String(r.tries) : '—' }), el('td', { text:r.done ? Math.round(r.f1 * 100) + '%' : '—' }), el('td', { text:mm(r.secs) })])))])));
  const rep = j.skills.filter(s => s.state === 'repeat'), fx = j.skills.filter(s => s.state === 'fixed'), okk = j.skills.filter(s => s.state === 'ok');
  const list = (arr, cls, ico) => arr.map(s => el('li', { class:cls }, [el('b', { text:ico + ' ' + s.name }), el('p', { text:s.tip })]));
  if (rep.length) box.append(el('h4', { class:'a2h', text:'Қайталауға тұрады' }), el('ul', { class:'py-skills' }, list(rep, 'bad', '⚠')));
  if (fx.length) box.append(el('h4', { class:'a2h', text:'Қатемен жұмыс арқылы түзеттің' }), el('ul', { class:'py-skills' }, list(fx, 'mid', '↻')));
  if (okk.length) box.append(el('h4', { class:'a2h', text:'Жақсы меңгердің' }), el('ul', { class:'py-skills compact' }, okk.map(s => el('li', { class:'ok', text:'✓ ' + s.name }))));
  if (!rep.length && !fx.length) box.append(el('p', { class:'py-ok', text:'Бәрін қатесіз орындадың. Тамаша!' }));
}

/* Еркін компилятор: теория бетінде кодты тексеріп көру. input() жолдың өзінде сұралады; сабаққа кірген соң жұмыс істейді */
function playground(host, starter){
  const edHost = el('div', { class:'py-ed' }), run = el('button', { type:'button', class:'btn primary', text:'▶ Орындау' }), con = consoleBox(), note = el('div', { class:'xl-msg', role:'status' });
  const login = el('button', { type:'button', class:'btn', text:'🔑 Сабаққа кіру', onclick:() => J().open() });
  host.append(edHost, el('div', { class:'stepbar' }, [run, login]), con.box, note);
  const ed = window.CodeEditor.create(edHost, { lang:'python' }); ed.setValue(starter || '', true);
  con.bind(() => ed.getValue(), run);
  const sync = () => { const m = J().get(); login.hidden = !!m; run.disabled = !m; note.className = 'xl-msg' + (m ? '' : ' bad'); note.textContent = m ? '' : 'Орындау үшін жоғарыдағы «Сабаққа кіру» арқылы кір. Қаласаң, онлайн компиляторды қолдан.'; };
  sync(); J().on(sync);
}

window.PyWork = {
  mount(h){
    hosts = h; root = h.tasks;
    J().on(() => loadData());
    clearInterval(pairTimer); pairTimer = setInterval(() => { if (document.hidden || !D || !D.pair) return; if (!D.pair.has){ J().api('py/data').then(j => { if (j.ok && j.pair && j.pair.has){ D = null; loadData(); } }); } else if (!D.pair.solo && phase() !== 'over') refreshPair(); }, 8000);
    clearInterval(winTimer); winTimer = setInterval(async () => {   /* 4-сабақ: оқытушы тапсырманы бастағанда бет өзі жаңарады */
      if (document.hidden || !D || !D.ready || !isP4()) return;
      const revision=hwRevision;
      const j = await J().api('py/data'); if (!j.ok || !j.ready || !D) return;
      if(hwBusy||revision!==hwRevision){j.hw=D.hw;j.total=D.total;if(j.scores&&D.scores)j.scores[5]=D.scores[5];}
      if (lockKey(j) !== D._lk){ const who = D.who; D = j; D.who = who; D._lk = lockKey(j); build(); return; }
      D.wins = j.wins; D.hw = j.hw; D.total = j.total; D.scores = j.scores; paintHw(); Object.keys(j.state || {}).forEach(id => { if (items[id]) items[id].state = j.state[id]; }); paint();
    }, 5000);
    if (h.summaryBtn) h.summaryBtn.addEventListener('click', loadSummary);
    loadData();
  }
};
window.PyWork.playground = playground;
})();
