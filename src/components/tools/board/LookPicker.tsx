import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LOOKS, LOOK_GROUPS, type Look } from '../../../lib/board/looks';
import { facesOf, onPictures, paintCanvas, type Scene } from '../../../lib/board/paint';
import { loadFaces } from '../../../lib/board/text';
import { ChoiceButtons } from '../../common/FieldKit';

const Tile: React.FC<{ scene: Scene; order: number; tall: boolean }> = ({ scene, order, tall }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true, timer = 0, near = false;
    const draw = () => { window.clearTimeout(timer); if (!near) return; timer = window.setTimeout(() => { if (live && ref.current) paintCanvas(ref.current, scene); }, 120 + order * 25); };
    // Only the tiles that are on the screen, or nearly, are painted: there can be a hundred of them.
    const watch = new IntersectionObserver(([entry]) => { const before = near; near = !!entry?.isIntersecting; if (near && !before) void loadFaces(facesOf(scene)).then(draw); }, { rootMargin: '200px' }); if (ref.current) watch.observe(ref.current); const stop = onPictures(draw);
    return () => { live = false; watch.disconnect(); window.clearTimeout(timer); stop(); };
  }, [scene, order]);
  return <canvas ref={ref} width={tall ? 270 : 480} height={tall ? 480 : 270} aria-hidden="true" className="block w-full rounded" />;
};

/** Designs are smaller than the ready boards of the Quick start, so nobody takes them for more of the same. */
const small = (tall: boolean) => `grid gap-1.5 ${tall ? 'grid-cols-4 sm:grid-cols-7 xl:grid-cols-9' : 'grid-cols-3 sm:grid-cols-5 xl:grid-cols-6'}`;
const grid = (tall: boolean) => `grid gap-2 ${tall ? 'grid-cols-3 sm:grid-cols-5 xl:grid-cols-7' : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4'}`;
const tile = (on: boolean) => `min-w-0 rounded-lg border p-1.5 text-left ${on ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`;

/** The designs, each one drawn with the person's own words, so they choose what their board will really look like. */
export const LookPicker: React.FC<{ value: string; onChange: (id: string) => void; scene: Scene; tall?: boolean; /** The board that wears these designs, such as "Tea stall". */ about: string; /** What stays as it is. */ keeps: string }> = ({ value, onChange, scene, tall = false, about, keeps }) => {
  const [group, setGroup] = useState<string>('all');
  const shown = useMemo(() => LOOKS.filter((look) => group === 'all' || look.group === group).map((look) => ({ look, scene: { ...scene, look: look.id, paint: undefined, backdrop: undefined } })), [group, scene]);
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div><p className="text-sm font-bold text-slate-900">Your “{about}” in {LOOKS.length} designs</p><p className="mt-0.5 text-xs text-slate-600">Only the look changes. {keeps}</p></div>
      <ChoiceButtons label="Kind of design" value={group} onChange={setGroup} options={[{ value: 'all', label: `All ${LOOKS.length}` }, ...LOOK_GROUPS.map((name) => ({ value: name, label: name }))]} />
      <div role="group" aria-label="Design" className={small(tall)}>
        {shown.map(({ look, scene: own }: { look: Look; scene: Scene }, order) => (
          <button key={look.id} type="button" aria-pressed={value === look.id} onClick={() => onChange(look.id)} className={`${tile(value === look.id)} !p-1`}>
            <Tile scene={own} order={order} tall={tall} />
            <span className="mt-1 block truncate text-xs">{look.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export interface GalleryItem { id: string; label: string; hint: string; group?: string; scene: Scene }
/** Ready-made boards as pictures. Used for the Quick start of every board and for adding a ready notice. */
export const TemplateGallery: React.FC<{ items: GalleryItem[]; active: string; onPick: (id: string) => void; label?: string; tall?: boolean; own?: string; /** The kinds in the order to show them. */ order?: string[] }> = ({ items, order, active, onPick, label = 'Pick a starter', tall = false, own = 'Your own settings. Pick a starter to fill in everything again.' }) => {
  const groups = order ?? [...new Set(items.map((item) => item.group ?? ''))], [group, setGroup] = useState(() => items.find((item) => item.id === active)?.group ?? groups[0]!);
  const home = items.find((item) => item.id === active)?.group; useEffect(() => { if (home) setGroup(home); }, [home]);
  return (
    <div className="space-y-3">
      {groups.length > 1 && <ChoiceButtons label={`${label}: kind`} value={group} onChange={setGroup} options={groups.map((name) => ({ value: name, label: name }))} />}
      <div role="group" aria-label={label} className={grid(tall)}>
        {items.filter((item) => (item.group ?? '') === group).map((item, place) => (
          <button key={item.id} type="button" aria-pressed={active === item.id} title={item.hint} onClick={() => onPick(item.id)} className={tile(active === item.id)}>
            <Tile scene={item.scene} order={place} tall={tall} />
            <span className="mt-1.5 block truncate text-xs font-semibold">{item.label}</span>
          </button>
        ))}
      </div>
      {own && <p className="text-xs text-slate-500">{items.find((item) => item.id === active)?.hint ?? own}</p>}
    </div>
  );
};
