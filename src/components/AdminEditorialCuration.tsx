import { useCallback, useEffect, useState } from 'react'
import { authClient } from '../lib/auth'

type RequestRow = { id: string; creator_id: string; work_id: string; admin_note: string; created_at: string }
type WorkRow = { id: string; title: string; creator_name: string }
export function AdminEditorialCuration({ language = 'fr' }: { language?: 'fr' | 'en' }) {
  const isFrench = language === 'fr'
  const [queue, setQueue] = useState<RequestRow[]>([])
  const [featured, setFeatured] = useState<WorkRow[]>([])
  const [workMap, setWorkMap] = useState<Record<string, WorkRow>>({})
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const fetchCuration = useCallback(async () => {
    if (!authClient) return null
    const { data: requests, error: requestError } = await authClient.from('creator_curation_requests')
      .select('id,creator_id,work_id,admin_note,created_at').eq('status', 'pending').eq('is_demo', false).order('created_at', { ascending: true })
    if (requestError) throw requestError
    const { data: featuredRows, error: featuredError } = await authClient.from('works')
      .select('id,title,creator_name').eq('is_homepage_featured', true).eq('status', 'published').eq('is_demo', false).order('published_at', { ascending: false })
    if (featuredError) throw featuredError
    const ids = Array.from(new Set([...(requests ?? []).map((row) => row.work_id), ...(featuredRows ?? []).map((row) => row.id)]))
    let map: Record<string, WorkRow> = {}
    if (ids.length) {
      const { data: allWorks, error: workError } = await authClient.from('works').select('id,title,creator_name').in('id', ids)
      if (workError) throw workError
      map = Object.fromEntries((allWorks ?? []).map((work) => [work.id, work as WorkRow]))
    }
    return { nextQueue: (requests ?? []) as RequestRow[], nextFeatured: (featuredRows ?? []) as WorkRow[], nextMap: map }
  }, [])
  const reload = useCallback(async () => {
    try {
      const data = await fetchCuration()
      if (!data) return
      setQueue(data.nextQueue); setFeatured(data.nextFeatured); setWorkMap(data.nextMap); setLoadFailed(false)
    } catch (error) { setLoadFailed(true); setMessage(isFrench ? 'La sélection éditoriale n’a pas pu être chargée.' : 'Editorial curation could not be loaded.'); throw error }
  }, [fetchCuration, isFrench])
  useEffect(() => {
    let active = true
    void fetchCuration().then((data) => {
      if (!active || !data) return
      setQueue(data.nextQueue); setFeatured(data.nextFeatured); setWorkMap(data.nextMap); setLoadFailed(false)
    }).catch(() => {
      if (!active) return
      setLoadFailed(true)
      setMessage(isFrench ? 'La sélection éditoriale n’a pas pu être chargée.' : 'Editorial curation could not be loaded.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchCuration, isFrench])
  const decide = async (request: RequestRow, status: 'approved' | 'rejected') => {
    if (!authClient) return
    setBusy(request.id); setMessage('')
    const { error } = await authClient.rpc('review_creator_curation_request', { p_request_id: request.id, p_status: status, p_admin_note: notes[request.id] ?? '' })
    if (error) setMessage(isFrench ? 'La décision éditoriale n’a pas pu être enregistrée.' : 'The editorial decision could not be saved.')
    else { try { await reload(); setMessage(isFrench ? (status === 'approved' ? 'Œuvre ajoutée à la sélection.' : 'Demande refusée avec le retour éditorial.') : (status === 'approved' ? 'Work added to the selection.' : 'Request declined with editorial feedback.')) } catch { setMessage(isFrench ? 'Décision enregistrée, mais la file n’a pas pu être rechargée.' : 'Decision saved, but the queue could not be refreshed.') } }
    setBusy('')
  }
  const unfeature = async (work: WorkRow) => {
    if (!authClient) return
    setBusy(work.id); setMessage('')
    const { error } = await authClient.rpc('set_homepage_featured', { p_work_id: work.id, p_featured: false })
    if (error) setMessage(isFrench ? 'Cette œuvre n’a pas pu être retirée de la sélection.' : 'This work could not be removed from the selection.')
    else { try { await reload(); setMessage(isFrench ? 'Œuvre retirée de la sélection.' : 'Work removed from the selection.') } catch { setMessage(isFrench ? 'Modification enregistrée, mais la liste n’a pas pu être rechargée.' : 'Change saved, but the list could not be refreshed.') } }
    setBusy('')
  }
  return <section className="admin-curation">
    <span className="section-kicker">{isFrench ? 'ÉDITORIAL' : 'EDITORIAL'}</span><h2>{isFrench ? 'Sélection Tchitchavi' : 'Tchitchavi selection'}</h2>
    {message && <p className="auth-message" role="status">{message}</p>}
    {loadFailed && !loading && <button className="button-outline" onClick={() => { setLoading(true); setMessage(''); void reload().catch(() => undefined).finally(() => setLoading(false)) }}>{isFrench ? 'Réessayer' : 'Try again'}</button>}
    {loading ? <p className="account-intro" aria-live="polite">{isFrench ? 'Chargement de la sélection…' : 'Loading the selection…'}</p> : <>
      <h3>{isFrench ? 'Demandes à examiner' : 'Requests to review'}</h3>
      {queue.length ? <ul className="admin-curation-list">{queue.map((request) => <li key={request.id}><strong>{workMap[request.work_id]?.title ?? (isFrench ? 'Œuvre indisponible' : 'Work unavailable')}</strong><span>{isFrench ? 'Par' : 'By'} {workMap[request.work_id]?.creator_name ?? (isFrench ? 'Créateur' : 'Creator')}</span><label>{isFrench ? 'Retour pour le créateur' : 'Feedback for the creator'}<textarea maxLength={1000} rows={2} value={notes[request.id] ?? ''} onChange={(event) => setNotes((current) => ({ ...current, [request.id]: event.target.value }))} /></label><div><button className="button-outline" onClick={() => void decide(request, 'rejected')} disabled={busy === request.id}>{isFrench ? 'Refuser' : 'Decline'}</button><button className="button-primary" onClick={() => void decide(request, 'approved')} disabled={busy === request.id}>{isFrench ? 'Approuver la sélection' : 'Approve for selection'}</button></div></li>)}</ul> : <p>{isFrench ? 'Aucune demande en attente.' : 'No requests awaiting review.'}</p>}
      <h3>{isFrench ? 'Œuvres actuellement mises en avant' : 'Currently featured works'}</h3>
      {featured.length ? <ul className="admin-featured-list">{featured.map((work) => <li key={work.id}><span><strong>{work.title}</strong><small>{work.creator_name}</small></span><button className="button-outline" onClick={() => void unfeature(work)} disabled={busy === work.id}>{isFrench ? 'Retirer' : 'Remove'}</button></li>)}</ul> : <p>{isFrench ? 'Aucune œuvre dans la sélection pour le moment.' : 'No works are featured yet.'}</p>}
    </>}
  </section>
}
