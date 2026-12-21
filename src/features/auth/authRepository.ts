import { api } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import type { DeviceSession, NotificationPreferences, Session, User } from '../../types/domain';

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  deviceId: string;
}

export const authRepository = {
  async checkUsername(username: string): Promise<{ available: boolean; suggestion?: string }> {
    const res = await api.get<{ available: boolean; suggestion?: string }>(
      ENDPOINTS.auth.checkUsername(username),
    );
    return res.data;
  },

  async requestOtp(payload: {
    name?: string;
    username?: string;
    mobile: string;
    accepted?: boolean;
    purpose?: 'register' | 'reset';
  }): Promise<{ sent: boolean; resendAfterSeconds: number; devOtpHint?: string }> {
    const res = await api.post<{ sent: boolean; resendAfterSeconds: number; devOtpHint?: string }>(
      ENDPOINTS.auth.requestOtp,
      payload,
    );
    return res.data;
  },

  async verifyOtp(mobile: string, code: string): Promise<{ verified: boolean }> {
    const res = await api.post<{ verified: boolean }>(ENDPOINTS.auth.verifyOtp, { mobile, code });
    return res.data;
  },

  async completeRegistration(payload: {
    name: string;
    username: string;
    mobile: string;
    password: string;
    bio: string;
    avatar: string;
    areas: string[];
    radiusKm: number;
    interests: string[];
    notificationPrefs: NotificationPreferences;
    deviceName: string;
  }): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>(ENDPOINTS.auth.registerComplete, payload);
    return res.data;
  },

  async login(payload: {
    identifier: string;
    password: string;
    deviceName: string;
  }): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>(ENDPOINTS.auth.login, payload);
    return res.data;
  },

  async resetPassword(payload: {
    mobile: string;
    code: string;
    newPassword: string;
  }): Promise<{ reset: boolean }> {
    const res = await api.post<{ reset: boolean }>(ENDPOINTS.auth.forgotReset, payload);
    return res.data;
  },

  async getDevices(): Promise<DeviceSession[]> {
    const res = await api.get<{ devices: DeviceSession[] }>(ENDPOINTS.auth.devices);
    return res.data.devices;
  },

  async logout(session: Session | null): Promise<void> {
    await api.post(ENDPOINTS.auth.logout, { refreshToken: session?.refreshToken });
  },

  async logoutAll(): Promise<void> {
    await api.post(ENDPOINTS.auth.logoutAll);
  },
};
