import { useEffect, useState } from 'react'
import { authClient } from '../lib/auth'

type Setting = { currency: string; credit_amount: number }
type Language = 'fr' | 'en'
const currencies = ['XOF', 'NGN', 'KES', 'EUR', 'USD']

export function AdminReferralSettings({ language = 'fr' }: { language?: Language }) {
  const isFrench = language === 'fr'
  const [settings, setSettings] = useState<Setting[]>([])
  const [values, setValues] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const reload = async () => {
    if (!authClient) return
    const { data, error: queryError } = await authClient.from('reader_referral_credit_settings').select('currency,credit_amount').order('currency')
    if (queryError) throw queryError
    const rows = (data ?? []) as Setting[]
    setSettings(rows)
    setValues(Object.fromEntries(rows.map((row) => [row.currency, String(row.credit_amount)])))
  }
  useEffect(() => {
    let active = true
    void Promise.resolve().then(async () => {
      try { await reload() } catch { if (active) setError(isFrench ? 'Les montants de parrainage n’ont pas pu être chargés.' : 'Referral amounts could not be loaded.') }
    })
    return () => { active = false }
  }, [isFrench])
  const save = async (currency: string) => {
    if (!authClient) return
    const rawAmount = values[currency]
    const amount = Number(rawAmount)
    if (!rawAmount?.trim() || !Number.isInteger(amount) || amount < 0 || amount > 1000000) { setError(isFrench ? 'Entrez un montant entier entre 0 et 1 000 000.' : 'Enter a whole amount between 0 and 1,000,000.'); return }
    setBusy(currency); setError(''); setMessage('')
    const { error: rpcError } = await authClient.rpc('admin_set_reader_referral_credit', { p_currency: currency, p_amount: amount })
    if (rpcError) setError(isFrench ? 'Le montant n’a pas été enregistré. Vérifiez le rôle admin et réessayez.' : 'The amount was not saved. Check the admin role and try again.')
    else { setMessage(isFrench ? `${currency} enregistré. Les parrainages en attente de configuration ont été traités.` : `${currency} saved. Eligible referrals awaiting configuration have been credited.`); try { await reload() } catch { setMessage(isFrench ? 'Montant enregistré; la liste devra être rechargée.' : 'Amount saved; the list could not be refreshed.') } }
    setBusy('')
  }
  return <section className="admin-curation admin-referral-settings">
    <span className="section-kicker">{isFrench ? 'PARRAINAGE' : 'REFERRALS'}</span><h2>{isFrench ? 'Crédits par devise' : 'Credits by currency'}</h2>
    <p>{isFrench ? 'Les montants sont à 0 au départ. Un changement positif accorde aussi les crédits des parrainages qualifiés dans cette devise qui attendaient la configuration.' : 'Amounts start at 0. Setting a positive amount also credits eligible referrals in that currency that were waiting for configuration.'}</p>
    {error && <p className="auth-error" role="alert">{error}</p>}{message && <p className="auth-message" role="status">{message}</p>}
    <ul className="admin-referral-settings-list">{currencies.map((currency) => {
      const current = settings.find((setting) => setting.currency === currency)
      return <li key={currency}><label>{currency}<input aria-label={isFrench ? `Crédit de parrainage en ${currency}` : `Referral credit in ${currency}`} type="number" min={0} max={1000000} step={1} value={values[currency] ?? ''} onChange={(event) => setValues((previous) => ({ ...previous, [currency]: event.target.value }))} /></label><span>{current ? (isFrench ? `${current.credit_amount} actuellement` : `${current.credit_amount} current`) : (isFrench ? 'Chargement…' : 'Loading…')}</span><button className="button-outline" disabled={busy === currency || values[currency] === undefined} onClick={() => void save(currency)}>{busy === currency ? (isFrench ? 'Enregistrement…' : 'Saving…') : (isFrench ? 'Enregistrer' : 'Save')}</button></li>
    })}</ul>
  </section>
}
