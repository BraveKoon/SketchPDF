import { describe, expect, it } from 'vitest';
import { asPdfName, fileKind } from './fileKind';

const text = (s: string) => new TextEncoder().encode(s);
const cfb = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1]);
const zip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0]);

describe('fileKind', () => {
  it('recognises documents by content', () => {
    expect(fileKind('a.pdf', text('%PDF-1.7'))).toBe('pdf');
    expect(fileKind('잘못된이름.hwp', text('\n\n%PDF-1.4'))).toBe('pdf');
    expect(fileKind('보고서.HWP', cfb)).toBe('hwp');
    expect(fileKind('보고서.hwpx', zip)).toBe('hwpx');
    expect(fileKind('이름없음', text('PK\x03\x04....mimetypeapplication/hwp+zip'))).toBe('hwpx');
  });
  it('rejects other Office files and anything else', () => {
    expect(fileKind('a.doc', cfb)).toBeNull();
    expect(fileKind('a.docx', zip)).toBeNull();
    expect(fileKind('a.pdf', text('hello'))).toBeNull();
  });
  it('names the converted file', () => {
    expect(asPdfName('공고문.v2.hwpx')).toBe('공고문.v2.pdf');
    expect(asPdfName('a.PDF')).toBe('a.pdf');
    expect(asPdfName('이름없음')).toBe('이름없음.pdf');
  });
});
