import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { authClient, saveReaderPublicProfile } from '../lib/auth'

type PublicProfile = { handle: string; display_name: string; biography: string; is_public: boolean }

export function ReaderProfileSettings({ userId, onOpen, language }: { userId: string; onOpen: (handle: string) => void; language: 'fr' | 'en' }) {
  const en = language === 'en'
  const [profile, setProfile] = useState<PublicProfile>({ handle: '', display_name: '', biography: '', is_public: false })
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const load = useCallback(async (isActive: () => boolean = () => true) => {
    if (!authClient) return
    const { data, error: queryError } = await authClient.from('reader_public_profiles')
      .select('handle,display_name,biography,is_public').eq('user_id', userId).maybeSingle()
    if (queryError) throw queryError
    if (data && isActive()) setProfile(data as PublicProfile)
  }, [userId])
  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => load(() => active)).catch(() => { if (active) setError(en ? 'Could not load your reader profile.' : 'Le profil lecteur n’a pas pu être chargé.') }).finally(() => { if (active) setLoaded(true) })
    return () => { active = false }
  }, [load, en])
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage(''); setCopied(false)
    try {
      await saveReaderPublicProfile(userId, profile)
      setProfile((current) => ({ ...current, handle: current.handle.trim().toLowerCase(), display_name: current.display_name.trim(), biography: current.biography.trim() }))
      setMessage(profile.is_public ? (en ? 'Your profile is public. Only lists you have shared will appear.' : 'Votre profil est public. Seules vos listes déjà partagées y apparaissent.') : (en ? 'Your profile is saved and remains private.' : 'Votre profil est enregistré et reste privé.'))
    } catch (saveError) {
      setError(saveError instanceof Error && !en && saveError.message.includes('Vérifiez') ? saveError.message : en ? 'This handle may already be in use. Check the fields and try again.' : 'Cet identifiant est peut-être déjà utilisé. Vérifiez les champs puis réessayez.')
    } finally { setBusy(false) }
  }
  const copyLink = async () => {
    const url = new URL(window.location.href); url.search = ''; url.searchParams.set('lecteur', profile.handle)
    try { await navigator.clipboard.writeText(url.toString()); setCopied(true); setMessage(en ? 'Profile link copied.' : 'Lien du profil copié.') }
    catch { setError(en ? 'Copy is unavailable. Open your profile and copy its address from the browser bar.' : 'Copie indisponible. Ouvrez le profil et copiez son adresse depuis la barre du navigateur.') }
  }
  return <section className="reader-profile-settings">
    <span className="section-kicker">{en ? 'COMMUNITY' : 'COMMUNAUTÉ'}</span><h2>{en ? 'My reader profile' : 'Mon profil lecteur'}</h2>
    <p>{en ? 'Choose what other readers can see. Your email address, purchases, favourites and reading progress remain private.' : 'Choisissez ce que les autres lecteurs voient. Votre adresse courriel, vos achats, vos favoris et votre progression restent privés.'}</p>
    {!loaded ? <p aria-live="polite">{en ? 'Loading profile…' : 'Chargement du profil…'}</p> : <form className="auth-form" onSubmit={(event) => void save(event)}>
      <label>{en ? 'Public handle' : 'Identifiant public'}<input required minLength={3} maxLength={30} pattern="[a-zA-Z0-9][a-zA-Z0-9-]{2,29}" autoCapitalize="none" value={profile.handle} onChange={(event) => setProfile((current) => ({ ...current, handle: event.target.value.toLowerCase() }))} placeholder="ex. awa-lit" /><small>{en ? '3 to 30 letters, numbers or hyphens. This handle forms your profile address.' : '3 à 30 lettres, chiffres ou tirets. L’identifiant forme l’adresse du profil.'}</small></label>
      <label>{en ? 'Display name' : 'Nom affiché'}<input required maxLength={80} value={profile.display_name} onChange={(event) => setProfile((current) => ({ ...current, display_name: event.target.value }))} /></label>
      <label>{en ? 'About you' : 'Présentation'}<textarea maxLength={280} rows={3} value={profile.biography} onChange={(event) => setProfile((current) => ({ ...current, biography: event.target.value }))} placeholder={en ? 'Genres you enjoy, stories you have found…' : 'Les genres que vous aimez, vos découvertes…'} /></label>
      <label className="check-field"><input type="checkbox" checked={profile.is_public} onChange={(event) => setProfile((current) => ({ ...current, is_public: event.target.checked }))} /><span>{en ? 'Make my profile public' : 'Rendre mon profil visible'}</span></label>
      <button className="button-primary" type="submit" disabled={busy || !loaded}>{busy ? (en ? 'Saving…' : 'Enregistrement…') : (en ? 'Save my profile' : 'Enregistrer mon profil')}</button>
    </form>}
    {loaded && error && <button className="filter-reset" onClick={() => { setLoaded(false); setError(''); void load().catch(() => setError(en ? 'Could not load your reader profile.' : 'Le profil lecteur n’a pas pu être chargé.')).finally(() => setLoaded(true)) }}>{en ? 'Try loading again' : 'Réessayer le chargement'}</button>}
    {profile.is_public && profile.handle && <div className="reader-profile-actions"><button className="button-outline" onClick={() => onOpen(profile.handle)}>{en ? 'View my public profile' : 'Voir mon profil public'}</button><button className="filter-reset" onClick={() => void copyLink()}>{copied ? (en ? 'Link copied' : 'Lien copié') : (en ? 'Copy public link' : 'Copier le lien public')}</button></div>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
  </section>
}
