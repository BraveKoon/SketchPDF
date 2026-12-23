import React from 'react';
import { ActionSheetIOS, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatSize, previewAll, shareAll } from '../files';
import { formatWhen, isImageSet, removeRecent, type RecentItem } from '../recent';
import type { Tool } from '../tools';
import { colors, radius, shadow } from '../theme';

export function ToolCard({ tool, onOpen }: { tool: Tool; onOpen: (t: Tool) => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={tool.title} onPress={() => onOpen(tool)}
      style={({ pressed }) => [s.card, pressed && { backgroundColor: colors.sunken }]}>
      <View style={s.iconWrap}><Text style={s.icon}>{tool.icon}</Text></View>
      <Text style={s.cardTitle}>{tool.title}</Text>
      <Text style={s.cardDesc} numberOfLines={3}>{tool.desc}</Text>
    </Pressable>
  );
}

export interface RecentActions { onContinue: (i: RecentItem) => void; onChanged: () => void }

/** Tapping a file goes on working with it; the menu has the rest. */
export function RecentRow({ item, onContinue, onChanged }: { item: RecentItem } & RecentActions) {
  const image = isImageSet(item);
  const open = () => { if (image) previewAll(item.files).catch(() => {}); else onContinue(item); };
  const remove = () => Alert.alert('파일을 삭제할까요?', `"${item.name}"을(를) 이 앱에서 지웁니다. 되돌릴 수 없어요.`, [
    { text: '취소', style: 'cancel' },
    { text: '삭제', style: 'destructive', onPress: () => removeRecent(item).catch(() => {}).then(onChanged) },
  ]);
  const menu = () => ActionSheetIOS.showActionSheetWithOptions(
    { title: item.name, options: ['미리보기', '저장 / 공유', '삭제', '취소'], destructiveButtonIndex: 2, cancelButtonIndex: 3 },
    (i) => {
      if (i === 0) previewAll(item.files).catch(() => {});
      if (i === 1) shareAll(item.files).catch(() => {});
      if (i === 2) remove();
    },
  );
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={item.name} onPress={open} style={s.row}>
      <View style={s.thumb}><Text style={s.thumbText}>{image ? 'JPG' : 'PDF'}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={s.rowName} numberOfLines={1}>{item.name}</Text>
        <Text style={s.rowMeta}>{formatWhen(item.at)} · {formatSize(item.size)}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${item.name} 메뉴`} hitSlop={10} onPress={menu}>
        <Text style={s.more}>⋯</Text>
      </Pressable>
    </Pressable>
  );
}

export function Empty({ text }: { text: string }) {
  return <Text style={s.empty}>{text}</Text>;
}

export const s = StyleSheet.create({
  card: { width: '47.8%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.border, minHeight: 132, ...shadow },
  iconWrap: { width: 44, height: 44, borderRadius: radius.sm + 2, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 22 },
  cardTitle: { marginTop: 10, fontSize: 16, fontWeight: '700', color: colors.text },
  cardDesc: { marginTop: 3, fontSize: 13, color: colors.sub, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  thumb: { width: 44, height: 56, borderRadius: 6, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  thumbText: { fontSize: 11, fontWeight: '800', color: colors.accentPress },
  rowName: { fontSize: 17, fontWeight: '600', color: colors.text },
  rowMeta: { marginTop: 3, fontSize: 13, color: colors.sub },
  more: { fontSize: 26, color: colors.sub, paddingHorizontal: 6 },
  empty: { textAlign: 'center', color: colors.sub, marginTop: 28, fontSize: 15, lineHeight: 22 },
});
