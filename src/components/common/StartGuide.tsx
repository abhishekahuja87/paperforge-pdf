import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { TOOL_VIDEOS } from '../../config/toolVideos';
import { ArrowSteps } from './ArrowSteps';
import { HowToVideo } from './HowToVideo';

const card = 'min-w-0 rounded-xl border border-stone-200 bg-white p-4';
const heading = 'text-sm font-bold text-stone-900';

interface StartGuideProps {
  /** Only when people must first get the file out of another app: what to tap, and at most three one-line notes. */
  steps?: { title: string; rows: { label: string; steps: string[] }[]; notes?: string[] };
  /** Up to three pictures of real results, each a <figure> in the page shape. */
  children: React.ReactNode;
}

/**
 * What every file tool shows under its upload box and note: how to get the file (when needed), the video and "What you will get".
 * The how-to video of the page, if it has one in toolVideos.ts, comes first under its own heading, in the same card as the pictures. No list of promises here: the badge
 * at the top and the upload box already say the file stays on the device, and the article says the rest.
 */
export const StartGuide: React.FC<StartGuideProps> = ({ steps, children }) => {
  const { t } = useTranslation();
  const video = TOOL_VIDEOS[useLocation().pathname.replace(/\/+$/, '')];
  return (
    <div className={`grid gap-4 ${steps ? 'xl:grid-cols-2' : ''}`}>
      {steps && (
        <section className={card}>
          <h2 className={heading}>{steps.title}</h2>
          <div className="mt-3"><ArrowSteps rows={steps.rows} /></div>
          {steps.notes && <ul className="mt-3 list-disc space-y-1 border-t border-stone-100 pl-4 pt-3 text-xs text-stone-600">{steps.notes.map((note) => <li key={note}>{note}</li>)}</ul>}
        </section>
      )}
      <section className={card}>
        <div className={`grid gap-x-3 gap-y-5 ${video ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} ${steps ? '' : 'lg:max-w-2xl'}`}>
          {video && (
            <div className="min-w-0">
              <h2 className={heading}>{t('startGuide.watch')}</h2>
              <div className="mt-3"><HowToVideo video={video} /></div>
            </div>
          )}
          <div className="min-w-0 sm:col-span-3">
            <h2 className={heading}>{t('startGuide.result')}</h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{children}</div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default StartGuide;
