import react from '@vitejs/plugin-react'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'

// Fixed proxies are for development/preview. The extension uses direct fetch.
const proxy = {
  '/feeds/general': { target: 'https://news.google.com', changeOrigin: true, rewrite: () => '/rss?hl=ko&gl=KR&ceid=KR:ko' },
  '/feeds/tech': { target: 'https://feeds.feedburner.com', changeOrigin: true, rewrite: () => '/geeknews-feed' },
  '/feeds/world': { target: 'https://feeds.bbci.co.uk', changeOrigin: true, rewrite: () => '/news/world/rss.xml' },
}

export default defineConfig(({ mode }) => {
  const clientId = loadEnv(mode, process.cwd(), 'TEUM_').TEUM_GOOGLE_CLIENT_ID?.trim()
  if (clientId && !/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(clientId)) throw new Error('TEUM_GOOGLE_CLIENT_ID must be a Chrome Extension OAuth Client ID')
  let manifestFile: string
  return {
    base: './',
    plugins: [react(), {
      name: 'teum-google-profile',
      apply: 'build',
      configResolved(config) { manifestFile = resolve(config.root, config.build.outDir, 'manifest.json') },
      closeBundle() {
        if (!clientId) return
        const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as chrome.runtime.ManifestV3
        manifest.oauth2 = { client_id: clientId, scopes: ['openid', 'https://www.googleapis.com/auth/userinfo.email', 'https://www.googleapis.com/auth/userinfo.profile'] }
        manifest.host_permissions = [...(manifest.host_permissions ?? []), 'https://openidconnect.googleapis.com/*']
        const policy = manifest.content_security_policy as { extension_pages: string }
        policy.extension_pages = policy.extension_pages.replace("connect-src 'self'", "connect-src 'self' https://openidconnect.googleapis.com").replace("img-src 'self'", "img-src 'self' https://*.googleusercontent.com")
        writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n')
      },
    }],
    server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy },
    build: { target: 'chrome120' },
  }
})
