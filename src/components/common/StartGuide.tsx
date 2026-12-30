import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowSteps } from './ArrowSteps';

const card = 'min-w-0 rounded-xl border border-stone-200 bg-white p-4';
const heading = 'text-sm font-bold text-stone-900';

interface StartGuideProps {
  /** Only when people must first get the file out of another app: what to tap, and at most three one-line notes. */
  steps?: { title: string; rows: { label: string; steps: string[] }[]; notes?: string[] };
  /** Up to three pictures of real results, each a <figure> in the page shape. */
  children: React.ReactNode;
}

/**
 * What every file tool shows under its upload box: how to get the file (when needed) and "What you will get".
 * The videos stand above the upload box in a tile of their own (VideoTile). No list of promises here: the badge
 * at the top and the upload box already say the file stays on the device, and the article says the rest.
 */
export const StartGuide: React.FC<StartGuideProps> = ({ steps, children }) => {
  const { t } = useTranslation();
  return (
    <div className={`grid gap-4 ${steps ? 'xl:grid-cols-2' : ''}`}>
      {steps && (
        <section className={card}>
          <h2 className={heading}>{steps.title}</h2>
          <div className="mt-3"><ArrowSteps rows={steps.rows} /></div>
          {steps.notes && <ul className="mt-3 list-disc space-y-1 border-t border-stone-100 pl-4 pt-3 text-xs text-stone-600">{steps.notes.map((note) => <li key={note}>{note}</li>)}</ul>}
        </section>
      )}
      <section className={`${card} ${steps ? '' : 'lg:max-w-3xl'}`}>
        <h2 className={heading}>{t('startGuide.result')}</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{children}</div>
      </section>
    </div>
  );
};

export default StartGuide;
