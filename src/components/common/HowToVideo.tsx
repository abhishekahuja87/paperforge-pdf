import React, { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { TOOL_VIDEOS, type ToolVideo } from '../../config/toolVideos';
import { LargeView } from './LargeView';

type Playing = 'wide' | 'tall' | 'quick';
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700';

/**
 * The how-to video of a tool as a picture with a play button: the page shape beside the page pictures, the wide shape across a phone.
 * When there is also a short film (`quick`), the two stand side by side as equals, each with its own picture, play sign, name and length,
 * so nobody takes one for the play button of the other. They play from our YouTube channel in the whole window: the wide video on a computer,
 * the Short on a phone, the short film always tall. Nothing is asked from YouTube until someone presses play.
 */
export const HowToVideo: React.FC<{ video: ToolVideo; /** Light cards with a picture, a title and one line of text, for VideoTile. */ row?: boolean }> = ({ video, row = false }) => {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState<Playing | null>(null);
  const { quick } = video;
  const id = playing === 'quick' ? quick!.youtubeId : playing === 'tall' ? video.youtubeShortId : video.youtubeId;
  const title = playing === 'quick' ? quick!.title : video.title;
  const page = `/videos/${video.name}.jpg`, wide = `/videos/${video.name}-thumb.jpg`;
  const playFull = () => setPlaying(window.matchMedia('(min-width: 768px)').matches ? 'wide' : 'tall');
  const items = [
    ...(quick ? [{ key: 'quick', name: t('startGuide.quick'), title: quick.title, text: quick.card, seconds: quick.seconds, picture: `/videos/${video.name}-quick.jpg`, card: `/videos/${video.name}-quick-card.jpg`, play: () => setPlaying('quick') }] : []),
    { key: 'full', name: quick ? t('startGuide.full') : t('startGuide.video'), title: video.title, text: video.card, seconds: video.seconds, picture: page, card: video.card ? `/videos/${video.name}-card.jpg` : wide, play: playFull },
  ];
  return (
    <>
      {row ? (
        <div className={`grid gap-2 sm:gap-3 ${quick ? 'sm:grid-cols-2' : ''}`}>
          {items.map((item) => (
            <button key={item.key} type="button" aria-label={`${item.name}. ${t('startGuide.play', { title: item.title })}`} onClick={item.play} className={`group flex min-w-0 items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 p-2 text-left text-stone-900 hover:border-stone-400 hover:bg-stone-100 ${focusRing}`}>
              <span className="relative w-36 shrink-0 overflow-hidden rounded-md lg:w-28 xl:w-40">
                <img src={item.card} alt="" width={640} height={400} loading="lazy" decoding="async" className="block aspect-[8/5] h-auto w-full object-cover" />
                <span aria-hidden="true" className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded bg-orange-700 px-1.5 py-0.5 text-xs font-bold tabular-nums text-white"><Play className="h-3 w-3 fill-current" />{clock(item.seconds)}</span>
              </span>
              <span className="min-w-0 pr-1">
                <span className="block text-sm font-bold group-hover:underline">{item.name}</span>
                <span className="mt-0.5 block text-xs text-stone-600">{item.text}</span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className={`grid gap-3 ${quick ? 'grid-cols-2' : ''}`}>
          {items.map((item) => (
            <figure key={item.key} className="min-w-0">
              <button type="button" aria-label={t('startGuide.play', { title: item.title })} onClick={item.play} className={`group relative block w-full overflow-hidden rounded-lg border border-slate-200 bg-white ${focusRing}`}>
                <picture>
                  {!quick && <source media="(max-width: 639px)" srcSet={wide} />}
                  <img src={item.picture} alt="" width={420} height={594} loading="lazy" decoding="async" className={`h-auto w-full object-cover ${quick ? 'aspect-[210/297]' : 'aspect-video sm:aspect-[210/297]'}`} />
                </picture>
                <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-stone-900/15 transition group-hover:bg-stone-900/30">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-700 text-white shadow-lg"><Play className="ml-0.5 h-5 w-5 fill-current" /></span>
                </span>
                <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 rounded bg-stone-900/80 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-white">{clock(item.seconds)}</span>
              </button>
              <figcaption className="mt-1.5 text-xs text-slate-600">{item.name}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {playing && (
        <LargeView title={title} onClose={() => setPlaying(null)} wide actions={(
          <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-500 px-3 text-xs font-semibold text-white hover:bg-slate-700">
            <ExternalLink className="h-4 w-4" aria-hidden="true" />YouTube
          </a>
        )}>
          <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`} title={title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
            className={`mx-auto block max-w-full rounded-lg bg-black ${playing === 'wide' ? 'aspect-video w-[min(100%,calc((100dvh-5rem)*16/9))]' : 'aspect-[9/16] w-[min(100%,calc((100dvh-5rem)*9/16))]'}`} />
        </LargeView>
      )}
    </>
  );
};

/** The videos of this page in a tile of their own; nothing when the page has none. For a tool with two jobs it stands right below JobSwitch, because the videos explain both jobs. Leave it out once the person has added files. */
export const VideoTile: React.FC = () => {
  const { t } = useTranslation();
  const video = TOOL_VIDEOS[useLocation().pathname.replace(/\/+$/, '')];
  return video ? (
    <section aria-label={t('startGuide.newHere')} className="space-y-3 rounded-xl border border-slate-200 bg-[var(--theme-surface)] p-4">
      <h2 className="text-sm font-bold text-slate-900">{t('startGuide.newHere')}</h2>
      <HowToVideo video={video} row />
    </section>
  ) : null;
};

export default HowToVideo;
