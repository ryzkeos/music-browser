import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const api_target = process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:4001';
const proxy = {
  '/api': { target: api_target, changeOrigin: false },
  '/uploads': { target: api_target, changeOrigin: false },
};

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 6001,
    strictPort: true,
    allowedHosts: true,
    proxy,
  },
  preview: {
    host: '0.0.0.0',
    port: 6001,
    strictPort: true,
    allowedHosts: true,
    proxy,
  },
});
