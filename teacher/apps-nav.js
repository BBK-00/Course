/* Оқытушы панелінің «Сервистер» бөлімі: assets/apps.js тізімінен құралады. */
import { APPS } from '../assets/apps.js?v=2';
import { navIcon } from '../assets/nav-icons.js?v=1';

const slot = document.getElementById('appsNav');
const items = APPS.filter(a => a.teacher);
if (slot && items.length) {
  for (const a of items) {
    const link = document.createElement('a');
    link.className = 'dash-nav';
    link.href = a.teacher;
    if (a.desc) link.title = a.desc;
    let mark;
    if (a.icon) {
      mark = navIcon(a.icon, a.tone);
      mark.classList.add('app-tile');
    } else {
      mark = document.createElement('span');
      mark.className = 'icon app-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = a.mark || '↗';
    }
    const label = document.createElement('span');
    label.className = 'nav-label';
    label.textContent = a.teacherName || a.name;
    link.append(mark, label);
    slot.append(link);
  }
} else if (slot) {
  // Сервис жоқ болса — бос тақырыпты да жасырамыз
  slot.previousElementSibling?.remove();
  slot.remove();
}
