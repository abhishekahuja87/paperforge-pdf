import { useRef } from 'react';
import { Check, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface Job<Id extends string> { id: Id; icon: LucideIcon; label: string; /** When it is used, for example "Before the test". */ when: string; /** What the person does and gets, in a few words. */ hint: string; /** The address, when the job stands on a page of its own. */ to?: string }

/**
 * The switch at the very top of a tool that does two jobs. It asks the question in words and says on each card
 * whether that part is open, so nobody misses that there is a second part. Do not save the choice in the browser:
 * the tool always opens on the first job. The how-to videos stand in their own tile above it (VideoTile).
 */
export function JobSwitch<Id extends string>({ question, jobs, value, onChange, openNow, openThis }: { question: string; jobs: readonly Job<Id>[]; value: Id; onChange?: (id: Id) => void; openNow: string; openThis: string }) {
  // Three or more jobs stand in small cards, so the tool itself stays in view.
  const small = jobs.length > 2, many = jobs.length > 4, columns = jobs.length % 4 === 0 ? (many ? 'sm:grid-cols-4' : 'xl:grid-cols-4') : 'sm:grid-cols-3';
  return (
    <section aria-label={question} className="space-y-3 rounded-xl border border-slate-200 bg-[var(--theme-surface)] p-4">
      <h2 className="text-sm font-bold text-slate-900">{question}</h2>
      <div role="group" aria-label={question} className={`grid grid-cols-2 gap-2 ${small ? columns : 'sm:gap-3'}`}>
        {jobs.map(({ id, to, icon: Icon, label, when, hint }) => {
          const chosen = id === value;
          const look = `flex min-w-0 rounded-lg border text-left ${small ? 'flex-row items-start gap-2 p-2.5' : 'flex-col gap-3 p-3 sm:flex-row sm:items-center'} ${chosen ? 'border-orange-700 bg-orange-50 text-orange-900' : 'border-slate-300 bg-white text-slate-900 hover:border-slate-500 hover:bg-slate-50'}`, inner = small ? <>
              <Icon className="mt-0.5 h-5 w-5 shrink-0 max-sm:hidden" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{label}</span>
                <span className={`block text-xs ${chosen ? 'text-orange-900' : 'text-slate-600'}`}>{when}</span>
                <span className={`mt-1 inline-flex items-center gap-1 text-xs font-semibold ${chosen ? '' : `text-slate-700 underline underline-offset-2 ${many ? 'max-sm:hidden' : ''}`}`}>{chosen && <Check className="h-3.5 w-3.5" aria-hidden="true" />}{chosen ? openNow : openThis}</span>
              </span>
            </> : <>
              <Icon className="hidden h-6 w-6 shrink-0 sm:block" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className={`block text-xs font-semibold ${chosen ? 'text-orange-900' : 'text-slate-600'}`}>{when}</span>
                <span className="block text-sm font-bold">{label}</span>
                <span className={`block text-xs ${chosen ? 'text-orange-900' : 'text-slate-600'}`}>{hint}</span>
              </span>
              <span className={`inline-flex shrink-0 items-center gap-1 self-start rounded-lg border py-1 text-xs font-semibold sm:self-center ${chosen ? 'border-transparent sm:px-2' : 'border-slate-300 bg-white px-2 text-slate-800'}`}>
                {chosen && <Check className="h-4 w-4" aria-hidden="true" />}{chosen ? openNow : openThis}
              </span>
            </>;
          return to ? <Link key={id} to={to} aria-current={chosen ? 'page' : undefined} className={look}>{inner}</Link> : <button key={id} type="button" aria-pressed={chosen} onClick={() => onChange?.(id)} className={look}>{inner}</button>;
        })}
      </div>
    </section>
  );
}

/** Opens a job and, when the switch has scrolled out of view, goes back up to it so the change is seen. */
export function useJobTop() {
  const top = useRef<HTMLDivElement>(null);
  const goToTop = () => requestAnimationFrame(() => { const node = top.current; if (node && node.getBoundingClientRect().top < 0) node.scrollIntoView({ block: 'start' }); });
  return { top, goToTop };
}
