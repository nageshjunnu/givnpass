import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation } from '@tanstack/react-query';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { errorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import type { AuthStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { radii, useTheme } from '../../theme';
import { OnboardingHeader } from './OnboardingHeader';
import { HeroTile } from '../../components/HeroTile';
import { authRepository } from './authRepository';

export function OtpScreen({
  route,
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Otp'>) {
  const t = useTheme();
  const showToast = useAppStore((s) => s.showToast);
  const updateOnboarding = useAuthStore((s) => s.updateOnboarding);
  const { mobile } = route.params;

  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [verifiedState, setVerifiedState] = useState(false);
  const inputRefs = useRef<Array<React.ElementRef<typeof TextInput> | null>>([]);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const triggerShake = () => {
    shakeX.value = withSequence(
      withTiming(-8, { duration: 55 }),
      withTiming(8, { duration: 55 }),
      withTiming(-6, { duration: 55 }),
      withTiming(6, { duration: 55 }),
      withTiming(0, { duration: 55 }),
    );
  };

  const code = digits.join('');

  const verifyMutation = useMutation({
    mutationFn: () => authRepository.verifyOtp(mobile, code),
    onSuccess: () => {
      haptics.success();
      setVerifiedState(true);
      updateOnboarding({ step: 3, otpVerified: true, mobile });
      setTimeout(() => navigation.navigate('Password'), 650);
    },
    onError: () => {
      haptics.error();
      triggerShake();
    },
  });

  const resendMutation = useMutation({
    mutationFn: () => authRepository.requestOtp({ mobile, purpose: 'register', accepted: true }),
    onSuccess: (res) => {
      setSecondsLeft(30);
      showToast(`New code sent${res.devOtpHint ? ` (dev OTP: ${res.devOtpHint})` : ''}`, 'success');
    },
  });

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (clean.length > 1) {
      // Support SMS OTP paste across all 6 boxes
      const next = ['', '', '', '', '', ''];
      clean
        .slice(0, 6)
        .split('')
        .forEach((ch, idx) => {
          next[idx] = ch;
        });
      setDigits(next);
      const focusIdx = Math.min(5, clean.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <OnboardingHeader step={2} onBack={() => navigation.goBack()} />
      <HeroTile icon="🛡️" hue="teal" />

      <View style={styles.head}>
        <Text style={[styles.title, { color: t.text }]}>Verify your number</Text>
        <Text style={[styles.sub, { color: t.textSecondary }]}>
          Enter the 6-digit code we sent to <Text style={{ color: t.text, fontWeight: '700' }}>+91 {mobile}</Text>
        </Text>
      </View>

      <Animated.View style={[styles.otpRow, shakeStyle]}>
        {digits.map((d, idx) => (
          <TextInput
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            value={d}
            onChangeText={(v) => handleDigitChange(idx, v)}
            onKeyPress={({ nativeEvent }) => {
              if (nativeEvent.key === 'Backspace' && !digits[idx] && idx > 0) {
                inputRefs.current[idx - 1]?.focus();
              }
            }}
            keyboardType="number-pad"
            maxLength={6}
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            accessibilityLabel={`OTP digit ${idx + 1}`}
            style={[
              styles.otpBox,
              {
                backgroundColor: d ? t.panelSolid : t.cardInner,
                borderColor: verifyMutation.isError
                  ? t.rose
                  : verifiedState
                  ? t.emerald
                  : d
                  ? t.accent
                  : t.border,
                color: t.text,
              },
            ]}
          />
        ))}
      </Animated.View>

      {verifyMutation.isError ? (
        <Text style={[styles.err, { color: t.rose }]}>{errorMessage(verifyMutation.error)}</Text>
      ) : (
        <Text style={[styles.hint, { color: t.textMuted }]}>
          Local dev OTP is 123456 · Paste supported
        </Text>
      )}

      <View style={styles.resendRow}>
        {secondsLeft > 0 ? (
          <Text style={[styles.resendText, { color: t.textSecondary }]}>
            Resend code in 0:{String(secondsLeft).padStart(2, '0')}
          </Text>
        ) : (
          <Pressable onPress={() => resendMutation.mutate()}>
            <Text style={[styles.link, { color: t.accent }]}>Resend code</Text>
          </Pressable>
        )}
        <Text style={{ color: t.textMuted }}>·</Text>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={[styles.link, { color: t.accent }]}>Change number</Text>
        </Pressable>
      </View>

      <Button
        label={verifiedState ? 'Verified' : 'Verify & continue'}
        variant={verifiedState ? 'success' : 'primary'}
        loading={verifyMutation.isPending}
        disabled={code.length !== 6}
        onPress={() => verifyMutation.mutate()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 18 },
  head: { alignItems: 'center', gap: 6 },
  title: { fontSize: 25, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpBox: {
    flex: 1,
    height: 58,
    borderRadius: radii.md,
    borderWidth: 1.5,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '800',
  },
  err: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  hint: { fontSize: 12.5, textAlign: 'center' },
  resendRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  resendText: { fontSize: 13, fontWeight: '600' },
  link: { fontSize: 13.5, fontWeight: '700' },
});
