import React, { useEffect, useRef } from 'react';
import { facesOf, onPictures, type Turn } from '../../../lib/board/paint';
import { ShowPainter, tickerAt, type Show } from '../../../lib/board/show';
import { loadFaces } from '../../../lib/board/text';
import { sceneWords } from '../../../lib/board/words';

interface Props {
  show: Show;
  index: number;
  /** Runs through the screens with movement. Off: the finished picture of one screen. */
  playing: boolean;
  onEnd?: () => void;
  /** A new value starts the movement of this screen again (a new token call). */
  again?: number;
  turn?: Turn;
  /** The longest side of the drawing in pixels; more is not visible on a TV and only slows it down. */
  most?: number;
  className?: string;
  style?: React.CSSProperties;
}

/** The board, drawn live. The same painter makes the video and the pictures, so this is exactly what people get. */
export const BoardCanvas: React.FC<Props> = ({ show, index, playing, onEnd, again = 0, turn = 'none', most = 2560, className, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const now = useRef({ show, index, playing, onEnd }); now.current = { show, index, playing, onEnd };
  const start = useRef(0);
  useEffect(() => { start.current = performance.now(); }, [index, playing, again]);
  const faces = show.scenes.map((scene) => facesOf(scene).join()).join();
  const redraw = useRef<() => void>(() => undefined);
  useEffect(() => { let live = true; void loadFaces(now.current.show.scenes.flatMap(facesOf)).then(() => { if (live) redraw.current(); }); return () => { live = false; }; }, [faces]);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return undefined;
    const painter = new ShowPainter(canvas, turn); redraw.current = () => painter.reset();
    const size = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
      const k = Math.min(window.devicePixelRatio || 1, most / Math.max(w, h)), width = Math.round(w * k), height = Math.round(h * k);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; painter.reset(); }
    };
    size(); const watch = new ResizeObserver(size); watch.observe(canvas); const stop = onPictures(() => painter.reset());
    let frame = 0; const loop = () => {
      frame = requestAnimationFrame(loop); const { show: s, index: i, playing: on, onEnd: end } = now.current, scene = s.scenes[i]; if (!scene) return;
      // A large view of the same board is open: only that one runs, or both would move the screens on.
      if (!canvas.closest('[role=dialog]') && document.querySelector('[role=dialog][aria-modal=true] canvas')) return;
      const t = on ? (performance.now() - start.current) / 1000 : Infinity;
      if (on && t >= scene.seconds && s.scenes.length > 1) { start.current = performance.now(); end?.(); return; }
      painter.paint(s, i, t, s.ticker ? tickerAt(s.ticker, turn === 'none' ? canvas.width : canvas.height, turn === 'none' ? canvas.height : canvas.width, performance.now() / 1000) : 0, s.clock ? new Date() : undefined);
    };
    loop();
    return () => { cancelAnimationFrame(frame); watch.disconnect(); stop(); };
  }, [turn, most]);
  return <canvas ref={ref} role="img" aria-label={sceneWords(show.scenes[index])} className={className} style={style} />;
};
