import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const configuredSiteUrl = process.env.VITE_PUBLIC_SITE_URL?.trim()
if (!configuredSiteUrl) {
  console.info('VITE_PUBLIC_SITE_URL absent : sitemap non généré. Configurez le domaine HTTPS avant le déploiement public.')
  process.exit(0)
}

let siteUrl
try {
  siteUrl = new URL(configuredSiteUrl)
  if (siteUrl.protocol !== 'https:' || siteUrl.username || siteUrl.password || siteUrl.pathname !== '/' || siteUrl.search || siteUrl.hash) throw new Error()
} catch {
  console.error('VITE_PUBLIC_SITE_URL doit être une origine HTTPS, par exemple https://afrocomics.example.')
  process.exit(1)
}

const base = siteUrl.href.replace(/\/$/, '')
const urls = [new URL('/', base).href, new URL('/decouvrir', base).href, new URL('/createurs', base).href]
const entries = urls.map((loc) => `  <url><loc>${loc}</loc></url>`).join('\n')
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`
const outputDir = resolve('dist')
await mkdir(outputDir, { recursive: true })
await writeFile(resolve(outputDir, 'sitemap.xml'), sitemap, 'utf8')
await appendFile(resolve(outputDir, 'robots.txt'), `Sitemap: ${base}/sitemap.xml\n`, 'utf8')
const htmlPath = resolve(outputDir, 'index.html')
const html = await readFile(htmlPath, 'utf8')
const canonical = `<link rel="canonical" href="${base}/" />`
const withCanonical = html.includes('rel="canonical"') ? html : html.replace('</head>', `    ${canonical}\n  </head>`)
await writeFile(htmlPath, withCanonical.replace('content="/icon-512.png"', `content="${base}/icon-512.png"`), 'utf8')
console.info('Sitemap généré pour l’accueil et la découverte.')
