
/**
 * Vite configuration for the Buddy Finder frontend.
 * Configures React and proxies local API requests
 * to the Flask development server.
 */

import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Load server-side API configuration.
  const env = loadEnv(mode, '.', 'API_');

  const apiTarget =
    env.API_PROXY_TARGET || 'http://127.0.0.1:5000';

  return {
    plugins: [react()],

    server: {
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
