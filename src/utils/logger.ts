type LogLevel = 'info' | 'warn' | 'error';

function log(level: LogLevel, scope: string, message: string, meta?: Record<string, unknown>) {
  if (!__DEV__ && level === 'info') return;
  const entry = {
    ts: new Date().toISOString(),
    level,
    scope,
    message,
    ...(meta ? { meta } : {}),
  };
  if (level === 'error') {
    console.error('[GivNpass]', JSON.stringify(entry));
  } else if (level === 'warn') {
    console.warn('[GivNpass]', JSON.stringify(entry));
  }
}

export const logger = {
  info: (scope: string, message: string, meta?: Record<string, unknown>) =>
    log('info', scope, message, meta),
  warn: (scope: string, message: string, meta?: Record<string, unknown>) =>
    log('warn', scope, message, meta),
  error: (scope: string, message: string, meta?: Record<string, unknown>) =>
    log('error', scope, message, meta),
};
