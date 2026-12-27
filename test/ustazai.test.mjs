import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../src/index.js';
import { sign } from '../src/auth.js';
import { memoryD1 } from './d1-memory.mjs';
import { fitMinutes, normalSlide, ustazaiTask, wordList } from '../src/ustazai-ai.js';
import { isUstazaiFile } from '../src/ustazai-api.js';

const origin = 'https://classroom.test';
const DB = memoryD1();
test.after(() => DB.sqlite.close());
const env = { DB, TEACHER_PASSWORD: 'local-test', GEMINI_API_KEY: 'fake-server-key', ASSETS: { fetch: async () => new Response('export const app = 1;', { headers: { 'Content-Type': 'text/javascript' } }) } };

const lesson = {
  goal: 'for циклімен тізімді өңдеу', outcomes: ['Циклді жазады', 'range() қолданады', 'Нәтижені болжайды'], criteria: ['Цикл дұрыс', 'range дұрыс', 'Болжам дұрыс'],
  terms: [{ term: 'цикл', meaning: 'қайталау' }, { term: 'range', meaning: 'сандар тізбегі' }, { term: 'итерация', meaning: 'бір айналым' }, { term: 'айнымалы', meaning: 'мән сақтайды' }],
  equipment: 'Компьютер, проектор',
  stages: ['Ұйымдастыру', 'Еске түсіру', 'Жаңа сабақ', 'Практика', 'Қорытынды'].map((name, i) => ({ name, minutes: [2, 5, 15, 15, 3][i], teacher: ['Сұрақ қояды', 'Мысал көрсетеді'], students: ['Жауап береді', 'Жазады'], assessment: 'Ауызша', resources: 'Слайд' })),
  tasks: [1, 2, 3].map(n => ({ title: 'Тапсырма ' + n, level: 'Орта', text: 'Мәтін ' + n, answer: 'Жауап ' + n, descriptors: [{ text: 'Қадам', points: 5 }, { text: 'Қадам 2', points: 5 }] })),
  support: 'Үлгі береді', challenge: 'Қосымша есеп', homework: '3 есеп', reflection: ['Не түсіндің?', 'Не қиын?', 'Қайда қолданасың?']
};

async function call(path, body, { token, cookie } = {}) {
  const response = await worker.fetch(new Request(origin + '/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body)
  }), env, {});
  return { response, ...(await response.json().catch(() => ({}))) };
}
const file = (path, cookie) => worker.fetch(new Request(origin + path, { headers: cookie ? { Cookie: cookie } : {} }), env, {});

test('AI helper is closed to visitors and open with the teacher token', async t => {
  const token = await sign(env, { r: 't' }, 600);
  let sent = 0;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(new URL(url).host, 'generativelanguage.googleapis.com');
    const input = JSON.parse(init.body);
    assert.equal(JSON.stringify(input.generationConfig.responseSchema).includes('minItems'), false);
    assert.match(input.contents[0].parts[0].text, /Python for/);
    sent++;
    /* Бірінші жауап кезеңдердің минутын қате қосады: сервер оны сабақ ұзақтығына келтіреді. */
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(lesson) }] } }] });
  });

  assert.equal((await call('teacher/ustazai', { kind: 'lesson', topic: 'Python for', duration: 45 })).response.status, 401);
  assert.equal((await call('account/ustazai', { kind: 'quiz', topic: 'Python for' })).response.status, 404);
  assert.equal((await file('/tools/ustazai/app/App-1.js')).status, 403);
  assert.equal((await file('/tools/ustazai/%61pp/App-1.js')).status, 403);
  assert.equal((await file('/tools//ustazai/app/App-1.js')).status, 403);

  const pass = await call('teacher/ustazai/pass', {}, { token });
  assert.equal(pass.response.status, 200);
  const header = pass.response.headers.get('Set-Cookie');
  assert.match(header, /HttpOnly/); assert.match(header, /Path=\/tools\/ustazai\//); assert.match(header, /Secure/);
  const cookie = header.split(';')[0];
  const opened = await file('/tools/ustazai/app/App-1.js', cookie);
  assert.equal(opened.status, 200);
  assert.match(opened.headers.get('Cache-Control'), /private/);
  assert.equal((await file('/tools/ustazai/app/App-1.js', 'ustaz_pass=forged.value')).status, 403);
  const learnerToken = await sign(env, { r: 'l' }, 600);
  assert.equal((await file('/tools/ustazai/app/App-1.js', 'ustaz_pass=' + learnerToken)).status, 403);

  assert.equal((await call('teacher/ustazai', { kind: 'lesson', topic: '', duration: 45 }, { token })).response.status, 400);
  assert.equal((await call('teacher/ustazai', { kind: 'unknown', topic: 'x' }, { token })).response.status, 400);
  assert.equal((await call('teacher/ustazai', { kind: 'lesson', topic: 'x', duration: 500 }, { token })).response.status, 400);
  assert.equal(sent, 0);

  const made = await call('teacher/ustazai', { kind: 'lesson', topic: 'Python for', duration: 45, lang: 'kz' }, { token });
  assert.equal(made.response.status, 200);
  assert.equal(made.data.stages.reduce((sum, s) => sum + s.minutes, 0), 45);
  assert.equal(sent, 1);
});

test('task builder: languages, revision and limits', () => {
  const ru = ustazaiTask({ kind: 'presentation', topic: 'Вода', count: 10, lang: 'ru' });
  assert.match(ru.prompt, /Russian/); assert.match(ru.prompt, /exactly 10 slides/);
  const revise = ustazaiTask({ kind: 'test', topic: 'Су', count: 10, change: 'жеңілдет', current: { title: 'A', questions: [] } });
  assert.match(revise.prompt, /already has this version/); assert.match(revise.prompt, /жеңілдет/);
  assert.equal(ustazaiTask({ kind: 'test', topic: 'Су', change: 'x', current: { big: 'a'.repeat(70000) } }), null);
  assert.equal(ustazaiTask({ kind: 'questions', material: '' }), null);
  assert.equal(ustazaiTask({ kind: 'letter', material: '' }), null);
  assert.ok(ustazaiTask({ kind: 'letter', material: 'Жиналыс сенбіде' }));
  assert.ok(ustazaiTask({ kind: 'adapt', material: 'Мәтін' }));
  for (const kind of ['worksheet', 'rubric', 'explain', 'starter', 'cards', 'crossword', 'jeopardy', 'quiz']) assert.ok(ustazaiTask({ kind, topic: 'Су' }), kind);
});

test('lesson minutes add up to the lesson length', () => {
  const stages = [3, 10, 20, 20, 5].map(minutes => ({ minutes }));
  for (const total of [20, 45, 80, 90, 180]) {
    const fitted = fitMinutes(stages, total);
    assert.equal(fitted.reduce((s, x) => s + x.minutes, 0), total);
    assert.ok(fitted.every(x => x.minutes >= 1));
  }
});

test('slides fall back to a layout that has content', () => {
  assert.equal(normalSlide({ layout: 'quiz', title: 'T', text: 'Q', options: ['a', 'b'], answer: 0, items: [{ head: 'A' }] }).layout, 'points');
  assert.equal(normalSlide({ layout: 'quiz', title: 'T', text: 'Q', options: ['a', 'b', 'c', 'd'], answer: 2 }).layout, 'quiz');
  assert.equal(normalSlide({ layout: 'compare', title: 'T', columns: [{ title: 'A', points: ['x'] }] }).layout, 'points');
  assert.equal(normalSlide({ layout: 'table', title: 'T' }), null);
  assert.deepEqual(normalSlide({ layout: 'table', title: 'T', rows: [{ cells: ['a', 'b', 'c'] }, { cells: ['d', 'e'] }] }).rows[1], ['d', 'e', '']);
  assert.equal(normalSlide({ layout: 'nope', title: 'T' }), null);
});

test('word games keep single words only', () => {
  const words = wordList([{ word: 'диск' }, { word: 'Диск' }, { word: 'қатты диск' }, { word: 'ок' }, { word: 'монитор!' }, { word: 'ми-ми' }], 'word', 3, 12);
  assert.deepEqual(words.map(w => w.word), ['ДИСК', 'МОНИТОР']);
  assert.equal(isUstazaiFile('/tools/ustazai/APP/x.js'), true);
  assert.equal(isUstazaiFile('/tools/ustazai/assets/x.js'), false);
});
