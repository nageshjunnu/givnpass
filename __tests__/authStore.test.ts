import { useAuthStore } from '../src/store/authStore';
import type { User } from '../src/types/domain';

const mockUser: User = {
  id: 'u-1',
  name: 'Arjun Reddy',
  username: 'arjun.builds',
  mobile: '9849011004',
  role: 'user',
  zone: 'Gachibowli',
  areas: ['Gachibowli'],
  radiusKm: 5,
  interests: ['Events', 'Transit'],
  bio: 'Builder',
  avatar: '',
  followerCount: 10,
  followingCount: 5,
  privateAccount: false,
  presenceOptIn: true,
  online: true,
  walletCredits: 100,
  claimedPerks: [],
  walletActivity: [],
  notificationPrefs: {
    alerts: true,
    events: true,
    deals: true,
    messages: true,
    digest: false,
  },
};

describe('useAuthStore', () => {
  it('signs in, persists, and signs out cleanly', async () => {
    await useAuthStore.getState().signIn(
      { accessToken: 'acc-1', refreshToken: 'ref-1' },
      mockUser,
    );
    expect(useAuthStore.getState().status).toBe('in');
    expect(useAuthStore.getState().user?.username).toBe('arjun.builds');

    await useAuthStore.getState().signOut();
    expect(useAuthStore.getState().status).toBe('out');
    expect(useAuthStore.getState().user).toBeNull();
  });
});
