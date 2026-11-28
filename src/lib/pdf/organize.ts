import { PDFDocument, degrees } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFJS_ASSETS } from './pdfjsAssets';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export interface PageThumbnailItem {
  id: string;
  originalPageIndex: number; // 0-based index
  rotation: number; // 0, 90, 180, 270 degrees
  thumbnailUrl: string;
  /** Which file the page comes from: 0 or missing is the main file, 1 and up are PDFs added with "Add pages from another PDF". */
  source?: number;
}

export type PageAction = 'delete' | 'keep' | 'rotate' | 'front' | 'end';

/** Applies one action to the pages with the given numbers (1-based, as shown on screen). Returns an error when no page would be left. */
export function actOnPages(pages: PageThumbnailItem[], numbers: number[], action: PageAction): { pages?: PageThumbnailItem[]; error?: string } {
  const chosen = new Set(numbers);
  const picked = pages.filter((_, index) => chosen.has(index + 1));
  const others = pages.filter((_, index) => !chosen.has(index + 1));
  if (picked.length === 0) return { error: 'None of those pages exist.' };
  switch (action) {
    case 'delete': return others.length === 0 ? { error: 'A document must have at least one page.' } : { pages: others };
    case 'keep': return { pages: picked };
    case 'rotate': return { pages: pages.map((item, index) => (chosen.has(index + 1) ? { ...item, rotation: (item.rotation + 90) % 360 } : item)) };
    case 'front': return { pages: [...picked, ...others] };
    case 'end': return { pages: [...others, ...picked] };
  }
}

/**
 * Loads a PDF and generates lightweight thumbnail previews for each page.
 */
export async function loadPdfThumbnails(fileBuffer: ArrayBuffer): Promise<PageThumbnailItem[]> {
  const loadingTask = pdfjsLib.getDocument({ ...PDFJS_ASSETS,
    data: new Uint8Array(fileBuffer.slice(0)),
  });

  const thumbnails: PageThumbnailItem[] = [];
  let pdfDoc: pdfjsLib.PDFDocumentProxy | undefined;
  try {
    pdfDoc = await loadingTask.promise;
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const canvas = document.createElement('canvas');
      try {
        // 0.45 scale generates fast, crisp previews while keeping memory consumption low
        const viewport = page.getViewport({ scale: 0.45 });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas rendering is unavailable in this browser, so page previews cannot be made.');
        await page.render({ canvasContext: ctx, canvas, viewport }).promise;
        thumbnails.push({
          id: `page-${pageNum}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          originalPageIndex: pageNum - 1,
          rotation: 0,
          thumbnailUrl: canvas.toDataURL('image/jpeg', 0.8),
        });
      } finally {
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }
    }
  } finally {
    // Always release the document and its worker, including when a page fails to render.
    pdfDoc?.cleanup();
    void loadingTask.destroy();
  }
  return thumbnails;
}

/**
 * Creates and exports a new PDF using the custom page order and rotations.
 */
export async function exportOrganizedPdf(
  originalBuffer: ArrayBuffer,
  pages: PageThumbnailItem[],
  /** The PDFs added later, in the order they were added: page.source 1 is the first of these. */
  extraBuffers: ArrayBuffer[] = [],
): Promise<Uint8Array> {
  if (pages.length === 0) {
    throw new Error('At least one page must remain to generate a PDF.');
  }

  const buffers = [originalBuffer, ...extraBuffers];
  const targetPdf = await PDFDocument.create();

  // Copy pages in the exact order present in the thumbnail list. A page index of -1 is an added blank page, the size of
  // the page before it (or A4 when it comes first). The same index can appear twice when a page was duplicated.
  const copied = new Map<PageThumbnailItem, Awaited<ReturnType<typeof targetPdf.copyPages>>[number]>();
  for (let sourceIndex = 0; sourceIndex < buffers.length; sourceIndex += 1) {
    const items = pages.filter((p) => p.originalPageIndex >= 0 && (p.source ?? 0) === sourceIndex);
    if (items.length === 0) continue;
    const sourcePdf = await PDFDocument.load(buffers[sourceIndex]!, { ignoreEncryption: true });
    if (sourcePdf.isEncrypted) {
      throw new Error('This PDF is password-protected. Remove the password with the Unlock PDF tool first.');
    }
    const made = await targetPdf.copyPages(sourcePdf, items.map((item) => item.originalPageIndex));
    items.forEach((item, position) => copied.set(item, made[position]!));
  }
  let lastSize: [number, number] = [595.28, 841.89];

  pages.forEach((item) => {
    if (item.originalPageIndex < 0) {
      const blank = targetPdf.addPage(lastSize);
      if (item.rotation % 360) blank.setRotation(degrees(item.rotation % 360));
      return;
    }
    const page = copied.get(item)!;
    const additionalRotation = item.rotation % 360;
    if (additionalRotation !== 0) {
      const currentRotation = page.getRotation().angle;
      page.setRotation(degrees((currentRotation + additionalRotation) % 360));
    }
    const { width, height } = page.getSize();
    lastSize = [width, height];
    targetPdf.addPage(page);
  });

  return await targetPdf.save({ useObjectStreams: false });
}