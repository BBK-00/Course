import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { theory, comingSoon } from '../scripts/python-theory-data.mjs';
import { stringLessons } from '../scripts/python-strings-lessons.mjs';
import { fullLessons, extras } from '../scripts/python-full-lessons.mjs';
import { parseIndex } from '../src/studio-pages.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const topics = parseIndex(read('../python/index.html'), 'python');
assert.deepEqual(topics.map(topic => topic.num), Array.from({ length: 24 }, (_, i) => i + 1));
assert(topics.every(topic => topic.open));
assert.deepEqual(topics.filter(topic => topic.fallback).map(topic => topic.num), theory.filter(lesson => !lesson.graded).map(lesson => lesson.n));
const shell = read('../assets/python-course-shell.js');
for (const [title] of comingSoon) assert(shell.includes("'" + title + "'") && read('../python/index.html').includes('<b>' + title + '</b>'), title);
for (const topic of topics) read('..' + topic.path + '.html');

const isWindows = process.platform === 'win32';

/* Беттегі әр мысал нақты Python-да орындалады, нәтижесі немесе қате түрі мәтіндегімен бірдей болуы керек */
const runner = `
import io, sys, json, contextlib
answers = []
for item in json.loads(sys.argv[1]):
    out, error = io.StringIO(), None
    sys.stdin = io.StringIO(item.get("input", ""))
    with contextlib.redirect_stdout(out):
        try: exec(item["code"], {})
        except Exception as problem: error = type(problem).__name__
    answers.append([out.getvalue(), error])
print(json.dumps(answers))`;
let checked = 0;
for (const [n, { html, examples }] of [...stringLessons, ...fullLessons, ...extras]) {
  assert(read('..' + topics[n - 1].path + '.html').includes(html), 'Rebuild theory page ' + n);
  const args = ['-c', runner, JSON.stringify(examples)];
  const run = spawnSync(isWindows ? 'py' : 'python3', isWindows ? ['-3', ...args] : args, { encoding: 'utf8', timeout: 20000, env: { ...process.env, PYTHONUTF8: '1' } });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  JSON.parse(run.stdout).forEach(([out, error], i) => {
    const example = examples[i], label = n + '-сабақ: ' + example.code;
    assert.equal(error, example.error || null, label);
    /* Қате хабарының мәтіні Python нұсқасына қарай өзгереді, сондықтан одан бұрынғы шығысы мен қате түрі тексеріледі */
    if (example.shown !== undefined) assert.equal((out.replace(/0x[0-9a-fA-F]+/g, '0x...') + (error ? error : '')).trimEnd(), example.shown.trimEnd().replace(/(^|\n)(\w+Error): .*$/, '$1$2'), label);
    if (example.out !== undefined) assert.equal(out.replace(/\n$/, ''), example.out, label);
    checked++;
  });
}
console.log('Python theory: 24 linked pages, ' + checked + ' examples run in real Python.');
