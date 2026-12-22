import React, { useEffect, useRef, useState } from 'react';

/**
 * A page that is drawn at a fixed width (for example 794 px for A4) shrunk to the width of the box it sits in, so a
 * full page preview fits a side panel. The box takes the shrunk height, so nothing below it is pushed or covered.
 */
export const FitPage: React.FC<{ width: number; children: React.ReactNode; className?: string }> = ({ width, children, className = '' }) => {
  const frame = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });
  useEffect(() => {
    const outer = frame.current, page = inner.current;
    if (!outer || !page || typeof ResizeObserver === 'undefined') return undefined;
    const update = () => { const scale = Math.min(1, outer.clientWidth / width); setFit({ scale, height: page.scrollHeight * scale }); };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(outer); observer.observe(page);
    return () => observer.disconnect();
  }, [width]);
  return (
    <div ref={frame} className={`w-full overflow-hidden ${className}`} style={{ height: fit.height || undefined }}>
      <div ref={inner} style={{ width, transform: `scale(${fit.scale})`, transformOrigin: 'top left' }}>{children}</div>
    </div>
  );
};
