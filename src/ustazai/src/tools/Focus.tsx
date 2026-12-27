import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { shuffle, useStored, Win } from '../ui';

/** Есте сақтау: сандардың орнын жаттап, ретімен ашу. */
export function Memory() {
  const [level, setLevel] = useState(1);
  const [round, setRound] = useState(0);
  const size = level <= 3 ? 4 : level <= 7 ? 5 : 6, count = level + 2;
  const [cells, setCells] = useState<number[]>([]);
  const [next, setNext] = useState(1);
  const [left, setLeft] = useState(0);
  const [state, setState] = useState<'idle' | 'look' | 'play' | 'won' | 'lost'>('idle');
  const [wrong, setWrong] = useState(-1);
  function deal(at: number) {
    const s = at <= 3 ? 4 : at <= 7 ? 5 : 6;
    setLevel(at); setCells(shuffle(Array.from({ length: s * s }, (_, i) => i < at + 2 ? i + 1 : 0)));
    setNext(1); setWrong(-1); setLeft(3 + at); setState('look'); setRound(r => r + 1);
  }
  useEffect(() => {
    if (state !== 'look') return;
    if (left <= 0) { setState('play'); return; }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [state, left, round]);
  const press = (i: number) => {
    if (state !== 'play' || (cells[i] && cells[i] < next)) return;
    if (cells[i] !== next) { setWrong(i); setState('lost'); return; }
    if (next === count) setState('won');
    setNext(next + 1);
  };
  if (state === 'idle') return <section className="card setup"><h2>Сандардың орнын есте сақтаңыз</h2><p>Сандар бірнеше секунд көрінеді. Содан кейін оларды 1-ден бастап ретімен ашу керек. Барлығы 10 деңгей.</p><button className="btn primary big" type="button" onClick={() => deal(1)}>Бастау</button></section>;
  return <section className="card focus">
    <div className="row between"><b>{level}-деңгей</b><span role="status">{state === 'look' ? `Есте сақтаңыз: ${left}` : state === 'play' ? `Кезекте: ${next}` : ''}</span></div>
    <div className="tiles" style={{ gridTemplateColumns: `repeat(${size},1fr)` }}>{cells.map((v, i) => { const seen = state === 'look' || state === 'lost' || (v > 0 && v < next); return <button key={i} type="button" aria-label={`${i + 1}-ұяшық${seen && v ? ': ' + v : ''}`} className={(seen && v ? 'open' : '') + (wrong === i ? ' wrong' : '')} disabled={state !== 'play'} onClick={() => press(i)}>{seen && v ? v : ''}</button>; })}</div>
    <div className="row center result-row">{state === 'won' && (level < 10 ? <><p>Дұрыс!</p><button className="btn primary big" type="button" autoFocus onClick={() => deal(level + 1)}>{level + 1}-деңгей</button></> : <><p>Барлық деңгейден өттіңіз!</p><button className="btn primary big" type="button" onClick={() => deal(1)}>Басынан</button></>)}
      {state === 'lost' && <><p>Қателесіп кеттіңіз. Керегі {next} еді.</p><button className="btn primary big" type="button" autoFocus onClick={() => deal(level)}>Қайталау</button></>}</div>
  </section>;
}

/** Түсті тап: сәл өзгеше түсті ұяшықты табу. */
export function Colors() {
  const [best, setBest] = useStored('colors:best', 0);
  const [run, setRun] = useState<{ level: number; odd: number; base: number[]; until: number } | null>(null);
  const [now, setNow] = useState(0);
  const [end, setEnd] = useState<{ text: string; score: number; record: boolean } | null>(null);
  const bestRef = useRef(best); bestRef.current = best;
  const size = run ? Math.min(Math.floor(run.level / 2) + 2, 8) : 2;
  const make = (level: number, until: number) => { const n = Math.min(Math.floor(level / 2) + 2, 8); setRun({ level, until, odd: Math.floor(Math.random() * n * n), base: [Math.floor(Math.random() * 360), 35 + Math.random() * 30, 40 + Math.random() * 18] }); };
  const finish = (text: string, level: number) => { const score = level - 1; setEnd({ text, score, record: score > bestRef.current }); if (score > bestRef.current) setBest(score); setRun(null); };
  const start = () => { setEnd(null); setNow(Date.now()); make(1, Date.now() + 15000); };
  useEffect(() => {
    if (!run) return;
    const timer = setInterval(() => { const t = Date.now(); setNow(t); if (t >= run.until) finish('Уақыт бітті', run.level); }, 200);
    return () => clearInterval(timer);
  }, [run]);
  const color = (i: number) => { const [h, s, l] = run!.base; return `hsl(${h} ${s}% ${l + (i === run!.odd ? Math.max(16 - run!.level * .7, 3) : 0)}%)`; };
  if (!run) return <section className="card setup"><h2>Өзгеше түсті табыңыз</h2><p>Бір шаршының түсі сәл ашық. Әр дұрыс жауапқа 2 секунд қосылады.</p>{best > 0 && <p>Рекорд: <b>{best}</b></p>}<button className="btn primary big" type="button" onClick={start}>Бастау</button>
    {end && <Win title={end.text} text={`${end.score} деңгей өттіңіз${end.record ? '. Жаңа рекорд!' : ''}`}><button className="btn primary" type="button" onClick={start}>Қайта ойнау</button><button className="btn" type="button" onClick={() => setEnd(null)}>Жабу</button></Win>}</section>;
  return <section className="card focus"><div className="row between"><b>{run.level}-деңгей</b><span><Timer size={18} aria-hidden="true" /> {Math.max(0, Math.ceil((run.until - now) / 1000))} с</span></div>
    <div className="tiles colors" style={{ gridTemplateColumns: `repeat(${size},1fr)` }}>{Array.from({ length: size * size }, (_, i) => <button key={run.level + '-' + i} type="button" aria-label={`${i + 1}-шаршы`} style={{ background: color(i) }} onClick={() => i === run.odd ? make(run.level + 1, Math.min(run.until + 2000, Date.now() + 20000)) : finish('Бұл шаршы емес еді', run.level)} />)}</div></section>;
}
