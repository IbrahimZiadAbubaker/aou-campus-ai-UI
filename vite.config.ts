/**
 * AOU AI Campus Assistant — file purpose
 * Vite plugins and development proxy. The /n8n proxy forwards to the n8n host
 * to avoid browser CORS restrictions during local development.
 */

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Local development uses '/'. GitHub Actions sets VITE_BASE_PATH to the
  // repository subpath, e.g. '/aou-campus-ai-UI/', so assets resolve on Pages.
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss()],
  server: {
    // Temporary mobile demos use these public tunnel domains. Keep this list
    // narrow; production should use the real deployed hostname.
    allowedHosts: ['.trycloudflare.com', '.loca.lt'],
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
    // Development-only proxy: same-origin /n8n avoids browser CORS restrictions.
    proxy: {
      '/n8n': {
        target: 'https://n8n.izi-automation.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/n8n/, ''),
      },
    },
  },
});
