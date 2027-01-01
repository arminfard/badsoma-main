import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { today } from './shared/content.ts';

export default defineConfig({
  plugins: [react()],
  define: { __BUILD_DATE__: JSON.stringify(today()) },
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
