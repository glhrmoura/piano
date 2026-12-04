import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

const inlineCss = (): Plugin => ({
  name: 'inline-css',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const html = Object.values(bundle).find((item) => item.type === 'asset' && item.fileName.endsWith('.html'))
    if (!html || html.type !== 'asset') return

    let source = String(html.source)

    Object.values(bundle).forEach((item) => {
      if (item.type !== 'asset' || !item.fileName.endsWith('.css')) return

      const link = new RegExp(`<link rel="stylesheet"[^>]*href="/${item.fileName}"[^>]*>`)
      if (!link.test(source)) return

      source = source.replace(link, () => `<style>${String(item.source).trim()}</style>`)
      delete bundle[item.fileName]
    })

    html.source = source
  },
})

export default defineConfig({
  plugins: [react(), inlineCss()],
  appType: 'mpa',
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    open: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
