import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode, isPreview }) => {
  const plugins = [react()]
  if (command !== 'serve' || isPreview || mode !== 'local-proxy') return { plugins }

  const { VITE_API_URL } = loadEnv(mode, process.cwd(), 'VITE_')
  const backend = new URL(VITE_API_URL || 'http://127.0.0.1:3000')

  return {
    plugins,
    define: { 'import.meta.env.VITE_API_URL': 'window.location.origin' },
    server: {
      host: '127.0.0.1',
      port: 5174,
      proxy: {
        '/api/': { target: backend.origin, changeOrigin: true },
        '/socket.io/': { target: backend.origin, changeOrigin: true, ws: true },
      },
    },
  }
})
