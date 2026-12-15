import { useCallback, useEffect, useState } from 'react'
import { authClient } from '../lib/auth'

type WorkRow = { id: string; title: string; creator_name: string; country: string; pass_eligible: boolean }

export function AdminPassCatalog({ language = 'fr' }: { language?: 'fr' | 'en' }) {
  const isFrench = language === 'fr'
  const [works, setWorks] = useState<WorkRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadPassCatalog = useCallback(async () => {
    if (!authClient) throw new Error('Supabase indisponible')
    const { data, error: queryError } = await authClient.from('works')
      .select('id,title,creator_name,country,pass_eligible').eq('status', 'published').eq('is_demo', false)
      .order('published_at', { ascending: false }).limit(100)
    if (queryError) throw queryError
    return (data ?? []) as WorkRow[]
  }, [])

  useEffect(() => {
    let current = true
    void loadPassCatalog().then((items) => { if (current) setWorks(items) })
      .catch(() => { if (current) setError(isFrench ? 'Le catalogue Pass est indisponible.' : 'The Pass catalog is unavailable.') })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [loadPassCatalog, isFrench])

  const toggle = async (work: WorkRow) => {
    setBusyId(work.id); setError(''); setMessage('')
    try {
      if (!authClient) throw new Error('Supabase indisponible')
      const { error: updateError } = await authClient.from('works').update({ pass_eligible: !work.pass_eligible }).eq('id', work.id)
      if (updateError) throw updateError
      setWorks((current) => current.map((item) => item.id === work.id ? { ...item, pass_eligible: !work.pass_eligible } : item))
      setMessage(isFrench ? `${work.title} ${work.pass_eligible ? 'retirée du' : 'ajoutée au'} catalogue Pass.` : `${work.title} ${work.pass_eligible ? 'removed from' : 'added to'} the Pass catalog.`)
    } catch { setError(isFrench ? 'Cette modification nécessite le rôle administrateur et la migration Pass.' : 'This change requires admin access and the Pass migration.') }
    finally { setBusyId('') }
  }

  return <section className="admin-pass-catalog">
    <h2>{isFrench ? 'Catalogue Pass' : 'Pass catalog'}</h2><p className="account-intro">{isFrench ? 'Seules les œuvres publiées choisies ici sont accessibles avec un Pass actif. Le Pass reste distinct des achats à vie.' : 'Only published works selected here are available with an active Pass. Pass access remains separate from lifetime purchases.'}</p>
    {loading ? <p aria-live="polite">{isFrench ? 'Chargement du catalogue…' : 'Loading catalog…'}</p> : works.length ? <ul>{works.map((work) => <li key={work.id}><div><strong>{work.title}</strong><span>{work.creator_name} · {work.country}</span></div><button className={work.pass_eligible ? 'report-open' : 'button-outline'} disabled={busyId === work.id} onClick={() => void toggle(work)}>{busyId === work.id ? (isFrench ? 'Mise à jour…' : 'Updating…') : work.pass_eligible ? (isFrench ? 'Retirer du Pass' : 'Remove from Pass') : (isFrench ? 'Inclure dans le Pass' : 'Add to Pass')}</button></li>)}</ul> : <p className="auth-notice">{isFrench ? 'Aucune œuvre publiée pour le moment.' : 'No published works yet.'}</p>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
  </section>
}
