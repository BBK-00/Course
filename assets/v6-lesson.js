/* Сабақ қойындылары: «Түсіндіру» және «Тест» әрқашан ашық.
   «Тапсырмалар» мен «Қорытынды» тек сабаққа оқытушы кодымен кірген кезде көрінеді. */
(function () {
  'use strict';
  const bar = document.querySelector('.v6-tabs');
  if (!bar) return;
  const tabs = [...bar.querySelectorAll('[role=tab]')];
  const panes = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
  const gated = tabs.map(t => t.hasAttribute('data-join'));

  /* Қорытынды: теориядағы негізгі ұғымдар мен «Есте сақта» блогынан құрылады */
  const summary = document.getElementById('summary');
  if (summary && !summary.dataset.built) {
    summary.dataset.built = '1';
    const ideas = document.querySelector('#theory .pt-ideas');
    const sec = document.createElement('section');
    sec.className = 'pt-section pt-summary';
    sec.innerHTML = '<h2>Сабақтың негізгі тұжырымдары</h2>';
    if (ideas) sec.append(ideas.cloneNode(true));
    document.querySelectorAll('#theory .pt-tip').forEach(t => sec.append(t.cloneNode(true)));
    if (document.querySelector('[data-python-practice]')) {
      const score = document.createElement('div');
      score.className = 'pt-summary-score';
      score.innerHTML = '<b>Менің нәтижем</b><p data-practice-summary>Тапсырмалар әлі орындалмаған.</p>';
      sec.append(score);
    }
    summary.append(sec);
  }

  let current = -1;
  const visible = i => !tabs[i].hidden;
  const indexOf = hash => {
    const i = tabs.findIndex(t => t.hash === hash || (hash.startsWith('#pp-') && t.hash === '#task'));
    return i >= 0 && visible(i) ? i : 0;
  };
  function select(i) {
    current = i;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; panes[k].hidden = k !== i; });
  }
  function go(i) {
    if (i === current) return;
    history.pushState(null, '', tabs[i].hash);
    select(i);
    const top = bar.getBoundingClientRect().top + scrollY - 12;
    if (scrollY > top) scrollTo({ top, behavior: 'instant' });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); go(i); });
    t.addEventListener('keydown', e => {
      const vis = tabs.map((_, k) => k).filter(visible);
      const at = vis.indexOf(i);
      const to = { ArrowLeft: vis[Math.max(0, at - 1)], ArrowRight: vis[Math.min(vis.length - 1, at + 1)], Home: vis[0], End: vis[vis.length - 1] }[e.key];
      if (to === undefined) return;
      e.preventDefault(); go(to); tabs[to].focus();
    });
  });
  addEventListener('hashchange', () => select(indexOf(location.hash)));

  function gate() {
    const me = window.Join && Join.get();
    const open = !!me;
    tabs.forEach((t, i) => { if (gated[i]) t.hidden = !open; });
    /* «#summary» сілтемесімен келген студентке қойынды кіру расталғаннан кейін ғана ашылады */
    const asked = tabs.findIndex(t => t.hash === location.hash);
    if (current < 0 || !visible(current) || (gated[asked] && visible(asked))) select(indexOf(location.hash));
  }
  if (window.Join) Join.on(gate);
  gate();
})();
