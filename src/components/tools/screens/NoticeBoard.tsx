import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Film, Plus, Trash2, X } from 'lucide-react';
import { LOOKS, LOOK_GROUPS, lookById } from '../../../lib/board/looks';
import { SHAPES, type NoticeShape } from '../../../lib/board/noticeShow';
import { BOARD_GROUPS, BOARD_STARTERS, boardStarterOf, dayOf, dayState, fromBoardStarter, fromReady, hasWords, isOurs, newNotice, noticeScene, readNotices, READY_NOTICES, readyById, type Notice, type NoticeBoard as Board } from '../../../lib/board/notice';
import type { Show } from '../../../lib/board/show';
import { usePersisted } from '../../../lib/screens/usePersisted';
import { PrivateFields } from '../../../lib/shareState';
import { ChoiceButtons, fieldClass } from '../../common/FieldKit';
import { VideoTile } from '../../common/HowToVideo';
import { MakerSection } from '../../common/MakerSection';
import { Toggle } from '../../common/PanelKit';
import { starterSummary } from '../../common/StarterChoices';
import { ToolNotes } from '../../common/ToolNotes';
import { BoardPanel, readTv, TV_START, TvFields, tvSummary, type TvChoice } from '../board/BoardPanel';
import { BoardScreen } from '../board/BoardScreen';
import { ExtraFields, extraSummary } from '../board/ExtraFields';
import { LookPicker, TemplateGallery } from '../board/LookPicker';
import { BoardScenes } from '../board/PhotoEditor';
import { usePicturePick } from '../board/PicturePick';
import { MediaLayout, mediaSecond } from '../media/MediaLayout';

const KEY = 'mdu-notices-v1';
interface Saved { board: Board; tv: TvChoice }
const FIRST: Saved = { board: fromBoardStarter(BOARD_STARTERS[0]!), tv: TV_START };
const read = (value: unknown): Saved | null => { const kept = value as { board?: unknown; tv?: unknown } | null, board = readNotices(kept?.board ?? value); return board && { board, tv: readTv(kept?.tv) }; };
const PLAIN = { one: false, look: 'clean', seconds: 10, text: 'm', logo: '', backdrop: '' } as const;
const NOW = dayOf(new Date()), picture = (id: string) => noticeScene(fromReady(readyById(id)!), PLAIN, undefined, NOW);
const STARTS = BOARD_STARTERS.map((s) => ({ id: s.id, label: s.label, hint: s.hint, group: s.group, scene: picture(s.notices[0]!) }));
const READY = READY_NOTICES.map((r) => ({ id: r.id, label: r.label, hint: r.title || r.label, group: r.group, scene: picture(r.id) })), READY_GROUPS = ['News and press', 'Coming soon', 'Today and lists', 'One picture or word', 'People', 'Words of the day'], REST = [...new Set(READY_NOTICES.map((r) => r.group))].filter((name) => !READY_GROUPS.includes(name));
const CAPTION = 'mb-1.5 text-xs font-semibold text-slate-700', FIELD = `${fieldClass} !mt-0`, ICON = 'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 disabled:opacity-30';
const day = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

interface CardProps { item: Notice; at: number; count: number; one: boolean; today: string; video?: HTMLVideoElement; onChange: (changes: Partial<Notice>) => void; onVideo: (file: File | null) => void; onMove: (by: number) => void; onRemove: () => void; onLook: () => void }
const NoticeCard: React.FC<CardProps> = ({ item, at, count, one, today, video, onChange, onVideo, onMove, onRemove, onLook }) => {
  const name = item.title || `notice ${at + 1}`, { button, tray } = usePicturePick(item.picture, (picture) => onChange({ picture }), ['notice', 'sign', 'festival', 'work', 'travel', 'home', 'wear', 'shop', 'food', 'sweet', 'drink'], name), input = useRef<HTMLInputElement>(null), state = dayState(item, today), photo = item.shape === 'plain' && (!!video || (!!item.picture && !item.picture.startsWith('art:'))), shape = SHAPES.find((x) => x.id === item.shape) ?? SHAPES[0]!, listed = item.shape === 'list' || item.shape === 'news', dark = item.shape === 'photo' || item.shape === 'press';
  return (
    <li onFocus={onLook} className="space-y-2 rounded-lg border border-slate-200 p-3">
      <div className="flex items-center gap-2">
        {button}
        <input value={item.title} maxLength={120} dir="auto" aria-label={`Heading of notice ${at + 1}`} placeholder={item.shape === 'photo' ? 'Line under the picture (optional)' : 'Heading'} onChange={(event) => onChange({ title: event.target.value })} className={`${FIELD} min-w-0 flex-1 font-bold`} />
        <button type="button" disabled={at === 0} aria-label={`Move ${name} up`} onClick={() => onMove(-1)} className={`${ICON} max-sm:hidden`}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" disabled={at === count - 1} aria-label={`Move ${name} down`} onClick={() => onMove(1)} className={ICON}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" aria-label={`Remove ${name}`} onClick={onRemove} className={ICON}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
      </div>
      {tray}
      {dark && (!item.picture || item.picture.startsWith('art:')) && <p className="text-xs text-slate-600">{item.shape === 'press' ? 'Tap the picture to put in a photo or scan of your cutting.' : 'Tap the picture to put in your own. The whole picture is shown.'}</p>}
      <textarea value={item.body} rows={listed ? 5 : 2} maxLength={listed ? 900 : 500} dir="auto" aria-label={`Message of ${name}`} placeholder={shape.body} onChange={(event) => onChange({ body: event.target.value })} className={FIELD} />
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
        <label className="block text-xs font-semibold text-slate-700">Layout<select value={item.shape} disabled={!!video} title={video ? 'A video uses the plain layout' : undefined} onChange={(event) => onChange({ shape: event.target.value as NoticeShape })} className={`${fieldClass} disabled:opacity-50`}>{SHAPES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
        <label className="block text-xs font-semibold text-slate-700">Small label<input value={item.tag} maxLength={30} dir="auto" placeholder="Optional" onChange={(event) => onChange({ tag: event.target.value })} className={fieldClass} /></label>
        <label className="block text-xs font-semibold text-slate-700">Design<select value={item.look} disabled={one} title={one ? 'One design is used for all notices, see step 3' : undefined} onChange={(event) => onChange({ look: event.target.value })} className={`${fieldClass} disabled:opacity-50`}>{LOOK_GROUPS.map((group) => <optgroup key={group} label={group}>{LOOKS.filter((look) => look.group === group).map((look) => <option key={look.id} value={look.id}>{look.label}</option>)}</optgroup>)}</select></label>
        {item.shape === 'soon' && <><label className="block text-xs font-semibold text-slate-700">The day<input type="date" value={item.day} onChange={(event) => onChange({ day: event.target.value })} className={fieldClass} /></label>
        <label className="block text-xs font-semibold text-slate-700">Words under the number<input value={item.unit} maxLength={24} dir="auto" placeholder="days to go" onChange={(event) => onChange({ unit: event.target.value })} className={fieldClass} /></label></>}
        <label className="block text-xs font-semibold text-slate-700">Show from<input type="date" value={item.from} onChange={(event) => onChange({ from: event.target.value })} className={fieldClass} /></label>
        <label className="block text-xs font-semibold text-slate-700">Last day<input type="date" value={item.to} min={item.from || undefined} onChange={(event) => onChange({ to: event.target.value })} className={fieldClass} /></label>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={() => input.current?.click()} className={mediaSecond}><Film className="h-4 w-4" aria-hidden="true" />{video ? 'Change the video' : 'Add a video'}</button>
        {video && <button type="button" onClick={() => onVideo(null)} className={mediaSecond}><X className="h-4 w-4" aria-hidden="true" />Remove it</button>}
        {photo && <Toggle label="Fill the whole screen" checked={item.whole} onChange={(whole) => onChange({ whole })} />}
        <input ref={input} type="file" accept="video/*" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(event) => { const file = event.target.files?.[0]; if (file) onVideo(file); event.target.value = ''; }} />
      </div>
      {item.video && !video && <p role="status" className="text-xs font-semibold text-amber-800">Videos are not kept after a reload. Add {item.video} again.</p>}
      {state !== 'on' && <p role="status" className="text-xs font-semibold text-amber-800">{state === 'over' ? `Not on the board: the last day was ${day(item.to && item.to < today ? item.to : item.day || item.to)}.` : `Not on the board yet: it starts on ${day(item.from)}.`}</p>}
    </li>
  );
};

const NoticeDesk: React.FC = () => {
  const [saved, setSaved] = usePersisted<Saved>(KEY, FIRST, read), { board, tv } = saved, setTv = (next: TvChoice) => setSaved((now) => ({ ...now, tv: next }));
  const [index, setIndex] = useState(0), [full, setFull] = useState(false), [today, setToday] = useState(() => dayOf(new Date())), [videos, setVideos] = useState<ReadonlyMap<string, HTMLVideoElement>>(new Map()), [error, setError] = useState(''), [ask, setAsk] = useState('');
  useEffect(() => { const timer = window.setInterval(() => setToday(dayOf(new Date())), 30000); return () => window.clearInterval(timer); }, []);
  const kept = useRef(videos); kept.current = videos; useEffect(() => () => kept.current.forEach((video) => { video.pause(); URL.revokeObjectURL(video.src); }), []);
  const patch = useCallback((changes: Partial<Board>) => setSaved((now) => ({ ...now, board: { ...now.board, ...changes } })), [setSaved]);
  const setItems = (change: (items: Notice[]) => Notice[]) => setSaved((now) => ({ ...now, board: { ...now.board, items: change(now.board.items) } }));
  const setItem = (id: string, changes: Partial<Notice>) => setItems((all) => all.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  const shown = useMemo(() => board.items.filter((item) => (hasWords(item) || videos.has(item.id)) && dayState(item, today) === 'on'), [board.items, today, videos]);
  const show = useMemo<Show>(() => ({ scenes: shown.map((item) => noticeScene(item, board, videos.get(item.id), today)), ticker: board.ticker.trim(), clock: board.clock }), [shown, board, videos, today]);
  const at = Math.min(index, Math.max(0, shown.length - 1)), current = shown[at], scene = show.scenes[at], starter = boardStarterOf(board), tall = tv.hang !== 'wide';
  const files = useRef(new Map<string, File>());
  const addVideo = (id: string, file: File | null) => {
    if (file) files.current.set(id, file); else files.current.delete(id);
    const old = videos.get(id); if (old) { old.pause(); URL.revokeObjectURL(old.src); }
    if (!file) { setVideos((now) => { const next = new Map(now); next.delete(id); return next; }); setItem(id, { video: '' }); return; }
    setError(''); const video = document.createElement('video'); video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'auto';
    video.onloadeddata = () => { setVideos((now) => new Map(now).set(id, video)); setItem(id, { video: file.name }); }; video.onerror = () => { URL.revokeObjectURL(video.src); setError(`This browser cannot play ${file.name}. Try an MP4 video.`); };
    video.src = URL.createObjectURL(file);
  };
  const pickBoard = (id: string, more = false) => { const pick = BOARD_STARTERS.find((s) => s.id === id); setAsk(''); if (!pick) return; setSaved((now) => ({ ...now, board: more ? { ...now.board, items: [...now.board.items, ...fromBoardStarter(pick).items] } : fromBoardStarter(pick, now.board) })); setIndex(more ? shown.length : 0); };
  const add = (notice: Notice) => { setItems((all) => [...all, notice]); setIndex(shown.length); };

  const place = useMemo(() => ({ scenes: show.scenes, tall }), [show, tall]);
  return (
    <BoardScenes.Provider value={place}>
      <div className="mb-2.5 empty:hidden"><VideoTile /></div>
      <MediaLayout panelFirst
        options={<>
          <MakerSection step={1} title="Quick start: pick a notice board" summary={starterSummary(BOARD_STARTERS, starter)} openAlways>
            <TemplateGallery items={STARTS} order={BOARD_GROUPS} active={starter} onPick={(id) => (isOurs(board) ? pickBoard(id) : setAsk(id))} />
            {ask && <div role="alert" className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950"><span className="mr-auto">You have written your own notices.</span><button type="button" onClick={() => pickBoard(ask, true)} className={mediaSecond}>Add to mine</button><button type="button" onClick={() => pickBoard(ask)} className={mediaSecond}>Replace mine</button><button type="button" onClick={() => setAsk('')} className={mediaSecond}>Cancel</button></div>}
          </MakerSection>
          <MakerSection step={2} title="Your notices" summary={`${board.items.length} ${board.items.length === 1 ? 'notice' : 'notices'}, ${shown.length} on the board today`} openAlways>
            <div className="space-y-3">
              <ul className="space-y-3">{board.items.map((item, i) => <NoticeCard key={item.id} item={item} at={i} count={board.items.length} one={board.one} today={today} video={videos.get(item.id)} onChange={(changes) => setItem(item.id, changes)} onVideo={(file) => addVideo(item.id, file)} onLook={() => { const place = shown.findIndex((x) => x.id === item.id); if (place >= 0) setIndex(place); }}
                onMove={(by) => setItems((all) => { const next = [...all], [moved] = next.splice(i, 1); next.splice(i + by, 0, moved!); return next; })} onRemove={() => { if (videos.has(item.id)) addVideo(item.id, null); setItems((all) => all.filter((x) => x.id !== item.id)); }} />)}</ul>
              {error && <p role="alert" className="text-xs font-semibold text-red-700">{error}</p>}
              <button type="button" onClick={() => add(newNotice({ look: current?.look ?? 'clean' }))} className={mediaSecond}><Plus className="h-4 w-4" aria-hidden="true" />Add an empty notice</button>
              <div className="border-t border-slate-100 pt-3"><p className={CAPTION}>Or add a ready one: tap it, then change the words</p><TemplateGallery items={READY} order={[...READY_GROUPS, ...REST]} active="" onPick={(id) => { const ready = readyById(id); if (ready) add(fromReady(ready)); }} label="Add a ready notice" own="" /></div>
            </div>
          </MakerSection>
          <MakerSection step={3} title="Design" summary={board.one ? `${lookById(board.look).label} for all` : 'Each notice its own'}>
            <div className="space-y-3">
              <ChoiceButtons label="Designs" value={board.one ? 'one' : 'own'} onChange={(value) => patch(value === 'one' ? { one: true, look: current?.look ?? board.look } : { one: false })} options={[{ value: 'own', label: 'Each notice its own' }, { value: 'one', label: 'One design for all' }]} />
              {scene && current && <><p className="text-xs text-slate-600">{board.one ? 'This design is used for every notice.' : <>You are changing: <span className="font-semibold text-slate-900">{current.title || 'this notice'}</span>. Use the arrows in the preview for another one.</>}</p>
                <LookPicker key={board.one ? 'all' : current.id} value={board.one ? board.look : current.look} onChange={(look) => (board.one ? patch({ look }) : setItem(current.id, { look }))} scene={scene} tall={tall} about={board.one ? board.name.trim() || 'Notice board' : current.title || 'notice'} keeps="Your words and pictures stay." /></>}
            </div>
          </MakerSection>
          <MakerSection step={4} title="Time, moving line and logo" summary={extraSummary(board)}><ExtraFields value={board} onChange={patch} hint="For example Office open 9 am to 5 pm" /></MakerSection>
          <MakerSection step={5} title="On the TV" summary={tvSummary(tv)}><TvFields tv={tv} onChange={setTv} /></MakerSection>
          <ToolNotes folded items={[
            'A countdown changes every day on the live screen and goes away after the day. A file for a pen drive cannot count, so it shows the date.',
            'A newspaper cutting belongs to the newspaper. For more than your own wall, ask the paper first.',
            'A notice with a last day leaves the live screen by itself after that day. A pen drive file holds the notices that are on the board on the day you make it.',
            'Videos play without sound, so nobody is disturbed. They are kept only until you close or reload the page.',
            'Keys on the full screen: left and right arrow change the notice, Space holds it, Esc closes.',
            'Notices, photos and the logo are saved only in this browser. Nothing is uploaded, so for another computer use Save a copy below the preview.',
          ]} />
        </>}
        panel={<BoardPanel show={show} index={at} onIndex={setIndex} tv={tv} onTv={setTv} copy={{ kind: 'notice', saved, videos: () => board.items.flatMap((item) => { const file = videos.has(item.id) && files.current.get(item.id); return file ? [{ id: item.id, file }] : []; }), onOpen: ({ board: value, videos: added }) => { const opened = read(value); if (!opened) return false; videos.forEach((video) => { video.pause(); URL.revokeObjectURL(video.src); }); setVideos(new Map()); setSaved(opened); setIndex(0); added.forEach(({ id, file }) => addVideo(id, file)); return true; } }} name={board.name} empty={board.items.length ? 'No notice is on the board today. Check the dates in step 2.' : 'Add a notice to see your board.'} onShow={() => setFull(true)} count={`${shown.length} ${shown.length === 1 ? 'notice' : 'notices'}`} onClear={() => { try { window.localStorage.removeItem(KEY); } catch { /* nothing was saved */ } }} />}
      />
      {full && show.scenes.length > 0 && <BoardScreen show={show} hang={tv.hang} label="Notice board" onClose={() => setFull(false)} />}
    </BoardScenes.Provider>
  );
};

/** A notice board for a TV in a school, society, office or shop: ready notices, dates, photos and videos, and a file for a pen drive. */
export const NoticeBoard: React.FC = () => <PrivateFields><NoticeDesk /></PrivateFields>;

export default NoticeBoard;
