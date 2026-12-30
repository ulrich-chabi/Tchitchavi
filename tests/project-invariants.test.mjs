import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')

async function migrations() {
  const names = [
    '20261218000100_afrocomics_n2_core.sql',
    '20261218000150_add_price_revisions_changed_by_idx.sql',
    '20261226000100_chapter_sales_chariow_model.sql',
    '20261226000200_default_profile_currency_xof.sql',
    '20261229000100_buyer_access_and_chapter_guards.sql',
  ]
  return (await Promise.all(names.map((name) => read(`supabase/migrations/${name}`)))).join('\n')
}

test('every table declared in migrations enables row-level security and public tables declare policies', async () => {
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
  assert.ok(tables.size >= 10, 'core tables must be discovered')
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
  assert.match(edge, /allowed:\s*false,\s*preview_only:\s*false,\s*reason:\s*'locked'/)
  assert.match(edge, /preview_only:\s*!hasAccess/)
  assert.match(edge, /free_preview_pages/)
  assert.match(edge, /hasPurchasedChapter/, 'buyers must keep reading access even if creator unpublishes')
})

test('production N3 Edge Functions enforce server-side moderation, anti-sandbox payment gate, and HMAC webhook verification', async () => {
  const [sql, adminFn, checkoutFn, webhookFn] = await Promise.all([
    migrations(),
    read('supabase/functions/admin-review-work/index.ts'),
    read('supabase/functions/create-chapter-checkout/index.ts'),
    read('supabase/functions/payment-webhook/index.ts'),
  ])
  assert.match(sql, /grant update \(display_name, preferred_currency\) on public\.profiles to authenticated/)
  assert.match(sql, /if old\.first_approved_at is null and new\.status = 'published' then[\s\S]*?new\.status := 'pending_review'/)
  assert.match(adminFn, /profile\?\.role !== 'admin'/)
  assert.match(checkoutFn, /admin\.auth\.getUser\(token\)/)
  assert.match(checkoutFn, /consume_edge_rate_limit/)
  assert.match(checkoutFn, /waive_withdrawal !== true/, 'checkout must verify explicit digital withdrawal waiver')
  assert.match(checkoutFn, /chapter\.price_amount/, 'checkout must use authoritative server chapter price')
  assert.match(checkoutFn, /chapter\.plate_count/, 'checkout must reject purchasing empty chapters')
  assert.match(checkoutFn, /creatorProfileId === userId/, 'checkout must prevent creator self-purchase')
  assert.match(checkoutFn, /PAYMENT_NOT_ACTIVE/, 'production checkout must never simulate a payment')
  assert.doesNotMatch(checkoutFn, /sandbox|is_demo/i, 'zero sandbox or demo code in production checkout')
  assert.match(webhookFn, /computeHmacSha256Hex/)
  assert.match(webhookFn, /timingSafeEqualHex/)
  assert.match(webhookFn, /PAYMENT_WEBHOOK_SECRET/)
})

test('N3 zero-fake purge guarantees zero demo ribbon, zero demo catalog, zero sandbox copy, and clean seed', async () => {
  const [seedSql, header, footer, trust, i18n, api, dialog, adminPage, workDetail, chapterSales] = await Promise.all([
    read('supabase/seed.sql'),
    read('src/components/SiteHeader.tsx'),
    read('src/components/SiteFooter.tsx'),
    read('src/components/TrustCenter.tsx'),
    read('src/data/i18n.ts'),
    read('src/lib/afrocomicsApi.ts'),
    read('src/components/CheckoutModal.tsx'),
    read('src/pages/AdminModerationPage.tsx'),
    read('src/pages/WorkDetailPage.tsx'),
    read('src/pages/ChapterSalesPage.tsx'),
  ])
  assert.doesNotMatch(seedSql, /insert\s+into/i, 'production seed.sql must insert zero synthetic rows')
  assert.doesNotMatch(header, /tc-demo-ribbon|demoRibbon/i)
  assert.doesNotMatch(footer, /Produit Test|N2/i)
  assert.doesNotMatch(trust, /DOCUMENTS DE TRAVAIL|PRODUIT TEST|sandbox|N2/i)
  assert.doesNotMatch(i18n, /Produit test|N2|Sandbox|workVerifiedLabel|Vérifié par Web Label/i)
  assert.doesNotMatch(api, /checkout-sandbox|is_demo|isDemo/i)
  assert.doesNotMatch(dialog, /PAIEMENT TEST|sandbox|N2|Mode Prototype/i)
  assert.doesNotMatch(adminPage, /includeDemo|Catalogue démo|isDemo/i)
  assert.doesNotMatch(workDetail + chapterSales, /Vérifié par Web Label|workVerifiedLabel/i)
})

test('N3 HTTP security headers, CSP, robots.txt, and SPA rewrites are configured for production', async () => {
  const [vercel, netlify, headers, cloudflare, robots, indexHtml] = await Promise.all([
    read('vercel.json'),
    read('netlify.toml'),
    read('public/_headers'),
    read('public/_redirects'),
    read('public/robots.txt'),
    read('index.html'),
  ])
  assert.match(vercel, /"rewrites"/)
  assert.match(vercel, /Strict-Transport-Security/)
  assert.match(vercel, /Content-Security-Policy/)
  assert.match(vercel, /X-Frame-Options/)
  assert.match(netlify, /from\s*=\s*"\/\*"[\s\S]*to\s*=\s*"\/index\.html"/)
  assert.match(netlify, /Content-Security-Policy/)
  assert.match(headers, /Strict-Transport-Security/)
  assert.match(cloudflare, /^\/\*\s+\/index\.html\s+200/m)
  assert.match(robots, /Disallow:\s*\/admin/)
  assert.match(robots, /Disallow:\s*\/compte/)
  assert.match(indexHtml, /application\/ld\+json/)
  assert.doesNotMatch(indexHtml, /noindex/i)
})

test('complete 8-page Web Label legal suite and primary navigation use addressable links', async () => {
  const [routing, header, footer, home, trust, legalCfg, creatorsPage] = await Promise.all([
    read('src/lib/routing.ts'),
    read('src/components/SiteHeader.tsx'),
    read('src/components/SiteFooter.tsx'),
    read('src/pages/HomePage.tsx'),
    read('src/components/TrustCenter.tsx'),
    read('src/config/legalConfig.ts'),
    read('src/pages/CreatorsPage.tsx'),
  ])
  for (const path of [
    '/mentions-legales',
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
  assert.match(trust, /Loi n° 2017-20/)
  assert.match(trust, /APDP/)
  assert.match(trust, /OHADA/)
  assert.match(trust, /RGPD/)
  assert.match(trust, /Accord de Bangui/)
  assert.match(legalCfg, /Web Label/)
  assert.match(header, /href="\/decouvrir"/)
  assert.match(header, /href=\{CREATORS_PATH\}/)
  assert.match(header, /href=\{ACCOUNT_PATH\}/)
  assert.doesNotMatch(header, /\/#creators/)
  assert.doesNotMatch(footer, /\/#creators/)
  assert.match(footer, /href=\{trustPaths\[topic\]\}/)
  assert.match(trust, /className="back-link"[\s\S]*?href=\{back\.href\}/)
  assert.match(home, /home-launch-hero/)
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
  assert.match(dialog, /waiveWithdrawal/)
  assert.doesNotMatch(dialog, /MTN MoMo|Moov Money/i)
  assert.ok(logo.includes('Afrocomics') && !logo.includes('lightning'))
  assert.doesNotMatch(logo, /stroke="#F7F5EF"/)
  assert.doesNotMatch(brandLogo, /--logo-frame/)
  assert.match(app, /makeBackTarget/)
  assert.match(app, /return 'light'/)
  assert.match(creatorProfile, /href=\{back\.href\}/)
  assert.match(workDetail, /href=\{back\.href\}/)
  assert.doesNotMatch(header, /onToggleLanguage/)
  const [chapterEditor, chapterSalesPage, studioTypes, studioDashboard, routing] = await Promise.all([
    read('src/pages/studio/StudioChapterEditorPage.tsx'),
    read('src/pages/ChapterSalesPage.tsx'),
    read('src/data/studioTypes.ts'),
    read('src/pages/studio/StudioDashboardPage.tsx'),
    read('src/lib/routing.ts'),
  ])
  assert.match(chapterEditor, /extractPdfToPlates/)
  assert.match(chapterEditor, /exportPlatesToPdf/)
  assert.match(chapterEditor, /validateChapterPricing/)
  assert.match(chapterEditor, /onReviseChapterPricing/)
  assert.match(chapterEditor, /chapterShareUrl/)
  assert.doesNotMatch(chapterEditor, /handleAddSamplePlates|Planches d’essai/i)
  assert.match(chapterSalesPage, /t\.buyChapter/)
  assert.match(chapterSalesPage, /Aperçu gratuit/)
  assert.match(routing, /chapterSalesPath/)
  assert.doesNotMatch(studioTypes, /PURCHASE_PRICE_BOUNDS|maxEur|subscriptionCadence|DEFAULT_STUDIO_PROJECTS/)
  assert.match(studioDashboard, /STUDIO_RULES_PATH/)
  assert.doesNotMatch(chapterEditor + chapterSalesPage + studioDashboard, /Atelier IA|ai-assisted|Gemini/i)
  assert.match(css, /--font-display:\s*Georgia/)
  assert.match(css, /transform:\s*translateX\(100%\)/)
  assert.match(css, /dialog\.tc-dialog\s*\{[^}]*overflow-x:\s*hidden/)
  assert.match(css, /\.chapter-row-right\s*\{[^}]*flex-wrap:\s*wrap/)
  assert.match(css, /\.detail-creator-dot\s*\{[^}]*border-radius:\s*50%/)
  assert.match(css, /\.hero-backdrop\s*\{[^}]*inset:\s*0;/)
  const [studioHeader, studioChaptersList, indexCss, discoverPage, adminPage, toastBanner, readinessBar, readerPage, libraryPage] = await Promise.all([
    read('src/components/StudioWorkHeader.tsx'),
    read('src/pages/studio/StudioChaptersListPage.tsx'),
    read('src/index.css'),
    read('src/pages/DiscoverPage.tsx'),
    read('src/pages/AdminModerationPage.tsx'),
    read('src/components/ToastBanner.tsx'),
    read('src/components/StudioReadinessBar.tsx'),
    read('src/pages/ReaderPage.tsx'),
    read('src/pages/LibraryPage.tsx'),
  ])
  assert.match(studioHeader, /className="tc-breadcrumb"/)
  assert.doesNotMatch(studioHeader, /studio-breadcrumb/)
  assert.match(studioChaptersList, /isChapterReadyToSell/)
  assert.match(chapterEditor, /isChapterReadyToSell/)
  assert.match(workDetail, /isCreatorOwner/)
  assert.match(chapterSalesPage, /isCreatorOwner/)
  assert.match(discoverPage, /normalizeSearchText/)
  assert.match(css, /font-variant-numeric:\s*tabular-nums/)
  assert.match(css, /@starting-style/)
  assert.match(css, /transition-behavior:\s*allow-discrete/)
  assert.match(css, /forced-colors:\s*active/)
  assert.match(indexCss, /body:has\(dialog\.tc-dialog\[open\]\)\s*\{[^}]*overflow:\s*hidden/)
  assert.match(app, /postAuthIntent/)
  assert.match(app, /readerPath\(/)
  assert.match(routing, /work\.slug\?\.trim\(\)/)
  assert.match(toastBanner, /popover:\s*'manual'/)
  assert.match(toastBanner, /aria-live="polite"/)
  assert.match(readinessBar, /project\.status === 'published'/)
  assert.match(readerPage, /hasPrevChapter/)
  assert.match(libraryPage, /c\.chapterNumber === entry\.chapter/)
  assert.match(chapterEditor, /beforeunload/)
  assert.match(adminPage, /admin-desk/)
  assert.match(adminPage, /admin-kpi-grid/)
  assert.match(adminPage, /onPreviewWork\(selectedWorkPreview, idx\)/)
  assert.match(adminPage, /QUICK_REJECTION_REASONS/)
})
