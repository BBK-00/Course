/* Мәзір иконкалары: жұқа сызықты SVG + әрқайсысына өз градиенті.
 * Студенттер сайты (learner.js) мен оқытушы панелі (apps-nav.js) ортақ қолданады. */
const PATHS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>',
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  teacher: '<path d="M3 10l9-5 9 5-9 5z"/><path d="M7 12.5V17c0 1.5 2.2 3 5 3s5-1.5 5-3v-4.5"/>',
  arrow: '<path d="M7 17L17 7M9 7h8v8"/>',
};

export const TONES = {
  indigo: ['#6366f1', '#8b5cf6'],
  rose: ['#f472b6', '#f43f5e'],
  cyan: ['#22d3ee', '#3b82f6'],
  amber: ['#fbbf24', '#f97316'],
  emerald: ['#34d399', '#0d9488'],
  slate: ['#94a3b8', '#64748b'],
};

/** <span class="lr-nav-icon"> ішінде градиентті тақта мен ақ иконка */
export function navIcon(name, tone = 'indigo') {
  const [a, b] = TONES[tone] || TONES.indigo;
  const span = document.createElement('span');
  span.className = 'lr-nav-icon lr-nav-tile';
  span.setAttribute('aria-hidden', 'true');
  span.style.setProperty('--g1', a);
  span.style.setProperty('--g2', b);
  span.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PATHS[name] || PATHS.arrow}</svg>`;
  return span;
}
