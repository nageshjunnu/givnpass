import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { SIGNAL_CATEGORIES } from '../../constants/categories';
import type { AuthStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { useAuthStore } from '../../store/authStore';
import { radii, useTheme } from '../../theme';
import { OnboardingHeader } from './OnboardingHeader';
import { HeroTile } from '../../components/HeroTile';

export function OnboardingInterestsScreen({
  route,
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'OnboardingInterests'>) {
  const t = useTheme();
  const onboarding = useAuthStore((s) => s.onboarding);
  const updateOnboarding = useAuthStore((s) => s.updateOnboarding);
  const [interests, setInterests] = useState<string[]>(onboarding.interests);

  const cats = SIGNAL_CATEGORIES.filter((c) => c.id !== 'All');

  const toggle = (id: string) => {
    haptics.selection();
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleNext = () => {
    updateOnboarding({ step: 7, interests });
    navigation.navigate('OnboardingAlerts', { password: route.params.password });
  };

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <OnboardingHeader step={6} onBack={() => navigation.goBack()} />
      <HeroTile icon="✨" hue="pink" />

      <View style={styles.head}>
        <Text style={[styles.title, { color: t.text }]}>What do you care about?</Text>
        <Text style={[styles.sub, { color: t.textSecondary }]}>
          Choose at least 2 — we’ll tune your For You feed.
        </Text>
      </View>

      <View style={styles.grid}>
        {cats.map((cat) => {
          const selected = interests.includes(cat.id);
          return (
            <Pressable
              key={cat.id}
              onPress={() => toggle(cat.id)}
              style={[
                styles.card,
                {
                  backgroundColor: selected ? t.panelSolid : t.pill,
                  borderColor: selected ? t.accent : t.border,
                },
              ]}
            >
              <View style={styles.cardTop}>
                <View style={[styles.emBox, { backgroundColor: t.cardInner }]}>
                  <Text style={styles.em}>{cat.icon}</Text>
                </View>
                <View
                  style={[
                    styles.checkCircle,
                    {
                      backgroundColor: selected ? t.accent : 'transparent',
                      borderColor: selected ? t.accent : t.border,
                    },
                  ]}
                >
                  {selected ? <Text style={styles.tick}>✓</Text> : null}
                </View>
              </View>
              <Text style={[styles.catTitle, { color: t.text }]}>{cat.id}</Text>
              <Text style={[styles.catDesc, { color: t.textSecondary }]}>{cat.description}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.counter, { color: interests.length >= 2 ? t.emerald : t.textMuted }]}>
        {interests.length >= 2
          ? `✓ ${interests.length} selected`
          : interests.length === 1
          ? 'Pick one more'
          : 'Select at least 2 interests'}
      </Text>

      <Button label="Continue" disabled={interests.length < 2} onPress={handleNext} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  head: { alignItems: 'center', gap: 4 },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 13.5, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    width: '48.2%',
    minHeight: 118,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    padding: 12,
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  emBox: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  em: { fontSize: 20 },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  catTitle: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  catDesc: { fontSize: 11.5, lineHeight: 15 },
  counter: { textAlign: 'center', fontSize: 13, fontWeight: '700' },
});
