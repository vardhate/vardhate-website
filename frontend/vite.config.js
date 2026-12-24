import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173
  },
  build: {
    outDir: 'dist',
    // Files with a hash in their name, which firebase.json lets browsers keep for a year
    assetsDir: 'build',
    emptyOutDir: true
  }
})
