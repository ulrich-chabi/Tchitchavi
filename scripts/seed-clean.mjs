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
const { error: filesError } = await supabase.storage.from('work-pages').remove(demoPaths)
if (filesError) throw new Error('Suppression des fichiers de démonstration impossible : ' + filesError.message)
const demoWorkIds = demoWorks.map((work) => stableId(work.id))
const demoCreatorIds = demoCreators.map((creator) => stableId(creator.id))
const demoGenreSlugs = [...new Set(demoWorks.map((work) => 'demo-' + work.genre.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')))]
const demoPurchaseIds = demoWorks.slice(0, 2).map((work) => stableId('purchase:reader:' + work.id))
const demoReviewIds = demoWorks.slice(0, 2).map((work) => stableId('review:reader:' + work.id))
const demoCommentIds = demoWorks.slice(0, 2).map((work) => stableId('comment:reader:' + work.id))
const demoEmails = ['tchitchavi.demo.reader@example.com', 'tchitchavi.demo.creator@example.com', 'tchitchavi.demo.admin@example.com']
const { data: demoPurchases, error: demoPurchasesError } = await supabase.from('purchases').select('id').in('work_id', demoWorkIds).eq('is_demo', true)
if (demoPurchasesError) throw new Error('Lecture des achats fictifs impossible : ' + demoPurchasesError.message)
const allDemoPurchaseIds = [...new Set([...demoPurchaseIds, ...(demoPurchases ?? []).map((purchase) => purchase.id)])]
const { data: listedUsers, error: usersError } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 })
if (usersError) throw new Error('Lecture des comptes fictifs impossible : ' + usersError.message)
const demoUsers = listedUsers.users.filter((user) => demoEmails.includes(user.email?.toLowerCase() ?? '') && user.user_metadata?.is_demo === true)
const demoReader = demoUsers.find((user) => user.email === demoEmails[0])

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
  const references = [
    ['creators', 'profile_id'], ['purchases', 'user_id'], ['pass_subscriptions', 'user_id'], ['preorders', 'user_id'],
    ['creator_tips', 'supporter_id'], ['comments', 'user_id'], ['reviews', 'user_id'], ['favorites', 'user_id'],
    ['creator_follows', 'user_id'], ['library_entries', 'user_id'], ['reading_progress', 'user_id'], ['reports', 'reporter_id'],
    ['shelves', 'user_id'], ['authorized_devices', 'user_id'],
  ]
  let accountHasOtherData = false
  for (const [table, column] of references) {
    const { data, error } = await supabase.from(table).select('id').eq(column, user.id).limit(1)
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
console.log('Seuls les fichiers, IDs fictifs déterministes balisés is_demo=true, portefeuilles de créateurs fictifs et comptes fictifs de ce script ont été supprimés.')
