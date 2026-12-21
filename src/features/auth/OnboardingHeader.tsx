import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme';

interface OnboardingHeaderProps {
  step: number;
  totalSteps?: number;
  onBack?: () => void;
  onSkip?: () => void;
}

export function OnboardingHeader({
  step,
  totalSteps = 7,
  onBack,
  onSkip,
}: OnboardingHeaderProps) {
  const t = useTheme();
  const pct = Math.min(100, Math.max(0, (step / totalSteps) * 100));

  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={[styles.backBtn, { backgroundColor: t.pill, borderColor: t.border }]}
          >
            <Text style={[styles.backIcon, { color: t.text }]}>‹</Text>
          </Pressable>
        ) : (
          <View style={styles.spacer} />
        )}

        <Text style={[styles.stepLabel, { color: t.textSecondary }]}>
          STEP {step} OF {totalSteps}
        </Text>

        {onSkip ? (
          <Pressable onPress={onSkip} accessibilityRole="button" style={styles.skipBtn}>
            <Text style={[styles.skipText, { color: t.textSecondary }]}>Skip</Text>
          </Pressable>
        ) : (
          <View style={styles.spacer} />
        )}
      </View>

      <View style={[styles.track, { backgroundColor: t.border }]}>
        <LinearGradient
          colors={['#6366F1', '#06B6D4']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${pct}%` }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, marginBottom: 4 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 38,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: { fontSize: 22, fontWeight: '700', marginTop: -2 },
  spacer: { width: 44 },
  stepLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  skipBtn: {
    minWidth: 44,
    alignItems: 'flex-end',
    paddingVertical: 6,
  },
  skipText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  track: {
    height: 4,
    borderRadius: 99,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 99,
  },
});
