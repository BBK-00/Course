/* Сабақ ашық емес кездегі бірінші бет: жаңа сабақ, үй жұмысы, соңғы сабақтар және күнтізбе. */
window.TeacherHome = function ({ h, btn, api, topicName, dateText, openLesson, openHomework, go, groups, onHomework }) {
  const MONTHS = ['Қаңтар', 'Ақпан', 'Наурыз', 'Сәуір', 'Мамыр', 'Маусым', 'Шілде', 'Тамыз', 'Қыркүйек', 'Қазан', 'Қараша', 'Желтоқсан'];
  const DAYS = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'];
  const dayKey = d => d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
  const lessonDay = s => dayKey(new Date(s.created_at * 1000));
  const today = new Date();
  let sessions = null, total = 0, homework = null, failed = false, picked = '', month = new Date(today.getFullYear(), today.getMonth(), 1), asked = 0;
  const work = h('section', { class: 'card home-list' }), lessons = h('section', { class: 'card home-list' }), calendar = h('section', { class: 'card home-cal' }), stats = h('div', { class: 'home-stats' });

  const empty = text => h('p', { class: 'home-empty', text });
  const wait = () => empty(failed ? 'Деректер жүктелмеді. Бетті жаңартып көріңіз.' : 'Жүктелуде…');
  const row = (title, sub, end, click) => h('li', {}, h('button', { type: 'button', on: { click } }, [h('span', {}, [h('b', { text: title }), h('small', { text: sub })]), end ? h('em', { text: end }) : '']));
  const link = (text, route) => h('button', { type: 'button', class: 'home-link', text, on: { click: () => go(route) } });

  function paintWork() {
    const rows = (homework || []).filter(r => r.teacher_score === null);
    work.replaceChildren(h('h2', { text: 'Тексерілмеген үй жұмысы' }),
      !homework ? wait() : rows.length ? h('ul', {}, rows.slice(0, 4).map(r => row(r.name, r.group + ', ' + topicName(r.topic), r.score === null ? '' : r.score + ' / 25', () => openHomework(r)))) : empty('Барлық жұмыс тексерілген.'),
      link('Барлық үй жұмысы', 'homework'));
  }
  function paintLessons() {
    const day = picked && (sessions || []).filter(s => lessonDay(s) === picked);
    const rows = day || (sessions || []).slice(0, 4);
    lessons.replaceChildren(h('h2', { text: day ? Number(picked.split('-')[2]) + ' ' + MONTHS[picked.split('-')[1]].toLocaleLowerCase('kk') : 'Соңғы сабақтар' }),
      !sessions ? wait() : rows.length ? h('ul', {}, rows.map(s => row(topicName(s.topic), (s.gname || 'Топсыз') + ', ' + dateText(s.created_at), s.total ? s.att + ' / ' + s.total : '', () => openLesson(s.id)))) : empty('Өткен сабақтар осы жерде тұрады.'),
      day ? h('button', { type: 'button', class: 'home-link', text: 'Соңғы сабақтарға оралу', on: { click: () => { picked = ''; paintLessons(); paintCalendar(); } } }) : link('Сабақ архиві', 'archive'));
  }
  function paintCalendar() {
    const busy = new Map();
    for (const s of sessions || []) busy.set(lessonDay(s), (busy.get(lessonDay(s)) || 0) + 1);
    const y = month.getFullYear(), m = month.getMonth(), cells = [];
    for (let i = 0; i < (month.getDay() + 6) % 7; i++) cells.push(h('span'));
    for (let n = 1; n <= new Date(y, m + 1, 0).getDate(); n++) {
      const key = y + '-' + m + '-' + n, count = busy.get(key), cls = (key === dayKey(today) ? 'today' : '') + (count ? ' busy' : '') + (key === picked ? ' on' : '');
      cells.push(count ? h('button', { type: 'button', class: cls, text: String(n), title: count + ' сабақ', 'aria-label': n + ' ' + MONTHS[m] + ', ' + count + ' сабақ', 'aria-pressed': String(key === picked), on: { click: () => { picked = key === picked ? '' : key; paintLessons(); paintCalendar(); } } }) : h('span', { class: cls, text: String(n) }));
    }
    const step = (text, label, by) => h('button', { type: 'button', class: 'home-step', text, 'aria-label': label, on: { click: () => { month = new Date(y, m + by, 1); paintCalendar(); } } });
    calendar.replaceChildren(h('div', { class: 'home-cal-head' }, [h('h2', { text: MONTHS[m] + ' ' + y }), step('‹', 'Алдыңғы ай', -1), step('›', 'Келесі ай', 1)]),
      h('div', { class: 'home-days' }, [...DAYS.map(d => h('small', { text: d })), ...cells]));
  }
  function paintStats() {
    const list = groups(), people = list.reduce((n, g) => n + g.students.filter(s => s.active !== false).length, 0), left = (homework || []).filter(r => r.teacher_score === null).length;
    const tile = (n, text, route) => h('button', { type: 'button', class: 'card home-stat', on: { click: () => go(route) } }, [h('b', { text: String(n) }), h('span', { text })]);
    stats.replaceChildren(tile(list.length, 'топ', 'roster'), tile(people, 'студент', 'roster'), tile(sessions ? total : '–', 'өткен сабақ', 'archive'), tile(homework ? left : '–', 'тексерілмеген жұмыс', 'homework'));
  }
  const paint = () => { paintWork(); paintLessons(); paintCalendar(); paintStats(); };

  async function refresh() {
    const ticket = ++asked, [s, w] = await Promise.all([api('sessions'), api('homework')]);
    if (ticket !== asked) return;
    failed = !s.ok || !w.ok;
    if (s.ok) { sessions = s.rows; total = s.counts?.archive ?? s.rows.length; }
    if (w.ok) { homework = w.rows; onHomework(w.rows); }
    paint();
  }
  function view(form, last) {
    paint(); refresh();
    const art = h('section', { class: 'home-art' }, [h('div', {}, [h('p', { text: 'Қазір ашық сабақ жоқ' }), h('h2', { text: last ? topicName(last.topic) : 'Алғашқы сабағыңызды бастаңыз' }), last ? h('p', { text: 'Соңғы сабақ, ' + dateText(last.created_at) }) : '']), last ? btn('Нәтижесін қарау', () => openLesson(last.id), 'primary') : '']);
    return h('div', { class: 'home' }, [form, art, work, lessons, calendar, stats]);
  }
  return { view, refresh };
};
