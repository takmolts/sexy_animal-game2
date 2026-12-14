import { defineConfig } from 'vite';

// 配信する index.html は単体版(npm run offline で作る)。Vite の入口は dev.html
export default defineConfig({
  server: { open: '/dev.html' },
  build: { rollupOptions: { input: 'dev.html' } },
});
