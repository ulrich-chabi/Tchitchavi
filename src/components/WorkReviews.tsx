import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import type { Work } from '../data/demoWorks'
import { fetchMyWorkReview, fetchWorkReviews, saveWorkReview, type WorkReview } from '../lib/auth'
import { usesSupabase } from '../lib/catalog'

export function WorkReviews({ work, user, onSignIn }: { work: Work; user: User | null; onSignIn: () => void }) {
  const [reviews, setReviews] = useState<WorkReview[]>([])
  const [myReview, setMyReview] = useState<WorkReview | null>(null)
  const [rating, setRating] = useState(5)
  const [body, setBody] = useState('')
  const [loadedWorkId, setLoadedWorkId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const loading = usesSupabase && !work.is_demo && loadedWorkId !== work.id

  useEffect(() => {
    if (!usesSupabase || work.is_demo) return
    let cancelled = false
    void Promise.all([
      fetchWorkReviews(work.id),
      user ? fetchMyWorkReview(user.id, work.id) : Promise.resolve(null),
    ]).then(([items, own]) => {
      if (cancelled) return
      setError('')
      setReviews(items)
      setMyReview(own)
      setRating(own?.rating ?? 5)
      setBody(own?.body ?? '')
    }).catch(() => {
      if (!cancelled) setError('Les avis ne sont pas disponibles pour le moment.')
    }).finally(() => {
      if (!cancelled) setLoadedWorkId(work.id)
    })
    return () => { cancelled = true }
  }, [work.id, work.is_demo, user])

  const average = useMemo(() => reviews.length ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length : null, [reviews])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) { onSignIn(); return }
    setBusy(true); setError(''); setMessage('')
    try {
      await saveWorkReview(user.id, work.id, rating, body, myReview?.id)
      const own = await fetchMyWorkReview(user.id, work.id)
      const items = await fetchWorkReviews(work.id)
      setMyReview(own); setReviews(items)
      setMessage('Votre avis a été enregistré. Un achat confirmé est requis pour publier un premier avis.')
    } catch {
      setError('L’avis n’a pas pu être enregistré. Seuls les lecteurs ayant acheté l’œuvre peuvent publier un premier avis.')
    } finally { setBusy(false) }
  }

  return <section className="work-reviews" aria-labelledby="reviews-heading">
    <div className="work-reviews-heading">
      <div><span className="section-kicker">AVIS DES LECTEURS</span><h2 id="reviews-heading">Les avis</h2></div>
      {average !== null && <p><strong aria-label={'Note moyenne ' + average.toFixed(1) + ' sur 5'}>{average.toFixed(1)} / 5</strong><span>{reviews.length} avis</span></p>}
    </div>
    {work.is_demo ? <p className="auth-notice">Les avis de démonstration ne sont pas présentés comme des avis réels.</p>
      : loading ? <p className="account-intro" aria-live="polite">Chargement des avis…</p>
        : error && !reviews.length ? <p className="auth-error" role="alert">{error}</p>
          : reviews.length ? <ul className="review-list">{reviews.map((review) => <li key={review.id}><span className="review-stars" aria-label={review.rating + ' sur 5'}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>{review.body && <p>{review.body}</p>}<time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString('fr-FR')}</time></li>)}</ul>
            : <p className="account-intro">Aucun avis publié pour le moment.</p>}
    {!work.is_demo && usesSupabase && <form className="review-form" onSubmit={(event) => void submit(event)}>
      <label>Votre note</label><div className="review-rating" role="group" aria-label="Choisissez une note de 1 à 5">{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" aria-label={value + ' étoiles'} aria-pressed={rating === value} onClick={() => setRating(value)}>{value <= rating ? '★' : '☆'}</button>)}</div>
      <label htmlFor="work-review-body">Votre avis (facultatif)</label><textarea id="work-review-body" rows={3} maxLength={4000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Partagez votre impression avec les autres lecteurs…" />
      <div className="review-form-footer"><span>{body.length}/4000</span><button className="button-outline" type="submit" disabled={busy || loading}>{busy ? 'Enregistrement…' : myReview ? 'Mettre à jour mon avis' : 'Publier mon avis'}</button></div>
      {!user && <p className="account-intro">Connectez-vous pour laisser un avis; un achat confirmé est nécessaire pour le premier.</p>}
      {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
    </form>}
  </section>
}
