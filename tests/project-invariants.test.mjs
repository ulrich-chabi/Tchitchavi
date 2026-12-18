import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')

async function migrations() {
  const names = [
    '20261213000100_catalogue_public_rls.sql',
    '20261213000200_private_pages_and_purchases.sql',
    '20261213000300_reader_creator_platform_tables.sql',
    '20261213000400_creator_publishing_access.sql',
    '20261213000500_simulated_checkout.sql',
    '20261213000600_creator_dashboard_metrics.sql',
    '20261213000700_creator_work_prices.sql',
    '20261213000800_report_moderation.sql',
    '20261213000900_publication_integrity_guards.sql',
    '20261213001000_creator_withdrawals.sql',
    '20261213001100_admin_platform_settings.sql',
    '20261213001200_simulated_reading_pass.sql',
    '20261213001300_simulated_preorders.sql',
    '20261213001400_simulated_chapter_purchases.sql',
    '20261213001500_reader_device_limit.sql',
    '20261213001600_simulated_creator_tips.sql',
    '20261213001700_reader_release_notifications.sql',
    '20261213001800_simulated_creator_bundles.sql',
    '20261213001900_editorial_curation.sql',
    '20261213002000_admin_user_roles.sql',
    '20261213002100_reader_public_profiles.sql',
    '20261213002200_creator_reader_effects.sql',
    '20261213002300_reader_referral_credits.sql',
    '20261213002400_creator_preview_analytics.sql',
    '20261213002500_public_work_popularity.sql',
    '20261215000100_west_africa_payment_webhooks.sql',
  ]
  return (await Promise.all(names.map((name) => read(`supabase/migrations/${name}`)))).join('\n')
}

test('every table declared by a migration enables row-level security', async () => {
  const sql = await migrations()
  const tables = new Set([...sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(public|private)\.([a-z_][a-z0-9_]*)/gi)].map((match) => `${match[1].toLowerCase()}.${match[2].toLowerCase()}`))
  const secured = new Set([...sql.matchAll(/alter\s+table\s+(public|private)\.([a-z_][a-z0-9_]*)\s+enable\s+row\s+level\s+security/gi)].map((match) => `${match[1].toLowerCase()}.${match[2].toLowerCase()}`))
  const publicTables = [...tables].filter((table) => table.startsWith('public.'))
  const policyTables = new Set([...sql.matchAll(/create\s+policy\s+(?:"[^"]+"|[a-z_][a-z0-9_]*)\s+on\s+(public|private)\.([a-z_][a-z0-9_]*)/gi)].map((match) => `${match[1].toLowerCase()}.${match[2].toLowerCase()}`))
  assert.ok(tables.size > 0, 'migration table declarations must be discovered')
  assert.deepEqual([...tables].filter((table) => !secured.has(table)), [], 'tables missing RLS')
  assert.deepEqual(publicTables.filter((table) => !policyTables.has(table)), [], 'public tables without a declared policy')
})

test('published page files stay private and preview access is server-signed with short expiry', async () => {
  const [config, sql, edge] = await Promise.all([
    read('supabase/config.toml'), migrations(), read('supabase/functions/get-preview-pages/index.ts'),
  ])
  assert.match(config, /\[storage\.buckets\.work-pages\][\s\S]*?public\s*=\s*false/)
  assert.match(sql, /private_page_objects_have_no_client_access[\s\S]*?using\s*\(bucket_id\s*=\s*'work-pages'\s+and\s+false\)/)
  assert.match(sql, /anonymous_cannot_read_private_page_objects[\s\S]*?using\s*\(bucket_id\s*=\s*'work-pages'\s+and\s+false\)/)
  assert.match(edge, /createSignedUrl\(page\.storage_path,\s*signedUrlTtl\)/)
  assert.match(edge, /body\.offline_download\s*===\s*true\s*\?\s*600\s*:\s*90/)
  assert.match(edge, /const accessiblePages\s*=\s*\(pages\s*\?\?\s*\[\]\)\.filter\(\(page\)\s*=>\s*page\.is_preview\s*\|\|\s*chapter\.is_free_preview\s*\|\|\s*hasFullAccess\)/)
})

test('seed and cleanup require explicit demo opt-in before mutations', async () => {
  const [seed, clean] = await Promise.all([read('scripts/seed.mjs'), read('scripts/seed-clean.mjs')])
  for (const [name, source] of [['seed', seed], ['seed-clean', clean]]) {
    assert.match(source, /TCHITCHAVI_DEMO_MUTATIONS !== 'approved'/, `${name} must require the demo opt-in`)
    assert.match(source, /VITE_SUPABASE_URL/, `${name} must require an explicit backend URL`)
    assert.match(source, /SUPABASE_SERVICE_ROLE_KEY/, `${name} must require a server key`)
  }
})

test('fictional N1 catalogue contains 100% illustrated works with free and paid titles', async () => {
  const source = await read('src/data/demoWorks.ts')
  const workMatches = [...source.matchAll(/id:\s*'demo-work-/g)]
  const coverMatches = [...source.matchAll(/coverImage:\s*'\/artworks\/cover-/g)]
  assert.ok(workMatches.length >= 10, 'catalogue should have at least 10 illustrated works')
  assert.equal(coverMatches.length, workMatches.length, 'every demo work must have a real coverImage')
  assert.match(source, /price:\s*0\b/, 'catalogue must include free works for the Free filter')
  assert.match(source, /is_demo:\s*true/)
  assert.doesNotMatch(source, /\bWebtoon\b/i, 'catalogue must not use Webtoon as a category')
})

test('SPA deployment rewrites exist for Vercel, Netlify, and Cloudflare Pages', async () => {
  const [vercel, netlify, cloudflare] = await Promise.all([
    read('vercel.json'), read('netlify.toml'), read('public/_redirects'),
  ])
  assert.match(vercel, /"rewrites"/)
  assert.match(netlify, /from\s*=\s*"\/\*"[\s\S]*to\s*=\s*"\/index\.html"/)
  assert.match(cloudflare, /^\/\*\s+\/index\.html\s+200/m)
})

test('primary, footer, and trust navigation use addressable links', async () => {
  const [routing, header, footer, home, trust, creatorsPage] = await Promise.all([
    read('src/lib/routing.ts'),
    read('src/components/SiteHeader.tsx'),
    read('src/components/SiteFooter.tsx'),
    read('src/pages/HomePage.tsx'),
    read('src/components/TrustCenter.tsx'),
    read('src/pages/CreatorsPage.tsx'),
  ])
  for (const path of ['/conditions', '/remboursements', '/confidentialite', '/cookies', '/regles-contenu', '/droits-auteur', '/guide-createurs', '/createurs', '/devenir-createur', '/devenir-createur/regles']) {
    assert.ok(routing.includes(`'${path}'`), `route ${path} must have a stable path`)
  }
  assert.match(header, /href="\/decouvrir"/)
  assert.match(header, /href=\{CREATORS_PATH\}/)
  assert.doesNotMatch(header, /\/#creators/, 'Creators link must open dedicated /createurs page, not a home anchor')
  assert.doesNotMatch(footer, /\/#creators/, 'Footer Creators link must open dedicated /createurs page')
  assert.match(header, /className="brand"[\s\S]*?href="\/"/)
  assert.match(footer, /href=\{trustPaths\[topic\]\}/)
  assert.match(trust, /className="back-link"[\s\S]*?href=\{back\.href\}/)
  assert.match(home, /CREATORS_PATH/)
  assert.match(home, /className="creator-spotlight-card"/)
  assert.match(creatorsPage, /creators-directory-grid/)
  assert.match(routing, /\/\?createur=/)
})

test('referral credit settings start at zero in all requested currencies', async () => {
  const sql = await read('supabase/migrations/20261213002300_reader_referral_credits.sql')
  assert.match(sql, /values\s*\('XOF',\s*0\),\s*\('NGN',\s*0\),\s*\('KES',\s*0\),\s*\('EUR',\s*0\),\s*\('USD',\s*0\)/i)
})

test('mobile text follows the 16 px body and 1.4–1.6 line-height rule', async () => {
  const css = await read('src/App.css')
  const mobileRules = css.match(/@media\s*\(max-width:\s*640px\)[\s\S]*?\n\}/g) ?? []
  const typography = mobileRules.join('\n')
  assert.match(typography, /\.site-shell\s+p\s*\{[^}]*font-size:\s*16px[^}]*line-height:\s*1\.5/)
  assert.match(typography, /\.site-shell\s+h1,\.site-shell\s+h2\s*\{[^}]*line-height:\s*1\.1/)
  assert.match(typography, /\.site-shell\s+input,\.site-shell\s+select,\.site-shell\s+textarea\s*\{[^}]*font-size:\s*16px/)
})

test('public popularity ordering exposes ranked public work IDs, not purchase counts or buyers', async () => {
  const [sql, catalog] = await Promise.all([read('supabase/migrations/20261213002500_public_work_popularity.sql'), read('src/lib/catalog.ts')])
  assert.match(sql, /security\s+definer[\s\S]*?set\s+search_path\s*=\s*''/i)
  assert.match(sql, /p\.status\s*=\s*'paid'[\s\S]*?not\s+p\.is_demo[\s\S]*?w\.status\s*=\s*'published'/i)
  assert.match(sql, /returns\s+table\s*\(work_id\s+uuid\)/i)
  assert.doesNotMatch(sql, /returns\s+table\s*\([^)]*(?:count|user_id)/i)
  assert.match(catalog, /rpc\('get_public_work_popularity'\)/)
})

test('dark mode keeps high-contrast ink on gold/demo accents, avatars never squish, reader topbar has zero gap', async () => {
  const [css, dialog, header, logo] = await Promise.all([
    read('src/App.css'),
    read('src/components/CheckoutModal.tsx'),
    read('src/components/SiteHeader.tsx'),
    read('public/icon.svg'),
  ])
  assert.match(css, /--ink-on-lime:/)
  assert.match(css, /\.demo-stamp\s*\{[^}]*color:\s*var\(--ink-on-lime\)/)
  assert.match(css, /\.creator-avatar\s*\{[^}]*flex:\s*0\s+0/)
  assert.doesNotMatch(css, /\.site-header\s+\.menu-toggle\s*\{[^}]*position:\s*fixed/)
  assert.match(css, /\.reader-fixed-top\s*\{[^}]*position:\s*fixed;[^}]*top:\s*0;/)
  assert.match(dialog, /<dialog/)
  assert.match(dialog, /PayPal/)
  assert.doesNotMatch(dialog, /MTN MoMo|Moov Money/i)
  assert.match(header, /navHome/)
  assert.match(header, /navSearch/)
  assert.match(css, /dialog\.tc-dialog:modal\s*\{[^}]*overscroll-behavior:\s*contain/)
  assert.ok(logo.includes('Afrocomics') && !logo.includes('lightning'), 'logo SVG should be Afrocomics AC emblem without lightning')
  assert.doesNotMatch(logo, /stroke="#F7F5EF"/, 'logo SVG must not have an outer white square border')
  assert.doesNotMatch(await read('src/components/BrandLogo.tsx'), /--logo-frame/, 'BrandLogo must render only the notched gold frame and AC without outer border')
  assert.match(await read('src/App.tsx'), /makeBackTarget/, 'App must provide dynamic context-aware BackTarget navigation')
  assert.match(await read('src/pages/CreatorProfilePage.tsx'), /href=\{back\.href\}/, 'CreatorProfilePage must navigate back to its dynamic origin')
  assert.match(await read('src/pages/WorkDetailPage.tsx'), /href=\{back\.href\}/, 'WorkDetailPage must navigate back to its dynamic origin')
  assert.doesNotMatch(header, /onToggleLanguage/, 'header must not include a manual language switcher')
  const [chapterEditor, pricingPage, studioTypes, studioDashboard] = await Promise.all([
    read('src/pages/studio/StudioChapterEditorPage.tsx'),
    read('src/pages/studio/StudioWorkPricingPage.tsx'),
    read('src/data/studioTypes.ts'),
    read('src/pages/studio/StudioDashboardPage.tsx'),
  ])
  assert.match(chapterEditor, /extractPdfToPlates/, 'chapter editor must convert real PDF files into plates')
  assert.match(chapterEditor, /exportPlatesToPdf/, 'chapter editor must expose real PDF export')
  assert.match(pricingPage, /validateCreatorPricing/, 'pricing page must validate numeric prices without ceiling')
  assert.match(pricingPage, /step=\{0\.01\}/, 'price input must allow .99 decimal prices')
  assert.match(pricingPage, /onRevisePricing/, 'pricing page must support post-launch price revisions')
  assert.match(pricingPage, /Historique des révisions tarifaires/, 'pricing page must show revision history')
  assert.doesNotMatch(studioTypes, /PURCHASE_PRICE_BOUNDS|maxEur/, 'creator pricing must have no upper ceiling')
  assert.match(studioDashboard, /STUDIO_RULES_PATH/, 'studio dashboard must link to dedicated rules page')
  assert.doesNotMatch(chapterEditor + pricingPage + studioDashboard, /Atelier IA|ai-assisted|Gemini/i, 'site UI must not contain AI generation tools')
  assert.match(await read('src/data/i18n.ts'), /navPublish:\s*'Devenir créateur'/)
  assert.match(await read('src/App.tsx'), /return 'light'/, 'light mode must be the default theme')
  assert.match(await read('src/components/SiteFooter.tsx'), /Web Label/)
  assert.match(css, /--font-display:\s*Georgia/)
  assert.match(css, /transform:\s*translateX\(100%\)/, 'mobile menu must slide horizontally right-to-left')
  assert.match(css, /dialog\.tc-dialog\s*\{[^}]*overflow-x:\s*hidden/)
  assert.match(css, /\.tc-dialog-inner\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/)
  assert.match(css, /\.tc-dialog-actions\s*\{[^}]*flex-wrap:\s*wrap/)
  assert.match(css, /\.work-card-top-badges\s*\{[^}]*flex-wrap:\s*wrap/)
})

test('West Africa & Benin payment webhooks verify HMAC signatures and enforce idempotency', async () => {
  const [payments, webhook, sql, demo] = await Promise.all([
    read('supabase/functions/_shared/payments.ts'),
    read('supabase/functions/payment-webhook/index.ts'),
    read('supabase/migrations/20261215000100_west_africa_payment_webhooks.sql'),
    read('src/data/demoWorks.ts'),
  ])
  assert.match(payments, /verifyFedaPaySignature/)
  assert.match(payments, /verifyWaveSignature/)
  assert.match(payments, /timingSafeEqualHex/)
  assert.match(webhook, /X-FEDAPAY-SIGNATURE/)
  assert.match(webhook, /Wave-Signature/)
  assert.match(webhook, /payment_webhook_events/)
  assert.match(webhook, /complete_provider_purchase/)
  assert.match(sql, /create table if not exists private\.payment_webhook_events/i)
  assert.match(sql, /alter table private\.payment_webhook_events enable row level security/i)
  assert.match(sql, /unique \(provider, event_id\)/i)
  assert.match(demo, /'Bénin'/)
})
