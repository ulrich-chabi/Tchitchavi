import { useCallback, useEffect, useState } from 'react'
import { authClient } from '../lib/auth'
import type { CreatorWithdrawal } from '../lib/creator'

type PendingWallet = { creator_id: string; currency: string; pending_balance: number; creators: { display_name: string; country: string } | null }
type AdminWithdrawal = CreatorWithdrawal & { creator_id: string; creators: { display_name: string; country: string } | null }
const money = (amount: number, currency: string) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(Number(amount))

export function AdminPayouts() {
  const [wallets, setWallets] = useState<PendingWallet[]>([])
  const [requests, setRequests] = useState<AdminWithdrawal[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [references, setReferences] = useState<Record<string, string>>({})

  const refresh = useCallback(async () => {
    if (!authClient) throw new Error('Supabase indisponible')
    const [walletResult, requestResult] = await Promise.all([
      authClient.from('creator_wallets').select('creator_id,currency,pending_balance,creators(display_name,country)').eq('is_demo', false).gt('pending_balance', 0).order('currency'),
      authClient.from('withdrawal_requests').select('id,creator_id,amount,currency,payout_method,payout_details,status,review_note,payout_reference,created_at,creators(display_name,country)').in('status', ['pending', 'approved']).eq('is_demo', false).order('created_at'),
    ])
    if (walletResult.error || requestResult.error) throw walletResult.error ?? requestResult.error
    setWallets((walletResult.data ?? []) as unknown as PendingWallet[])
    setRequests((requestResult.data ?? []) as unknown as AdminWithdrawal[])
  }, [])

  useEffect(() => {
    let current = true
    void refresh().catch(() => { if (current) setError('Les demandes de retrait sont indisponibles.') })
      .finally(() => { if (current) setLoading(false) })
    return () => { current = false }
  }, [refresh])

  const act = async (id: string, action: 'approve' | 'reject' | 'paid') => {
    setBusy(id); setError(''); setMessage('')
    try {
      if (!authClient) throw new Error('Supabase indisponible')
      const result = action === 'paid'
        ? await authClient.rpc('admin_mark_withdrawal_paid', { p_withdrawal_id: id, p_reference: references[id] ?? '' })
        : await authClient.rpc('admin_review_withdrawal', { p_withdrawal_id: id, p_action: action, p_note: '' })
      if (result.error) throw result.error
      setMessage(action === 'approve' ? 'Demande approuvée. Effectuez le versement puis marquez-le comme versé.' : action === 'paid' ? 'Versement marqué comme effectué.' : 'Demande refusée et solde restitué.')
      await refresh()
    } catch { setError('Action impossible. Vérifiez les droits et le statut de la demande.') }
    finally { setBusy('') }
  }

  const release = async (wallet: PendingWallet) => {
    const key = `${wallet.creator_id}:${wallet.currency}`
    setBusy(key); setError(''); setMessage('')
    try {
      if (!authClient) throw new Error('Supabase indisponible')
      const { error: rpcError } = await authClient.rpc('admin_release_pending_balance', { p_creator_id: wallet.creator_id, p_currency: wallet.currency })
      if (rpcError) throw rpcError
      setMessage(`Solde rendu disponible pour ${wallet.creators?.display_name ?? 'le créateur'}.`)
      await refresh()
    } catch { setError('Le solde n’a pas pu être rendu disponible.') }
    finally { setBusy('') }
  }

  return <section className="admin-payouts">
    <h2>Versements créateurs</h2>
    <p className="account-intro">Les ventes restent en attente jusqu’à leur validation. Après approbation, l’administration effectue le transfert hors plateforme puis enregistre sa référence.</p>
    {loading ? <p className="account-intro" aria-live="polite">Chargement des versements…</p> : <>
      <h3>Soldes à valider</h3>
      {wallets.length ? <ul className="admin-payout-list">{wallets.map((wallet) => <li key={`${wallet.creator_id}:${wallet.currency}`}>
        <div><strong>{wallet.creators?.display_name ?? 'Créateur'}</strong><span>{wallet.creators?.country ?? ''} · {money(wallet.pending_balance, wallet.currency)} en attente</span></div>
        <button className="button-outline" disabled={busy === `${wallet.creator_id}:${wallet.currency}`} onClick={() => void release(wallet)}>{busy === `${wallet.creator_id}:${wallet.currency}` ? 'Traitement…' : 'Rendre disponible'}</button>
      </li>)}</ul> : <p className="auth-notice">Aucun solde en attente de validation.</p>}
      <h3>Demandes de retrait</h3>
      {requests.length ? <ul className="admin-payout-list">{requests.map((item) => <li key={item.id}>
        <div><strong>{item.creators?.display_name ?? 'Créateur'} · {money(item.amount, item.currency)}</strong><span>{item.status === 'pending' ? 'À examiner' : 'Approuvée · versement manuel à effectuer'}</span></div>
        <p>{item.payout_details.recipient_name} · {item.payout_details.country}<br />{item.payout_method === 'mobile_money' ? 'Mobile Money' : 'Virement bancaire'} · {item.payout_details.account_identifier}{item.payout_details.bank_name ? ` · ${item.payout_details.bank_name}` : ''}</p>
        <small>Demande du {new Date(item.created_at).toLocaleDateString('fr-FR')}</small>
        {item.status === 'pending' ? <div className="admin-report-actions"><button className="button-outline" disabled={busy === item.id} onClick={() => void act(item.id, 'reject')}>Refuser · restituer le solde</button><button className="button-primary" disabled={busy === item.id} onClick={() => void act(item.id, 'approve')}>Approuver</button></div> : <div className="creator-form-row payout-mark-paid"><label>Référence du transfert<input maxLength={160} value={references[item.id] ?? ''} onChange={(event) => setReferences((current) => ({ ...current, [item.id]: event.target.value }))} /></label><button className="button-primary" disabled={busy === item.id} onClick={() => void act(item.id, 'paid')}>Marquer comme versé</button></div>}
      </li>)}</ul> : <p className="auth-notice">Aucune demande à traiter.</p>}
    </>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
  </section>
}
