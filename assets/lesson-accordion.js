/* Сабақтың ашылып-жабылатын бөлімдері. Әр бөлім <details> ішіне кіреді, біріншісі ашық тұрады.
   JavaScript өшік болса, бөлімдердің бәрі бұрынғыдай ашық күйінде қалады.
   Python 1-сабақта .pt-section, қалғандарында .st-sec. Түрі: assets/python-lessons.css (.lx-acc) */
(function () {
  'use strict';
  const theory = document.getElementById('theory');
  const sections = theory ? [...theory.querySelectorAll('.pt-section, .st-sec')] : [];
  if (sections.length < 2) return;
  const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text) node.textContent = text; return node; };
  const parts = sections.map((section, i) => {
    const heading = section.querySelector('h2'), box = el('details'), summary = el('summary'), body = el('div', 'lx-acc-body');
    heading.textContent = heading.textContent.replace(/^\d+\.\s*/, '');
    heading.remove();
    body.append(...section.childNodes);
    const tip = section.nextElementSibling;
    if (tip && tip.matches('.pt-tip')) body.append(tip);
    summary.append(el('span', 'lx-acc-no', String(i + 1)), heading);
    if (section.dataset.hint) summary.append(el('span', 'lx-acc-hint', section.dataset.hint));
    if (i < sections.length - 1) {
      const next = el('button', 'lx-next', 'Келесі бөлім →');
      next.type = 'button';
      next.onclick = () => { box.open = false; parts[i + 1].open = true; sections[i + 1].scrollIntoView({ block: 'start' }); parts[i + 1].firstElementChild.focus({ preventScroll: true }); };
      body.append(next);
    }
    box.open = i === 0;
    box.append(summary, body);
    section.classList.add('lx-acc');
    section.append(box);
    return box;
  });

  const bar = el('div', 'lx-acc-bar'), toggleAll = el('button');
  toggleAll.type = 'button';
  const label = () => { toggleAll.textContent = parts.every(part => part.open) ? 'Бәрін жабу' : 'Бәрін ашу'; };
  toggleAll.onclick = () => { const open = !parts.every(part => part.open); parts.forEach(part => { part.open = open; }); };
  parts.forEach(part => part.addEventListener('toggle', label));
  label();
  bar.append(el('p', '', parts.length + ' бөлім. Керегін басып аш.'), toggleAll);
  theory.querySelector('.mint-contents, .st-toc').replaceWith(bar);

  /* Бөлімге апаратын сілтеме (#qateler) сол бөлімді ашады */
  const openHash = () => {
    const at = sections.findIndex(section => '#' + section.id === location.hash);
    if (at < 0) return;
    parts[at].open = true;
    requestAnimationFrame(() => sections[at].scrollIntoView({ block: 'start' }));
  };
  addEventListener('hashchange', openHash);
  openHash();
})();
