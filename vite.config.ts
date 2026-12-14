import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Rutas relativas: funciona en GitHub Pages (/materias-jvg/) y en cualquier otro hosting
  base: './',
  plugins: [react(), tailwindcss()],
})
