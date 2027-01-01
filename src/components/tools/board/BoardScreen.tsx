import React, { useCallback, useEffect, useState } from 'react';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import type { Hang, Show } from '../../../lib/board/show';
import { ScreenShell } from '../screens/ScreenShell';
import { BoardCanvas } from './BoardCanvas';

export const barButton = 'flex h-12 min-w-12 items-center justify-center gap-1.5 rounded-full bg-black/75 px-4 text-sm font-bold text-white hover:bg-black';

/** The board over the whole screen: moves on by itself, arrow keys change the screen, Space holds it. */
export const BoardScreen: React.FC<{ show: Show; hang: Hang; label: string; first?: number; onClose: () => void }> = ({ show, hang, label, first = 0, onClose }) => {
  const [index, setIndex] = useState(first), [playing, setPlaying] = useState(true), count = show.scenes.length, at = Math.min(index, count - 1);
  const go = useCallback((by: number) => setIndex((now) => (now + by + count) % count), [count]);
  // Videos in notices play while their screen is showing. They stay silent, because a hall screen with sudden sound disturbs people.
  useEffect(() => { show.scenes.forEach((scene, i) => { const video = scene.kind === 'notice' ? scene.video : undefined; if (!video) return; if (i === at) { video.currentTime = 0; void video.play().catch(() => undefined); } else video.pause(); }); return () => show.scenes.forEach((scene) => { if (scene.kind === 'notice') scene.video?.pause(); }); }, [show, at]);
  return (
    <ScreenShell surface="bg-black text-white" label={label} onClose={onClose} overlay
      onKey={(event) => { if (event.key === 'ArrowRight' || event.key === 'PageDown') go(1); else if (event.key === 'ArrowLeft' || event.key === 'PageUp') go(-1); else if (event.key === ' ') { event.preventDefault(); setPlaying((on) => !on); } }}
      bar={count > 1 && <>
        <button type="button" aria-label="Previous screen" onClick={() => go(-1)} className={barButton}><SkipBack className="h-5 w-5" aria-hidden="true" /></button>
        <button type="button" onClick={() => setPlaying((on) => !on)} className={barButton}>{playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}{playing ? 'Hold' : 'Go on'}</button>
        <button type="button" aria-label="Next screen" onClick={() => go(1)} className={barButton}><SkipForward className="h-5 w-5" aria-hidden="true" /></button>
      </>}>
      <BoardCanvas show={show} index={at} playing={playing} onEnd={() => go(1)} turn={hang === 'left' || hang === 'right' ? hang : 'none'} className="absolute inset-0 -z-10 h-full w-full" />
    </ScreenShell>
  );
};
