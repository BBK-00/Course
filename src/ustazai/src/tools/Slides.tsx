import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Download, ImagePlus, Play, Search, Trash2, X } from 'lucide-react';
import SlideView from '../SlideView';
import { addPictures, buildPptx, crop, findPictures, layoutNames, themes, type Deck, type Picture, type Slide, type Theme } from '../lib/slides';
import { cx, Field, save, Stepper, useStored } from '../ui';
import Workspace, { type Saved } from '../Workspace';

export default function Slides({ saved, topic }: { saved?: Saved; topic?: string }) {
  return <Workspace tool="presentation" kind="presentation" heading="Презентация" busyText="Слайдтар мен суреттер дайындалып жатыр" saved={saved} startTopic={topic}
    initialForm={{ topic: '', subject: '', level: '', count: 12, wishes: '', material: '' }}
    ready={f => !!f.topic.trim()} titleOf={(f, data) => 'Презентация. ' + (data.title || f.topic)} payload={f => f}
    prepare={data => addPictures(data)} changeHints={['Мысалдарды көбейт', 'Мәтінін қысқарт', 'Тағы бір тест сұрағын қос', 'Салыстыру кестесін қос']}
    form={(f, set) => <>
      <Field label="Тақырып">{id => <input id={id} required maxLength={300} value={f.topic} onChange={e => set({ topic: e.target.value })} placeholder="Су айналымы" />}</Field>
      <div className="two">
        <Field label="Пән">{id => <input id={id} maxLength={200} value={f.subject} onChange={e => set({ subject: e.target.value })} placeholder="География" />}</Field>
        <Field label="Кімге арналған">{id => <input id={id} maxLength={100} value={f.level} onChange={e => set({ level: e.target.value })} placeholder="Колледж, 1-курс" />}</Field>
      </div>
      <Stepper label="Слайд саны" min={5} max={18} value={f.count} onChange={count => set({ count })} />
      <Field label="Сабақ мәтіні (қаласаңыз)" hint="Мәтін берсеңіз, слайдтар соған сүйеніп жасалады.">{id => <textarea id={id} rows={4} maxLength={12000} value={f.material} onChange={e => set({ material: e.target.value })} />}</Field>
      <Field label="Тілегіңіз (қаласаңыз)">{id => <input id={id} maxLength={1500} value={f.wishes} onChange={e => set({ wishes: e.target.value })} placeholder="Қазақстаннан мысал келтір" />}</Field>
    </>}
    result={(data: Deck, setData) => <DeckEditor deck={data} setDeck={setData} />} />;
}

function DeckEditor({ deck, setDeck }: { deck: Deck; setDeck: (deck: Deck) => void }) {
  const [themeId, setThemeId] = useStored('theme', 'mint');
  const [answers, setAnswers] = useStored('answers', true);
  const [at, setAt] = useState(0);
  const [show, setShow] = useState(false);
  const [note, setNote] = useState('');
  const theme = themes.find(t => t.id === themeId) || themes[0];
  const total = deck.slides.length, index = Math.min(at, total - 1), slide = deck.slides[index];
  const put = (slides: Slide[], next = index) => { setDeck({ ...deck, slides }); setAt(Math.max(0, Math.min(next, slides.length - 1))); };
  const patch = (part: Partial<Slide>) => put(deck.slides.map((s, i) => i === index ? { ...s, ...part } : s));
  const move = (step: number) => { const list = [...deck.slides], to = index + step; [list[index], list[to]] = [list[to], list[index]]; put(list, to); };

  async function download() {
    setNote('Файл жиналып жатыр…');
    try {
      const { blob, missed } = await buildPptx(deck, theme, answers);
      save(blob, deck.title + '.pptx');
      setNote(missed ? `Дайын. ${missed} сурет жүктелмей қалды.` : 'Дайын');
    } catch { setNote('Файл жасалмады. Қайта басып көріңіз.'); }
  }

  return <>
    <div className="card actions">
      <button type="button" className="btn primary" onClick={() => void download()}><Download size={17} aria-hidden="true" />PowerPoint жүктеу</button>
      <button type="button" className="btn" onClick={() => setShow(true)}><Play size={17} aria-hidden="true" />Экраннан көрсету</button>
      <label className="check"><input type="checkbox" checked={answers} onChange={e => setAnswers(e.target.checked)} />Тесттен кейін жауап слайды</label>
      <span role="status">{note}</span>
      <div className="themes" role="group" aria-label="Түс">{themes.map(t => <button key={t.id} type="button" aria-pressed={t.id === theme.id} onClick={() => setThemeId(t.id)}><i style={{ background: `linear-gradient(135deg,#${t.panel} 50%,#${t.soft} 50%)` }} />{t.name}</button>)}</div>
    </div>
    <section className="card deck">
      <ol className="thumbs">{deck.slides.map((s, i) => <li key={i}><button type="button" aria-current={i === index} aria-label={`${i + 1}-слайд: ${s.title}`} onClick={() => setAt(i)}><SlideView slide={s} theme={theme} n={i + 1} total={total} /></button></li>)}</ol>
      <div className="deck-main">
        <SlideView slide={slide} theme={theme} n={index + 1} total={total} />
        <div className="row deck-tools">
          <b>{index + 1} / {total}. {layoutNames[slide.layout]}</b>
          <button type="button" className="icon-btn" aria-label="Алға жылжыту" disabled={!index} onClick={() => move(-1)}><ArrowUp size={17} /></button>
          <button type="button" className="icon-btn" aria-label="Артқа жылжыту" disabled={index === total - 1} onClick={() => move(1)}><ArrowDown size={17} /></button>
          <button type="button" className="icon-btn" aria-label="Көшірмесін жасау" onClick={() => put([...deck.slides.slice(0, index + 1), slide, ...deck.slides.slice(index + 1)], index + 1)}><Copy size={17} /></button>
          <button type="button" className="icon-btn" aria-label="Слайдты өшіру" disabled={total === 1} onClick={() => put(deck.slides.filter((_, i) => i !== index))}><Trash2 size={17} /></button>
        </div>
        <SlideForm key={index} slide={slide} patch={patch} />
      </div>
    </section>
    {show && <Show deck={deck} theme={theme} start={index} onClose={() => setShow(false)} />}
  </>;
}

function SlideForm({ slide: s, patch }: { slide: Slide; patch: (part: Partial<Slide>) => void }) {
  const canPicture = ['title', 'question', 'points', 'goals'].includes(s.layout);
  const useText = !['goals', 'points', 'steps', 'compare', 'table'].includes(s.layout);
  const useItems = ['goals', 'points', 'steps', 'code', 'example', 'task', 'summary'].includes(s.layout);
  const item = (i: number, part: object) => patch({ items: s.items.map((x, k) => k === i ? { ...x, ...part } : x) });
  return (
    <div className="slide-form">
      <Field label="Тақырыбы">{id => <input id={id} value={s.title} onChange={e => patch({ title: e.target.value })} />}</Field>
      {s.layout === 'code' && <Field label="Код">{id => <textarea id={id} className="mono" rows={6} spellCheck={false} value={s.code} onChange={e => patch({ code: e.target.value })} />}</Field>}
      {useText && <Field label={{ code: 'Нәтижесі', summary: 'Үй тапсырмасы', quiz: 'Сұрақ', task: 'Тапсырма' }[s.layout] || 'Мәтіні'}>{id => <textarea id={id} rows={3} value={s.text} onChange={e => patch({ text: e.target.value })} />}</Field>}
      {useItems && <fieldset><legend>Тармақтары</legend>{s.items.map((x, i) => <div className="pair" key={i}><input aria-label={`${i + 1}-тармақ`} value={x.head} onChange={e => item(i, { head: e.target.value })} /><input aria-label={`${i + 1}-тармақ түсіндірмесі`} value={x.text} placeholder="Түсіндірмесі" onChange={e => item(i, { text: e.target.value })} />
        <button type="button" className="icon-btn" aria-label={`${i + 1}-тармақты өшіру`} disabled={s.items.length < 3} onClick={() => patch({ items: s.items.filter((_, k) => k !== i) })}><X size={16} /></button></div>)}
        {s.items.length < 6 && <button type="button" className="chip" onClick={() => patch({ items: [...s.items, { head: 'Жаңа тармақ', text: '' }] })}>Тармақ қосу</button>}</fieldset>}
      {s.layout === 'compare' && <div className="two">{s.columns.map((c, i) => <Field key={i} label={`${i + 1}-баған`} hint="Бірінші жол тақырыбы болады">{id => <Lines id={id} value={[c.title, ...c.points]} onChange={([title, ...points]) => patch({ columns: s.columns.map((x, k) => k === i ? { title: title || ' ', points } : x) })} />}</Field>)}</div>}
      {s.layout === 'table' && <Field label="Кесте" hint="Ұяшықтарды | белгісімен бөліңіз">{id => <Lines id={id} value={s.rows.map(row => row.join(' | '))} onChange={lines => { const rows = lines.map(line => line.split('|').map(v => v.trim())), n = Math.max(...rows.map(r => r.length)); if (rows.length) patch({ rows: rows.map(r => [...r, ...Array(n - r.length).fill('')]) }); }} />}</Field>}
      {s.layout === 'quiz' && <fieldset><legend>Нұсқалары (дұрысын белгілеңіз)</legend>{s.options.map((option, i) => <div className="pair option" key={i}><input type="radio" name="right" aria-label={`${'ABCD'[i]} дұрыс`} checked={s.answer === i} onChange={() => patch({ answer: i })} /><input aria-label={`${'ABCD'[i]} нұсқасы`} value={option} onChange={e => patch({ options: s.options.map((x, k) => k === i ? e.target.value : x) })} /></div>)}</fieldset>}
      {canPicture && <PicturePick slide={s} onPick={picture => patch({ picture })} />}
      <Field label="Оқытушыға жазба" hint="PowerPoint-та слайдтың астында тұрады, студенттерге көрінбейді.">{id => <textarea id={id} rows={5} value={s.notes} onChange={e => patch({ notes: e.target.value })} />}</Field>
    </div>
  );
}

function Lines({ id, value, onChange }: { id: string; value: string[]; onChange: (lines: string[]) => void }) {
  const [text, setText] = useState(value.join('\n'));
  return <textarea id={id} rows={6} value={text} onChange={e => { setText(e.target.value); onChange(e.target.value.split('\n').filter(line => line.trim())); }} />;
}

function PicturePick({ slide, onPick }: { slide: Slide; onPick: (picture: Picture | null) => void }) {
  const [query, setQuery] = useState(slide.image);
  const [found, setFound] = useState<Picture[]>([]);
  const [note, setNote] = useState('');
  async function search() {
    setNote('Ізделуде…'); setFound([]);
    try { const list = await findPictures(query, AbortSignal.timeout(12000)); setFound(list); setNote(list.length ? '' : 'Сурет табылмады. Сөзді ағылшынша жазып көріңіз.'); } catch { setNote('Іздеу жұмыс істемеді. Интернетті тексеріңіз.'); }
  }
  async function own(file?: File) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    try { onPick({ src: await crop(url, 0, 1000), credit: '' }); setNote(''); } catch { setNote('Бұл файл сурет емес.'); } finally { URL.revokeObjectURL(url); }
  }
  return <fieldset><legend>Сурет</legend>
    <div className="pair"><input aria-label="Не іздеу керек" value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void search(); } }} placeholder="water cycle" />
      <button type="button" className="btn" disabled={!query.trim()} onClick={() => void search()}><Search size={16} aria-hidden="true" />Іздеу</button></div>
    <div className="row"><label className="btn"><ImagePlus size={16} aria-hidden="true" />Өз суретім<input type="file" accept="image/*" className="hidden-file" onChange={e => { void own(e.target.files?.[0]); e.target.value = ''; }} /></label>
      {slide.picture && <button type="button" className="btn" onClick={() => onPick(null)}>Суретті алып тастау</button>}<span role="status">{note}</span></div>
    {found.length > 0 && <div className="pictures">{found.map(p => <button key={p.src} type="button" title={p.credit} aria-pressed={slide.picture?.src === p.src} onClick={() => onPick(p)}><img src={p.src} alt={p.credit} loading="lazy" /></button>)}</div>}
  </fieldset>;
}

function Show({ deck, theme, start, onClose }: { deck: Deck; theme: Theme; start: number; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ at, reveal }, setState] = useState({ at: start, reveal: false });
  const total = deck.slides.length;
  const next = () => setState(s => deck.slides[s.at].layout === 'quiz' && !s.reveal ? { ...s, reveal: true } : s.at < total - 1 ? { at: s.at + 1, reveal: false } : s);
  const back = () => setState(s => s.reveal ? { ...s, reveal: false } : { at: Math.max(0, s.at - 1), reveal: false });
  useEffect(() => {
    const box = ref.current!;
    box.focus();
    let entered = false;
    box.requestFullscreen?.().then(() => { entered = true; }).catch(() => {});
    const full = () => { if (entered && !document.fullscreenElement) onClose(); };
    const key = (e: KeyboardEvent) => {
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); back(); }
      else if (e.key === 'Escape') onClose();
    };
    document.addEventListener('fullscreenchange', full); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('fullscreenchange', full); document.removeEventListener('keydown', key); if (document.fullscreenElement) void document.exitFullscreen(); };
  }, []);
  return <div className={cx('show')} ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Слайд көрсету">
    <div className="show-stage" onClick={next}><SlideView slide={deck.slides[at]} theme={theme} n={at + 1} total={total} reveal={reveal} /></div>
    <button type="button" className="show-close" aria-label="Жабу" onClick={onClose}><X size={22} /></button>
  </div>;
}
