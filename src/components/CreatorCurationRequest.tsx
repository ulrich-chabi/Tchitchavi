import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { authClient } from '../lib/auth'
import type { CreatorWorkSummary } from '../lib/creator'

type CurationRequest = { id: string; work_id: string; status: 'pending' | 'approved' | 'rejected'; admin_note: string; created_at: string }
export function CreatorCurationRequest({ creatorId, userId, works, language }: { creatorId: string; userId: string; works: CreatorWorkSummary[]; language: 'fr' | 'en' }) {
  const en = language === 'en'
  const [requests, setRequests] = useState<CurationRequest[]>([])
  const [workId, setWorkId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const available = works.filter((work) => work.status === 'published' && !work.is_homepage_featured)
  const load = useCallback(async () => {
    if (!authClient) return
    const { data, error: queryError } = await authClient.from('creator_curation_requests')
      .select('id,work_id,status,admin_note,created_at').eq('creator_id', creatorId).order('created_at', { ascending: false }).limit(30)
    if (queryError) throw queryError
    setRequests((data ?? []) as CurationRequest[])
  }, [creatorId])
  useEffect(() => {
    let current = true
    if (!authClient) return
    void (async () => {
      try {
        const { data, error: queryError } = await authClient.from('creator_curation_requests')
          .select('id,work_id,status,admin_note,created_at').eq('creator_id', creatorId).order('created_at', { ascending: false }).limit(30)
        if (queryError) throw queryError
        if (current) setRequests((data ?? []) as CurationRequest[])
      } catch { if (current) setError(en ? 'Selection requests are unavailable.' : 'Les demandes de sélection sont indisponibles.') }
    })()
    return () => { current = false }
  }, [creatorId, en])
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!authClient || !workId) return
    setBusy(true); setError('')
    const { error: insertError } = await authClient.from('creator_curation_requests').insert({ creator_id: creatorId, work_id: workId, requester_id: userId, status: 'pending', is_demo: false })
    if (insertError) setError(insertError.code === '23505' ? (en ? 'A request is already pending for this story.' : 'Une demande est déjà en cours pour cette œuvre.') : (en ? 'Could not send the request. It must be for a published story on your profile.' : 'La demande n’a pas pu être envoyée. Elle doit concerner une œuvre publiée de votre profil.'))
    else {
      setWorkId('')
      try { await load() } catch { setError(en ? 'Request sent, but its status could not be refreshed.' : 'Demande envoyée, mais son état n’a pas pu être rechargé.') }
    }
    setBusy(false)
  }
  return <section className="creator-curation-request">
    <span className="section-kicker">{en ? 'EDITORIAL' : 'ÉDITORIAL'}</span><h3>{en ? 'Request Afrocomics Selection' : 'Demander la Sélection Afrocomics'}</h3>
    <p>{en ? 'Submit a published story for editorial review. The team makes the selection decision, and a selected story may be removed later.' : 'Proposez une œuvre publiée à l’équipe éditoriale. La sélection est décidée par l’administration et peut être retirée ultérieurement.'}</p>
    <form onSubmit={(event) => void submit(event)}><label htmlFor="curation-work">{en ? 'Story to submit' : 'Œuvre à proposer'}<select id="curation-work" required value={workId} onChange={(event) => setWorkId(event.target.value)}><option value="">{en ? 'Choose a published story' : 'Choisir une œuvre publiée'}</option>{available.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}</select></label><button className="button-outline" type="submit" disabled={busy || !workId}>{busy ? (en ? 'Sending…' : 'Envoi…') : (en ? 'Send request' : 'Envoyer la demande')}</button></form>
    {error && <p className="auth-error" role="alert">{error}</p>}
    {requests.length > 0 && <ul className="curation-request-list">{requests.map((request) => <li key={request.id}><strong>{works.find((work) => work.id === request.work_id)?.title ?? (en ? 'Story' : 'Œuvre')}</strong><span>{request.status === 'pending' ? (en ? 'Pending' : 'En attente') : request.status === 'approved' ? (works.find((work) => work.id === request.work_id)?.is_homepage_featured ? (en ? 'Approved · featured in the selection' : 'Acceptée · affichée dans la sélection') : (en ? 'Approved · later removed from the selection' : 'Acceptée · œuvre ensuite retirée de la sélection')) : (en ? 'Not selected' : 'Non retenue')}</span>{request.admin_note && <small>{en ? 'Editorial feedback:' : 'Retour éditorial :'} {request.admin_note}</small>}</li>)}</ul>}
  </section>
}
