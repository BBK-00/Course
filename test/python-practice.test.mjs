import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseIndex } from '../src/studio-pages.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const bank = JSON.parse(read('../assets/python-practice-bank.json'));
const sheets = JSON.parse(read('../scripts/python-tasks.json'));
const topics = parseIndex(read('../python/index.html'), 'python');
assert.equal(topics.length, 24);
const jobs = [];
const expected = [];
function check(code, cases, label) {
  jobs.push([code, cases.map(([input]) => input)]);
  expected.push({ label, outputs: cases.map(([, out]) => out) });
}
for (const topic of topics) {
  const html = read('..' + topic.path + '.html');
  if (topic.num === 1) {
    assert(html.includes('id="mint-exam"'));
  } else {
    assert(html.includes('data-py-test="' + topic.num + '"'));
    assert(html.includes('mint-exam.js'));
  }
  const graded = [4, 7, 8, 9, 10, 12].includes(topic.num);
  assert.equal(html.includes('PyWork.mount'), graded);
  /* «Тапсырмалар» қойындысында барлық сабақта есептер парағы тұр, ескі өзіндік жаттығу жоқ */
  assert(sheets[topic.num], 'No task sheet for lesson ' + topic.num);
  assert(!html.includes('data-python-practice') && !html.includes('Өзіндік жаттығу'));
  if (!graded && topic.num !== 1) assert(html.includes('href="#summary"') && html.includes('data-join'));
  const lesson = bank[topic.num];
  assert(lesson.warm.length >= 2 && lesson.code.length >= 2);
  assert.equal(lesson.quiz.length, topic.num <= 2 ? 0 : 10);
  if (lesson.review) assert(lesson.code.length >= 5);
  if (lesson.rotation) {
    const { only, count, pool } = lesson.rotation;
    assert(pool.length > count && new Set(pool.map(item => JSON.stringify(item))).size === pool.length);
    assert.equal(count + (only ? 0 : lesson.warm.length + lesson.code.length), 15);
    assert.equal(only, topic.num <= 2);
  }
  if ([4, 7, 8, 9, 10, 12].includes(topic.num)) assert(!html.includes('data-practice-rotation'));
  for (const item of lesson.code) check(item.ref, item.cases, topic.num + ' ' + item.title);
  const items = [...lesson.warm, ...lesson.quiz, ...(lesson.rotation?.pool || [])];
  for (const item of new Map(items.map(value => [JSON.stringify(value), value])).values()) {
    assert(item.reason);
    if (item.opts) {
      assert(item.correct >= 0 && item.correct < item.opts.length);
      assert.equal(new Set(item.opts).size, item.opts.length);
    }
    else check(item.code, [[item.input || '', item.answer]], topic.num + ' quiz');
  }
}

/* Есептер парағы: деңгейлер A, B, C ретімен, есептер қайталанбайды, шешімдер нақты Python-да тексеріледі */
for (const [n, items] of Object.entries(sheets)) {
  const html = read('..' + topics.find(topic => topic.num === Number(n)).path + '.html');
  assert.equal(html.match(/class="pk-task"/g).length, items.length, 'Rebuild page ' + n);
  const levels = items.map(item => item.level).join('');
  assert(/^A+B+C+$/.test(levels), n + ': ' + levels);
  assert.equal(new Set(items.map(item => item.title)).size, items.length);
  assert(items.length >= 5 && items.length <= 20);
  /* Бірінші есептің ғана шығару жолы бар, қалғандарының шешімі бетке шықпайды */
  assert(items[0].solve.length && items.slice(1).every(item => !item.solve));
  assert.equal(html.match(/class="pk-solve"/g).length, 1);
  assert(html.match(/class="pk-ask"/g).length >= items.length, n + ': есепте не сұралғаны көрінбейді');
  for (const item of items) {
    assert(item.prompt && item.cases.length);
    if (item.cases.length > 1) assert(new Set(item.cases.map(([, out]) => out)).size > 1, item.title);
    check(item.ref, item.cases, n + ' ' + item.level + ' ' + item.title);
  }
}

const worker = read('../assets/python-practice-worker.js');
const source = worker.slice(worker.indexOf('import builtins'), worker.indexOf('_job ='));
const driver = source + '\nimport sys\nprint(json.dumps([check_code(code, cases) for code, cases in json.load(sys.stdin)], ensure_ascii=False))';
const win = process.platform === 'win32';
const result = spawnSync(win ? 'py' : 'python3', win ? ['-3', '-c', driver] : ['-c', driver], {
  input: JSON.stringify(jobs), encoding: 'utf8', timeout: 10000,
  env: { ...process.env, PYTHONUTF8: '1' }
});
assert.equal(result.status, 0, result.stderr || String(result.error));
const rows = JSON.parse(result.stdout);
rows.forEach((results, index) => {
  assert.deepEqual(results.map(r => r.out?.trim()), expected[index].outputs.map(out => out.trim()), expected[index].label);
});
console.log('24 self-tests, 6 graded lesson pages and ' + jobs.length + ' reference programs / written outputs verified.');
