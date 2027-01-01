import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { ghostButton } from './toolStyles';

/** Keys for a scoreboard that is in full screen, so nobody has to leave it to count. They do nothing on the normal page. */
export const useBoardKeys = (board: React.RefObject<HTMLElement | null>, onKey: (key: string) => void) => {
  const latest = useRef(onKey);
  useEffect(() => { latest.current = onKey; });
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (!board.current || document.fullscreenElement !== board.current || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      latest.current(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, [board]);
};

/** Shows the element in fullscreen, for a projector or a TV. Hidden where the browser cannot do it, such as an iPhone. */
export const FullscreenButton: React.FC<{ target: React.RefObject<HTMLElement | null> }> = ({ target }) => {
  const [on, setOn] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(typeof document !== 'undefined' && !!document.fullscreenEnabled);
    const change = () => setOn(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);
  if (!supported) return null;
  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await target.current?.requestFullscreen();
    } catch { /* the browser refused, nothing to do */ }
  };
  return <button type="button" onClick={() => void toggle()} className={ghostButton}>{on ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}{on ? 'Leave full screen' : 'Show on a big screen'}</button>;
};
