import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, FileSpreadsheet, Save, Undo2, Upload } from 'lucide-react';
import { ConfirmButton } from '../shared/ConfirmButton';
import { ToolNotes } from '../../common/ToolNotes';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { saveBlob } from '../../../lib/images/canvas';
import { fileStamp } from '../../../lib/pdf/naming';
import ui from '../../../locales/packs/auction.ui.en.json';
import { cleanAuction, exportAuction, parseAuction, poolCsv, squadsCsv, type AuctionState } from '../../../lib/auction/engine';
import { myAuction } from '../../../lib/auction/preset';
import { FinalTab } from './FinalTab';
import { LiveTab } from './LiveTab';
import { SetupTab } from './SetupTab';

const STORE = 'mdu-auction-v1';
const btn = 'inline-flex items-center gap-1 text-xs font-semibold text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-orange-800 disabled:no-underline disabled:opacity-40';

function load(): AuctionState {
  try {
    const text = window.localStorage.getItem(STORE);
    return (text && cleanAuction(JSON.parse(text))) || myAuction();
  } catch { return myAuction(); }
}

/** A simple player auction for a community or club: purses, a max-bid rule, squads, second round, backup. Saved in this browser. */
export const AuctionBoard: React.FC = () => {
  const [state, setState] = useState<AuctionState>(load);
  const [past, setPast] = useState<AuctionState[]>([]);
  const [tab, setTab] = useState<'auction' | 'setup' | 'final'>(() => (load().players.length ? 'auction' : 'setup'));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => { try { window.localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* storage full or blocked */ } }, [state]);

  /** Auction steps (a bid, a sale, putting a player back) can be undone; typing in Setup is not tracked step by step. */
  const change = useCallback((next: AuctionState) => {
    setState((current) => { if (next === current) return current; setPast((list) => [...list.slice(-99), current]); return next; });
    setMessage(''); setError('');
  }, []);
  const edit = useCallback((next: AuctionState) => { setState(next); setMessage(''); setError(''); }, []);
  const undo = () => setPast((list) => { const last = list[list.length - 1]; if (last) setState(last); return list.slice(0, -1); });

  const name = (kind: string, ext: string) => `${(state.title || 'auction').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'auction'}_${kind}_${fileStamp()}.${ext}`;
  const save = (text: string, kind: string, ext: string, type: string) => saveBlob(bytesToBlob(new TextEncoder().encode(text), type), name(kind, ext));
  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const parsed = parseAuction(await file.text());
    if (!parsed) { setError(ui.top.badFile); setMessage(''); return; }
    edit(parsed); setPast([]); setMessage(ui.top.restored); setTab(parsed.players.length ? 'auction' : 'setup');
  };

  return (
    <div className="space-y-3 xl:relative xl:left-1/2 xl:w-[96vw] xl:-translate-x-1/2">
      <div className="rounded-2xl border border-slate-200 bg-[var(--theme-surface)] px-2.5 py-1.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div role="tablist" aria-label={ui.top.untitled} className="flex gap-1.5">
            {(['setup', 'auction', 'final'] as const).map((id, index) => (
              <React.Fragment key={id}>
                {index > 0 && <ArrowRight className="h-4 w-4 shrink-0 self-center text-slate-400" aria-hidden="true" />}
                <button type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-10 rounded-xl px-4 text-sm font-bold ${tab === id ? 'bg-orange-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}><span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-xs">{index + 1}</span>{ui.tabs[id]}</button>
              </React.Fragment>
            ))}
          </div>
          <div className="min-w-0 flex-1 basis-40">
            <p className="truncate text-sm font-extrabold text-slate-900">{state.title || ui.top.untitled}</p>
            <p className="hidden truncate text-[11px] text-slate-500 lg:block">{state.organisers ? `${state.organisers} · ` : ''}{ui.top.saved}</p>
          </div>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
            <button type="button" onClick={undo} disabled={past.length === 0} className={btn}><Undo2 className="h-3 w-3" aria-hidden="true" />{ui.top.undo}</button>
            <button type="button" onClick={() => save(exportAuction(state), 'backup', 'json', 'application/json')} className={btn}><Save className="h-3 w-3" aria-hidden="true" />{ui.top.export}</button>
            <button type="button" onClick={() => fileInput.current?.click()} className={btn}><Upload className="h-3 w-3" aria-hidden="true" />{ui.top.import}</button>
            <input ref={fileInput} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label={ui.top.import} onChange={(event) => { void onFile(event.target.files?.[0]); event.target.value = ''; }} />
            <button type="button" onClick={() => save(squadsCsv(state), 'squads', 'csv', 'text/csv')} disabled={!state.players.length} className={btn}><FileSpreadsheet className="h-3 w-3" aria-hidden="true" />{ui.top.csvSquads}</button>
            <button type="button" onClick={() => save(poolCsv(state), 'players', 'csv', 'text/csv')} disabled={!state.players.length} className={btn}><Download className="h-3 w-3" aria-hidden="true" />{ui.top.csvPool}</button>
          </div>
        </div>
        {(message || error) && <p role={error ? 'alert' : 'status'} className={`mt-2 text-sm font-semibold ${error ? 'text-red-700' : 'text-emerald-700'}`}>{error || message}</p>}
      </div>

      {tab === 'auction' ? <LiveTab state={state} change={change} /> : tab === 'final' ? <FinalTab state={state} change={change} /> : <SetupTab state={state} change={edit} replace={change} />}

      <div className="flex flex-wrap items-center gap-2">
        <ConfirmButton compact label={ui.top.reset} confirmLabel={ui.top.resetConfirm} onConfirm={() => { change(myAuction()); setTab('auction'); }} />
      </div>
      <ToolNotes items={ui.notes} />
    </div>
  );
};

export default AuctionBoard;
