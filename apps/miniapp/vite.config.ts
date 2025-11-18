import { defineConfig } from 'vite';

// Basic Vite config for the mini-app.
// We avoid React-specific plugins here to keep things simple and
// compatible with the current toolchain; TSX React code still works.
export default defineConfig({
  server: {
    port: 5173,
  },
});
