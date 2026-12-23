import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ToolCard } from '../components/Cards';
import { Button } from '../components/ui';
import { formatSize, previewAll, shareAll, type PickedPdf } from '../files';
import { formatWhen, type RecentItem } from '../recent';
import { TOOLS, type Tool } from '../tools';
import { colors } from '../theme';

const NEXT = TOOLS.filter((t) => t.source !== 'images' && t.id !== 'hwp');

/** One recent file: look at it, share it, or open it in any tool. */
export function ContinueScreen({ item, onBack, onOpen }: {
  item: RecentItem; onBack: () => void; onOpen: (t: Tool, file: PickedPdf) => void;
}) {
  const [busy, setBusy] = useState(false);
  const open = async (t: Tool) => {
    if (busy) return;
    setBusy(true);
    try { onOpen(t, { name: item.name, bytes: new Uint8Array(await item.files[0].arrayBuffer()) }); }
    catch (e) { Alert.alert('파일을 열지 못했습니다', e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  return (
    <ScrollView contentContainerStyle={s.wrap}>
      <Pressable accessibilityRole="button" onPress={onBack} hitSlop={10}><Text style={s.back}>‹ 뒤로</Text></Pressable>
      <Text style={s.title}>{item.name}</Text>
      <Text style={s.meta}>{formatWhen(item.at)} · {formatSize(item.size)}</Text>
      <View style={s.row}>
        <Button small variant="secondary" label="미리보기" onPress={() => previewAll(item.files).catch(() => {})} />
        <Button small label="저장 / 공유" onPress={() => shareAll(item.files).catch(() => {})} />
        {busy && <ActivityIndicator color={colors.accent} />}
      </View>
      <Text style={s.h}>이어서 작업하기</Text>
      <View style={s.grid}>{NEXT.map((t) => <ToolCard key={t.id} tool={t} onOpen={open} />)}</View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, paddingBottom: 36 },
  back: { color: colors.accentPress, fontSize: 17, fontWeight: '700' },
  title: { marginTop: 14, fontSize: 24, fontWeight: '800', color: colors.text },
  meta: { marginTop: 4, fontSize: 14, color: colors.sub },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  h: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 26, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
