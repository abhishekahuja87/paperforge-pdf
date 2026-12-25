/** Reads when a JPEG photo was taken (the date the camera wrote inside it). Returns nothing for other files or when there is no date. */
export async function readTakenDate(file: File): Promise<number | undefined> {
  if (!/\.(jpe?g)$/i.test(file.name)) return undefined;
  try {
    const view = new DataView(await file.slice(0, 131072).arrayBuffer());
    if (view.byteLength < 12 || view.getUint16(0) !== 0xffd8) return undefined;
    let at = 2;
    while (at + 4 < view.byteLength) {
      const marker = view.getUint16(at); const length = view.getUint16(at + 2);
      if ((marker & 0xff00) !== 0xff00) return undefined;
      if (marker === 0xffe1 && view.getUint32(at + 4) === 0x45786966) return fromExif(view, at + 10);
      at += 2 + length;
    }
  } catch { /* unreadable: no date */ }
  return undefined;
}

function fromExif(view: DataView, tiff: number): number | undefined {
  const little = view.getUint16(tiff) === 0x4949;
  const u16 = (o: number) => view.getUint16(tiff + o, little);
  const u32 = (o: number) => view.getUint32(tiff + o, little);
  const text = (o: number, n: number) => { let s = ''; for (let i = 0; i < n; i += 1) { const c = view.getUint8(tiff + o + i); if (c === 0) break; s += String.fromCharCode(c); } return s; };
  const find = (ifd: number, tag: number): { type: number; count: number; value: number } | undefined => {
    const entries = u16(ifd);
    for (let i = 0; i < entries; i += 1) {
      const entry = ifd + 2 + i * 12;
      if (u16(entry) === tag) return { type: u16(entry + 2), count: u32(entry + 4), value: entry + 8 };
    }
    return undefined;
  };
  const exifPointer = find(u32(4), 0x8769);
  if (!exifPointer) return undefined;
  const taken = find(u32(exifPointer.value), 0x9003) ?? find(u32(exifPointer.value), 0x9004);
  if (!taken || taken.type !== 2 || taken.count < 19) return undefined;
  const match = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(text(u32(taken.value), taken.count));
  if (!match) return undefined;
  const [year, month, day, hour, minute, second] = match.slice(1).map(Number) as [number, number, number, number, number, number];
  if (year < 1990 || month < 1 || month > 12) return undefined;
  return new Date(year, month - 1, day, hour, minute, second).getTime();
}
