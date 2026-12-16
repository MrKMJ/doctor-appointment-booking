import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Relative base plus hash routing: the build works from any folder on any static host.
export default defineConfig({ base: './', plugins: [react(), tailwindcss()] })
