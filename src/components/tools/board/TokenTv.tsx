import React, { useEffect, useMemo, useRef, useState } from 'react';
import { readBoard, tokenScene, type TokenBoard } from '../../../lib/board/token';
import type { Show } from '../../../lib/board/show';
import { FullscreenButton } from '../shared/FullscreenButton';
import { ScreenShell } from '../screens/ScreenShell';
import { BoardCanvas } from './BoardCanvas';

/** Sends the board to the second window (the one on the TV) of the same computer. */
const CHANNEL = 'mdu-token-tv', TV_WINDOW = 'mdu-token-tv';
/** The second window is known by its name, which it keeps after a reload. */
export const isTvWindow = (): boolean => window.name === TV_WINDOW;
export function useTvLink(board: TokenBoard): { open: () => boolean } {
  const latest = useRef(board); latest.current = board; const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => { if (!('BroadcastChannel' in window)) return undefined; const link = new BroadcastChannel(CHANNEL); channel.current = link; link.onmessage = (event) => { if (event.data === 'hello') link.postMessage(latest.current); }; return () => { link.close(); channel.current = null; }; }, []);
  useEffect(() => { channel.current?.postMessage(board); }, [board]);
  return { open: () => !!window.open(`${window.location.pathname}${window.location.hash}`, TV_WINDOW, 'popup,width=1280,height=720') };
}
export const tokenShow = (board: TokenBoard): Show => ({ scenes: [tokenScene(board)], ticker: board.ticker.trim(), clock: board.clock });

/** The page in the second window: only the board, always the same as in the window with the buttons. */
export const TokenTvWindow: React.FC<{ start: TokenBoard }> = ({ start }) => {
  const [board, setBoard] = useState(start), show = useMemo(() => tokenShow(board), [board]), page = useRef<HTMLElement | null>(null);
  useEffect(() => { page.current = document.documentElement; if (!('BroadcastChannel' in window)) return undefined; const link = new BroadcastChannel(CHANNEL); link.onmessage = (event) => { const next = event.data === 'hello' ? null : readBoard(event.data); if (next) setBoard(next); }; link.postMessage('hello'); return () => link.close(); }, []);
  return (
    <ScreenShell surface="bg-black text-white" label="Token screen for the TV" onClose={() => window.close()} overlay bar={<span className="flex items-center gap-3 rounded-full bg-black/75 py-1 pl-4 pr-1 text-sm font-semibold text-white">Drag this window to the TV, then<span className="rounded-full bg-white"><FullscreenButton target={page} /></span></span>}>
      <BoardCanvas show={show} index={0} playing again={board.calls} className="absolute inset-0 -z-10 h-full w-full" />
      <p className="sr-only" aria-live="assertive">{show.scenes[0]!.kind === 'token' && show.scenes[0]!.counters.filter((c) => c.hot).map((c) => `${c.name} ${c.token}`).join()}</p>
    </ScreenShell>
  );
};
