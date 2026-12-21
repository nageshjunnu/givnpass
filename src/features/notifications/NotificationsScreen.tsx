import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { GlassCard } from '../../components/GlassCard';
import { Screen } from '../../components/Screen';
import type { MainStackParamList } from '../../navigation/types';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import { notificationsRepository } from './notificationsRepository';

export function NotificationsScreen({
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'Notifications'>) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);

  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsRepository.list,
  });

  const items = query.data?.items ?? [];
  const prefs = query.data?.preferences;

  const handleMarkAllRead = async () => {
    await notificationsRepository.markAllRead();
    void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    showToast('All notifications marked read');
  };

  return (
    <Screen contentStyle={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: t.pill }]}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>‹</Text>
        </Pressable>
        <Text style={[styles.title, { color: t.text }]}>Activity & Alerts</Text>
        <Pressable onPress={handleMarkAllRead}>
          <Text style={{ color: t.accent, fontSize: 12.5, fontWeight: '700' }}>Mark read</Text>
        </Pressable>
      </View>

      {prefs ? (
        <GlassCard style={styles.quietCard}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontWeight: '700', fontSize: 14 }}>
              🌙 Quiet Hours (11 PM – 7 AM)
            </Text>
            <Text style={{ color: t.textMuted, fontSize: 11.5 }}>
              Silence non-urgent notifications overnight
            </Text>
          </View>
          <Switch
            value={Boolean(prefs.quietHoursEnabled)}
            onValueChange={async (val) => {
              await notificationsRepository.updatePreferences({ quietHoursEnabled: val });
              void queryClient.invalidateQueries({ queryKey: ['notifications'] });
            }}
            trackColor={{ true: t.accent }}
          />
        </GlassCard>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon="🔔"
          title="You’re all caught up"
          subtitle="Nearby alerts, replies, and event reminders will appear here."
        />
      ) : (
        items.map((item) => (
          <GlassCard
            key={item.id}
            strongBorder={!item.read}
            style={[styles.notifCard, !item.read && { backgroundColor: t.panelSolid }]}
          >
            <View style={styles.notifTop}>
              <Text style={[styles.notifTitle, { color: t.text }]}>{item.title}</Text>
              {!item.read ? <View style={[styles.dot, { backgroundColor: t.accent }]} /> : null}
            </View>
            <Text style={{ color: t.textSecondary, fontSize: 13 }}>{item.body}</Text>
          </GlassCard>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 19, fontWeight: '800', flex: 1, marginLeft: 10 },
  quietCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  notifCard: { gap: 4, borderRadius: radii.lg },
  notifTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  notifTitle: { fontSize: 14, fontWeight: '700', flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
