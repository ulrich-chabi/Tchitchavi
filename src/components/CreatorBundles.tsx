import { useEffect, useState, type FormEvent } from 'react'
import { authClient } from '../lib/auth'
import type { CreatorAccount, CreatorWorkSummary } from '../lib/creator'

type CreatorBundle = { id: string; title: string; description: string; price: number; currency: string; status: 'draft' | 'published' | 'archived' }

export function CreatorBundles({ creator, works, language }: { creator: CreatorAccount; works: CreatorWorkSummary[]; language: 'fr' | 'en' }) {
  const en = language === 'en'
  const [bundles, setBundles] = useState<CreatorBundle[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [currency, setCurrency] = useState('XOF')
  const [selectedWorks, setSelectedWorks] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(Boolean(authClient))
  const [message, setMessage] = useState('')
  const publishedWorks = works.filter((work) => work.status === 'published')
  const refresh = async () => {
    if (!authClient) return
    const { data, error } = await authClient.from('bundles').select('id,title,description,price,currency,status').eq('creator_id', creator.id).order('created_at', { ascending: false })
    if (error) throw error
    setBundles((data ?? []) as CreatorBundle[])
  }
  useEffect(() => {
    let current = true
    if (!authClient) return
    void (async () => {
      try {
        const { data, error } = await authClient.from('bundles').select('id,title,description,price,currency,status').eq('creator_id', creator.id).order('created_at', { ascending: false })
        if (error) throw error
        if (current) setBundles((data ?? []) as CreatorBundle[])
      } catch { if (current) setMessage(en ? 'Could not load your bundles.' : 'Vos packs ne peuvent pas être chargés.') }
      finally { if (current) setLoading(false) }
    })()
    return () => { current = false }
  }, [creator.id, en])
  const toggleWork = (workId: string) => setSelectedWorks((current) => current.includes(workId) ? current.filter((id) => id !== workId) : [...current, workId])
  const createBundle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!authClient || selectedWorks.length < 2 || selectedWorks.length > 10) return
    setBusy(true); setMessage('')
    let bundleId = ''
    try {
      const { data, error } = await authClient.from('bundles').insert({ creator_id: creator.id, title: title.trim(), description: description.trim(), price: Number(price), currency, status: 'draft', is_demo: false }).select('id').single()
      if (error || !data) throw error ?? new Error(en ? 'Could not create the bundle.' : 'Le pack n’a pas pu être créé.')
      bundleId = data.id
      const { error: itemsError } = await authClient.from('bundle_items').insert(selectedWorks.map((work_id) => ({ bundle_id: bundleId, work_id, is_demo: false })))
      if (itemsError) throw itemsError
      const { error: publishError } = await authClient.from('bundles').update({ status: 'published', published_at: new Date().toISOString() }).eq('id', bundleId)
      if (publishError) throw publishError
      setTitle(''); setDescription(''); setPrice(''); setSelectedWorks([])
      await refresh()
      setMessage(en ? 'Bundle published. Its price must be lower than the combined price of the stories in the selected currency.' : 'Pack publié. Son prix doit être inférieur au total des œuvres dans la devise choisie.')
    } catch (error) {
      if (bundleId && authClient) await authClient.from('bundles').delete().eq('id', bundleId).eq('status', 'draft')
      const raw = error instanceof Error ? error.message : ''
      setMessage(raw.includes('bundle_price_must_be_discounted') ? (en ? 'The bundle price must be lower than the combined story prices.' : 'Le prix du pack doit être inférieur au total des œuvres.') : raw.includes('bundle_requires_two_priced_published_works') ? (en ? 'Choose at least two published stories with a price in this currency.' : 'Choisissez au moins deux œuvres publiées avec un prix dans cette devise.') : (en ? 'Could not publish the bundle. Check the stories, currency and discounted price.' : 'Le pack n’a pas pu être publié. Vérifiez les œuvres, la devise et le prix réduit.'))
    } finally { setBusy(false) }
  }
  const archive = async (bundle: CreatorBundle) => {
    if (!authClient) return
    setBusy(true); setMessage('')
    const { error } = await authClient.from('bundles').update({ status: 'archived' }).eq('id', bundle.id)
    if (error) setMessage(en ? 'Could not archive this bundle.' : 'Ce pack n’a pas pu être archivé.')
    else { await refresh(); setMessage(en ? 'Bundle archived; completed purchases remain in readers’ libraries.' : 'Pack archivé; les achats déjà effectués restent dans les bibliothèques.') }
    setBusy(false)
  }
  return <section className="creator-bundles">
    <span className="section-kicker">{en ? 'BUNDLE SALES' : 'VENTE EN PACK'}</span><h3>{en ? 'Create a story bundle' : 'Créer un pack d’œuvres'}</h3>
    <p>{en ? 'Group two to ten published stories you own. Set one discounted price in a single currency; stories a reader already owns will not be charged again.' : 'Réunissez de deux à dix œuvres publiées qui vous appartiennent. Le prix réduit est défini dans une seule devise; les œuvres déjà possédées ne seront pas facturées une seconde fois.'}</p>
    <form className="creator-bundle-form" onSubmit={(event) => void createBundle(event)}>
      <label>{en ? 'Bundle name' : 'Nom du pack'}<input required minLength={1} maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <label>{en ? 'Description' : 'Description'}<textarea maxLength={1000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      <div className="creator-form-row"><label>{en ? 'Discounted price' : 'Prix réduit'}<input required type="number" min={1} max={100000000} step={1} value={price} onChange={(event) => setPrice(event.target.value)} /></label><label>{en ? 'Currency' : 'Devise'}<select value={currency} onChange={(event) => setCurrency(event.target.value)}>{['XOF','NGN','KES','EUR','USD'].map((item) => <option key={item}>{item}</option>)}</select></label></div>
      <fieldset><legend>{en ? 'Stories to include (2 to 10)' : 'Œuvres à inclure (2 à 10)'}</legend>{publishedWorks.length < 2 ? <p>{en ? 'Publish at least two stories to create a bundle.' : 'Publiez au moins deux œuvres pour créer un pack.'}</p> : publishedWorks.map((work) => <label key={work.id} className="check-field"><input type="checkbox" checked={selectedWorks.includes(work.id)} onChange={() => toggleWork(work.id)} disabled={!selectedWorks.includes(work.id) && selectedWorks.length >= 10} /><span>{work.title}</span></label>)}</fieldset>
      <button className="button-primary" type="submit" disabled={busy || selectedWorks.length < 2 || selectedWorks.length > 10 || publishedWorks.length < 2}>{busy ? (en ? 'Publishing…' : 'Publication…') : (en ? 'Publish bundle' : 'Publier le pack')}</button>
    </form>
    {message && <p className="auth-message" role="status">{message}</p>}
    <div className="creator-bundle-list"><h4>{en ? 'My bundles' : 'Mes packs'}</h4>{loading ? <p aria-live="polite">{en ? 'Loading bundles…' : 'Chargement des packs…'}</p> : bundles.length ? bundles.map((bundle) => <article key={bundle.id}><strong>{bundle.title}</strong><span>{bundle.status === 'published' ? (en ? 'Published' : 'Publié') : bundle.status === 'draft' ? (en ? 'Draft' : 'Brouillon') : (en ? 'Archived' : 'Archivé')} · {new Intl.NumberFormat(en ? 'en-US' : 'fr-FR', { style: 'currency', currency: bundle.currency }).format(bundle.price)}</span>{bundle.status === 'published' && <button className="button-outline" onClick={() => void archive(bundle)} disabled={busy}>{en ? 'Archive' : 'Archiver'}</button>}</article>) : <p>{en ? 'No bundles yet.' : 'Aucun pack pour le moment.'}</p>}</div>
  </section>
}
