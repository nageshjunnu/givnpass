import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { GlassCard } from '../../components/GlassCard';
import { Screen } from '../../components/Screen';
import type { AuthStackParamList } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme';
import type { NotificationPreferences } from '../../types/domain';
import { OnboardingHeader } from './OnboardingHeader';
import { HeroTile } from '../../components/HeroTile';

const ALERT_OPTIONS: Array<{
  key: keyof Pick<NotificationPreferences, 'alerts' | 'events' | 'deals' | 'messages' | 'digest'>;
  icon: string;
  title: string;
  desc: string;
}> = [
  { key: 'alerts', icon: '🚨', title: 'Nearby alerts', desc: 'Safety, power, water & weather' },
  { key: 'events', icon: '🎉', title: 'Events & meetups', desc: 'Reminders for what you join' },
  { key: 'deals', icon: '🎟️', title: 'Deals near me', desc: 'Offers from local Hyderabad spots' },
  { key: 'messages', icon: '💬', title: 'Messages & replies', desc: 'When neighbors write to you' },
  { key: 'digest', icon: '📰', title: 'Weekly digest', desc: 'A Sunday roundup of your area' },
];

export function OnboardingAlertsScreen({
  route,
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'OnboardingAlerts'>) {
  const t = useTheme();
  const onboarding = useAuthStore((s) => s.onboarding);
  const updateOnboarding = useAuthStore((s) => s.updateOnboarding);
  const [prefs, setPrefs] = useState<NotificationPreferences>(onboarding.notificationPrefs);

  const toggle = (key: (typeof ALERT_OPTIONS)[number]['key']) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const goNext = () => {
    updateOnboarding({ notificationPrefs: prefs });
    navigation.navigate('OnboardingSummary', { password: route.params.password });
  };

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <OnboardingHeader step={7} onBack={() => navigation.goBack()} onSkip={goNext} />
      <HeroTile icon="🔔" hue="amber" />

      <View style={styles.head}>
        <Text style={[styles.title, { color: t.text }]}>Stay in the loop</Text>
        <Text style={[styles.sub, { color: t.textSecondary }]}>
          Choose what pings you. You can change this anytime in Profile.
        </Text>
      </View>

      <GlassCard noPadding>
        {ALERT_OPTIONS.map((item, idx) => (
          <View
            key={item.key}
            style={[
              styles.row,
              idx < ALERT_OPTIONS.length - 1 && { borderBottomWidth: 1, borderBottomColor: t.border },
            ]}
          >
            <View style={[styles.emBox, { backgroundColor: t.cardInner }]}>
              <Text style={styles.em}>{item.icon}</Text>
            </View>
            <View style={styles.copy}>
              <Text style={[styles.rowTitle, { color: t.text }]}>{item.title}</Text>
              <Text style={[styles.rowDesc, { color: t.textSecondary }]}>{item.desc}</Text>
            </View>
            <Switch
              value={Boolean(prefs[item.key])}
              onValueChange={() => toggle(item.key)}
              trackColor={{ true: t.accent }}
            />
          </View>
        ))}
      </GlassCard>

      <Button label="Finish setup" onPress={goNext} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  head: { alignItems: 'center', gap: 4 },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 13.5, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  emBox: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  em: { fontSize: 20 },
  copy: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 14.5, fontWeight: '700' },
  rowDesc: { fontSize: 12 },
});
