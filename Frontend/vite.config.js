import { randomBytes } from 'node:crypto'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data: blob: http://localhost:5000",
  "connect-src 'self' http://localhost:5000 ws://localhost:5173",
  "frame-src 'self' https://www.google.com https://maps.google.com",
].join('; ')

const localSecurityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': contentSecurityPolicy,
}

// https://vite.dev/config/
export default defineConfig(({ command }) => {
  const cspNonce = command === 'serve' ? randomBytes(16).toString('base64') : undefined
  const developmentContentSecurityPolicy = cspNonce
    ? contentSecurityPolicy
        .replace("script-src 'self'", `script-src 'self' 'nonce-${cspNonce}'`)
        .replace("style-src 'self'", `style-src 'self' 'nonce-${cspNonce}'`)
    : contentSecurityPolicy
  const developmentSecurityHeaders = {
    ...localSecurityHeaders,
    'Content-Security-Policy': developmentContentSecurityPolicy,
  }

  return {
    ...(cspNonce ? { html: { cspNonce } } : {}),
    plugins: [react(), tailwindcss()],
    server: {
      headers: developmentSecurityHeaders,
    },
    preview: {
      headers: localSecurityHeaders,
    },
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
  }
})
