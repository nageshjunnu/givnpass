import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { TextField } from '../../components/TextField';
import type { AuthStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme';
import { analyzePassword, generateStrongPassword } from '../../utils/password';
import { OnboardingHeader } from './OnboardingHeader';
import { HeroTile } from '../../components/HeroTile';

const CHECKLIST = [
  { key: 'len', label: '12+ characters' },
  { key: 'cs', label: 'Upper & lowercase' },
  { key: 'num', label: 'A number' },
  { key: 'sym', label: 'A symbol' },
] as const;

const METER_COLORS = ['#CBD5E1', '#EF4444', '#F97316', '#F59E0B', '#22C55E', '#16A34A'] as const;
const METER_FILL = [0, 18, 36, 56, 80, 100] as const;

export function PasswordScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Password'>) {
  const t = useTheme();
  const updateOnboarding = useAuthStore((s) => s.updateOnboarding);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>();

  const analysis = analyzePassword(password);
  const meterColor = METER_COLORS[analysis.level];

  const handleContinue = () => {
    if (analysis.common) {
      haptics.error();
      setError('This password is too common — choose a stronger one.');
      return;
    }
    if (analysis.level < 3) {
      haptics.error();
      setError('Make your password Fair or stronger to continue.');
      return;
    }
    haptics.success();
    updateOnboarding({ step: 4 });
    navigation.navigate('OnboardingProfile', { password });
  };

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <OnboardingHeader step={3} onBack={() => navigation.goBack()} />
      <HeroTile icon="🔒" hue="violet" />

      <View style={styles.head}>
        <Text style={[styles.title, { color: t.text }]}>Create a password</Text>
        <Text style={[styles.sub, { color: t.textSecondary }]}>
          Make it long, mixed, and hard to guess.
        </Text>
      </View>

      <TextField
        label="Password"
        icon="🔑"
        placeholder="Create a strong password"
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          setError(undefined);
        }}
        isPassword
        autoCapitalize="none"
        maxLength={64}
        error={error}
        rightSlot={
          <Pressable
            onPress={() => {
              haptics.selection();
              setPassword(generateStrongPassword());
              setError(undefined);
            }}
          >
            <Text style={[styles.suggestBtn, { color: t.accent }]}>✦ Suggest strong</Text>
          </Pressable>
        }
      />

      <View style={styles.meterSection}>
        <View style={styles.meterLabelRow}>
          <Text style={[styles.metaLabel, { color: t.textSecondary }]}>Password strength</Text>
          <Text style={[styles.metaValue, { color: analysis.level > 0 ? meterColor : t.textMuted }]}>
            {analysis.label}
          </Text>
        </View>

        <View style={[styles.meterTrack, { backgroundColor: t.cardInner, borderColor: t.border }]}>
          <View
            style={[
              styles.meterBar,
              { width: `${METER_FILL[analysis.level]}%`, backgroundColor: meterColor },
            ]}
          />
        </View>

        <Text
          style={[
            styles.crackHint,
            { color: analysis.common ? t.rose : t.textSecondary },
          ]}
        >
          {!password
            ? 'Use 12+ characters with a mix of everything.'
            : analysis.common
            ? '⚠ Too common — easy to guess'
            : `⏱ Estimated time to crack: ${analysis.crackEstimate}`}
        </Text>
      </View>

      <View style={styles.reqGrid}>
        {CHECKLIST.map((item) => {
          const met = password.length > 0 && analysis.requirements[item.key];
          return (
            <View key={item.key} style={styles.reqItem}>
              <View
                style={[
                  styles.reqDot,
                  {
                    backgroundColor: met ? meterColor : 'transparent',
                    borderColor: met ? meterColor : t.border,
                  },
                ]}
              >
                {met ? <Text style={styles.reqTick}>✓</Text> : null}
              </View>
              <Text
                style={[
                  styles.reqLabel,
                  { color: met ? t.text : t.textMuted, fontWeight: met ? '700' : '500' },
                ]}
              >
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>

      <Button label="Save & continue" disabled={!password} onPress={handleContinue} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  head: { alignItems: 'center', gap: 4 },
  title: { fontSize: 25, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 14, textAlign: 'center' },
  suggestBtn: { fontSize: 13, fontWeight: '700' },
  meterSection: { gap: 8 },
  meterLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaLabel: { fontSize: 13, fontWeight: '600' },
  metaValue: { fontSize: 13, fontWeight: '800' },
  meterTrack: {
    height: 14,
    borderRadius: 99,
    borderWidth: 1,
    overflow: 'hidden',
  },
  meterBar: { height: '100%', borderRadius: 99 },
  crackHint: { fontSize: 12.5, fontWeight: '600' },
  reqGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  reqItem: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reqDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reqTick: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  reqLabel: { fontSize: 13 },
});
