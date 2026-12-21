import type { DraftSignal } from '../types/domain';

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  ForgotPassword: undefined;
  Register: undefined;
  Otp: { mobile: string };
  Password: undefined;
  OnboardingProfile: { password: string };
  OnboardingArea: { password: string };
  OnboardingInterests: { password: string };
  OnboardingAlerts: { password: string };
  OnboardingSummary: { password: string };
};

export type MainStackParamList = {
  Home: { publishedId?: string } | undefined;
  Radar: undefined;
  Explore: undefined;
  CreateSignal: { shareToStory?: boolean; draft?: DraftSignal };
  Drafts: undefined;
  Messages: { openUserId?: string } | undefined;
  ChatThread: { threadId: string };
  Profile: {neighborId:string} | undefined;
  Wallet: undefined;
  Notifications: undefined;
  AdminConsole: undefined;
};
