import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    target: ['chrome89','edge89','firefox89','safari15'], // HarfBuzz uses top-level await
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          opentype: ['opentype.js'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
    watch: {
      ignored: ['**/*.zip'],
    },
  },
});
