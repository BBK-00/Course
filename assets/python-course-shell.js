(function () {
  if (document.body.classList.contains('mint-lesson')) return;
  document.body.classList.add('mint-python-page');
  if (!document.body.classList.contains('v6')) document.body.classList.add('mint-python-legacy');
})();

(function () {
  const groups = [
  [
    "Негіздер",
    [
      [
        1,
        "IDE-мен танысу. Тіл алфавиті және синтаксисі",
        "/python/01-ide-sintaksis"
      ],
      [
        2,
        "Айнымалылар және деректердің типтері",
        "/python/02-ainymalilar-tipter"
      ],
      [
        3,
        "Санды енгізу және шығару",
        "/python/03-engizu-shygaru"
      ],
      [
        4,
        "Арифметикалық операторлар және типтерді түрлендіру",
        "/python/04-arifmetika"
      ],
      [
        5,
        "Салыстыру және логикалық амалдар",
        "/python/05-salystyru-logika"
      ],
      [
        6,
        "Сызықтық алгоритмді программалау",
        "/python/06-syzyqtyq-algoritm"
      ]
    ]
  ],
  [
    "Тармақталу",
    [
      [
        7,
        "Тармақталған алгоритмдер. if шарты операторы",
        "/python/07-if-operatory"
      ],
      [
        8,
        "Толық тармақталу: if–else және elif",
        "/python/08-if-else-elif"
      ],
      [
        9,
        "Құрамды шарттарды программалау",
        "/python/09-kuramdy-shart"
      ],
      [
        10,
        "Кірістірілген шарттарды программалау",
        "/python/10-kiristirilgen-shart"
      ],
      [
        11,
        "II бөлім бойынша практикалық жұмыс",
        "/python/11-tarmaqtalu-praktika"
      ]
    ]
  ],
  [
    "Циклдер",
    [
      [
        12,
        "for циклі және range() функциясы",
        "/python/12-for-range"
      ],
      [
        13,
        "while циклі",
        "/python/13-while-cikli"
      ],
      [
        14,
        "break және continue арқылы циклді басқару",
        "/python/14-break-continue"
      ],
      [
        15,
        "Кірістірілген циклдерді ұйымдастыру",
        "/python/15-kiristirilgen-ciklder"
      ],
      [
        16,
        "III бөлім бойынша практикалық жұмыс",
        "/python/16-ciklder-praktika"
      ]
    ]
  ],
  [
    "Жолдар",
    [
      [
        17,
        "Жолдармен жұмыс жасау",
        "/python/17-joldar"
      ],
      [
        18,
        "Жолдық әдістер: іздеу және ауыстыру",
        "/python/18-joldy-izdeu-auystyru"
      ],
      [
        19,
        "Жолдарды бөлу, біріктіру және пішімдеу",
        "/python/19-bolu-biriktiru-pishim"
      ]
    ]
  ],
  [
    "Массивтер",
    [
      [
        20,
        "Бір өлшемді массив",
        "/python/20-bir-olshemdi-massiv"
      ],
      [
        21,
        "Тізім әдістері және тізімдер генераторы",
        "/python/21-tizim-adisteri"
      ],
      [
        22,
        "Массивте элементті іздеу және орындарын ауыстыру",
        "/python/22-massiv-izdeu-auystyru"
      ],
      [
        23,
        "Екі өлшемді массив",
        "/python/23-eki-olshemdi-massiv"
      ],
      [
        24,
        "Екі өлшемді массивтің негізгі параметрлері",
        "/python/24-massiv-parametrleri"
      ]
    ]
  ]
];

  const first = document.querySelector('.mint-lesson-shell');
  let layout = first || document.querySelector('.v6-app');
  let content = first?.querySelector('.mint-lesson-main') || document.querySelector('.v6-main');
  if (!layout) {
    const header = document.querySelector('.pl-top');
    const main = document.querySelector('.pl-wrap');
    if (!header || !main) return;
    layout = document.createElement('div');
    content = document.createElement('div');
    header.before(layout);
    layout.append(content);
    content.append(header, main);
  }
  layout.classList.add('python-course-layout');
  content.classList.add('python-course-content');
  const rail = document.createElement('aside');
  rail.id = 'mint-topics';
  rail.className = 'mint-rail';
  rail.setAttribute('aria-label', 'Курс тақырыптары');
  rail.innerHTML = '<a class="mint-back" href="/#subjects">← Барлық курстар</a><div class="mint-python-brand"><img src="/assets/learning-art/python.webp" alt=""><div><strong>Python</strong><small>24 сабақ</small></div></div>';
  const current = location.pathname.replace(/\.html$/, '');
  for (const [heading, lessons] of groups) {
    const group = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = heading;
    const arrow = document.createElement('span');
    arrow.textContent = '⌄';
    summary.append(arrow);
    group.append(summary);
    group.open = lessons.some(([, , path]) => path === current);
    for (const [number, title, path] of lessons) {
      const link = document.createElement('a');
      link.href = path;
      const num = document.createElement('span');
      num.textContent = String(number).padStart(2, '0');
      link.append(num, title);
      if (path === current) link.setAttribute('aria-current', 'page');
      group.append(link);
    }
    rail.append(group);
  }
  /* Студияда өзгертілген атаулар мен жарияланған жаңа сабақтар тізімге де шығады.
     Сұраныс сәтсіз болса, жоғарыдағы тізім сол күйінде қалады. */
  fetch('/api/pub/lessons').then(r => r.json()).then(data => {
    if (!data?.ok) return;
    const own = row => row.subject === 'python';
    for (const { num, title } of (data.meta || []).filter(own)) {
      const link = [...rail.querySelectorAll('details a')].find(a => Number(a.firstChild.textContent) === num);
      if (link && title) link.lastChild.textContent = title;
    }
    const extra = data.lessons.filter(own);
    if (!extra.length) return;
    const group = document.createElement('details');
    const summary = document.createElement('summary');
    const arrow = document.createElement('span');
    arrow.textContent = '⌄';
    summary.append('Қосымша сабақтар', arrow);
    group.append(summary);
    for (const lesson of extra) {
      const link = document.createElement('a');
      const mark = document.createElement('span');
      mark.textContent = '+';
      link.href = lesson.href;
      link.append(mark, lesson.title);
      group.append(link);
    }
    soon.before(group);
  }).catch(() => {});
  /* Тізімі scripts/python-theory-data.mjs ішіндегі comingSoon-мен бірдей (test/python-theory.test.mjs тексереді) */
  const soon = document.createElement('details');
  soon.className = 'mint-rail-soon';
  soon.innerHTML = '<summary>Жуырда ашылады<span>⌄</span></summary>';
  for (const title of ['Жолдарды бекіту', 'Массивтерді бекіту', 'Сұрыптау және екіге бөліп іздеу', 'Функциялар', 'Кортеж, жиын және сөздік', 'Модульдер және қателерді өңдеу', 'Файлдармен жұмыс', 'Рекурсия', 'Қорытынды жоба']) {
    const item = document.createElement('p');
    item.textContent = title;
    soon.append(item);
  }
  rail.append(soon);
  layout.insertBefore(rail, content);
  /* Кең экранда тақырыптар тізімі сол жақта тұрақты тұрады, батырма керек емес.
     Тар экранда тізім жабық, сабақтың үстіндегі «Тақырыптар» батырмасымен ашылады. */
  let toolbar = content.querySelector('.mint-lesson-toolbar');
  if (!toolbar) {
    toolbar = document.createElement('div');
    toolbar.className = 'mint-lesson-toolbar';
    toolbar.innerHTML = '<a href="/#subjects">← Барлық курстар</a>';
  }
  layout.prepend(toolbar);
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'mint-topics-open';
  toggle.className = 'mint-topic-button';
  toggle.setAttribute('aria-controls', rail.id);
  toolbar.append(toggle);
  const wide = matchMedia('(min-width:1024px)');
  function setOpen(open) {
    layout.classList.toggle('mint-rail-expanded', wide.matches);
    rail.hidden = !wide.matches && !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '× Жабу' : '☰ Тақырыптар';
  }
  toggle.addEventListener('click', () => setOpen(rail.hidden));
  wide.addEventListener('change', () => setOpen(false));
  setOpen(false);
  const active = rail.querySelector('[aria-current]');
  if (active && wide.matches) {
    const below = active.getBoundingClientRect().bottom - rail.getBoundingClientRect().bottom;
    if (below > 0) rail.scrollTop += below + 80;
  }
})();
