import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { paintPage, type Built } from '../../../lib/whatsapp/layout';

const GAP = 12;

const PageCanvas: React.FC<{ built: Built; index: number; width: number; height: number }> = ({ built, index, width, height }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current, ctx = element?.getContext('2d'); if (!element || !ctx) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    element.width = Math.round(width * scale); element.height = Math.round(height * scale);
    ctx.setTransform(element.width / built.width, 0, 0, element.width / built.width, 0, 0);
    paintPage(ctx, built, index);
  }, [built, index, width, height]);
  return <canvas ref={canvas} aria-hidden="true" style={{ width, height }} className="block rounded border border-slate-200 bg-white" />;
};

/**
 * Every page one below the other in a box that scrolls. Only the pages in view are drawn, so a chat of thousands of
 * pages scrolls as easily as a short one. `jump` moves to a page (a new object each time).
 */
export const ScrollPages: React.FC<{ built: Built; label: string; className: string; jump?: { page: number } | null; onPage?: (page: number) => void }> = ({ built, label, className, jump, onPage }) => {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const element = box.current; if (!element) return undefined;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const watcher = new ResizeObserver(measure); watcher.observe(element);
    return () => watcher.disconnect();
  }, []);
  const total = built.pages.length, height = Math.round(size.width * built.height / built.width), step = height + GAP;
  const ready = size.width > 0;
  useEffect(() => { if (jump && ready && box.current) box.current.scrollTop = jump.page * step; /* only when a jump is asked for */ }, [jump]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = ready ? Math.min(total - 1, Math.max(0, Math.floor((top + size.height / 2) / step))) : 0;
  useEffect(() => { onPage?.(current); }, [current, onPage]);
  const first = ready ? Math.max(0, Math.floor(top / step) - 1) : 0;
  const last = ready ? Math.min(total - 1, Math.ceil((top + size.height) / step)) : -1;
  return (
    <div ref={box} role="region" aria-label={label} tabIndex={0} onScroll={(event) => setTop(event.currentTarget.scrollTop)} className={`overflow-y-auto overscroll-contain rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${className}`}>
      <div className="relative" style={{ height: ready ? total * step - GAP : undefined }}>
        {Array.from({ length: Math.max(0, last - first + 1) }, (_, n) => first + n).map((index) => (
          <div key={index} className="absolute left-0" style={{ top: index * step }}><PageCanvas built={built} index={index} width={size.width} height={height} /></div>
        ))}
      </div>
    </div>
  );
};
