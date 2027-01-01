/**
 * A board as one ZIP file, to open it again here or on another computer: board.json holds the words, prices, design, photos and logo,
 * and the folder "videos" holds the videos of a notice board. Built and read in the browser.
 */
export type BoardKind = 'menu' | 'notice' | 'office';
const MARKER = 'mydailyutils-board';
export interface OpenedBoard { board: unknown; videos: Array<{ id: string; file: File }> }
const clean = (text: string) => text.replace(/[\\/:*?"<>|#%\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
const TYPES: Record<string, string> = { webm: 'video/webm', ogv: 'video/ogg', mov: 'video/quicktime' };

export async function saveBoardFile(kind: BoardKind, name: string, board: unknown, videos: Array<{ id: string; file: File }> = []): Promise<{ blob: Blob; name: string }> {
  const zip = new (await import('jszip')).default(), list: Array<{ id: string; name: string; path: string }> = [];
  for (const [i, video] of videos.entries()) { const path = `videos/${i + 1} ${clean(video.file.name) || 'video.mp4'}`; zip.file(path, video.file, { compression: 'STORE' }); list.push({ id: video.id, name: video.file.name, path }); }
  zip.file('board.json', JSON.stringify({ marker: MARKER, version: 1, kind, board, videos: list }));
  return { blob: await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), name: `${clean(name) || 'Board'} board.zip` };
}

const NAMES: Record<BoardKind, string> = { menu: 'menu board', notice: 'notice board', office: 'office board' };
/** Opens a file made by saveBoardFile. The message of every error says what to do. */
export async function openBoardFile(kind: BoardKind, file: File): Promise<OpenedBoard> {
  const wrong = 'This is not a saved board. Choose the .zip file made with Save a copy.';
  let zip; try { zip = await (await import('jszip')).default.loadAsync(file); } catch { throw new Error(wrong); }
  const entry = zip.file('board.json'); if (!entry) throw new Error(zip.file(/\.jpg$/i).length ? 'This ZIP holds the images for a pen drive. Choose the one made with Save a copy.' : wrong);
  let data: { marker?: string; kind?: BoardKind; board?: unknown; videos?: Array<{ id?: unknown; name?: unknown; path?: unknown }> }; try { data = JSON.parse(await entry.async('string')) as typeof data; } catch { throw new Error(wrong); }
  if (data?.marker !== MARKER || !data.kind || !(data.kind in NAMES)) throw new Error(wrong);
  if (data.kind !== kind) throw new Error(`This is a copy of another board: ${NAMES[data.kind]}. Choose ${NAMES[data.kind]} at the top of the page and open it there.`);
  const videos: OpenedBoard['videos'] = [];
  for (const video of Array.isArray(data.videos) ? data.videos : []) { const part = typeof video.path === 'string' ? zip.file(video.path) : null; if (!part || typeof video.id !== 'string') continue; const name = typeof video.name === 'string' ? video.name : 'video.mp4'; videos.push({ id: video.id, file: new File([await part.async('blob')], name, { type: TYPES[name.split('.').pop()!.toLowerCase()] ?? 'video/mp4' }) }); }
  return { board: data.board, videos };
}
