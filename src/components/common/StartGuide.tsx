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
  /** False when the video already stands in a tile of its own (a tool with two jobs, VideoTile). */
  showVideo?: boolean;
  /** Up to three pictures of real results, each a <figure> in the page shape. */
  children: React.ReactNode;
}

/**
 * What every file tool shows under its upload box: how to get the file (when needed), the video and "What you will get".
 * The how-to video of the page, if it has one in toolVideos.ts, comes first in a box of its own, beside the box with the pictures. No list of promises here: the badge
 * at the top and the upload box already say the file stays on the device, and the article says the rest.
 */
export const StartGuide: React.FC<StartGuideProps> = ({ steps, showVideo = true, children }) => {
  const { t } = useTranslation();
  const video = showVideo && TOOL_VIDEOS[useLocation().pathname.replace(/\/+$/, '')];
  return (
    <div className={`grid gap-4 ${steps ? (video && video.quick ? 'xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]' : 'xl:grid-cols-2') : ''}`}>
      {steps && (
        <section className={card}>
          <h2 className={heading}>{steps.title}</h2>
          <div className="mt-3"><ArrowSteps rows={steps.rows} /></div>
          {steps.notes && <ul className="mt-3 list-disc space-y-1 border-t border-stone-100 pl-4 pt-3 text-xs text-stone-600">{steps.notes.map((note) => <li key={note}>{note}</li>)}</ul>}
        </section>
      )}
      {/* The video box is sized so that its pictures (one, or two with a short film) are exactly as wide as each page picture beside it. */}
      <div className={`grid min-w-0 gap-4 ${video && video.quick ? 'sm:grid-cols-[calc((100%-7.5rem)/5*2+2.875rem)_minmax(0,1fr)]' : video ? 'sm:grid-cols-[calc((100%-6.75rem)/4+2.125rem)_minmax(0,1fr)]' : ''} ${steps ? '' : 'lg:max-w-3xl'}`}>
        {video && (
          <section className={card}>
            <h2 className={heading}>{t('startGuide.watch')}</h2>
            <div className="mt-3"><HowToVideo video={video} /></div>
          </section>
        )}
        <section className={card}>
          <h2 className={heading}>{t('startGuide.result')}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{children}</div>
        </section>
      </div>
    </div>
  );
};

export default StartGuide;
