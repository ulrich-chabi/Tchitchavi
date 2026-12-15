import { useCallback, useEffect, useState } from 'react'
import { fetchReaderPublicProfile, type ReaderPublicProfile } from '../lib/auth'
import type { Work } from '../data/demoWorks'
import { ArrowLeft, ArrowRight } from 'lucide-react'

export function PublicReaderProfile({ handle, onBack, onOpen }: { handle: string; onBack: () => void; onOpen: (work: Work) => void }) {
  const [profile, setProfile] = useState<ReaderPublicProfile | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  const load = useCallback(async (isActive: () => boolean = () => true) => {
    try { const item = await fetchReaderPublicProfile(handle); if (isActive()) setProfile(item) }
    catch { if (isActive()) setError(true) }
    finally { if (isActive()) setLoaded(true) }
  }, [handle])
  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => load(() => active))
    return () => { active = false }
  }, [load])
  return <section className="discovery-page public-reader-profile">
    <button className="back-link" onClick={onBack}><ArrowLeft size={15} /> Découvrir</button>
    {!loaded ? <div className="loading-row" aria-live="polite">Chargement du profil…<span className="loading-line" /></div>
      : error ? <div className="empty-state" role="alert"><h1>Le profil n’a pas pu être chargé</h1><button className="button-outline" onClick={() => { setError(false); setLoaded(false); void load() }}>Réessayer</button></div>
        : !profile ? <div className="empty-state"><span className="empty-symbol">⌕</span><h1>Ce profil n’est pas disponible</h1><p>Il a peut-être été rendu privé ou son adresse a changé.</p></div>
          : <><header className="public-reader-heading"><span className="section-kicker">PROFIL LECTEUR</span><h1>{profile.display_name}</h1><p>@{profile.handle}</p>{profile.biography && <div className="creator-bio">{profile.biography}</div>}</header>
            {profile.shelves.length ? profile.shelves.map((shelf) => <section className="public-reader-shelf" key={shelf.id}><div className="section-heading"><div><span className="section-kicker">LISTE PARTAGÉE</span><h2>{shelf.name}</h2></div></div>{shelf.works.length ? <div className="work-grid discovery-grid">{shelf.works.map((work) => <button className="work-card" key={work.id} onClick={() => onOpen(work)}><span className="work-card-info"><span className="work-card-title">{work.title}</span><span className="work-card-creator">{work.creator} · {work.country}</span><span className="work-card-bottom">{work.genre}<span className="work-price">Ouvrir <ArrowRight size={14} /></span></span></span></button>)}</div> : <p>Cette liste est encore vide.</p>}</section>) : <div className="empty-state"><h2>Aucune liste partagée</h2><p>Les listes que cette personne choisira de partager apparaîtront ici.</p></div>}
            <p className="reader-profile-privacy">Seules les listes rendues publiques par ce lecteur sont visibles. Ses achats, favoris et sa progression restent privés.</p>
          </>}
  </section>
}
