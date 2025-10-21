// gateway/src/index.js
import express from 'express';
import morgan from 'morgan';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { Buffer } from 'node:buffer';

const app = express();
app.use(morgan('dev')); // 🔹 NÃO usar express.json() aqui

const PORT = process.env.PORT || 3000;
const USERS_URL = process.env.USERS_URL || 'http://users:3001';
const ORDERS_URL = process.env.ORDERS_URL || 'http://orders:3002';

// Health check
app.get('/health', (req, res) => res.json({ ok: true, service: 'gateway' }));

// Função auxiliar para repassar o body JSON corretamente
function forwardBody(proxyReq, req) {
  try {
    // 🔹 lê o corpo bruto manualmente (caso exista)
    if (!req.body && req.readable) {
      let rawData = '';
      req.on('data', chunk => (rawData += chunk));
      req.on('end', () => {
        if (!rawData) return;
        proxyReq.setHeader('Content-Type', 'application/json; charset=utf-8');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(rawData));
        proxyReq.write(rawData);
      });
    }
  } catch (err) {
    console.error('[gateway] forwardBody error:', err.message);
  }
}

// Proxy /users → users-service
app.use(
  '/users',
  createProxyMiddleware({
    target: USERS_URL,
    changeOrigin: true,
    pathRewrite: { '^/users': '' },
    onProxyReq: forwardBody,
    logLevel: 'debug'
  })
);

// Proxy /orders → orders-service
app.use(
  '/orders',
  createProxyMiddleware({
    target: ORDERS_URL,
    changeOrigin: true,
    pathRewrite: { '^/orders': '' },
    onProxyReq: forwardBody,
    logLevel: 'debug'
  })
);

app.listen(PORT, () => {
  console.log(`[gateway] listening on http://localhost:${PORT}`);
  console.log(`[gateway] users -> ${USERS_URL}`);
  console.log(`[gateway] orders -> ${ORDERS_URL}`);
});
