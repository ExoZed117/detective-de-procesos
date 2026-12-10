import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' permite desplegar en Vercel y también en GitHub Pages (subcarpeta).
export default defineConfig({
  plugins: [react()],
  base: './',
})
