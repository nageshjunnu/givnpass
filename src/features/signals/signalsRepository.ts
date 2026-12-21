import { uploadMedia } from '../../api/media';
import { api } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import type { SignalCategoryId } from '../../constants/categories';
import type { PostMedia, SignalPost } from '../../types/domain';

export interface CreateSignalPayload {
  title: string;
  body: string;
  zone: string;
  category: Exclude<SignalCategoryId, 'All'>;
  expiryHours: number;
  ctaLabel: string;
  mediaItems: PostMedia[];
  aspectRatio: '1:1' | '4:3';
  shareToStory: boolean;
  scheduledAt?: number | null;
  poll?: { question: string; options: string[] } | null;
}

export const signalsRepository = {
  async moderatePreview(payload: { title: string; body: string; mediaNames: string[] }) {
    const res = await api.post<{
      safe: boolean;
      reason: string | null;
      suggestedCategory: Exclude<SignalCategoryId, 'All'>;
      suggestedTags: string[];
    }>(ENDPOINTS.signals.moderatePreview, payload);
    return res.data;
  },

  async create(
    payload: CreateSignalPayload,
    onProgress?: (message: string) => void,
  ): Promise<{ signal: SignalPost; pointsAwarded: number }> {
    const mediaItems: PostMedia[] = [];
    for (const item of payload.mediaItems) {
      onProgress?.(`Checking attachment ${mediaItems.length + 1} of ${payload.mediaItems.length}…`);
      mediaItems.push(await uploadMedia(item));
    }
    onProgress?.('Publishing…');
    const imageUrls = mediaItems.filter((item) => item.type !== 'video').map((item) => item.uri);
    const videoUrl = mediaItems.find((item) => item.type === 'video')?.uri ?? null;
    const res = await api.post<{ signal: SignalPost; pointsAwarded: number }>(
      ENDPOINTS.signals.create,
      { ...payload, mediaItems, imageUrls, videoUrl },
    );
    return res.data;
  },
};
