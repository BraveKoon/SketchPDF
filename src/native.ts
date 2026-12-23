import { requireNativeModule } from 'expo';
import { Directory, File, Paths } from 'expo-file-system';
import type { Bytes } from './pdf/ops';

interface SketchNative {
  hwpToPdf(input: string, output: string): Promise<number>;
  pdfToImages(input: string, folder: string, pages: number[], dpi: number): Promise<string[]>;
  shareFiles(files: string[]): Promise<void>;
}
let mod: SketchNative | undefined;
const native = () => (mod ??= requireNativeModule<SketchNative>('SketchNative'));

let seq = 0;
/** The native side works on files: gives the job an empty folder and clears it afterwards. */
async function inTempFolder<T>(job: (dir: Directory) => Promise<T>, keep = false): Promise<T> {
  const dir = new Directory(Paths.cache, `work-${Date.now()}-${seq++}`);
  dir.create({ intermediates: true, idempotent: true });
  try { return await job(dir); } finally { if (!keep) dir.delete(); }
}

async function put(dir: Directory, name: string, bytes: Bytes): Promise<File> {
  const f = new File(dir, name);
  f.create({ overwrite: true });
  await f.write(bytes);
  return f;
}

export function hwpToPdf(bytes: Bytes, kind: 'hwp' | 'hwpx'): Promise<Bytes> {
  return inTempFolder(async (dir) => {
    const out = new File(dir, 'out.pdf');
    await native().hwpToPdf((await put(dir, `in.${kind}`, bytes)).uri, out.uri);
    return new Uint8Array(await out.arrayBuffer());
  });
}

/** Renders zero-based pages; the files stay in the cache folder until they are moved. */
export function pdfToImages(bytes: Bytes, pages: number[]): Promise<File[]> {
  return inTempFolder(async (dir) => {
    const input = await put(dir, 'in.pdf', bytes);
    const uris = await native().pdfToImages(input.uri, dir.uri, pages, 200);
    input.delete();
    return uris.map((u) => new File(u));
  }, true);
}

export const shareFiles = (files: File[]) => native().shareFiles(files.map((f) => f.uri));
