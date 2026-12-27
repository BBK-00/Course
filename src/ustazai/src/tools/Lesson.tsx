import { useState } from 'react';
import { Copy, Download, Printer } from 'lucide-react';
import BlockView from '../BlockView';
import { buildDocx } from '../lib/docx';
import { lessonBlocks, plainText, type Block, type LessonMeta } from '../lib/blocks';
import { Choice, Field, save, setPath } from '../ui';
import Workspace, { type Data, type Saved } from '../Workspace';

export function DocActions({ blocks, name }: { blocks: Block[]; name: string }) {
  const [note, setNote] = useState('');
  const say = (text: string) => { setNote(text); setTimeout(() => setNote(''), 2500); };
  return (
    <div className="card actions">
      <button type="button" className="btn primary" onClick={() => buildDocx(blocks, name).then(blob => save(blob, name + '.docx')).catch(() => say('Word файлы жасалмады'))}><Download size={17} aria-hidden="true" />Word жүктеу</button>
      <button type="button" className="btn" onClick={() => window.print()}><Printer size={17} aria-hidden="true" />Басып шығару</button>
      <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(plainText(blocks)).then(() => say('Көшірілді'), () => say('Көшіруге рұқсат жоқ'))}><Copy size={17} aria-hidden="true" />Көшіру</button>
      <span role="status">{note}</span>
    </div>
  );
}

const types = ['Аралас сабақ', 'Жаңа білімді меңгеру', 'Практикалық сабақ', 'Зертханалық жұмыс', 'Қайталау және жалпылау', 'Бақылау сабағы'];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
type Form = LessonMeta & { level: string; wishes: string };
const initial: Form = { format: 'college', topic: '', subject: '', teacher: '', date: today(), group: '', present: '', absent: '', lessonType: types[0], duration: '90', objectives: '', level: '', wishes: '' };

export default function Lesson({ saved, topic }: { saved?: Saved; topic?: string }) {
  return <Workspace<Form> tool="lessonPlan" kind="lesson" heading="Сабақ жоспары" busyText="Сабақ жоспары жазылып жатыр" initialForm={initial} saved={saved} startTopic={topic}
    ready={f => !!f.topic.trim() && Number(f.duration) >= 20 && Number(f.duration) <= 180}
    titleOf={f => 'ҚМЖ. ' + f.topic}
    payload={f => ({ topic: f.topic, subject: f.subject, level: f.level || f.group, lessonType: f.lessonType, duration: Number(f.duration), objectives: f.objectives, wishes: f.wishes, format: f.format })}
    changeHints={['Топтық жұмыс қос', 'Тапсырмаларды жеңілдет', 'Жаңа тақырыпты толығырақ түсіндір', 'Ойын элементін қос']}
    form={(f, set) => <>
      <Choice label="Қай үлгіде" value={f.format} options={[['college', 'Колледж'], ['school', 'Мектеп']]} onChange={format => set({ format, duration: format === 'school' ? '45' : '90' })} />
      <Field label="Сабақтың тақырыбы">{id => <input id={id} required maxLength={300} value={f.topic} onChange={e => set({ topic: e.target.value })} placeholder="Python тілінде for циклі" />}</Field>
      <Field label={f.format === 'college' ? 'Модуль, пән' : 'Пән, бөлім'}>{id => <input id={id} maxLength={200} value={f.subject} onChange={e => set({ subject: e.target.value })} placeholder="Информатика" />}</Field>
      <div className="two">
        <Field label={f.format === 'college' ? 'Курс, топ' : 'Сынып'}>{id => <input id={id} maxLength={60} value={f.group} onChange={e => set({ group: e.target.value })} placeholder={f.format === 'college' ? '2-курс, И-205' : '9-сынып'} />}</Field>
        <Field label="Ұзақтығы, минут">{id => <input id={id} type="number" min={20} max={180} value={f.duration} onChange={e => set({ duration: e.target.value })} />}</Field>
        <Field label="Күні">{id => <input id={id} type="date" value={f.date} onChange={e => set({ date: e.target.value })} />}</Field>
        <Field label="Сабақ түрі">{id => <select id={id} value={f.lessonType} onChange={e => set({ lessonType: e.target.value })}>{types.map(t => <option key={t}>{t}</option>)}</select>}</Field>
      </div>
      <Field label="Педагог">{id => <input id={id} maxLength={100} value={f.teacher} onChange={e => set({ teacher: e.target.value })} placeholder="Аты-жөні (құжатқа ғана жазылады)" />}</Field>
      <details><summary>Қосымша</summary>
        <Field label="Оқу мақсаты" hint="Оқу бағдарламасындағы кодымен жазыңыз. ЖИ оны өзі ойлап таппайды.">{id => <textarea id={id} rows={3} maxLength={1500} value={f.objectives} onChange={e => set({ objectives: e.target.value })} />}</Field>
        <Field label="Тілегіңіз">{id => <textarea id={id} rows={3} maxLength={1500} value={f.wishes} onChange={e => set({ wishes: e.target.value })} placeholder="Компьютер саны 12, жұппен жұмыс істейді" />}</Field>
        <div className="two"><Field label="Қатысқандар">{id => <input id={id} inputMode="numeric" value={f.present} onChange={e => set({ present: e.target.value })} />}</Field><Field label="Қатыспағандар">{id => <input id={id} inputMode="numeric" value={f.absent} onChange={e => set({ absent: e.target.value })} />}</Field></div>
      </details>
    </>}
    result={(data: Data, setData, f) => {
      const blocks = lessonBlocks(data, f);
      return <><DocActions blocks={blocks} name={'ҚМЖ ' + f.topic} /><BlockView blocks={blocks} onEdit={(path, value) => setData(setPath(data, path, value))} /></>;
    }} />;
}
