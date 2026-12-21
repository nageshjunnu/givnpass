const { verifyAccessToken } = require('./utils/security');
const db = require('./db');

function setupSocket(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (token) {
      try {
        const payload = verifyAccessToken(token);
        socket.userId = payload.sub;
      } catch {
        socket.userId = null;
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
      const user = db.data.users.find((u) => u.id === socket.userId);
      if (user) {
        user.online = true;
        io.emit('presence:changed', { userId: user.id, online: true });
      }
    }

    socket.on('thread:join', ({ threadId }) => {
      if (threadId) socket.join(`thread:${threadId}`);
    });

    socket.on('thread:leave', ({ threadId }) => {
      if (threadId) socket.leave(`thread:${threadId}`);
    });

    socket.on('typing:start', ({ threadId }) => {
      if (threadId && socket.userId) {
        socket.to(`thread:${threadId}`).emit('typing:update', {
          threadId,
          userId: socket.userId,
          isTyping: true,
        });
      }
    });

    socket.on('typing:stop', ({ threadId }) => {
      if (threadId && socket.userId) {
        socket.to(`thread:${threadId}`).emit('typing:update', {
          threadId,
          userId: socket.userId,
          isTyping: false,
        });
      }
    });

    socket.on('disconnect', () => {
      if (socket.userId) {
        const user = db.data.users.find((u) => u.id === socket.userId);
        if (user) {
          user.online = false;
          io.emit('presence:changed', { userId: user.id, online: false });
        }
      }
    });
  });
}

module.exports = { setupSocket };
