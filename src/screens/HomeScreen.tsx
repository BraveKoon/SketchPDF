import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LogoMark } from '../components/ui';
import { GROUPS, TOOLS, type Tool } from '../tools';
import { colors, radius, shadow } from '../theme';

const PERKS = ['병합·분할·압축·암호화', '서명·워터마크·양식', '광고·로그인 없음', '기기 안에서만 처리'];
const byId = new Map(TOOLS.map((t) => [t.id, t]));

export function HomeScreen({ onOpen }: { onOpen: (t: Tool) => void }) {
  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.body} bounces={false}>
        <View style={styles.hero}>
          <LogoMark size={84} />
          <Text style={styles.title}>SketchPDF</Text>
          <Text style={styles.lead}>손쉽게 다루는 내 PDF</Text>
        </View>

        <View style={styles.perks}>
          {PERKS.map((p) => (
            <View key={p} style={styles.perk}><Text style={styles.perkText}>✓ {p}</Text></View>
          ))}
        </View>

        {GROUPS.map((g) => (
          <View key={g.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{g.title}</Text>
            <View style={styles.grid}>
              {g.ids.map((id) => {
                const t = byId.get(id);
                if (!t) return null;
                return (
                  <Pressable key={id} accessibilityRole="button" accessibilityLabel={t.title} onPress={() => onOpen(t)}
                    style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.sunken }]}>
                    <View style={styles.iconWrap}><Text style={styles.icon}>{t.icon}</Text></View>
                    <Text style={styles.cardTitle}>{t.title}</Text>
                    <Text style={styles.cardDesc} numberOfLines={2}>{t.desc}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
        <Text style={styles.foot}>모든 기능이 무료예요</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, paddingBottom: 36 },
  hero: { alignItems: 'center', marginTop: 20, marginBottom: 22 },
  title: { marginTop: 16, fontSize: 32, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  lead: { marginTop: 4, fontSize: 17, color: colors.sub },
  perks: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 8 },
  perk: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: 12 },
  perkText: { color: colors.sub, fontSize: 13, fontWeight: '600' },
  section: { marginTop: 22 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.sub, marginBottom: 10, marginLeft: 4, letterSpacing: 0.2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '47.8%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.border, minHeight: 132, ...shadow },
  iconWrap: { width: 40, height: 40, borderRadius: radius.sm + 2, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 20 },
  cardTitle: { marginTop: 10, fontSize: 16, fontWeight: '700', color: colors.text },
  cardDesc: { marginTop: 3, fontSize: 13, color: colors.sub, lineHeight: 18 },
  foot: { marginTop: 26, textAlign: 'center', color: colors.accentPress, fontWeight: '700' },
});
