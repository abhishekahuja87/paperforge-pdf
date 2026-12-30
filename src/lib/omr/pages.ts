/** Turns the chosen files into pictures to read: one for each photo, and one for each page of a scanned PDF. */
export const SCAN_SIZE = 1800;
export interface SheetPicture { name: string; canvas: HTMLCanvasElement }
export const isPdf = (file: File): boolean => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
export const isPhoto = (file: File): boolean => file.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|bmp|gif)$/i.test(file.name);

async function photo(file: File): Promise<HTMLCanvasElement> {
  let source: ImageBitmap | HTMLImageElement;
  try { source = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch {
    const url = URL.createObjectURL(file), img = new Image();
    try { img.src = url; await img.decode(); source = img; } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
  }
  const width = 'naturalWidth' in source ? source.naturalWidth : source.width, height = 'naturalHeight' in source ? source.naturalHeight : source.height;
  const k = Math.min(1, SCAN_SIZE / Math.max(width, height)), canvas = document.createElement('canvas'); canvas.width = Math.round(width * k); canvas.height = Math.round(height * k);
  canvas.getContext('2d', { willReadFrequently: true })!.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ('close' in source) source.close();
  return canvas;
}

/** How many pictures a file holds. Opens a PDF only to count its pages. */
async function openPdf(file: File) {
  const [pdfjs, worker, { PDFJS_ASSETS }] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url'), import('../pdf/pdfjsAssets')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ ...PDFJS_ASSETS, data: new Uint8Array(await file.arrayBuffer()) });
  return { doc: await task.promise, close: () => void task.destroy() };
}

/** Gives the pictures of one file one after another, so a 200 page scan never sits in memory at once. `onPages` hears how many there are. */
export async function eachPicture(file: File, onPages: (count: number) => void, use: (picture: SheetPicture) => Promise<boolean>): Promise<void> {
  if (!isPdf(file)) { onPages(1); await use({ name: file.name, canvas: await photo(file) }); return; }
  const { doc, close } = await openPdf(file);
  try {
    onPages(doc.numPages);
    for (let n = 1; n <= doc.numPages; n += 1) {
      const page = await doc.getPage(n), size = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: SCAN_SIZE / Math.max(size.width, size.height) });
      const canvas = document.createElement('canvas'); canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
      await page.render({ canvas, canvasContext: canvas.getContext('2d', { willReadFrequently: true })!, viewport }).promise; page.cleanup();
      const more = await use({ name: `${file.name.replace(/\.pdf$/i, '')} p${n}`, canvas });
      if (!more) return;
    }
  } finally { close(); }
}
