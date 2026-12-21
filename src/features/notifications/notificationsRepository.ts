import { api } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import type { NotificationItem, NotificationPreferences } from '../../types/domain';

export interface NotificationsResponse {
  items: NotificationItem[];
  unreadCount: number;
  preferences: NotificationPreferences;
}

export const notificationsRepository = {
  async list(): Promise<NotificationsResponse> {
    const res = await api.get<NotificationsResponse>(ENDPOINTS.notifications.list);
    return res.data;
  },

  async markAllRead(): Promise<void> {
    await api.post(ENDPOINTS.notifications.readAll);
  },

  async updatePreferences(patch: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    const res = await api.patch<{ preferences: NotificationPreferences }>(
      ENDPOINTS.notifications.preferences,
      patch,
    );
    return res.data.preferences;
  },
};
