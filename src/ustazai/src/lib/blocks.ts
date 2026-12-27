/* Материалдың бір ғана сипаттамасы: экранға, Word-қа және көшіруге осыдан шығады. */
export interface Txt { v: string; path?: string; b?: boolean; mark?: string }
export type Cell = Txt[];
export type Block =
  | { t: 'title' | 'h' | 'sub'; x: Txt; num?: number }
  | { t: 'p'; x: Txt[] }
  | { t: 'ul' | 'ol'; xs: Txt[] }
  | { t: 'table'; head?: string[]; rows: Cell[][]; widths: number[]; labels?: boolean }
  | { t: 'lines'; n: number }
  | { t: 'break' };

export const tx = (v: unknown, path?: string, b?: boolean): Txt => ({ v: String(v ?? ''), path, b });

const labels = 'ABCDEF';
type Data = any;

export interface LessonMeta { topic: string; subject: string; teacher: string; date: string; group: string; present: string; absent: string; lessonType: string; duration: string; objectives: string; format: 'college' | 'school' }

export function lessonBlocks(d: Data, m: LessonMeta): Block[] {
  const college = m.format !== 'school';
  const learner = college ? 'Білім алушының әрекеті' : 'Оқушының әрекеті';
  const date = m.date ? m.date.split('-').reverse().join('.') : '';
  const row = (label: string, ...cells: Txt[]) => [[tx(label, undefined, true)], cells];
  const each = (items: string[], path: string) => items.map((v, i) => tx(v, `${path}.${i}`));
  const total = d.tasks.reduce((sum: number, task: Data) => sum + task.descriptors.reduce((n: number, x: Data) => n + x.points, 0), 0);
  return [
    { t: 'title', x: tx(college ? 'Оқу сабағының жоспары' : 'Қысқа мерзімді жоспар') },
    { t: 'table', widths: [27, 73], labels: true, rows: [
      row('Сабақтың тақырыбы', tx(m.topic, undefined, true)),
      row(college ? 'Модуль, пән' : 'Пән, бөлім', tx(m.subject)),
      row('Педагог', tx(m.teacher)),
      row('Күні', tx(date)),
      row(college ? 'Курс, топ' : 'Сынып', tx(m.group)),
      row('Қатысқандар / қатыспағандар', tx(`${m.present || '____'} / ${m.absent || '____'}`)),
      row('Сабақтың түрі, ұзақтығы', tx([m.lessonType, m.duration + ' минут'].filter(Boolean).join(', '))),
      ...(m.objectives || !college ? [row('Оқу бағдарламасына сәйкес оқу мақсаты', tx(m.objectives || '____________________'))] : []),
      row('Сабақтың мақсаты', tx(d.goal, 'goal')),
      row('Күтілетін нәтиже', ...each(d.outcomes, 'outcomes')),
      row('Бағалау критерийлері', ...each(d.criteria, 'criteria')),
      row('Негізгі ұғымдар', ...d.terms.flatMap((w: Data, i: number) => [tx(w.term, `terms.${i}.term`, true), tx(w.meaning, `terms.${i}.meaning`)])),
      row('Құрал-жабдық, ресурс', tx(d.equipment, 'equipment'))
    ] },
    { t: 'h', x: tx('Сабақтың барысы') },
    { t: 'table', widths: [15, 31, 25, 16, 13], head: ['Кезең, уақыт', 'Педагогтің әрекеті', learner, 'Бағалау', 'Ресурстар'],
      rows: d.stages.map((s: Data, i: number) => [
        [tx(s.name, `stages.${i}.name`, true), tx(s.minutes + ' минут')], each(s.teacher, `stages.${i}.teacher`), each(s.students, `stages.${i}.students`),
        [tx(s.assessment, `stages.${i}.assessment`)], [tx(s.resources, `stages.${i}.resources`)]
      ]) },
    { t: 'h', x: tx('Саралау және үй тапсырмасы') },
    { t: 'table', widths: [27, 73], labels: true, rows: [
      row('Қолдау қажет болса', tx(d.support, 'support')), row('Ерте аяқтағанға', tx(d.challenge, 'challenge')),
      row('Үй тапсырмасы', tx(d.homework, 'homework')), row('Рефлексия', ...each(d.reflection, 'reflection'))
    ] },
    { t: 'break' },
    { t: 'title', x: tx('Қосымша. Тапсырмалар мен дескрипторлар') },
    ...d.tasks.flatMap((task: Data, i: number): Block[] => [
      { t: 'h', x: tx(`${i + 1}-тапсырма. ${task.title}`) },
      { t: 'p', x: [tx('Деңгейі: ', undefined, true), tx(task.level, `tasks.${i}.level`)] },
      { t: 'p', x: [tx(task.text, `tasks.${i}.text`)] },
      { t: 'table', widths: [82, 18], head: ['Дескриптор', 'Балл'], rows: task.descriptors.map((x: Data, j: number) => [[tx(x.text, `tasks.${i}.descriptors.${j}.text`)], [tx(x.points)]]) },
      { t: 'p', x: [tx('Жауабы: ', undefined, true), tx(task.answer, `tasks.${i}.answer`)] }
    ]),
    { t: 'p', x: [tx(`Барлығы: ${total} балл`, undefined, true)] },
    { t: 'p', x: [tx(`Педагог: ______________________ ${m.teacher}`)] }
  ];
}

export function testVariants(d: Data, count: number, mix: <T>(items: readonly T[]) => T[]) {
  return Array.from({ length: count }, (_, v) => {
    const order = d.questions.map((_: Data, i: number) => i) as number[];
    return (v ? mix(order) : order).map(index => {
      const all = (d.questions[index].options as string[]).map((_, k) => k);
      const options = v ? mix(all) : all;
      return { index, options, right: options.indexOf(d.questions[index].answer) };
    });
  });
}

function testBlocks(d: Data, variants: ReturnType<typeof testVariants>): Block[] {
  const many = variants.length > 1;
  return [
    ...variants.flatMap((items, v): Block[] => [
      ...(v ? [{ t: 'break' } as Block] : []),
      { t: 'title', x: tx(d.title, 'title') },
      { t: 'p', x: [tx(`${many ? `${v + 1}-нұсқа.   ` : ''}Аты-жөні: ______________________________   Топ: __________   Күні: __________`)] },
      ...items.flatMap((item, n): Block[] => [
        { t: 'sub', x: tx(d.questions[item.index].text, `questions.${item.index}.text`), num: n + 1 },
        { t: 'ul', xs: item.options.map((o, k) => ({ ...tx(d.questions[item.index].options[o], `questions.${item.index}.options.${o}`), mark: labels[k] + ')' })) }
      ])
    ]),
    { t: 'break' },
    { t: 'title', x: tx('Жауаптары (оқытушыға)') },
    ...(many ? [{ t: 'table', widths: [16, 84], head: ['Нұсқа', 'Жауаптар'], rows: variants.map((items, v) => [[tx(v + 1)], [tx(items.map((item, n) => `${n + 1}${labels[item.right]}`).join('  '))]]) } as Block] : []),
    { t: 'table', widths: [10, 34, 56], head: ['№', 'Дұрыс жауап', 'Түсіндірмесі'], rows: variants[0].map((item, n) => [[tx(n + 1)], [tx(`${labels[item.right]}) ${d.questions[item.index].options[d.questions[item.index].answer]}`)], [tx(d.questions[item.index].explain, `questions.${item.index}.explain`)]]) }
  ];
}

const qa = (items: Data[], path: string): Block => ({ t: 'table', widths: [6, 47, 47], head: ['№', 'Сұрақ', 'Жауабы'], rows: items.map((x, i) => [[tx(i + 1)], [tx(x.q, `${path}.${i}.q`)], [tx(x.a, `${path}.${i}.a`)]]) });

export function materialBlocks(kind: string, d: Data, extra?: { variants?: ReturnType<typeof testVariants> }): Block[] {
  const items = (list: string[], path: string) => list.map((v, i) => tx(v, `${path}.${i}`));
  switch (kind) {
    case 'test': return testBlocks(d, extra!.variants!);
    case 'worksheet': return [
      { t: 'title', x: tx(d.title, 'title') }, { t: 'p', x: [tx('Аты-жөні: ______________________________   Топ: __________   Күні: __________')] },
      { t: 'table', widths: [100], rows: [[[tx('Есіңе түсір', undefined, true), tx(d.reminder, 'reminder')]]] },
      ...d.tasks.flatMap((task: Data, i: number): Block[] => [
        { t: 'h', x: tx(`${i + 1}. ${task.title}  (${task.level} деңгейі, ${task.points} балл)`) }, { t: 'p', x: [tx(task.text, `tasks.${i}.text`)] }, { t: 'lines', n: Math.min(8, Math.max(1, task.space)) }]),
      { t: 'break' }, { t: 'title', x: tx('Жауаптары (оқытушыға)') },
      { t: 'table', widths: [10, 90], head: ['№', 'Жауабы'], rows: d.tasks.map((task: Data, i: number) => [[tx(i + 1)], [tx(task.answer, `tasks.${i}.answer`)]]) }
    ];
    case 'rubric': return [
      { t: 'title', x: tx(d.title, 'title') },
      { t: 'table', widths: [20, 8, 26, 24, 22], head: ['Критерий', 'Балл', 'Толық орындалды', 'Жартылай орындалды', 'Орындалмады'], rows: d.rows.map((r: Data, i: number) => [[tx(r.criterion, `rows.${i}.criterion`, true)], [tx(r.points)], [tx(r.full, `rows.${i}.full`)], [tx(r.part, `rows.${i}.part`)], [tx(r.low, `rows.${i}.low`)]]) },
      { t: 'p', x: [tx(`Барлығы: ${d.rows.reduce((n: number, r: Data) => n + r.points, 0)} балл`, undefined, true)] },
      { t: 'h', x: tx('Өзара бағалауға қолдану') }, { t: 'p', x: [tx(d.advice, 'advice')] }
    ];
    case 'explain': return [
      { t: 'h', x: tx('Қарапайым түсіндірме') }, { t: 'p', x: [tx(d.simple, 'simple')] }, { t: 'h', x: tx('Өмірден ұқсату') }, { t: 'p', x: [tx(d.analogy, 'analogy')] },
      { t: 'h', x: tx('Тақтада түсіндіру реті') }, { t: 'ol', xs: items(d.steps, 'steps') }, { t: 'h', x: tx('Талданған мысал') }, { t: 'p', x: [tx(d.example, 'example')] },
      { t: 'h', x: tx('Жиі кездесетін қателер') }, { t: 'table', widths: [50, 50], head: ['Қате түсінік', 'Дұрысы'], rows: d.mistakes.map((x: Data, i: number) => [[tx(x.wrong, `mistakes.${i}.wrong`)], [tx(x.right, `mistakes.${i}.right`)]]) },
      { t: 'h', x: tx('Түсінгенін тексеретін сұрақтар') }, qa(d.questions, 'questions')
    ];
    case 'starter': return d.ideas.flatMap((x: Data, i: number): Block[] => [
      { t: 'h', x: tx(`${i + 1}. ${x.title}, ${x.minutes} минут`) }, { t: 'p', x: [tx('Керегі: ', undefined, true), tx(x.need, `ideas.${i}.need`)] },
      { t: 'ol', xs: items(x.steps, `ideas.${i}.steps`) }, { t: 'p', x: [tx('Тақырыппен байланысы: ', undefined, true), tx(x.result, `ideas.${i}.result`)] }]);
    case 'letter': return [{ t: 'h', x: tx(d.subject, 'subject') }, { t: 'p', x: [tx(d.text, 'text')] }, { t: 'h', x: tx('Мессенджерге қысқа нұсқасы') }, { t: 'p', x: [tx(d.short, 'short')] }];
    case 'adapt': return [
      { t: 'title', x: tx(d.title, 'title') }, ...d.paragraphs.map((v: string, i: number): Block => ({ t: 'p', x: [tx(v, `paragraphs.${i}`)] })),
      { t: 'h', x: tx('Сөздік') }, { t: 'table', widths: [30, 70], head: ['Сөз', 'Мағынасы'], rows: d.glossary.map((x: Data, i: number) => [[tx(x.term, `glossary.${i}.term`, true)], [tx(x.meaning, `glossary.${i}.meaning`)]]) },
      { t: 'h', x: tx('Мәтін бойынша сұрақтар') }, qa(d.questions, 'questions')
    ];
    default: return [];
  }
}

export function plainText(blocks: Block[]): string {
  const cell = (c: Cell) => c.map(x => x.v).join(' ');
  return blocks.map(block => {
    switch (block.t) {
      case 'title': case 'h': return '\n' + block.x.v;
      case 'sub': return (block.num ? block.num + '. ' : '') + block.x.v;
      case 'p': return block.x.map(x => x.v).join('');
      case 'ul': case 'ol': return block.xs.map((x, i) => (x.mark || (block.t === 'ol' ? i + 1 + '.' : '-')) + ' ' + x.v).join('\n');
      case 'table': return [block.head?.join('\t'), ...block.rows.map(row => row.map(cell).join('\t'))].filter(Boolean).join('\n');
      default: return '';
    }
  }).join('\n').trim();
}
