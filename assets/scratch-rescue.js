import { groups, steps as LESSON, questions as QUESTIONS } from './scratch-rescue-content.js?v=2';
import { assess } from './scratch-rescue-grade.js';

const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state = {index:0, complete:new Set(), quiz:null, project:null};
const content = document.querySelector('#step-content');
const lessonPane = content.parentElement;


function resultScore(value, max) { return value == null ? `— / ${max}` : `${value} / ${max}`; }
function renderNavigation() {
  document.querySelector('#lesson-rail').innerHTML = groups.map((group, groupIndex) => `<div class="nav-group"><p>${group.name} <span>${group.time} мин</span></p>${LESSON.map((step, index) => step.group === groupIndex ? `<button type="button" data-step="${index}" ${index === state.index ? 'aria-current="step"' : ''}><span class="nav-num">${state.complete.has(index) ? '✓' : String(index+1).padStart(2,'0')}</span>${step.title}</button>` : '').join('')}</div>`).join('');
  document.querySelector('#step-tabs').innerHTML = LESSON.map((step,index) => `<button type="button" data-step="${index}" title="${step.title}" aria-label="${index+1}. ${step.title}" ${index === state.index ? 'aria-current="step"' : ''} class="${state.complete.has(index)?'done':''}">${index+1}</button>`).join('');
  document.querySelector('#step-count').textContent = `${state.complete.size} / ${LESSON.length} қадам`;
}

function renderQuiz() {
  return `<form id="quiz">${QUESTIONS.map((item, index) => `<fieldset><legend>${index+1}. ${item.q}</legend>${item.opts.map((option, key) => `<label><input type="radio" name="q${index}" value="${key}" required ${state.quiz?.answers[index] === key ? 'checked' : ''}>${option}</label>`).join('')}<p class="quiz-note" data-answer="${index}" aria-live="polite">${state.quiz ? `${state.quiz.answers[index] === item.answer ? '✓ Дұрыс.' : '× Қате.'} ${item.why}` : ''}</p></fieldset>`).join('')}<button class="primary" type="submit">Жауаптарды тексеру</button><output id="quiz-result" aria-live="polite">${state.quiz ? `${state.quiz.points} / 20 балл` : ''}</output></form>`;
}

function renderUpload() {
  return `<div class="scoreband"><div>Жоба<strong>${resultScore(state.project?.points, 80)}</strong></div><div>Тест<strong>${resultScore(state.quiz?.points, 20)}</strong></div><div>Жалпы<strong>${resultScore(state.project || state.quiz ? (state.project?.points || 0) + (state.quiz?.points || 0) : null, 100)}</strong></div></div>
    <form id="upload-form"><label class="file-label" for="project-file">Scratch жобасын таңда (.sb3)</label><input type="file" id="project-file" accept=".sb3,application/zip" required><button class="primary" type="submit">Жобаны тексеру</button></form>
    <p class="message" id="upload-message" role="status">${state.project ? `${escapeHtml(state.project.name)} · ${state.project.points} / 80 балл` : 'Файл осы браузерде өңделеді.'}</p>
    <p class="muted small">Жоба браузерде талданады. Баға осы сабақтағы блок құрылымына сай есептеледі. Жинаған балды файл түрінде оқытушыға жіберуге болады.</p>
    ${state.project ? `<table><thead><tr><th>Критерий</th><th>Балл</th></tr></thead><tbody>${state.project.rows.map(row => `<tr><td>${row.title}${row.points ? '' : `<small>${row.hint}</small>`}</td><td class="points">${row.points} / ${row.max}</td></tr>`).join('')}</tbody></table><p><button class="secondary" type="button" id="save-result">Нәтиже есебін сақтау</button></p>` : ''}`;
}

function show(index, focus = true, updateHash = true) {
  state.index = Math.min(LESSON.length - 1, Math.max(0, index));
  if (updateHash) try { history.replaceState(null, '', `#qadam-${state.index+1}`); } catch {}
  const step = LESSON[state.index];
  content.innerHTML = `<p class="breadcrumb">${groups[step.group].name} <span>· Қадам ${state.index+1} / ${LESSON.length}</span></p><h2 id="step-title" tabindex="-1">${step.title}</h2><p class="intro">${step.intro}</p>
    ${step.list ? `<ol class="instructions">${step.list.map(line=>`<li>${line}</li>`).join('')}</ol>` : ''}
    ${step.assets ? `<div class="asset-grid" aria-label="Жеке жүктелетін суреттер">${step.assets.map(item => `<a href="${item.src}" download class="asset"><img src="${item.src}" alt=""><span><small>${item.type}</small><strong>${item.name}</strong><span class="asset-download">Жүктеу ↓</span></span></a>`).join('')}</div>` : ''}
    ${step.shots ? `<div class="shots">${step.shots.map(item=>`<figure><a href="${item.src}" target="_blank" rel="noopener" aria-label="Скриншотты үлкейту: ${item.caption}"><img src="${item.src}" alt="${item.caption}"></a><figcaption>${item.caption}</figcaption></figure>`).join('')}</div>` : ''}
    ${step.check ? `<aside class="check"><strong>Тексеріп көр</strong><p>${step.check}</p></aside>` : ''}${step.quiz ? renderQuiz() : ''}${step.upload ? renderUpload() : ''}
    <nav class="step-actions" aria-label="Қадамдар"><button class="secondary" type="button" data-step="${state.index-1}" ${state.index === 0 ? 'disabled' : ''}>← Алдыңғы</button>
    ${state.index < LESSON.length-1 ? `<button class="primary" type="button" id="advance">Келесі қадам →</button>` : '<button type="button" class="secondary" data-step="0">Басына оралу</button>'}</nav>`;
  renderNavigation();
  if (focus) {
    lessonPane.scrollTop = 0;
    document.querySelector('#step-title').focus({preventScroll:true});
  }
}

// Only read project.json from the archive, with size limits before and during inflation.
async function readProject(file) {
  const maxJson = 2 * 1024 * 1024;
  if (!/\.sb3$/i.test(file.name)) throw new Error('Файлды Scratch-та .sb3 пішімінде сақта.');
  if (file.size > 20 * 1024 * 1024) throw new Error('Файл көлемі 20 МБ-тан аспауы керек.');
  let zip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer()); } catch { throw new Error('Файл ашылмады. Scratch-та қайта сақтап көр.'); }
  const entry = zip.file('project.json');
  if (!entry || entry.unsafeOriginalName !== 'project.json') throw new Error('Бұл файлда Scratch жобасының project.json дерегі жоқ.');
  const raw = await new Promise((resolve, reject) => {
    const output = [];
    let length = 0;
    const stream = entry.internalStream('uint8array');
    stream.on('data', chunk => {
      length += chunk.length;
      if (length > maxJson) {
        stream.pause();
        reject(new Error('Блок деректері 2 МБ-тан асып кетті.'));
      } else {
        output.push(chunk);
      }
    });
    stream.on('error', () => reject(new Error('Жобаның блок деректері оқылмады.')));
    stream.on('end', () => resolve(output));
    stream.resume();
  });
  try {
    const project = JSON.parse(await new Blob(raw).text());
    const assets = new Set(Object.values(zip.files).filter(item => !item.dir && item.unsafeOriginalName === item.name).map(item => item.name));
    return { project, assets };
  } catch { throw new Error('Жобаның блок деректері жарамсыз.'); }
}

document.addEventListener('click', event => {
  const control = event.target.closest('button');
  if (!control) return;
  if (control.dataset.step !== undefined) show(Number(control.dataset.step));
  if (control.id === 'advance') {
    if (!LESSON[state.index].quiz || state.quiz) state.complete.add(state.index);
    show(state.index + 1);
  }
  if (control.id === 'save-result' && state.project) {
    const rows = state.project.rows.map(row => `${row.part} | ${row.title} | ${row.points}/${row.max}`);
    const body = ['Құтқару жүгі — бағалау есебі', `Файл: ${state.project.name}`, `Жоба: ${state.project.points}/80`,
      `Тест: ${state.quiz?.points ?? 'тапсырылмаған'}/20`, state.quiz ? `Жалпы: ${state.project.points + state.quiz.points}/100` : '', '', ...rows].filter(Boolean).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff'+body],{type:'text/plain;charset=utf-8'}));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'Құтқару жүгі — бағалау есебі.txt';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url),500);
  }
});

document.addEventListener('submit', async event => {
  if (event.target.id === 'quiz') {
    event.preventDefault();
    const data = new FormData(event.target);
    const answers = QUESTIONS.map((_, index) => Number(data.get(`q${index}`)));
    state.quiz = {answers, points:QUESTIONS.filter((item, i) => item.answer === answers[i]).length * 4};
    state.complete.add(state.index);
    QUESTIONS.forEach((item, i) => {
      const message = document.querySelector(`[data-answer="${i}"]`);
      message.textContent = `${answers[i] === item.answer ? '✓ Дұрыс.' : '× Қате.'} ${item.why}`;
    });
    document.querySelector('#quiz-result').textContent = `${state.quiz.points} / 20 балл`;
    renderNavigation();
  }
  if (event.target.id === 'upload-form') {
    event.preventDefault();
    const form = event.target;
    const status = document.querySelector('#upload-message');
    const file = form.querySelector('#project-file').files[0];
    if (!file) return;
    const submit = form.querySelector('button');
    submit.disabled = true;
    status.textContent = 'Жоба тексеріліп жатыр…';
    const step = state.index;
    try {
      const {project, assets} = await readProject(file);
      state.project = {...assess(project, assets), name:file.name};
      state.complete.add(step);
      if (state.index === step && form.isConnected) {
        show(step, false);
        document.querySelector('#upload-message').setAttribute('tabindex','-1');
        document.querySelector('#upload-message').focus();
      } else {
        renderNavigation();
      }
    } catch (error) {
      status.textContent = error.message || 'Жобаны тексеру кезінде қате шықты.';
      submit.disabled = false;
    }
  }
});

const initial = Number(location.hash.match(/^#qadam-(\d+)$/)?.[1] || 1) - 1;
show(initial, false, false);
