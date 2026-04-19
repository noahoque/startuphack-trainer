import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    // MediaPipe uses WebAssembly — Vite can't bundle it normally
    // This tells Vite to leave it alone and let it load from CDN
    exclude: ['@mediapipe/tasks-vision'],
  },
})
