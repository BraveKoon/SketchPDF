// Replaces index.js in the simulator check only (.github/workflows/ios-check.yml).
// Runs the app's own conversion code on sample files, then shows a few screens.
import React, { useEffect, useState } from 'react';
import { registerRootComponent } from 'expo';
import { File, Paths } from 'expo-file-system';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import App from '../App';
import { toPdf, type PickedPdf } from '../src/files';
import { pdfToImages } from '../src/native';
import { getPageCount, imagesToPdf, insertBlankPage } from '../src/pdf/ops';
import { loadRecent, persistOutput, removeRecent, type RecentItem } from '../src/recent';
import { ContinueScreen } from '../src/screens/ContinueScreen';
import { FilesScreen } from '../src/screens/FilesScreen';
import ToolScreen from '../src/screens/ToolScreen';
import { TOOLS, type ImageSet, type Output } from '../src/tools';

const write = async (name: string, text: string) => {
  const f = new File(Paths.document, name);
  f.create({ overwrite: true });
  await f.write(text);
};
const read = async (name: string) => new Uint8Array(await new File(Paths.document, name).arrayBuffer());
const tool = (id: string) => TOOLS.find((t) => t.id === id)!;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function check() {
  const log: Record<string, unknown> = {};
  // Used when a conversion fails, so that one failure does not hide the results of the other steps.
  let pdf: PickedPdf = { name: 'fallback.pdf', bytes: await insertBlankPage(await imagesToPdf([{ type: 'png', bytes: await read('icon.png') }]), 1) };
  for (const name of ['sample.hwp', 'sample.hwpx']) try {
    const t = Date.now();
    const raw = await read(name);
    log[`${name} size`] = raw.length;
    pdf = await toPdf(name, raw);
    log[name] = { pages: await getPageCount(pdf.bytes), bytes: pdf.bytes.length, ms: Date.now() - t };
    await persistOutput(`한글 ${pdf.name}`, [{ name: `${name}.pdf`, bytes: pdf.bytes }]);
  } catch (e) { log[`FAILED ${name}`] = String(e); await persistOutput(`한글 ${name}.pdf`, [{ name: `${name}.pdf`, bytes: pdf.bytes }]); }
  const [rotated] = await tool('rotate').run([pdf], ['2'], {}) as Output[];
  const set = await tool('toimages').run([rotated], [''], { toImages: pdfToImages }) as ImageSet;
  const saved = await persistOutput(set.name, set.images);
  log.images = saved.files.map((f) => ({ name: f.name, bytes: f.size }));
  const locked = await tool('encrypt').run([pdf], ['1234'], {}) as Output[];
  log.lockedError = await pdfToImages(locked[0].bytes, [0]).then(() => 'NO ERROR', (e) => String(e));
  log.badHwpError = await toPdf('bad.hwp', new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 1, 2, 3])).then(() => 'NO ERROR', (e) => String(e));
  const extra = await persistOutput('지울 파일.pdf', [{ name: 'x.pdf', bytes: pdf.bytes }]);
  await removeRecent(extra);
  log.deleted = !extra.files[0].exists;
  const recent = await loadRecent();
  log.recent = recent.map((r) => ({ name: r.name, files: r.files.length, size: r.size }));
  return { log, pdf, item: recent.find((r) => r.name.startsWith('한글'))! };
}

const noop = () => {};
function Root() {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<{ pdf: PickedPdf; item: RecentItem }>();
  useEffect(() => {
    (async () => {
      try {
        const r = await check();
        setData(r);
        await write('result.json', JSON.stringify({ ok: Object.keys(r.log).every((k) => !k.startsWith('FAILED')), ...r.log }));
        for (let i = 1; i <= 4; i++) { setStep(i); await wait(4000); await write(`screen-${i}`, 'ready'); await wait(6000); }
      } catch (e) { await write('result.json', JSON.stringify({ ok: false, error: String(e), stack: e instanceof Error ? e.stack : '' })); }
    })();
  }, []);
  if (!data || step === 0) return null;
  if (step === 1) return <App />;
  return (
    <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: '#F4F1EA' }}>
      {step === 2 && <ContinueScreen item={data.item} onBack={noop} onOpen={noop} />}
      {step === 3 && <ToolScreen tool={tool('signdraw')} initial={data.pdf} onBack={noop} onContinue={noop} />}
      {step === 4 && <FilesScreen recent={[data.item]} onPhotos={noop} onRecent={noop} onContinue={noop} onChanged={noop} />}
    </SafeAreaView></SafeAreaProvider>
  );
}
registerRootComponent(Root);
