import { fastStorage } from '../storage/mmkv';

export interface OfflineAction {
  id: string;
  type: 'LIKE_SIGNAL' | 'CONFIRM_SIGNAL' | 'BOOKMARK_SIGNAL' | 'POST_COMMENT';
  payload: Record<string, unknown>;
  createdAt: number;
}

const QUEUE_KEY = 'givnpass.offline.queue';

export const offlineQueue = {
  list(): OfflineAction[] {
    return fastStorage.getJson<OfflineAction[]>(QUEUE_KEY, []);
  },

  enqueue(action: Omit<OfflineAction, 'id' | 'createdAt'>): void {
    const current = this.list();
    current.push({
      ...action,
      id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
    });
    fastStorage.setJson(QUEUE_KEY, current);
  },

  clear(): void {
    fastStorage.remove(QUEUE_KEY);
  },

  remove(id: string): void {
    const next = this.list().filter((item) => item.id !== id);
    fastStorage.setJson(QUEUE_KEY, next);
  },
};
