/**
 * Reading and changing the files in a folder the person chose, with the browser's folder access (Chrome and Edge on a computer).
 * Nothing is uploaded. Nothing is ever overwritten or deleted: a name that is taken stops the change, and "undo" puts names back.
 */
export interface FileHandleLike {
  kind: 'file'; name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<WritableStream & { close(): Promise<void> }>;
  move?: (...args: unknown[]) => Promise<void>;
}
export interface DirHandleLike {
  kind: 'directory'; name: string;
  values(): AsyncIterable<FileHandleLike | DirHandleLike>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<FileHandleLike>;
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<DirHandleLike>;
  removeEntry(name: string): Promise<void>;
}

export const canPickFolder = (): boolean => typeof window !== 'undefined' && typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function';

export async function pickFolder(): Promise<DirHandleLike | null> {
  try { return await (window as unknown as { showDirectoryPicker: (o: { mode: string }) => Promise<DirHandleLike> }).showDirectoryPicker({ mode: 'readwrite' }); } catch { return null; }
}

export interface Entry { handle: FileHandleLike; file: File }

/** The files directly inside the folder (not the folders inside it). */
export async function listFiles(dir: DirHandleLike, limit = 5000): Promise<Entry[]> {
  const out: Entry[] = [];
  for await (const item of dir.values()) {
    if (item.kind !== 'file') continue;
    out.push({ handle: item, file: await item.getFile() });
    if (out.length >= limit) break;
  }
  return out;
}

/** Names inside a folder, or an empty list when the folder does not exist yet. */
export async function namesIn(dir: DirHandleLike, sub?: string): Promise<string[]> {
  try {
    const target = sub ? await dir.getDirectoryHandle(sub) : dir;
    const names: string[] = [];
    for await (const item of target.values()) names.push(item.name);
    return names;
  } catch { return []; }
}

const exists = async (dir: DirHandleLike, name: string): Promise<boolean> => {
  try { await dir.getFileHandle(name); return true; } catch { /* not a file */ }
  try { await dir.getDirectoryHandle(name); return true; } catch { return false; }
};

async function copyThenRemove(from: DirHandleLike, name: string, to: DirHandleLike, newName: string): Promise<void> {
  const source = await from.getFileHandle(name);
  const target = await to.getFileHandle(newName, { create: true });
  const writable = await target.createWritable();
  await (await source.getFile()).stream().pipeTo(writable);
  await from.removeEntry(name);
}

/** Moves or renames one file, never overwriting. `folder` is a folder inside `dir` (made if missing) or empty to stay in `dir`. */
export async function moveFile(dir: DirHandleLike, name: string, newName: string, folder = ''): Promise<void> {
  const target = folder ? await dir.getDirectoryHandle(folder, { create: true }) : dir;
  const sameFolder = !folder;
  const onlyCase = sameFolder && newName.toLowerCase() === name.toLowerCase() && newName !== name;
  if (!onlyCase && newName === name && sameFolder) return;
  if (!onlyCase && (await exists(target, newName))) throw new Error(`"${newName}" already exists`);
  const handle = await dir.getFileHandle(name);
  if (typeof handle.move === 'function') {
    try {
      if (onlyCase) { const temp = `${newName}.renaming-${Date.now()}`; await handle.move(temp); await handle.move(newName); }
      else if (sameFolder) await handle.move(newName);
      else await handle.move(target, newName);
      return;
    } catch { /* this browser cannot move this file: copy it instead */ }
  }
  if (onlyCase) { const temp = `${newName}.renaming-${Date.now()}`; await copyThenRemove(dir, name, dir, temp); await copyThenRemove(dir, temp, dir, newName); return; }
  await copyThenRemove(dir, name, target, newName);
}

/** A fingerprint of a file's contents, to find copies. */
export async function fingerprint(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
