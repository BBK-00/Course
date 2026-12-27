import { AlignmentType, BorderStyle, Document, Footer, Packer, PageNumber, Paragraph, ShadingType, Table, TableLayoutType, TableRow, TableCell, TextRun, VerticalAlign, WidthType, type IRunOptions } from 'docx';
import type { Block, Txt } from './blocks';

const FONT = 'Times New Roman', GREEN = '3A6B5B', PAGE = 10206; /* A4, шеттері 1,5 см */
const run = (text: string, options: Partial<IRunOptions> = {}) => text.split('\n').map((line, i) => new TextRun({ font: FONT, size: 22, ...options, text: line, ...(i ? { break: 1 } : {}) }));
const runs = (items: Txt[], options: Partial<IRunOptions> = {}) => items.flatMap(item => run(item.v, { ...options, ...(item.b ? { bold: true } : {}) }));
const line = { style: BorderStyle.SINGLE, size: 4, color: '9DB4AB' };
const borders = { top: line, bottom: line, left: line, right: line };

function table(block: Extract<Block, { t: 'table' }>) {
  const widths = block.widths.map(w => Math.round(w * PAGE / 100));
  const cell = (items: Txt[], column: number, header = false) => new TableCell({
    borders, width: { size: widths[column], type: WidthType.DXA }, margins: { top: 70, bottom: 70, left: 100, right: 100 },
    verticalAlign: header ? VerticalAlign.CENTER : VerticalAlign.TOP,
    ...(header || (block.labels && !column) ? { shading: { type: ShadingType.CLEAR, color: 'auto', fill: header ? 'DCEBE4' : 'F1F7F4' } } : {}),
    children: (items.length ? items : [{ v: '' }]).map(item => new Paragraph({ spacing: { after: 50 }, alignment: header ? AlignmentType.CENTER : AlignmentType.LEFT, children: runs([item], { size: 20, ...(header ? { bold: true } : {}) }) }))
  });
  return new Table({
    width: { size: PAGE, type: WidthType.DXA }, columnWidths: widths, layout: TableLayoutType.FIXED,
    rows: [
      ...(block.head ? [new TableRow({ tableHeader: true, cantSplit: true, children: block.head.map((v, i) => cell([{ v }], i, true)) })] : []),
      ...block.rows.map(row => new TableRow({ children: row.map((items, i) => cell(items, i)) }))
    ]
  });
}

export function buildDocx(blocks: Block[], title: string): Promise<Blob> {
  const children: (Paragraph | Table)[] = [];
  let pageBreak = false;
  const paragraph = (options: ConstructorParameters<typeof Paragraph>[0] & object) => { children.push(new Paragraph({ ...options, pageBreakBefore: pageBreak })); pageBreak = false; };
  for (const block of blocks) {
    if (block.t === 'break') pageBreak = true;
    else if (block.t === 'title') paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 160 }, children: runs([block.x], { bold: true, size: 28, color: GREEN }) });
    else if (block.t === 'h') paragraph({ keepNext: true, spacing: { before: 220, after: 90 }, children: runs([block.x], { bold: true, size: 24, color: GREEN }) });
    else if (block.t === 'sub') paragraph({ keepNext: true, spacing: { before: 140, after: 50 }, children: [...(block.num ? run(block.num + '. ', { bold: true }) : []), ...runs([block.x], { bold: true })] });
    else if (block.t === 'p') paragraph({ spacing: { after: 100 }, children: runs(block.x) });
    else if (block.t === 'ul' || block.t === 'ol') block.xs.forEach((item, i) => paragraph({ indent: { left: 460, hanging: 320 }, spacing: { after: 40 }, children: [...run((item.mark || (block.t === 'ol' ? i + 1 + '.' : '–')) + ' '), ...runs([item])] }));
    else if (block.t === 'lines') for (let i = 0; i < block.n; i++) paragraph({ spacing: { before: 200 }, border: { bottom: { ...line, space: 1 } }, children: run(' ') });
    else if (block.t === 'table') { if (pageBreak) paragraph({ children: [] }); children.push(table(block), new Paragraph({ spacing: { after: 60 }, children: [] })); }
  }
  return Packer.toBlob(new Document({
    title, creator: 'ЖИ көмекші',
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 850, bottom: 850, left: 850, right: 850 } } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ font: FONT, size: 18, color: '5A6A64', children: [PageNumber.CURRENT] })] })] }) },
      children
    }]
  }));
}
