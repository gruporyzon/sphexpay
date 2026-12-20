import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    // Prévias da Vercel abrem direto no painel com dados fictícios (src/preview/showcase.ts).
    // Prévias sempre usam o painel novo (Liquid); a produção segue a variável da Vercel.
    'import.meta.env.VITE_ENABLE_LIQUID_APP': JSON.stringify(process.env.VERCEL_ENV === 'preview' || process.env.SPX_SHOWCASE === 'true' ? 'true' : (process.env.VITE_ENABLE_LIQUID_APP ?? '')),
    'import.meta.env.VITE_SHOWCASE': JSON.stringify(process.env.VERCEL_ENV === 'preview' || process.env.SPX_SHOWCASE === 'true' ? 'true' : 'false'),
    'import.meta.env.VITE_ENABLE_LIQUID_PREVIEW': JSON.stringify(
      process.env.VERCEL_ENV === 'preview' && process.env.VITE_ENABLE_LIQUID_PREVIEW === 'true' ? 'true' : 'false'
    ),
  },
  server: { host: '0.0.0.0', port: 4175, strictPort: true, allowedHosts: ['terminal.local'] },
  test: { environment: 'jsdom', setupFiles: './src/test/setup.ts', css: true, testTimeout: 15000 },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('recharts') || id.includes('d3-')) return 'charts'
          if (id.includes('lucide-react')) return 'icons'
          if (id.includes('@supabase')) return 'auth'
          if (id.includes('react-dom') || id.includes('react-router') || id.includes('/react/')) return 'react'
        }
      }
    }
  }
})
