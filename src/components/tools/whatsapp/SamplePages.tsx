import React, { useEffect, useRef } from 'react';
import ui from '../../../locales/packs/whatsappchat.ui.en.json';
import examples from '../../../locales/packs/whatsappchat.examples.en.json';
import { filterChat, parseChat, summarise } from '../../../lib/whatsapp/parse';
import { buildPages, paintPage, RATIO, type Built, type SizeId, type StyleId } from '../../../lib/whatsapp/layout';
import { buildCover, fingerprint } from '../../../lib/whatsapp/record';
import { loadPhotos } from '../../../lib/whatsapp/make';
import { sampleZip } from '../../../lib/whatsapp/sample';
import { HowToVideo } from '../../common/HowToVideo';
import type { Photo } from '../../../lib/whatsapp/layout';

const PIXELS = 520;

function build(id: 'legal' | 'original', hash: string | null, photos: Map<string, Photo>): Built {
  const text = examples.sample.join('\n'), chat = parseChat(text), s = examples[id];
  const filter = { from: '', to: '', hidden: [], search: '', only: 'all' as const, calls: s.calls, system: s.system, media: true, deleted: s.deleted };
  const messages = filterChat(chat, filter);
  return buildPages({
    messages, summary: summarise(messages), title: 'Chat with Family trip', senders: chat.senders, me: chat.senders[0] ?? null, labels: ui.labels, photos, files: null, stopAt: 5,
    cover: s.cover ? buildCover({ chat, messages, filter, hideNumbers: false, numbers: s.numbers, file: { name: ui.sampleName, size: new Blob([text]).size, hash } }) : null,
    look: { style: s.style as StyleId, size: s.size as SizeId, paper: 'a4', times: s.times, pageNumbers: true, hideNumbers: false, summary: false, numbers: s.numbers, seconds: s.seconds, cover: s.cover, attachments: false, photosAtEnd: false },
  });
}

/** Real pages made from the sample chat, so people see the result before they add a file. */
export const SamplePages: React.FC = () => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    const messages = parseChat(examples.sample.join('\n')).messages;
    void Promise.all([fingerprint(new Blob([examples.sample.join('\n')])), loadPhotos(sampleZip(), messages, new Map())]).then(([hash, photos]) => {
    if (!live) return;
    const legal = build('legal', hash, photos), original = build('original', hash, photos);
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
      <h2 className="text-sm font-bold text-stone-900">{ui.looksAhead}</h2>
      <div ref={box} className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ui.shots.map((label) => (
          <figure key={label}>
            <canvas role="img" aria-label={label} width={PIXELS} height={Math.round(PIXELS * RATIO.a4)} className="h-auto w-full rounded-lg border border-slate-200 bg-white" />
            <figcaption className="mt-1.5 text-xs text-slate-600">{label}</figcaption>
          </figure>
        ))}
        <HowToVideo name="whatsapp-chat-to-pdf" caption={ui.video} title={ui.videoOpen} length={ui.videoLength} />
      </div>
    </div>
  );
};
