import React from 'react';
import type { TimedSlide } from '../../../lib/screens/timed';

const COLOUR = { work: 'bg-green-500', rest: 'bg-blue-500', setRest: 'bg-indigo-700', ready: 'bg-orange-400' } as const;
type Kind = keyof typeof COLOUR;
const kindOf = (slide: TimedSlide): Kind | null => (slide.seconds <= 0 ? null : slide.tone === 'work' ? 'work' : slide.tone === 'ready' ? 'ready' : slide.title === 'Set rest' ? 'setRest' : slide.tone === 'rest' ? 'rest' : null);
const LABEL: Record<Kind, string> = { work: 'Work', rest: 'Rest', setRest: 'Rest between sets', ready: 'Get ready' };

/** The whole timer as one coloured bar, so the person can see the shape of the session before starting. Long timers are drawn in coarser blocks. */
export const PlanStrip: React.FC<{ slides: TimedSlide[] }> = ({ slides }) => {
  const parts = slides.flatMap((slide) => { const kind = kindOf(slide); return kind ? [{ kind, seconds: slide.seconds }] : []; });
  if (parts.length === 0) return null;
  const group = Math.max(1, Math.ceil(parts.length / 150));
  const blocks: Array<{ kind: Kind; seconds: number }> = [];
  for (let at = 0; at < parts.length; at += group) {
    const chunk = parts.slice(at, at + group);
    blocks.push({ kind: chunk[0]!.kind, seconds: chunk.reduce((sum, part) => sum + part.seconds, 0) });
  }
  const used = (Object.keys(COLOUR) as Kind[]).filter((kind) => parts.some((part) => part.kind === kind));
  return (
    <div className="space-y-1.5">
      <div role="img" aria-label={`The timer in order: ${used.map((kind) => LABEL[kind].toLowerCase()).join(', ')}`} className="flex h-3 w-full gap-px overflow-hidden rounded-full bg-stone-100">
        {blocks.map((block, index) => <span key={index} className={COLOUR[block.kind]} style={{ flex: `${block.seconds} 1 0`, minWidth: 1 }} />)}
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-stone-600">
        {used.map((kind) => <li key={kind} className="flex items-center gap-1"><span className={`h-2 w-2 rounded-full ${COLOUR[kind]}`} aria-hidden="true" />{LABEL[kind]}</li>)}
      </ul>
    </div>
  );
};
