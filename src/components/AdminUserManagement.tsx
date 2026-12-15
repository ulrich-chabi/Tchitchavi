import { useCallback, useEffect, useMemo, useState } from 'react'
import { authClient } from '../lib/auth'

type ProfileRow = { id: string; display_name: string | null; role: 'reader' | 'creator' | 'admin'; created_at: string; is_demo: boolean }
type RoleEvent = { id: string; profile_id: string; actor_id: string | null; old_role: string; new_role: string; reason: string; created_at: string }

export function AdminUserManagement({ language = 'fr' }: { language?: 'fr' | 'en' }) {
  const isFrench = language === 'fr'
  const [profiles, setProfiles] = useState<ProfileRow[]>([])
  const [events, setEvents] = useState<RoleEvent[]>([])
  const [search, setSearch] = useState('')
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchUsers = useCallback(async () => {
    if (!authClient) return null
    const [profileResult, eventResult] = await Promise.all([
      authClient.from('profiles').select('id,display_name,role,created_at,is_demo').order('created_at', { ascending: false }).limit(200),
      authClient.from('admin_profile_role_events').select('id,profile_id,actor_id,old_role,new_role,reason,created_at').order('created_at', { ascending: false }).limit(40),
    ])
    if (profileResult.error) throw profileResult.error
    if (eventResult.error) throw eventResult.error
    return {
      profiles: (profileResult.data ?? []) as ProfileRow[],
      events: (eventResult.data ?? []) as RoleEvent[],
    }
  }, [])

  const reload = useCallback(async () => {
    const data = await fetchUsers()
    if (!data) return
    setProfiles(data.profiles)
    setEvents(data.events)
  }, [fetchUsers])

  useEffect(() => {
    let active = true
    void fetchUsers().then((data) => {
      if (!active || !data) return
      setProfiles(data.profiles)
      setEvents(data.events)
    }).catch(() => { if (active) setError(isFrench ? 'Les comptes ne peuvent pas être chargés.' : 'Accounts could not be loaded.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [fetchUsers, isFrench])

  const visibleProfiles = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(language === 'fr' ? 'fr' : 'en')
    return profiles.filter((profile) => !query || (profile.display_name ?? '').toLocaleLowerCase('fr').includes(query) || profile.id.toLowerCase().includes(query))
  }, [profiles, search, language])

  const changeRole = async (profile: ProfileRow, role: 'reader' | 'creator') => {
    if (!authClient) return
    setBusy(profile.id); setError(''); setMessage('')
    const { error: rpcError } = await authClient.rpc('admin_set_profile_role', { p_profile_id: profile.id, p_new_role: role, p_reason: reasons[profile.id] ?? '' })
    if (rpcError) { setError(isFrench ? 'Le changement de rôle a échoué. Vérifiez le motif et les droits.' : 'The role change failed. Check the reason and permissions.'); setBusy(''); return }
    setReasons((current) => ({ ...current, [profile.id]: '' }))
    try { await reload(); setMessage(isFrench ? `Rôle modifié pour ${profile.display_name || 'ce profil'}. Le changement est journalisé.` : `Role changed for ${profile.display_name || 'this profile'}. The change is logged.`) }
    catch { setMessage(isFrench ? 'Rôle modifié et journalisé, mais la liste n’a pas pu être rechargée.' : 'Role changed and logged, but the list could not be refreshed.') }
    setBusy('')
  }

  return <section className="admin-curation admin-users">
    <span className="section-kicker">{isFrench ? 'COMPTES' : 'ACCOUNTS'}</span><h2>{isFrench ? 'Gestion des profils' : 'Profile management'}</h2>
    <p>{isFrench ? 'Recherche limitée au nom affiché et à l’identifiant. Les adresses courriel ne sont jamais affichées. Les rôles administrateur ne peuvent pas être modifiés ici.' : 'Search is limited to display name and ID. Email addresses are never shown. Admin roles cannot be changed here.'}</p>
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
    <label className="admin-user-search">{isFrench ? 'Rechercher un profil' : 'Search profiles'}<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={isFrench ? 'Nom affiché ou identifiant' : 'Display name or ID'} /></label>
    {loading ? <p>{isFrench ? 'Chargement des profils…' : 'Loading profiles…'}</p> : visibleProfiles.length ? <ul className="admin-curation-list">{visibleProfiles.map((profile) => <li key={profile.id}>
      <strong>{profile.display_name || (isFrench ? 'Sans nom' : 'Unnamed')}{profile.is_demo ? (isFrench ? ' · compte de démonstration' : ' · demo account') : ''}</strong><code>{profile.id}</code>
      <span>{isFrench ? 'Rôle :' : 'Role:'} {profile.role === 'reader' ? (isFrench ? 'Lecteur' : 'Reader') : profile.role === 'creator' ? (isFrench ? 'Créateur' : 'Creator') : (isFrench ? 'Administrateur' : 'Administrator')} · {isFrench ? 'créé le' : 'created'} {new Date(profile.created_at).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')}</span>
      {profile.role !== 'admin' && <><label>{isFrench ? 'Motif du changement' : 'Reason for change'}<textarea maxLength={500} rows={2} value={reasons[profile.id] ?? ''} onChange={(event) => setReasons((current) => ({ ...current, [profile.id]: event.target.value }))} /></label><div>
        {profile.role === 'reader' ? <button className="button-primary" disabled={busy === profile.id || (reasons[profile.id] ?? '').trim().length < 4} onClick={() => void changeRole(profile, 'creator')}>{isFrench ? 'Passer créateur' : 'Promote to creator'}</button> : <button className="button-outline" disabled={busy === profile.id || (reasons[profile.id] ?? '').trim().length < 4} onClick={() => void changeRole(profile, 'reader')}>{isFrench ? 'Repasser lecteur' : 'Return to reader'}</button>}
      </div></>}
    </li>)}</ul> : <p>{isFrench ? 'Aucun profil trouvé.' : 'No profiles found.'}</p>}
    <h3>{isFrench ? 'Journal des changements récents' : 'Recent role changes'}</h3>
    {events.length ? <ul className="admin-curation-list">{events.map((event) => { const roleName = (role: string) => role === 'reader' ? (isFrench ? 'Lecteur' : 'Reader') : role === 'creator' ? (isFrench ? 'Créateur' : 'Creator') : role === 'admin' ? (isFrench ? 'Administrateur' : 'Administrator') : role; return <li key={event.id}><strong>{roleName(event.old_role)} → {roleName(event.new_role)}</strong><span>{isFrench ? 'Profil' : 'Profile'} {event.profile_id} · {new Date(event.created_at).toLocaleString(language === 'fr' ? 'fr-FR' : 'en-US')}</span><small>{isFrench ? 'Motif :' : 'Reason:'} {event.reason}</small></li> })}</ul> : <p>{isFrench ? 'Aucun changement de rôle journalisé.' : 'No role changes logged.'}</p>}
  </section>
}
