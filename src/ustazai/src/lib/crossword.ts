export interface Placed { word: string; clue: string; x: number; y: number; down: boolean; n: number }

function attempt(words: { word: string; clue: string }[]) {
  const cells = new Map<string, { char: string; across: boolean; down: boolean }>();
  const placed: Omit<Placed, 'n'>[] = [];
  const at = (x: number, y: number) => cells.get(`${x},${y}`);
  const put = (item: Omit<Placed, 'n'>) => { [...item.word].forEach((char, i) => { const key = item.down ? `${item.x},${item.y + i}` : `${item.x + i},${item.y}`, old = cells.get(key); cells.set(key, { char, across: old?.across || !item.down, down: old?.down || item.down }); }); placed.push(item); };
  /** Қиылысу саны; сыймаса 0. Қатар тұрған сөздер бір-біріне тимеуі керек. */
  const check = (word: string, x: number, y: number, down: boolean) => {
    const dx = down ? 0 : 1, dy = down ? 1 : 0, n = word.length;
    if (at(x - dx, y - dy) || at(x + dx * n, y + dy * n)) return 0;
    let crossings = 0;
    for (let i = 0; i < n; i++) {
      const cx = x + dx * i, cy = y + dy * i, cell = at(cx, cy);
      if (cell) { if (cell.char !== word[i] || (down ? cell.down : cell.across)) return 0; crossings++; }
      else if (at(cx + dy, cy + dx) || at(cx - dy, cy - dx)) return 0;
    }
    return crossings;
  };
  const box = (extra?: { x: number; y: number; w: number; h: number }) => {
    const xs = [...cells.keys()].map(k => k.split(',').map(Number));
    let x0 = Math.min(...xs.map(v => v[0])), x1 = Math.max(...xs.map(v => v[0])), y0 = Math.min(...xs.map(v => v[1])), y1 = Math.max(...xs.map(v => v[1]));
    if (extra) { x0 = Math.min(x0, extra.x); y0 = Math.min(y0, extra.y); x1 = Math.max(x1, extra.x + extra.w - 1); y1 = Math.max(y1, extra.y + extra.h - 1); }
    return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };
  put({ ...words[0], x: 0, y: 0, down: false });
  let rest = words.slice(1);
  for (let changed = true; changed;) {
    changed = false;
    for (const item of rest) {
      let best: { score: number; x: number; y: number; down: boolean } | null = null;
      for (const [key, cell] of cells) for (let i = 0; i < item.word.length; i++) {
        if (item.word[i] !== cell.char || (cell.across && cell.down)) continue;
        const [cx, cy] = key.split(',').map(Number), down = cell.across, x = down ? cx : cx - i, y = down ? cy - i : cy;
        const crossings = check(item.word, x, y, down);
        if (!crossings) continue;
        const size = box({ x, y, w: down ? 1 : item.word.length, h: down ? item.word.length : 1 });
        if (size.w > 18 || size.h > 18) continue;
        const score = crossings * 12 - size.w - size.h - Math.abs(size.w - size.h) * .5;
        if (!best || score > best.score) best = { score, x, y, down };
      }
      if (best) { put({ ...item, x: best.x, y: best.y, down: best.down }); rest = rest.filter(r => r !== item); changed = true; }
    }
  }
  return { placed, box: box() };
}

export function layoutCrossword(words: { word: string; clue: string }[]) {
  const sorted = [...words].sort((a, b) => b.word.length - a.word.length);
  let best = attempt(sorted);
  for (let i = 1; i < Math.min(sorted.length, 8); i++) { const next = attempt([sorted[i], ...sorted.filter((_, k) => k !== i)]); if (next.placed.length > best.placed.length || (next.placed.length === best.placed.length && next.box.w * next.box.h < best.box.w * best.box.h)) best = next; }
  const { x0, y0, w, h } = best.box;
  const moved = best.placed.map(p => ({ ...p, x: p.x - x0, y: p.y - y0 })).sort((a, b) => a.y - b.y || a.x - b.x);
  const cells = new Map<string, { char: string; n?: number }>();
  let n = 0;
  const numbers = new Map<string, number>();
  const placed: Placed[] = moved.map(p => { const key = `${p.x},${p.y}`; if (!numbers.has(key)) numbers.set(key, ++n); return { ...p, n: numbers.get(key)! }; });
  for (const p of placed) [...p.word].forEach((char, i) => { const key = p.down ? `${p.x},${p.y + i}` : `${p.x + i},${p.y}`; cells.set(key, { char, n: numbers.get(key) }); });
  return { cells, placed, cols: w, rows: h };
}
