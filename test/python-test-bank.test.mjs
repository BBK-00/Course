import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { bankFile, loadQuestions } from '../scripts/build-python-test.mjs';

const lessons = loadQuestions();
assert.equal(Object.keys(lessons).length, 24);
const jobs = [];
for (const [number, lesson] of Object.entries(lessons)) {
  const file = readFileSync(new URL('../assets/python-test/' + number.padStart(2, '0') + '.json', import.meta.url), 'utf8');
  assert.equal(file, bankFile(lesson), number + ': node scripts/build-python-test.mjs іске қосу керек');
  for (const type of 'cet') assert(lesson.questions.some(q => q.type === type), number + ': ' + type + ' сұрағы жоқ');
  for (const q of lesson.questions) if (q.code) jobs.push({ ...q, number });
}

// Әр кодты нақты Python-да орындаймыз: дұрыс жауап нәтижеге тең, қате жауаптар тең емес.
const driver = `
import builtins, contextlib, io, json, sys, warnings
warnings.simplefilter('ignore')
def run(job):
    lines, out, steps = iter(job['input'].split('\\n')), io.StringIO(), [0]
    def trace(frame, event, arg):
        steps[0] += 1
        if steps[0] > 20000: raise RecursionError('endless loop')
        return trace
    try:
        code = compile(job['code'], 'question', 'exec')
        with contextlib.redirect_stdout(out):
            sys.settrace(trace)
            try: exec(code, {'__builtins__': builtins, 'input': lambda *a: next(lines)})
            finally: sys.settrace(None)
    except Exception as e: return [out.getvalue(), type(e).__name__]
    return [out.getvalue(), None]
print(json.dumps([run(j) for j in json.load(sys.stdin)]))`;
const win = process.platform === 'win32';
const result = spawnSync(win ? 'py' : 'python3', win ? ['-3', '-c', driver] : ['-c', driver], {
  input: JSON.stringify(jobs), encoding: 'utf8', timeout: 60000, maxBuffer: 1 << 26, env: { ...process.env, PYTHONUTF8: '1' }
});
assert.equal(result.status, 0, result.stderr || String(result.error));
const clean = text => text.trim().split('\n').map(line => line.trim()).join('\n');
JSON.parse(result.stdout).forEach(([out, error], i) => {
  const q = jobs[i], label = q.number + '-сабақ: ' + q.prompt + '\n' + q.code;
  if (q.output) {
    assert.equal(error, null, label);
    const shown = clean(out) || 'Ештеңе шықпайды';
    assert.equal(shown, clean(q.options[0]), label);
    q.options.slice(1).forEach(option => assert.notEqual(shown, clean(option), label));
  }
  const named = (q.options[0] + ' ' + q.reason).match(/\b[A-Z]\w+Error\b/);
  if (q.type === 'e' && named) assert.equal(error, named[0], label);
});
console.log('24 тест, ' + Object.values(lessons).reduce((n, l) => n + l.questions.length, 0) + ' сұрақ, ' + jobs.length + ' код тексерілді.');
