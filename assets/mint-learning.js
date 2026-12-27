(function () {
  const header = document.querySelector('[data-mint-header]');
  if (!header) return;
  const lesson = document.body.classList.contains('mint-lesson') || /^\/(python|sql|ai|scratch|sandyq-adister|akt)\//.test(location.pathname);
  header.innerHTML = '<div class="mint-header-inner"><a class="mint-brand" href="/"><img src="/assets/learning-art/logo.webp" alt="">Оқу кеңістігі</a><nav aria-label="Негізгі мәзір"><a href="/" '+(!lesson?'aria-current="page"':'')+'>Басты бет</a><a href="/#subjects" '+(lesson?'aria-current="page"':'')+'>Курстар</a><a href="/#services">Сервистер</a></nav><button type="button" class="mint-button" id="mint-join"><span aria-hidden="true">🔑</span> Кодпен кіру</button></div>';
  const button = document.getElementById('mint-join');
  const paint = () => {
    const me = Join.get();
    button.classList.toggle('mint-joined', !!me);
    button.innerHTML = '<span aria-hidden="true">' + (me ? '✓' : '🔑') + '</span> <span class="mint-join-name"></span>';
    button.lastChild.textContent = me ? me.student.name : 'Кодпен кіру';
    button.title = me ? 'Сабаққа кірдің. Шығу немесе сабаққа өту үшін бас.' : '';
  };
  Join.on(paint);
  paint();
  const lessonPages = { P4:'04', P7:'07', P8:'08', P9:'09', P10:'10', P12:'12' };
  button.addEventListener('click', async () => {
    await Join.refresh();
    const state = await Join.api('public/lesson');
    const here = lesson => location.pathname === lesson.href || location.pathname.startsWith('/python/' + (lessonPages[lesson.topic] || '-') + '-');
    const go = user => { if (state.lesson?.href && user?.session?.id === state.lesson.session_id && !here(state.lesson)) location.assign(state.lesson.href); };
    if (state.lesson?.href && Join.get()?.session?.id === state.lesson.session_id && !here(state.lesson)) go(Join.get());
    else Join.open(go);
  });
  /* Сабақтың өз скрипті Join-ды қоспаған беттерде (басты бет, 1-сабақ) күй осы жерден жаңарады. */
  addEventListener('DOMContentLoaded', () => { if (!Join.isMounted()) Join.mount({ checkStatus:false }); });
  const search = document.getElementById('mint-search');
  if (search) search.addEventListener('input', () => {
    let count = 0;
    document.querySelectorAll('.mint-course').forEach(card => {
      card.hidden = !card.dataset.search.toLocaleLowerCase('kk').includes(search.value.trim().toLocaleLowerCase('kk'));
      if (!card.hidden) count++;
    });
    document.getElementById('mint-empty').hidden = count > 0;
  });
})();
