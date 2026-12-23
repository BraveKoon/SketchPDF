// Packs @rhwp/core (HWP/HWPX renderer) into one self-contained page for the iOS app.
// Runs on npm postinstall; the output is not committed.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = join(root, 'node_modules/@rhwp/core');
const out = join(root, 'modules/sketch-native/ios/Resources');
if (!existsSync(pkg)) { console.warn('@rhwp/core is not installed; skipping the HWP converter'); process.exit(0); }

const wasm = gzipSync(readFileSync(join(pkg, 'rhwp_bg.wasm')), { level: 9 }).toString('base64');
const lib = readFileSync(join(pkg, 'rhwp.js'), 'utf8');
const page = readFileSync(join(root, 'scripts/hwp-page.js'), 'utf8');

// A module script cannot be relied on in a page opened from a file on iOS, so the library is
// turned into a plain script. Stop the build if a new version is laid out differently.
const footer = 'export { initSync, __wbg_init as default };';
if (!lib.includes(footer) || /^import /m.test(lib) || /<\/script|<!--/i.test(lib + page)) {
  throw new Error('@rhwp/core has a new layout; update scripts/build-hwp-converter.mjs');
}
const plain = lib.replace(footer, 'return { initRhwp: __wbg_init, HwpDocument };')
  .replace(/^export (?=class |function |const )/gm, '').replaceAll('import.meta.url', 'location.href');
if (/^export /m.test(plain)) throw new Error('@rhwp/core has a new kind of export');

const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data: blob:">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, shrink-to-fit=no">
<style>html,body{margin:0;padding:0;background:#fff;overflow:hidden;-webkit-text-size-adjust:none}</style></head><body>
<script>
globalThis.pageErrors = [];
addEventListener('error', (e) => pageErrors.push(e.message));
addEventListener('unhandledrejection', (e) => pageErrors.push(String(e.reason)));
</script>
<script>
(() => {
'use strict';
const { initRhwp, HwpDocument } = (() => {
${plain}
})();
const WASM_GZ = '${wasm}';
${page}
})();
</script></body></html>`;

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'hwp.html'), html);
cpSync(join(pkg, 'LICENSE'), join(out, 'rhwp-LICENSE.txt'));
cpSync(join(pkg, 'notices/THIRD_PARTY_LICENSES.md'), join(out, 'rhwp-THIRD_PARTY_LICENSES.md'));
console.log(`HWP converter: ${(html.length / 1e6).toFixed(1)} MB`);
