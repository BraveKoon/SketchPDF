import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatSize, pickImages, pickPdfs, previewAll, shareAll, type PickedPdf } from '../files';
import { pdfToImages } from '../native';
import { persistOutput, type RecentItem } from '../recent';
import { ensureCjkFont } from '../font';
import { getPageSizes, isLatin, signatureAspect, type ImageInput, type Stroke } from '../pdf/ops';
import type { Tool } from '../tools';
import PlacementCanvas, { type Placement } from '../components/PlacementCanvas';
import SignaturePad from '../components/SignaturePad';
import { Button } from '../components/ui';
import { colors, radius, shadow } from '../theme';

export default function ToolScreen({ tool, initial, onBack, onSaved, onContinue }: {
  tool: Tool; initial?: PickedPdf; onBack: () => void; onSaved?: () => void; onContinue: (item: RecentItem) => void;
}) {
  const [files, setFiles] = useState<PickedPdf[]>(initial ? [initial] : []);
  const [images, setImages] = useState<ImageInput[]>([]);
  const [vals, setVals] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [report, setReport] = useState('');
  const [results, setResults] = useState<{ item: RecentItem; note?: string }[]>([]);
  const [sizes, setSizes] = useState<{ w: number; h: number }[]>([]);
  const [place, setPlace] = useState<Placement>(tool.place?.defaults ?? { x: 0, y: 0, w: 10, h: 10 });
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [dragging, setDragging] = useState(false);

  const inputs = tool.inputs ?? [];
  const val = (i: number) => vals[i] ?? '';
  const hasPdf = tool.source !== 'images';
  const hasImg = tool.source === 'images' || tool.source === 'pdf+image';
  const ready = (!hasPdf || files.length > 0) && (!hasImg || images.length > 0)
    && (!tool.pad || strokes.length > 0)
    && inputs.every((inp, i) => inp.optional || val(i).trim().length > 0);

  // Page shape for the placement canvas.
  const pageNo = tool.place ? Math.max(1, Number(val(tool.place.pageInput)) || 1) : 1;
  const pg = sizes[Math.min(pageNo, sizes.length) - 1];
  const pageAspect = pg ? pg.w / pg.h : 1 / 1.414;
  const lockAspect = tool.place?.kind === 'signature' && strokes.length ? signatureAspect(strokes) : undefined;

  // Keep a hand-drawn signature's box in proportion with its strokes.
  useEffect(() => {
    if (!lockAspect) return;
    setPlace((p) => {
      const w = Math.min(p.w, 100);
      const h = ((w / 100) * pageAspect) / lockAspect * 100;
      return { ...p, w, h, x: Math.min(p.x, 100 - w), y: Math.min(p.y, Math.max(0, 100 - h)) };
    });
  }, [lockAspect, pageAspect]);

  // Page sizes for the placement canvas.
  useEffect(() => {
    if (!tool.place || !files[0]) return;
    let live = true;
    getPageSizes(files[0].bytes).then((s) => { if (live) setSizes(s); })
      .catch((e) => Alert.alert('파일을 불러오지 못했습니다', String(e instanceof Error ? e.message : e)));
    return () => { live = false; };
  }, [files, tool.place]);

  const pick = async (kind: 'pdf' | 'img') => {
    try {
      if (kind === 'img') setImages(await pickImages());
      else {
        const picked = await pickPdfs(tool.source === 'pdfs', () => setReading(true));
        if (picked.length === 0) return;
        setSizes([]);
        // Merging a recent file: add the new files after it.
        setFiles((old) => (tool.source === 'pdfs' && initial && old.length === 1 && old[0] === initial ? [initial, ...picked] : picked));
      }
      setResults([]);
    } catch (e) { Alert.alert('파일을 불러오지 못했습니다', String(e instanceof Error ? e.message : e)); }
    finally { setReading(false); }
  };

  const run = async () => {
    setBusy(true);
    try {
      if (tool.cjk && vals.some((v) => v && !isLatin(v))) await ensureCjkFont();
      if (tool.report) { setReport(await tool.report(files)); setResults([]); return; }
      setReport('');
      const outs = await tool.run(files, inputs.map((_, i) => val(i)), { images, place, strokes, toImages: pdfToImages });
      if (Array.isArray(outs)) {
        setResults(await Promise.all(outs.map(async (o) => ({ item: await persistOutput(o.name, [o]), note: o.note }))));
      } else setResults([{ item: await persistOutput(outs.name, outs.images) }]);
      onSaved?.();
    } catch (e) {
      Alert.alert('처리 실패', e instanceof Error ? e.message : '알 수 없는 오류 (암호화된 PDF는 지원하지 않습니다)');
    } finally { setBusy(false); }
  };

  const inSize = files.reduce((s, f) => s + f.bytes.length, 0);
  const placeLabel = tool.place?.kind === 'text' ? val(0) : tool.place?.kind === 'signature' ? '서명' : tool.place?.kind === 'image' ? '이미지' : '';

  return (
    <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled" scrollEnabled={!dragging}>
      <Pressable accessibilityRole="button" accessibilityLabel="도구 목록으로" onPress={onBack} hitSlop={10}><Text style={s.back}>‹ 뒤로</Text></Pressable>
      <Text style={s.title}>{tool.icon} {tool.title}</Text>
      <Text style={s.desc}>{tool.desc}</Text>

      {hasPdf && (
        <Button big variant="secondary" label={tool.source === 'pdfs' ? '📄  PDF·한글 파일 여러 개 선택' : tool.id === 'hwp' ? '📘  한글 파일 선택' : '📄  PDF·한글 파일 선택'} onPress={() => pick('pdf')} />
      )}
      {hasImg && (
        <Button big variant="secondary" label={tool.source === 'pdf+image' ? '🖼  서명 이미지 선택' : '🖼  이미지 선택'} onPress={() => pick('img')} />
      )}
      {reading && <View style={s.reading}><ActivityIndicator color={colors.accent} /><Text style={s.sub}>파일을 불러오는 중이에요…</Text></View>}
      {files.map((f, i) => <Text key={`${i}-${f.name}`} style={s.item}>📄 {f.name} · {formatSize(f.bytes.length)}</Text>)}
      {images.length > 0 && <Text style={s.item}>🖼️ 이미지 {images.length}장 선택됨</Text>}

      {tool.pad && (<View><Text style={s.label}>서명</Text><SignaturePad onChange={setStrokes} onGesture={setDragging} /></View>)}

      {inputs.map((inp, i) => (
        <View key={inp.label}>
          <Text style={s.label}>{inp.label}{inp.optional ? ' (선택)' : ''}</Text>
          <TextInput style={s.input} value={val(i)} onChangeText={(t) => setVals((v) => { const n = [...v]; n[i] = t; return n; })}
            placeholder={inp.placeholder} placeholderTextColor={colors.sub} secureTextEntry={inp.secure}
            autoCapitalize="none" autoCorrect={false} />
        </View>
      ))}

      {tool.place && files.length > 0 && (!tool.pad || strokes.length > 0) && (
        <PlacementCanvas pageAspect={pageAspect} value={place} onChange={setPlace} lockAspect={lockAspect} label={placeLabel} onGesture={setDragging}
          tint={tool.place.kind === 'rect' ? '#d4a800' : colors.accent} />
      )}

      {busy
        ? <View style={s.busy}><ActivityIndicator color="#fff" /></View>
        : <Button big label={tool.report ? '검사하기' : '실행하기'} disabled={!ready || reading} onPress={run} style={{ marginTop: 8 }} />}

      {!!report && <View style={s.result}><Text style={s.resName}>{report}</Text></View>}

      {results.map(({ item, note }) => (
        <View key={item.id} style={s.result}>
          <Text style={s.resName}>✅ {item.name} · {formatSize(item.size)}</Text>
          {!!note && <Text style={s.sub}>{note}</Text>}
          {tool.id === 'compress' && inSize > 0 && (
            <Text style={s.sub}>{formatSize(inSize)} → {formatSize(item.size)} ({Math.round((1 - item.size / inSize) * 100)}% 감소)</Text>
          )}
          <View style={s.row}>
            <Button small variant="secondary" label="미리보기" onPress={() => previewAll(item.files).catch(() => {})} />
            <Button small label="저장 / 공유" onPress={() => shareAll(item.files).catch(() => {})} />
          </View>
          {tool.id !== 'toimages' && <Button small variant="ghost" label="이 파일로 이어서 작업 ›" onPress={() => onContinue(item)} />}
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, gap: 12, paddingBottom: 36 },
  back: { color: colors.accentPress, fontSize: 17, fontWeight: '700' },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.3 },
  desc: { color: colors.sub, marginBottom: 4, fontSize: 15 },
  item: { color: colors.text, fontSize: 14 },
  label: { color: colors.sub, marginBottom: 6, marginTop: 4, fontSize: 14, fontWeight: '700' },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: 14, fontSize: 16, color: colors.text, backgroundColor: colors.surface },
  reading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  busy: { marginTop: 8, minHeight: 58, borderRadius: radius.md + 2, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  result: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, gap: 10, borderWidth: 1, borderColor: colors.border, ...shadow },
  resName: { color: colors.text, fontWeight: '700', lineHeight: 22 },
  sub: { color: colors.sub, fontSize: 14 },
  row: { flexDirection: 'row', gap: 10 },
});
