import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { errorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { TextField } from '../../components/TextField';
import type { AuthStackParamList } from '../../navigation/types';
import { useAppStore } from '../../store/appStore';
import { useTheme } from '../../theme';
import { analyzePassword } from '../../utils/password';
import { authRepository } from './authRepository';

export function ForgotPasswordScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>) {
  const t = useTheme();
  const showToast = useAppStore((s) => s.showToast);
  const [step, setStep] = useState<'mobile' | 'reset'>('mobile');
  const [mobile, setMobile] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const requestMutation = useMutation({
    mutationFn: () => authRepository.requestOtp({ mobile, purpose: 'reset' }),
    onSuccess: (res) => {
      showToast(`Reset code sent${res.devOtpHint ? ` (dev OTP: ${res.devOtpHint})` : ''}`, 'success');
      setStep('reset');
    },
  });

  const resetMutation = useMutation({
    mutationFn: () => authRepository.resetPassword({ mobile, code, newPassword }),
    onSuccess: () => {
      showToast('Password updated. You can now log in.', 'success');
      navigation.navigate('Login');
    },
  });

  const pwAnalysis = analyzePassword(newPassword);

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <Pressable onPress={() => navigation.goBack()} style={styles.backRow}>
        <Text style={[styles.backText, { color: t.accent }]}>‹ Back to Login</Text>
      </Pressable>

      <View style={styles.head}>
        <Text style={[styles.title, { color: t.text }]}>Reset password</Text>
        <Text style={[styles.sub, { color: t.textSecondary }]}>
          {step === 'mobile'
            ? 'Enter your registered 10-digit mobile number to receive an OTP.'
            : `Enter the 6-digit OTP sent to +91 ${mobile} and choose a new password.`}
        </Text>
      </View>

      {step === 'mobile' ? (
        <>
          <TextField
            label="Mobile number"
            icon="📱"
            prefix="+91"
            keyboardType="number-pad"
            maxLength={10}
            value={mobile}
            onChangeText={(v) => setMobile(v.replace(/\D/g, ''))}
            placeholder="9876543210"
          />
          {requestMutation.isError ? (
            <Text style={[styles.err, { color: t.rose }]}>{errorMessage(requestMutation.error)}</Text>
          ) : null}
          <Button
            label="Send reset code"
            loading={requestMutation.isPending}
            disabled={!/^[6-9]\d{9}$/.test(mobile)}
            onPress={() => requestMutation.mutate()}
          />
        </>
      ) : (
        <>
          <TextField
            label="6-digit OTP"
            icon="🛡️"
            keyboardType="number-pad"
            maxLength={6}
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
            placeholder="123456"
          />
          <TextField
            label="New password"
            icon="🔑"
            isPassword
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="At least 12 mixed characters"
            hint={newPassword ? `Strength: ${pwAnalysis.label}` : undefined}
          />
          {resetMutation.isError ? (
            <Text style={[styles.err, { color: t.rose }]}>{errorMessage(resetMutation.error)}</Text>
          ) : null}
          <Button
            label="Save new password"
            loading={resetMutation.isPending}
            disabled={code.length !== 6 || pwAnalysis.level < 3}
            onPress={() => resetMutation.mutate()}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  backRow: { alignSelf: 'flex-start' },
  backText: { fontSize: 15, fontWeight: '700' },
  head: { gap: 4 },
  title: { fontSize: 25, fontWeight: '800' },
  sub: { fontSize: 14, lineHeight: 20 },
  err: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
});
