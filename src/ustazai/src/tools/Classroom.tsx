import { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { CircleHelp, Copy, Dices, Frown, Mic, Minus, Pause, Play, Plus, RotateCcw, Shuffle, Smile, Trash2, Undo2 } from 'lucide-react';
import { beep, Choice, cx, Field, NameList, parseNames, shuffle, Stepper, useNames, useStored } from '../ui';

const party = () => void confetti({ particleCount: 90, spread: 80, origin: { y: .6 }, disableForReducedMotion: true });
const unique = (text: string) => [...new Set(parseNames(text))];

/* ---------- Таймер ---------- */
export function LessonTimer() {
  const [minutes, setMinutes] = useStored('timer:minutes', 5);
  const [sound, setSound] = useStored('timer:sound', true);
  const [left, setLeft] = useState(minutes * 60000);
  const [until, setUntil] = useState(0);
  const running = until > 0, seconds = Math.ceil(left / 1000), total = minutes * 60000;
  const loud = useRef(sound); loud.current = sound;
  /* Уақыт соңғы сәттен есептеледі: қойынды жасырылса да кешікпейді. */
  useEffect(() => {
    if (!until) return;
    const tick = () => { const rest = until - Date.now(); setLeft(Math.max(0, rest)); if (rest <= 0) { setUntil(0); if (loud.current) beep(4); } };
    const timer = setInterval(tick, 200); document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, [until]);
  useEffect(() => { let lock: any; if (running) (navigator as any).wakeLock?.request('screen').then((l: any) => { lock = l; }).catch(() => {}); return () => { void lock?.release?.(); }; }, [running]);
  const pick = (value: number) => { setUntil(0); setMinutes(value); setLeft(value * 60000); };
  const toggle = () => { if (running) { setLeft(Math.max(0, until - Date.now())); setUntil(0); } else setUntil(Date.now() + (left > 0 ? left : total)); };
  const add = () => { if (running) setUntil(until + 60000); else setLeft(left + 60000); };
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  return <section className={cx('card timer', seconds === 0 && 'over', running && seconds <= 30 && 'soon')}>
    <div className="dial" style={{ '--part': Math.min(1, left / total) } as React.CSSProperties}><output role="timer">{clock}</output>{seconds === 0 && <p role="status">Уақыт бітті</p>}</div>
    <div className="row center"><button className="btn primary big" type="button" onClick={toggle}>{running ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}{running ? 'Кідірту' : 'Бастау'}</button><button className="btn big" type="button" onClick={() => pick(minutes)}><RotateCcw size={18} aria-hidden="true" />Басынан</button><button className="btn big" type="button" onClick={add}><Plus size={18} aria-hidden="true" />1 минут</button></div>
    <div className="row center">{[1, 2, 3, 5, 10, 15, 20, 45].map(v => <button key={v} type="button" className="chip" aria-pressed={v === minutes} onClick={() => pick(v)}>{v} мин</button>)}</div>
    <div className="row center timer-more"><Stepper label="Өз уақытым, минут" min={1} max={180} value={minutes} onChange={pick} /><label className="check"><input type="checkbox" checked={sound} onChange={e => { setSound(e.target.checked); if (e.target.checked) beep(); }} />Соңында дыбыс беру</label></div>
  </section>;
}

/* ---------- Топқа бөлу ---------- */
export function Groups() {
  const [text, setText] = useNames();
  const [by, setBy] = useStored<'count' | 'size'>('groups:by', 'count');
  const [n, setN] = useStored('groups:n', 3);
  const [groups, setGroups] = useState<string[][]>([]);
  const [note, setNote] = useState('');
  const names = parseNames(text);
  const count = Math.max(1, Math.min(names.length, by === 'count' ? n : Math.ceil(names.length / n)));
  const split = () => { const out: string[][] = Array.from({ length: count }, () => []); shuffle(names).forEach((name, i) => out[i % count].push(name)); setGroups(out); setNote(''); };
  const copy = () => navigator.clipboard.writeText(groups.map((g, i) => `${i + 1}-топ: ${g.join(', ')}`).join('\n')).then(() => setNote('Көшірілді'), () => setNote('Көшіруге рұқсат жоқ'));
  return <div className="split"><section className="card setup"><NameList value={text} onChange={setText} />
    <Choice label="Қалай бөлу керек" value={by} options={[['count', 'Топ саны бойынша'], ['size', 'Адам саны бойынша']]} onChange={setBy} />
    <Stepper label={by === 'count' ? 'Неше топ' : 'Бір топта неше адам'} min={2} max={12} value={n} onChange={setN} />
    <button className="btn primary big" type="button" disabled={names.length < 2} onClick={split}><Shuffle size={18} aria-hidden="true" />{groups.length ? 'Қайта бөлу' : 'Топқа бөлу'}</button></section>
    <section className="card">{groups.length ? <><div className="row between"><h2>{groups.length} топ</h2><div className="row"><span role="status">{note}</span><button className="btn" type="button" onClick={() => void copy()}><Copy size={16} aria-hidden="true" />Көшіру</button></div></div><div className="groups">{groups.map((g, i) => <div key={i} className={'g' + i % 5}><h3>{i + 1}-топ</h3><ul>{g.map((name, k) => <li key={k}>{name}</li>)}</ul></div>)}</div></> : <div className="empty"><Shuffle size={30} aria-hidden="true" /><p>Тізімді жазып, топтарға бөліңіз.</p></div>}</section></div>;
}

/* ---------- Кездейсоқ таңдау ---------- */
export function Picker() {
  const [text, setText] = useNames();
  const [once, setOnce] = useStored('picker:once', true);
  const [called, setCalled] = useState<string[]>([]);
  const [shown, setShown] = useState('');
  const [spin, setSpin] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const names = unique(text), pool = once ? names.filter(n => !called.includes(n)) : names;
  function pick() {
    if (spin || !pool.length) return;
    const winner = pool[Math.floor(Math.random() * pool.length)];
    let step = 0;
    setSpin(true);
    const roll = () => {
      if (++step > 16 || pool.length === 1) { setShown(winner); setSpin(false); setCalled(list => [winner, ...list.filter(n => n !== winner)]); party(); return; }
      setShown(pool[Math.floor(Math.random() * pool.length)]); timer.current = window.setTimeout(roll, 45 + step * step * 1.1);
    };
    roll();
  }
  return <div className="split"><section className="card setup"><NameList value={text} onChange={setText} /><label className="check"><input type="checkbox" checked={once} onChange={e => setOnce(e.target.checked)} />Шыққан адам қайта шықпасын</label></section>
    <section className="card picker"><output className={cx('picked', spin && 'rolling')} aria-live={spin ? 'off' : 'polite'}>{shown || 'Кім жауап береді?'}</output>
      <div className="row center"><button className="btn primary big" type="button" disabled={spin || !pool.length} onClick={pick}><Dices size={20} aria-hidden="true" />Таңдау</button></div>
      <p className="note">{!names.length ? 'Алдымен тізімді толтырыңыз.' : once ? pool.length ? `Қалғаны: ${pool.length}` : 'Барлығы шықты.' : `Тізімде ${names.length} адам`}</p>
      {called.length > 0 && <><div className="row between"><h3>Шыққандар</h3><button className="btn" type="button" onClick={() => { setCalled([]); setShown(''); }}><Undo2 size={16} aria-hidden="true" />Барлығын қайтару</button></div><div className="chips">{called.map(n => <button key={n} type="button" className="chip" title="Тізімге қайтару" onClick={() => setCalled(called.filter(x => x !== n))}>{n}</button>)}</div></>}</section></div>;
}

/* ---------- Сабақтағы бағалау ---------- */
export function Assess() {
  const [text, setText] = useNames();
  const [top, setTop] = useStored('assess:max', 10);
  const [marks, setMarks] = useStored<Record<string, number>>('assess:marks', {});
  const [at, setAt] = useState('');
  const [note, setNote] = useState('');
  const [sure, setSure] = useState(false);
  const names = unique(text), graded = names.filter(n => n in marks);
  const mean = graded.length ? graded.reduce((s, n) => s + marks[n], 0) / graded.length : 0;
  const best = graded.length ? Math.max(...graded.map(n => marks[n])) : 0;
  const give = (value: number) => { setMarks({ ...marks, [at]: value }); const next = names.slice(names.indexOf(at) + 1).find(n => !(n in marks)); setAt(next || ''); };
  const clear = (name: string) => { const { [name]: _, ...rest } = marks; setMarks(rest); };
  const copy = () => navigator.clipboard.writeText(names.map(n => `${n}\t${marks[n] ?? ''}`).join('\n')).then(() => setNote('Көшірілді. Excel-ге қоюға болады.'), () => setNote('Көшіруге рұқсат жоқ'));
  return <div className="split"><section className="card setup"><NameList value={text} onChange={setText} /><Choice label="Ең жоғары балл" value={String(top)} options={[['5', '5'], ['10', '10'], ['100', '100']]} onChange={v => setTop(Number(v))} />
    <p className="note">Бұл уақытша парақ: балл осы құрылғыда сақталады, журналға түспейді.</p></section>
    <section className="card"><div className="row between"><h2>{graded.length} / {names.length} бағаланды</h2><div className="row"><span role="status">{note}</span><button className="btn" type="button" disabled={!graded.length} onClick={() => void copy()}><Copy size={16} aria-hidden="true" />Көшіру</button>
      {sure ? <button className="btn danger" type="button" onClick={() => { setMarks({}); setSure(false); setAt(''); }}>Иә, өшіру</button> : <button className="btn" type="button" disabled={!graded.length} onClick={() => setSure(true)}><Trash2 size={16} aria-hidden="true" />Тазалау</button>}</div></div>
      {graded.length > 0 && <p className="note">Орташа балл {mean.toFixed(1)}. Ең жоғары балл {best}{best > 0 && ': ' + graded.filter(n => marks[n] === best).slice(0, 4).join(', ')}</p>}
      {names.length ? <div className="marks">{names.map(n => <button key={n} type="button" aria-pressed={at === n} className={cx(n in marks && 'done')} onClick={() => setAt(at === n ? '' : n)}><span>{n}</span><b>{marks[n] ?? '–'}</b><i style={{ width: `${n in marks ? Math.min(100, marks[n] / top * 100) : 0}%` }} /></button>)}</div> : <p className="note">Тізімді толтырыңыз.</p>}
      {at && names.includes(at) && <div className="grade"><h3>{at}</h3><div className="chips">{(top <= 10 ? Array.from({ length: top + 1 }, (_, i) => i) : [0, 10, 20, 30, 40, 50, 60, 70, 75, 80, 85, 90, 95, 100]).map(v => <button key={v} type="button" className="chip" aria-pressed={marks[at] === v} onClick={() => give(v)}>{v}</button>)}{at in marks && <button type="button" className="chip" onClick={() => clear(at)}>Баллды алып тастау</button>}</div></div>}
    </section></div>;
}

/* ---------- Рефлексия ---------- */
const moods = [['ok', 'Түсіндім', Smile], ['ask', 'Сұрағым бар', CircleHelp], ['hard', 'Қиын болды', Frown]] as const;
type Mood = typeof moods[number][0];
export function Reflection() {
  const [view, setView] = useStored<'bars' | 'tree'>('reflection:view', 'tree');
  const [votes, setVotes] = useStored<Mood[]>('reflection:votes', []);
  const count = (key: Mood) => votes.filter(v => v === key).length;
  /* Жапырақтар бұтақтардың маңына әрқашан бірдей ретпен орналасады. */
  const spot = (i: number) => { const a = i * 2.39996, r = Math.sqrt((i % 60 + .6) / 60); return { x: 200 + Math.cos(a) * r * 138, y: 128 + Math.sin(a) * r * 98 }; };
  return <section className="card reflection">
    <div className="row between"><Choice label="Көрінісі" value={view} options={[['tree', 'Жетістік ағашы'], ['bars', 'Бағандар']]} onChange={setView} /><div className="row"><button className="btn" type="button" disabled={!votes.length} onClick={() => setVotes(votes.slice(0, -1))}><Undo2 size={16} aria-hidden="true" />Соңғысын қайтару</button><button className="btn" type="button" disabled={!votes.length} onClick={() => setVotes([])}><RotateCcw size={16} aria-hidden="true" />Жаңа сабақ</button></div></div>
    {view === 'tree' ? <svg viewBox="0 0 400 330" className="tree" role="img" aria-label={`${votes.length} жауап`}><path d="M190 318c6-50 4-90-2-130l-52-58 58 40 2-70 10 72 52-46-46 66c-6 40-4 80 4 126z" fill="#8a6a4d" /><path d="M120 320h160" stroke="#c9d8d1" strokeWidth="4" strokeLinecap="round" />{votes.map((v, i) => { const { x, y } = spot(i); return <path key={i} className={'leaf ' + v} transform={`translate(${x} ${y}) rotate(${i * 47 % 360})`} d="M0-12C10-9 10 7 0 13-10 7-10-9 0-12z" />; })}</svg>
      : <div className="bars">{moods.map(([key, label]) => <div key={key}><b>{count(key)}</b><i className={key} style={{ height: `${votes.length ? count(key) / votes.length * 100 : 0}%` }} /><span>{label}</span></div>)}</div>}
    <div className="moods">{moods.map(([key, label, Icon]) => <button key={key} type="button" className={key} onClick={() => setVotes([...votes, key])}><Icon size={34} aria-hidden="true" /><b>{label}</b><small>{count(key)}</small></button>)}</div>
    <p className="note" role="status">{votes.length ? `${votes.length} жауап. ${Math.round(count('ok') / votes.length * 100)}% тақырыпты түсінді.` : 'Әр студент шығарда бір батырманы басады.'}</p>
  </section>;
}

/* ---------- Шу өлшегіш ---------- */
export function Noise() {
  const [on, setOn] = useState(false);
  const [level, setLevel] = useState(0);
  const [limit, setLimit] = useStored('noise:limit', 60);
  const [sound, setSound] = useStored('noise:sound', false);
  const [loud, setLoud] = useState(0);
  const [note, setNote] = useState('');
  const options = useRef({ limit, sound }); options.current = { limit, sound };
  useEffect(() => {
    if (!on) return;
    let closed = false, stream: MediaStream | undefined, audio: AudioContext | undefined, timer = 0, smooth = 0, over = 0, quiet = true;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        if (closed) { stream.getTracks().forEach(t => t.stop()); return; }
        audio = new AudioContext(); await audio.resume();
        const meter = audio.createAnalyser(); meter.fftSize = 2048; audio.createMediaStreamSource(stream).connect(meter);
        const data = new Float32Array(meter.fftSize);
        timer = window.setInterval(() => {
          meter.getFloatTimeDomainData(data);
          const rms = Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length), db = 20 * Math.log10(rms || 1e-5);
          const value = Math.max(0, Math.min(100, (db + 65) / 55 * 100));
          smooth += (value - smooth) * (value > smooth ? .35 : .12); setLevel(Math.round(smooth));
          if (smooth > options.current.limit) { over++; if (over === 10 && quiet) { quiet = false; setLoud(n => n + 1); if (options.current.sound) beep(2, 520); } } else { over = 0; if (smooth < options.current.limit - 6) quiet = true; }
        }, 100);
      } catch { if (!closed) { setOn(false); setNote('Микрофон ашылмады. Браузерде микрофонға рұқсат беріңіз.'); } }
    })();
    return () => { closed = true; clearInterval(timer); stream?.getTracks().forEach(t => t.stop()); if (audio && audio.state !== 'closed') void audio.close(); setLevel(0); };
  }, [on]);
  const state = !on ? 'off' : level > limit ? 'loud' : level > limit * .75 ? 'mid' : 'calm';
  return <section className={'card noise ' + state}>
    <div className="noise-face" role="status"><b>{{ off: 'Өшірулі', calm: 'Тыныш, жарайсыздар!', mid: 'Дауыс көтеріліп барады', loud: 'Тым шулы!' }[state]}</b></div>
    <div className="meter" role="meter" aria-label="Шу деңгейі" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}><i style={{ width: level + '%' }} /><span style={{ left: limit + '%' }} /></div>
    <Field label={`Рұқсат етілген шек: ${limit}`}>{id => <input id={id} type="range" min={20} max={95} value={limit} onChange={e => setLimit(Number(e.target.value))} />}</Field>
    <div className="row center"><button className="btn primary big" type="button" onClick={() => { setNote(''); setLoud(0); setOn(!on); }}><Mic size={19} aria-hidden="true" />{on ? 'Тоқтату' : 'Микрофонды қосу'}</button><label className="check"><input type="checkbox" checked={sound} onChange={e => setSound(e.target.checked)} />Шуласа, белгі беру</label></div>
    <p className="note">{note || (on ? `Шектен асқаны: ${loud} рет` : 'Дыбыс жазылмайды, тек қаттылығы өлшенеді.')}</p></section>;
}

/* ---------- Ұпай тақтасы ---------- */
interface Team { id: number; name: string; score: number }
export function Score() {
  const [teams, setTeams] = useStored<Team[]>('score:teams', [{ id: 1, name: '1-топ', score: 0 }, { id: 2, name: '2-топ', score: 0 }, { id: 3, name: '3-топ', score: 0 }]);
  const [step, setStep] = useStored('score:step', '1');
  const [past, setPast] = useState<Team[][]>([]);
  const change = (next: Team[]) => { setPast(p => [...p.slice(-30), teams]); setTeams(next); };
  const order = useMemo(() => [...teams].sort((a, b) => b.score - a.score), [teams]);
  const place = (t: Team) => order.findIndex(o => o.score === t.score) + 1;
  const led = teams.some(t => t.score !== 0);
  return <section className="card score"><div className="row between"><Choice label="Бір басқанда" value={step} options={[['1', '1 ұпай'], ['5', '5 ұпай'], ['10', '10 ұпай']]} onChange={setStep} />
    <div className="row"><button className="btn" type="button" disabled={!past.length} onClick={() => { setTeams(past[past.length - 1]); setPast(past.slice(0, -1)); }}><Undo2 size={16} aria-hidden="true" />Қайтару</button><button className="btn" type="button" onClick={() => change(teams.map(t => ({ ...t, score: 0 })))}><RotateCcw size={16} aria-hidden="true" />Нөлдеу</button><button className="btn" type="button" disabled={teams.length >= 8} onClick={() => { const id = Math.max(0, ...teams.map(t => t.id)) + 1; change([...teams, { id, name: `${teams.length + 1}-топ`, score: 0 }]); }}><Plus size={16} aria-hidden="true" />Топ қосу</button></div></div>
    <div className="score-grid">{teams.map((t, i) => <div key={t.id} className={cx('g' + i % 5, led && place(t) === 1 && 'lead')}><div className="row between"><input aria-label="Топ атауы" maxLength={24} value={t.name} onChange={e => setTeams(teams.map(x => x.id === t.id ? { ...x, name: e.target.value } : x))} />{teams.length > 1 && <button type="button" className="icon-btn" aria-label={t.name + ' топты алып тастау'} onClick={() => change(teams.filter(x => x.id !== t.id))}><Trash2 size={16} /></button>}</div>
      <output>{t.score}</output><small>{led ? place(t) + '-орын' : ' '}</small><div className="row center"><button type="button" className="btn big" aria-label={t.name + ': азайту'} onClick={() => change(teams.map(x => x.id === t.id ? { ...x, score: x.score - Number(step) } : x))}><Minus size={20} /></button><button type="button" className="btn primary big" aria-label={t.name + ': қосу'} onClick={() => change(teams.map(x => x.id === t.id ? { ...x, score: x.score + Number(step) } : x))}><Plus size={22} /></button></div></div>)}</div></section>;
}
