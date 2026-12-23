import type { Bytes } from './pdf/ops';

export type FileKind = 'pdf' | 'hwp' | 'hwpx';

const starts = (b: Bytes, sig: number[]) => sig.every((v, i) => b[i] === v);

/** Tells the supported document types apart by content; the extension only settles zip files. */
export function fileKind(name: string, b: Bytes): FileKind | null {
  // The PDF header may come after some junk, but must start within the first 1024 bytes.
  const head = String.fromCharCode(...b.subarray(0, 1024));
  if (head.includes('%PDF-')) return 'pdf';
  const ext = name.toLowerCase().match(/\.(hwpx?)$/)?.[1];
  if (starts(b, [0x50, 0x4b, 0x03, 0x04]) && (ext || head.includes('application/hwp+zip'))) return 'hwpx';
  if ((starts(b, [0xd0, 0xcf, 0x11, 0xe0]) && ext) || head.startsWith('HWP Document File')) return 'hwp';
  return null;
}

/** "보고서.hwp" → "보고서.pdf" */
export const asPdfName = (name: string) => `${name.replace(/\.(hwpx?|pdf)$/i, '')}.pdf`;
