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
const { error: worksError } = await supabase.from('works').delete().in('id', demoWorkIds).eq('is_demo', true)
if (worksError) throw new Error('Suppression des œuvres de démonstration impossible : ' + worksError.message)
const { error: creatorsError } = await supabase.from('creators').delete().in('id', demoCreatorIds).eq('is_demo', true)
if (creatorsError) throw new Error('Suppression des créateurs de démonstration impossible : ' + creatorsError.message)
console.log('Seuls les fichiers et les IDs de démonstration intégrés au script ont été supprimés après vérification du marqueur is_demo=true.')
