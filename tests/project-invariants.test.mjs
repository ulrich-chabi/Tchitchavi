import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')

async function migrations() {
  const names = [
    '20261218000100_afrocomics_n2_core.sql',
    '20261218000150_add_price_revisions_changed_by_idx.sql',
  ]
  return (await Promise.all(names.map((name) => read(`supabase/migrations/${name}`)))).join('\n')
}

test('every table declared in N2 migrations enables row-level security and public tables declare policies', async () => {
  const sql = await migrations()
  const tables = new Set(
    [...sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(public|private)\.([a-z_][a-z0-9_]*)/gi)].map(
      (match) => `${match[1].toLowerCase()}.${match[2].toLowerCase()}`,
    ),
  )
  const secured = new Set(
    [...sql.matchAll(/alter\s+table\s+(public|private)\.([a-z_][a-z0-9_]*)\s+enable\s+row\s+level\s+security/gi)].map(
      (match) => `${match[1].toLowerCase()}.${match[2].toLowerCase()}`,
    ),
  )
  const publicTables = [...tables].filter((table) => table.startsWith('public.'))
  const policyTables = new Set(
    [...sql.matchAll(/create\s+policy\s+(?:"[^"]+"|[a-z_][a-z0-9_]*)\s+on\s+(public|private)\.([a-z_][a-z0-9_]*)/gi)].map(
      (match) => `${match[1].toLowerCase()}.${match[2].toLowerCase()}`,
    ),
  )
  assert.ok(tables.size >= 10, 'N2 core tables must be discovered')
  assert.deepEqual([...tables].filter((table) => !secured.has(table)), [], 'tables missing RLS')
  assert.deepEqual(publicTables.filter((table) => !policyTables.has(table)), [], 'public tables without a declared policy')
  assert.doesNotMatch(sql, /auth\.role\(\)/, 'must not use deprecated auth.role() in RLS policies')
})

test('private work-pages bucket denies anonymous reads and Edge Function signs short-lived URLs after access check', async () => {
  const [config, sql, edge] = await Promise.all([
    read('supabase/config.toml'),
    migrations(),
    read('supabase/functions/get-chapter-pages/index.ts'),
  ])
  assert.match(config, /\[storage\.buckets\.work-pages\][\s\S]*?public\s*=\s*false/)
  assert.match(sql, /work_pages_no_anon_read[\s\S]*?using\s*\(bucket_id\s*=\s*'work-pages'\s+and\s+false\)/)
  assert.match(edge, /createSignedUrl\(p,\s*90\)/)
  assert.match(edge, /consume_edge_rate_limit/)
  assert.match(edge, /allowed:\s*false,\s*reason:\s*'locked'/)
})

test('server-side Web Label moderation guard prevents bypassing 1st-publication review and prevents profile role self-escalation', async () => {
  const [sql, adminFn, checkoutFn] = await Promise.all([
    migrations(),
    read('supabase/functions/admin-review-work/index.ts'),
    read('supabase/functions/checkout-sandbox/index.ts'),
  ])
  assert.match(sql, /grant update \(display_name, preferred_currency\) on public\.profiles to authenticated/)
  assert.match(sql, /if old\.first_approved_at is null and new\.status = 'published' then[\s\S]*?new\.status := 'pending_review'/)
  assert.match(sql, /propagate_subscription_price_revision/)
  assert.match(adminFn, /profile\?\.role !== 'admin'/)
  assert.match(checkoutFn, /admin\.auth\.getUser\(token\)/)
  assert.match(checkoutFn, /work\.price_cents/, 'checkout must use authoritative server price, never client amount')
})

test('synthetic N2 seed data is isolated with is_demo = true and tracked in purge register', async () => {
  const [seedSql, purgeDoc, demoWorks] = await Promise.all([
    read('supabase/seed.sql'),
    read('docs/GAB_05_REGISTRE_FAKE_ET_PURGE.md'),
    read('src/data/demoWorks.ts'),
  ])
  assert.match(seedSql, /is_demo/i)
  assert.match(purgeDoc, /is_demo = true/)
  assert.doesNotMatch(demoWorks, /\bWebtoon\b/i, 'catalogue must not use Webtoon as a category')
})

test('SPA deployment rewrites exist for Vercel, Netlify, and Cloudflare Pages', async () => {
  const [vercel, netlify, cloudflare] = await Promise.all([
    read('vercel.json'),
    read('netlify.toml'),
    read('public/_redirects'),
  ])
  assert.match(vercel, /"rewrites"/)
  assert.match(netlify, /from\s*=\s*"\/\*"[\s\S]*to\s*=\s*"\/index\.html"/)
  assert.match(cloudflare, /^\/\*\s+\/index\.html\s+200/m)
})

test('primary, footer, trust, account, and admin navigation use addressable links', async () => {
  const [routing, header, footer, home, trust, creatorsPage] = await Promise.all([
    read('src/lib/routing.ts'),
    read('src/components/SiteHeader.tsx'),
    read('src/components/SiteFooter.tsx'),
    read('src/pages/HomePage.tsx'),
    read('src/components/TrustCenter.tsx'),
    read('src/pages/CreatorsPage.tsx'),
  ])
  for (const path of [
    '/conditions',
    '/remboursements',
    '/confidentialite',
    '/cookies',
    '/regles-contenu',
    '/droits-auteur',
    '/guide-createurs',
    '/createurs',
    '/compte',
    '/admin',
    '/devenir-createur',
    '/devenir-createur/regles',
  ]) {
    assert.ok(routing.includes(`'${path}'`), `route ${path} must have a stable path`)
  }
  assert.match(header, /href="\/decouvrir"/)
  assert.match(header, /href=\{CREATORS_PATH\}/)
  assert.match(header, /href=\{ACCOUNT_PATH\}/)
  assert.doesNotMatch(header, /\/#creators/)
  assert.doesNotMatch(footer, /\/#creators/)
  assert.match(footer, /href=\{trustPaths\[topic\]\}/)
  assert.match(trust, /className="back-link"[\s\S]*?href=\{back\.href\}/)
  assert.match(home, /CREATORS_PATH/)
  assert.match(creatorsPage, /creators-directory-grid/)
})

test('mobile text follows the 16 px body and 1.4–1.6 line-height rule', async () => {
  const css = await read('src/App.css')
  const mobileRules = css.match(/@media\s*\(max-width:\s*640px\)[\s\S]*?\n\}/g) ?? []
  const typography = mobileRules.join('\n')
  assert.match(typography, /\.site-shell\s+p\s*\{[^}]*font-size:\s*16px[^}]*line-height:\s*1\.5/)
  assert.match(typography, /\.site-shell\s+h1,\.site-shell\s+h2\s*\{[^}]*line-height:\s*1\.1/)
  assert.match(typography, /\.site-shell\s+input,\.site-shell\s+select,\.site-shell\s+textarea\s*\{[^}]*font-size:\s*16px/)
})

test('Afrocomics UI, frameless logo, dynamic back, free pricing, PDF engine, and responsive guards hold', async () => {
  const [css, dialog, header, logo, brandLogo, app, creatorProfile, workDetail] = await Promise.all([
    read('src/App.css'),
    read('src/components/CheckoutModal.tsx'),
    read('src/components/SiteHeader.tsx'),
    read('public/icon.svg'),
    read('src/components/BrandLogo.tsx'),
    read('src/App.tsx'),
    read('src/pages/CreatorProfilePage.tsx'),
    read('src/pages/WorkDetailPage.tsx'),
  ])
  assert.match(css, /--ink-on-lime:/)
  assert.match(css, /\.creator-avatar\s*\{[^}]*flex:\s*0\s+0/)
  assert.match(css, /\.reader-fixed-top\s*\{[^}]*position:\s*fixed;[^}]*top:\s*0;/)
  assert.match(dialog, /<dialog/)
  assert.match(dialog, /PayPal/)
  assert.doesNotMatch(dialog, /MTN MoMo|Moov Money/i)
  assert.ok(logo.includes('Afrocomics') && !logo.includes('lightning'))
  assert.doesNotMatch(logo, /stroke="#F7F5EF"/)
  assert.doesNotMatch(brandLogo, /--logo-frame/)
  assert.match(app, /makeBackTarget/)
  assert.match(app, /return 'light'/)
  assert.match(creatorProfile, /href=\{back\.href\}/)
  assert.match(workDetail, /href=\{back\.href\}/)
  assert.doesNotMatch(header, /onToggleLanguage/)
  const [chapterEditor, pricingPage, studioTypes, studioDashboard] = await Promise.all([
    read('src/pages/studio/StudioChapterEditorPage.tsx'),
    read('src/pages/studio/StudioWorkPricingPage.tsx'),
    read('src/data/studioTypes.ts'),
    read('src/pages/studio/StudioDashboardPage.tsx'),
  ])
  assert.match(chapterEditor, /extractPdfToPlates/)
  assert.match(chapterEditor, /exportPlatesToPdf/)
  assert.match(pricingPage, /validateCreatorPricing/)
  assert.match(pricingPage, /step=\{0\.01\}/)
  assert.match(pricingPage, /onRevisePricing/)
  assert.doesNotMatch(studioTypes, /PURCHASE_PRICE_BOUNDS|maxEur/)
  assert.match(studioDashboard, /STUDIO_RULES_PATH/)
  assert.doesNotMatch(chapterEditor + pricingPage + studioDashboard, /Atelier IA|ai-assisted|Gemini/i)
  assert.match(css, /--font-display:\s*Georgia/)
  assert.match(css, /transform:\s*translateX\(100%\)/)
  assert.match(css, /dialog\.tc-dialog\s*\{[^}]*overflow-x:\s*hidden/)
})
