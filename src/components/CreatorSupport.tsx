import { useEffect, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { ArrowRight, Heart } from 'lucide-react'
import { authClient } from '../lib/auth'

type CreatorRow = { id: string; display_name: string }
const currencies = ['XOF', 'NGN', 'KES', 'EUR', 'USD']

export function CreatorSupport({ creatorName, user, onSignIn }: { creatorName: string; user: User | null; onSignIn: () => void }) {
  const [creator, setCreator] = useState<CreatorRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [lookupFailed, setLookupFailed] = useState(false)
  const [reload, setReload] = useState(0)
  const [currency, setCurrency] = useState('XOF')
  const [amount, setAmount] = useState('500')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!authClient) return
    let cancelled = false
    const load = async () => {
      const client = authClient
      if (!client) return
      const { data, error } = await client.from('creators')
        .select('id,display_name').eq('display_name', creatorName).eq('status', 'published').eq('is_demo', false).limit(1).maybeSingle()
      if (cancelled) return
      if (error) setLookupFailed(true)
      else setCreator(data as CreatorRow | null)
      setLoading(false)
    }
    void load()
    return () => { cancelled = true }
  }, [creatorName, reload])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) { onSignIn(); return }
    if (!creator || !authClient) return
    setBusy(true); setMessage('')
    try {
      const { data, error } = await authClient.functions.invoke('create-tip', {
        body: { creator_id: creator.id, amount: Number(amount), currency },
      })
      if (error) {
        if ('context' in error && error.context instanceof Response) {
          let body: { error?: unknown } | null = null
          try { body = await error.context.clone().json() as { error?: unknown } } catch { /* Use the generic request error. */ }
          if (typeof body?.error === 'string') throw new Error(body.error)
        }
        throw error
      }
      setMessage(data?.simulation_notice ?? 'Soutien simulé enregistré. Aucun paiement réel n’a été effectué.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Le soutien n’a pas abouti. Aucun débit réel n’a été effectué.')
    } finally { setBusy(false) }
  }

  return <section className="creator-support">
    <span className="section-kicker">SOUTENIR LE CRÉATEUR</span>
    <h2>Un coup de pouce pour la suite</h2>
    {loading ? <p className="account-intro" aria-live="polite">Chargement des options…</p>
      : lookupFailed ? <div className="auth-error" role="alert">Le soutien n’a pas pu être chargé. <button className="filter-reset" onClick={() => { setLoading(true); setLookupFailed(false); setReload((value) => value + 1) }}>Réessayer</button></div>
        : !creator ? <p className="auth-notice">Le soutien sera disponible lorsque le profil créateur sera publié.</p>
          : <form className="creator-support-form" onSubmit={(event) => void submit(event)}>
              <label htmlFor="support-currency">Devise<select id="support-currency" value={currency} onChange={(event) => setCurrency(event.target.value)}>{currencies.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label htmlFor="support-amount">Montant<input id="support-amount" required type="number" min={currency === 'XOF' || currency === 'NGN' || currency === 'KES' ? 100 : 1} max={100000000} step={1} value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
              {user ? <button className="button-primary" type="submit" disabled={busy}>{busy ? 'Simulation…' : 'Envoyer un soutien simulé'} <Heart size={15} /></button> : <button className="button-outline" type="button" onClick={onSignIn}>Se connecter pour soutenir {creator.display_name} <ArrowRight size={14} /></button>}
              <p>Aucun débit réel. Le montant est enregistré en démonstration et le revenu créateur reste en attente après la commission configurée.</p>
            </form>}
    {message && <p className="auth-message" role="status">{message}</p>}
  </section>
}
