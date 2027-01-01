import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeHtmlText(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function resolveSiteOrigin(defaultOrigin) {
  const configured = process.env.VITE_PUBLIC_SITE_URL?.trim()
  const raw = configured || defaultOrigin
  let parsed
  try {
    parsed = new URL(raw)
    if (
      parsed.protocol !== 'https:' ||
      parsed.username ||
      parsed.password ||
      parsed.pathname !== '/' ||
      parsed.search ||
      parsed.hash
    ) {
      throw new Error('Origin invalide')
    }
  } catch {
    console.error('VITE_PUBLIC_SITE_URL doit être une origine HTTPS propre, par exemple https://afrocomics.app.')
    process.exit(1)
  }
  return parsed.href.replace(/\/$/, '')
}

async function resolveSsrEntryFile() {
  const candidates = [resolve('dist-ssr/entry-server.js'), resolve('dist-ssr/entry-server.mjs')]
  for (const file of candidates) {
    try {
      await access(file)
      return file
    } catch {
      // Try next extension
    }
  }
  throw new Error('Bundle SSR introuvable dans dist-ssr/entry-server.(js|mjs).')
}

const distDir = resolve('dist')
const ssrDir = resolve('dist-ssr')

const entryFile = await resolveSsrEntryFile()
const ssrModule = await import(pathToFileURL(entryFile).href)
const { renderRoute, STATIC_SEO_ROUTES, buildRouteJsonLd, DEFAULT_PUBLIC_ORIGIN } = ssrModule

const baseOrigin = resolveSiteOrigin(DEFAULT_PUBLIC_ORIGIN)
const templateHtml = await readFile(resolve(distDir, 'index.html'), 'utf8')

for (const route of STATIC_SEO_ROUTES) {
  const renderedApp = renderRoute(route.path)
  const canonicalUrl = route.path === '/' ? `${baseOrigin}/` : `${baseOrigin}${route.path}`
  const jsonLdString = JSON.stringify(buildRouteJsonLd(route, baseOrigin)).replace(/<\//g, '<\\/')

  const headInjection = [
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `    <meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
    `    <script type="application/ld+json">${jsonLdString}</script>`,
  ].join('\n')

  let html = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtmlText(route.title)}</title>`)
    .replace(
      /<meta name="description" content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtmlAttr(route.description)}" />`,
    )
    .replace(
      /<meta property="og:title" content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${escapeHtmlAttr(route.title)}" />`,
    )
    .replace(
      /<meta property="og:description" content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${escapeHtmlAttr(route.description)}" />`,
    )
    .replace(
      /<meta property="og:image" content="[^"]*"\s*\/>/,
      `<meta property="og:image" content="${escapeHtmlAttr(`${baseOrigin}/icon-512.png`)}" />`,
    )
    .replace(
      /<meta name="twitter:title" content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${escapeHtmlAttr(route.title)}" />`,
    )
    .replace(
      /<meta name="twitter:description" content="[^"]*"\s*\/>/,
      `<meta name="twitter:description" content="${escapeHtmlAttr(route.description)}" />`,
    )
    .replace('<!--afrocomics-head-->', headInjection)
    .replace(
      '<div id="root"><!--afrocomics-ssr--></div>',
      `<div id="root" data-prerender-path="${escapeHtmlAttr(route.path)}">${renderedApp}</div>`,
    )

  const targetFile =
    route.path === '/'
      ? resolve(distDir, 'index.html')
      : join(distDir, route.path.replace(/^\/+/, ''), 'index.html')

  await mkdir(dirname(targetFile), { recursive: true })
  await writeFile(targetFile, html, 'utf8')
}

// Generate sitemap.xml for every indexable public & legal URL
const sitemapEntries = STATIC_SEO_ROUTES.filter((r) => r.includeInSitemap).map((route) => {
  const loc = route.path === '/' ? `${baseOrigin}/` : `${baseOrigin}${route.path}`
  const parts = [`    <loc>${escapeHtmlText(loc)}</loc>`]
  if (route.changefreq) parts.push(`    <changefreq>${route.changefreq}</changefreq>`)
  if (route.priority) parts.push(`    <priority>${route.priority}</priority>`)
  return `  <url>\n${parts.join('\n')}\n  </url>`
})

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join('\n')}\n</urlset>\n`
await writeFile(resolve(distDir, 'sitemap.xml'), sitemapXml, 'utf8')

// Ensure robots.txt references the exact sitemap URL once
const robotsPath = resolve(distDir, 'robots.txt')
const robotsTxt = await readFile(robotsPath, 'utf8')
const sitemapLine = `Sitemap: ${baseOrigin}/sitemap.xml`
if (!robotsTxt.includes('Sitemap:')) {
  const sep = robotsTxt.endsWith('\n') ? '\n' : '\n\n'
  await writeFile(robotsPath, `${robotsTxt}${sep}${sitemapLine}\n`, 'utf8')
}

// Clean up temporary SSR build folder
await rm(ssrDir, { recursive: true, force: true })

console.info(
  `Pré-rendu SSG + sitemap.xml terminés : ${STATIC_SEO_ROUTES.length} routes générées pour ${baseOrigin}.`,
)
