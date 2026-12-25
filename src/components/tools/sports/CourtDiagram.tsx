import React, { useMemo } from 'react';
import type { Margin, Variant } from '../../../lib/sports/courtData';
import type { AnnotateOptions } from '../../../lib/sports/annotate';
import { buildDiagram, diagramSvg } from '../../../lib/sports/diagram';

/**
 * The court drawn to scale with its measurements written on it. The markup is built from our own data only.
 * `fit` draws it to the width of its box (the preview panel) instead of keeping it 720px wide with a sideways scroll.
 */
const CourtDiagram: React.FC<{ variant: Variant; margin: Margin; label: string; clearCaption: string; annotate: AnnotateOptions; fit?: boolean; maxHeight?: string }> = ({ variant, margin, label, clearCaption, annotate, fit = false, maxHeight = '26rem' }) => {
  const svg = useMemo(() => diagramSvg(buildDiagram(variant, margin, clearCaption, { annotate }), label, `class="mx-auto block h-auto w-full rounded-xl border border-slate-200" style="max-height:${maxHeight}"`), [variant, margin, label, clearCaption, annotate, maxHeight]);
  if (fit) return <div dangerouslySetInnerHTML={{ __html: svg }} />;
  return <div className="overflow-x-auto"><div className="min-w-[720px]" dangerouslySetInnerHTML={{ __html: svg }} /></div>;
};

export default CourtDiagram;
