const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');
const config = require('./config');
const { setupSocket } = require('./socket');
const { initPg, syncStateToPg } = require('./pg');
const db = require('./db');

const authRoutes = require('./routes/auth');
const signalsRoutes = require('./routes/signals');
const radarRoutes = require('./routes/radar');
const socialRoutes = require('./routes/social');
const messagingRoutes = require('./routes/messaging');
const walletRoutes = require('./routes/wallet');
const notificationsRoutes = require('./routes/notifications');
const adminRoutes = require('./routes/admin');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST', 'PATCH', 'DELETE'] },
  });
  app.set('io', io);
  setupSocket(io);

  app.use(helmet({ crossOriginResourcePolicy: false }));
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'givnpass-api', timestamp: new Date().toISOString() });
  });

  app.use('/auth', authLimiter, authRoutes);
  app.use('/media', require('./routes/media').router);
  app.use('/signals', signalsRoutes);
  app.use('/radar', radarRoutes);
  app.use('/social', socialRoutes);
  app.use('/messaging', messagingRoutes);
  app.use('/wallet', walletRoutes);
  app.use('/notifications', notificationsRoutes);
  app.use('/admin', adminRoutes);

  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.too.large')
      return res.status(413).json({ message: 'Request exceeds the JSON size limit.' });
    console.error('[ServerError]', err);
    res.status(500).json({ message: 'Internal server error' });
  });

  return { app, server, io };
}

if (require.main === module) {
  // Check signing configuration before accepting uploads.
  void config.JWT_SECRET;
  void config.JWT_REFRESH_SECRET;
  const { server } = createApp();
  server.on('error', (error) => {
    if (error.code !== 'EADDRINUSE') throw error;
    console.error(
      'Port ' + config.PORT + ' is already in use. Check the existing server before restarting.',
    );
    process.exitCode = 1;
  });
  server.listen(config.PORT, '0.0.0.0', () => {
    initPg().then(() => syncStateToPg(db.data));
    console.log(`GivNpass local server listening on http://0.0.0.0:${config.PORT}`);
  });
}

module.exports = { createApp };
