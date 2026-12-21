import brandLogo from '../../assets/givnpass-logo.webp';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { useTranslation } from '../../localization/i18n';
import type { AuthStackParamList } from '../../navigation/types';
import { useAuthStore } from '../../store/authStore';
import { radii, useTheme } from '../../theme';

const VALUE_POINTS = [
  {
    icon: '⚡',
    title: 'Real-time local signals',
    sub: 'What’s happening around you, right now',
  },
  {
    icon: '🤝',
    title: 'Neighbors helping neighbors',
    sub: 'Ask, offer and show up for your area',
  },
  {
    icon: '📍',
    title: 'Tuned to your locality',
    sub: 'Pick your areas and what you care about',
  },
];

export function WelcomeScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Welcome'>) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const onboarding = useAuthStore((s) => s.onboarding);
  const resetOnboarding = useAuthStore((s) => s.resetOnboarding);

  const ink = t.isDark ? '#F8FAFC' : '#0B0B14';
  const secondary = t.isDark ? '#9AA6BA' : '#6B7280';
  const canResume = onboarding.otpVerified && Boolean(onboarding.mobile);

  return (
    <Screen onboardingBg contentStyle={styles.container}>
      <View style={styles.heroWrap}>
        <Image source={brandLogo} style={styles.logoTile} resizeMode="cover" />

        <Text style={[styles.title, { color: ink }]}>{tr('welcomeTitle')}</Text>
        <Text style={[styles.sub, { color: secondary }]}>{tr('welcomeSub')}</Text>
      </View>

      <View style={styles.list}>
        {VALUE_POINTS.map((item) => (
          <View
            key={item.title}
            style={[styles.featureCard, { backgroundColor: t.isDark ? '#1B2336' : '#F3F3F8' }]}
          >
            <View style={[styles.emBox, { backgroundColor: t.isDark ? '#0F1627' : '#FFFFFF' }]}>
              <Text style={styles.emText}>{item.icon}</Text>
            </View>
            <View style={styles.featureText}>
              <Text style={[styles.featureTitle, { color: ink }]}>{item.title}</Text>
              <Text style={[styles.featureSub, { color: secondary }]}>{item.sub}</Text>
            </View>
          </View>
        ))}
      </View>

      {canResume ? (
        <Button
          label="Resume setup"
          variant="success"
          onPress={() => navigation.navigate('Password')}
        />
      ) : null}

      <View style={styles.actions}>
        <Button
          label={tr('createAccount')}
          onPress={() => {
            resetOnboarding();
            navigation.navigate('Register');
          }}
        />
        <Button label={tr('login')} variant="soft" onPress={() => navigation.navigate('Login')} />
      </View>

      <Text style={[styles.footer, { color: t.textMuted }]}>
        🔒 GivNpass · Hyderabad neighborhood network
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingBottom: 24,
    justifyContent: 'center',
    gap: 18,
  },
  heroWrap: { alignItems: 'center', gap: 10 },
  logoTile: {
    width: 108,
    height: 108,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 6,
  },
  title: { fontSize: 27, fontWeight: '800', letterSpacing: -0.5, textAlign: 'center' },
  sub: { fontSize: 14.5, lineHeight: 21, textAlign: 'center', maxWidth: 330 },
  list: { gap: 10 },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: radii.lg,
  },
  emBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emText: { fontSize: 20 },
  featureText: { flex: 1, gap: 2 },
  featureTitle: { fontSize: 14.5, fontWeight: '700' },
  featureSub: { fontSize: 14, lineHeight: 18 },
  actions: { gap: 10, marginTop: 4 },
  footer: { textAlign: 'center', fontSize: 12, fontWeight: '600' },
});
