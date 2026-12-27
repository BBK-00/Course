/* Оқытушы панеліндегі «Тағы» бетінің сервистері: assets/apps.js тізімінен құралады. */
import { APPS } from '../assets/apps.js?v=3';
import { navIcon } from '../assets/nav-icons.js?v=1';

const slot = document.getElementById('appsNav');
const items = APPS.filter(a => a.teacher);
if (slot && items.length) {
  for (const a of items) {
    const link = document.createElement('a');
    link.className = 'more-link';
    link.href = a.teacher;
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
    const name = document.createElement('b'), desc = document.createElement('small');
    name.textContent = a.teacherName || a.name;
    desc.textContent = a.desc || '';
    label.append(name, desc);
    link.append(mark, label);
    slot.append(link);
  }
} else if (slot) {
  slot.remove();
}
