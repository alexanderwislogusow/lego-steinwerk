import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(Number(process.env.BUILD_NUMBER ?? 0)) },
  build: { assetsInlineLimit: 1e8, cssCodeSplit: false, chunkSizeWarningLimit: 20000, modulePreload: false }
});
