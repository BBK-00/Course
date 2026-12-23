// scripts/python-test-questions.txt → assets/python-test/NN.json
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const source = new URL('./python-test-questions.txt', import.meta.url);
const target = new URL('../assets/python-test/', import.meta.url);
// Қайталау сабақтары: әр сабақтан код — 2, теория — 1, қате табу — 2 сұрақ
const reviews = { 11: [7, 8, 9, 10], 16: [12, 13, 14, 15] };
const take = { c: 2, t: 1, e: 2 };

export function parseQuestions(text) {
  const lessons = {};
  let lesson = null;
  text.split(/\r?\n/).forEach((line, index) => {
    const where = 'python-test-questions.txt:' + (index + 1);
    const head = line.match(/^## (\d+) (10|15|20)$/);
    if (head) { lesson = lessons[head[1]] = { count: Number(head[2]), questions: [] }; return; }
    if (!line || line.startsWith('#')) return;
    const parts = line.split('|').map(part => part.replaceAll('\\n', '\n'));
    if (parts[0] === 'c' && parts.length === 7) parts.splice(1, 0, '');
    if (!lesson || parts.length !== 8 || !'cet'.includes(parts[0])) throw Error(where + ': жолдың пішімі қате');
    const [type, prompt, body, ...rest] = parts;
    const [code, input = ''] = body.split('<<');
    const options = rest.slice(0, 4), reason = rest[4];
    if (options.some(o => !o) || new Set(options).size !== 4) throw Error(where + ': төрт түрлі жауап керек');
    if (!reason) throw Error(where + ': түсіндірме жоқ');
    lesson.questions.push({ type, prompt: prompt || 'Экранға не шығады?', code, input, options, reason, output: type === 'c' && !prompt });
  });
  for (const [number, sources] of Object.entries(reviews)) {
    for (const from of sources) for (const [type, n] of Object.entries(take)) {
      const list = lessons[from].questions.filter(q => q.type === type);
      for (let i = 0; i < n; i++) lessons[number].questions.push(list[Math.floor((i + .5) * list.length / n)]);
    }
  }
  for (const [number, { count, questions }] of Object.entries(lessons)) {
    if (questions.length < count * 1.4) throw Error(number + '-сабақ: ' + count + ' сұрақтық тестке қор аз (' + questions.length + ')');
    if (new Set(questions.map(q => JSON.stringify([q.prompt, q.code, q.input]))).size !== questions.length) throw Error(number + '-сабақ: қайталанған сұрақ бар');
  }
  return lessons;
}
export const loadQuestions = () => parseQuestions(readFileSync(source, 'utf8'));

export function bankFile({ count, questions }) {
  const items = questions.map(({ output, ...q }) => q);
  const version = createHash('sha1').update(JSON.stringify([count, items])).digest('hex').slice(0, 8);
  return JSON.stringify({ version, count, questions: items });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync(target, { recursive: true });
  for (const [number, lesson] of Object.entries(loadQuestions())) {
    writeFileSync(new URL(number.padStart(2, '0') + '.json', target), bankFile(lesson));
    console.log(number + '-сабақ: қорда ' + lesson.questions.length + ', тестте ' + lesson.count);
  }
}
