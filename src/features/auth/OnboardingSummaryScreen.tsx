import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation } from '@tanstack/react-query';
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { errorMessage } from '../../api/client';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { GlassCard } from '../../components/GlassCard';
import { Screen } from '../../components/Screen';
import { HeroTile } from '../../components/HeroTile';
import type { AuthStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { radii, useTheme } from '../../theme';
import { authRepository } from './authRepository';

export function OnboardingSummaryScreen({
  route,
}: NativeStackScreenProps<AuthStackParamList, 'OnboardingSummary'>) {
  const t = useTheme();
  const onboarding = useAuthStore((s) => s.onboarding);
  const signIn = useAuthStore((s) => s.signIn);
  const setSelectedZone = useAppStore((s) => s.setSelectedZone);

  const firstName = onboarding.name.trim().split(/\s+/)[0] || 'Neighbor';
  const maskedPhone = `+91 ${onboarding.mobile.slice(0, 2)}••••••${onboarding.mobile.slice(-2)}`;

  const completeMutation = useMutation({
    mutationFn: () =>
      authRepository.completeRegistration({
        name: onboarding.name,
        username: onboarding.username,
        mobile: onboarding.mobile,
        password: route.params.password,
        bio: onboarding.bio,
        avatar: onboarding.photo,
        areas: onboarding.areas,
        radiusKm: onboarding.radiusKm,
        interests: onboarding.interests,
        notificationPrefs: onboarding.notificationPrefs,
        deviceName: `${Platform.OS.toUpperCase()} GivNpass App`,
      }),
    onSuccess: async (data) => {
      haptics.success();
      if (onboarding.areas[0]) {
        setSelectedZone(onboarding.areas[0]);
      }
      await signIn(
        {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          deviceId: data.deviceId,
        },
        data.user,
      );
    },
    onError: () => haptics.error(),
  });

  const enabledNotifsCount = Object.values(onboarding.notificationPrefs).filter(Boolean).length;

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <HeroTile icon="✅" hue="green" />
      <View style={styles.head}>
        <Text style={styles.party}>✨</Text>
        <Text style={[styles.title, { color: t.text }]}>Welcome, {firstName}!</Text>
        <Text style={[styles.sub, { color: t.textSecondary }]}>
          Your Hyderabad feed is ready.
        </Text>
      </View>

      <GlassCard style={styles.summaryCard}>
        <View style={styles.userRow}>
          <Avatar uri={onboarding.photo} name={onboarding.name || 'N'} size={52} />
          <View style={styles.userCopy}>
            <Text style={[styles.userName, { color: t.text }]}>{onboarding.name}</Text>
            <Text style={[styles.userMeta, { color: t.textSecondary }]}>
              @{onboarding.username} · {maskedPhone}
            </Text>
          </View>
        </View>

        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: t.textMuted }]}>Areas</Text>
          <View style={styles.tags}>
            {onboarding.areas.map((a) => (
              <View key={a} style={[styles.tag, { backgroundColor: t.cardInner, borderColor: t.border }]}>
                <Text style={[styles.tagText, { color: t.text }]}>📍 {a}</Text>
              </View>
            ))}
            <View style={[styles.tag, { backgroundColor: t.cardInner, borderColor: t.border }]}>
              <Text style={[styles.tagText, { color: t.text }]}>{onboarding.radiusKm} km</Text>
            </View>
          </View>
        </View>

        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: t.textMuted }]}>Interests</Text>
          <View style={styles.tags}>
            {onboarding.interests.map((i) => (
              <View key={i} style={[styles.tag, { backgroundColor: t.cardInner, borderColor: t.border }]}>
                <Text style={[styles.tagText, { color: t.text }]}>{i}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.row}>
          <Text style={[styles.rowLabel, { color: t.textMuted }]}>Alerts</Text>
          <View style={[styles.tag, { backgroundColor: t.cardInner, borderColor: t.border }]}>
            <Text style={[styles.tagText, { color: t.text }]}>🔔 {enabledNotifsCount} active</Text>
          </View>
        </View>
      </GlassCard>

      {completeMutation.isError ? (
        <Text style={[styles.err, { color: t.rose }]}>{errorMessage(completeMutation.error)}</Text>
      ) : null}

      <Button
        label="Enter GivNpass"
        variant="success"
        loading={completeMutation.isPending}
        onPress={() => completeMutation.mutate()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', gap: 18 },
  head: { alignItems: 'center', gap: 6 },
  party: { fontSize: 42 },
  title: { fontSize: 27, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 15, textAlign: 'center' },
  summaryCard: { gap: 14 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  userCopy: { flex: 1, gap: 2 },
  userName: { fontSize: 16, fontWeight: '800' },
  userMeta: { fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  rowLabel: { width: 68, fontSize: 12.5, fontWeight: '700', paddingTop: 5 },
  tags: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  tagText: { fontSize: 12.5, fontWeight: '600' },
  err: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
});
