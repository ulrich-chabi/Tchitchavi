import { useEffect, useState } from 'react'
import { fetchMyWithdrawals, requestCreatorWithdrawal, type CreatorAccount, type CreatorDashboardMetrics, type CreatorWithdrawal } from '../lib/creator'

type Props = { creator: CreatorAccount; metrics: CreatorDashboardMetrics | null; onRequested: () => Promise<void>; language: 'fr' | 'en' }

export function CreatorWithdrawals({ creator, metrics, onRequested, language }: Props) {
  const en = language === 'en'
  const locale = en ? 'en-US' : 'fr-FR'
  const money = (amount: number, currency: string) => new Intl.NumberFormat(locale, { style: 'currency', currency }).format(Number(amount))
  const [items, setItems] = useState<CreatorWithdrawal[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [currency, setCurrency] = useState('XOF')
  const [amount, setAmount] = useState('')
  const [payoutMethod, setPayoutMethod] = useState<'mobile_money' | 'bank_transfer'>('mobile_money')
  const [recipientName, setRecipientName] = useState('')
  const [accountIdentifier, setAccountIdentifier] = useState('')
  const [country, setCountry] = useState(creator.country)
  const [bankName, setBankName] = useState('')

  const refresh = async () => setItems(await fetchMyWithdrawals(creator.id))
  useEffect(() => {
    let current = true
    void fetchMyWithdrawals(creator.id).then((data) => { if (current) setItems(data) })
      .catch(() => { if (current) setError(en ? 'Withdrawal history is unavailable.' : 'L’historique des retraits est indisponible.') })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [creator.id, en])

  const wallet = metrics?.wallets.find((item) => item.currency === currency)
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      await requestCreatorWithdrawal({ amount: Number(amount), currency, payoutMethod, recipientName, accountIdentifier, country, bankName })
      setAmount(''); setMessage(en ? 'Request saved. Admin review is required before the manual payout.' : 'Demande enregistrée. Elle sera examinée par l’administration avant le versement manuel.')
      await Promise.all([refresh(), onRequested()])
    } catch {
      setError(en ? 'Could not submit the request. Check your available balance and payout details, then try again.' : 'La demande n’a pas abouti. Vérifiez le solde disponible et les informations de versement, puis réessayez.')
    } finally { setBusy(false) }
  }

  const status = en ? { pending: 'Pending', approved: 'Approved · payout to be made', paid: 'Paid', rejected: 'Rejected · balance returned' } : { pending: 'En attente', approved: 'Approuvée · versement à effectuer', paid: 'Versée', rejected: 'Refusée · solde restitué' }
  return <section className="withdrawals-panel">
    <h3>{en ? 'Payouts' : 'Retraits'}</h3>
    <p className="account-intro">{en ? 'Pending funds must be approved by an admin before they become available. Payouts are handled manually; no automatic transfer is made.' : 'Les fonds en attente doivent être validés par l’administration avant d’être disponibles. Le versement est manuel; aucun transfert automatique n’est effectué.'}</p>
    <form className="auth-form" onSubmit={(event) => void submit(event)}>
      <div className="creator-form-row">
        <label>{en ? 'Currency' : 'Devise'}<select value={currency} onChange={(event) => setCurrency(event.target.value)}>{metrics?.wallets.map((item) => <option key={item.currency} value={item.currency}>{item.currency}</option>)}{!metrics?.wallets.some((item) => item.currency === 'XOF') && <option value="XOF">XOF</option>}</select></label>
        <label>{en ? 'Amount' : 'Montant'}<input required type="number" min={currency === 'EUR' || currency === 'USD' ? '10' : '1000'} step={currency === 'EUR' || currency === 'USD' ? '0.01' : '1'} value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
      </div>
      <small>{en ? 'Available:' : 'Disponible :'} {money(wallet?.available_balance ?? 0, currency)}. {en ? 'Prototype minimum: 1,000 local units or 10 EUR/USD.' : 'Minimum prototype : 1 000 unités locales ou 10 EUR/USD.'}</small>
      <label>{en ? 'Payout method' : 'Mode de versement'}<select value={payoutMethod} onChange={(event) => setPayoutMethod(event.target.value as typeof payoutMethod)}><option value="mobile_money">{en ? 'Mobile Money (MTN MoMo, Moov Money, Celtiis Cash, Wave, Orange Money)' : 'Mobile Money (MTN MoMo, Moov Money, Celtiis Cash, Wave, Orange Money)'}</option><option value="bank_transfer">{en ? 'Bank transfer' : 'Virement bancaire'}</option></select></label>
      <label>{en ? 'Recipient name' : 'Nom du bénéficiaire'}<input required maxLength={100} value={recipientName} onChange={(event) => setRecipientName(event.target.value)} autoComplete="name" /></label>
      <label>{payoutMethod === 'mobile_money' ? (en ? 'Mobile Money number (include operator)' : 'Numéro Mobile Money (préciser l’opérateur : MTN, Moov, Celtiis, Wave…)') : (en ? 'Bank account / IBAN' : 'Compte bancaire / IBAN')}<input required minLength={4} maxLength={100} value={accountIdentifier} onChange={(event) => setAccountIdentifier(event.target.value)} autoComplete="off" placeholder={payoutMethod === 'mobile_money' ? (en ? 'e.g. +229 01 XX XX XX XX (MTN MoMo)' : 'Ex. +229 01 XX XX XX XX (MTN MoMo)') : ''} /></label>
      {payoutMethod === 'bank_transfer' && <label>{en ? 'Bank name' : 'Nom de la banque'}<input required maxLength={100} value={bankName} onChange={(event) => setBankName(event.target.value)} /></label>}
      <label>{en ? 'Account country' : 'Pays du compte'}<input required maxLength={80} value={country} onChange={(event) => setCountry(event.target.value)} /></label>
      <small>{en ? 'This information is private and visible only to you and the admin team.' : 'Ces informations sont privées et visibles uniquement par vous et l’administration.'}</small>
      <button className="button-primary" type="submit" disabled={busy || !Number(amount) || Number(amount) > Number(wallet?.available_balance ?? 0)}>{busy ? (en ? 'Sending…' : 'Envoi…') : (en ? 'Request payout' : 'Demander un retrait')} <span aria-hidden="true">→</span></button>
    </form>
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
    <h4>{en ? 'History' : 'Historique'}</h4>
    {loading ? <p className="account-intro" aria-live="polite">{en ? 'Loading…' : 'Chargement…'}</p> : items.length ? <ul className="withdrawal-history">{items.map((item) => <li key={item.id}>
      <div><strong>{money(item.amount, item.currency)}</strong><span>{status[item.status]}</span></div>
      <small>{new Date(item.created_at).toLocaleDateString(locale)} · {item.payout_method === 'mobile_money' ? 'Mobile Money' : (en ? 'Bank transfer' : 'Virement bancaire')}</small>
      {item.review_note && <small>{en ? 'Note:' : 'Note :'} {item.review_note}</small>}{item.payout_reference && <small>{en ? 'Payout reference:' : 'Référence de versement :'} {item.payout_reference}</small>}
    </li>)}</ul> : <p className="auth-notice">{en ? 'No withdrawal requests yet.' : 'Aucune demande de retrait.'}</p>}
  </section>
}
