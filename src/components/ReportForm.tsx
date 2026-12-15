import { useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { submitContentReport, type ContentReport } from '../lib/auth'

export function ReportForm({ user, workId, commentId, onSignIn, language = 'fr' }: { user: User | null; workId?: string; commentId?: string; onSignIn: () => void; language?: 'fr' | 'en' }) {
  const isFrench = language === 'fr'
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
      setMessage(isFrench ? 'Signalement transmis à l’équipe de modération. Merci de nous avoir prévenus.' : 'Your report was sent to the moderation team. Thank you for letting us know.')
      setDetails(''); setOpen(false)
    } catch { setError(isFrench ? 'Le signalement n’a pas pu être transmis. Vérifiez votre connexion et réessayez.' : 'Your report could not be sent. Check your connection and try again.') }
    finally { setBusy(false) }
  }

  return <div className="report-control">
    <button className="report-open" type="button" onClick={() => { if (!user) { onSignIn(); return }; setOpen((value) => !value); setError(''); setMessage('') }}>{commentId ? (isFrench ? 'Signaler ce commentaire' : 'Report this comment') : (isFrench ? 'Signaler cette œuvre' : 'Report this work')}</button>
    {open && <form className="report-form" onSubmit={(event) => void submit(event)}>
      <label>{isFrench ? 'Motif' : 'Reason'}<select value={reason} onChange={(event) => setReason(event.target.value as ContentReport['reason'])}><option value="copyright">{isFrench ? 'Droits d’auteur' : 'Copyright'}</option><option value="safety">{isFrench ? 'Sécurité ou contenu sensible' : 'Safety or sensitive content'}</option><option value="spam">Spam</option><option value="other">{isFrench ? 'Autre' : 'Other'}</option></select></label>
      <label htmlFor={'report-details-' + (commentId ?? workId)}>{isFrench ? 'Détails (facultatif)' : 'Details (optional)'}<textarea id={'report-details-' + (commentId ?? workId)} maxLength={4000} rows={3} value={details} onChange={(event) => setDetails(event.target.value)} placeholder={isFrench ? 'Expliquez brièvement le problème…' : 'Briefly explain the issue…'} /></label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div><button type="button" className="report-open" onClick={() => setOpen(false)}>{isFrench ? 'Annuler' : 'Cancel'}</button><button type="submit" className="button-outline" disabled={busy}>{busy ? (isFrench ? 'Envoi…' : 'Sending…') : (isFrench ? 'Envoyer le signalement' : 'Send report')}</button></div>
      {!user && <p className="account-intro">{isFrench ? 'Connectez-vous pour transmettre ce signalement.' : 'Sign in to send this report.'}</p>}
    </form>}
    {message && <p className="auth-message" role="status">{message}</p>}
  </div>
}
