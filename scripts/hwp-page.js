// Runs inside the hidden converter page. `initRhwp`, `HwpDocument` and `WASM_GZ` are
// put in front of this file by build-hwp-converter.mjs.
const ctx = document.createElement('canvas').getContext('2d');
let lastFont = '';
globalThis.measureTextWidth = (font, text) => {
  if (font !== lastFont) { ctx.font = font; lastFont = font; }
  return ctx.measureText(text).width;
};

const bytesOf = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
let ready;
const start = () => (ready ??= (async () => {
  const wasm = new Blob([bytesOf(WASM_GZ)]).stream().pipeThrough(new DecompressionStream('gzip'));
  await initRhwp({ module_or_path: await new Response(wasm).arrayBuffer() });
})());

let doc;

globalThis.openHwp = async (b64) => {
  try {
    await start();
    doc = new HwpDocument(bytesOf(b64));
    const pages = [];
    for (let i = 0; i < doc.pageCount(); i++) {
      const p = JSON.parse(doc.getPageInfo(i));
      pages.push([p.width, p.height]);
    }
    return { pages };
  } catch (e) {
    const m = String(e);
    if (/비밀번호|암호/.test(m)) return { error: '암호가 걸린 한글 문서는 열 수 없습니다. 암호를 풀고 다시 시도해 주세요.' };
    if (/UNSUPPORTED_FILE_FORMAT|유효하지 않은/.test(m)) return { error: '손상되었거나 지원하지 않는 한글 문서입니다.' };
    return { error: `한글 문서를 열지 못했습니다. (${m.slice(0, 200)})` };
  }
};

globalThis.showPage = async (i) => {
  document.body.innerHTML = doc.renderPageSvg(i);
  const svg = document.body.firstElementChild;
  svg.style.display = 'block';
  await Promise.all([...svg.querySelectorAll('image')].map(async (el) => {
    const img = new Image();
    img.src = el.getAttribute('href') ?? el.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ?? '';
    await img.decode().catch(() => {});
  }));
  await document.fonts.ready;
  await new Promise((r) => setTimeout(r, 30));
};
