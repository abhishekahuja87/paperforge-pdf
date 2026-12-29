import React, { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { TOOL_VIDEOS } from '../../config/toolVideos';
import { LargeView } from './LargeView';

interface HowToVideoProps {
  /** File name in /videos without the ending. There is a wide video, a tall one for phones and a small picture of each page shape. */
  name: string;
  caption: string;
  length: string;
  /** Said by screen readers, and shown above the video. */
  title: string;
}

/**
 * A short how-to video as one more picture in a row of page pictures: same shape, border and caption, with a play button.
 * A computer gets the wide video and a phone the tall one. Nothing is downloaded until it is opened, only the small picture.
 */
export const HowToVideo: React.FC<HowToVideoProps> = ({ name, caption, length, title }) => {
  const video = Object.values(TOOL_VIDEOS).find((item) => item.name === name);
  const [shape, setShape] = useState<'wide' | 'tall' | null>(null);
  const youtube = shape === 'tall' ? video?.youtubeShortId ?? video?.youtubeId : video?.youtubeId;
  return (
    <figure>
      <button type="button" aria-label={title} onClick={() => setShape(window.matchMedia('(min-width: 768px)').matches ? 'wide' : 'tall')}
        className="group relative block w-full overflow-hidden rounded-lg border border-slate-200 bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700">
        <img src={`/videos/${name}.jpg`} alt="" width={420} height={594} loading="lazy" decoding="async" className="aspect-[210/297] h-auto w-full object-cover" />
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-stone-900/15 transition group-hover:bg-stone-900/30">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-700 text-white shadow-lg"><Play className="ml-0.5 h-5 w-5 fill-current" /></span>
        </span>
        <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 rounded bg-stone-900/80 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-white">{length}</span>
      </button>
      <figcaption className="mt-1.5 text-xs text-slate-600">{caption}</figcaption>
      {shape && (
        <LargeView title={video?.title ?? title} onClose={() => setShape(null)} wide actions={youtube ? (
          <a href={`https://www.youtube.com/watch?v=${youtube}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-500 px-3 text-xs font-semibold text-white hover:bg-slate-700">
            <ExternalLink className="h-4 w-4" aria-hidden="true" />YouTube
          </a>
        ) : undefined}>
          <video src={`/videos/${name}-${shape}.mp4`} controls autoPlay playsInline className={`mx-auto max-h-[calc(100dvh-5rem)] max-w-full rounded-lg bg-black ${shape === 'wide' ? 'w-full' : 'w-auto'}`}>
            <track kind="captions" src={`/videos/${name}-${shape}.vtt`} srcLang="en" label="English" />
          </video>
        </LargeView>
      )}
    </figure>
  );
};

export default HowToVideo;
