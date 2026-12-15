import { useCallback, useEffect, useState } from 'react'
import { authClient } from '../lib/auth'

type Subscription = { id: string; currency: string; amount: number; period_end: string; status: string }
const currencies = ['XOF', 'NGN', 'KES', 'EUR', 'USD']
const passKey = (currency: string) => `pass_monthly_price_${currency}`

export function ReadingPass({ userId, language }: { userId: string; language: 'fr' | 'en' }) {
  const en = language === 'en'
  const [currency, setCurrency] = useState('XOF')
  const [prices, setPrices] = useState<Record<string, number>>({})
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadPassData = useCallback(async () => {
    if (!authClient) throw new Error('Supabase indisponible')
    const [priceResult, subscriptionResult] = await Promise.all([
      authClient.from('platform_settings').select('setting_key,setting_value').in('setting_key', currencies.map(passKey)),
      authClient.from('pass_subscriptions').select('id,currency,amount,period_end,status').eq('user_id', userId).eq('status', 'active').gt('period_end', new Date().toISOString()).order('period_end', { ascending: false }).limit(1).maybeSingle(),
    ])
    if (priceResult.error || subscriptionResult.error) throw priceResult.error ?? subscriptionResult.error
    const nextPrices = Object.fromEntries((priceResult.data ?? []).flatMap((row) => {
      const value = typeof row.setting_value === 'number' ? row.setting_value : Number(row.setting_value)
      return Number.isFinite(value) ? [[row.setting_key.replace('pass_monthly_price_', ''), value]] : []
    }))
    return { nextPrices, nextSubscription: subscriptionResult.data as Subscription | null }
  }, [userId])

  const refresh = useCallback(async () => {
    const { nextPrices, nextSubscription } = await loadPassData()
    setPrices(nextPrices)
    setSubscription(nextSubscription)
  }, [loadPassData])

  useEffect(() => {
    let current = true
    void loadPassData().then(({ nextPrices, nextSubscription }) => {
      if (!current) return
      setPrices(nextPrices)
      setSubscription(nextSubscription)
    }).catch(() => { if (current) setError(en ? 'Pass status is unavailable.' : 'Le statut du Pass est indisponible.') })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [loadPassData, en])

  const activate = async () => {
    setBusy(true); setError(''); setMessage('')
    try {
      if (!authClient) throw new Error('Supabase indisponible')
      const { data, error: invokeError } = await authClient.functions.invoke('create-pass-subscription', { body: { currency } })
      if (invokeError || !data || data.status !== 'active') throw invokeError ?? new Error('Réponse invalide')
      await refresh()
      setMessage(data.already_active ? (en ? 'Your Pass is already active.' : 'Votre Pass est déjà actif.') : (en ? 'Demo Pass activated for 30 days. No real charge was made.' : 'Pass de démonstration activé pour 30 jours. Aucun débit réel n’a été effectué.'))
    } catch { setError(en ? 'Could not activate the simulated Pass. Check the demo purchase settings.' : 'Le Pass simulé n’a pas pu être activé. Vérifiez la configuration des achats de démonstration.') }
    finally { setBusy(false) }
  }

  const amount = prices[currency]
  return <section className="reading-pass-panel">
    <span className="section-kicker">{en ? 'READING PASS · OPTIONAL' : 'PASS LECTURE · OPTIONNEL'}</span><h2>{en ? 'A rotating catalogue alongside your purchases' : 'Un catalogue tournant, en complément de vos achats'}</h2>
    <p className="account-intro">{en ? 'Pass access lasts 30 days with no automatic renewal. Pass stories remain available while your subscription is active; lifetime purchases remain yours. In this prototype, activation is simulated and no charge is made.' : 'L’accès Pass dure 30 jours sans renouvellement automatique. Les œuvres marquées Pass restent accessibles pendant l’abonnement actif; vos achats à vie restent à vous. En mode prototype, l’activation est simulée et aucun débit n’est fait.'}</p>
    {loading ? <p className="account-intro" aria-live="polite">{en ? 'Checking your Pass…' : 'Vérification du Pass…'}</p> : subscription ? <div className="auth-notice"><strong>{en ? 'Pass active' : 'Pass actif'} · {subscription.currency} {subscription.amount}</strong><br />{en ? 'Valid until' : 'Valable jusqu’au'} {new Date(subscription.period_end).toLocaleDateString(en ? 'en-GB' : 'fr-FR')}.</div> : <div className="pass-action-row">
      <label>{en ? 'Currency' : 'Devise'}<select value={currency} onChange={(event) => setCurrency(event.target.value)}>{currencies.map((item) => <option key={item}>{item}</option>)}</select></label>
      <strong>{amount !== undefined ? new Intl.NumberFormat(en ? 'en-US' : 'fr-FR', { style: 'currency', currency }).format(amount) : (en ? 'Price unavailable' : 'Tarif indisponible')} · {en ? '30 days' : '30 jours'}</strong>
      <button className="button-primary" disabled={busy || amount === undefined} onClick={() => void activate()}>{busy ? (en ? 'Activating…' : 'Activation…') : (en ? 'Activate simulated Pass' : 'Activer le Pass simulé')}</button>
    </div>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
  </section>
}
