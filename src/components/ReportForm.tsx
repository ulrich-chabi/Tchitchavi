import { useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { submitContentReport, type ContentReport } from '../lib/auth'

export function ReportForm({ user, workId, commentId, onSignIn }: { user: User | null; workId?: string; commentId?: string; onSignIn: () => void }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState<ContentReport['reason']>('other')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) { onSignIn(); return }
    setBusy(true); setError(''); setMessage('')
    try {
      await submitContentReport({ userId: user.id, workId, commentId, reason, details })
      setMessage('Signalement transmis à l’équipe de modération. Merci de nous avoir prévenus.')
      setDetails(''); setOpen(false)
    } catch { setError('Le signalement n’a pas pu être transmis. Vérifiez votre connexion et réessayez.') }
    finally { setBusy(false) }
  }

  return <div className="report-control">
    <button className="report-open" type="button" onClick={() => { if (!user) { onSignIn(); return }; setOpen((value) => !value); setError(''); setMessage('') }}>{commentId ? 'Signaler ce commentaire' : 'Signaler cette œuvre'}</button>
    {open && <form className="report-form" onSubmit={(event) => void submit(event)}>
      <label>Motif<select value={reason} onChange={(event) => setReason(event.target.value as ContentReport['reason'])}><option value="copyright">Droits d’auteur</option><option value="safety">Sécurité ou contenu sensible</option><option value="spam">Spam</option><option value="other">Autre</option></select></label>
      <label htmlFor={'report-details-' + (commentId ?? workId)}>Détails (facultatif)<textarea id={'report-details-' + (commentId ?? workId)} maxLength={4000} rows={3} value={details} onChange={(event) => setDetails(event.target.value)} placeholder="Expliquez brièvement le problème…" /></label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div><button type="button" className="report-open" onClick={() => setOpen(false)}>Annuler</button><button type="submit" className="button-outline" disabled={busy}>{busy ? 'Envoi…' : 'Envoyer le signalement'}</button></div>
      {!user && <p className="account-intro">Connectez-vous pour transmettre ce signalement.</p>}
    </form>}
    {message && <p className="auth-message" role="status">{message}</p>}
  </div>
}
