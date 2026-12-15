import { useCallback, useEffect, useState } from 'react'
import { authClient } from '../lib/auth'

const labels: Record<string, string> = {
  commission_rate_percent: 'Commission sur les ventes (%)',
  withdrawal_minimum_XOF: 'Seuil de retrait XOF', withdrawal_minimum_NGN: 'Seuil de retrait NGN',
  withdrawal_minimum_KES: 'Seuil de retrait KES', withdrawal_minimum_EUR: 'Seuil de retrait EUR',
  withdrawal_minimum_USD: 'Seuil de retrait USD',
  pass_monthly_price_XOF: 'Pass · 30 jours · XOF', pass_monthly_price_NGN: 'Pass · 30 jours · NGN',
  pass_monthly_price_KES: 'Pass · 30 jours · KES', pass_monthly_price_EUR: 'Pass · 30 jours · EUR',
  pass_monthly_price_USD: 'Pass · 30 jours · USD',
}
const labelsEn: Record<string, string> = {
  commission_rate_percent: 'Sales commission (%)',
  withdrawal_minimum_XOF: 'Withdrawal minimum · XOF', withdrawal_minimum_NGN: 'Withdrawal minimum · NGN',
  withdrawal_minimum_KES: 'Withdrawal minimum · KES', withdrawal_minimum_EUR: 'Withdrawal minimum · EUR',
  withdrawal_minimum_USD: 'Withdrawal minimum · USD',
  pass_monthly_price_XOF: 'Reading Pass · 30 days · XOF', pass_monthly_price_NGN: 'Reading Pass · 30 days · NGN',
  pass_monthly_price_KES: 'Reading Pass · 30 days · KES', pass_monthly_price_EUR: 'Reading Pass · 30 days · EUR',
  pass_monthly_price_USD: 'Reading Pass · 30 days · USD',
}
const currencies: Record<string, string> = Object.fromEntries(['XOF', 'NGN', 'KES', 'EUR', 'USD'].flatMap((currency) => [
  [`withdrawal_minimum_${currency}`, currency], [`pass_monthly_price_${currency}`, currency],
]))

export function AdminPlatformSettings({ language = 'fr' }: { language?: 'fr' | 'en' }) {
  const isFrench = language === 'fr'
  const [values, setValues] = useState<Record<string, number>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadSettings = useCallback(async () => {
    if (!authClient) throw new Error('Supabase indisponible')
    const { data, error: queryError } = await authClient.from('platform_settings').select('setting_key,setting_value').in('setting_key', Object.keys(labels))
    if (queryError) throw queryError
    return Object.fromEntries((data ?? []).flatMap((row) => {
      const value = typeof row.setting_value === 'number' ? row.setting_value : Number(row.setting_value)
      return Number.isFinite(value) ? [[row.setting_key, value]] : []
    }))
  }, [])

  const refresh = useCallback(async () => {
    const next = await loadSettings()
    setValues(next)
    setDrafts(Object.fromEntries(Object.entries(next).map(([key, value]) => [key, String(value)])))
  }, [loadSettings])

  useEffect(() => {
    let current = true
    void loadSettings().then((next) => {
      if (!current) return
      setValues(next)
      setDrafts(Object.fromEntries(Object.entries(next).map(([key, value]) => [key, String(value)])))
    }).catch(() => { if (current) setError(isFrench ? 'Les réglages ne peuvent pas être chargés.' : 'Settings could not be loaded.') })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [loadSettings, isFrench])

  const save = async (key: string) => {
    const value = Number(drafts[key])
    const min = key === 'commission_rate_percent' ? 0 : currencies[key] === 'EUR' || currencies[key] === 'USD' ? 1 : 1
    const max = key === 'commission_rate_percent' ? 100 : 100000000
    if (!Number.isFinite(value) || value < min || value > max || (['XOF', 'NGN', 'KES'].some((currency) => key === `withdrawal_minimum_${currency}`) && !Number.isInteger(value))) {
      setError(isFrench ? 'Entrez une valeur dans la plage autorisée. Les devises locales utilisent un montant entier.' : 'Enter a value within the allowed range. Local currencies use whole amounts.'); return
    }
    setBusy(key); setError(''); setMessage('')
    try {
      if (!authClient) throw new Error('Supabase indisponible')
      const { error: rpcError } = await authClient.rpc('admin_update_platform_setting', { p_key: key, p_value: value })
      if (rpcError) throw rpcError
      setValues((current) => ({ ...current, [key]: value }))
      setMessage(isFrench ? 'Réglage enregistré et journalisé. Les nouvelles opérations utiliseront la valeur mise à jour.' : 'Setting saved and logged. New transactions will use the updated value.')
    } catch { setError(isFrench ? 'Ce réglage n’a pas pu être enregistré. Vérifiez le rôle administrateur et les migrations.' : 'This setting could not be saved. Check admin access and database migrations.') }
    finally { setBusy('') }
  }

  return <section className="admin-platform-settings">
    <span className="section-kicker">{isFrench ? 'ADMINISTRATION' : 'ADMINISTRATION'}</span><h2>{isFrench ? 'Réglages de la plateforme' : 'Platform settings'}</h2>
    <p className="account-intro">{isFrench ? 'Ces valeurs s’appliquent aux nouvelles opérations. Le taux initial de démonstration est de 25 %; validez tout changement avant une activité commerciale.' : 'These values apply to new transactions. The initial demo commission is 25%; review any changes before commercial use.'}</p>
    {loading ? <p className="account-intro" aria-live="polite">{isFrench ? 'Chargement des réglages…' : 'Loading settings…'}</p> : <div className="admin-setting-list">{Object.entries(labels).map(([key, label]) => <form key={key} onSubmit={(event) => { event.preventDefault(); void save(key) }}>
      <label>{isFrench ? label : labelsEn[key]}<input required type="number" min={key === 'commission_rate_percent' ? 0 : 1} max={key === 'commission_rate_percent' ? 100 : 100000000} step={key === 'commission_rate_percent' || currencies[key] === 'EUR' || currencies[key] === 'USD' ? '0.01' : '1'} value={drafts[key] ?? ''} onChange={(event) => setDrafts((current) => ({ ...current, [key]: event.target.value }))} /></label>
      <button className="button-outline" type="submit" disabled={busy !== '' || Number(drafts[key]) === values[key]}>{busy === key ? (isFrench ? 'Enregistrement…' : 'Saving…') : (isFrench ? 'Enregistrer' : 'Save')}</button>
    </form>)}</div>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error} <button className="filter-reset" onClick={() => { setError(''); setLoading(true); void refresh().catch(() => setError(isFrench ? 'Les réglages ne peuvent pas être chargés.' : 'Settings could not be loaded.')).finally(() => setLoading(false)) }}>{isFrench ? 'Recharger' : 'Reload'}</button></p>}
  </section>
}
