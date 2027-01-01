import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(Number(process.env.BUILD_NUMBER ?? 0)), __REPO__: JSON.stringify(process.env.GITHUB_REPOSITORY ?? '') },
  build: { assetsInlineLimit: 1e8, cssCodeSplit: false, chunkSizeWarningLimit: 20000, modulePreload: false }
});
