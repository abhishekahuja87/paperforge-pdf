import React, { useLayoutEffect, useRef } from 'react';

/**
 * An audio player that carries on from the same moment when its sound changes, so moving a slider or switching
 * between Original and With your settings while it plays is heard straight away, without pressing play again.
 */
export const SwapPlayer: React.FC<{ src: string; label: string; loop?: boolean }> = ({ src, label, loop = false }) => {
  const player = useRef<HTMLAudioElement>(null);
  const state = useRef({ playing: false, time: 0 });
  useLayoutEffect(() => {
    const element = player.current;
    const { playing, time } = state.current;
    if (!element || !playing) return;
    element.currentTime = time;
    void element.play().catch(() => undefined);
  }, [src]);
  return (
    <audio ref={player} controls loop={loop} src={src} className="w-full" aria-label={label}
      onPlay={() => { state.current.playing = true; }}
      onPause={() => { state.current.playing = false; }}
      onEnded={() => { state.current = { playing: false, time: 0 }; }}
      onTimeUpdate={(event) => { state.current.time = event.currentTarget.currentTime; }} />
  );
};

export default SwapPlayer;
