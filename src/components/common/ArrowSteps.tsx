import React from 'react';
import { ChevronRight } from 'lucide-react';

/** What to tap, in order: "Android  Open chat > More > Export chat". Use this for instructions instead of sentences. */
export const ArrowSteps: React.FC<{ rows: { label: string; steps: string[] }[] }> = ({ rows }) => (
  <dl className="space-y-3">
    {rows.map(({ label, steps }) => (
      <div key={label} className="sm:flex sm:items-center sm:gap-3">
        <dt className="mb-1.5 text-xs font-semibold text-slate-800 sm:mb-0 sm:w-16 sm:shrink-0">{label}</dt>
        <dd>
          <ol className="flex flex-wrap items-center gap-x-1 gap-y-1.5">
            {steps.map((step, n) => (
              <li key={step} className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                <span className="rounded-lg border border-slate-200 bg-white px-2 py-1">{step}</span>
                {n < steps.length - 1 && <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />}
              </li>
            ))}
          </ol>
        </dd>
      </div>
    ))}
  </dl>
);
