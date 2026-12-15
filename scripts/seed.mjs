import { createHash, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { createClient } from '@supabase/supabase-js'

function readLocalEnv() {
  const file = '.env.local'
  let source
  try {
    source = readFileSync(file, 'utf8')
  } catch {
    return {}
  }
  return Object.fromEntries(source.split(/\r?\n/).flatMap((line) => {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (!match) return []
    return [[match[1], match[2].replace(/^(['"])(.*)\1$/, '$2')]]
  }))
}

function stableId(value) {
  const hash = createHash('sha256').update('tchitchavi:' + value).digest('hex').slice(0, 32)
  return hash.slice(0, 8) + '-' + hash.slice(8, 12) + '-5' + hash.slice(13, 16) + '-a' + hash.slice(17, 20) + '-' + hash.slice(20)
}

const palette = {
  coral: ['#e6a789', '#f2d16b', '#315747'], indigo: ['#53647b', '#e6a866', '#f5ead2'],
  sand: ['#dbc17f', '#f3e8c8', '#5b4934'], green: ['#527967', '#d7bc6f', '#f8e8c7'],
  lavender: ['#a7a0bf', '#d9d078', '#433d55'], orange: ['#d87a47', '#f3cf73', '#43342a'],
  pink: ['#c97886', '#f0cb8a', '#472e35'], blue: ['#4d8092', '#d9a85d', '#f5ead2'],
  earth: ['#987351', '#d5aa67', '#f9edcf'], rose: ['#d18c79', '#f2ce77', '#493a38'],
  sky: ['#85a6ac', '#ecd38e', '#334753'], cobalt: ['#59658b', '#e4ad62', '#f7ebd4'],
  night: ['#394c59', '#df936b', '#f6e9d5'], ochre: ['#c18b4b', '#f0d58b', '#493823'],
  lime: ['#a2a64b', '#e6d785', '#3d4829'], plum: ['#775c72', '#e4b278', '#f3e5d2'],
  mint: ['#80a28c', '#f0d288', '#354438'], violet: ['#766b8a', '#e5b970', '#f6ead6'],
  copper: ['#a96f57', '#eed17c', '#3d302b'], teal: ['#4a7e77', '#d5b770', '#f3e9d4'],
  yellow: ['#c2aa54', '#f0e6b7', '#4c442b'], red: ['#b75c49', '#e6c579', '#f6e9d4'],
  silver: ['#8b9593', '#e8d094', '#343f41'], storm: ['#50616b', '#d9aa62', '#f6ebd7'],
  paper: ['#bcae87', '#eee3bb', '#474032'],
}

function rgb(hex) {
  return [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16))
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return (crc ^ 0xffffffff) >>> 0
}

function pngChunk(name, data) {
  const type = Buffer.from(name)
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(Buffer.concat([type, data])))
  return Buffer.concat([length, type, data, checksum])
}

function demoPagePng(work, pageNumber) {
  const [baseHex, accentHex, inkHex] = palette[work.art] ?? palette.coral
  const base = rgb(baseHex)
  const accent = rgb(accentHex)
  const ink = rgb(inkHex)
  const width = 480
  const height = 640
  const pixels = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1)
    pixels[row] = 0
    for (let x = 0; x < width; x++) {
      const dx = x - (pageNumber === 2 ? width * 0.35 : width * 0.68)
      const dy = y - height * 0.28
      const inSun = dx * dx + dy * dy < (height * 0.15) ** 2
      const horizon = pageNumber === 1 && y > height * 0.58 + Math.sin(x / 36) * 22
      const figure = pageNumber === 2 && x > width * 0.47 && x < width * 0.66 && y > height * 0.46
      const stripe = pageNumber === 3 && ((x + y) % 70 < 12)
      const color = figure || (horizon && stripe) ? ink : inSun || horizon || stripe ? accent : base
      const offset = row + 1 + x * 4
      pixels[offset] = color[0]
      pixels[offset + 1] = color[1]
      pixels[offset + 2] = color[2]
      pixels[offset + 3] = 255
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(pixels)),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

const env = { ...readLocalEnv(), ...process.env }
const url = env.VITE_SUPABASE_URL
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceKey) {
  console.error('Renseigne VITE_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local ou dans l’environnement.')
  process.exit(1)
}
if (env.TCHITCHAVI_DEMO_MUTATIONS !== 'approved') {
  console.error('Pour éviter tout chargement accidentel dans un projet réel, règle TCHITCHAVI_DEMO_MUTATIONS=approved uniquement pour le projet de démonstration choisi.')
  process.exit(1)
}

const { demoCreators, demoWorks } = await import('../src/data/demoWorks.ts')
const supabase = createClient(url, serviceKey, { auth: { persistSession: false } })

const demoAccounts = [
  { email: 'tchitchavi.demo.reader@example.com', name: 'Lecteur Démo', role: 'reader' },
  { email: 'tchitchavi.demo.creator@example.com', name: 'Créateur Démo', role: 'creator' },
  { email: 'tchitchavi.demo.admin@example.com', name: 'Admin Démo', role: 'admin' },
]
const assertDemoIds = async (table, ids) => {
  if (!ids.length) return
  const { data, error } = await supabase.from(table).select('id, is_demo').in('id', ids)
  if (error) throw new Error('Vérification des IDs de démonstration impossible (' + table + ') : ' + error.message)
  if ((data ?? []).some((row) => row.is_demo !== true)) throw new Error('ID fictif déjà utilisé par une ligne non fictive dans ' + table + '; arrêt sans remplacement.')
}
const assertDemoUniqueRows = async (table, rows, keyColumns) => {
  if (!rows.length) return
  const filterColumn = keyColumns[0]
  const keys = new Set(rows.map((row) => JSON.stringify(keyColumns.map((column) => row[column]))))
  const values = [...new Set(rows.map((row) => row[filterColumn]))]
  const columns = [...new Set([...keyColumns, 'is_demo'])]
  const { data, error } = await supabase.from(table).select(columns.join(',')).in(filterColumn, values)
  if (error) throw new Error('Vérification des clés fictives impossible (' + table + ') : ' + error.message)
  const collision = (data ?? []).find((row) => keys.has(JSON.stringify(keyColumns.map((column) => row[column]))) && row.is_demo !== true)
  if (collision) throw new Error('Une clé de démonstration existe déjà sur une ligne non fictive dans ' + table + '; arrêt sans remplacement.')
}
const listedUsers = []
for (let page = 1; ; page += 1) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 })
  if (error) throw new Error('Lecture des comptes de test impossible : ' + error.message)
  listedUsers.push(...data.users)
  if (data.users.length < 1000) break
}
const demoUsers = new Map()
const credentials = []
for (const account of demoAccounts) {
  const password = randomBytes(24).toString('base64url')
  const existing = listedUsers.find((user) => user.email?.toLowerCase() === account.email)
  let user
  if (existing) {
    if (existing.user_metadata?.is_demo !== true) throw new Error('Adresse de démonstration déjà utilisée par un compte non fictif : ' + account.email)
    const { data, error } = await supabase.from('profiles').select('is_demo').eq('id', existing.id).maybeSingle()
    if (error) throw new Error('Vérification du profil de test impossible : ' + error.message)
    if (!data || data.is_demo !== true) throw new Error('Le profil associé au compte de démonstration contient des données non fictives ou est absent : ' + account.email)
    const { data: updatedUser, error: updateError } = await supabase.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: { ...existing.user_metadata, display_name: account.name, preferred_language: 'fr', is_demo: true },
    })
    if (updateError) throw new Error('Mise à jour du compte de test impossible : ' + updateError.message)
    user = updatedUser.user
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: account.email,
      password,
      email_confirm: true,
      user_metadata: { display_name: account.name, preferred_language: 'fr', is_demo: true },
    })
    if (error) throw new Error('Création du compte de test impossible : ' + error.message)
    user = data.user
    const { data: createdProfile, error: profileError } = await supabase.from('profiles').select('is_demo').eq('id', user.id).maybeSingle()
    if (profileError) throw new Error('Vérification du profil de test impossible : ' + profileError.message)
    if (!createdProfile) throw new Error('Profil absent pour le compte de démonstration : ' + account.email)
  }
  demoUsers.set(account.role, user.id)
  credentials.push({ email: account.email, password })
  const { error: roleError } = await supabase.from('profiles').update({ role: account.role, is_demo: true }).eq('id', user.id)
  if (roleError) throw new Error('Configuration du rôle de test impossible : ' + roleError.message)
}

const creators = demoCreators.map((creator) => ({
  id: stableId(creator.id),
  profile_id: null,
  display_name: creator.name,
  country: creator.country,
  biography: creator.bio,
  status: 'published',
  is_demo: true,
}))
await assertDemoIds('creators', creators.map((creator) => creator.id))
const { error: creatorError } = await supabase.from('creators').upsert(creators, { onConflict: 'id' })
if (creatorError) throw new Error('Chargement des créateurs impossible : ' + creatorError.message)

const creatorIds = new Map(demoCreators.map((creator) => [creator.name, stableId(creator.id)]))
const works = demoWorks.map((work) => ({
  id: stableId(work.id),
  creator_id: creatorIds.get(work.creator),
  title: work.title,
  creator_name: work.creator,
  country: work.country,
  genre: work.genre,
  format: work.format,
  language: work.language,
  price: work.price,
  chapter_count: work.chapters,
  page_count: work.pages,
  description: work.description,
  long_description: work.longDescription,
  cover_style: work.art,
  cover_mark: work.mark,
  status: 'published',
  is_demo: true,
  published_at: '2026-12-13T00:00:00.000Z',
}))
await assertDemoIds('works', works.map((work) => work.id))
const { error: workError } = await supabase.from('works').upsert(works, { onConflict: 'id' })
if (workError) throw new Error('Chargement des œuvres impossible : ' + workError.message)

const genreNames = [...new Set(demoWorks.map((work) => work.genre))]
const genres = genreNames.map((name) => ({
  id: stableId('genre:' + name),
  slug: 'demo-' + name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  name_fr: name,
  name_en: name,
  is_active: true,
  is_demo: true,
}))
await assertDemoIds('genres', genres.map((genre) => genre.id))
const { data: existingGenres, error: existingGenresError } = await supabase.from('genres').select('slug, is_demo').in('slug', genres.map((genre) => genre.slug))
if (existingGenresError) throw new Error('Vérification des genres fictifs impossible : ' + existingGenresError.message)
if ((existingGenres ?? []).some((genre) => genre.is_demo !== true)) throw new Error('Un slug de genre réservé à la démo appartient à une ligne réelle; arrêt sans remplacement.')
const { error: genresError } = await supabase.from('genres').upsert(genres, { onConflict: 'slug' })
if (genresError) throw new Error('Chargement des genres fictifs impossible : ' + genresError.message)
const genreIdByName = new Map(genres.map((genre) => [genre.name_fr, genre.id]))
const workGenres = demoWorks.map((work) => ({ work_id: stableId(work.id), genre_id: genreIdByName.get(work.genre), is_demo: true }))
await assertDemoUniqueRows('work_genres', workGenres, ['work_id', 'genre_id'])
const { error: workGenresError } = await supabase.from('work_genres').upsert(workGenres, { onConflict: 'work_id,genre_id' })
if (workGenresError) throw new Error('Association des genres impossible : ' + workGenresError.message)

// Valeurs indépendantes pour démonstration, non calculées à partir d'un taux de change.
const workPrices = demoWorks.flatMap((work, index) => [
  { work_id: stableId(work.id), currency: 'XOF', amount: work.price, is_demo: true },
  { work_id: stableId(work.id), currency: 'NGN', amount: 1800 + index * 125, is_demo: true },
  { work_id: stableId(work.id), currency: 'KES', amount: 350 + index * 25, is_demo: true },
  { work_id: stableId(work.id), currency: 'EUR', amount: 3 + index % 5, is_demo: true },
  { work_id: stableId(work.id), currency: 'USD', amount: 4 + index % 5, is_demo: true },
])
await assertDemoUniqueRows('work_prices', workPrices, ['work_id', 'currency'])
const { error: pricesError } = await supabase.from('work_prices').upsert(workPrices, { onConflict: 'work_id,currency' })
if (pricesError) throw new Error('Chargement des prix fictifs impossible : ' + pricesError.message)

const chapters = demoWorks.flatMap((work) => Array.from({ length: work.chapters }, (_, index) => ({
  id: stableId(work.id + ':chapter:' + (index + 1)),
  work_id: stableId(work.id),
  chapter_number: index + 1,
  title: 'Chapitre ' + (index + 1),
  status: 'published',
  is_free_preview: index === 0,
  is_demo: true,
  published_at: '2026-12-13T00:00:00.000Z',
})))
await assertDemoIds('work_chapters', chapters.map((chapter) => chapter.id))
const { error: chaptersError } = await supabase.from('work_chapters').upsert(chapters, { onConflict: 'id' })
if (chaptersError) throw new Error('Chargement des chapitres impossible : ' + chaptersError.message)

const pages = []
for (const work of demoWorks) {
  const workId = stableId(work.id)
  const chapterId = stableId(work.id + ':chapter:1')
  for (let pageNumber = 1; pageNumber <= 3; pageNumber++) {
    const storagePath = 'demo-works/' + workId + '/chapter-01/page-' + String(pageNumber).padStart(2, '0') + '.png'
    const { error } = await supabase.storage.from('work-pages').upload(storagePath, demoPagePng(work, pageNumber), {
      contentType: 'image/png',
      upsert: true,
    })
    if (error) throw new Error('Chargement des pages fictives impossible : ' + error.message)
    pages.push({
      id: stableId(work.id + ':page:' + pageNumber),
      chapter_id: chapterId,
      page_number: pageNumber,
      storage_path: storagePath,
      is_preview: true,
      is_demo: true,
    })
  }
}
await assertDemoIds('work_pages', pages.map((page) => page.id))
const { error: pagesError } = await supabase.from('work_pages').upsert(pages, { onConflict: 'id' })
if (pagesError) throw new Error('Enregistrement des pages fictives impossible : ' + pagesError.message)

const readerId = demoUsers.get('reader')
const sampleWorks = demoWorks.slice(0, 2)
const demoPurchases = sampleWorks.map((work) => ({
  id: stableId('purchase:reader:' + work.id),
  user_id: readerId,
  work_id: stableId(work.id),
  status: 'paid',
  amount: work.price,
  currency: 'XOF',
  provider: 'simulated',
  provider_reference: 'demo:' + stableId('purchase:reader:' + work.id),
  is_demo: true,
  paid_at: '2026-12-13T00:00:00.000Z',
}))
await assertDemoIds('purchases', demoPurchases.map((purchase) => purchase.id))
const { error: purchasesError } = await supabase.from('purchases').upsert(demoPurchases, { onConflict: 'id' })
if (purchasesError) throw new Error('Chargement des achats de démonstration impossible : ' + purchasesError.message)
const libraryRows = demoPurchases.map((purchase) => ({
  id: stableId('library:' + purchase.id),
  user_id: readerId,
  work_id: purchase.work_id,
  purchase_id: purchase.id,
  is_demo: true,
}))
await assertDemoIds('library_entries', libraryRows.map((row) => row.id))
await assertDemoUniqueRows('library_entries', libraryRows, ['purchase_id'])
const { error: libraryError } = await supabase.from('library_entries').upsert(libraryRows, { onConflict: 'purchase_id' })
if (libraryError) throw new Error('Chargement de la bibliothèque fictive impossible : ' + libraryError.message)

const demoFavorites = [{ user_id: readerId, work_id: stableId(demoWorks[2].id), is_demo: true }]
await assertDemoUniqueRows('favorites', demoFavorites, ['user_id', 'work_id'])
const { error: favoritesError } = await supabase.from('favorites').upsert(demoFavorites, { onConflict: 'user_id,work_id' })
if (favoritesError) throw new Error('Chargement des favoris fictifs impossible : ' + favoritesError.message)

const demoReviews = sampleWorks.map((work, index) => ({
  id: stableId('review:reader:' + work.id), user_id: readerId, work_id: stableId(work.id), rating: index ? 4 : 5,
  body: index ? 'Une aventure pleine de douceur.' : 'Un univers inventif et lumineux.', status: 'visible', is_demo: true,
}))
await assertDemoIds('reviews', demoReviews.map((review) => review.id))
const { error: reviewsError } = await supabase.from('reviews').upsert(demoReviews, { onConflict: 'id' })
if (reviewsError) throw new Error('Chargement des avis fictifs impossible : ' + reviewsError.message)
const demoComments = sampleWorks.map((work, index) => ({
  id: stableId('comment:reader:' + work.id), user_id: readerId, work_id: stableId(work.id),
  body: index ? 'J’ai hâte de lire la suite !' : 'Le décor est magnifique.', status: 'visible', is_demo: true,
}))
await assertDemoIds('comments', demoComments.map((comment) => comment.id))
const { error: commentsError } = await supabase.from('comments').upsert(demoComments, { onConflict: 'id' })
if (commentsError) throw new Error('Chargement des commentaires fictifs impossible : ' + commentsError.message)

const demoWallets = demoCreators.map((creator, index) => ({
  creator_id: stableId(creator.id), currency: 'XOF', available_balance: 2500 + index * 500,
  pending_balance: index * 150, lifetime_earnings: 8000 + index * 2200, is_demo: true,
}))
await assertDemoUniqueRows('creator_wallets', demoWallets, ['creator_id', 'currency'])
const { error: walletsError } = await supabase.from('creator_wallets').upsert(demoWallets, { onConflict: 'creator_id,currency', ignoreDuplicates: true })
if (walletsError) throw new Error('Chargement des revenus fictifs impossible : ' + walletsError.message)

console.log('Données de démonstration chargées : ' + creators.length + ' créateurs, ' + works.length + ' œuvres, ' + chapters.length + ' chapitres, ' + pages.length + ' pages privées, ' + demoPurchases.length + ' achats, ' + genres.length + ' genres et ' + demoWallets.length + ' portefeuilles fictifs.')
console.log('Comptes temporaires (copier maintenant; les mots de passe ne seront pas conservés) :')
for (const item of credentials) console.log(item.email + ' | ' + item.password)
