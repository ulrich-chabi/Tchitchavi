import { useState } from 'react'
import type { Work } from '../data/demoWorks'
import { getSimilarWorks } from '../lib/ai'

export function SimilarStories({ workId, catalogue, onOpen, language = 'fr', genreLabels = {}, formatLabels = {}, countryLabels = {} }: { workId: string; catalogue: Work[]; onOpen: (work: Work) => void; language?: 'fr' | 'en'; genreLabels?: Record<string, string>; formatLabels?: Record<string, string>; countryLabels?: Record<string, string> }) {
  const isFrench = language === 'fr'
  const [items, setItems] = useState<Work[]>([])
  const [loaded, setLoaded] = useState(false)
  const [example, setExample] = useState(false)
  const [busy, setBusy] = useState(false)
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setBusy(true); setError('')
    try {
      const result = await getSimilarWorks(workId, consent)
      const ids = new Set(result.works.map((work) => work.id))
      setItems(catalogue.filter((work) => ids.has(work.id))); setExample(result.example); setLoaded(true)
    } catch { setError(isFrench ? 'Les suggestions ne sont pas disponibles pour le moment.' : 'Suggestions are unavailable right now.') }
    finally { setBusy(false) }
  }

  return <section className="similar-stories">
    <div className="section-heading"><div><span className="section-kicker">{isFrench ? 'DÉCOUVERTE ASSISTÉE' : 'ASSISTED DISCOVERY'}</span><h2>{isFrench ? 'Si cette histoire vous plaît…' : 'If you enjoyed this story…'}</h2><p>{isFrench ? 'Suggestions calculées à partir des informations publiques de l’œuvre.' : 'Suggestions based on public information about this work.'}</p></div>
      {!loaded && <div className="similar-actions"><label className="check-field"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>{isFrench ? 'J’accepte l’envoi des métadonnées publiques de cette œuvre au fournisseur IA configuré.' : 'I agree to send this work’s public metadata to the configured AI provider.'}</span></label><button className="button-outline" onClick={() => void load()} disabled={busy}>{busy ? (isFrench ? 'Recherche…' : 'Searching…') : (isFrench ? 'Trouver des histoires proches' : 'Find similar stories')}</button></div>}
    </div>
    {error && <p className="auth-error" role="alert">{error} <button className="filter-reset" onClick={() => void load()}>{isFrench ? 'Réessayer' : 'Try again'}</button></p>}
    {loaded && <><p className="automatic-label">{example ? (isFrench ? 'SUGGESTIONS PAR GENRE ET FORMAT · SANS FOURNISSEUR IA' : 'GENRE AND FORMAT SUGGESTIONS · NO AI PROVIDER') : (isFrench ? 'SUGGESTIONS ASSISTÉES PAR IA · BASÉES SUR LE CATALOGUE PUBLIC' : 'AI-ASSISTED SUGGESTIONS · BASED ON THE PUBLIC CATALOG')}</p>
      {items.length ? <ul className="similar-list">{items.map((work) => <li key={work.id}><button onClick={() => onOpen(work)}><span>{genreLabels[work.genre] ?? work.genre} · {formatLabels[work.format] ?? work.format} · {countryLabels[work.country] ?? work.country}</span><strong>{work.title}</strong><small>{work.creator}</small></button></li>)}</ul> : <p className="auth-notice">{isFrench ? 'Aucune histoire similaire pour l’instant.' : 'No similar stories found yet.'}</p>}
    </>}
  </section>
}
