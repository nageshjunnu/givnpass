import { env } from '../../config/env';
import { sampleStories } from './sampleStories';
import { api } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { fastStorage } from '../../services/storage/mmkv';
import type {
  FeedMode,
  FeedSort,
  PollData,
  SignalComment,
  SignalPost,
  StoryGroup,
} from '../../types/domain';

const FEED_CACHE_KEY = 'givnpass.cache.feed.v1';
const STORIES_CACHE_KEY = 'givnpass.cache.stories.v1';

export interface FeedResponse {
  items: SignalPost[];
  total: number;
  page: number;
  hasMore: boolean;
}

export const feedRepository = {
  async getFeed(params: {
    locality: string;
    category: string;
    mode: FeedMode;
    sort: FeedSort;
    q: string;
    page: number;
  }): Promise<FeedResponse> {
    try {
      const res = await api.get<FeedResponse>(ENDPOINTS.signals.list, { params });
      if (params.page === 1 && !params.q) {
        fastStorage.setJson(FEED_CACHE_KEY, res.data);
      }
      return res.data;
    } catch (err) {
      if (params.page === 1) {
        const cached = fastStorage.getJson<FeedResponse | null>(FEED_CACHE_KEY, null);
        if (cached) return cached;
      }
      throw err;
    }
  },

  async getStories(): Promise<StoryGroup[]> {
    const key = STORIES_CACHE_KEY + '.' + env.environment;
    const cached = fastStorage
      .getJson<StoryGroup[]>(key, [])
      .filter((st) => st.expiresAt > Date.now());
    const [live, samples] = await Promise.allSettled([
      api.get<{ stories: StoryGroup[] }>(ENDPOINTS.signals.stories),
      env.environment === 'development'
        ? api.get<FeedResponse>(ENDPOINTS.signals.list, {
            params: { locality: 'Hyderabad', limit: 50 },
          })
        : Promise.resolve(null),
    ]);
    const stories =
      live.status === 'fulfilled' ? live.value.data.stories : cached.filter((st) => !st.preview);
    const previews =
      samples.status === 'fulfilled'
        ? sampleStories(samples.value?.data.items ?? [], stories)
        : cached.filter(
            (st) => st.preview && !stories.some((real) => real.authorId === st.authorId),
          );
    const groups = [...stories, ...previews];
    fastStorage.setJson(key, groups);
    return groups;
  },

  async markStorySeen(storyId: string): Promise<void> {
    await api.post(ENDPOINTS.signals.storySeen(storyId));
  },

  async reactToStory(storyId: string, emoji: string, replyText?: string): Promise<void> {
    await api.post(ENDPOINTS.signals.storyReact(storyId), { emoji, replyText });
  },

  async toggleLike(signalId: string): Promise<{ isLiked: boolean; likeCount: number }> {
    const res = await api.post<{ isLiked: boolean; likeCount: number }>(
      ENDPOINTS.signals.like(signalId),
    );
    return res.data;
  },

  async toggleBookmark(signalId: string): Promise<{ isBookmarked: boolean }> {
    const res = await api.post<{ isBookmarked: boolean }>(ENDPOINTS.signals.bookmark(signalId));
    return res.data;
  },

  async confirmSignal(
    signalId: string,
  ): Promise<{ isConfirmed: boolean; pointsAwarded: number; walletCredits: number }> {
    const res = await api.post<{
      isConfirmed: boolean;
      pointsAwarded: number;
      walletCredits: number;
    }>(ENDPOINTS.signals.confirm(signalId));
    return res.data;
  },

  async votePoll(signalId: string, optionId: string): Promise<{ poll: PollData }> {
    const res = await api.post<{ poll: PollData }>(ENDPOINTS.signals.pollVote(signalId), {
      optionId,
    });
    return res.data;
  },

  async addComment(
    signalId: string,
    text: string,
    parentId: string | null = null,
  ): Promise<{ comment: SignalComment; pointsAwarded: number }> {
    const res = await api.post<{ comment: SignalComment; pointsAwarded: number }>(
      ENDPOINTS.signals.comments(signalId),
      { text, parentId },
    );
    return res.data;
  },

  async reportSignal(
    signalId: string,
    reason: string,
    commentId: string | null = null,
  ): Promise<void> {
    await api.post(ENDPOINTS.signals.report(signalId), { reason, commentId });
  },

  async extendSignal(signalId: string, hours = 3): Promise<{ signal: SignalPost }> {
    const res = await api.post<{ signal: SignalPost }>(ENDPOINTS.signals.extend(signalId), {
      hours,
    });
    return res.data;
  },

  async deleteSignal(signalId: string): Promise<void> {
    await api.delete(ENDPOINTS.signals.byId(signalId));
  },

  async toggleFollow(userId: string): Promise<{ isFollowing: boolean; followerCount: number }> {
    const res = await api.post<{ isFollowing: boolean; followerCount: number }>(
      ENDPOINTS.social.follow(userId),
    );
    return res.data;
  },
};
