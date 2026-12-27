/* Слайдтың орналасуы бір-ақ жерде есептеледі: экрандағы көрініс те, PowerPoint файлы да осы фигуралардан салынады.
   Өлшем бірлігі — дюйм, слайд 13,333 × 7,5. Қаріп өлшемі — пункт. */
import type PptxGenJS from 'pptxgenjs';

export interface Picture { src: string; credit: string }
export interface Slide {
  layout: string; title: string; text: string; notes: string; image: string;
  items: { head: string; text: string }[]; columns: { title: string; points: string[] }[]; rows: string[][];
  code: string; options: string[]; answer: number; minutes: number; picture?: Picture | null;
}
export interface Deck { title: string; slides: Slide[] }
export const W = 13.333, H = 7.5;

export interface Theme { id: string; name: string; bg: string; panel: string; onPanel: string; ink: string; muted: string; accent: string; soft: string; card: string; line: string }
export const themes: Theme[] = [
  { id: 'mint', name: 'Жалбыз', bg: 'FFFFFF', panel: '2F5B4D', onPanel: 'FFFFFF', ink: '1D2B26', muted: '5A6A64', accent: '4B806C', soft: 'E3F0EA', card: 'F3F7F5', line: 'C9D8D1' },
  { id: 'sky', name: 'Аспан', bg: 'FFFFFF', panel: '1F4E79', onPanel: 'FFFFFF', ink: '16283A', muted: '52667A', accent: '2B74B8', soft: 'DFECF8', card: 'F2F6FB', line: 'C5D5E5' },
  { id: 'warm', name: 'Дала', bg: 'FFFDF8', panel: '7A3E22', onPanel: 'FFFFFF', ink: '33231B', muted: '75604F', accent: 'B3592B', soft: 'F9E7D8', card: 'FBF3EA', line: 'E3CFBE' },
  { id: 'plum', name: 'Өрік гүлі', bg: 'FFFFFF', panel: '5B2A4F', onPanel: 'FFFFFF', ink: '2E1D2A', muted: '6F5A6A', accent: '96437F', soft: 'F6E4F0', card: 'FAF4F8', line: 'E0CBD9' },
  { id: 'night', name: 'Түн', bg: '14211D', panel: '0C1512', onPanel: 'F3F8F6', ink: 'F3F8F6', muted: 'A9BDB5', accent: '6FC3A3', soft: '21382F', card: '1C2E28', line: '35524A' },
  { id: 'plain', name: 'Ақ-қара', bg: 'FFFFFF', panel: '1C1C1C', onPanel: 'FFFFFF', ink: '161616', muted: '555555', accent: '333333', soft: 'ECECEC', card: 'F6F6F6', line: 'CCCCCC' }
];
export const layoutNames: Record<string, string> = { title: 'Титул', goals: 'Мақсат', question: 'Сұрақ', points: 'Негізгі ойлар', steps: 'Кезеңдер', compare: 'Салыстыру', table: 'Кесте', code: 'Код', example: 'Мысал', quiz: 'Тест', task: 'Тапсырма', summary: 'Қорытынды' };

interface Box { x: number; y: number; w: number; h: number }
export type Shape =
  | (Box & { k: 'rect'; fill: string; round?: number }) | (Box & { k: 'oval'; fill: string })
  | (Box & { k: 'text'; text: string; size: number; color: string; bold?: boolean; align?: 'left' | 'center' | 'right'; valign?: 'top' | 'middle' | 'bottom'; mono?: boolean; dx?: number })
  | (Box & { k: 'image'; src: string; alt: string })
  | (Box & { k: 'table'; rows: string[][]; size: number });

export const LEAD = 1.22;
let ruler: CanvasRenderingContext2D | null = null;
function linesOf(text: string, width: number, size: number, bold: boolean, mono: boolean) {
  ruler ||= document.createElement('canvas').getContext('2d')!;
  ruler.font = `${bold ? 700 : 400} ${size}px ${mono ? 'Consolas, monospace' : '"Segoe UI", Arial, sans-serif'}`;
  /* PowerPoint қаріпті сәл кеңірек салады, сондықтан 5% қор қалдырамыз. */
  const max = width * 72 * .95;
  let count = 0;
  for (const part of text.split('\n')) {
    let line = '';
    count++;
    for (const word of mono ? [part] : part.split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (line && ruler.measureText(next).width > max) { count++; line = word; } else line = next;
      const wide = ruler.measureText(line).width;
      if (wide > max) { if (mono) return 99; count += Math.ceil(wide / max) - 1; }
    }
  }
  return count;
}
/** Мәтін орнына сыятын ең үлкен қаріп. */
export function fit(text: string, w: number, h: number, max: number, min = 11, bold = false, mono = false) {
  for (let size = max; size > min; size--) if (linesOf(text, w, size, bold, mono) * size * LEAD / 72 <= h) return size;
  return min;
}
const fitAll = (texts: string[], w: number, h: number, max: number, min = 11, bold = false) => Math.min(...texts.map(v => fit(v || ' ', w, h, max, min, bold)));

export function drawSlide(s: Slide, theme: Theme, page: { n: number; total: number }, reveal = false): { bg: string; shapes: Shape[] } {
  const out: Shape[] = [];
  const c = theme, L = .75, R = W - .75, FULL = R - L;
  const rect = (x: number, y: number, w: number, h: number, fill: string, round = .12) => out.push({ k: 'rect', x, y, w, h, fill, round });
  const text = (value: string, x: number, y: number, w: number, h: number, size: number, more: Partial<Extract<Shape, { k: 'text' }>> = {}) => { if (value) out.push({ k: 'text', text: value, x, y, w, h, size, color: c.ink, ...more }); };
  const badge = (value: string, x: number, y: number, d = .56, fill = c.accent, color = c.bg) => { out.push({ k: 'oval', x, y, w: d, h: d, fill }); text(value, x, y, d, d, d * 32, { color, bold: true, align: 'center', valign: 'middle' }); };
  const picture = (x: number, y: number, w: number, h: number) => {
    out.push({ k: 'image', src: s.picture!.src, alt: s.title, x, y, w, h });
  };
  const credit = (x: number, y: number, w: number, color = c.muted) => { if (s.picture?.credit) text('Сурет: ' + s.picture.credit, x, y, w, .26, 8, { color, valign: 'middle' }); };
  const heading = (w = FULL) => {
    const size = fit(s.title, w, 1.05, 34, 22, true);
    text(s.title, L, .5, w, 1.05, size, { bold: true, valign: 'middle' });
    return 1.85;
  };
  const number = () => text(`${page.n} / ${page.total}`, R - 1.5, H - .46, 1.5, .28, 10, { color: c.muted, align: 'right', valign: 'middle' });
  const withPicture = !!s.picture;

  /** Тақырыпша мен түсіндірмесі бар жолдар; биіктігі тең бөлінеді. */
  const rows = (x: number, y: number, w: number, h: number, items = s.items, last = false) => {
    const gap = .18, each = Math.min(1.3, (h - gap * (items.length - 1)) / items.length), tw = w - 1.2;
    const plain = items.every(item => !item.text);
    const head = fitAll(items.map(i => i.head), tw, plain ? each - .2 : each * .42, plain ? 24 : 21, 13, true);
    const body = fitAll(items.map(i => i.text), tw, each * .46, 17, 11);
    items.forEach((item, i) => {
      const top = y + i * (each + gap), strong = last && i === items.length - 1;
      rect(x, top, w, each, strong ? c.accent : c.card);
      badge(String(i + 1), x + .24, top + each / 2 - .27, .54, strong ? c.bg : c.accent, strong ? c.accent : c.bg);
      const color = strong ? c.bg : c.ink;
      if (item.text) {
        text(item.head, x + 1, top + .07, tw, each * .44, head, { bold: true, valign: 'bottom', color });
        text(item.text, x + 1, top + each * .51, tw, each * .46, body, { color: strong ? c.bg : c.muted });
      } else text(item.head, x + 1, top, tw, each, head, { bold: !plain || strong, valign: 'middle', color });
    });
  };

  switch (s.layout) {
    case 'title': {
      const tw = withPicture ? 6.6 : 10.4;
      if (withPicture) { picture(7.9, 0, W - 7.9, H); credit(L, H - .5, 6.6, c.onPanel); }
      else { out.push({ k: 'oval', x: 10.9, y: 4.6, w: 4.6, h: 4.6, fill: c.accent }); out.push({ k: 'oval', x: 10.2, y: -1.5, w: 2.6, h: 2.6, fill: c.accent }); }
      rect(L, 1.35, .9, .1, c.id === 'night' ? c.accent : c.onPanel, .05);
      text(s.title, L, 1.7, tw, 2.75, fit(s.title, tw, 2.75, 50, 26, true), { bold: true, color: c.onPanel });
      text(s.text, L, 4.65, tw, 1.4, fit(s.text || ' ', tw, 1.4, 22, 14), { color: c.onPanel });
      return { bg: c.panel, shapes: out };
    }
    case 'question': {
      const tw = withPicture ? 6.3 : 11;
      if (withPicture) { picture(7.7, .75, 4.88, 5.75); credit(7.7, 6.55, 4.88); }
      text(s.title, L, .75, tw, .95, fit(s.title, tw, .95, 24, 16, true), { bold: true, color: c.accent, valign: 'middle' });
      const main = s.text || s.title;
      text(main, L, 1.9, tw, 4.4, fit(main, tw, 4.4, 40, 20, true), { bold: true });
      number();
      return { bg: c.soft, shapes: out };
    }
    case 'steps': {
      const y = heading(), n = s.items.length, gap = .28, w = (FULL - gap * (n - 1)) / n, tw = w - .5;
      const head = fitAll(s.items.map(i => i.head), tw, .95, 21, 12, true), body = fitAll(s.items.map(i => i.text), tw, 2.3, 18, 11);
      rect(L + .5, y + .42, FULL - w, .06, c.line, 0);
      s.items.forEach((item, i) => {
        const x = L + i * (w + gap);
        rect(x, y + 1.1, w, 3.7, c.card);
        badge(String(i + 1), x + .2, y, .9);
        text(item.head, x + .25, y + 1.25, tw, .95, head, { bold: true, valign: 'middle' });
        text(item.text, x + .25, y + 2.3, tw, 2.3, body, { color: c.muted });
      });
      break;
    }
    case 'compare': {
      const y = heading(), n = s.columns.length, gap = .35, w = (FULL - gap * (n - 1)) / n, tw = w - .95;
      const head = fitAll(s.columns.map(k => k.title), w - .6, .6, 22, 13, true);
      const most = Math.max(...s.columns.map(k => k.points.length)), each = Math.min(.95, 3.85 / most);
      const body = fitAll(s.columns.flatMap(k => k.points), tw, each - .1, 20, 11);
      s.columns.forEach((column, i) => {
        const x = L + i * (w + gap), tone = i % 2 ? c.ink : c.accent;
        rect(x, y, w, 4.95, c.card);
        rect(x, y, w, .8, tone);
        text(column.title, x + .3, y, w - .6, .8, head, { bold: true, color: c.bg, valign: 'middle' });
        column.points.forEach((point, k) => {
          const top = y + 1 + k * each;
          out.push({ k: 'oval', x: x + .32, y: top + each / 2 - .07, w: .14, h: .14, fill: tone });
          text(point, x + .65, top, tw, each, body, { valign: 'middle' });
        });
      });
      break;
    }
    case 'table': {
      const y = heading(), h = Math.min(4.9, s.rows.length * .85), cw = FULL / s.rows[0].length;
      out.push({ k: 'table', x: L, y, w: FULL, h, rows: s.rows, size: fitAll(s.rows.flat(), cw - .35, h / s.rows.length - .16, 20, 11, true) });
      break;
    }
    case 'code': {
      const y = heading(), lines = s.code.split('\n').length, side = s.items.length > 0, cw = side ? 7.2 : FULL;
      const ch = s.text ? 3.6 : 4.95;
      rect(L, y, cw, ch, '18241F');
      text(s.code, L + .35, y + .25, cw - .7, ch - .5, fit(s.code, cw - .7, ch - .5, lines < 6 ? 24 : 20, 9, false, true), { color: 'E8F5EF', mono: true });
      if (s.text) {
        rect(L, y + ch + .2, cw, 1.15, c.soft);
        text('Нәтижесі', L + .35, y + ch + .28, cw - .7, .3, 12, { bold: true, color: c.accent });
        text(s.text, L + .35, y + ch + .58, cw - .7, .7, fit(s.text, cw - .7, .7, 18, 9, false, true), { mono: true });
      }
      if (side) rows(L + cw + .35, y, FULL - cw - .35, 4.95);
      break;
    }
    case 'example': {
      const y = heading();
      rect(L, y, FULL, 1.35, c.soft);
      text(s.text, L + .35, y + .1, FULL - .7, 1.15, fit(s.text, FULL - .7, 1.15, 24, 13), { valign: 'middle' });
      rows(L, y + 1.55, FULL, 3.45, s.items, true);
      break;
    }
    case 'quiz': {
      text(s.title, L, .5, FULL, .55, fit(s.title, FULL, .55, 20, 14, true), { bold: true, color: c.accent, valign: 'middle' });
      text(s.text || s.title, L, 1.15, FULL, 1.75, fit(s.text || s.title, FULL, 1.75, 34, 17, true), { bold: true, valign: 'middle' });
      const w = (FULL - .3) / 2, h = 1.6, size = fitAll(s.options, w - 1.35, h - .25, 23, 12);
      s.options.forEach((option, i) => {
        const x = L + i % 2 * (w + .3), y = 3.2 + Math.floor(i / 2) * (h + .3), right = reveal && i === s.answer;
        rect(x, y, w, h, right ? c.accent : c.card);
        badge('ABCD'[i], x + .28, y + h / 2 - .32, .64, right ? c.bg : c.accent, right ? c.accent : c.bg);
        text(option, x + 1.15, y, w - 1.35, h, size, { valign: 'middle', bold: right, color: right ? c.bg : reveal ? c.muted : c.ink });
      });
      break;
    }
    case 'task': {
      const y = heading(s.minutes ? 9.6 : FULL), side = s.items.length > 0, tw = side ? 6.9 : FULL;
      if (s.minutes) { rect(R - 1.9, .62, 1.9, .8, c.accent, .4); text(s.minutes + ' минут', R - 1.9, .62, 1.9, .8, 18, { bold: true, color: c.bg, align: 'center', valign: 'middle' }); }
      rect(L, y, tw, 4.95, c.soft);
      text(s.text, L + .4, y + .35, tw - .8, 4.25, fit(s.text, tw - .8, 4.25, 26, 12));
      if (side) { text('Бағалау', L + tw + .4, y, FULL - tw - .4, .4, 16, { bold: true, color: c.accent, valign: 'middle' }); rows(L + tw + .4, y + .5, FULL - tw - .4, 4.45); }
      break;
    }
    case 'summary': {
      const y = heading();
      rows(L, y, FULL, s.text ? 3.65 : 4.9);
      if (s.text) { rect(L, y + 3.85, FULL, 1.1, c.panel); text('Үй тапсырмасы', L + .35, y + 3.85, 2.1, 1.1, 16, { bold: true, color: c.onPanel, valign: 'middle' }); text(s.text, L + 2.6, y + 3.9, FULL - 2.95, 1, fit(s.text, FULL - 2.95, 1, 19, 11), { color: c.onPanel, valign: 'middle' }); }
      break;
    }
    default: { /* goals, points */
      const y = heading();
      if (withPicture) { rows(L, y, 6.9, 4.95); picture(L + 7.25, y, FULL - 7.25, 4.6); credit(L + 7.25, y + 4.67, FULL - 7.25); }
      else if (s.layout === 'points' && s.items.length > 2 && s.items.some(item => item.text)) {
        const cols = s.items.length === 4 ? 2 : 3, lines = Math.ceil(s.items.length / cols), gap = .3;
        const w = (FULL - gap * (cols - 1)) / cols, h = (4.95 - gap * (lines - 1)) / lines, tw = w - .6;
        const headH = lines > 1 ? .62 : 1.1, top = lines > 1 ? .2 : .35;
        const head = fitAll(s.items.map(i => i.head), tw, headH, 23, 13, true), body = fitAll(s.items.map(i => i.text), tw, h - headH - top - .4, 19, 11);
        s.items.forEach((item, i) => {
          const x = L + i % cols * (w + gap), at = y + Math.floor(i / cols) * (h + gap);
          rect(x, at, w, h, c.card);
          text(item.head, x + .3, at + top, tw, headH, head, { bold: true, color: c.accent, valign: 'middle' });
          text(item.text, x + .3, at + top + headH + .12, tw, h - headH - top - .3, body);
        });
      } else rows(L, y, FULL, 4.95);
    }
  }
  number();
  return { bg: c.bg, shapes: out };
}

/* ---------- Суреттер: Wikimedia Commons ---------- */
export async function findPictures(query: string, signal?: AbortSignal): Promise<Picture[]> {
  const params = new URLSearchParams({ action: 'query', format: 'json', origin: '*', generator: 'search', gsrnamespace: '6', gsrlimit: '14', gsrsearch: `filetype:bitmap filemime:jpeg ${query}`, prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: '960', iiextmetadatafilter: 'Artist|LicenseShortName' });
  const answer = await (await fetch('https://commons.wikimedia.org/w/api.php?' + params, { signal })).json();
  const pages = Object.values(answer.query?.pages || {}) as any[];
  const plain = (html = '') => (new DOMParser().parseFromString(html, 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim();
  return pages.sort((a, b) => a.index - b.index).map(page => page.imageinfo?.[0]).filter(info => info?.thumburl && info.width >= 640 && info.width / info.height > .6 && info.width / info.height < 2.4)
    .map(info => ({ src: info.thumburl, credit: [plain(info.extmetadata?.Artist?.value).slice(0, 50) || 'авторы көрсетілмеген', info.extmetadata?.LicenseShortName?.value, 'Wikimedia Commons'].filter(Boolean).join(', ') }));
}
export async function addPictures(deck: Deck): Promise<Deck> {
  const used = new Set<string>();
  const found = await Promise.all(deck.slides.map(s => s.image && !s.picture && ['title', 'question', 'points'].includes(s.layout) ? findPictures(s.image, AbortSignal.timeout(9000)).catch(() => []) : []));
  return { ...deck, slides: deck.slides.map((s, i) => { const one = found[i].find(p => !used.has(p.src)); if (one) used.add(one.src); return { ...s, picture: s.picture ?? one ?? null }; }) };
}

function load(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => { const image = new Image(); image.crossOrigin = 'anonymous'; image.onload = () => resolve(image); image.onerror = reject; image.src = src; });
}
export async function crop(src: string, ratio: number, width = 1200): Promise<string> {
  const image = await load(src), canvas = document.createElement('canvas');
  const iw = image.naturalWidth, ih = image.naturalHeight, r = ratio || iw / ih;
  const sw = Math.min(iw, ih * r), sh = sw / r;
  canvas.width = Math.round(Math.min(width, sw)); canvas.height = Math.round(canvas.width / r);
  canvas.getContext('2d')!.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', .84);
}

/* ---------- PowerPoint ---------- */
export async function buildPptx(deck: Deck, theme: Theme, answers: boolean): Promise<{ blob: Blob; missed: number }> {
  const Pptx = (await import('pptxgenjs')).default;
  const file: PptxGenJS = new Pptx();
  file.layout = 'LAYOUT_WIDE'; file.title = deck.title; file.author = 'ЖИ көмекші'; file.theme = { headFontFace: 'Segoe UI', bodyFontFace: 'Segoe UI' };
  let missed = 0;
  for (const [index, slide] of deck.slides.entries()) for (const reveal of slide.layout === 'quiz' && answers ? [false, true] : [false]) {
    const page = file.addSlide(), { bg, shapes } = drawSlide(slide, theme, { n: index + 1, total: deck.slides.length }, reveal);
    page.background = { color: bg };
    for (const s of shapes) {
      const box = { x: s.x, y: s.y, w: s.w, h: s.h };
      if (s.k === 'rect') page.addShape(s.round ? 'roundRect' : 'rect', { ...box, fill: { color: s.fill }, line: { color: s.fill, width: 0 }, ...(s.round ? { rectRadius: Math.min(s.round, s.h / 2) } : {}) });
      else if (s.k === 'oval') page.addShape('ellipse', { ...box, fill: { color: s.fill }, line: { color: s.fill, width: 0 } });
      else if (s.k === 'image') { try { page.addImage({ ...box, data: await crop(s.src, s.w / s.h), altText: s.alt }); } catch { missed++; page.addShape('rect', { ...box, fill: { color: theme.soft } }); } }
      else if (s.k === 'table') page.addTable(s.rows.map((row, r) => row.map(cell => ({ text: cell, options: { bold: !r, color: r ? theme.ink : theme.bg, fill: { color: r ? r % 2 ? theme.bg : theme.card : theme.accent } } }))),
        { x: s.x, y: s.y, w: s.w, colW: s.rows[0].map(() => s.w / s.rows[0].length), rowH: s.h / s.rows.length, fontFace: 'Segoe UI', fontSize: s.size, valign: 'middle', margin: [.05, .14, .05, .14], border: { type: 'solid', pt: 1, color: theme.line } });
      else page.addText(s.text, { ...box, fontFace: s.mono ? 'Consolas' : 'Segoe UI', fontSize: s.size, color: s.color, bold: s.bold, align: s.align || 'left', valign: s.valign || 'top', margin: 0, wrap: true, fit: 'none' });
    }
    if (slide.notes) page.addNotes((reveal ? 'Жауабы көрсетілген слайд.\n' : '') + slide.notes);
  }
  return { blob: await file.write({ outputType: 'blob' }) as Blob, missed };
}
