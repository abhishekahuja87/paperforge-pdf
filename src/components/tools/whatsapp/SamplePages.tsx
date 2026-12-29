import React, { useEffect, useRef } from 'react';
import ui from '../../../locales/packs/whatsappchat.ui.en.json';
import examples from '../../../locales/packs/whatsappchat.examples.en.json';
import { filterChat, parseChat, summarise } from '../../../lib/whatsapp/parse';
import { buildPages, paintPage, RATIO, type Built, type SizeId, type StyleId } from '../../../lib/whatsapp/layout';
import { buildCover, fingerprint } from '../../../lib/whatsapp/record';

const PIXELS = 520;

function build(id: 'legal' | 'original', hash: string | null): Built {
  const text = examples.sample.join('\n'), chat = parseChat(text), s = examples[id];
  const filter = { from: '', to: '', hidden: [], search: '', system: s.system, media: s.media, deleted: s.deleted };
  const messages = filterChat(chat, filter);
  return buildPages({
    messages, summary: summarise(messages), title: 'Chat with Family trip', senders: chat.senders, me: chat.senders[0] ?? null, labels: ui.labels, photos: new Map(), files: null, stopAt: 5,
    cover: s.cover ? buildCover({ chat, messages, filter, hideNumbers: false, numbers: s.numbers, file: { name: ui.sampleName, size: new Blob([text]).size, hash } }) : null,
    look: { style: s.style as StyleId, size: s.size as SizeId, paper: 'a4', times: s.times, pageNumbers: true, hideNumbers: false, summary: false, numbers: s.numbers, seconds: s.seconds, cover: s.cover, attachments: false },
  });
}

/** Real pages made from the sample chat, so people see the result before they add a file. */
export const SamplePages: React.FC = () => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    void fingerprint(new Blob([examples.sample.join('\n')])).then((hash) => {
    if (!live) return;
    const legal = build('legal', hash), original = build('original', hash);
    box.current?.querySelectorAll('canvas').forEach((canvas, n) => {
      const built = n === 0 ? original : legal, ctx = canvas.getContext('2d'); if (!ctx) return;
      ctx.setTransform(PIXELS / built.width, 0, 0, PIXELS / built.width, 0, 0);
      paintPage(ctx, built, n === 2 ? 1 : 0);
    });
    });
    return () => { live = false; };
  }, []);
  return (
    <div>
      <p className="text-xs font-semibold text-slate-800">{ui.looksAhead}</p>
      <div ref={box} className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:max-w-4xl">
        {ui.shots.map((label, n) => (
          <figure key={label} className={n === 2 ? 'hidden sm:block' : ''}>
            <canvas role="img" aria-label={label} width={PIXELS} height={Math.round(PIXELS * RATIO.a4)} className="h-auto w-full rounded-lg border border-slate-200 bg-white" />
            <figcaption className="mt-1.5 text-xs text-slate-600">{label}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
};
