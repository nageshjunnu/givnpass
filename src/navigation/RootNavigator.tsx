import { useReducedMotion } from '../hooks/useReducedMotion';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import brandLogo from '../assets/givnpass-logo.webp';
import { AppTourModal } from '../components/AppTourModal';
import { Button } from '../components/Button';
import { ForgotPasswordScreen } from '../features/auth/ForgotPasswordScreen';
import { LoginScreen } from '../features/auth/LoginScreen';
import { OnboardingAlertsScreen } from '../features/auth/OnboardingAlertsScreen';
import { OnboardingAreaScreen } from '../features/auth/OnboardingAreaScreen';
import { OnboardingInterestsScreen } from '../features/auth/OnboardingInterestsScreen';
import { OnboardingProfileScreen } from '../features/auth/OnboardingProfileScreen';
import { OnboardingSummaryScreen } from '../features/auth/OnboardingSummaryScreen';
import { OtpScreen } from '../features/auth/OtpScreen';
import { PasswordScreen } from '../features/auth/PasswordScreen';
import { RegisterScreen } from '../features/auth/RegisterScreen';
import { WelcomeScreen } from '../features/auth/WelcomeScreen';
import { ExploreScreen } from '../features/explore/ExploreScreen';
import { HomeScreen } from '../features/feed/HomeScreen';
import { ChatThreadScreen } from '../features/messaging/ChatThreadScreen';
import { MessagesScreen } from '../features/messaging/MessagesScreen';
import { AdminConsoleScreen } from '../features/moderation/AdminConsoleScreen';
import { NotificationsScreen } from '../features/notifications/NotificationsScreen';
import { ProfileScreen } from '../features/profile/ProfileScreen';
import { RadarScreen } from '../features/radar/RadarScreen';
import { CreateSignalScreen } from '../features/signals/CreateSignalScreen';
import { DraftsScreen } from '../features/signals/DraftsScreen';
import { WalletScreen } from '../features/wallet/WalletScreen';
import { useAuthStore } from '../store/authStore';
import { useTheme } from '../theme';
import type { AuthStackParamList, MainStackParamList } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();

export function RootNavigator() {
  const t = useTheme();
  const reduced = useReducedMotion();
  const slide = { animation: reduced ? 'none' : 'slide_from_right', gestureEnabled: true } as const;
  const { status, restore, unlockWithBiometrics } = useAuthStore();

  useEffect(() => {
    void restore();
  }, [restore]);

  if (status === 'loading') {
    return (
      <View style={[styles.center, { backgroundColor: t.bg, gap: 16 }]}>
        <Image
          source={brandLogo}
          style={{ width: 88, height: 88, borderRadius: 24 }}
          resizeMode="cover"
        />
        <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>GivNpass</Text>
        <ActivityIndicator size="large" color={t.accent} />
      </View>
    );
  }

  if (status === 'locked') {
    return (
      <View style={[styles.center, { backgroundColor: t.bg, padding: 24, gap: 14 }]}>
        <Text style={{ fontSize: 40 }}>🫆</Text>
        <Text style={{ color: t.text, fontSize: 22, fontWeight: '800' }}>GivNpass Locked</Text>
        <Text style={{ color: t.textSecondary, textAlign: 'center', fontSize: 14 }}>
          Use Face ID or Fingerprint to unlock your Hyderabad feed.
        </Text>
        <Button label="Unlock GivNpass" onPress={() => void unlockWithBiometrics()} />
      </View>
    );
  }

  if (status === 'out') {
    return (
      <AuthStack.Navigator screenOptions={{ headerShown: false }}>
        <AuthStack.Screen name="Welcome" component={WelcomeScreen} />
        <AuthStack.Screen name="Login" component={LoginScreen} />
        <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <AuthStack.Screen name="Register" component={RegisterScreen} />
        <AuthStack.Screen name="Otp" component={OtpScreen} />
        <AuthStack.Screen name="Password" component={PasswordScreen} />
        <AuthStack.Screen name="OnboardingProfile" component={OnboardingProfileScreen} />
        <AuthStack.Screen name="OnboardingArea" component={OnboardingAreaScreen} />
        <AuthStack.Screen name="OnboardingInterests" component={OnboardingInterestsScreen} />
        <AuthStack.Screen name="OnboardingAlerts" component={OnboardingAlertsScreen} />
        <AuthStack.Screen name="OnboardingSummary" component={OnboardingSummaryScreen} />
      </AuthStack.Navigator>
    );
  }

  return (
    <>
      <MainStack.Navigator screenOptions={{ headerShown: false }}>
        <MainStack.Screen name="Home" component={HomeScreen} />
        <MainStack.Screen name="Radar" component={RadarScreen} />
        <MainStack.Screen name="Explore" component={ExploreScreen} />
        <MainStack.Screen name="CreateSignal" component={CreateSignalScreen} />
        <MainStack.Screen name="Drafts" component={DraftsScreen} />
        <MainStack.Screen name="Messages" options={slide} component={MessagesScreen} />
        <MainStack.Screen name="ChatThread" options={slide} component={ChatThreadScreen} />
        <MainStack.Screen name="Profile" options={slide} component={ProfileScreen} />
        <MainStack.Screen name="Wallet" component={WalletScreen} />
        <MainStack.Screen name="Notifications" component={NotificationsScreen} />
        <MainStack.Screen name="AdminConsole" component={AdminConsoleScreen} />
      </MainStack.Navigator>
      <AppTourModal />
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
