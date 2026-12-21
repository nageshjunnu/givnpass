import { api } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import type { ClaimedPerk, Perk, WalletActivityItem } from '../../types/domain';

export interface WalletResponse {
  credits: number;
  dailyPointsEarned: number;
  claimedPerks: ClaimedPerk[];
  activity: WalletActivityItem[];
  perks: Perk[];
}

export const walletRepository = {
  async getSummary(): Promise<WalletResponse> {
    const res = await api.get<WalletResponse>(ENDPOINTS.wallet.summary);
    return res.data;
  },

  async claimPerk(perkId: string): Promise<{
    claimed: ClaimedPerk;
    credits: number;
    activity: WalletActivityItem[];
  }> {
    const res = await api.post<{
      claimed: ClaimedPerk;
      credits: number;
      activity: WalletActivityItem[];
    }>(ENDPOINTS.wallet.claim, { perkId });
    return res.data;
  },
};
