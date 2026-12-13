import { useCallback, useEffect, useState } from 'react'
import { authClient } from '../lib/auth'

type WorkRow = { id: string; title: string; creator_name: string; country: string; pass_eligible: boolean }

export function AdminPassCatalog() {
  const [works, setWorks] = useState<WorkRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const refresh = useCallback(async () => {
    if (!authClient) throw new Error('Supabase indisponible')
    const { data, error: queryError } = await authClient.from('works')
      .select('id,title,creator_name,country,pass_eligible').eq('status', 'published').eq('is_demo', false)
      .order('published_at', { ascending: false }).limit(100)
    if (queryError) throw queryError
    setWorks((data ?? []) as WorkRow[])
  }, [])

  useEffect(() => {
    let current = true
    void refresh().catch(() => { if (current) setError('Le catalogue Pass est indisponible.') })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [refresh])

  const toggle = async (work: WorkRow) => {
    setBusyId(work.id); setError(''); setMessage('')
    try {
      if (!authClient) throw new Error('Supabase indisponible')
      const { error: updateError } = await authClient.from('works').update({ pass_eligible: !work.pass_eligible }).eq('id', work.id)
      if (updateError) throw updateError
      setWorks((current) => current.map((item) => item.id === work.id ? { ...item, pass_eligible: !work.pass_eligible } : item))
      setMessage(`${work.title} ${work.pass_eligible ? 'retirée du' : 'ajoutée au'} catalogue Pass.`)
    } catch { setError('Cette modification nécessite le rôle administrateur et la migration Pass.') }
    finally { setBusyId('') }
  }

  return <section className="admin-pass-catalog">
    <h2>Catalogue Pass</h2><p className="account-intro">Seules les œuvres publiées choisies ici sont accessibles avec un Pass actif. Le Pass reste distinct des achats à vie.</p>
    {loading ? <p aria-live="polite">Chargement du catalogue…</p> : works.length ? <ul>{works.map((work) => <li key={work.id}><div><strong>{work.title}</strong><span>{work.creator_name} · {work.country}</span></div><button className={work.pass_eligible ? 'report-open' : 'button-outline'} disabled={busyId === work.id} onClick={() => void toggle(work)}>{busyId === work.id ? 'Mise à jour…' : work.pass_eligible ? 'Retirer du Pass' : 'Inclure dans le Pass'}</button></li>)}</ul> : <p className="auth-notice">Aucune œuvre publiée pour le moment.</p>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
  </section>
}
