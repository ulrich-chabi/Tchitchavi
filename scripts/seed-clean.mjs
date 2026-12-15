import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

function readLocalEnv() {
  try {
    return Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).flatMap((line) => {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
      if (!match) return []
      return [[match[1], match[2].replace(/^(['"])(.*)\1$/, '$2')]]
    }))
  } catch {
    return {}
  }
}

function stableId(value) {
  const hash = createHash('sha256').update('tchitchavi:' + value).digest('hex').slice(0, 32)
  return hash.slice(0, 8) + '-' + hash.slice(8, 12) + '-5' + hash.slice(13, 16) + '-a' + hash.slice(17, 20) + '-' + hash.slice(20)
}

const env = { ...readLocalEnv(), ...process.env }
if (!env.VITE_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Renseigne VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local ou dans l’environnement.')
  process.exit(1)
}
if (env.TCHITCHAVI_DEMO_MUTATIONS !== 'approved') {
  console.error('Pour éviter tout nettoyage accidentel, règle TCHITCHAVI_DEMO_MUTATIONS=approved uniquement après avoir choisi le projet de démonstration à nettoyer.')
  process.exit(1)
}

const supabase = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const { demoWorks, demoCreators } = await import('../src/data/demoWorks.ts')
const demoPaths = demoWorks.flatMap((work) => {
  const workId = stableId(work.id)
  return [1, 2, 3].map((page) => 'demo-works/' + workId + '/chapter-01/page-' + String(page).padStart(2, '0') + '.png')
})
const demoWorkIds = demoWorks.map((work) => stableId(work.id))
const demoCreatorIds = demoCreators.map((creator) => stableId(creator.id))
const demoGenreSlugs = [...new Set(demoWorks.map((work) => 'demo-' + work.genre.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')))]
const demoPurchaseIds = demoWorks.slice(0, 2).map((work) => stableId('purchase:reader:' + work.id))
const demoReviewIds = demoWorks.slice(0, 2).map((work) => stableId('review:reader:' + work.id))
const demoCommentIds = demoWorks.slice(0, 2).map((work) => stableId('comment:reader:' + work.id))
const demoEmails = ['tchitchavi.demo.reader@example.com', 'tchitchavi.demo.creator@example.com', 'tchitchavi.demo.admin@example.com']
// Collect all rows that could keep seeded works/creators alive. Abort before
// touching Storage or rows if a non-demo record refers to deterministic demo IDs.
const ensureNoNonDemoReferences = async (table, column, ids) => {
  if (!ids.length) return
  const { data, error } = await supabase.from(table).select(column).in(column, ids).eq('is_demo', false).limit(1)
  if (error) throw new Error('Vérification des références réelles impossible (' + table + ') : ' + error.message)
  if (data?.length) throw new Error('Nettoyage interrompu avant toute suppression : une ligne non fictive de ' + table + ' référence les IDs de démonstration.')
}
await ensureNoNonDemoReferences('purchases', 'work_id', demoWorkIds)
await ensureNoNonDemoReferences('preorders', 'work_id', demoWorkIds)
const { data: demoChapters, error: demoChaptersError } = await supabase.from('work_chapters').select('id').in('work_id', demoWorkIds)
if (demoChaptersError) throw new Error('Vérification des chapitres de démonstration impossible : ' + demoChaptersError.message)
const demoChapterIds = (demoChapters ?? []).map((chapter) => chapter.id)
for (const [table, column] of [
  ['works', 'creator_id'], ['work_chapters', 'work_id'], ['work_pages', 'chapter_id'],
  ['chapter_prices', 'chapter_id'], ['work_prices', 'work_id'], ['work_genres', 'work_id'],
  ['favorites', 'work_id'], ['shelf_items', 'work_id'], ['reading_progress', 'work_id'], ['library_entries', 'work_id'],
  ['reviews', 'work_id'], ['comments', 'work_id'], ['translations', 'work_id'],
  ['creator_curation_requests', 'work_id'],
]) {
  const ids = column === 'creator_id' ? demoCreatorIds : column === 'chapter_id'
    ? demoChapterIds
    : demoWorkIds
  await ensureNoNonDemoReferences(table, column, ids)
}
const { data: notificationsForDemoWorks, error: notificationsForDemoWorksError } = await supabase.from('reader_notifications').select('work_id').in('work_id', demoWorkIds).limit(1)
if (notificationsForDemoWorksError) throw new Error('Vérification des notifications liées aux œuvres fictives impossible : ' + notificationsForDemoWorksError.message)
if (notificationsForDemoWorks?.length) throw new Error('Nettoyage interrompu avant toute suppression : des notifications de lecteurs référencent une œuvre de démonstration.')
const { data: bundleItemsForDemoWorks, error: bundleItemsForDemoWorksError } = await supabase.from('bundle_items').select('work_id').in('work_id', demoWorkIds).limit(1)
if (bundleItemsForDemoWorksError) throw new Error('Vérification des packs liés aux œuvres fictives impossible : ' + bundleItemsForDemoWorksError.message)
if (bundleItemsForDemoWorks?.length) throw new Error('Nettoyage interrompu avant toute suppression : un pack référence une œuvre de démonstration. Retirez ce lien explicitement avant de relancer.')
await ensureNoNonDemoReferences('creator_tips', 'creator_id', demoCreatorIds)
await ensureNoNonDemoReferences('creator_follows', 'creator_id', demoCreatorIds)
await ensureNoNonDemoReferences('creator_curation_requests', 'creator_id', demoCreatorIds)
await ensureNoNonDemoReferences('bundles', 'creator_id', demoCreatorIds)
await ensureNoNonDemoReferences('creator_wallets', 'creator_id', demoCreatorIds)
await ensureNoNonDemoReferences('withdrawal_requests', 'creator_id', demoCreatorIds)
await ensureNoNonDemoReferences('creator_wallet_events', 'creator_id', demoCreatorIds)

const { data: demoBundles, error: demoBundlesError } = await supabase.from('bundles').select('id').in('creator_id', demoCreatorIds).eq('is_demo', true)
if (demoBundlesError) throw new Error('Vérification des packs fictifs impossible : ' + demoBundlesError.message)
const demoBundleIds = (demoBundles ?? []).map((bundle) => bundle.id)
await ensureNoNonDemoReferences('bundle_purchases', 'bundle_id', demoBundleIds)
await ensureNoNonDemoReferences('bundle_items', 'bundle_id', demoBundleIds)

const { data: demoPurchases, error: demoPurchasesError } = await supabase.from('purchases').select('id').in('work_id', demoWorkIds).eq('is_demo', true)
if (demoPurchasesError) throw new Error('Lecture des achats fictifs impossible : ' + demoPurchasesError.message)
const allDemoPurchaseIds = [...new Set([...demoPurchaseIds, ...(demoPurchases ?? []).map((purchase) => purchase.id)])]
const listedUsers = []
for (let page = 1; ; page++) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 })
  if (error) throw new Error('Lecture des comptes fictifs impossible : ' + error.message)
  listedUsers.push(...data.users)
  if (data.users.length < 1000) break
}
const demoUsers = listedUsers.filter((user) => demoEmails.includes(user.email?.toLowerCase() ?? '') && user.user_metadata?.is_demo === true)
const demoReader = demoUsers.find((user) => user.email?.toLowerCase() === demoEmails[0])

// Remove storage objects only after all restrictive foreign-key checks have passed.
const { error: filesError } = await supabase.storage.from('work-pages').remove(demoPaths)
if (filesError) throw new Error('Suppression des fichiers de démonstration impossible : ' + filesError.message)

const removeExactDemoRows = async (table, ids) => {
  if (!ids.length) return
  const { error } = await supabase.from(table).delete().in('id', ids).eq('is_demo', true)
  if (error) throw new Error('Nettoyage des données fictives (' + table + ') impossible : ' + error.message)
}
if (allDemoPurchaseIds.length) {
  const { error } = await supabase.from('library_entries').delete().in('purchase_id', allDemoPurchaseIds).eq('is_demo', true)
  if (error) throw new Error('Suppression de la bibliothèque fictive impossible : ' + error.message)
  const { error: purchaseError } = await supabase.from('purchases').delete().in('id', allDemoPurchaseIds).eq('is_demo', true)
  if (purchaseError) throw new Error('Suppression des achats fictifs impossible : ' + purchaseError.message)
}
if (demoBundleIds.length) {
  const { error: bundlePurchasesError } = await supabase.from('bundle_purchases').delete().in('bundle_id', demoBundleIds).eq('is_demo', true)
  if (bundlePurchasesError) throw new Error('Suppression des achats de packs fictifs impossible : ' + bundlePurchasesError.message)
  const { error: bundlesError } = await supabase.from('bundles').delete().in('id', demoBundleIds).eq('is_demo', true)
  if (bundlesError) throw new Error('Suppression des packs fictifs impossible : ' + bundlesError.message)
}
if (demoCreatorIds.length) {
  const { error: creatorTipsError } = await supabase.from('creator_tips').delete().in('creator_id', demoCreatorIds).eq('is_demo', true)
  if (creatorTipsError) throw new Error('Suppression des pourboires fictifs impossible : ' + creatorTipsError.message)
  const { error: walletEventsError } = await supabase.from('creator_wallet_events').delete().in('creator_id', demoCreatorIds).eq('is_demo', true)
  if (walletEventsError) throw new Error('Suppression des événements de portefeuille fictifs impossible : ' + walletEventsError.message)
  const { error: withdrawalsError } = await supabase.from('withdrawal_requests').delete().in('creator_id', demoCreatorIds).eq('is_demo', true)
  if (withdrawalsError) throw new Error('Suppression des demandes de retrait fictives impossible : ' + withdrawalsError.message)
}
if (demoReader) {
  const { error: favoriteError } = await supabase.from('favorites').delete().eq('user_id', demoReader.id).in('work_id', demoWorkIds).eq('is_demo', true)
  if (favoriteError) throw new Error('Suppression des favoris fictifs impossible : ' + favoriteError.message)
}
await removeExactDemoRows('reviews', demoReviewIds)
await removeExactDemoRows('comments', demoCommentIds)
if (demoWorkIds.length) {
  for (const [table, column] of [['work_prices', 'work_id'], ['work_genres', 'work_id']] ) {
    const { error } = await supabase.from(table).delete().in(column, demoWorkIds).eq('is_demo', true)
    if (error) throw new Error('Nettoyage des données fictives (' + table + ') impossible : ' + error.message)
  }
}
if (demoGenreSlugs.length) {
  const { error: genreError } = await supabase.from('genres').delete().in('slug', demoGenreSlugs).eq('is_demo', true)
  if (genreError) throw new Error('Suppression des genres fictifs impossible : ' + genreError.message)
}
if (demoCreatorIds.length) {
  const { error: walletError } = await supabase.from('creator_wallets').delete().in('creator_id', demoCreatorIds).eq('is_demo', true)
  if (walletError) throw new Error('Suppression des portefeuilles fictifs impossible : ' + walletError.message)
}
const { error: worksError } = await supabase.from('works').delete().in('id', demoWorkIds).eq('is_demo', true)
if (worksError) throw new Error('Suppression des œuvres de démonstration impossible : ' + worksError.message)
const { error: creatorsError } = await supabase.from('creators').delete().in('id', demoCreatorIds).eq('is_demo', true)
if (creatorsError) throw new Error('Suppression des créateurs de démonstration impossible : ' + creatorsError.message)

for (const user of demoUsers) {
  for (const column of ['actor_id', 'profile_id']) {
    const { error: roleEventsError } = await supabase.from('admin_profile_role_events').delete()
      .eq(column, user.id).eq('is_demo', true)
    if (roleEventsError) throw new Error('Suppression du journal de rôles fictif impossible : ' + roleEventsError.message)
  }
  const { error: walletEventsError } = await supabase.from('creator_wallet_events').delete()
    .eq('actor_id', user.id).eq('is_demo', true)
  if (walletEventsError) throw new Error('Suppression des événements de portefeuille fictifs impossible : ' + walletEventsError.message)

  const references = [
    ['creators', 'profile_id'], ['purchases', 'user_id'], ['pass_subscriptions', 'user_id'], ['preorders', 'user_id'],
    ['creator_tips', 'supporter_id'], ['comments', 'user_id'], ['reviews', 'user_id'], ['favorites', 'user_id'],
    ['creator_follows', 'user_id'], ['library_entries', 'user_id'], ['reading_progress', 'user_id'], ['reports', 'reporter_id'],
    ['shelves', 'user_id'], ['authorized_devices', 'user_id'], ['bundle_purchases', 'user_id'],
    ['creator_curation_requests', 'requester_id'], ['reader_notifications', 'user_id'],
    ['reader_public_profiles', 'user_id'], ['reader_referral_codes', 'user_id'],
    ['reader_referrals', 'referrer_id'], ['reader_referrals', 'referred_user_id'],
    ['reader_referral_credit_balances', 'user_id'], ['reader_referral_credit_events', 'user_id'],
    ['creator_wallet_events', 'actor_id'], ['withdrawal_requests', 'reviewed_by'],
    ['platform_setting_events', 'actor_id'], ['admin_profile_role_events', 'actor_id'],
    ['admin_profile_role_events', 'profile_id'],
  ]
  let accountHasOtherData = false
  for (const [table, column] of references) {
    const { data, error } = await supabase.from(table).select(column).eq(column, user.id).limit(1)
    if (error) throw new Error('Vérification des données du compte fictif impossible (' + table + ') : ' + error.message)
    if (data?.length) { accountHasOtherData = true; break }
  }
  if (accountHasOtherData) {
    console.log('Compte conservé car il contient des données utilisateur hors démonstration : ' + user.email)
    continue
  }
  const { error } = await supabase.auth.admin.deleteUser(user.id)
  if (error) throw new Error('Suppression du compte fictif impossible : ' + error.message)
}
console.log('Seuls les fichiers et enregistrements fictifs balisés associés aux IDs déterministes de ce script ont été supprimés. Le nettoyage s’arrête avant les suppressions si des lignes réelles référencent les œuvres ou créateurs fictifs; les comptes contenant encore des données sont conservés.')
