import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { File } from 'expo-file-system';
import { File as FsFile } from 'expo-file-system';
import { formatSize, previewFile, shareFile } from '../files';
import { formatWhen, type RecentItem } from '../recent';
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

export function RecentRow({ item }: { item: RecentItem }) {
  const f: File = new FsFile(item.uri);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={item.name} onPress={() => previewFile(f).catch(() => {})} style={s.row}>
      <View style={s.thumb}><Text style={s.thumbText}>PDF</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={s.rowName} numberOfLines={1}>{item.name.replace(/^\d+_/, '')}</Text>
        <Text style={s.rowMeta}>PDF · {formatWhen(item.at)} · {formatSize(item.size)}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="공유" hitSlop={10} onPress={() => shareFile(f)}>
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
