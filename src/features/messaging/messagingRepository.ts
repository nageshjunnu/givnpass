import { api } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import type { ChatMessage, Thread, User } from '../../types/domain';

export interface ThreadsResponse {
  threads: Thread[];
  activeNeighbors: User[];
}

export const messagingRepository = {
  async getThreads(): Promise<ThreadsResponse> {
    const res = await api.get<ThreadsResponse>(ENDPOINTS.messaging.threads);
    return res.data;
  },

  async createThread(payload: {
    participantIds: string[];
    title?: string;
    type?: 'direct' | 'group';
  }): Promise<{ thread: Thread }> {
    const res = await api.post<{ thread: Thread }>(ENDPOINTS.messaging.threads, payload);
    return res.data;
  },

  async getThreadMessages(threadId: string): Promise<{ thread: Thread }> {
    const res = await api.get<{ thread: Thread }>(ENDPOINTS.messaging.messages(threadId));
    return res.data;
  },

  async sendMessage(
    threadId: string,
    payload: { text: string; mediaUrl?: string | null },
  ): Promise<{ message: ChatMessage }> {
    const res = await api.post<{ message: ChatMessage }>(
      ENDPOINTS.messaging.messages(threadId),
      payload,
    );
    return res.data;
  },

  async deleteMessage(
    threadId: string,
    messageId: string,
  ): Promise<{ deleted: boolean; messageId: string }> {
    const res = await api.delete<{ deleted: boolean; messageId: string }>(
      `${ENDPOINTS.messaging.messages(threadId)}/${messageId}`,
    );
    return res.data;
  },
};
