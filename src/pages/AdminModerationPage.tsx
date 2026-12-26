import { ArrowLeft, BookOpen, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { Work } from '../data/demoWorks'
import { formatWorkChaptersPriceSummary } from '../data/studioTypes'
import {
  fetchAdminReviewQueue,
  submitAdminReviewDecision,
  type AdminReviewItem,
  type UserProfile,
} from '../lib/n2Api'
import { followInternalLink, type BackTarget } from '../lib/routing'

type AdminModerationPageProps = {
  authReady: boolean
  profile: UserProfile | null
  back: BackTarget
  onPreviewWork: (work: Work) => void
  onCatalogChanged: () => Promise<void>
}

export function AdminModerationPage({
  authReady,
  profile,
  back,
  onPreviewWork,
  onCatalogChanged,
}: AdminModerationPageProps) {
  const isAdmin = profile?.role === 'admin'
  const [items, setItems] = useState<AdminReviewItem[]>([])
  const [loading, setLoading] = useState(Boolean(isAdmin))
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null)

  const loadQueue = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const list = await fetchAdminReviewQueue()
      setItems(list)
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    if (!isAdmin) return
    let active = true
    void fetchAdminReviewQueue()
      .then((list) => {
        if (active) setItems(list)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [isAdmin])

  const handleDecision = async (item: AdminReviewItem, decision: 'approve' | 'reject') => {
    setBusyId(item.id)
    setMessage(null)
    try {
      const res = await submitAdminReviewDecision(item.id, decision, notes[item.id] ?? '')
      if (res.error) {
        setMessage({ kind: 'warn', text: res.error })
      } else {
        setMessage({
          kind: 'ok',
          text:
            decision === 'approve'
              ? `« ${item.title} » validée et publiée ! Ses prochains chapitres paraîtront directement.`
              : `« ${item.title} » renvoyée au créateur avec vos remarques.`,
        })
        await Promise.all([loadQueue(), onCatalogChanged()])
      }
    } finally {
      setBusyId(null)
    }
  }

  const pendingItems = items.filter((i) => i.status === 'pending_review')
  const reviewedItems = items.filter((i) => i.status !== 'pending_review' && !i.isDemo)

  return (
    <div style={{ paddingBottom: 80 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <a href={back.href} className="back-link" onClick={(e) => followInternalLink(e, back.onBack)}>
            <ArrowLeft size={16} aria-hidden="true" />
            {back.label}
          </a>
          <div className="studio-dash-hero-row">
            <div>
              <span className="section-kicker">WEB LABEL · MODÉRATION 1RE PUBLICATION</span>
              <h1>File de validation Web Label</h1>
              <p>
                Contrôlez la qualité et l’authenticité de chaque nouvelle œuvre avant sa première mise en ligne. Une fois
                approuvée, les chapitres suivants et les révisions tarifaires paraissent directement.
              </p>
            </div>
            {isAdmin && (
              <button type="button" className="btn-secondary" onClick={() => void loadQueue()}>
                <RefreshCw size={15} aria-hidden="true" />
                Actualiser
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          {!authReady ? (
            <div className="panel-card studio-empty-card">
              <p style={{ margin: 0 }}>Vérification des droits Web Label…</p>
            </div>
          ) : !isAdmin ? (
            <div className="panel-card studio-empty-card">
              <ShieldCheck size={28} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <h2>Accès réservé à l’équipe Web Label</h2>
              <p>
                Cette page est protégée côté serveur et réservée aux modérateurs Web Label disposant d’un compte
                administrateur autorisé.
              </p>
            </div>
          ) : (
            <div className="studio-narrow-stack" style={{ maxWidth: 960 }}>
              {message && (
                <div className={message.kind === 'warn' ? 'price-guard-error' : 'price-guard-ok'} role="status">
                  <span>{message.text}</span>
                </div>
              )}

              <div className="studio-page-card">
                <div className="studio-page-head">
                  <h2>En attente de 1re validation ({pendingItems.length})</h2>
                  <p>Inspectez les planches dans le lecteur sécurisé puis approuvez ou demandez des retouches.</p>
                </div>

                {loading ? (
                  <p className="studio-empty-inline">Chargement de la file de validation…</p>
                ) : pendingItems.length === 0 ? (
                  <p className="studio-empty-inline">Aucune nouvelle œuvre en attente de validation pour le moment.</p>
                ) : (
                  <div className="studio-works-list">
                    {pendingItems.map((item) => (
                      <article key={item.id} className="studio-work-card">
                        <div className="studio-work-card-cover">
                          <img src={item.coverUrl} alt="" width={160} height={240} />
                        </div>
                        <div className="studio-work-card-body">
                          <div className="studio-topbar-badges">
                            <span className="studio-status-pill is-pending">1re validation requise</span>
                            <span className="studio-pricing-mini">
                              {formatWorkChaptersPriceSummary(item.chapters)}
                            </span>
                          </div>
                          <h3 className="studio-work-card-title">{item.title}</h3>
                          <p className="studio-work-card-meta">
                            <span>Par {item.creatorName}</span>
                            <span>·</span>
                            <span>{item.genre}</span>
                            <span>·</span>
                            <span>
                              {item.chapterCount} ch. · {item.pageCount} planches
                            </span>
                          </p>
                          {item.summary && <p className="studio-revision-reason">{item.summary}</p>}

                          <div className="tc-field">
                            <label htmlFor={`review-note-${item.id}`}>Note éditoriale Web Label (visible par le créateur)</label>
                            <textarea
                              id={`review-note-${item.id}`}
                              rows={2}
                              placeholder="Ex. Planches conformes et nettes — validée pour publication."
                              value={notes[item.id] ?? ''}
                              onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                            />
                          </div>

                          <div className="studio-work-card-actions">
                            <button
                              type="button"
                              className="btn-secondary studio-card-btn"
                              onClick={() =>
                                onPreviewWork({
                                  id: item.id,
                                  title: item.title,
                                  creator: item.creatorName,
                                  country: '',
                                  genre: item.genre,
                                  format: 'Série',
                                  language: 'Français',
                                  price: 0,
                                  pricingModel: 'purchase',
                                  chapters: Math.max(item.chapterCount, 1),
                                  pages: Math.max(item.pageCount, 1),
                                  description: item.summary,
                                  longDescription: item.summary,
                                  art: 'coral',
                                  mark: '✦',
                                  coverImage: item.coverUrl,
                                  is_demo: item.isDemo,
                                  customChapters: item.chapters.map((c) => ({
                                    id: c.id,
                                    chapterNumber: c.chapterNumber,
                                    title: c.title,
                                    summary: c.summary,
                                    isFree: c.isFree,
                                    priceAmount: c.priceAmount,
                                    priceCurrency: c.priceCurrency,
                                    freePreviewPages: c.freePreviewPages,
                                    plateCount: c.plateCount,
                                    plates: [],
                                  })),
                                })
                              }
                            >
                              <BookOpen size={15} aria-hidden="true" />
                              Inspecter les planches
                            </button>
                            <button
                              type="button"
                              className="btn-primary studio-card-btn"
                              disabled={busyId === item.id}
                              onClick={() => void handleDecision(item, 'approve')}
                            >
                              <CheckCircle2 size={15} aria-hidden="true" />
                              Valider et publier
                            </button>
                            <button
                              type="button"
                              className="btn-ghost studio-danger-btn studio-card-btn"
                              disabled={busyId === item.id}
                              onClick={() => void handleDecision(item, 'reject')}
                            >
                              <XCircle size={15} aria-hidden="true" />
                              Demander des corrections
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>

              {reviewedItems.length > 0 && (
                <div className="studio-page-card">
                  <div className="studio-page-head">
                    <h2>Œuvres créateurs déjà traitées ({reviewedItems.length})</h2>
                  </div>
                  <div className="studio-revision-list">
                    {reviewedItems.map((item) => (
                      <div key={item.id} className="studio-revision-item">
                        <div className="studio-revision-top">
                          <strong>
                            {item.title} — {item.creatorName}
                          </strong>
                          <span
                            className={`studio-status-pill ${item.status === 'published' ? 'is-published' : 'is-draft'}`}
                          >
                            {item.status === 'published' ? 'Validée' : item.status === 'rejected' ? 'À corriger' : 'Brouillon'}
                          </span>
                        </div>
                        {item.reviewNote && <p className="studio-revision-reason">{item.reviewNote}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
