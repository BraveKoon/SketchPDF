import { Directory, File, Paths } from 'expo-file-system';
import type { Bytes } from './pdf/ops';
import { parseIndex, serialQueue, type StoredItem } from './recentIndex';

export interface RecentItem { id: string; name: string; files: File[]; size: number; at: number }
/** A finished file: its content, or a file in the cache folder that will be moved. */
export type NewFile = { name: string } & ({ bytes: Bytes } | { file: File });

const index = () => new File(Paths.document, 'recent.json');
const outDir = () => new Directory(Paths.document, 'outputs');

const inTurn = serialQueue();
let seq = 0;

async function readIndex(): Promise<StoredItem[]> {
  const f = index();
  return f.exists ? parseIndex(await f.text()) : [];
}

async function writeIndex(list: StoredItem[]) {
  const f = index();
  if (!f.exists) f.create();
  await f.write(JSON.stringify(list));
}

export async function loadRecent(): Promise<RecentItem[]> {
  try {
    const dir = outDir();
    return (await inTurn(readIndex))
      .map((i) => ({ id: i.paths[0], name: i.name, size: i.size, at: i.at, files: i.paths.map((p) => new File(dir, p)).filter((f) => f.exists) }))
      .filter((i) => i.files.length > 0)
      .sort((x, y) => y.at - x.at);
  } catch { return []; }
}

/** Keeps results in the app's document folder and records them as one recent entry. */
export async function persistOutput(title: string, items: NewFile[]): Promise<RecentItem> {
  const at = Date.now();
  // One folder per result: the files keep their plain names when they are shared.
  const folder = `${at}-${seq++}`;
  const dir = new Directory(outDir(), folder);
  dir.create({ intermediates: true, idempotent: true });
  let size = 0;
  const saved: { path: string; file: File }[] = [];
  for (const item of items) {
    const safe = item.name.replace(/[\\/:*?"<>|]/g, '_');
    const file = new File(dir, safe);
    if ('bytes' in item) { file.create({ overwrite: true }); await file.write(item.bytes); }
    else { await item.file.copy(file); item.file.delete(); }
    size += file.size ?? 0;
    saved.push({ path: `${folder}/${safe}`, file });
  }
  const paths = saved.map((s) => s.path);
  await inTurn(async () => writeIndex([{ name: title, paths, size, at }, ...await readIndex()]));
  return { id: paths[0], name: title, files: saved.map((s) => s.file), size, at };
}

/** Deletes the files of an entry and takes it off the list. */
export async function removeRecent(item: RecentItem): Promise<void> {
  await inTurn(async () => {
    await writeIndex((await readIndex()).filter((i) => i.paths[0] !== item.id));
    for (const f of item.files) if (f.exists) f.delete();
  });
}

export function formatWhen(at: number): string {
  const m = Math.floor((Date.now() - at) / 60000);
  if (m < 1) return '지금';
  if (m < 60) return `${m}분 전`;
  if (m < 60 * 24) return `${Math.floor(m / 60)}시간 전`;
  const d = new Date(at);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export const isImageSet = (i: RecentItem) => /\.jpg$/i.test(i.id);
