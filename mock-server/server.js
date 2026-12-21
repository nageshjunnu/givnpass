// Development only. No SMS, database or rate limiting. Never deploy.
const http = require('http');
const pending = new Set();
http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const send = (s, d) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)); };
    let d = {};
    try { d = body ? JSON.parse(body) : {}; } catch { return send(400, { message: 'Invalid request' }); }
    if (req.url.startsWith('/auth/username/')) {
      const u = req.url.split('/').pop().toLowerCase();
      return send(200, u === 'admin' ? { available: false, suggestion: 'admin.hyd' } : { available: true });
    }
    if (req.url === '/auth/otp/request') { pending.add(d.mobile); console.log('OTP for', d.mobile, 'is 123456'); return send(200, {}); }
    if (req.url === '/auth/otp/verify') {
      if (!pending.has(d.mobile) || d.code !== '123456') return send(401, { message: 'That code is incorrect' });
      pending.delete(d.mobile);
      return send(200, { accessToken: 'dev-access', refreshToken: 'dev-refresh' });
    }
    send(404, { message: 'Not found' });
  });
}).listen(4000, () => console.log('Mock API on :4000'));
