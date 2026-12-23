// Writes sample.hwp and sample.hwpx (Korean text, a table, a picture, 2 pages) into the given folder.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import init, { HwpDocument } from '../node_modules/@rhwp/core/rhwp.js';

const out = process.argv[2];
mkdirSync(out, { recursive: true });
globalThis.measureTextWidth = (font, text) => {
  const size = parseFloat(font.match(/([\d.]+)px/)?.[1] ?? '16');
  return [...text].reduce((w, c) => w + (c.charCodeAt(0) > 0x1100 ? 1 : 0.5) * size, 0);
};
const at = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)));
await init({ module_or_path: at('../node_modules/@rhwp/core/rhwp_bg.wasm') });

const doc = HwpDocument.createEmpty();
doc.createBlankDocument();
const lines = ['안녕하세요. 한글 문서 변환 시험입니다. The quick brown fox 123.', '둘째 문단입니다. 특수문자 ①②③ → ★'];
for (let i = 0; i < 50; i++) {
  const text = `${i + 1}. ${lines[i % 2]}`;
  doc.insertText(0, i, 0, text);
  if (i < 49) doc.splitParagraph(0, i, [...text].length);
}
doc.createTable(0, 2, 0, 2, 3);
doc.insertPictureEx(JSON.stringify({ sectionIdx: 0, paraIdx: 6, charOffset: 0, width: 9000, height: 9000,
  naturalWidthPx: 1024, naturalHeightPx: 1024, extension: 'png' }), at('../assets/icon.png'));
writeFileSync(join(out, 'sample.hwp'), doc.exportHwp());
writeFileSync(join(out, 'sample.hwpx'), doc.exportHwpx());
console.log(`${doc.pageCount()} pages`);
