import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { errorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { GlassCard } from '../../components/GlassCard';
import { Screen } from '../../components/Screen';
import { HeroTile } from '../../components/HeroTile';
import { TextField } from '../../components/TextField';
import type { AuthStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme';
import { LoginFormInput, loginSchema } from '../../utils/validation';
import { authRepository } from './authRepository';

export function LoginScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Login'>) {
  const t = useTheme();
  const signIn = useAuthStore((s) => s.signIn);
  const [loginSuccess, setLoginSuccess] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: LoginFormInput) =>
      authRepository.login({
        identifier: values.identifier,
        password: values.password,
        deviceName: `${Platform.OS.toUpperCase()} GivNpass App`,
      }),
    onSuccess: (data) => {
      haptics.success();
      setLoginSuccess(true);
      setTimeout(() => {
        void signIn(
          {
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            deviceId: data.deviceId,
          },
          data.user,
        );
      }, 650);
    },
    onError: () => haptics.error(),
  });

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <Pressable onPress={() => navigation.goBack()} style={styles.backRow}>
        <Text style={[styles.backText, { color: t.accent }]}>‹ Back</Text>
      </Pressable>
      <HeroTile icon="📡" hue="indigo" />

      <View style={styles.head}>
        <Text style={[styles.title, { color: t.text }]}>Welcome back</Text>
        <Text style={[styles.sub, { color: t.textSecondary }]}>
          Log in with your GivNpass username or Indian mobile number.
        </Text>
      </View>

      <Controller
        control={control}
        name="identifier"
        render={({ field }) => (
          <TextField
            label="Username or mobile number"
            icon="👤"
            placeholder="arjun.builds or 9849011004"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            autoCapitalize="none"
            error={errors.identifier?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field }) => (
          <TextField
            label="Password"
            icon="🔑"
            placeholder="Enter your password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            isPassword
            error={errors.password?.message}
            rightSlot={
              <Pressable onPress={() => navigation.navigate('ForgotPassword')}>
                <Text style={[styles.forgot, { color: t.accent }]}>Forgot password?</Text>
              </Pressable>
            }
          />
        )}
      />

      {mutation.isError ? (
        <Text style={[styles.error, { color: t.rose }]}>{errorMessage(mutation.error)}</Text>
      ) : null}

      <Button
        label={loginSuccess ? 'Signed in' : 'Log in'}
        variant={loginSuccess ? 'success' : 'primary'}
        loading={mutation.isPending}
        onPress={handleSubmit((vals) => mutation.mutate(vals))}
      />

      <GlassCard style={styles.demoCard}>
        <Text style={[styles.demoTitle, { color: t.text }]}>Local Dev Quick Login</Text>
        <Text style={[styles.demoSub, { color: t.textSecondary }]}>
          Tap to fill seeded Hyderabad neighbor account (`arjun.builds`):
        </Text>
        <Button
          label="Fill Demo Neighbor Credentials"
          variant="soft"
          onPress={() => {
            setValue('identifier', 'arjun.builds');
            setValue('password', 'GivNpass#Hyd2026');
          }}
        />
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  backRow: { alignSelf: 'flex-start', paddingVertical: 4 },
  backText: { fontSize: 15, fontWeight: '700' },
  head: { gap: 4 },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.4 },
  sub: { fontSize: 14, lineHeight: 20 },
  forgot: { fontSize: 12.5, fontWeight: '700' },
  error: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  demoCard: { gap: 10, marginTop: 8 },
  demoTitle: { fontSize: 13.5, fontWeight: '800' },
  demoSub: { fontSize: 12 },
});
