/* Сабақ бетінің сол жағындағы тақырыптар тізімін жауып-ашатын батырма (Python, SQL).
   Кең экранда ғана көрінеді: тар экранда бұл қызметті «☰ Тақырыптар» батырмасы атқарады.
   Таңдау браузерде сақталады, келесі сабақ та сол күйде ашылады. */
(function () {
  const rail = document.getElementById('mint-topics'), layout = rail?.parentElement;
  if (!layout?.classList.contains('python-course-layout')) return;
  const KEY = 'bbk-rail-closed';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'rail-toggle';
  button.setAttribute('aria-controls', rail.id);
  function paint(closed) {
    layout.classList.toggle('rail-closed', closed);
    button.setAttribute('aria-expanded', String(!closed));
    button.textContent = closed ? '☰' : '«';
    button.title = closed ? 'Тізімді ашу' : 'Тізімді жабу';
    button.setAttribute('aria-label', button.title);
  }
  let saved = false;
  try { saved = localStorage.getItem(KEY) === '1'; } catch {}
  paint(saved);
  rail.before(button);
  button.addEventListener('click', () => {
    const closed = !layout.classList.contains('rail-closed');
    paint(closed);
    try { localStorage.setItem(KEY, closed ? '1' : '0'); } catch {}
    if (!closed) {
      const active = rail.querySelector('[aria-current]');
      const below = active ? active.getBoundingClientRect().bottom - rail.getBoundingClientRect().bottom : 0;
      if (below > 0) rail.scrollTop += below + 80;
    }
    dispatchEvent(new Event('resize')); // ені өзгерген көрнекіліктер қайта сызылсын
  });
})();
