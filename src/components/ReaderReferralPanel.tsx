import { useCallback, useEffect, useState } from 'react'
import { authClient } from '../lib/auth'

type CreditBalance = { currency: string; available_amount: number }
type ReferralRow = { referrer_id: string; referred_user_id: string; status: 'pending' | 'qualified' | 'rewarded'; purchase_currency: string | null; credit_amount: number; created_at: string }
type CreditSetting = { currency: string; credit_amount: number }

export function ReaderReferralPanel({ userId, language }: { userId: string; language: 'fr' | 'en' }) {
  const en = language === 'en'
  const [code, setCode] = useState('')
  const [balances, setBalances] = useState<CreditBalance[]>([])
  const [creditSettings, setCreditSettings] = useState<CreditSetting[]>([])
  const [referrals, setReferrals] = useState<ReferralRow[]>([])
  const [claimCode, setClaimCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const reload = useCallback(async () => {
    if (!authClient) return
    const [{ data: codeData, error: codeError }, { data: balanceData, error: balanceError }, { data: referralData, error: referralError }, { data: settingData, error: settingError }] = await Promise.all([
      authClient.rpc('get_or_create_reader_referral_code'),
      authClient.from('reader_referral_credit_balances').select('currency,available_amount').eq('user_id', userId).order('currency'),
      authClient.from('reader_referrals').select('referrer_id,referred_user_id,status,purchase_currency,credit_amount,created_at').order('created_at', { ascending: false }).limit(30),
      authClient.from('reader_referral_credit_settings').select('currency,credit_amount').order('currency'),
    ])
    if (codeError) throw codeError
    if (balanceError) throw balanceError
    if (referralError) throw referralError
    if (settingError) throw settingError
    setCode(String(codeData ?? ''))
    setBalances((balanceData ?? []) as CreditBalance[])
    setReferrals((referralData ?? []) as ReferralRow[])
    setCreditSettings((settingData ?? []) as CreditSetting[])
  }, [userId])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(async () => {
      const pendingCode = new URLSearchParams(window.location.search).get('parrain') || (() => { try { return window.localStorage.getItem('tchitchavi.referral-code') ?? '' } catch { return '' } })()
      if (pendingCode && authClient) {
        const { error: claimError } = await authClient.rpc('claim_reader_referral_code', { p_code: pendingCode })
        try { window.localStorage.removeItem('tchitchavi.referral-code') } catch { /* The URL can still contain the code. */ }
        const url = new URL(window.location.href)
        if (url.searchParams.has('parrain')) { url.searchParams.delete('parrain'); window.history.replaceState({}, '', url) }
        if (active) setMessage(claimError ? (en ? 'The referral code was not applied. It must be used before any purchase.' : 'Le code de parrainage n’a pas été appliqué. Il doit être utilisé avant tout premier achat.') : (en ? 'Referral code saved. Credit will be added after your first confirmed purchase.' : 'Code de parrainage enregistré. Le crédit sera attribué après votre premier achat confirmé.'))
      }
      await reload()
    }).catch(() => { if (active) setError(en ? 'Referrals are unavailable. Try again later.' : 'Le parrainage est indisponible. Réessayez plus tard.') })
    return () => { active = false }
  }, [reload, en])

  const claim = async () => {
    if (!authClient || !claimCode.trim()) return
    setBusy(true); setError(''); setMessage('')
    const { error: claimError } = await authClient.rpc('claim_reader_referral_code', { p_code: claimCode.trim().toUpperCase() })
    if (claimError) setError(claimError.message.includes('already') ? (en ? 'A referral code is already linked to this account.' : 'Un code a déjà été associé à ce compte.') : claimError.message.includes('self') ? (en ? 'You cannot use your own code.' : 'Vous ne pouvez pas utiliser votre propre code.') : (en ? 'This code cannot be used. Referrals must happen before your first purchase.' : 'Ce code ne peut pas être utilisé. Le parrainage doit précéder votre premier achat.'))
    else { setClaimCode(''); setMessage(en ? 'Code saved. Credit will be added after your first confirmed purchase.' : 'Code enregistré. Le crédit sera attribué après votre premier achat confirmé.') }
    await reload().catch(() => setError(en ? 'The code was saved, but the information could not be refreshed.' : 'Le code a été enregistré, mais les informations n’ont pas pu être rechargées.'))
    setBusy(false)
  }
  const copyLink = async () => {
    const url = new URL(window.location.href); url.search = ''; url.searchParams.set('parrain', code)
    try { await navigator.clipboard.writeText(url.toString()); setCopied(true); setMessage(en ? 'Referral link copied.' : 'Lien de parrainage copié.') }
    catch { setError(en ? 'Copy is unavailable. Open the link and copy it from your browser bar.' : 'Copie indisponible. Copiez le lien depuis la barre d’adresse après ouverture.') }
  }

  return <section className="reader-referrals">
    <span className="section-kicker">{en ? 'REFERRALS' : 'PARRAINAGE'}</span><h2>{en ? 'Invite a reader' : 'Inviter un lecteur'}</h2>
    <p>{en ? 'Share your code. After a new reader makes their first confirmed purchase, you will each receive credit in that purchase currency. Amounts are set by the admin.' : 'Partagez votre code. Après le premier achat confirmé d’un nouveau lecteur, vous recevrez chacun un crédit dans la devise de cet achat. Les montants sont réglés par l’administration.'}</p>
    {code && <div className="reader-referral-share"><strong>{code}</strong><button className="button-outline" onClick={() => void copyLink()}>{copied ? (en ? 'Link copied' : 'Lien copié') : (en ? 'Copy my link' : 'Copier mon lien')}</button></div>}
    {creditSettings.length > 0 && <div className="reader-referral-rates"><h3>{en ? 'Credit amounts' : 'Montants proposés'}</h3>{creditSettings.map((setting) => <span key={setting.currency}>{new Intl.NumberFormat(en ? 'en-US' : 'fr-FR', { style: 'currency', currency: setting.currency }).format(setting.credit_amount)}</span>)}</div>}
    {balances.length > 0 && <div className="reader-referral-balances"><h3>{en ? 'Available credits' : 'Crédits disponibles'}</h3>{balances.map((balance) => <span key={balance.currency}>{new Intl.NumberFormat(en ? 'en-US' : 'fr-FR', { style: 'currency', currency: balance.currency }).format(balance.available_amount)}</span>)}<small>{en ? 'Credits are automatically applied to a full purchase in the same currency. Any remaining balance is kept.' : 'Les crédits sont utilisés automatiquement sur un achat complet dans la même devise. Le solde restant est conservé.'}</small></div>}
    <form className="reader-referral-claim" onSubmit={(event) => { event.preventDefault(); void claim() }}><label>{en ? 'Enter another reader’s code' : 'Entrer le code d’un autre lecteur'}<input required maxLength={16} minLength={16} pattern="[A-Fa-f0-9]{16}" value={claimCode} onChange={(event) => setClaimCode(event.target.value.toUpperCase())} placeholder={en ? '16-character code' : 'Code de 16 caractères'} /></label><button className="button-outline" type="submit" disabled={busy || claimCode.length !== 16}>{busy ? (en ? 'Checking…' : 'Vérification…') : (en ? 'Save code' : 'Enregistrer le code')}</button></form>
    {referrals.length > 0 && <div className="reader-referral-activity"><h3>{en ? 'Referral activity' : 'Activité du parrainage'}</h3><ul>{referrals.map((referral) => <li key={referral.referred_user_id}><span>{referral.referrer_id === userId ? (en ? 'Invitation sent' : 'Invitation envoyée') : (en ? 'Referral code received' : 'Code de parrainage reçu')}</span><strong>{referral.status === 'rewarded' ? (en ? `Credit awarded · ${referral.credit_amount} ${referral.purchase_currency}` : `Crédit attribué · ${referral.credit_amount} ${referral.purchase_currency}`) : referral.status === 'qualified' ? (en ? 'First purchase confirmed · credit pending setup' : 'Premier achat confirmé · crédit en attente de configuration') : (en ? 'Waiting for first confirmed purchase' : 'En attente du premier achat confirmé')}</strong></li>)}</ul></div>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
  </section>
}
