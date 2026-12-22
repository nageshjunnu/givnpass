import { io, Socket } from 'socket.io-client';
import { env } from '../../config/env';
import { logger } from '../../utils/logger';

class SocketService {
  private socket: Socket | null = null;

  connect(accessToken?: string) {
    if (this.socket?.connected) return this.socket;
    this.socket = io(env.wsUrl, {
      transports: ['websocket', 'polling'],
      auth: accessToken ? { token: accessToken } : {},
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });

    this.socket.on('connect', () => {
      logger.info('socket', 'Connected to GivNpass real-time channel');
    });

    this.socket.on('connect_error', (err) => {
      logger.warn('socket', 'Connection retry pending', { error: err.message });
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  joinThread(threadId: string) {
    this.socket?.emit('thread:join', { threadId });
  }

  leaveThread(threadId: string) {
    this.socket?.emit('thread:leave', { threadId });
  }

  emitTyping(threadId: string, isTyping: boolean) {
    this.socket?.emit(isTyping ? 'typing:start' : 'typing:stop', { threadId });
  }

  on(event: string, listener: (...args: unknown[]) => void): () => void {
    this.socket?.on(event, listener);
    return () => {
      this.socket?.off(event, listener);
    };
  }
}

export const socketService = new SocketService();
