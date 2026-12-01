import { fileURLToPath, URL } from 'node:url'
import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Runs worker/ (the room server) inside the same dev server, in Cloudflare's own runtime. Unit
    // tests only cover plain functions and do not need it.
    ...(process.env.VITEST ? [] : [cloudflare({ viteEnvironment: { name: 'worker' }, inspectorPort: false })]),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    // three.js and the physics engine (rapier ships its WebAssembly inline) are large by nature. They are
    // only reached through the lazily imported 3D pages, so the landing page never downloads them.
    chunkSizeWarningLimit: 2600,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
