import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { File } from 'expo-file-system';
import { asPdfName, fileKind } from './fileKind';
import { hwpToPdf, shareFiles } from './native';
import type { Bytes, ImageInput } from './pdf/ops';

export interface PickedPdf { name: string; bytes: Bytes }

/** Turns a picked document into a PDF; .hwp and .hwpx files are converted on the device. */
export async function toPdf(name: string, bytes: Bytes): Promise<PickedPdf> {
  const kind = fileKind(name, bytes);
  if (!kind) throw new Error(`"${name}"은(는) 지원하지 않는 파일입니다. PDF, HWP, HWPX 파일을 선택해 주세요.`);
  if (kind === 'pdf') return { name, bytes };
  return { name: asPdfName(name), bytes: await hwpToPdf(bytes, kind) };
}

/** `onRead` is called once files were chosen, before a possibly slow conversion. */
export async function pickPdfs(multiple: boolean, onRead?: () => void): Promise<PickedPdf[]> {
  // iOS has no type of its own for .hwp/.hwpx, so every file is offered and checked afterwards.
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', multiple, copyToCacheDirectory: true });
  if (res.canceled) return [];
  onRead?.();
  const out: PickedPdf[] = [];
  for (const a of res.assets) out.push(await toPdf(a.name, new Uint8Array(await new File(a.uri).arrayBuffer())));
  return out;
}

export async function pickImages(): Promise<ImageInput[]> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], allowsMultipleSelection: true, quality: 1,
  });
  if (res.canceled) return [];
  return Promise.all(res.assets.map(async (a) => {
    const isPng = (a.mimeType ?? '').includes('png') || /\.png$/i.test(a.fileName ?? a.uri);
    return {
      bytes: new Uint8Array(await new File(a.uri).arrayBuffer()),
      type: isPng ? ('png' as const) : ('jpg' as const),
    };
  }));
}

/** Opens the iOS share sheet ("Save to Files", "Save Image", AirDrop, Mail ...). */
export async function shareAll(files: File[]) {
  if (files.length !== 1) return shareFiles(files);
  const image = /\.jpg$/i.test(files[0].name);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(files[0].uri, image
      ? { mimeType: 'image/jpeg', UTI: 'public.jpeg' }
      : { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  }
}

/** iOS Quick Look viewer. */
export async function previewAll(files: File[]) {
  await File.preview(files);
}

export function formatSize(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}
