import { api } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import type { SignalPost, User } from '../../types/domain';

export interface ExploreResponse {
  total: number;
  grouped: Record<string, SignalPost[]>;
  trendingTags: Array<{ tag: string; count: number }>;
  popularAccounts: User[];
}

export const exploreRepository = {
  async getExplore(params: {
    locality?: string;
    category?: string;
    q?: string;
  }): Promise<ExploreResponse> {
    const res = await api.get<ExploreResponse>(ENDPOINTS.social.explore, { params });
    return res.data;
  },
};
