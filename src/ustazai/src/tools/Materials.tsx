import { useMemo } from 'react';
import BlockView from '../BlockView';
import { materialBlocks, testVariants } from '../lib/blocks';
import { Choice, Field, setPath, shuffle, Stepper } from '../ui';
import Workspace, { type Data, type Saved } from '../Workspace';
import { DocActions } from './Lesson';

interface Config {
  heading: string; busy: string; topic?: string; placeholder?: string; material?: string; materialNeeded?: boolean; level?: boolean; wishes?: boolean;
  count?: { label: string; min: number; max: number; start: number }; modes?: { label: string; list: string[] }; hints: string[];
}
export const materials: Record<string, Config> = {
  test: { heading: 'Тест', busy: 'Тест сұрақтары құрастырылып жатыр', topic: 'Тақырып', placeholder: 'Фотосинтез', material: 'Сабақ мәтіні (қаласаңыз)', level: true, wishes: true, count: { label: 'Сұрақ саны', min: 5, max: 25, start: 10 }, modes: { label: 'Қиындығы', list: ['Аралас', 'Жеңіл', 'Орта', 'Күрделі'] }, hints: ['Сұрақтарды қиындат', 'Өмірлік жағдай қос'] },
  worksheet: { heading: 'Жұмыс парағы', busy: 'Жұмыс парағы жазылып жатыр', topic: 'Тақырып', placeholder: 'Квадрат теңдеулер', material: 'Сабақ мәтіні (қаласаңыз)', level: true, wishes: true, count: { label: 'Тапсырма саны', min: 3, max: 10, start: 6 }, hints: ['Тапсырмаларды жеңілдет', 'Кесте толтыратын тапсырма қос'] },
  rubric: { heading: 'Бағалау критерийлері', busy: 'Критерийлер жазылып жатыр', topic: 'Қандай жұмыс бағаланады', placeholder: 'Топтық жоба: шағын сайт жасау', material: 'Жұмыстың сипаттамасы (қаласаңыз)', level: true, count: { label: 'Ең жоғары балл', min: 5, max: 100, start: 10 }, hints: ['Критерийлерді қысқарт', 'Топпен жұмыс критерийін қос'] },
  explain: { heading: 'Қарапайым түсіндіру', busy: 'Түсіндірме ойластырылып жатыр', topic: 'Қай тақырып қиын', placeholder: 'Рекурсия', level: true, wishes: true, hints: ['Одан да қарапайым түсіндір', 'Басқа мысал келтір'] },
  starter: { heading: 'Сергіту және сабақ ашары', busy: 'Идеялар ойластырылып жатыр', topic: 'Сабақ тақырыбы', placeholder: 'Компьютерлік желілер', level: true, wishes: true, modes: { label: 'Не үшін', list: ['Сабақты ашу', 'Сергіту сәті', 'Сабақты қорыту'] }, hints: ['Құралсыз өтетін түрін бер', 'Топпен ойнайтын түрін бер'] },
  letter: { heading: 'Хат пен пікір', busy: 'Мәтін жазылып жатыр', material: 'Не туралы екенін қысқаша жазыңыз', materialNeeded: true, wishes: true, modes: { label: 'Кімге, не үшін', list: ['Ата-анаға хат', 'Студент жұмысына пікір', 'Топқа хабарландыру', 'Әріптеске хат', 'Мінездеме'] }, hints: ['Қысқарақ жаз', 'Ресмилеу жаз'] },
  adapt: { heading: 'Мәтінді бейімдеу', busy: 'Мәтін өңделіп жатыр', material: 'Мәтін', materialNeeded: true, level: true, modes: { label: 'Қалай өңдеу керек', list: ['Қарапайым тілмен жазу', 'Екі есе қысқарту', 'Таңдалған тілге аудару', 'Толықтырып түсіндіру'] }, hints: ['Сөйлемдерді қысқарт', 'Сұрақтарды қиындат'] }
};

export default function Materials({ tool, saved, topic }: { tool: string; saved?: Saved; topic?: string }) {
  const c = materials[tool];
  return <Workspace tool={tool} kind={tool} heading={c.heading} busyText={c.busy} saved={saved} startTopic={topic} changeHints={c.hints}
    initialForm={{ topic: '', material: '', level: '', wishes: '', count: c.count?.start || 0, difficulty: c.modes?.list[0] || '', variants: '2', options: '4' }}
    ready={f => c.materialNeeded ? !!f.material.trim() : !!f.topic.trim()}
    titleOf={(f, data) => c.heading + '. ' + (data.title || data.subject || f.topic)}
    payload={({ variants, ...f }) => ({ ...f, topic: c.topic ? f.topic : '' })}
    form={(f, set) => <>
      {c.modes && (c.modes.list.length > 3 ? <Field label={c.modes.label}>{id => <select id={id} value={f.difficulty} onChange={e => set({ difficulty: e.target.value })}>{c.modes!.list.map(x => <option key={x}>{x}</option>)}</select>}</Field>
        : <Choice label={c.modes.label} value={f.difficulty} options={c.modes.list.map(x => [x, x] as const)} onChange={difficulty => set({ difficulty })} />)}
      {c.topic && <Field label={c.topic}>{id => <input id={id} required maxLength={300} value={f.topic} onChange={e => set({ topic: e.target.value })} placeholder={c.placeholder} />}</Field>}
      {c.material && <Field label={c.material} hint={tool === 'letter' ? 'Студенттің аты-жөнін жазбаңыз: хатта оған орын қалады.' : undefined}>{id => <textarea id={id} rows={c.materialNeeded ? 8 : 4} maxLength={12000} value={f.material} onChange={e => set({ material: e.target.value })} />}</Field>}
      {c.level && <Field label="Кімге арналған">{id => <input id={id} maxLength={100} value={f.level} onChange={e => set({ level: e.target.value })} placeholder="Колледж, 2-курс" />}</Field>}
      {c.count && <Stepper {...c.count} value={f.count} onChange={count => set({ count })} />}
      {tool === 'test' && <Choice label="Әр сұрақтағы жауап саны" value={f.options || '4'} options={[['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']]} onChange={options => set({ options })} />}
      {tool === 'test' && <Choice label="Нұсқа саны" value={f.variants} options={[['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']]} onChange={variants => set({ variants })} />}
      {c.wishes && <Field label="Тілегіңіз (қаласаңыз)">{id => <input id={id} maxLength={500} value={f.wishes} onChange={e => set({ wishes: e.target.value })} />}</Field>}
    </>}
    result={(data, setData, f) => <Result tool={tool} data={data} setData={setData} variants={Number(f.variants) || 1} name={c.heading + ' ' + (data.title || data.subject || f.topic)} />} />;
}

function Result({ tool, data, setData, variants, name }: { tool: string; data: Data; setData: (data: Data) => void; variants: number; name: string }) {
  const size = data.questions?.length;
  /* Мәтін түзетілгенде нұсқалардың реті өзгермеуі керек. */
  const mixed = useMemo(() => tool === 'test' ? testVariants(data, variants, shuffle) : undefined, [tool, variants, size, data.questions?.map((q: Data) => q.answer).join()]);
  const blocks = materialBlocks(tool, data, { variants: mixed });
  return <><DocActions blocks={blocks} name={name} /><BlockView blocks={blocks} onEdit={(path, value) => setData(setPath(data, path, value))} /></>;
}
