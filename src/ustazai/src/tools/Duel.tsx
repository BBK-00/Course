import { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Delete } from 'lucide-react';
import { Choice, cx, Field, shuffle, useStored, Win } from '../ui';
import Questions, { type Question } from './Questions';

type Mode = 'math' | 'words';
type Op = 'plus' | 'times' | 'mix';
interface Item { text: string; answer: string; options?: string[] }
const rand = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

function mathItem(op: Op, top: number): Item {
  const kind = op === 'plus' ? rand(0, 1) : op === 'times' ? rand(2, 3) : rand(0, 3);
  const small = top <= 10 ? 5 : top <= 20 ? 9 : 12;
  if (kind === 0) { const a = rand(1, top), b = rand(1, top); return { text: `${a} + ${b}`, answer: String(a + b) }; }
  if (kind === 1) { const a = rand(1, top), b = rand(1, a); return { text: `${a} − ${b}`, answer: String(a - b) }; }
  const a = rand(2, small), b = rand(2, small);
  return kind === 2 ? { text: `${a} × ${b}`, answer: String(a * b) } : { text: `${a * b} ÷ ${a}`, answer: String(b) };
}
/** Әр топтың өз кезегі бар: сұрақтар таусылғанша қайталанбайды. */
function makeDeck(questions: Question[] | null, op: Op, top: number) {
  let queue: Question[] = [], last = '';
  return (): Item => {
    if (!questions) { let item = mathItem(op, top); while (item.text === last) item = mathItem(op, top); last = item.text; return item; }
    if (!queue.length) { queue = shuffle(questions); if (queue.length > 1 && queue[0].text === last) queue.push(queue.shift()!); }
    const q = queue.shift()!; last = q.text;
    return { text: q.text, answer: q.answer, options: shuffle([q.answer, ...q.wrong]) };
  };
}

export default function Duel({ kind }: { kind: 'rope' | 'race' }) {
  const [mode, setMode] = useStored<Mode>('duel:mode', 'math');
  const [op, setOp] = useStored<Op>('duel:op', 'mix');
  const [top, setTop] = useStored('duel:top', '20');
  const [names, setNames] = useStored('duel:names', ['Көк топ', 'Қызғылт топ']);
  const [game, setGame] = useState<{ id: number; questions: Question[] | null } | null>(null);
  const start = (questions: Question[] | null) => setGame({ id: Date.now(), questions });
  if (game) return <Arena key={game.id} kind={kind} names={names.map((n, i) => n.trim() || `${i + 1}-топ`)} next={() => makeDeck(game.questions, op, Number(top))} onAgain={() => start(game.questions)} onSetup={() => setGame(null)} />;
  const teams = <>
    <Choice label="Немен жарысады" value={mode} options={[['math', 'Есеп шығару'], ['words', 'Тақырып сұрақтары']]} onChange={setMode} />
    <div className="two">{names.map((name, i) => <Field key={i} label={`${i + 1}-топ`}>{id => <input id={id} maxLength={24} value={name} onChange={e => setNames(names.map((n, k) => k === i ? e.target.value : n))} />}</Field>)}</div>
  </>;
  if (mode === 'words') return <Questions options need={4} before={teams} onStart={start} />;
  return <form className="card setup" onSubmit={e => { e.preventDefault(); start(null); }}>{teams}
    <Choice label="Амалдар" value={op} options={[['plus', '+ және −'], ['times', '× және ÷'], ['mix', 'Барлығы']]} onChange={setOp} />
    <Choice label="Сандар" value={top} options={[['10', '10-ға дейін'], ['20', '20-ға дейін'], ['100', '100-ге дейін']]} onChange={setTop} />
    <button className="btn primary big" type="submit">Ойынды бастау</button></form>;
}

const GOAL = { rope: 5, race: 10 };
function Arena({ kind, names, next, onAgain, onSetup }: { kind: 'rope' | 'race'; names: string[]; next: () => () => Item; onAgain: () => void; onSetup: () => void }) {
  const [score, setScore] = useState([0, 0]);
  const goal = GOAL[kind], pull = score[0] - score[1];
  const won = kind === 'rope' ? (pull >= goal ? 0 : pull <= -goal ? 1 : -1) : score.findIndex(v => v >= goal);
  useEffect(() => { if (won >= 0) void confetti({ particleCount: 120, spread: 90, origin: { y: .6 }, disableForReducedMotion: true }); }, [won]);
  const hit = (team: number) => setScore(old => old.map((v, i) => i === team ? v + 1 : v));
  return (
    <div className="duel">
      {kind === 'rope' ? <div className="card rope" role="img" aria-label={`Есеп: ${score[0]} – ${score[1]}`}>
        <b className="t0">{names[0]}<em>{score[0]}</em></b>
        <div className="rope-line"><i className="rope-mark" /><div className="rope-pull" style={{ transform: `translateX(${-pull / goal * 20}%)` }}><Crew team={0} /><span className="rope-cord"><i /></span><Crew team={1} /></div></div>
        <b className="t1"><em>{score[1]}</em>{names[1]}</b>
      </div> : <div className="card race">{names.map((name, i) => <div key={i} className={'lane t' + i}><b>{name}<em>{score[i]} / {goal}</em></b><div className="track"><span key={score[i]} className={cx('sack', score[i] > 0 && 'hop')} style={{ left: `calc(${Math.min(1, score[i] / goal)} * (100% - 58px))` }}><Jumper team={i} /></span></div></div>)}</div>}
      <div className="duel-pads">{names.map((name, i) => <Pad key={i} team={i} name={name} deck={next} disabled={won >= 0} onHit={() => hit(i)} />)}</div>
      {won >= 0 && <Win title={`${names[won]} жеңді!`} text={`Есеп ${score[0]} : ${score[1]}`}><button className="btn primary" type="button" onClick={onAgain}>Тағы ойнау</button><button className="btn" type="button" onClick={onSetup}>Баптауға қайту</button></Win>}
    </div>
  );
}

function Pad({ team, name, deck, disabled, onHit }: { team: number; name: string; deck: () => () => Item; disabled: boolean; onHit: () => void }) {
  const draw = useMemo(deck, []);
  const [item, setItem] = useState(draw);
  const [value, setValue] = useState('');
  const [miss, setMiss] = useState<string | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  function answer(given: string) {
    if (disabled || miss !== null || !given) return;
    setValue('');
    if (given === item.answer) { onHit(); setItem(draw()); return; }
    /* Қате жауаптан кейін дұрысы көрсетіліп, топ 2 секунд күтеді. */
    setMiss(given);
    timer.current = window.setTimeout(() => { setMiss(null); setItem(draw()); }, 2000);
  }
  return (
    <section className={cx('card pad t' + team, miss !== null && 'missed')} aria-label={name}>
      <h2 className={item.options ? 'long' : ''}>{item.text}</h2>
      <p role="status">{miss !== null ? 'Дұрысы: ' + item.answer : ''}</p>
      {item.options ? <div className="pad-options">{item.options.map(o => <button key={o} type="button" disabled={disabled || miss !== null} className={cx(miss !== null && o === item.answer && 'right', miss === o && 'wrong')} onClick={() => answer(o)}>{o}</button>)}</div> : <>
        <output className="pad-value">{value || ' '}</output>
        <div className="pad-keys">{'123456789'.split('').map(k => <button key={k} type="button" onClick={() => setValue(v => (v + k).slice(0, 5))}>{k}</button>)}
          <button type="button" aria-label="Соңғы санды өшіру" onClick={() => setValue(v => v.slice(0, -1))}><Delete size={22} /></button><button type="button" onClick={() => setValue(v => (v + '0').slice(0, 5))}>0</button><button type="button" className="ok" disabled={!value} onClick={() => answer(String(Number(value)))}>OK</button></div>
      </>}
    </section>
  );
}

const tone = ['#2f6f9f', '#b8577c'];
const Crew = ({ team }: { team: number }) => <svg viewBox="0 0 150 90" className="crew" style={team ? { transform: 'scaleX(-1)' } : undefined} aria-hidden="true">{[0, 46, 92].map(x => <g key={x} transform={`translate(${x} 0)`} stroke={tone[team]} strokeWidth="8" strokeLinecap="round" fill="none"><circle cx="17" cy="16" r="10" fill={tone[team]} stroke="none" /><path d="M19 31 28 57M28 57 44 84M28 57 24 86M21 37 50 45" /></g>)}</svg>;
const Jumper = ({ team }: { team: number }) => <svg viewBox="0 0 58 76" aria-hidden="true"><circle cx="29" cy="12" r="10" fill={tone[team]} /><path d="M29 24v18M29 28 13 42M29 28 45 42" stroke={tone[team]} strokeWidth="7" strokeLinecap="round" /><path d="M12 40h34l4 32q-21 7-42 0z" fill="#d3a868" /><path d="M12 40h34l1 7H11z" fill="#b98a47" /></svg>;
