import React, { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { TOOL_VIDEOS, type QuickFilm, type ToolVideo } from '../../config/toolVideos';
import { LargeView } from './LargeView';

type Playing = 'wide' | 'tall' | 'quick';
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700';

/**
 * The videos of a tool as light cards, side by side as equals: a picture with the length, a name and one line of text.
 * They play from our YouTube channel in the whole window: the wide video on a computer, the Short on a phone, the short film (`quick`)
 * always tall, and so is a tool that has only a phone-size film. Nothing is asked from YouTube until someone presses play.
 */
const HowToVideo: React.FC<{ video: ToolVideo; quick?: QuickFilm; /** The display option the short film is for. */ option?: string }> = ({ video, quick, option }) => {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState<Playing | null>(null);
  const id = playing === 'quick' ? quick!.youtubeId : playing === 'tall' ? video.youtubeShortId : video.youtubeId!;
  const title = playing === 'quick' ? quick!.title : video.title;
  const playFull = () => setPlaying(video.youtubeId && window.matchMedia('(min-width: 768px)').matches ? 'wide' : 'tall');
  const items = [
    ...(quick ? [{ key: 'quick', name: t('startGuide.quick'), title: quick.title, text: quick.card, seconds: quick.seconds, phone: quick.seconds, picture: `/videos/${video.name}-${option ?? 'quick'}-card.jpg`, play: () => setPlaying('quick') }] : []),
    { key: 'full', name: quick ? t('startGuide.full') : t('startGuide.video'), title: video.title, text: video.card, seconds: video.seconds, phone: video.shortSeconds ?? video.seconds, picture: `/videos/${video.name}-card.jpg`, play: playFull },
  ];
  return (
    <>
      <div className={`grid gap-2 sm:gap-3 ${quick ? 'sm:grid-cols-2' : ''}`}>
        {items.map((item) => (
          <button key={item.key} type="button" aria-label={`${item.name}. ${t('startGuide.play', { title: item.title })}`} onClick={item.play} className={`group flex min-w-0 items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 p-2 text-left text-stone-900 hover:border-stone-400 hover:bg-stone-100 ${focusRing}`}>
            <span className="relative w-36 shrink-0 overflow-hidden rounded-md lg:w-28 xl:w-40">
              <img src={item.picture} alt="" width={640} height={400} loading="lazy" decoding="async" className="block aspect-[8/5] h-auto w-full object-cover" />
              <span aria-hidden="true" className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded bg-orange-700 px-1.5 py-0.5 text-xs font-bold tabular-nums text-white"><Play className="h-3 w-3 fill-current" /><span className="md:hidden">{clock(item.phone)}</span><span className="max-md:hidden">{clock(item.seconds)}</span></span>
            </span>
            <span className="min-w-0 pr-1">
              <span className="block text-sm font-bold group-hover:underline">{item.name}</span>
              <span className="mt-0.5 block text-xs text-stone-600">{item.text}</span>
            </span>
          </button>
        ))}
      </div>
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

/** The videos of this page in a tile of their own at the very top of the tool: above the upload box, and above JobSwitch when the tool has two jobs. Nothing when the page has none. Leave it out once the person has added a file. */
export const VideoTile: React.FC = () => {
  const { t } = useTranslation();
  const { pathname, hash } = useLocation(), video = TOOL_VIDEOS[pathname.replace(/\/+$/, '')], own = video?.quickFor?.[hash.slice(1)];
  return video ? (
    <section aria-label={t('startGuide.newHere')} className="space-y-3 rounded-xl border border-slate-200 bg-[var(--theme-surface)] p-4">
      <h2 className="text-sm font-bold text-slate-900">{t('startGuide.newHere')}</h2>
      <HowToVideo video={video} quick={own ?? video.quick} option={own && hash.slice(1)} />
    </section>
  ) : null;
};
