import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, History, RefreshCw, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { generate } from './api';
import { Choice, Field, Paid, useStored, useTeacher, Working } from './ui';

export type Data = any;
export interface Saved { id: string; tool: string; title: string; at: number; form: Record<string, any>; data: Data }

const KEY = 'ustaz:history';
export const readHistory = (): Saved[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
export function writeHistory(item: Saved) {
  let list = [item, ...readHistory().filter(x => x.id !== item.id)].slice(0, 20);
  while (list.length) { try { localStorage.setItem(KEY, JSON.stringify(list)); return; } catch { list = list.slice(0, -1); } }
}
export function removeHistory(id: string) { try { localStorage.setItem(KEY, JSON.stringify(readHistory().filter(x => x.id !== id))); } catch { /* жабық */ } }

export const LANGS = [['kz', 'Қазақша'], ['ru', 'Русский'], ['en', 'English']] as const;
export type Lang = typeof LANGS[number][0];

interface Props<F> {
  tool: string; kind: string; heading: string; busyText: string; initialForm: F; saved?: Saved; startTopic?: string;
  ready: (form: F) => boolean; titleOf: (form: F, data: Data) => string; payload: (form: F) => object;
  form: (form: F, set: (patch: Partial<F>) => void) => ReactNode;
  result: (data: Data, setData: (data: Data) => void, form: F) => ReactNode;
  changeHints?: string[]; prepare?: (data: Data, form: F) => Promise<Data> | Data;
}

/** ЖИ құралдарының ортақ беті: сол жақта сұрау, оң жақта дайын материал, астында «Өзгерту». */
export default function Workspace<F extends Record<string, any>>(p: Props<F>) {
  const teacher = useTeacher();
  const [stored, setStored] = useStored<F>('form:' + p.tool, p.initialForm);
  const [form, setForm] = useState<F>(() => ({ ...p.initialForm, ...stored, ...(p.startTopic ? { topic: p.startTopic } : {}), ...(p.saved?.form as F || {}) }));
  const [lang, setLang] = useStored<Lang>('lang', 'kz');
  const [data, setData] = useState<Data>(p.saved?.data ?? null);
  const [id, setId] = useState(p.saved?.id || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [change, setChange] = useState('');
  const [open, setOpen] = useState(!p.saved);
  const task = useRef<AbortController | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => { setStored(form); }, [form, setStored]);
  useEffect(() => () => task.current?.abort(), []);
  useEffect(() => {
    if (!data || !id) return;
    const timer = setTimeout(() => writeHistory({ id, tool: p.tool, title: p.titleOf(form, data), at: Date.now(), form, data }), 400);
    return () => clearTimeout(timer);
  }, [data, id]);

  async function run(wish = '') {
    if (busy || !p.ready(form)) return;
    const job = new AbortController();
    task.current = job;
    setBusy(true); setError(''); setOpen(false);
    top.current?.scrollIntoView({ block: 'start' });
    try {
      let next = await generate<Data>(p.kind, { ...p.payload(form), lang, ...(wish ? { change: wish, current: stripped(data) } : {}) }, job.signal);
      if (p.prepare) next = await p.prepare(next, form);
      if (job.signal.aborted) return;
      if (!wish) setId(Date.now().toString(36));
      setData(next); setChange('');
    } catch (reason) {
      if (job.signal.aborted) return;
      setError(reason instanceof Error ? reason.message : 'Қате шықты. Қайта көріңіз.');
      if (!data) setOpen(true);
    } finally { if (task.current === job) setBusy(false); }
  }
  function stop() { task.current?.abort(); setBusy(false); if (!data) setOpen(true); }

  return (
    <div className="ai" ref={top}>
      <form className={'card ai-form' + (open || !data ? '' : ' folded')} onSubmit={event => { event.preventDefault(); if (teacher) void run(); }}>
        <button type="button" className="ai-form-toggle" aria-expanded={open} onClick={() => setOpen(!open)}><h2>{p.heading}</h2><span>{open ? 'Жию' : 'Сұрауды көрсету'}</span></button>
        <div className="ai-fields">
          {p.form(form, patch => setForm(old => ({ ...old, ...patch })))}
          <Choice label="Материал тілі" value={lang} options={LANGS} onChange={setLang} />
          {!teacher ? <Paid label="Жасау" /> : <button className="btn primary big" type="submit" disabled={busy || !p.ready(form)}>{data ? <RefreshCw size={18} aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />}{data ? 'Қайта жасау' : 'Жасау'}</button>}
        </div>
      </form>
      <div className="ai-result">
        {error && <p className="error" role="alert">{error}{error.includes('қайта кіріңіз') && <> <a href="/teacher/?next=ustazai">Кіру</a></>}</p>}
        {busy ? <Working text={p.busyText} onStop={stop} /> : data ? <>
          {p.result(data, setData, form)}
          <form className="card change" onSubmit={event => { event.preventDefault(); if (change.trim()) void run(change.trim()); }}>
            <Field label="ЖИ-ге өзгерттіру" hint="Мәтінді өзіңіз түзету үшін оны бетте басып, үстінен жазыңыз.">{fid => <div className="change-row">
              <input id={fid} value={change} maxLength={600} onChange={event => setChange(event.target.value)} placeholder="Мысалы: 2-тапсырманы жеңілдет, жұптық жұмыс қос" />
              <button className="btn primary" type="submit" disabled={!change.trim()}><Wand2 size={17} aria-hidden="true" />Өзгерту</button></div>}</Field>
            {p.changeHints && <div className="chips">{p.changeHints.map(hint => <button key={hint} type="button" className="chip" onClick={() => void run(hint)}>{hint}</button>)}</div>}
          </form>
        </> : <Empty tool={p.tool} />}
      </div>
    </div>
  );
}

/* Суреттер ЖИ-ге жіберілмейді. */
function stripped(data: Data): Data {
  return data?.slides ? { ...data, slides: data.slides.map(({ picture, ...slide }: Data) => slide) } : data;
}

function Empty({ tool }: { tool: string }) {
  const teacher = useTeacher();
  const last = readHistory().filter(item => item.tool === tool).slice(0, 5);
  return <section className="card empty"><Sparkles size={30} aria-hidden="true" /><h2>Дайын материал осы жерге шығады</h2>
    <p>Тақырыпты жазып, «Жасау» батырмасын басыңыз. Нәтижені бетте түзетіп, файл етіп алуға болады.</p>
    {teacher && last.length > 0 && <HistoryList items={last} />}</section>;
}

export const openSaved = new EventTarget();
export function HistoryList({ items, onRemove }: { items: Saved[]; onRemove?: (id: string) => void }) {
  return <ul className="history">{items.map(item => <li key={item.id}>
    <button type="button" className="history-open" onClick={() => openSaved.dispatchEvent(new CustomEvent('open', { detail: item }))}><History size={17} aria-hidden="true" /><span><b>{item.title}</b><small>{new Date(item.at).toLocaleDateString('ru-RU')}</small></span><ArrowRight size={16} aria-hidden="true" /></button>
    {onRemove && <button type="button" className="icon-btn" aria-label={item.title + ': тізімнен алу'} onClick={() => onRemove(item.id)}><Trash2 size={16} /></button>}</li>)}</ul>;
}
