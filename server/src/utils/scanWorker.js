const { Worker, isMainThread, parentPort } = require('node:worker_threads');
const { randomUUID } = require('node:crypto');
const safety = require('./mediaSafety');

if (!isMainThread) {
  parentPort.on('message', async ({ id, input, dir }) => {
    try {
      parentPort.postMessage({ id, file: await safety.inspect(input, dir) });
    } catch (e) {
      parentPort.postMessage({
        id,
        error: e instanceof safety.MediaError ? { status: e.status, message: e.message } : null,
      });
    }
  });
}

// Keep TensorFlow and image decoding off the API event loop. Reuse the local model between uploads.
let worker;
const pending = new Map();
function scan(input, dir) {
  return new Promise((resolve, reject) => {
    if (!worker) {
      const current = new Worker(__filename);
      worker = current;
      current.on('message', ({ id, file, error }) => {
        const job = pending.get(id);
        if (!job) return;
        pending.delete(id);
        if (file) job.resolve(file);
        else
          job.reject(
            new safety.MediaError(
              error?.status || 503,
              error?.message || 'Media screening failed. Nothing was published.',
            ),
          );
        if (!pending.size) current.unref();
      });
      const stop = () => {
        if (worker !== current) return;
        worker = null;
        for (const job of pending.values())
          job.reject(new safety.MediaError(503, 'Media screening interrupted. Please retry.'));
        pending.clear();
      };
      current.on('error', stop);
      current.on('exit', stop);
    }
    const id = randomUUID();
    worker.ref();
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, input, dir });
  });
}
module.exports = { scan };
