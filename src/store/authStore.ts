import { create } from 'zustand';
import { registerTokenHooks } from '../api/client';
import { biometricService } from '../services/biometrics/biometricService';
import { socketService } from '../services/socket/socketService';
import { fastStorage } from '../services/storage/mmkv';
import { secureStorage } from '../services/storage/secureStorage';
import type { OnboardingDraft, Session, User } from '../types/domain';

const SESSION_KEY = 'givnpass.session.v2';
const USER_KEY = 'givnpass.user.v2';
const ONBOARDING_KEY = 'givnpass.onboarding.draft';
const BIOMETRIC_KEY = 'givnpass.biometric.enabled';

export const defaultOnboardingDraft: OnboardingDraft = {
  step: 0,
  name: '',
  username: '',
  mobile: '',
  accepted: false,
  otpVerified: false,
  photo: '',
  bio: '',
  areas: [],
  radiusKm: 3,
  interests: [],
  notificationPrefs: {
    alerts: true,
    events: true,
    deals: true,
    messages: true,
    digest: false,
  },
};

interface AuthState {
  status: 'loading' | 'out' | 'locked' | 'in';
  session: Session | null;
  user: User | null;
  biometricEnabled: boolean;
  onboarding: OnboardingDraft;
  restore: () => Promise<void>;
  signIn: (session: Session, user: User) => Promise<void>;
  updateUser: (user: User) => void;
  signOut: () => Promise<void>;
  unlockWithBiometrics: () => Promise<boolean>;
  setBiometricEnabled: (enabled: boolean) => void;
  updateOnboarding: (patch: Partial<OnboardingDraft>) => void;
  resetOnboarding: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  session: null,
  user: null,
  biometricEnabled: false,
  onboarding: fastStorage.getJson<OnboardingDraft>(ONBOARDING_KEY, defaultOnboardingDraft),

  restore: async () => {
    try {
      const rawSession = await secureStorage.getItem(SESSION_KEY);
      const cachedUser = fastStorage.getJson<User | null>(USER_KEY, null);
      const bioEnabled = fastStorage.getJson<boolean>(BIOMETRIC_KEY, false);
      const savedDraft = fastStorage.getJson<OnboardingDraft>(ONBOARDING_KEY, defaultOnboardingDraft);

      if (rawSession && cachedUser) {
        const parsedSession = JSON.parse(rawSession) as Session;
        set({
          session: parsedSession,
          user: cachedUser,
          biometricEnabled: bioEnabled,
          onboarding: savedDraft,
          status: bioEnabled ? 'locked' : 'in',
        });
        if (!bioEnabled) {
          socketService.connect(parsedSession.accessToken);
        }
        return;
      }
      set({
        status: 'out',
        biometricEnabled: bioEnabled,
        onboarding: savedDraft,
      });
    } catch {
      set({ status: 'out' });
    }
  },

  signIn: async (session, user) => {
    await secureStorage.setItem(SESSION_KEY, JSON.stringify(session));
    fastStorage.setJson(USER_KEY, user);
    fastStorage.remove(ONBOARDING_KEY);
    set({
      session,
      user,
      status: 'in',
      onboarding: defaultOnboardingDraft,
    });
    socketService.connect(session.accessToken);
  },

  updateUser: (user) => {
    fastStorage.setJson(USER_KEY, user);
    set({ user });
  },

  signOut: async () => {
    await secureStorage.removeItem(SESSION_KEY);
    fastStorage.remove(USER_KEY);
    socketService.disconnect();
    set({ session: null, user: null, status: 'out' });
  },

  unlockWithBiometrics: async () => {
    const ok = await biometricService.authenticate('Unlock GivNpass Hyderabad');
    if (ok) {
      const token = get().session?.accessToken;
      set({ status: 'in' });
      if (token) socketService.connect(token);
    }
    return ok;
  },

  setBiometricEnabled: (enabled) => {
    fastStorage.setJson(BIOMETRIC_KEY, enabled);
    set({ biometricEnabled: enabled });
  },

  updateOnboarding: (patch) => {
    const next = { ...get().onboarding, ...patch };
    fastStorage.setJson(ONBOARDING_KEY, next);
    set({ onboarding: next });
  },

  resetOnboarding: () => {
    fastStorage.remove(ONBOARDING_KEY);
    set({ onboarding: defaultOnboardingDraft });
  },
}));

registerTokenHooks({
  getAccessToken: () => useAuthStore.getState().session?.accessToken ?? null,
  getRefreshToken: () => useAuthStore.getState().session?.refreshToken ?? null,
  onTokensUpdated: async (accessToken, refreshToken) => {
    const current = useAuthStore.getState().session;
    const nextSession: Session = { ...current, accessToken, refreshToken };
    await secureStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    useAuthStore.setState({ session: nextSession });
  },
  onUnauthorized: async () => {
    await useAuthStore.getState().signOut();
  },
});
