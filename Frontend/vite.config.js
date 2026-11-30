import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Increase warning threshold (we're splitting manually below)
    chunkSizeWarningLimit: 600,
    target: 'es2017',
    cssMinify: true,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Core React runtime — tiny, always cached
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'react-vendor';
          }
          // Router
          if (id.includes('node_modules/react-router')) {
            return 'router';
          }
          // FontAwesome fonts/CSS — isolate so it doesn't block JS parse
          if (id.includes('node_modules/@fortawesome')) {
            return 'fontawesome';
          }
          // All other node_modules into a shared vendor chunk
          if (id.includes('node_modules/')) {
            return 'vendor';
          }
        },
      },
    },
  },
})
