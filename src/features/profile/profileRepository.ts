import { api } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import type { SignalPost, User } from '../../types/domain';

export interface MyProfileResponse {
  user: User;
  mySignals: SignalPost[];
  bookmarkedSignals: SignalPost[];
  analytics: {
    signalsCount: number;
    totalLikes: number;
    totalConfirmations: number;
    estimatedReach: number;
  };
}

export const profileRepository = {
  async getMe(): Promise<MyProfileResponse> {
    const res = await api.get<MyProfileResponse>(ENDPOINTS.social.me);
    return res.data;
  },

  async updateMe(patch: {
    name?: string;
    bio?: string;
    zone?: string;
    privateAccount?: boolean;
    presenceOptIn?: boolean;
  }): Promise<{ user: User }> {
    const res = await api.patch<{ user: User }>(ENDPOINTS.social.me, patch);
    return res.data;
  },

  async getUserById(userId: string): Promise<{ user: User; signals: SignalPost[] }> {
    const res = await api.get<{ user: User; signals: SignalPost[] }>(
      ENDPOINTS.social.userById(userId),
    );
    return res.data;
  },

  async blockUser(userId: string): Promise<void> {
    await api.post(ENDPOINTS.social.block(userId));
  },

  async muteUser(userId: string): Promise<void> {
    await api.post(ENDPOINTS.social.mute(userId));
  },

  async exportMyData(): Promise<Record<string, unknown>> {
    const res = await api.get<Record<string, unknown>>(ENDPOINTS.social.exportData);
    return res.data;
  },

  async deleteAccount(): Promise<void> {
    await api.delete(ENDPOINTS.social.me);
  },
};
