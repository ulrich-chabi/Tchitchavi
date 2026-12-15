import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import type { Work } from '../data/demoWorks'
import { fetchMyWorkReview, fetchWorkReviews, saveWorkReview, type WorkReview } from '../lib/auth'
import { usesSupabase } from '../lib/catalog'

export function WorkReviews({ work, user, onSignIn, language = 'fr' }: { work: Work; user: User | null; onSignIn: () => void; language?: 'fr' | 'en' }) {
  const isFrench = language === 'fr'
  const [reviews, setReviews] = useState<WorkReview[]>([])
  const [myReview, setMyReview] = useState<WorkReview | null>(null)
  const [rating, setRating] = useState(5)
  const [body, setBody] = useState('')
  const [loadedWorkId, setLoadedWorkId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)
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
      if (!cancelled) setError(isFrench ? 'Les avis ne sont pas disponibles pour le moment.' : 'Reviews are unavailable right now.')
    }).finally(() => {
      if (!cancelled) setLoadedWorkId(work.id)
    })
    return () => { cancelled = true }
  }, [work.id, work.is_demo, user, language, reloadCount, isFrench])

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
      setMessage(isFrench ? 'Votre avis a été enregistré. Un achat confirmé est requis pour publier un premier avis.' : 'Your review was saved. A confirmed purchase is required to post your first review.')
    } catch {
      setError(isFrench ? 'L’avis n’a pas pu être enregistré. Seuls les lecteurs ayant acheté l’œuvre peuvent publier un premier avis.' : 'The review could not be saved. Only readers who purchased the work can post a first review.')
    } finally { setBusy(false) }
  }

  return <section className="work-reviews" aria-labelledby="reviews-heading">
    <div className="work-reviews-heading">
      <div><span className="section-kicker">{isFrench ? 'AVIS DES LECTEURS' : 'READER REVIEWS'}</span><h2 id="reviews-heading">{isFrench ? 'Les avis' : 'Reviews'}</h2></div>
      {average !== null && <p><strong aria-label={(isFrench ? 'Note moyenne ' : 'Average rating ') + average.toFixed(1) + (isFrench ? ' sur 5' : ' out of 5')}>{average.toFixed(1)} / 5</strong><span>{reviews.length} {isFrench ? 'avis' : 'reviews'}</span></p>}
    </div>
    {work.is_demo ? <p className="auth-notice">{isFrench ? 'Les avis de démonstration ne sont pas présentés comme des avis réels.' : 'Demo reviews are not presented as real reader feedback.'}</p>
      : loading ? <p className="account-intro" aria-live="polite">{isFrench ? 'Chargement des avis…' : 'Loading reviews…'}</p>
        : error && !reviews.length ? <p className="auth-error" role="alert">{error} <button className="filter-reset" type="button" onClick={() => setReloadCount((count) => count + 1)}>{isFrench ? 'Réessayer' : 'Try again'}</button></p>
          : reviews.length ? <ul className="review-list">{reviews.map((review) => <li key={review.id}><span className="review-stars" aria-label={review.rating + (isFrench ? ' sur 5' : ' out of 5')}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>{review.body && <p>{review.body}</p>}<time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')}</time></li>)}</ul>
            : <p className="account-intro">{isFrench ? 'Aucun avis publié pour le moment.' : 'No reviews yet.'}</p>}
    {!work.is_demo && usesSupabase && <form className="review-form" onSubmit={(event) => void submit(event)}>
      <span className="review-rating-label">{isFrench ? 'Votre note' : 'Your rating'}</span><div className="review-rating flex items-center gap-1" role="group" aria-label={isFrench ? 'Choisissez une note de 1 à 5' : 'Choose a rating from 1 to 5'}>{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" aria-label={value + (isFrench ? ' étoiles' : ' stars')} aria-pressed={rating === value} onClick={() => setRating(value)}>{value <= rating ? '★' : '☆'}</button>)}</div>
      <label htmlFor="work-review-body">{isFrench ? 'Votre avis (facultatif)' : 'Your review (optional)'}</label><textarea id="work-review-body" rows={3} maxLength={4000} value={body} onChange={(event) => setBody(event.target.value)} placeholder={isFrench ? 'Partagez votre impression avec les autres lecteurs…' : 'Share your thoughts with other readers…'} />
      <div className="review-form-footer"><span>{body.length}/4000</span><button className="button-outline" type="submit" disabled={busy || loading}>{busy ? (isFrench ? 'Enregistrement…' : 'Saving…') : myReview ? (isFrench ? 'Mettre à jour mon avis' : 'Update my review') : (isFrench ? 'Publier mon avis' : 'Post my review')}</button></div>
      {!user && <p className="account-intro">{isFrench ? 'Connectez-vous pour laisser un avis; un achat confirmé est nécessaire pour le premier.' : 'Sign in to leave a review. A confirmed purchase is required for the first one.'}</p>}
      {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
    </form>}
  </section>
}
