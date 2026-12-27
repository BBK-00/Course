import { useRef, useState, type ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { generate } from '../api';
import { Choice, Field, Paid, shuffle, useStored, useTeacher, Working } from '../ui';
import { LANGS, type Lang } from '../Workspace';

export interface Question { text: string; answer: string; hint: string; wrong: string[] }
type Source = 'ai' | 'own';

/** Ойынның сұрақтары: ЖИ тақырып бойынша жазады не оқытушы өзі енгізеді. */
export default function Questions({ words = false, extra, before, onStart, need = 1, options = false }: { words?: boolean; options?: boolean; extra?: ReactNode; before?: ReactNode; need?: number; onStart: (questions: Question[]) => void }) {
  const teacher = useTeacher();
  const [source, setSource] = useStored<Source>('game:source', 'ai');
  const [topic, setTopic] = useStored('game:topic', '');
  const [level, setLevel] = useStored('game:level', '');
  const [own, setOwn] = useStored(words ? 'game:words' : 'game:own', '');
  const [lang, setLang] = useStored<Lang>('lang', 'kz');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const task = useRef<AbortController | null>(null);

  const list = own.split('\n').map(line => line.split('|').map(v => v.trim())).filter(row => row[0] && row[1])
    .map(([text, answer, ...rest]): Question => ({ text, answer, hint: '', wrong: rest.filter(v => v && v !== answer) }));
  const answers = [...new Set(list.map(q => q.answer))];
  const usable = list.filter(q => !words || /^\p{L}{2,14}$/u.test(q.answer));
  const enough = usable.length >= need && (!options || answers.length >= 4 || usable.every(q => q.wrong.length));

  async function start() {
    setError('');
    if (source === 'ai' && !teacher) return;
    if (source === 'own') {
      onStart(shuffle(usable).map(q => ({ ...q, answer: words ? q.answer.toLocaleUpperCase('kk') : q.answer, wrong: q.wrong.length ? q.wrong.slice(0, 3) : shuffle(answers.filter(a => a !== q.answer)).slice(0, 3) })));
      return;
    }
    const job = new AbortController();
    task.current = job; setBusy(true);
    try {
      const data = await generate<{ questions: Question[] }>('questions', { material: topic, level, words, lang }, job.signal);
      if (!job.signal.aborted) onStart(data.questions);
    } catch (reason) { if (!job.signal.aborted) setError(reason instanceof Error ? reason.message : 'Қате шықты.'); }
    finally { if (task.current === job) setBusy(false); }
  }
  if (busy) return <Working text="Сұрақтар дайындалып жатыр" onStop={() => { task.current?.abort(); setBusy(false); }} />;
  return (
    <form className="card setup" onSubmit={e => { e.preventDefault(); void start(); }}>
      {before}
      <Choice label="Сұрақтарды кім дайындайды" value={source} options={[['ai', 'ЖИ жазсын'], ['own', 'Өзім жазамын']]} onChange={setSource} />
      {source === 'ai' ? <>
        <Field label="Тақырып не сабақ мәтіні">{id => <textarea id={id} rows={4} maxLength={12000} value={topic} onChange={e => setTopic(e.target.value)} placeholder="Компьютер құрылғылары" />}</Field>
        <Field label="Кімге арналған">{id => <input id={id} maxLength={100} value={level} onChange={e => setLevel(e.target.value)} placeholder="Колледж, 1-курс" />}</Field>
        <Choice label="Тілі" value={lang} options={LANGS} onChange={v => setLang(v)} />
      </> : <Field label={words ? 'Әр жолға: анықтама | сөз' : 'Әр жолға: сұрақ | жауап'} hint={`${usable.length} сұрақ дайын${words ? '. Жауабы бір сөз болсын.' : options ? '. Қате нұсқаларды да қосуға болады: сұрақ | жауап | қате | қате' : ''}`}>
        {id => <textarea id={id} rows={8} value={own} onChange={e => setOwn(e.target.value)} placeholder={words ? 'Деректі сақтайтын құрылғы | диск\nЭкранға шығаратын құрылғы | монитор' : 'Қазақстанның астанасы | Астана\nЕң үлкен мұхит | Тынық мұхиты'} />}</Field>}
      {extra}
      {error && <p className="error" role="alert">{error}</p>}
      {source === 'ai' && !teacher ? <Paid label="Ойынды бастау" /> : <button className="btn primary big" type="submit" disabled={source === 'ai' ? !topic.trim() : !enough}>{source === 'ai' && <Sparkles size={18} aria-hidden="true" />}Ойынды бастау</button>}
    </form>
  );
}
