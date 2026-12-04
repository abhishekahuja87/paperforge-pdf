import React, { useLayoutEffect, useRef, useState } from 'react';
import { pageSize, runsOf, type Block, type Cell, type DocModel, type Para, type Run } from '../../../lib/docx/model';

const PAGE_PX = 600;
type Base = { bold?: boolean; italic?: boolean; color?: string; size?: number; caps?: boolean; spacing?: number; font?: string };
/** The document drawn as a page, from the same description that is saved as the Word file. Line breaks can differ a little in Word. */
const Page: React.FC<{ doc: DocModel }> = ({ doc }) => {
  const paper = pageSize(doc), px = PAGE_PX / paper.w, pt = (PAGE_PX / ((paper.w / 25.4) * 72)), margin = (doc.margin ?? 20) * px, base = (doc.size ?? 11) * pt;
  const run = (r: Run, key: string, b: Base) => {
    if (r.image) return <img key={key} src={r.image.url} alt="" style={{ width: r.image.w * px, height: r.image.h * px, objectFit: 'cover', display: 'inline-block', verticalAlign: 'top' }} />;
    const bold = r.bold ?? b.bold, italic = r.italic ?? b.italic, color = r.color ?? b.color, size = r.size ?? b.size, caps = r.caps ?? b.caps, spacing = r.spacing ?? b.spacing, font = r.font ?? b.font;
    return <span key={key} style={{ fontWeight: bold ? 700 : undefined, fontStyle: italic ? 'italic' : undefined, color: color ? `#${color}` : undefined, fontSize: size ? `${size * pt}px` : undefined, textTransform: caps ? 'uppercase' : undefined, letterSpacing: spacing ? `${spacing * pt}px` : undefined, fontFamily: font ? `${font}, sans-serif` : undefined, whiteSpace: 'pre-wrap' }}>{r.text}</span>;
  };
  /** Text before the first tab on the left, the rest pushed to the right, with dots between when the paragraph asks for them. */
  const tabbed = (p: Para, i: number | string) => {
    const left: Run[] = [], right: Run[] = [];
    let after = false;
    for (const r of runsOf(p.runs)) {
      const at = after ? -1 : r.text.indexOf('	');
      if (at < 0) { (after ? right : left).push(r); continue; }
      left.push({ ...r, text: r.text.slice(0, at) }); right.push({ ...r, text: r.text.slice(at + 1) }); after = true;
    }
    return (
      <span style={{ display: 'flex', alignItems: 'baseline', gap: 4 * pt }}>
        <span>{left.map((r, k) => run(r, `${i}-l${k}`, p))}</span>
        <span aria-hidden="true" style={{ flex: 1, borderBottom: p.leader ? `${Math.max(1, pt)}px dotted #8C8C8C` : undefined }} />
        <span style={{ textAlign: 'right' }}>{right.map((r, k) => run(r, `${i}-r${k}`, p))}</span>
      </span>
    );
  };
  const para = (p: Para, i: number | string) => (
    <div key={i} style={{ textAlign: p.align === 'both' ? 'justify' : p.align, fontSize: `${(p.size ?? doc.size ?? 11) * pt}px`, fontWeight: p.bold || p.style ? 700 : undefined, fontStyle: p.italic ? 'italic' : undefined, color: p.color ? `#${p.color}` : undefined, fontFamily: p.font ? `${p.font}, sans-serif` : undefined, textTransform: p.caps ? 'uppercase' : undefined, letterSpacing: p.spacing ? `${p.spacing * pt}px` : undefined, marginTop: (p.before ?? 0) * pt, marginBottom: (p.after ?? 6) * pt, position: 'relative', borderBottom: p.rule ? `1px solid #${p.rule}` : undefined, background: p.fill ? `#${p.fill}` : undefined, paddingTop: p.fill ? 4 * pt : undefined, paddingRight: p.fill ? 6 * pt : undefined, paddingBottom: p.fill ? 4 * pt : p.rule ? 1 : undefined, paddingLeft: p.bar ? 8 * pt : p.fill ? 6 * pt : (p.indent ?? 0) * pt + (p.bullet ? 14 * pt : 0), borderLeft: p.bar ? `${4 * pt}px solid #${p.bar}` : undefined, minHeight: runsOf(p.runs).every((r) => !r.text && !r.image) ? base * 0.4 : undefined }}>
      {p.bullet && <span style={{ position: 'absolute', left: 3 * pt }}>•</span>}
      {p.tabRight ? tabbed(p, i) : runsOf(p.runs).map((r, k) => run(r, `${i}-${k}`, p))}
    </div>
  );
  const cellBody = (c: Cell, key: string) => (c.blocks && c.blocks.length
    ? c.blocks.map((p, n) => para({ align: c.align, color: c.color, size: c.size, bold: c.bold, ...p }, `${key}-${n}`))
    : runsOf(c.runs).map((x, q) => run(x, `${key}-${q}`, c)));
  const table = (b: Extract<Block, { type: 'table' }>, i: number) => {
    const total = b.widths.reduce((a, c) => a + c, 0) || 1, pad = (b.pad ?? 4) * pt;
    const edge = (c: Cell, side: 'top' | 'bottom' | 'left' | 'right') => { if (c.edges) { const e = c.edges[side]; return e ? `${Math.max(1, e.size * pt)}px ${e.dashed ? 'dashed' : 'solid'} #${e.color}` : undefined; } return b.lines ? `1px solid #${b.lines}` : undefined; };
    return (
      <table key={i} style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', marginBottom: 2 * pt }}>
        <colgroup>{b.widths.map((w, k) => <col key={k} style={{ width: `${(w / total) * 100}%` }} />)}</colgroup>
        <tbody>{b.rows.map((row, r) => <tr key={r} style={{ height: b.heights?.[r] ? b.heights[r]! * pt : undefined }}>{row.map((c, k) => <td key={k} colSpan={c.span && c.span > 1 ? c.span : undefined} style={{ padding: `${2 * pt}px ${pad}px`, borderTop: edge(c, 'top'), borderBottom: edge(c, 'bottom'), borderLeft: edge(c, 'left'), borderRight: edge(c, 'right'), background: c.fill ? `#${c.fill}` : undefined, textAlign: c.align === 'both' ? 'justify' : c.align, fontSize: `${(c.size ?? doc.size ?? 11) * pt}px`, fontWeight: c.bold ? 700 : undefined, color: c.color ? `#${c.color}` : undefined, verticalAlign: c.valign === 'center' ? 'middle' : c.valign ?? 'top', wordBreak: 'break-word' }}>{cellBody(c, `${r}-${k}`)}</td>)}</tr>)}</tbody>
      </table>
    );
  };
  const toc = (b: Extract<Block, { type: 'toc' }>, i: number) => (
    <div key={i} style={{ marginBottom: 6 * pt }}>{b.entries.map((e, k) => <div key={k} style={{ paddingLeft: (e.level - 1) * 14 * pt, marginBottom: 3 * pt }}>{e.text}</div>)}</div>
  );
  return (
    <div className="shadow-sm" style={{ width: PAGE_PX, minHeight: PAGE_PX * (paper.h / paper.w) * 0.5, padding: margin, background: doc.background ? `#${doc.background}` : '#fff', fontFamily: `${doc.font ?? 'Calibri'}, Carlito, Arial, sans-serif`, fontSize: base, lineHeight: 1.25, color: '#111' }}>
      {doc.blocks.map((b, i) => (b.type === 'p' ? para(b, i) : b.type === 'table' ? table(b, i) : b.type === 'toc' ? toc(b, i) : <hr key={i} className="my-4 border-dashed" />))}
      {doc.footer && <p style={{ marginTop: 18 * pt, textAlign: 'center', fontSize: 7 * pt, color: '#8C8C8C' }}>{doc.footer}</p>}
    </div>
  );
};

/** The page shrunk to the width it is given, so it never needs sideways scrolling. At most `max` times its natural size. */
const FitPage: React.FC<{ doc: DocModel; max: number; minScale?: number }> = ({ doc, max, minScale = 0 }) => {
  const frame = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1), [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const f = frame.current, n = inner.current; if (!f || !n) return undefined;
    const update = () => { setScale(Math.max(minScale, Math.min(max, f.clientWidth / PAGE_PX))); setHeight(n.offsetHeight); };
    update();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(update); ro.observe(f); ro.observe(n);
    return () => ro.disconnect();
  }, [max, minScale, doc]);
  return (
    <div ref={frame} style={{ width: '100%', height: height * scale }}>
      <div ref={inner} style={{ width: PAGE_PX, transform: `scale(${scale})`, transformOrigin: 'top left' }}><Page doc={doc} /></div>
    </div>
  );
};

/** The document drawn as a page that fits the panel, from the same description that is saved as the Word file. Line breaks can differ a little in Word. */
export const DocPreview: React.FC<{ doc: DocModel; box?: string }> = ({ doc, box = 'rounded-xl bg-slate-100 p-2 sm:p-4' }) => (
  <div className={box}><FitPage doc={doc} max={1} /></div>
);

/** The same page as large as the screen allows, for the Full screen view (pinch to zoom on a phone). */
export const DocLarge: React.FC<{ doc: DocModel }> = ({ doc }) => (
  <div className="mx-auto" style={{ width: 'min(100%, 1000px)' }}><FitPage doc={doc} max={1.7} /></div>
);
