import { useCallback, useEffect, useState } from 'react'
import { authClient } from '../lib/auth'
import type { CreatorWithdrawal } from '../lib/creator'

type PendingWallet = { creator_id: string; currency: string; pending_balance: number; creators: { display_name: string; country: string } | null }
type AdminWithdrawal = CreatorWithdrawal & { creator_id: string; creators: { display_name: string; country: string } | null }
const money = (amount: number, currency: string, language: 'fr' | 'en') => new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency }).format(Number(amount))

export function AdminPayouts({ language = 'fr' }: { language?: 'fr' | 'en' }) {
  const isFrench = language === 'fr'
  const [wallets, setWallets] = useState<PendingWallet[]>([])
  const [requests, setRequests] = useState<AdminWithdrawal[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [references, setReferences] = useState<Record<string, string>>({})

  const loadPayouts = useCallback(async () => {
    if (!authClient) throw new Error('Supabase indisponible')
    const [walletResult, requestResult] = await Promise.all([
      authClient.from('creator_wallets').select('creator_id,currency,pending_balance,creators(display_name,country)').eq('is_demo', false).gt('pending_balance', 0).order('currency'),
      authClient.from('withdrawal_requests').select('id,creator_id,amount,currency,payout_method,payout_details,status,review_note,payout_reference,created_at,creators(display_name,country)').in('status', ['pending', 'approved']).eq('is_demo', false).order('created_at'),
    ])
    if (walletResult.error || requestResult.error) throw walletResult.error ?? requestResult.error
    return {
      nextWallets: (walletResult.data ?? []) as unknown as PendingWallet[],
      nextRequests: (requestResult.data ?? []) as unknown as AdminWithdrawal[],
    }
  }, [])

  const refresh = useCallback(async () => {
    const { nextWallets, nextRequests } = await loadPayouts()
    setWallets(nextWallets)
    setRequests(nextRequests)
  }, [loadPayouts])

  useEffect(() => {
    let current = true
    void loadPayouts().then(({ nextWallets, nextRequests }) => {
      if (!current) return
      setWallets(nextWallets)
      setRequests(nextRequests)
    }).catch(() => { if (current) setError(isFrench ? 'Les demandes de retrait sont indisponibles.' : 'Withdrawal requests are unavailable.') })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [loadPayouts, isFrench])

  const act = async (id: string, action: 'approve' | 'reject' | 'paid') => {
    setBusy(id); setError(''); setMessage('')
    try {
      if (!authClient) throw new Error('Supabase indisponible')
      const result = action === 'paid'
        ? await authClient.rpc('admin_mark_withdrawal_paid', { p_withdrawal_id: id, p_reference: references[id] ?? '' })
        : await authClient.rpc('admin_review_withdrawal', { p_withdrawal_id: id, p_action: action, p_note: '' })
      if (result.error) throw result.error
      setMessage(isFrench ? (action === 'approve' ? 'Demande approuvée. Effectuez le versement puis marquez-le comme versé.' : action === 'paid' ? 'Versement marqué comme effectué.' : 'Demande refusée et solde restitué.') : (action === 'approve' ? 'Request approved. Send the payment, then mark it as paid.' : action === 'paid' ? 'Payment marked as completed.' : 'Request rejected and balance returned.'))
      await refresh()
    } catch { setError(isFrench ? 'Action impossible. Vérifiez les droits et le statut de la demande.' : 'Action failed. Check permissions and request status.') }
    finally { setBusy('') }
  }

  const release = async (wallet: PendingWallet) => {
    const key = `${wallet.creator_id}:${wallet.currency}`
    setBusy(key); setError(''); setMessage('')
    try {
      if (!authClient) throw new Error('Supabase indisponible')
      const { error: rpcError } = await authClient.rpc('admin_release_pending_balance', { p_creator_id: wallet.creator_id, p_currency: wallet.currency })
      if (rpcError) throw rpcError
      setMessage(isFrench ? `Solde rendu disponible pour ${wallet.creators?.display_name ?? 'le créateur'}.` : `Balance released for ${wallet.creators?.display_name ?? 'the creator'}.`)
      await refresh()
    } catch { setError(isFrench ? 'Le solde n’a pas pu être rendu disponible.' : 'The balance could not be released.') }
    finally { setBusy('') }
  }

  return <section className="admin-payouts">
    <h2>{isFrench ? 'Versements créateurs' : 'Creator payouts'}</h2>
    <p className="account-intro">{isFrench ? 'Les ventes restent en attente jusqu’à leur validation. Après approbation, l’administration effectue le transfert hors plateforme puis enregistre sa référence.' : 'Sales remain pending until approved. After approval, an administrator sends the payment outside the platform and records its reference.'}</p>
    {loading ? <p className="account-intro" aria-live="polite">{isFrench ? 'Chargement des versements…' : 'Loading payouts…'}</p> : <>
      <h3>{isFrench ? 'Soldes à valider' : 'Balances to review'}</h3>
      {wallets.length ? <ul className="admin-payout-list">{wallets.map((wallet) => <li key={`${wallet.creator_id}:${wallet.currency}`}>
        <div><strong>{wallet.creators?.display_name ?? (isFrench ? 'Créateur' : 'Creator')}</strong><span>{wallet.creators?.country ?? ''} · {money(wallet.pending_balance, wallet.currency, language)} {isFrench ? 'en attente' : 'pending'}</span></div>
        <button className="button-outline" disabled={busy === `${wallet.creator_id}:${wallet.currency}`} onClick={() => void release(wallet)}>{busy === `${wallet.creator_id}:${wallet.currency}` ? (isFrench ? 'Traitement…' : 'Processing…') : (isFrench ? 'Rendre disponible' : 'Release balance')}</button>
      </li>)}</ul> : <p className="auth-notice">{isFrench ? 'Aucun solde en attente de validation.' : 'No balances awaiting approval.'}</p>}
      <h3>{isFrench ? 'Demandes de retrait' : 'Withdrawal requests'}</h3>
      {requests.length ? <ul className="admin-payout-list">{requests.map((item) => <li key={item.id}>
        <div><strong>{item.creators?.display_name ?? (isFrench ? 'Créateur' : 'Creator')} · {money(item.amount, item.currency, language)}</strong><span>{item.status === 'pending' ? (isFrench ? 'À examiner' : 'Pending review') : (isFrench ? 'Approuvée · versement manuel à effectuer' : 'Approved · manual payment pending')}</span></div>
        <p>{item.payout_details.recipient_name} · {item.payout_details.country}<br />{item.payout_method === 'mobile_money' ? 'Mobile Money' : (isFrench ? 'Virement bancaire' : 'Bank transfer')} · {item.payout_details.account_identifier}{item.payout_details.bank_name ? ` · ${item.payout_details.bank_name}` : ''}</p>
        <small>{isFrench ? 'Demande du' : 'Requested'} {new Date(item.created_at).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')}</small>
        {item.status === 'pending' ? <div className="admin-report-actions"><button className="button-outline" disabled={busy === item.id} onClick={() => void act(item.id, 'reject')}>{isFrench ? 'Refuser · restituer le solde' : 'Reject · return balance'}</button><button className="button-primary" disabled={busy === item.id} onClick={() => void act(item.id, 'approve')}>{isFrench ? 'Approuver' : 'Approve'}</button></div> : <div className="creator-form-row payout-mark-paid"><label>{isFrench ? 'Référence du transfert' : 'Transfer reference'}<input maxLength={160} value={references[item.id] ?? ''} onChange={(event) => setReferences((current) => ({ ...current, [item.id]: event.target.value }))} /></label><button className="button-primary" disabled={busy === item.id} onClick={() => void act(item.id, 'paid')}>{isFrench ? 'Marquer comme versé' : 'Mark as paid'}</button></div>}
      </li>)}</ul> : <p className="auth-notice">{isFrench ? 'Aucune demande à traiter.' : 'No requests to process.'}</p>}
    </>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
  </section>
}
