import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { LoaderCircle, LockKeyhole, Minus, Plus, Users } from 'lucide-react';
import { loadGroups, type Group } from './api';

/** Оқытушы кірген бе: кірмеген адам құралдарды көреді, бірақ ЖИ батырмалары «Ақылы» болып тұрады. */
export const Teacher = createContext(false);
export const useTeacher = () => useContext(Teacher);

/** ЖИ батырмасының орнына: кірмеген адамға ақылы екенін айтады. */
export function Paid({ label }: { label: string }) {
  return <div className="paid">
    <a className="btn primary big paid-btn" href="/teacher/?next=ustazai"><LockKeyhole size={18} aria-hidden="true" />{label} · Ақылы</a>
    <p>ЖИ құралдары ақылы, тек оқытушыға ашық. Оқытушы болсаңыз, <a href="/teacher/?next=ustazai">кіріңіз</a>.</p>
  </div>;
}

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ');

/** Құрылғыда сақталатын күй: бетті жаңартса да жоғалмайды. */
export function useStored<T>(key: string, initial: T) {
  const name = 'ustaz:' + key;
  const [value, setValue] = useState<T>(() => {
    try { const saved = localStorage.getItem(name); return saved === null ? initial : JSON.parse(saved) as T; } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(name, JSON.stringify(value)); } catch { /* орын жоқ не жабық */ } }, [name, value]);
  return [value, setValue] as const;
}

export function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Есімдер: әр жолда біреуі не үтір арқылы. «1. Әлия» түріндегі нөмірлер алынады. */
export const parseNames = (text: string) => text.split(/[\n,;]+/).map(name => name.replace(/^\s*\d+(?:[.)]\s*|\s+)/, '').replace(/\s+/g, ' ').trim()).filter(Boolean);

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label>{children(id)}{hint && <small>{hint}</small>}</div>;
}

export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [NoInfer<T>, string])[]; onChange: (value: NoInfer<T>) => void }) {
  return (
    <div className="field"><span className="field-label">{label}</span>
      <div className="choice" role="group" aria-label={label}>
        {options.map(([key, text]) => <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>{text}</button>)}
      </div>
    </div>
  );
}

export function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <div className="field"><span className="field-label">{label}</span>
      <div className="stepper" role="group" aria-label={label}>
        <button type="button" aria-label="Азайту" disabled={value <= min} onClick={() => onChange(value - 1)}><Minus size={17} /></button>
        <output>{value}</output>
        <button type="button" aria-label="Көбейту" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={17} /></button>
      </div>
    </div>
  );
}

let groupsCache: Group[] | undefined;
/** Студенттер тізімі: қолмен жазылады не панельдегі топтан алынады. Барлық құралға ортақ. */
export function NameList({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [groups, setGroups] = useState<Group[]>(groupsCache || []);
  useEffect(() => { if (!groupsCache) loadGroups().then(list => { groupsCache = list; setGroups(list); }).catch(() => {}); }, []);
  const count = parseNames(value).length;
  return (
    <div className="names">
      <Field label="Студенттер тізімі" hint={count ? count + ' адам' : 'Әр есімді жаңа жолға жазыңыз'}>
        {id => <textarea id={id} rows={9} value={value} onChange={event => onChange(event.target.value)} placeholder={'Әлихан\nАружан\nДіна'} />}
      </Field>
      {groups.length > 0 && <div className="names-groups"><Users size={17} aria-hidden="true" /><span>Топтан алу:</span>
        {groups.map(group => <button key={group.id} type="button" className="chip" onClick={() => onChange(group.students.join('\n'))}>{group.name}</button>)}</div>}
    </div>
  );
}
export const useNames = () => useStored('names', '');

/** Орнында түзетілетін мәтін. */
export function Editable({ value, onSave, className }: { value: string; onSave?: (value: string) => void; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (ref.current && ref.current.innerText !== value) ref.current.textContent = value; }, [value]);
  if (!onSave) return <span className={className}>{value}</span>;
  return <span ref={ref} className={cx('editable', className)} contentEditable="plaintext-only" suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Мәтінді түзету"
    onBlur={event => { const next = event.currentTarget.innerText.replace(/\n$/, ''); if (next !== value) onSave(next); }} />;
}

export function setPath<T>(source: T, path: string, value: unknown): T {
  const [head, ...rest] = path.split('.');
  const copy = (Array.isArray(source) ? [...source] : { ...source }) as Record<string, unknown>;
  copy[head] = rest.length ? setPath(copy[head], rest.join('.'), value) : value;
  return copy as T;
}

/** ЖИ жұмыс істеп жатқанда: өткен уақыт пен тоқтату батырмасы. */
export function Working({ text, onStop }: { text: string; onStop: () => void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => { const timer = setInterval(() => setSeconds(n => n + 1), 1000); return () => clearInterval(timer); }, []);
  return (
    <section className="card working" role="status">
      <LoaderCircle className="spin" size={34} aria-hidden="true" />
      <h2>{text}</h2>
      <p>{seconds < 45 ? 'Әдетте 20–60 секунд кетеді.' : 'Толық материалға көбірек уақыт керек болып тұр.'} <span aria-hidden="true">{seconds} с</span></p>
      <button type="button" className="btn" onClick={onStop}>Тоқтату</button>
    </section>
  );
}

export function Win({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelector('button')?.focus(); }, []);
  return <div className="overlay" role="dialog" aria-modal="true" aria-label={title} ref={ref}><div className="card win"><h2>{title}</h2>{text && <p>{text}</p>}<div className="row">{children}</div></div></div>;
}

export function save(blob: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name.replace(/[\\/:*?"<>|\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) || 'material';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

/** Қысқа дыбыс белгісі: файл керек емес. */
export function beep(times = 1, pitch = 880) {
  try {
    const audio = new AudioContext();
    for (let i = 0; i < times; i++) {
      const tone = audio.createOscillator(), volume = audio.createGain(), at = audio.currentTime + i * .45;
      tone.frequency.value = pitch;
      volume.gain.setValueAtTime(.0001, at); volume.gain.exponentialRampToValueAtTime(.35, at + .02); volume.gain.exponentialRampToValueAtTime(.0001, at + .4);
      tone.connect(volume).connect(audio.destination); tone.start(at); tone.stop(at + .42);
    }
    setTimeout(() => void audio.close(), times * 450 + 300);
  } catch { /* дыбыс жоқ */ }
}
