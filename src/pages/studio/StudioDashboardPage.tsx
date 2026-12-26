import { ArrowRight, BookOpen, Eye, FileText, FolderPlus, Layers, LogIn, Plus, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Work } from '../../data/demoWorks'
import {
  formatWorkChaptersPriceSummary,
  studioProjectToWork,
  studioStatusClass,
  studioStatusLabel,
  type StudioProject,
} from '../../data/studioTypes'
import {
  ACCOUNT_PATH,
  followInternalLink,
  STUDIO_RULES_PATH,
  studioWorkChaptersPath,
  studioWorkPath,
} from '../../lib/routing'

type StudioDashboardPageProps = {
  isSupabaseConfigured: boolean
  isSignedIn: boolean
  studioLoading: boolean
  projects: StudioProject[]
  storageWarning: string | null
  onGoAccount: () => void
  onCreateProject: () => Promise<StudioProject>
  onOpenWorkEditor: (workId: string) => void
  onOpenWorkChapters: (workId: string) => void
  onOpenRules: () => void
  onOpenPublicWork: (work: Work) => void
}

type StatusFilter = 'all' | 'draft' | 'pending_review' | 'published'

function formatUpdatedDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts))
  } catch {
    return 'récemment'
  }
}

export function StudioDashboardPage({
  isSupabaseConfigured,
  isSignedIn,
  studioLoading,
  projects,
  storageWarning,
  onGoAccount,
  onCreateProject,
  onOpenWorkEditor,
  onOpenWorkChapters,
  onOpenRules,
  onOpenPublicWork,
}: StudioDashboardPageProps) {
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const filtered = useMemo(() => {
    if (filter === 'all') return projects
    if (filter === 'draft') return projects.filter((p) => p.status === 'draft' || p.status === 'rejected')
    return projects.filter((p) => p.status === filter)
  }, [projects, filter])

  const draftCount = projects.filter((p) => p.status === 'draft' || p.status === 'rejected').length
  const pendingCount = projects.filter((p) => p.status === 'pending_review').length
  const publishedCount = projects.filter((p) => p.status === 'published').length

  const handleCreate = async () => {
    setCreating(true)
    setCreateError(null)
    try {
      const created = await onCreateProject()
      onOpenWorkEditor(created.id)
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Impossible de créer cette série.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <div className="studio-dash-hero-row">
            <div>
              <span className="section-kicker">ESPACE CRÉATEUR · VENTE PAR CHAPITRE</span>
              <h1>Mes séries</h1>
              <p>
                Lancez dès votre Chapitre 1, fixez librement le prix de chaque épisode (F CFA, € ou $) et récupérez un
                lien de vente partageable pour vos réseaux et publicités.
              </p>
            </div>

            <div className="studio-dash-hero-actions">
              <a
                href={STUDIO_RULES_PATH}
                className="btn-secondary"
                onClick={(e) => followInternalLink(e, onOpenRules)}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                Comment ça marche
              </a>
              {(!isSupabaseConfigured || isSignedIn) && (
                <button type="button" className="btn-primary" disabled={creating} onClick={() => void handleCreate()}>
                  <Plus size={16} aria-hidden="true" />
                  {creating ? 'Création…' : 'Nouvelle série'}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          {storageWarning && (
            <div className="weblabel-review-box" role="alert" style={{ marginBottom: 20 }}>
              <ShieldCheck size={17} aria-hidden="true" />
              <span>{storageWarning}</span>
            </div>
          )}

          {createError && (
            <div className="price-guard-error" role="alert" style={{ marginBottom: 20 }}>
              <span>{createError}</span>
            </div>
          )}

          {isSupabaseConfigured && !isSignedIn ? (
            <div className="panel-card studio-empty-card">
              <LogIn size={28} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <h2>Connectez-vous pour ouvrir votre Espace Créateur</h2>
              <p>
                Publiez vos chapitres (images ou PDF), fixez vos propres prix en F CFA, € ou $, et générez vos liens de
                vente directs en temps réel.
              </p>
              <a
                href={ACCOUNT_PATH}
                className="btn-primary"
                onClick={(e) => followInternalLink(e, onGoAccount)}
              >
                <LogIn size={16} aria-hidden="true" />
                Se connecter / Créer un compte
              </a>
            </div>
          ) : studioLoading ? (
            <div className="panel-card studio-empty-card">
              <p style={{ margin: 0 }}>Chargement de vos séries depuis Supabase…</p>
            </div>
          ) : (
            <>
              <div className="studio-dash-toolbar">
                <div className="format-chips" role="group" aria-label="Filtrer mes séries par statut">
                  <button
                    type="button"
                    className={`chip-btn ${filter === 'all' ? 'is-active' : ''}`}
                    aria-pressed={filter === 'all'}
                    onClick={() => setFilter('all')}
                  >
                    Toutes ({projects.length})
                  </button>
                  <button
                    type="button"
                    className={`chip-btn ${filter === 'draft' ? 'is-active' : ''}`}
                    aria-pressed={filter === 'draft'}
                    onClick={() => setFilter('draft')}
                  >
                    Brouillons ({draftCount})
                  </button>
                  {pendingCount > 0 && (
                    <button
                      type="button"
                      className={`chip-btn ${filter === 'pending_review' ? 'is-active' : ''}`}
                      aria-pressed={filter === 'pending_review'}
                      onClick={() => setFilter('pending_review')}
                    >
                      En vérification ({pendingCount})
                    </button>
                  )}
                  <button
                    type="button"
                    className={`chip-btn ${filter === 'published' ? 'is-active' : ''}`}
                    aria-pressed={filter === 'published'}
                    onClick={() => setFilter('published')}
                  >
                    Publiées ({publishedCount})
                  </button>
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="panel-card studio-empty-card">
                  <FolderPlus size={28} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  <h2>{projects.length === 0 ? 'Créez votre première série' : 'Aucune série dans cette vue'}</h2>
                  <p>
                    {projects.length === 0
                      ? 'Importez vos planches (images ou PDF), choisissez le prix de votre Chapitre 1 et partagez votre lien de vente directement.'
                      : 'Changez de filtre ou démarrez une nouvelle série en brouillon.'}
                  </p>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={creating}
                    onClick={() => void handleCreate()}
                  >
                    <Plus size={16} aria-hidden="true" />
                    {creating ? 'Création…' : 'Créer une série'}
                  </button>
                </div>
              ) : (
                <div className="studio-works-list">
                  {filtered.map((item) => {
                    const totalPlates = item.chapters.reduce((sum, ch) => sum + ch.plates.length, 0)
                    const publishedCh = item.chapters.filter((ch) => ch.status === 'published').length
                    const liveWork = item.status === 'published' ? studioProjectToWork(item) : null

                    return (
                      <article key={item.id} className="studio-work-card">
                        <a
                          href={studioWorkPath(item.id)}
                          className="studio-work-card-cover"
                          aria-label={`Ouvrir ${item.title.trim() || 'Nouvelle série'}`}
                          onClick={(e) => followInternalLink(e, () => onOpenWorkEditor(item.id))}
                        >
                          <img src={item.coverImage} alt="" width={160} height={240} />
                        </a>

                        <div className="studio-work-card-body">
                          <div className="studio-topbar-badges">
                            <span className={`studio-status-pill ${studioStatusClass(item.status)}`}>
                              {studioStatusLabel(item.status)}
                            </span>
                            <span className="studio-pricing-mini">
                              {formatWorkChaptersPriceSummary(item.chapters)}
                            </span>
                            <span className="studio-autosave">Modifié le {formatUpdatedDate(item.updatedAt)}</span>
                          </div>

                          <h2 className="studio-work-card-title">
                            <a
                              href={studioWorkPath(item.id)}
                              onClick={(e) => followInternalLink(e, () => onOpenWorkEditor(item.id))}
                            >
                              {item.title.trim() || 'Sans titre'}
                            </a>
                          </h2>

                          <p className="studio-work-card-meta">
                            <span>{item.genre}</span>
                            <span>·</span>
                            <span>
                              {item.chapters.length} chapitre{item.chapters.length > 1 ? 's' : ''} ({publishedCh}{' '}
                              publié{publishedCh > 1 ? 's' : ''})
                            </span>
                            <span>·</span>
                            <span>
                              {totalPlates} planche{totalPlates > 1 ? 's' : ''}
                            </span>
                          </p>

                          {item.status === 'rejected' && item.reviewNote && (
                            <div className="weblabel-review-box" style={{ padding: '8px 12px' }}>
                              <ShieldCheck size={15} aria-hidden="true" />
                              <span>Retour Web Label : {item.reviewNote}</span>
                            </div>
                          )}

                          <div className="studio-work-card-actions">
                            <a
                              href={studioWorkPath(item.id)}
                              className="btn-secondary studio-card-btn"
                              onClick={(e) => followInternalLink(e, () => onOpenWorkEditor(item.id))}
                            >
                              <FileText size={15} aria-hidden="true" />
                              Fiche série
                            </a>
                            <a
                              href={studioWorkChaptersPath(item.id)}
                              className="btn-primary studio-card-btn"
                              onClick={(e) => followInternalLink(e, () => onOpenWorkChapters(item.id))}
                            >
                              <Layers size={15} aria-hidden="true" />
                              Chapitres & Ventes
                            </a>
                            {liveWork && (
                              <button
                                type="button"
                                className="btn-ghost studio-card-btn"
                                onClick={() => onOpenPublicWork(liveWork)}
                              >
                                <Eye size={15} aria-hidden="true" />
                                Page publique
                                <ArrowRight size={14} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </>
          )}

          <div className="studio-dash-footnote">
            <BookOpen size={15} aria-hidden="true" />
            <span>
              Besoin de revoir la vente par chapitre, les liens de partage publicitaires ou la 1re validation Web Label ?{' '}
              <a href={STUDIO_RULES_PATH} onClick={(e) => followInternalLink(e, onOpenRules)}>
                Consulter le guide créateurs
              </a>
              .
            </span>
          </div>
        </div>
      </section>
    </div>
  )
}
