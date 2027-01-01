import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

/**
 * Mirror Vercel's cleanUrls + trailingSlash:false locally during `vite preview`
 * so prerendered static pages (dist/<route>/index.html) are served directly
 * instead of falling back to dist/index.html.
 */
function prerenderCleanUrlsPreview(): Plugin {
  return {
    name: 'afrocomics-prerender-clean-urls-preview',
    configurePreviewServer(server) {
      const distDir = resolve('dist')
      server.middlewares.use((req, _res, next) => {
        if (req.method === 'GET' && req.url) {
          const [rawPath, rawSearch] = req.url.split('?')
          const clean = rawPath.replace(/\/+$/, '')
          if (clean && clean !== '/' && !clean.includes('.')) {
            const candidate = join(distDir, clean.replace(/^\/+/, ''), 'index.html')
            if (existsSync(candidate)) {
              req.url = `${clean}/index.html${rawSearch ? `?${rawSearch}` : ''}`
            }
          }
        }
        next()
      })
    },
  }
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss(), prerenderCleanUrlsPreview()],
  build: isSsrBuild
    ? undefined
    : {
        rollupOptions: {
          output: {
            manualChunks(id) {
              if (!id.includes('node_modules')) return undefined
              if (id.includes('react-dom') || id.includes('/react/') || id.includes('\\react\\')) {
                return 'vendor-react'
              }
              if (id.includes('@supabase/')) {
                return 'vendor-supabase'
              }
              return undefined
            },
          },
        },
      },
}))
