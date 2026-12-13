import { useState } from 'react'
import type { Work } from '../data/demoWorks'
import { getSimilarWorks } from '../lib/ai'

export function SimilarStories({ workId, catalogue, onOpen }: { workId: string; catalogue: Work[]; onOpen: (work: Work) => void }) {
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
    } catch { setError('Les suggestions ne sont pas disponibles pour le moment.') }
    finally { setBusy(false) }
  }

  return <section className="similar-stories">
    <div className="section-heading"><div><span className="section-kicker">DÉCOUVERTE ASSISTÉE</span><h2>Si cette histoire vous plaît…</h2><p>Suggestions calculées à partir des informations publiques de l’œuvre.</p></div>
      {!loaded && <div className="similar-actions"><label className="check-field"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>J’accepte l’envoi des métadonnées publiques de cette œuvre au fournisseur IA configuré.</span></label><button className="button-outline" onClick={() => void load()} disabled={busy}>{busy ? 'Recherche…' : 'Trouver des histoires proches'}</button></div>}
    </div>
    {error && <p className="auth-error" role="alert">{error} <button className="filter-reset" onClick={() => void load()}>Réessayer</button></p>}
    {loaded && <><p className="automatic-label">{example ? 'SUGGESTIONS PAR GENRE ET FORMAT · SANS FOURNISSEUR IA' : 'SUGGESTIONS ASSISTÉES PAR IA · BASÉES SUR LE CATALOGUE PUBLIC'}</p>
      {items.length ? <ul className="similar-list">{items.map((work) => <li key={work.id}><button onClick={() => onOpen(work)}><span>{work.genre} · {work.format} · {work.country}</span><strong>{work.title}</strong><small>{work.creator}</small></button></li>)}</ul> : <p className="auth-notice">Aucune histoire similaire pour l’instant.</p>}
    </>}
  </section>
}
