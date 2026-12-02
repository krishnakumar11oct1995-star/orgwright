import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage } from 'http';

// Tells the Studio API which machine the browser is on. The API listens on this computer only, so
// every request arrives from the proxy; without this header it could not tell a teammate's laptop
// from your own browser. setHeader overwrites any value a caller tries to send.
//
// Tunnels (cloudflared, ngrok, localtunnel) run on this machine and connect from 127.0.0.1, so the
// socket address alone would make every internet visitor look local. Any request that carries
// forwarding headers, or was addressed to a host name other than this machine, is marked remote and
// must then carry the LAN access token. The header value is never trusted to mean "local".
const LOCAL_HOST = /^(localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?$/i;
const markClient = (proxyReq: { setHeader(name: string, value: string): void }, req: IncomingMessage) => {
  const h = req.headers;
  const forwarded = h['cf-connecting-ip'] || h['x-forwarded-for'] || h['forwarded'] || h['x-real-ip'];
  const socketAddr = req.socket.remoteAddress || 'unknown';
  const viaOtherHost = !LOCAL_HOST.test(String(h.host || '')) && /^(127\.|::1$|::ffff:127\.)/.test(socketAddr);
  const client = forwarded ? `forwarded:${String(forwarded).split(',')[0].trim()}` : viaOtherHost ? `host:${h.host}` : socketAddr;
  proxyReq.setHeader('x-orgwright-client', client);
};

export default defineConfig({
  plugins: [react()],
  server: {
    // Local only by default. `npm run start:lan` passes --host 0.0.0.0 to share on your network.
    host: 'localhost',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        configure: (proxy) => proxy.on('proxyReq', markClient)
      },
      '/ws': {
        target: 'ws://127.0.0.1:3001',
        ws: true,
        configure: (proxy) => proxy.on('proxyReqWs', markClient)
      }
    }
  }
});
