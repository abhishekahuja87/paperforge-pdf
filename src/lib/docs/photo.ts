/** Turns a chosen photo into a picture for a Word file: cut to the frame the document needs and made smaller, on this device. */
import type { DocImage } from '../docx/model';

/** `ratio` is width over height, such as 4 / 3. The picture is at most `longest` pixels on its longer side. `w` is the width in millimetres the document uses unless it sets its own. */
export async function loadPhoto(file: File, ratio = 4 / 3, longest = 960, w = 48): Promise<DocImage> {
  const bitmap = await createImageBitmap(file);
  const have = bitmap.width / bitmap.height;
  const sw = have > ratio ? bitmap.height * ratio : bitmap.width, sh = have > ratio ? bitmap.height : bitmap.width / ratio;
  const outW = ratio >= 1 ? longest : Math.round(longest * ratio), outH = ratio >= 1 ? Math.round(longest / ratio) : longest;
  const canvas = document.createElement('canvas'); canvas.width = outW; canvas.height = outH;
  const g = canvas.getContext('2d'); if (!g) throw new Error('no canvas');
  g.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, outW, outH);
  bitmap.close();
  const blob = await new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('no picture'))), 'image/jpeg', 0.84));
  return { bytes: new Uint8Array(await blob.arrayBuffer()), type: 'jpeg', url: URL.createObjectURL(blob), w, h: Math.round((w / ratio) * 10) / 10 };
}

/** The same picture drawn at another width, keeping its shape. */
export const sized = (img: DocImage, w: number): DocImage => ({ ...img, w, h: Math.round(((img.h / img.w) * w) * 10) / 10 });
