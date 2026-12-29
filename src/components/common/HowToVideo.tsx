import React, { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ToolVideo } from '../../config/toolVideos';
import { LargeView } from './LargeView';

/**
 * A short how-to video as a picture with a play button: the page shape beside the page pictures, the wide shape across a phone.
 * It plays from our YouTube channel in the whole window: the wide video on a computer, the Short on a phone.
 * Nothing is asked from YouTube until someone presses play; before that there is only our own small picture.
 */
export const HowToVideo: React.FC<{ video: ToolVideo }> = ({ video }) => {
  const { t } = useTranslation();
  const [shape, setShape] = useState<'wide' | 'tall' | null>(null);
  const id = shape === 'tall' ? video.youtubeShortId : video.youtubeId;
  return (
    <figure>
      <button type="button" aria-label={t('startGuide.play', { title: video.title })} onClick={() => setShape(window.matchMedia('(min-width: 768px)').matches ? 'wide' : 'tall')}
        className="group relative block w-full overflow-hidden rounded-lg border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700">
        <picture>
          <source media="(max-width: 639px)" srcSet={`/videos/${video.name}-thumb.jpg`} />
          <img src={`/videos/${video.name}.jpg`} alt="" width={420} height={594} loading="lazy" decoding="async" className="aspect-video h-auto w-full object-cover sm:aspect-[210/297]" />
        </picture>
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-stone-900/15 transition group-hover:bg-stone-900/30">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-700 text-white shadow-lg"><Play className="ml-0.5 h-5 w-5 fill-current" /></span>
        </span>
        <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 rounded bg-stone-900/80 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-white">{`${Math.floor(video.seconds / 60)}:${String(video.seconds % 60).padStart(2, '0')}`}</span>
      </button>
      <figcaption className="mt-1.5 text-xs text-slate-600">{t('startGuide.video')}</figcaption>
      {shape && (
        <LargeView title={video.title} onClose={() => setShape(null)} wide actions={(
          <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-500 px-3 text-xs font-semibold text-white hover:bg-slate-700">
            <ExternalLink className="h-4 w-4" aria-hidden="true" />YouTube
          </a>
        )}>
          <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`} title={video.title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
            className={`mx-auto block max-w-full rounded-lg bg-black ${shape === 'wide' ? 'aspect-video w-[min(100%,calc((100dvh-5rem)*16/9))]' : 'aspect-[9/16] w-[min(100%,calc((100dvh-5rem)*9/16))]'}`} />
        </LargeView>
      )}
    </figure>
  );
};

export default HowToVideo;
