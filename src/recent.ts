import { Directory, File, Paths } from 'expo-file-system';
import type { Bytes } from './pdf/ops';

export interface RecentItem { name: string; uri: string; size: number; at: number }

const index = () => new File(Paths.document, 'recent.json');
const outDir = () => new Directory(Paths.document, 'outputs');

export async function loadRecent(): Promise<RecentItem[]> {
  try {
    const f = index();
    if (!f.exists) return [];
    const list = JSON.parse(await f.text()) as RecentItem[];
    return list.filter((i) => new File(i.uri).exists).sort((a, b) => b.at - a.at);
  } catch { return []; }
}

/** Keeps a result in the app's document folder and records it in the recent list. */
export async function persistOutput(name: string, bytes: Bytes): Promise<File> {
  const dir = outDir();
  dir.create({ intermediates: true, idempotent: true });
  const safe = name.replace(/[\\/:*?"<>|]/g, '_');
  const file = new File(dir, `${Date.now()}_${safe}`);
  file.create({ overwrite: true });
  file.write(bytes);
  const list = await loadRecent();
  list.unshift({ name: safe, uri: file.uri, size: bytes.length, at: Date.now() });
  const f = index();
  f.create({ overwrite: true });
  f.write(JSON.stringify(list.slice(0, 50)));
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
