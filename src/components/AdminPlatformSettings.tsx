import { useCallback, useEffect, useState } from 'react'
import { authClient } from '../lib/auth'

const labels: Record<string, string> = {
  commission_rate_percent: 'Commission sur les ventes (%)',
  withdrawal_minimum_XOF: 'Seuil de retrait XOF', withdrawal_minimum_NGN: 'Seuil de retrait NGN',
  withdrawal_minimum_KES: 'Seuil de retrait KES', withdrawal_minimum_EUR: 'Seuil de retrait EUR',
  withdrawal_minimum_USD: 'Seuil de retrait USD',
}
const currencies: Record<string, string> = { withdrawal_minimum_XOF: 'XOF', withdrawal_minimum_NGN: 'NGN', withdrawal_minimum_KES: 'KES', withdrawal_minimum_EUR: 'EUR', withdrawal_minimum_USD: 'USD' }

export function AdminPlatformSettings() {
  const [values, setValues] = useState<Record<string, number>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const refresh = useCallback(async () => {
    if (!authClient) throw new Error('Supabase indisponible')
    const { data, error: queryError } = await authClient.from('platform_settings').select('setting_key,setting_value').in('setting_key', Object.keys(labels))
    if (queryError) throw queryError
    const next = Object.fromEntries((data ?? []).flatMap((row) => {
      const value = typeof row.setting_value === 'number' ? row.setting_value : Number(row.setting_value)
      return Number.isFinite(value) ? [[row.setting_key, value]] : []
    }))
    setValues(next); setDrafts(Object.fromEntries(Object.entries(next).map(([key, value]) => [key, String(value)])))
  }, [])

  useEffect(() => {
    let current = true
    void refresh().catch(() => { if (current) setError('Les réglages ne peuvent pas être chargés.') })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [refresh])

  const save = async (key: string) => {
    const value = Number(drafts[key])
    const min = key === 'commission_rate_percent' ? 0 : currencies[key] === 'EUR' || currencies[key] === 'USD' ? 1 : 1
    const max = key === 'commission_rate_percent' ? 100 : 100000000
    if (!Number.isFinite(value) || value < min || value > max || (['XOF', 'NGN', 'KES'].some((currency) => key === `withdrawal_minimum_${currency}`) && !Number.isInteger(value))) {
      setError('Entrez une valeur dans la plage autorisée. Les devises locales utilisent un montant entier.'); return
    }
    setBusy(key); setError(''); setMessage('')
    try {
      if (!authClient) throw new Error('Supabase indisponible')
      const { error: rpcError } = await authClient.rpc('admin_update_platform_setting', { p_key: key, p_value: value })
      if (rpcError) throw rpcError
      setValues((current) => ({ ...current, [key]: value }))
      setMessage('Réglage enregistré et journalisé. Les nouveaux achats utiliseront la commission mise à jour.')
    } catch { setError('Ce réglage n’a pas pu être enregistré. Vérifiez le rôle administrateur et les migrations.') }
    finally { setBusy('') }
  }

  return <section className="admin-platform-settings">
    <span className="section-kicker">ADMINISTRATION</span><h2>Réglages de la plateforme</h2>
    <p className="account-intro">Ces valeurs s’appliquent aux nouvelles opérations. Le taux de démonstration initial est de 25 %; validez tout changement avant une activité commerciale.</p>
    {loading ? <p className="account-intro" aria-live="polite">Chargement des réglages…</p> : <div className="admin-setting-list">{Object.entries(labels).map(([key, label]) => <form key={key} onSubmit={(event) => { event.preventDefault(); void save(key) }}>
      <label>{label}<input required type="number" min={key === 'commission_rate_percent' ? 0 : 1} max={key === 'commission_rate_percent' ? 100 : 100000000} step={key === 'commission_rate_percent' || currencies[key] === 'EUR' || currencies[key] === 'USD' ? '0.01' : '1'} value={drafts[key] ?? ''} onChange={(event) => setDrafts((current) => ({ ...current, [key]: event.target.value }))} /></label>
      <button className="button-outline" type="submit" disabled={busy !== '' || Number(drafts[key]) === values[key]}>{busy === key ? 'Enregistrement…' : 'Enregistrer'}</button>
    </form>)}</div>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error} <button className="filter-reset" onClick={() => { setError(''); setLoading(true); void refresh().catch(() => setError('Les réglages ne peuvent pas être chargés.')).finally(() => setLoading(false)) }}>Recharger</button></p>}
  </section>
}
