import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage } from 'http';

// Tells the Studio API which machine the browser is on. The API listens on this computer only, so
// every request arrives from the proxy; without this header it could not tell a teammate's laptop
// from your own browser. setHeader overwrites any value a caller tries to send.
const markClient = (proxyReq: { setHeader(name: string, value: string): void }, req: IncomingMessage) =>
  proxyReq.setHeader('x-orgwright-client', req.socket.remoteAddress || 'unknown');

export default defineConfig({
  plugins: [react()],
  server: {
    // Local only by default. `npm run start:lan` passes --host 0.0.0.0 to share on your network.
    host: 'localhost',
    port: 5173,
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
