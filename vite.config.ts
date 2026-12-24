import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base: the build works from any folder or static host.
export default defineConfig({ base: './', build: { assetsInlineLimit: 0 }, plugins: [react()] })
