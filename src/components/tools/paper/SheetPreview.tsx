import React, { useEffect, useMemo, useState } from 'react';
import { getOutline, isOutline, loadOutline, onOutlineLoaded, outlinePath } from '../../../lib/paper/outlineFont';
import type { FontId, Item, Sheet } from '../../../lib/paper/geometry';

/** Groups items with the same look into one path each, so thousands of dots stay a handful of elements. */
function groupPaths(items: Item[]): { key: string; d: string; kind: 'line' | 'dot' | 'ring'; color: string; width: number; dash?: [number, number] }[] {
  const groups = new Map<string, { key: string; d: string; kind: 'line' | 'dot' | 'ring'; color: string; width: number; dash?: [number, number] }>();
  const add = (key: string, kind: 'line' | 'dot' | 'ring', color: string, width: number, dash: [number, number] | undefined, segment: string) => {
    const group = groups.get(key);
    if (group) group.d += segment;
    else groups.set(key, { key, d: segment, kind, color, width, dash });
  };
  for (const item of items) {
    if (item.t === 'line') add(`l|${item.c}|${item.w}|${item.dash?.join(',') ?? ''}`, 'line', item.c, item.w, item.dash, `M${item.x1} ${item.y1}L${item.x2} ${item.y2}`);
    else if (item.t === 'dot') add(`d|${item.c}|${item.r}`, 'dot', item.c, item.r, undefined, `M${item.x - item.r} ${item.y}a${item.r} ${item.r} 0 1 0 ${item.r * 2} 0a${item.r} ${item.r} 0 1 0 ${-item.r * 2} 0`);
    else if (item.t === 'ring') add(`r|${item.c}|${item.w}|${item.r}`, 'ring', item.c, item.w, undefined, `M${item.x - item.r} ${item.y}a${item.r} ${item.r} 0 1 0 ${item.r * 2} 0a${item.r} ${item.r} 0 1 0 ${-item.r * 2} 0`);
  }
  return [...groups.values()];
}

const FAMILY: Record<FontId, string> = { sans: 'Helvetica, Arial, sans-serif', serif: '"Times New Roman", Times, serif', mono: '"Courier New", Courier, monospace', rounded: 'Helvetica, Arial, sans-serif', elegant: '"Times New Roman", Times, serif', hand: 'Helvetica, Arial, sans-serif' };

interface Props { sheet: Sheet; pageLabel: string | null; id: string   /** Tallest the page may be drawn on a wide screen, as a CSS length (default 78vh). */
  desktopHeight?: string;
  /** Fit the page to this height on every screen size, for the full-screen view (replaces the phone and desktop sizes). */
  fitHeight?: string;
}

/** Live preview: the page drawn in millimetres, so what you see is what the PDF contains. */
export const SheetPreview: React.FC<Props> = ({ sheet, pageLabel, id, desktopHeight = '78vh', fitHeight }) => {
  const paths = useMemo(() => groupPaths(sheet.fixed), [sheet.fixed]);
  const texts = sheet.fixed.filter((item): item is Extract<Item, { t: 'text' }> => item.t === 'text');
  const rects = sheet.fixed.filter((item): item is Extract<Item, { t: 'rect' }> => item.t === 'rect');
  const pictures = sheet.fixed.filter((item): item is Extract<Item, { t: 'image' }> => item.t === 'image');
  const number = sheet.pageNumber;
  // Typefaces drawn as outlines load on first use; until then the text shows in the plain font, then the page redraws.
  const [, setLoaded] = useState(0);
  useEffect(() => onOutlineLoaded(() => setLoaded((n) => n + 1)), []);
  const used = useMemo(() => Array.from(new Set(texts.map((item) => item.font).filter(isOutline))), [texts]);
  useEffect(() => { used.forEach((font) => { void loadOutline(font); }); }, [used]);
  const ratio = sheet.width / sheet.height;
  return (
    <>
    {!fitHeight && <style>{`@media screen and (min-width:1024px){#${id}{width:min(100%,calc(${desktopHeight} * ${ratio.toFixed(4)}))!important}}`}</style>}
    <svg id={id} role="img" aria-label="Preview of the paper" viewBox={`0 0 ${sheet.width} ${sheet.height}`} className="mx-auto block h-auto bg-white" style={{ aspectRatio: `${sheet.width} / ${sheet.height}`, width: fitHeight ? `min(100%, calc(${fitHeight} * ${ratio.toFixed(4)}))` : `min(100%, ${(ratio * 46).toFixed(2)}vh)`, boxShadow: '0 1px 6px rgba(15, 23, 42, 0.28)' }}>
      <rect width={sheet.width} height={sheet.height} fill="#ffffff" />
      {rects.map((item, index) => <rect key={`r${index}`} x={item.x} y={item.y} width={item.w} height={item.h} fill={item.c} />)}
      {pictures.map((item, index) => (item.cover
        ? <svg key={`i${index}`} x={item.x} y={item.y} width={item.w} height={item.h} overflow="hidden"><image href={item.src} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" /></svg>
        : <image key={`i${index}`} href={item.src} x={item.x} y={item.y} width={item.w} height={item.h} preserveAspectRatio="xMidYMid meet" />))}
      {paths.map((group) => (
        group.kind === 'line' ? (
          <path key={group.key} d={group.d} stroke={group.color} strokeWidth={group.width} strokeLinecap="butt" strokeDasharray={group.dash?.join(' ')} fill="none" />
        ) : group.kind === 'dot' ? (
          <path key={group.key} d={group.d} fill={group.color} />
        ) : (
          <path key={group.key} d={group.d} stroke={group.color} strokeWidth={group.width} fill="none" />
        )
      ))}
      {texts.map((item, index) => {
        const outline = getOutline(item.font);
        if (outline) return <path key={index} d={outlinePath(item.bold ? outline.bold : outline.regular, item.text, item.size, item.x, item.y, item.anchor)} fill={item.c} />;
        return (
        <text key={index} x={item.x} y={item.y} fontSize={item.size * 0.3528} fill={item.c} fontWeight={item.bold ? 700 : 400} textAnchor={item.anchor ?? 'start'} fontFamily={FAMILY[(isOutline(item.font) ? 'hand' : (item.font ?? 'sans')) as FontId]}>{item.text}</text>
        );
      })}
      {number && pageLabel && <text x={number.x} y={number.y} fontSize={number.size * 0.3528} fill={number.c} textAnchor={number.anchor} fontFamily="Helvetica, Arial, sans-serif">{pageLabel}</text>}
    </svg>
    </>
  );
};
