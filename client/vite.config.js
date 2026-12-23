import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev server on port 3000. API calls go to /api and are proxied to the local Express
// server, so the browser only needs to reach the Vite origin.
// VITE_API_URL still controls the API base URL for production builds.
//
// PREVIEW_ALLOWED_HOST is optional: when a hosted preview (for example a cloud VM)
// reaches the dev server through another hostname, pass that hostname in this
// environment variable for that process only. It is never committed.
const previewAllowedHost = process.env.PREVIEW_ALLOWED_HOST;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: true,
    allowedHosts: previewAllowedHost ? [previewAllowedHost] : undefined,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        configure(proxy) {
          // The browser calls /api on the same origin, so the dev proxy makes the
          // request look like a direct server-to-server call: no Origin header.
          // This keeps the backend CORS allowlist strict (it only lists CLIENT_URL).
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.removeHeader('origin');
          });
        },
      },
    },
  },
});
