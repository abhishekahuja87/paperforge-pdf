/** Putting the kept pictures on A4 pages. pdf-lib is loaded only when the PDF is made. */
import type { Frame } from './scan';

export type NotesLayout = 'one' | 'two' | 'three' | 'six';
export interface PdfOptions { layout: NotesLayout; times: boolean; title: string }

const A4 = { w: 595.28, h: 841.89 };
const MARGIN = 36;

export const clock = (seconds: number) => {
  const total = Math.max(0, Math.round(seconds)); const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  const two = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
};

export const perPage = (layout: NotesLayout) => ({ one: 1, two: 2, three: 3, six: 6 })[layout];

export async function makeNotesPdf(frames: Frame[], options: PdfOptions): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const grey = rgb(0.45, 0.45, 0.45), rule = rgb(0.78, 0.78, 0.78), edge = rgb(0.8, 0.8, 0.8);
  const size = perPage(options.layout);
  const top = MARGIN + (options.title ? 18 : 0);
  const pages = Math.max(1, Math.ceil(frames.length / size));
  if (options.title) doc.setTitle(options.title);
  doc.setCreator('mydailyutils.in');
  const images = new Map<number, Awaited<ReturnType<typeof doc.embedJpg>>>();
  const embed = async (frame: Frame) => { let image = images.get(frame.id); if (!image) { image = await doc.embedJpg(new Uint8Array(await frame.blob.arrayBuffer())); images.set(frame.id, image); } return image; };

  for (let p = 0; p < pages; p++) {
    const page = doc.addPage([A4.w, A4.h]);
    if (options.title) page.drawText(options.title.slice(0, 90), { x: MARGIN, y: A4.h - MARGIN - 4, size: 11, font, color: grey });
    page.drawText(`${p + 1} / ${pages}`, { x: A4.w - MARGIN - 30, y: 20, size: 8, font, color: grey });
    const slice = frames.slice(p * size, p * size + size);
    const cols = options.layout === 'six' ? 2 : 1, rows = options.layout === 'six' ? 3 : size;
    const gap = 12;
    const cellW = (A4.w - MARGIN * 2 - gap * (cols - 1)) / cols;
    const cellH = (A4.h - top - MARGIN - 14 - gap * (rows - 1)) / rows;
    for (let i = 0; i < slice.length; i++) {
      const frame = slice[i]!; const image = await embed(frame);
      const col = options.layout === 'six' ? i % 2 : 0, row = options.layout === 'six' ? Math.floor(i / 2) : i;
      const cellX = MARGIN + col * (cellW + gap), cellTop = top + row * (cellH + gap);
      const labelH = options.times ? 11 : 0;
      const boxW = options.layout === 'three' ? cellW * 0.58 : cellW, boxH = cellH - labelH;
      const scale = Math.min(boxW / frame.width, boxH / frame.height);
      const w = frame.width * scale, h = frame.height * scale;
      const x = options.layout === 'one' || options.layout === 'two' ? cellX + (cellW - w) / 2 : cellX;
      const y = A4.h - cellTop - h - labelH;
      page.drawImage(image, { x, y, width: w, height: h });
      page.drawRectangle({ x, y, width: w, height: h, borderColor: edge, borderWidth: 0.6 });
      if (options.times) page.drawText(clock(frame.seconds), { x, y: y - 10, size: 8, font, color: grey });
      if (options.layout === 'three') {
        const lx = cellX + boxW + 18, lw = cellW - boxW - 18;
        const count = Math.max(4, Math.floor((boxH - 6) / 22));
        for (let l = 0; l < count; l++) { const ly = A4.h - cellTop - 18 - l * 22; page.drawLine({ start: { x: lx, y: ly }, end: { x: lx + lw, y: ly }, thickness: 0.5, color: rule }); }
      }
    }
  }
  return doc.save();
}
