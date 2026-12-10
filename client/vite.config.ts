import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'


export default defineConfig({
  devtools: {
    embeddedVisibility: 'hidden',
  },
  resolve:{
    alias:{
      '@':path.resolve(__dirname,'./src')
    }
  },
  plugins: [react(),tailwindcss()],
})
