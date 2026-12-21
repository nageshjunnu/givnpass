import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { GlassCard } from '../../components/GlassCard';
import { Screen } from '../../components/Screen';
import type { MainStackParamList } from '../../navigation/types';
import { useDraftsStore } from '../../store/draftsStore';
import { useTheme } from '../../theme';

export function DraftsScreen({
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'Drafts'>) {
  const t = useTheme();
  const drafts = useDraftsStore((s) => s.drafts);
  const deleteDraft = useDraftsStore((s) => s.deleteDraft);

  return (
    <Screen contentStyle={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: t.pill }]}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>‹</Text>
        </Pressable>
        <Text style={[styles.title, { color: t.text }]}>Saved Drafts ({drafts.length})</Text>
      </View>

      {drafts.length === 0 ? (
        <EmptyState
          icon="📝"
          title="No saved drafts yet"
          subtitle="Save unfinished neighborhood signals here to edit or schedule later."
          actionLabel="Create Signal"
          onAction={() => navigation.replace('CreateSignal', {})}
        />
      ) : (
        drafts.map((d) => (
          <GlassCard key={d.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={[styles.cat, { color: t.accent }]}>{d.category} · {d.zone}</Text>
              <Pressable onPress={() => deleteDraft(d.id)}>
                <Text style={{ color: t.rose, fontSize: 12, fontWeight: '700' }}>Delete</Text>
              </Pressable>
            </View>
            <Text style={[styles.draftTitle, { color: t.text }]}>
              {d.title || 'Untitled Signal'}
            </Text>
            <Text numberOfLines={2} style={{ color: t.textSecondary, fontSize: 13 }}>
              {d.body || 'No description yet'}
            </Text>
            <Pressable
              onPress={() => navigation.replace('CreateSignal', { draft: d })}
              style={[styles.resumeBtn, { backgroundColor: t.indigoSoft }]}
            >
              <Text style={{ color: t.accent, fontWeight: '700', fontSize: 13 }}>
                Resume Editing ›
              </Text>
            </Pressable>
          </GlassCard>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '800' },
  card: { gap: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cat: { fontSize: 12, fontWeight: '700' },
  draftTitle: { fontSize: 15.5, fontWeight: '800' },
  resumeBtn: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
});
