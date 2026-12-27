import { useMemo } from 'react';
import { drawSlide, H, LEAD, W, type Slide, type Theme } from './lib/slides';

const pc = (v: number, of: number) => v / of * 100 + '%';
const pt = (v: number) => v / 72 / W * 100 + 'cqw';

export default function SlideView({ slide, theme, n, total, reveal = false }: { slide: Slide; theme: Theme; n: number; total: number; reveal?: boolean }) {
  const { bg, shapes } = useMemo(() => drawSlide(slide, theme, { n, total }, reveal), [slide, theme, n, total, reveal]);
  return (
    <div className="slide" style={{ background: '#' + bg }}>
      {shapes.map((s, i) => {
        const box = { left: pc(s.x, W), top: pc(s.y, H), width: pc(s.w, W), height: pc(s.h, H) };
        if (s.k === 'rect') return <i key={i} style={{ ...box, background: '#' + s.fill, borderRadius: s.round ? pt(Math.min(s.round, s.h / 2) * 72) : 0 }} />;
        if (s.k === 'oval') return <i key={i} style={{ ...box, background: '#' + s.fill, borderRadius: '50%' }} />;
        if (s.k === 'image') return <img key={i} src={s.src} alt={s.alt} style={box} draggable={false} />;
        if (s.k === 'table') return <table key={i} style={{ ...box, fontSize: pt(s.size), color: '#' + theme.ink }}><tbody>{s.rows.map((row, r) => <tr key={r} style={{ background: '#' + (r ? r % 2 ? theme.bg : theme.card : theme.accent), color: r ? undefined : '#' + theme.bg, fontWeight: r ? 400 : 700 }}>{row.map((cell, k) => <td key={k} style={{ borderColor: '#' + theme.line }}>{cell}</td>)}</tr>)}</tbody></table>;
        return <span key={i} className={s.mono ? 'mono' : undefined} style={{ ...box, fontSize: pt(s.size), lineHeight: LEAD, color: '#' + s.color, fontWeight: s.bold ? 700 : 400, textAlign: s.align, alignItems: s.valign === 'middle' ? 'center' : s.valign === 'bottom' ? 'flex-end' : 'flex-start' }}><span>{s.text}</span></span>;
      })}
    </div>
  );
}
