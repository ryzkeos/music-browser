import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const api_target = process.env.API_PROXY_TARGET ?? 'http://localhost:4000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: api_target, changeOrigin: false },
    },
  },
});
