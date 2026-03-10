import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Allow external connections for mobile testing
    port: 3000
  },
  build: {
    target: 'es2015', // Better compatibility with older Android browsers
    outDir: 'dist',
    sourcemap: false, // Reduce bundle size for mobile
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ai: ['@google/generative-ai']
        }
      }
    }
  },
  define: {
    // Ensure environment variables are available
    'process.env': {}
  }
})
