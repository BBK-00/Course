import { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Check, Eye, Printer, RotateCcw, X } from 'lucide-react';
import { cx, Field, parseNames, setPath, shuffle, Stepper, useStored } from '../ui';
import { buildDocx } from '../lib/docx';
import { tx } from '../lib/blocks';
import { layoutCrossword } from '../lib/crossword';
import { save } from '../ui';
import Workspace, { type Data, type Saved } from '../Workspace';

interface Props { saved?: Saved; topic?: string }
type Form = { topic: string; level: string; material: string; count: number };
const blank: Form = { topic: '', level: '', material: '', count: 12 };
const party = () => void confetti({ particleCount: 90, spread: 80, origin: { y: .6 }, disableForReducedMotion: true });

function Base({ tool, heading, busy, count, props, result }: { tool: string; heading: string; busy: string; count?: boolean; props: Props; result: (data: Data, setData: (d: Data) => void, form: Form) => React.ReactNode }) {
  return <Workspace<Form> tool={tool} kind={tool} heading={heading} busyText={busy} initialForm={blank} saved={props.saved} startTopic={props.topic}
    ready={f => !!f.topic.trim()} titleOf={f => heading + '. ' + f.topic} payload={f => f} changeHints={['Жеңілдет', 'Қиындат']}
    form={(f, set) => <>
      <Field label="Тақырып">{id => <input id={id} required maxLength={300} value={f.topic} onChange={e => set({ topic: e.target.value })} placeholder="Күн жүйесі" />}</Field>
      <Field label="Кімге арналған">{id => <input id={id} maxLength={100} value={f.level} onChange={e => set({ level: e.target.value })} placeholder="Колледж, 1-курс" />}</Field>
      {count && <Stepper label="Карточка саны" min={6} max={24} value={f.count} onChange={v => set({ count: v })} />}
      <Field label="Сабақ мәтіні (қаласаңыз)">{id => <textarea id={id} rows={4} maxLength={12000} value={f.material} onChange={e => set({ material: e.target.value })} />}</Field>
    </>} result={result} />;
}

/* ---------- Викторина ---------- */
export function Quiz(props: Props) {
  return <Base tool="quiz" heading="Викторина" busy="Викторина дайындалып жатыр" props={props} result={data => <QuizPlay key={JSON.stringify(data).length + data.matching[0].left} data={data} />} />;
}
function QuizPlay({ data }: { data: Data }) {
  const [round, setRound] = useState(0);
  const right = useMemo(() => shuffle(data.matching.map((_: Data, i: number) => i) as number[]), [data, round]);
  const [picked, setPicked] = useState(-1);
  const [done, setDone] = useState<number[]>([]);
  const [bad, setBad] = useState(-1);
  const [misses, setMisses] = useState(0);
  const [given, setGiven] = useState<Record<number, boolean>>({});
  const total = data.trueFalse.length, answered = Object.keys(given).length;
  const score = data.trueFalse.filter((q: Data, i: number) => given[i] === q.answer).length;
  const join = (i: number) => { if (picked < 0) return; if (i === picked) { const next = [...done, i]; setDone(next); if (next.length === data.matching.length) party(); } else { setBad(i); setMisses(m => m + 1); setTimeout(() => setBad(-1), 500); } setPicked(-1); };
  return <>
    <section className="card quiz"><div className="row between"><h2>Сәйкестендіру</h2><span>{done.length} / {data.matching.length}{misses > 0 && `, қате ${misses}`}</span></div>
      <p className="note">Сол жақтан біреуін, содан кейін оның жұбын басыңыз.</p>
      <div className="match"><div>{data.matching.map((p: Data, i: number) => <button key={i} type="button" aria-pressed={picked === i} disabled={done.includes(i)} className={cx(done.includes(i) && 'right')} onClick={() => setPicked(i)}>{p.left}</button>)}</div>
        <div>{right.map(i => <button key={i} type="button" disabled={done.includes(i)} className={cx(done.includes(i) && 'right', bad === i && 'wrong')} onClick={() => join(i)}>{data.matching[i].right}</button>)}</div></div></section>
    <section className="card quiz"><div className="row between"><h2>Дұрыс па, бұрыс па?</h2><span>{answered ? `${score} / ${total}` : ''}</span></div>
      <ol className="facts">{data.trueFalse.map((q: Data, i: number) => <li key={i} className={i in given ? given[i] === q.answer ? 'right' : 'wrong' : ''}><p>{q.question}</p>{i in given ? <small>{q.answer ? 'Дұрыс. ' : 'Бұрыс. '}{q.explain}</small> : <div className="row"><button type="button" className="btn" onClick={() => setGiven({ ...given, [i]: true })}><Check size={16} aria-hidden="true" />Дұрыс</button><button type="button" className="btn" onClick={() => setGiven({ ...given, [i]: false })}><X size={16} aria-hidden="true" />Бұрыс</button></div>}</li>)}</ol>
      {(answered > 0 || done.length > 0) && <button className="btn" type="button" onClick={() => { setGiven({}); setDone([]); setMisses(0); setPicked(-1); setRound(r => r + 1); }}><RotateCcw size={16} aria-hidden="true" />Басынан бастау</button>}</section>
  </>;
}

/* ---------- Карточкалар ---------- */
export function Cards(props: Props) {
  return <Base tool="cards" heading="Карточкалар" busy="Карточкалар жазылып жатыр" count props={props} result={(data, setData) => <Deck key={data.title + data.cards.length} data={data} setData={setData} />} />;
}
function Deck({ data, setData }: { data: Data; setData: (d: Data) => void }) {
  const [order, setOrder] = useState<number[]>(() => data.cards.map((_: Data, i: number) => i));
  const [at, setAt] = useState(0);
  const [back, setBack] = useState(false);
  const go = (step: number) => { setAt((at + step + order.length) % order.length); setBack(false); };
  const card = data.cards[order[at]];
  const word = () => buildDocx([{ t: 'title', x: tx(data.title) }, { t: 'table', widths: [50, 50], head: ['Алды', 'Арты'], rows: data.cards.map((c: Data) => [[tx(c.front, undefined, true)], [tx(c.back)]]) }], data.title).then(blob => save(blob, 'Карточкалар ' + data.title + '.docx'));
  return <>
    <section className="card flip-box"><div className="row between"><h2>{data.title}</h2><span>{at + 1} / {order.length}</span></div>
      <button type="button" className={cx('flip', back && 'back')} onClick={() => setBack(!back)}><small>{back ? 'Жауабы' : 'Аудару үшін басыңыз'}</small><b>{back ? card.back : card.front}</b></button>
      <div className="row center"><button className="btn" type="button" onClick={() => go(-1)}>Алдыңғы</button><button className="btn" type="button" onClick={() => { setOrder(shuffle(order)); setAt(0); setBack(false); }}>Араластыру</button><button className="btn primary" type="button" onClick={() => go(1)}>Келесі</button></div></section>
    <section className="card"><div className="row between"><h2>Барлық карточка</h2><div className="row"><button className="btn" type="button" onClick={() => void word()}>Word</button><button className="btn" type="button" onClick={() => window.print()}><Printer size={16} aria-hidden="true" />Қиып алуға басып шығару</button></div></div>
      <div className="card-grid print-area">{data.cards.map((c: Data, i: number) => <div key={i}><input aria-label={`${i + 1}-карточканың алды`} value={c.front} onChange={e => setData(setPath(data, `cards.${i}.front`, e.target.value))} /><textarea aria-label={`${i + 1}-карточканың арты`} rows={3} value={c.back} onChange={e => setData(setPath(data, `cards.${i}.back`, e.target.value))} /></div>)}</div></section>
  </>;
}

/* ---------- Сөзжұмбақ ---------- */
export function Crossword(props: Props) {
  return <Base tool="crossword" heading="Сөзжұмбақ" busy="Сөзжұмбақ құрастырылып жатыр" props={props} result={(data, _, f) => <Grid key={data.words.map((w: Data) => w.word).join()} words={data.words} title={f.topic} />} />;
}
function Grid({ words, title }: { words: { word: string; clue: string }[]; title: string }) {
  const { cells, placed, cols, rows } = useMemo(() => layoutCrossword(words), [words]);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [shown, setShown] = useState(false);
  const [down, setDown] = useState(false);
  const full = [...cells].every(([key, cell]) => typed[key] === cell.char);
  useEffect(() => { if (full) party(); }, [full]);
  const focus = (key: string) => document.querySelector<HTMLInputElement>(`[data-cell="${key}"]`)?.focus();
  const type = (key: string, value: string) => {
    const char = value.slice(-1).toLocaleUpperCase('kk');
    if (char && !/\p{L}/u.test(char)) return;
    setTyped({ ...typed, [key]: char }); setChecked(false);
    if (!char) return;
    const [x, y] = key.split(',').map(Number), ahead = [`${x + 1},${y}`, `${x},${y + 1}`];
    const vertical = cells.has(ahead[1]) && (down || !cells.has(ahead[0]) && !cells.has(`${x - 1},${y}`));
    const to = ahead[vertical ? 1 : 0]; if (cells.has(to)) { setDown(vertical); focus(to); }
  };
  const key = (e: React.KeyboardEvent, at: string) => {
    const [x, y] = at.split(',').map(Number);
    const to = { ArrowRight: [x + 1, y], ArrowLeft: [x - 1, y], ArrowDown: [x, y + 1], ArrowUp: [x, y - 1] }[e.key];
    if (to) { e.preventDefault(); setDown(e.key === 'ArrowDown' || e.key === 'ArrowUp'); if (cells.has(to.join())) focus(to.join()); }
    else if (e.key === 'Backspace' && !typed[at]) { const back = down ? `${x},${y - 1}` : `${x - 1},${y}`; if (cells.has(back)) { e.preventDefault(); focus(back); } }
  };
  const clues = (vertical: boolean) => <div><h3>{vertical ? 'Тігінен' : 'Көлденең'}</h3><ol>{placed.filter(p => p.down === vertical).map(p => <li key={p.word} value={p.n}>{p.clue}</li>)}</ol></div>;
  return <>
    <div className="card actions"><button className="btn primary" type="button" onClick={() => setChecked(true)}><Check size={17} aria-hidden="true" />Тексеру</button><button className="btn" type="button" aria-pressed={shown} onClick={() => setShown(!shown)}><Eye size={17} aria-hidden="true" />{shown ? 'Жауапты жасыру' : 'Жауабын көрсету'}</button><button className="btn" type="button" onClick={() => window.print()}><Printer size={17} aria-hidden="true" />Басып шығару</button><span role="status">{full ? 'Толық шешілді!' : checked ? `${[...cells].filter(([k, c]) => typed[k] === c.char).length} / ${cells.size} әріп дұрыс` : ''}</span></div>
    <section className="card crossword print-area"><h2>{title}</h2>
      <div className="grid-scroll"><div className="grid" style={{ gridTemplateColumns: `repeat(${cols},minmax(26px,42px))` }}>{Array.from({ length: rows * cols }, (_, i) => { const at = `${i % cols},${Math.floor(i / cols)}`, cell = cells.get(at); return cell ? <label key={i} className={cx(checked && typed[at] && (typed[at] === cell.char ? 'right' : 'wrong'))}>{cell.n && <sup>{cell.n}</sup>}<input data-cell={at} aria-label={`${i % cols + 1}-баған, ${Math.floor(i / cols) + 1}-жол`} autoComplete="off" readOnly={shown} value={shown ? cell.char : typed[at] || ''} onChange={e => type(at, e.target.value)} onKeyDown={e => key(e, at)} onFocus={e => e.target.select()} /></label> : <i key={i} />; })}</div></div>
      <div className="clues">{clues(false)}{clues(true)}</div></section>
  </>;
}

/* ---------- Өз ойыным ---------- */
export function Jeopardy(props: Props) {
  return <Base tool="jeopardy" heading="Өз ойыным" busy="Ойын тақтасы жиналып жатыр" props={props} result={data => <Board key={data.categories.map((c: Data) => c.title + c.questions[0].text).join()} data={data} />} />;
}
function Board({ data }: { data: Data }) {
  const [names, setNames] = useStored('jeopardy:teams', '1-топ\n2-топ\n3-топ');
  const teams = [...new Set(parseNames(names))].slice(0, 6);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [used, setUsed] = useState<string[]>([]);
  const [open, setOpen] = useState<{ c: number; q: number } | null>(null);
  const [answer, setAnswer] = useState(false);
  const [tried, setTried] = useState<string[]>([]);
  const cost = open ? (open.q + 1) * 100 : 0, item = open && data.categories[open.c].questions[open.q];
  const close = () => { if (open) setUsed(u => [...u, `${open.c}-${open.q}`]); setOpen(null); setAnswer(false); setTried([]); };
  const give = (team: string, sign: 1 | -1) => { setScores(s => ({ ...s, [team]: (s[team] || 0) + sign * cost })); if (sign > 0) { setAnswer(true); setTried(teams); } else setTried(t => [...t, team]); };
  const total = data.categories.length * 5, top = Math.max(...teams.map(t => scores[t] || 0));
  return <section className="card jeopardy">
    <div className="board" style={{ gridTemplateColumns: `repeat(${data.categories.length},minmax(108px,1fr))` }}>{data.categories.map((c: Data) => <h3 key={c.title}>{c.title}</h3>)}
      {[0, 1, 2, 3, 4].flatMap(q => data.categories.map((c: Data, i: number) => <button key={`${i}-${q}`} type="button" disabled={used.includes(`${i}-${q}`)} aria-label={`${c.title}, ${(q + 1) * 100} ұпай`} onClick={() => setOpen({ c: i, q })}>{(q + 1) * 100}</button>))}</div>
    <div className="team-scores">{teams.map(t => <div key={t} className={used.length === total && (scores[t] || 0) === top ? 'lead' : ''}><span>{t}</span><b>{scores[t] || 0}</b></div>)}</div>
    {used.length === total && <p role="status" className="note">Ойын аяқталды. Жеңімпаз: {teams.filter(t => (scores[t] || 0) === top).join(', ')}</p>}
    <details><summary>Топтарды өзгерту</summary><Field label="Топ атаулары, әр жолға біреуі">{id => <textarea id={id} rows={4} value={names} onChange={e => setNames(e.target.value)} />}</Field><button className="btn" type="button" onClick={() => { setScores({}); setUsed([]); }}>Ойынды басынан бастау</button></details>
    {open && item && <div className="overlay" role="dialog" aria-modal="true" aria-label="Сұрақ"><div className="card ask"><small>{data.categories[open.c].title}, {cost} ұпай</small><h2>{item.text}</h2>{answer ? <p className="ask-answer">{item.answer}</p> : <button className="btn big" type="button" autoFocus onClick={() => setAnswer(true)}>Жауабын ашу</button>}
      <div className="ask-teams">{teams.map(t => <div key={t}><span>{t}</span><button type="button" className="icon-btn yes" aria-label={`${t}: дұрыс`} disabled={tried.includes(t)} onClick={() => give(t, 1)}><Check size={20} /></button><button type="button" className="icon-btn no" aria-label={`${t}: қате`} disabled={tried.includes(t)} onClick={() => give(t, -1)}><X size={20} /></button></div>)}</div>
      <button className="btn primary big" type="button" onClick={close}>Тақтаға қайту</button></div></div>}
  </section>;
}
