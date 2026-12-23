import { Directory, File, Paths } from 'expo-file-system';
import type { Bytes } from './pdf/ops';
import { parseIndex, serialQueue, type StoredItem } from './recentIndex';

export interface RecentItem { name: string; uri: string; size: number; at: number }

const index = () => new File(Paths.document, 'recent.json');
const outDir = () => new Directory(Paths.document, 'outputs');

const inTurn = serialQueue();
let seq = 0;

async function readIndex(): Promise<StoredItem[]> {
  const f = index();
  return f.exists ? parseIndex(await f.text()) : [];
}

export async function loadRecent(): Promise<RecentItem[]> {
  try {
    const dir = outDir();
    return (await inTurn(readIndex))
      .map((i) => ({ file: new File(dir, i.path), i }))
      .filter(({ file }) => file.exists)
      .map(({ file, i }) => ({ name: i.name, uri: file.uri, size: i.size, at: i.at }))
      .sort((x, y) => y.at - x.at);
  } catch { return []; }
}

/** Keeps a result in the app's document folder and records it in the recent list. */
export async function persistOutput(name: string, bytes: Bytes): Promise<File> {
  const at = Date.now();
  // One folder per result: the file keeps its plain name when it is shared.
  const folder = `${at}-${seq++}`;
  const safe = name.replace(/[\\/:*?"<>|]/g, '_');
  const dir = new Directory(outDir(), folder);
  dir.create({ intermediates: true, idempotent: true });
  const file = new File(dir, safe);
  file.create({ overwrite: true });
  file.write(bytes);
  await inTurn(async () => {
    const list = [{ name: safe, path: `${folder}/${safe}`, size: bytes.length, at }, ...await readIndex()];
    const f = index();
    f.create({ overwrite: true });
    f.write(JSON.stringify(list.slice(0, 50)));
  });
  return file;
}

export function formatWhen(at: number): string {
  const m = Math.floor((Date.now() - at) / 60000);
  if (m < 1) return '지금';
  if (m < 60) return `${m}분 전`;
  if (m < 60 * 24) return `${Math.floor(m / 60)}시간 전`;
  const d = new Date(at);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
