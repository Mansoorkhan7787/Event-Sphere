import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'motion-vendor', test: /node_modules[\\/](motion|motion-dom|motion-utils)[\\/]/ },
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
            { name: 'ui-vendor', test: /node_modules[\\/](lucide-react|sonner)[\\/]/ },
            { name: 'data-vendor', test: /node_modules[\\/](@tanstack|axios|zustand|zod|react-hook-form|@hookform|date-fns|socket.io-client)[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/tests/setup.js',
    include: ['src/**/*.test.{js,jsx,ts,tsx}'],
    css: true,
  },
})
