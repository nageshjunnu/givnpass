import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery } from '@tanstack/react-query';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { errorMessage } from '../../api/client';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { TextField } from '../../components/TextField';
import { useDebounce } from '../../hooks/useDebounce';
import type { AuthStackParamList } from '../../navigation/types';
import { haptics } from '../../services/haptics/hapticService';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { useTheme } from '../../theme';
import { RegisterFormInput, registerSchema } from '../../utils/validation';
import { OnboardingHeader } from './OnboardingHeader';
import { HeroTile } from '../../components/HeroTile';
import { authRepository } from './authRepository';

export function RegisterScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Register'>) {
  const t = useTheme();
  const showToast = useAppStore((s) => s.showToast);
  const onboarding = useAuthStore((s) => s.onboarding);
  const updateOnboarding = useAuthStore((s) => s.updateOnboarding);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegisterFormInput>({
    resolver: zodResolver(registerSchema),
    mode: 'onChange',
    defaultValues: {
      name: onboarding.name,
      username: onboarding.username,
      mobile: onboarding.mobile,
      accepted: onboarding.accepted,
    },
  });

  const username = watch('username');
  const debouncedUsername = useDebounce(username.trim().toLowerCase(), 400);
  const usernameFormatValid = registerSchema.shape.username.safeParse(debouncedUsername).success;

  const usernameCheck = useQuery({
    queryKey: ['username-check', debouncedUsername],
    queryFn: () => authRepository.checkUsername(debouncedUsername),
    enabled: usernameFormatValid,
  });

  const isTaken =
    debouncedUsername === username.trim().toLowerCase() &&
    usernameCheck.data?.available === false;
  const isAvailable =
    debouncedUsername === username.trim().toLowerCase() &&
    usernameCheck.data?.available === true;

  const sendOtp = useMutation({
    mutationFn: (vals: RegisterFormInput) =>
      authRepository.requestOtp({
        name: vals.name,
        username: vals.username,
        mobile: vals.mobile,
        accepted: vals.accepted,
        purpose: 'register',
      }),
    onSuccess: (res, vals) => {
      haptics.success();
      updateOnboarding({
        step: 2,
        name: vals.name.trim(),
        username: vals.username.trim().toLowerCase(),
        mobile: vals.mobile,
        accepted: vals.accepted,
      });
      if (res.devOtpHint) {
        showToast(`Verification code sent (dev OTP: ${res.devOtpHint})`, 'success');
      }
      navigation.navigate('Otp', { mobile: vals.mobile });
    },
    onError: () => haptics.error(),
  });

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <OnboardingHeader step={1} onBack={() => navigation.goBack()} />
      <HeroTile icon="👤" hue="indigo" />

      <View style={styles.head}>
        <Text style={[styles.title, { color: t.text }]}>Create your account</Text>
        <Text style={[styles.sub, { color: t.textSecondary }]}>
          Tell us a little about you. It only takes a moment.
        </Text>
      </View>

      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <TextField
            label="Full name"
            icon="👤"
            placeholder="e.g. Anjali Reddy"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            autoCapitalize="words"
            maxLength={40}
            valid={!errors.name && field.value.trim().length >= 2}
            error={errors.name?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="username"
        render={({ field }) => (
          <View style={styles.userGroup}>
            <TextField
              label="Username"
              icon="@"
              atPrefix
              placeholder="choose a username"
              value={field.value}
              onChangeText={(v) => field.onChange(v.toLowerCase().replace(/[^a-z0-9._]/g, ''))}
              onBlur={field.onBlur}
              autoCapitalize="none"
              maxLength={20}
              checking={usernameCheck.isFetching}
              valid={isAvailable && !errors.username}
              successMessage={isAvailable ? `@${debouncedUsername} is available` : undefined}
              error={
                errors.username?.message ??
                (isTaken ? `@${debouncedUsername} is already taken` : undefined)
              }
              hint="3–20 letters, numbers, dots or underscores."
            />
            {isTaken && usernameCheck.data?.suggestion ? (
              <Pressable
                onPress={() =>
                  setValue('username', usernameCheck.data!.suggestion!, { shouldValidate: true })
                }
              >
                <Text style={[styles.suggestion, { color: t.accent }]}>
                  Tap to use @{usernameCheck.data.suggestion}
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}
      />

      <Controller
        control={control}
        name="mobile"
        render={({ field }) => (
          <TextField
            label="Mobile number"
            icon="📱"
            prefix="+91"
            placeholder="9876543210"
            value={field.value}
            onChangeText={(v) => field.onChange(v.replace(/\D/g, '').slice(0, 10))}
            onBlur={field.onBlur}
            keyboardType="number-pad"
            maxLength={10}
            valid={!errors.mobile && /^[6-9]\d{9}$/.test(field.value)}
            error={errors.mobile?.message}
            hint="We’ll text a 6-digit code to verify it."
          />
        )}
      />

      <Controller
        control={control}
        name="accepted"
        render={({ field }) => (
          <View style={styles.termsRow}>
            <Switch
              accessibilityLabel="Accept Terms and Privacy Policy"
              value={field.value}
              onValueChange={field.onChange}
              trackColor={{ true: t.accent }}
            />
            <Text style={[styles.termsText, { color: t.textSecondary }]}>
              I agree to the <Text style={{ color: t.text, fontWeight: '700' }}>Terms</Text> &{' '}
              <Text style={{ color: t.text, fontWeight: '700' }}>Privacy Policy</Text>
            </Text>
          </View>
        )}
      />
      {errors.accepted ? (
        <Text style={[styles.err, { color: t.rose }]}>{errors.accepted.message}</Text>
      ) : null}
      {sendOtp.isError ? (
        <Text style={[styles.err, { color: t.rose }]}>{errorMessage(sendOtp.error)}</Text>
      ) : null}

      <Button
        label="Send verification code"
        loading={sendOtp.isPending}
        disabled={isTaken}
        onPress={handleSubmit((vals) => sendOtp.mutate(vals))}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  head: { alignItems: 'center', gap: 4, marginBottom: 4 },
  title: { fontSize: 25, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 14, textAlign: 'center' },
  userGroup: { gap: 4 },
  suggestion: { fontSize: 12.5, fontWeight: '700', paddingLeft: 4 },
  termsRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  termsText: { flex: 1, fontSize: 13, lineHeight: 18 },
  err: { fontSize: 12.5, fontWeight: '700', textAlign: 'center' },
});
