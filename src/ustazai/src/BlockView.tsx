import type { Block, Txt } from './lib/blocks';
import { cx, Editable } from './ui';

export default function BlockView({ blocks, onEdit }: { blocks: Block[]; onEdit: (path: string, value: string) => void }) {
  const text = (item: Txt, key?: number) => {
    const body = <Editable key={key} value={item.v} onSave={item.path ? value => onEdit(item.path!, value) : undefined} />;
    return item.b ? <b key={key}>{body}</b> : body;
  };
  return (
    <article className="paper print-area">
      {blocks.map((block, i) => {
        switch (block.t) {
          case 'title': return <h2 key={i}>{text(block.x)}</h2>;
          case 'h': return <h3 key={i}>{text(block.x)}</h3>;
          case 'sub': return <h4 key={i}>{block.num && <span>{block.num}. </span>}{text(block.x)}</h4>;
          case 'p': return <p key={i}>{block.x.map(text)}</p>;
          case 'ul': case 'ol': return <ul key={i} className="paper-list">{block.xs.map((item, k) => <li key={k}><span aria-hidden="true">{item.mark || (block.t === 'ol' ? k + 1 + '.' : '–')}</span><div>{text(item)}</div></li>)}</ul>;
          case 'lines': return <div key={i} className="paper-lines">{Array.from({ length: block.n }, (_, k) => <i key={k} />)}</div>;
          case 'break': return <hr key={i} className="paper-break" />;
          case 'table': return (
            <div className="paper-scroll" key={i}><table className={cx(block.labels && 'labels', block.widths.length > 3 && 'wide')}>
              <colgroup>{block.widths.map((w, k) => <col key={k} style={{ width: w + '%' }} />)}</colgroup>
              {block.head && <thead><tr>{block.head.map(v => <th key={v} scope="col">{v}</th>)}</tr></thead>}
              <tbody>{block.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}>{cell.map((item, k) => <div key={k}>{text(item)}</div>)}</td>)}</tr>)}</tbody>
            </table></div>
          );
        }
      })}
    </article>
  );
}
