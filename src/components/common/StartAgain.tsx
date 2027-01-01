import React, { createContext, useCallback, useContext, useState } from 'react';

const RestartContext = createContext<() => void>(() => undefined);

/**
 * Start again means everything goes back to how the page first opened: what the tool kept in this browser (cleared by
 * the tool's own onClear) and everything it holds only in memory, such as a photo, a logo, marked dates or typed text.
 * `ToolLayout` wraps every tool in this boundary; `restart` draws the tool again from scratch.
 *
 * It waits a moment first: saved values are written to the browser just after each change, so drawing the tool again in
 * the same moment would read the old values back. A shared-settings link in the address (#paper=...) is dropped too, or it
 * would fill the tool in again; the option of a display tool (#token) stays.
 */
export const StartAgainBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [round, setRound] = useState(0);
  const restart = useCallback(() => {
    window.setTimeout(() => {
      if (window.location.hash.includes('=')) window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
      setRound((n) => n + 1);
    }, 50);
  }, []);
  return <RestartContext.Provider value={restart}><React.Fragment key={round}>{children}</React.Fragment></RestartContext.Provider>;
};

/** Draws the tool again from its defaults (see StartAgainBoundary). Call it after clearing what the tool saved. */
export const useRestartTool = (): (() => void) => useContext(RestartContext);
