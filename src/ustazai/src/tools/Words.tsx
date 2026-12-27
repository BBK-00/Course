import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Camera as CameraIcon, Heart, Lightbulb } from 'lucide-react';
import { cx, shuffle, Win } from '../ui';
import Questions, { type Question } from './Questions';

const KAZAKH = 'АӘБВГҒДЕЁЖЗИЙКҚЛМНҢОӨПРСТУҰҮФХҺЦЧШЩЪЫІЬЭЮЯ', LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function WordGuess() {
  const [game, setGame] = useState<{ id: number; questions: Question[] } | null>(null);
  if (!game) return <Questions words onStart={questions => setGame({ id: Date.now(), questions })} />;
  return <Guess key={game.id} questions={game.questions} onSetup={() => setGame(null)} onAgain={() => setGame({ id: Date.now(), questions: shuffle(game.questions) })} />;
}

function Guess({ questions, onSetup, onAgain }: { questions: Question[]; onSetup: () => void; onAgain: () => void }) {
  const [at, setAt] = useState(0);
  const [used, setUsed] = useState<string[]>([]);
  const [hint, setHint] = useState(false);
  const [wins, setWins] = useState(0);
  const word = questions[at].answer.toLocaleUpperCase('kk');
  const alphabet = [...new Set([...(/[A-Z]/.test(word) ? LATIN : KAZAKH), ...word])];
  const lives = 7 - used.filter(l => !word.includes(l)).length;
  const won = [...word].every(l => used.includes(l)), lost = lives <= 0, over = won || lost;
  const press = (letter: string) => { if (!over && alphabet.includes(letter)) setUsed(old => old.includes(letter) ? old : [...old, letter]); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) press(e.key.toLocaleUpperCase('kk')); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  });
  useEffect(() => { if (won) { setWins(n => n + 1); void confetti({ particleCount: 70, spread: 70, origin: { y: .6 }, disableForReducedMotion: true }); } }, [won]);
  const last = at === questions.length - 1;
  const [end, setEnd] = useState(false);
  const next = () => { if (last) setEnd(true); else { setAt(at + 1); setUsed([]); setHint(false); } };
  return (
    <section className="card guess">
      <div className="row between"><b>{at + 1} / {questions.length}</b><span className="lives" role="img" aria-label={`Қалған мүмкіндік: ${Math.max(0, lives)}`}>{Array.from({ length: 7 }, (_, i) => <Heart key={i} size={24} className={i < lives ? 'on' : ''} />)}</span></div>
      <h2>{questions[at].text}</h2>
      <div className="slots" aria-label="Сөз">{[...word].map((l, i) => <span key={i} className={cx(used.includes(l) && 'on', lost && !used.includes(l) && 'late')}>{used.includes(l) || lost ? l : ''}</span>)}</div>
      {over ? <div className="row center"><p role="status">{won ? 'Дұрыс таптыңыздар!' : 'Мүмкіндік бітті. Жауабы: ' + word}</p><button className="btn primary big" type="button" autoFocus onClick={next}>{last ? 'Нәтижені көру' : 'Келесі сөз'}</button></div> : <>
        <div className="keys">{alphabet.map(l => <button key={l} type="button" disabled={used.includes(l)} className={used.includes(l) ? word.includes(l) ? 'right' : 'wrong' : ''} onClick={() => press(l)}>{l}</button>)}</div>
        {questions[at].hint && (hint ? <p className="note">{questions[at].hint}</p> : <button className="btn" type="button" onClick={() => setHint(true)}><Lightbulb size={17} aria-hidden="true" />Көмек сөз</button>)}
      </>}
      {end && <Win title={`${wins} / ${questions.length} сөз табылды`}><button className="btn primary" type="button" onClick={onAgain}>Қайта ойнау</button><button className="btn" type="button" onClick={onSetup}>Басқа тақырып</button></Win>}
    </section>
  );
}

interface Tile { id: number; char: string; slot: number }
export function Letters() {
  const [game, setGame] = useState<{ id: number; questions: Question[] } | null>(null);
  if (!game) return <Questions words onStart={questions => setGame({ id: Date.now(), questions })} />;
  return <Build key={game.id} questions={game.questions} onSetup={() => setGame(null)} />;
}

function Build({ questions, onSetup }: { questions: Question[]; onSetup: () => void }) {
  const [at, setAt] = useState(0);
  const word = questions[at].answer.toLocaleUpperCase('kk');
  const deal = (w: string): Tile[] => { const chars = [...w]; let mixed = shuffle(chars); for (let i = 0; i < 5 && mixed.join('') === w; i++) mixed = shuffle(chars); return mixed.map((char, id) => ({ id, char, slot: -1 })); };
  const [tiles, setTiles] = useState(() => deal(word));
  const [drag, setDrag] = useState<{ id: number; x: number; y: number; dx: number; dy: number } | null>(null);
  const [bad, setBad] = useState(-1);
  const [camera, setCamera] = useState(false);
  const board = useRef<HTMLDivElement>(null);
  const live = useRef({ tiles, drag, word }); live.current = { tiles, drag, word };
  const start = useRef({ x: 0, y: 0 });
  const done = tiles.every(t => t.slot >= 0);
  useEffect(() => { if (done) void confetti({ particleCount: 80, spread: 80, origin: { y: .55 }, disableForReducedMotion: true }); }, [done]);

  const elements = (name: string) => [...(board.current?.querySelectorAll<HTMLElement>(`[data-${name}]`) || [])];
  const near = (name: string, x: number, y: number, room: number) => elements(name).map(el => { const r = el.getBoundingClientRect(); return { key: Number(el.dataset[name]), far: Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y), r }; }).filter(o => o.far < o.r.width / 2 + room).sort((a, b) => a.far - b.far)[0];
  const grab = (x: number, y: number, room = 0) => { const hit = near('tile', x, y, room); if (hit) { start.current = { x, y }; const next = { id: hit.key, x, y, dx: 0, dy: 0 }; live.current.drag = next; setDrag(next); } return !!hit; };
  const move = (x: number, y: number) => { const d = live.current.drag; if (d) { const next = { ...d, x, y, dx: x - start.current.x, dy: y - start.current.y }; live.current.drag = next; setDrag(next); } };
  const place = (id: number, slot: number) => {
    const { tiles: all, word: w } = live.current, tile = all.find(t => t.id === id)!;
    if (slot >= 0 && w[slot] === tile.char && !all.some(t => t.slot === slot)) setTiles(all.map(t => t.id === id ? { ...t, slot } : t));
    else { setBad(id); setTimeout(() => setBad(-1), 450); }
  };
  const drop = () => {
    const d = live.current.drag; if (!d) return;
    live.current.drag = null; setDrag(null);
    /* Жай басса, әріп бірінші бос ұяшыққа қойылады. */
    if (Math.hypot(d.dx, d.dy) < 8) { const { tiles: all, word: w } = live.current; place(d.id, [...w].findIndex((_, i) => !all.some(t => t.slot === i))); return; }
    const hit = near('slot', d.x, d.y, 30);
    if (hit) place(d.id, hit.key);
  };
  const last = at === questions.length - 1;
  const next = () => { if (last) onSetup(); else { setAt(at + 1); setTiles(deal(questions[at + 1].answer.toLocaleUpperCase('kk'))); } };
  return (
    <section className={cx('card letters', camera && 'with-camera')} ref={board} onPointerMove={e => { if (!camera) move(e.clientX, e.clientY); }} onPointerUp={() => { if (!camera) drop(); }} onPointerCancel={() => { live.current.drag = null; setDrag(null); }}>
      <div className="row between"><b>{at + 1} / {questions.length}</b><button className="btn" type="button" aria-pressed={camera} onClick={() => setCamera(!camera)}><CameraIcon size={17} aria-hidden="true" />{camera ? 'Камераны өшіру' : 'Қол қимылымен ойнау'}</button></div>
      <h2>{questions[at].text}</h2>
      <div className="slots big">{[...word].map((_, i) => { const tile = tiles.find(t => t.slot === i); return <span key={i} data-slot={i} className={tile ? 'on' : ''}>{tile?.char}</span>; })}</div>
      {done ? <div className="row center"><p role="status">Дұрыс құрастырылды!</p><button className="btn primary big" type="button" autoFocus onClick={next}>{last ? 'Аяқтау' : 'Келесі сөз'}</button></div>
        : <div className="tray">{tiles.filter(t => t.slot < 0).map(t => <button key={t.id} type="button" data-tile={t.id} className={cx('tile c' + t.id % 5, bad === t.id && 'shake', drag?.id === t.id && 'held')} style={drag?.id === t.id ? { transform: `translate(${drag.dx}px,${drag.dy}px)` } : undefined}
          onPointerDown={e => { if (!camera) { e.preventDefault(); e.currentTarget.releasePointerCapture?.(e.pointerId); grab(e.clientX, e.clientY); } }}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place(t.id, [...word].findIndex((_, i) => !tiles.some(o => o.slot === i))); } }}>{t.char}</button>)}</div>}
      {!done && <p className="note">Әріпті ұяшыққа сүйреңіз. Кезектегі әріпті жай басса да болады.</p>}
      {camera && <HandCamera onGrab={(x, y) => grab(x, y, 25)} onMove={move} onDrop={drop} />}
    </section>
  );
}

/** Бас бармақ пен сұқ саусақты қысса, әріп ұсталады. */
function HandCamera({ onGrab, onMove, onDrop }: { onGrab: (x: number, y: number) => boolean; onMove: (x: number, y: number) => void; onDrop: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const calls = useRef({ onGrab, onMove, onDrop }); calls.current = { onGrab, onMove, onDrop };
  const [cursor, setCursor] = useState<{ x: number; y: number; hold: boolean } | null>(null);
  const [note, setNote] = useState('Камера іске қосылып жатыр…');
  useEffect(() => {
    let closed = false, holding = false, stream: MediaStream | undefined, frame = 0, hands: any;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } });
        if (closed) { stream.getTracks().forEach(t => t.stop()); return; }
        video.current!.srcObject = stream; await video.current!.play();
      } catch { if (!closed) setNote('Камера ашылмады. Браузерде камераға рұқсат беріңіз.'); return; }
      try {
        const lib: any = await import('@mediapipe/hands');
        const Hands = lib.Hands || lib.default?.Hands || (window as any).Hands;
        hands = new Hands({ locateFile: (file: string) => import.meta.env.BASE_URL + 'models/hands/' + file });
        hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: .65, minTrackingConfidence: .6 });
        hands.onResults((result: any) => {
          if (closed) return;
          setNote('');
          const marks = result.multiHandLandmarks?.[0];
          if (!marks) { setCursor(null); if (holding) { holding = false; calls.current.onDrop(); } return; }
          const x = (1 - (marks[8].x + marks[4].x) / 2) * innerWidth, y = (marks[8].y + marks[4].y) / 2 * innerHeight;
          /* Қысу қолдың өлшеміне қатысты есептеледі: камерадан алыс тұрса да жұмыс істейді. */
          const palm = Math.hypot(marks[0].x - marks[9].x, marks[0].y - marks[9].y) || .1;
          const pinch = Math.hypot(marks[8].x - marks[4].x, marks[8].y - marks[4].y) / palm < (holding ? .55 : .38);
          setCursor({ x, y, hold: pinch });
          if (pinch && !holding) holding = calls.current.onGrab(x, y);
          else if (pinch) calls.current.onMove(x, y);
          else if (holding) { holding = false; calls.current.onDrop(); }
        });
        const loop = async () => { if (closed) return; if (video.current && video.current.readyState >= 2) await hands.send({ image: video.current }); if (!closed) frame = requestAnimationFrame(() => void loop().catch(fail)); };
        const fail = () => { if (!closed) setNote('Қол қимылын тану іске қосылмады. Әріптерді тінтуірмен сүйреңіз.'); };
        await loop().catch(fail);
      } catch { if (!closed) setNote('Қол қимылын тану іске қосылмады. Әріптерді тінтуірмен сүйреңіз.'); }
    })();
    return () => { closed = true; cancelAnimationFrame(frame); stream?.getTracks().forEach(t => t.stop()); try { void hands?.close(); } catch { /* жабылған */ } };
  }, []);
  return <div className="hand"><video ref={video} muted playsInline />{note && <p role="status">{note}</p>}{cursor && <i className={cx('hand-cursor', cursor.hold && 'hold')} style={{ left: cursor.x, top: cursor.y }} />}</div>;
}
