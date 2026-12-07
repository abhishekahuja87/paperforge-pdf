import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Save, Undo2, Upload } from 'lucide-react';
import { ConfirmButton } from '../shared/ConfirmButton';
import { ToolNotes } from '../../common/ToolNotes';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { saveBlob } from '../../../lib/images/canvas';
import { fileStamp } from '../../../lib/pdf/naming';
import ui from '../../../locales/packs/auction.ui.en.json';
import { cleanAuction, emptyAuction, exportAuction, parseAuction, poolCsv, squadsCsv, type AuctionState } from '../../../lib/auction/engine';
import { LiveTab } from './LiveTab';
import { SetupTab } from './SetupTab';

const STORE = 'mdu-auction-v1';
const btn = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40';

function load(): AuctionState {
  try {
    const text = window.localStorage.getItem(STORE);
    return (text && cleanAuction(JSON.parse(text))) || emptyAuction();
  } catch { return emptyAuction(); }
}

/** A simple player auction for a community or club: purses, a max-bid rule, squads, second round, backup. Saved in this browser. */
export const AuctionBoard: React.FC = () => {
  const [state, setState] = useState<AuctionState>(load);
  const [past, setPast] = useState<AuctionState[]>([]);
  const [tab, setTab] = useState<'auction' | 'setup'>(() => (load().players.length ? 'auction' : 'setup'));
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
    <div className="space-y-3">
      <div className="rounded-[1.75rem] border border-slate-200 bg-[var(--theme-surface)] p-3 shadow-sm sm:p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1 basis-56">
            <p className="truncate text-base font-extrabold text-slate-900">{state.title || ui.top.untitled}</p>
            <p className="truncate text-xs text-slate-500">{state.organisers ? `${state.organisers} · ` : ''}{ui.top.saved}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={undo} disabled={past.length === 0} className={btn}><Undo2 className="h-4 w-4" aria-hidden="true" />{ui.top.undo}</button>
            <button type="button" onClick={() => save(exportAuction(state), 'backup', 'json', 'application/json')} className={btn}><Save className="h-4 w-4" aria-hidden="true" />{ui.top.export}</button>
            <button type="button" onClick={() => fileInput.current?.click()} className={btn}><Upload className="h-4 w-4" aria-hidden="true" />{ui.top.import}</button>
            <input ref={fileInput} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label={ui.top.import} onChange={(event) => { void onFile(event.target.files?.[0]); event.target.value = ''; }} />
            <button type="button" onClick={() => save(squadsCsv(state), 'squads', 'csv', 'text/csv')} disabled={!state.players.length} className={btn}><FileSpreadsheet className="h-4 w-4" aria-hidden="true" />{ui.top.csvSquads}</button>
            <button type="button" onClick={() => save(poolCsv(state), 'players', 'csv', 'text/csv')} disabled={!state.players.length} className={btn}><Download className="h-4 w-4" aria-hidden="true" />{ui.top.csvPool}</button>
          </div>
        </div>
        {(message || error) && <p role={error ? 'alert' : 'status'} className={`mt-2 text-sm font-semibold ${error ? 'text-red-700' : 'text-emerald-700'}`}>{error || message}</p>}
        <div role="tablist" aria-label={ui.top.untitled} className="mt-3 flex gap-1.5 border-t border-slate-100 pt-3">
          {(['auction', 'setup'] as const).map((id) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-10 rounded-xl px-5 text-sm font-bold ${tab === id ? 'bg-orange-600 text-white' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{ui.tabs[id]}</button>
          ))}
        </div>
      </div>

      {tab === 'auction' ? <LiveTab state={state} change={change} /> : <SetupTab state={state} change={edit} />}

      <div className="flex flex-wrap items-center gap-2">
        <ConfirmButton label={ui.top.reset} confirmLabel={ui.top.resetConfirm} onConfirm={() => { edit(emptyAuction()); setPast([]); setTab('setup'); }} disabled={!state.players.length && !state.title} />
      </div>
      <ToolNotes items={ui.notes} />
    </div>
  );
};

export default AuctionBoard;
