import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Lock, ShieldCheck, Upload } from 'lucide-react';
import { ConfirmButton } from '../shared/ConfirmButton';
import { ShareFileButton } from '../../common/ShareFileButton';
import { ToolNotes } from '../../common/ToolNotes';
import { bytesToBlob } from '../../../lib/pdf/toBlob';
import { saveBlob } from '../../../lib/images/canvas';
import { fileStamp } from '../../../lib/pdf/naming';
import ui from '../../../locales/packs/desk.ui.en.json';
import { EMPTY_DESK, cleanDesk, exportJson, mergeDesk, parseBackup, type DeskData } from '../../../lib/desk/notes';
import { deriveKey, isSealed, lockSupported, newSalt, open, seal } from '../../../lib/desk/lock';
import { NotesTab } from './NotesTab';

const STORE = 'mdu-desk-v1';
const BACKUP = 'mdu-desk-backup-v1';
const IDLE_MS = 5 * 60 * 1000;
const STALE_DAYS = 14;
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
const read = (key: string) => { try { return window.localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { window.localStorage.setItem(key, value); } catch { /* storage full or blocked */ } };
const dateText = (time: number) => new Date(time).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const button = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-40';
const input = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200';

type Phase = 'loading' | 'locked' | 'open';
interface Held { key: CryptoKey; salt: Uint8Array }

function firstLoad(): { phase: Phase; data: DeskData } {
  const text = read(STORE);
  if (!text) return { phase: 'open', data: EMPTY_DESK };
  try {
    const raw: unknown = JSON.parse(text);
    if (isSealed(raw)) return { phase: 'locked', data: EMPTY_DESK };
    return { phase: 'open', data: cleanDesk(raw) ?? EMPTY_DESK };
  } catch {
    return { phase: 'open', data: EMPTY_DESK };
  }
}

/** MyDailyUtilsDesk: a bookmarkable home for your notes (more tabs follow). Everything stays in this browser; an optional PIN scrambles it. */
export const DeskPage: React.FC = () => {
  const start = useRef(firstLoad());
  const [phase, setPhase] = useState<Phase>(start.current.phase);
  const [data, setDataState] = useState<DeskData>(start.current.data);
  const [held, setHeld] = useState<Held | null>(null);
  const heldRef = useRef<Held | null>(null);
  const [lastBackup, setLastBackup] = useState<number>(() => Number(read(BACKUP)) || 0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<DeskData | null>(null);
  const [panel, setPanel] = useState<'none' | 'set'>('none');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [unlockPin, setUnlockPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [kept, setKept] = useState<boolean | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const dirty = useRef(false);
  heldRef.current = held;

  const setData = useCallback((change: (current: DeskData) => DeskData) => { dirty.current = true; setDataState(change); }, []);

  // Ask the browser to keep this data when space is short (a quiet request; the answer is shown in the notes below).
  useEffect(() => { void navigator.storage?.persist?.().then(setKept).catch(() => setKept(null)); }, []);

  // Save a moment after the last change. A locked desk is encrypted first.
  useEffect(() => {
    if (phase !== 'open' || !dirty.current) return undefined;
    const id = window.setTimeout(() => {
      const text = exportJson(data);
      const current = heldRef.current;
      if (!current) { write(STORE, text); dirty.current = false; return; }
      void seal(current.key, current.salt, text).then((sealed) => { write(STORE, JSON.stringify(sealed)); dirty.current = false; });
    }, 250);
    return () => window.clearTimeout(id);
  }, [data, phase]);

  // Lock again after a few minutes without use.
  const lockNow = useCallback((auto = false) => {
    if (!heldRef.current) return;
    setHeld(null); setDataState(EMPTY_DESK); setPhase('locked'); setUnlockPin(''); setError(''); setMessage(auto ? ui.lock.autoLocked : '');
  }, []);
  useEffect(() => {
    if (phase !== 'open' || !held) return undefined;
    let id = window.setTimeout(() => lockNow(true), IDLE_MS);
    const reset = () => { window.clearTimeout(id); id = window.setTimeout(() => lockNow(true), IDLE_MS); };
    const events = ['pointerdown', 'keydown', 'scroll'] as const;
    events.forEach((name) => window.addEventListener(name, reset, { passive: true }));
    return () => { window.clearTimeout(id); events.forEach((name) => window.removeEventListener(name, reset)); };
  }, [phase, held, lockNow]);

  const unlock = async () => {
    const text = read(STORE);
    if (!text) return;
    setBusy(true); setError('');
    try {
      const raw: unknown = JSON.parse(text);
      if (!isSealed(raw)) { setPhase('open'); return; }
      const opened = await open(raw, unlockPin);
      const parsed = opened ? cleanDesk(JSON.parse(opened.text)) : null;
      if (!opened || !parsed) { setError(ui.lock.wrong); return; }
      dirty.current = false; setDataState(parsed); setHeld({ key: opened.key, salt: opened.salt }); setPhase('open'); setUnlockPin(''); setMessage('');
    } finally { setBusy(false); }
  };

  const turnOnLock = async () => {
    setError('');
    if (pin.length < 4) { setError(ui.lock.short); return; }
    if (pin !== pin2) { setError(ui.lock.mismatch); return; }
    setBusy(true);
    try {
      const salt = newSalt();
      const key = await deriveKey(pin, salt);
      write(STORE, JSON.stringify(await seal(key, salt, exportJson(data))));
      setHeld({ key, salt }); setPanel('none'); setPin(''); setPin2(''); setMessage(ui.lock.on);
    } finally { setBusy(false); }
  };

  const removeLock = () => { write(STORE, exportJson(data)); setHeld(null); setMessage(''); };
  const erase = () => { try { window.localStorage.removeItem(STORE); } catch { /* ignore */ } dirty.current = false; setHeld(null); setDataState(EMPTY_DESK); setPhase('open'); setMessage(''); setError(''); setPending(null); };

  const backupFile = () => new File([bytesToBlob(new TextEncoder().encode(exportJson(data)), 'application/json')], `my-daily-utils-desk_${fileStamp()}.json`, { type: 'application/json' });
  const doExport = () => {
    const file = backupFile();
    saveBlob(file, file.name);
    const now = Date.now(); write(BACKUP, String(now)); setLastBackup(now); setMessage(ui.backup.saved); setError('');
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setMessage(''); setError('');
    const parsed = parseBackup(await file.text());
    if (!parsed.ok) { setError(parsed.reason === 'empty' ? ui.backup.importEmpty : ui.backup.importBad); return; }
    if (data.notes.length === 0) { setData(() => parsed.data); setMessage(fill(ui.backup.imported, { count: parsed.data.notes.length })); return; }
    setPending(parsed.data);
  };
  const addBackup = () => { if (!pending) return; setData((current) => mergeDesk(current, pending)); setMessage(fill(ui.backup.imported, { count: pending.notes.length })); setPending(null); };
  const replaceBackup = () => { if (!pending) return; setData(() => pending); setMessage(ui.backup.replaced); setPending(null); };

  if (phase === 'locked') {
    return (
      <div className="mx-auto max-w-md rounded-[1.75rem] border border-slate-200 bg-[var(--theme-surface)] p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Lock className="h-5 w-5 text-orange-700" aria-hidden="true" />{ui.lock.unlockTitle}</h2>
        {message && <p className="mt-2 text-sm text-slate-600">{message}</p>}
        <form className="mt-3 space-y-3" onSubmit={(event) => { event.preventDefault(); void unlock(); }}>
          <label className="block text-xs font-semibold text-slate-700">{ui.lock.unlockPin}
            <input type="password" autoComplete="current-password" value={unlockPin} onChange={(event) => setUnlockPin(event.target.value)} className={`${input} mt-1`} autoFocus />
          </label>
          {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
          <button type="submit" disabled={busy || !unlockPin} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-50"><ShieldCheck className="h-4 w-4" aria-hidden="true" />{busy ? ui.lock.opening : ui.lock.unlock}</button>
        </form>
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-semibold text-slate-700">{ui.lock.forgot}</summary>
          <p className="mt-2 text-slate-600">{ui.lock.forgotHelp}</p>
          <div className="mt-2"><ConfirmButton label={ui.lock.erase} confirmLabel={ui.lock.eraseConfirm} onConfirm={erase} /></div>
        </details>
      </div>
    );
  }

  const stale = data.notes.length > 0 && (!lastBackup || Date.now() - lastBackup > STALE_DAYS * 86400000);
  const backupLine = !lastBackup ? ui.backup.never : fill(stale ? ui.backup.stale : ui.backup.last, { date: dateText(lastBackup) });

  return (
    <div className="space-y-3">
      <div className="rounded-[1.75rem] border border-slate-200 bg-[var(--theme-surface)] p-3 shadow-sm sm:p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-base font-extrabold text-slate-900">{ui.name}</p>
            <p className={`text-xs ${stale ? 'font-semibold text-orange-800' : 'text-slate-500'}`}>{held ? `${ui.lock.on} · ` : ''}{backupLine}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={doExport} className={button}><Download className="h-4 w-4" aria-hidden="true" />{ui.backup.export}</button>
            <ShareFileButton getFile={backupFile} label={ui.backup.share} />
            <button type="button" onClick={() => fileInput.current?.click()} className={button}><Upload className="h-4 w-4" aria-hidden="true" />{ui.backup.import}</button>
            <input ref={fileInput} type="file" accept=".json,application/json" className="sr-only" tabIndex={-1} aria-label={ui.backup.import} onChange={(event) => { void onFile(event.target.files?.[0]); event.target.value = ''; }} />
            {lockSupported() ? (held ? (
              <>
                <button type="button" onClick={() => lockNow()} className={button}><Lock className="h-4 w-4" aria-hidden="true" />{ui.lock.lockNow}</button>
                <button type="button" onClick={removeLock} className={button}><ShieldCheck className="h-4 w-4" aria-hidden="true" />{ui.lock.remove}</button>
              </>
            ) : (
              <button type="button" onClick={() => { setPanel(panel === 'set' ? 'none' : 'set'); setError(''); }} aria-expanded={panel === 'set'} className={button}><Lock className="h-4 w-4" aria-hidden="true" />{ui.lock.set}</button>
            )) : null}
          </div>
        </div>
        {panel === 'set' && !held && (
          <form className="mt-3 space-y-2 rounded-xl border border-orange-200 bg-orange-50 p-3" onSubmit={(event) => { event.preventDefault(); void turnOnLock(); }}>
            <p className="flex items-center gap-2 text-sm font-bold text-slate-900"><ShieldCheck className="h-4 w-4 text-orange-700" aria-hidden="true" />{ui.lock.title}</p>
            <p className="text-xs text-slate-600">{ui.lock.explain}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">{ui.lock.pin}<input type="password" autoComplete="new-password" value={pin} onChange={(event) => setPin(event.target.value)} className={`${input} mt-1`} /></label>
              <label className="text-xs font-semibold text-slate-700">{ui.lock.again}<input type="password" autoComplete="new-password" value={pin2} onChange={(event) => setPin2(event.target.value)} className={`${input} mt-1`} /></label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-50"><Lock className="h-4 w-4" aria-hidden="true" />{ui.lock.save}</button>
              <button type="button" onClick={() => { setPanel('none'); setPin(''); setPin2(''); setError(''); }} className={button}>{ui.lock.cancel}</button>
            </div>
          </form>
        )}
        {pending && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 p-3 text-sm">
            <p className="min-w-0 flex-1 basis-56 font-semibold text-slate-900">{fill(ui.backup.importAsk, { count: pending.notes.length })}</p>
            <button type="button" onClick={addBackup} className={button}>{ui.backup.importAdd}</button>
            <ConfirmButton label={ui.backup.importReplace} confirmLabel={ui.start.eraseConfirm} onConfirm={replaceBackup} />
            <button type="button" onClick={() => setPending(null)} className={button}>{ui.backup.importCancel}</button>
          </div>
        )}
        {(message || error) && <p role={error ? 'alert' : 'status'} className={`mt-2 text-sm font-semibold ${error ? 'text-red-700' : 'text-emerald-700'}`}>{error || message}</p>}
        <div role="tablist" aria-label={ui.name} className="mt-3 flex gap-1.5 overflow-x-auto border-t border-slate-100 pt-3">
          <button type="button" role="tab" aria-selected="true" className="min-h-10 shrink-0 rounded-xl bg-orange-600 px-4 text-sm font-bold text-white">{ui.tabs.notes}</button>
          {([ui.tabs.tools, ui.tabs.links, ui.tabs.widgets]).map((label) => (
            <button key={label} type="button" role="tab" aria-selected="false" disabled className="min-h-10 shrink-0 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-500 opacity-70">{label} <span className="text-[10px] font-bold uppercase">{ui.tabs.soon}</span></button>
          ))}
        </div>
      </div>

      <NotesTab data={data} setData={setData} />

      <div className="flex flex-wrap items-center gap-2">
        <ConfirmButton label={ui.start.erase} confirmLabel={ui.start.eraseConfirm} onConfirm={erase} disabled={data.notes.length === 0} />
      </div>
      <ToolNotes items={[ui.backup.plainWarning, kept ? ui.keep.saved : ui.keep.notSure]} />
    </div>
  );
};

export default DeskPage;
