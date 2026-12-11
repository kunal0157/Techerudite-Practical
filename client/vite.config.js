import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Same origin in development, so the session cookie works without CORS.
  server: { proxy: { '/api': 'http://localhost:4000' } },
});
