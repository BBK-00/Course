/* v6 ортақ мінез-құлқы: мобильді мәзір және сол жақтағы «Сабаққа кіру» батырмасы.
   Кіру логикасы join.js (window.Join) арқылы, тіркелу жоқ. */
(function () {
  'use strict';
  const body = document.body;
  const menu = document.querySelector('.v6-menu button');
  if (menu) {
    menu.addEventListener('click', () => {
      const open = body.classList.toggle('v6-nav-open');
      menu.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', e => {
      if (body.classList.contains('v6-nav-open') && !e.target.closest('.v6-side, .v6-menu')) {
        body.classList.remove('v6-nav-open');
        menu.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const box = document.querySelector('.v6-join');
  if (!box || !window.Join) return;
  const button = box.querySelector('button');
  const state = box.querySelector('.state');
  let lesson = null;
  const joinedHere = me => !!lesson?.href && me?.session?.id === lesson.session_id;

  function paint() {
    const me = Join.get();
    const active = !!lesson?.href;
    box.classList.toggle('live', active);
    state.replaceChildren();
    if (me) {
      state.append('Кірдің: ' + me.student.name);
      if (active && joinedHere(me) && !location.pathname.startsWith(new URL(lesson.href, location.origin).pathname)) {
        const a = document.createElement('a');
        a.href = lesson.href; a.textContent = 'Сабаққа өту';
        state.append('. ', a);
      }
    } else if (active) {
      state.append('Қазір сабақ жүріп жатыр: ' + lesson.title);
    }
    state.hidden = !state.textContent;
  }
  async function refresh() {
    const data = await Join.api('public/lesson');
    if (data.ok) { lesson = data.lesson; Join.setLesson(lesson); }
    paint();
  }
  Join.on(paint);
  button.addEventListener('click', async () => {
    await refresh();
    const me = Join.get();
    if (joinedHere(me) && !location.pathname.startsWith(new URL(lesson.href, location.origin).pathname)) { location.assign(lesson.href); return; }
    Join.open(async joined => {
      await refresh();
      if (joinedHere(joined) && body.dataset.page !== 'lesson') location.assign(lesson.href);
    });
  });
  Join.mount({ checkStatus: false });
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, 15000);
})();
