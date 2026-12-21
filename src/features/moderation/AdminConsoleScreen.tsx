import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../../components/Button';
import { GlassCard } from '../../components/GlassCard';
import { Screen } from '../../components/Screen';
import type { MainStackParamList } from '../../navigation/types';
import { useAppStore } from '../../store/appStore';
import { radii, useTheme } from '../../theme';
import { moderationRepository } from './moderationRepository';

export function AdminConsoleScreen({
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'AdminConsole'>) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);

  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const dashQuery = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: moderationRepository.getDashboard,
  });

  const kpis = dashQuery.data?.kpis;
  const openReports = (dashQuery.data?.reports ?? []).filter((r) => r.status === 'open');

  const handleGrievance = async () => {
    if (!subject.trim() || !description.trim()) return;
    try {
      await moderationRepository.submitGrievance(subject.trim(), description.trim());
      setSubject('');
      setDescription('');
      showToast('Grievance logged with Grievance Officer', 'success');
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    } catch {
      showToast('Could not submit grievance', 'error');
    }
  };

  return (
    <Screen contentStyle={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={[styles.backBtn, { backgroundColor: t.pill }]}>
          <Text style={{ color: t.text, fontSize: 18, fontWeight: '800' }}>‹</Text>
        </Pressable>
        <Text style={[styles.title, { color: t.text }]}>Trust, Safety & Admin</Text>
      </View>

      {kpis ? (
        <View style={styles.kpiGrid}>
          <GlassCard style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: t.text }]}>{kpis.totalUsers}</Text>
            <Text style={{ color: t.textMuted, fontSize: 11 }}>Neighbors</Text>
          </GlassCard>
          <GlassCard style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: t.emerald }]}>{kpis.activeSignals}</Text>
            <Text style={{ color: t.textMuted, fontSize: 11 }}>Active Signals</Text>
          </GlassCard>
          <GlassCard style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: t.rose }]}>{kpis.openReports}</Text>
            <Text style={{ color: t.textMuted, fontSize: 11 }}>Open Reports</Text>
          </GlassCard>
          <GlassCard style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: t.accent }]}>{kpis.medianActionMinutes}m</Text>
            <Text style={{ color: t.textMuted, fontSize: 11 }}>Median Action</Text>
          </GlassCard>
        </View>
      ) : null}

      {dashQuery.isError ? (
        <GlassCard>
          <Text style={{ color: t.textSecondary, fontSize: 13 }}>
            Admin KPIs require moderator/admin role. You can still submit a grievance below.
          </Text>
        </GlassCard>
      ) : null}

      {openReports.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Text style={[styles.secTitle, { color: t.text }]}>Moderation Queue</Text>
          {openReports.map((rep) => (
            <GlassCard key={rep.id} style={{ gap: 8 }}>
              <Text style={{ color: t.text, fontWeight: '700' }}>Signal {rep.signalId}</Text>
              <Text style={{ color: t.textSecondary, fontSize: 12.5 }}>Reason: {rep.reason}</Text>
              <View style={styles.btnRow}>
                <Button
                  label="Dismiss"
                  variant="soft"
                  onPress={async () => {
                    await moderationRepository.actionReport(rep.id, 'dismiss', false);
                    void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
                  }}
                  style={{ flex: 1 }}
                />
                <Button
                  label="Takedown + Warn"
                  variant="danger"
                  onPress={async () => {
                    await moderationRepository.actionReport(rep.id, 'takedown', true);
                    void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
                  }}
                  style={{ flex: 1 }}
                />
              </View>
            </GlassCard>
          ))}
        </View>
      ) : null}

      <Text style={[styles.secTitle, { color: t.text }]}>In-App Grievance Redressal (IT Rules 2021)</Text>
      <GlassCard style={{ gap: 10 }}>
        <TextInput
          value={subject}
          onChangeText={setSubject}
          placeholder="Grievance subject"
          placeholderTextColor={t.textMuted}
          style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.cardInner }]}
        />
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Describe the issue or takedown request…"
          placeholderTextColor={t.textMuted}
          multiline
          style={[styles.input, { color: t.text, borderColor: t.border, backgroundColor: t.cardInner, minHeight: 72 }]}
        />
        <Button label="Submit to Grievance Officer" onPress={handleGrievance} />
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 19, fontWeight: '800' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48.2%', padding: 14, gap: 2 },
  kpiVal: { fontSize: 22, fontWeight: '800' },
  secTitle: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  btnRow: { flexDirection: 'row', gap: 8 },
  input: { borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13.5 },
});
