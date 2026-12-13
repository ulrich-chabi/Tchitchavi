import { createHash } from 'node:crypto'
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

const { demoCreators, demoWorks } = await import('../src/data/demoWorks.ts')
const supabase = createClient(url, serviceKey, { auth: { persistSession: false } })

const creators = demoCreators.map((creator) => ({
  id: stableId(creator.id),
  display_name: creator.name,
  country: creator.country,
  biography: creator.bio,
  status: 'published',
  is_demo: true,
}))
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
const { error: workError } = await supabase.from('works').upsert(works, { onConflict: 'id' })
if (workError) throw new Error('Chargement des œuvres impossible : ' + workError.message)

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
const { error: pagesError } = await supabase.from('work_pages').upsert(pages, { onConflict: 'id' })
if (pagesError) throw new Error('Enregistrement des pages fictives impossible : ' + pagesError.message)

console.log('Données de démonstration chargées : ' + creators.length + ' créateurs, ' + works.length + ' œuvres, ' + chapters.length + ' chapitres et ' + pages.length + ' pages d’aperçu privées.')
