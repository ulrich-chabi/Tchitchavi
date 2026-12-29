import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  LogIn,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Work } from '../data/demoWorks'
import { formatChapterPrice, normalizeSearchText } from '../data/i18n'
import { formatWorkChaptersPriceSummary, type StudioWorkStatus } from '../data/studioTypes'
import {
  fetchAdminReviewQueue,
  submitAdminReviewDecision,
  type AdminReviewItem,
  type UserProfile,
} from '../lib/n2Api'
import { followInternalLink, genreClass, type BackTarget } from '../lib/routing'

type AdminModerationPageProps = {
  authReady: boolean
  profile: UserProfile | null
  back: BackTarget
  onPreviewWork: (work: Work, chapterIndex?: number) => void
  onOpenPublicWork: (workId: string) => void
  onRequireAdminAuth: () => void
  onNotify?: (text: string, kind?: 'info' | 'success' | 'warn') => void
  onCatalogChanged: () => Promise<void>
}

type QueueFilter = 'pending_review' | 'rejected' | 'published' | 'draft' | 'all'

const STATUS_PRIORITY: Record<StudioWorkStatus, number> = {
  pending_review: 0,
  rejected: 1,
  published: 2,
  draft: 3,
}

const CHECKLIST_ITEMS = [
  { id: 'plates', label: 'Planches nettes, complètes et dans le bon ordre' },
  { id: 'authenticity', label: 'Œuvre sincère et cohérente (contrôle anti-arnaque)' },
  { id: 'metadata', label: 'Couverture, synopsis et tarifs conformes' },
] as const

const QUICK_REJECTION_REASONS = [
  {
    chip: 'Planches floues',
    sentence: 'Certaines planches sont floues ou coupées : merci d’importer une version nette.',
  },
  {
    chip: 'Pages blanches',
    sentence: 'Des pages blanches ou vides apparaissent dans le chapitre : merci de les retirer.',
  },
  {
    chip: 'Fiche à ajuster',
    sentence: 'La couverture ou le synopsis ne correspond pas encore aux standards éditoriaux.',
  },
  {
    chip: 'Droits d’auteur',
    sentence: 'Merci de confirmer que vous détenez bien les droits de publication sur ces planches.',
  },
] as const

function formatShortDate(iso: string | null): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return '—'
  }
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return '—'
  }
}

function statusPillLabel(status: StudioWorkStatus): string {
  if (status === 'pending_review') return '1re validation'
  if (status === 'rejected') return 'À corriger'
  if (status === 'published') return 'Validée'
  return 'Brouillon'
}

function statusPillClass(status: StudioWorkStatus): string {
  if (status === 'pending_review') return 'is-pending'
  if (status === 'rejected') return 'is-rejected'
  if (status === 'published') return 'is-published'
  return 'is-draft'
}

function adminItemToWork(item: AdminReviewItem): Work {
  return {
    id: item.id,
    slug: item.slug,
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
    verifiedByWebLabel: Boolean(item.firstApprovedAt),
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
  }
}

export function AdminModerationPage({
  authReady,
  profile,
  back,
  onPreviewWork,
  onOpenPublicWork,
  onRequireAdminAuth,
  onNotify,
  onCatalogChanged,
}: AdminModerationPageProps) {
  const isAdmin = profile?.role === 'admin'
  const [items, setItems] = useState<AdminReviewItem[]>([])
  const [loading, setLoading] = useState(Boolean(isAdmin))
  const [includeDemo, setIncludeDemo] = useState(false)
  const [statusFilter, setStatusFilter] = useState<QueueFilter>('pending_review')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string>('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [checks, setChecks] = useState<Record<string, Record<string, boolean>>>({})
  const [busyId, setBusyId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null)
  const initialFilterAdjustedRef = useRef(false)
  const noteInputRef = useRef<HTMLTextAreaElement>(null)

  const applyQueueData = useCallback((list: AdminReviewItem[]) => {
    setItems(list)
    if (!initialFilterAdjustedRef.current) {
      initialFilterAdjustedRef.current = true
      const realItems = list.filter((i) => !i.isDemo)
      const hasPending = realItems.some((i) => i.status === 'pending_review')
      if (!hasPending && realItems.length > 0) {
        setStatusFilter('all')
      }
    }
  }, [])

  const loadQueue = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    try {
      const list = await fetchAdminReviewQueue()
      applyQueueData(list)
    } finally {
      setLoading(false)
    }
  }, [isAdmin, applyQueueData])

  useEffect(() => {
    if (!isAdmin) return
    let active = true
    void fetchAdminReviewQueue()
      .then((list) => {
        if (active) applyQueueData(list)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [isAdmin, applyQueueData])

  const scopedItems = useMemo(
    () => (includeDemo ? items : items.filter((item) => !item.isDemo)),
    [items, includeDemo],
  )

  const counts = useMemo(() => {
    let pending = 0
    let rejected = 0
    let published = 0
    let draft = 0
    for (const item of scopedItems) {
      if (item.status === 'pending_review') pending += 1
      else if (item.status === 'rejected') rejected += 1
      else if (item.status === 'published') published += 1
      else draft += 1
    }
    return { pending, rejected, published, draft, all: scopedItems.length }
  }, [scopedItems])

  const filteredItems = useMemo(() => {
    const q = normalizeSearchText(searchQuery)
    return scopedItems
      .filter((item) => {
        if (statusFilter !== 'all' && item.status !== statusFilter) return false
        if (q) {
          const hay = normalizeSearchText(`${item.title} ${item.creatorName} ${item.genre} ${item.summary}`)
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        const pDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]
        if (pDiff !== 0) return pDiff
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      })
  }, [scopedItems, statusFilter, searchQuery])

  const selectedItem = useMemo(() => {
    if (filteredItems.length === 0) return null
    return filteredItems.find((i) => i.id === selectedId) ?? filteredItems[0]
  }, [filteredItems, selectedId])

  const selectedNote = selectedItem ? notes[selectedItem.id] ?? '' : ''
  const selectedChecks = selectedItem ? checks[selectedItem.id] ?? {} : {}
  const checkedCount = CHECKLIST_ITEMS.filter((c) => selectedChecks[c.id]).length

  const toggleCheck = (workId: string, checkId: string) => {
    setChecks((prev) => ({
      ...prev,
      [workId]: {
        ...(prev[workId] ?? {}),
        [checkId]: !prev[workId]?.[checkId],
      },
    }))
  }

  const appendQuickReason = (workId: string, sentence: string) => {
    setMessage(null)
    setNotes((prev) => {
      const current = (prev[workId] ?? '').trim()
      if (current.includes(sentence)) return prev
      return {
        ...prev,
        [workId]: current ? `${current}\n${sentence}` : sentence,
      }
    })
  }

  const handleDecision = async (item: AdminReviewItem, decision: 'approve' | 'reject') => {
    const noteText = (notes[item.id] ?? '').trim()

    if (decision === 'reject' && !noteText) {
      setMessage({
        kind: 'warn',
        text: 'Précisez au créateur ce qu’il doit corriger avant de renvoyer la série (ou cliquez sur un motif rapide ci-dessous).',
      })
      noteInputRef.current?.focus()
      return
    }

    if (decision === 'approve' && item.pageCount <= 0 && !item.isDemo) {
      setMessage({
        kind: 'warn',
        text: 'Impossible d’approuver une série sans aucune planche importée.',
      })
      return
    }

    setBusyId(item.id)
    setMessage(null)
    try {
      const res = await submitAdminReviewDecision(item.id, decision, noteText)
      if (res.error) {
        setMessage({ kind: 'warn', text: res.error })
      } else {
        const text =
          decision === 'approve'
            ? `« ${item.title} » validée et publiée. Les prochains chapitres paraîtront directement.`
            : `« ${item.title} » renvoyée au créateur avec vos remarques éditoriales.`
        setMessage({ kind: 'ok', text })
        onNotify?.(text, 'success')
        await Promise.all([loadQueue(), onCatalogChanged()])
      }
    } finally {
      setBusyId(null)
    }
  }

  const selectedWorkPreview = useMemo(
    () => (selectedItem ? adminItemToWork(selectedItem) : null),
    [selectedItem],
  )

  return (
    <div className="admin-page">
      <section className="page-hero-compact">
        <div className="tc-container">
          <a href={back.href} className="back-link" onClick={(e) => followInternalLink(e, back.onBack)}>
            <ArrowLeft size={16} aria-hidden="true" />
            {back.label}
          </a>

          <div className="studio-dash-hero-row">
            <div>
              <span className="section-kicker">WEB LABEL · BUREAU DE MODÉRATION</span>
              <h1>Contrôle qualité &amp; 1re publication</h1>
              <p>
                Examinez chaque nouvelle série chapitre par chapitre avant sa mise en ligne publique. Une fois validée,
                les épisodes suivants et les révisions tarifaires paraissent directement.
              </p>
            </div>

            {isAdmin && (
              <div className="admin-hero-actions">
                <button
                  type="button"
                  className={`chip-btn ${includeDemo ? 'is-active' : ''}`}
                  aria-pressed={includeDemo}
                  onClick={() => setIncludeDemo((prev) => !prev)}
                >
                  Catalogue démo
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={loading}
                  onClick={() => void loadQueue()}
                >
                  <RefreshCw size={15} className={loading ? 'admin-spin' : undefined} aria-hidden="true" />
                  Actualiser
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          {!authReady ? (
            <div className="panel-card studio-empty-card">
              <p style={{ margin: 0 }}>Vérification des droits administrateur Web Label…</p>
            </div>
          ) : !profile ? (
            <div className="panel-card studio-empty-card admin-guard-card">
              <ShieldCheck size={30} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <h2>Connexion administrateur Web Label requise</h2>
              <p>
                Connectez-vous avec votre compte modérateur Web Label pour inspecter les planches en attente et valider
                les nouvelles séries créateurs.
              </p>
              <button type="button" className="btn-primary" onClick={onRequireAdminAuth}>
                <LogIn size={16} aria-hidden="true" />
                Se connecter au bureau Web Label
              </button>
            </div>
          ) : !isAdmin ? (
            <div className="panel-card studio-empty-card admin-guard-card">
              <ShieldCheck size={30} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <h2>Accès réservé à l’équipe Web Label</h2>
              <p>
                Cette interface est protégée côté serveur et réservée aux modérateurs Web Label disposant d’un rôle
                administrateur autorisé.
              </p>
              <a
                href={back.href}
                className="btn-secondary"
                onClick={(e) => followInternalLink(e, back.onBack)}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                {back.label}
              </a>
            </div>
          ) : (
            <div className="admin-workspace">
              {/* 1. REAL KPI METRICS ROW (CLICKABLE FILTERS) */}
              <div className="admin-kpi-grid" role="group" aria-label="Indicateurs de la file Web Label">
                <button
                  type="button"
                  className={`admin-kpi-card ${statusFilter === 'pending_review' ? 'is-selected' : ''} ${counts.pending > 0 ? 'has-alert' : ''}`}
                  aria-pressed={statusFilter === 'pending_review'}
                  onClick={() => setStatusFilter('pending_review')}
                >
                  <span className="admin-kpi-label">
                    <Clock size={14} aria-hidden="true" />
                    À valider
                  </span>
                  <strong className="admin-kpi-value">{counts.pending}</strong>
                  <span className="admin-kpi-sub">1re publication en attente</span>
                </button>

                <button
                  type="button"
                  className={`admin-kpi-card admin-kpi-card--warn ${statusFilter === 'rejected' ? 'is-selected' : ''}`}
                  aria-pressed={statusFilter === 'rejected'}
                  onClick={() => setStatusFilter('rejected')}
                >
                  <span className="admin-kpi-label">
                    <AlertTriangle size={14} aria-hidden="true" />
                    À corriger
                  </span>
                  <strong className="admin-kpi-value">{counts.rejected}</strong>
                  <span className="admin-kpi-sub">Retours envoyés aux créateurs</span>
                </button>

                <button
                  type="button"
                  className={`admin-kpi-card admin-kpi-card--ok ${statusFilter === 'published' ? 'is-selected' : ''}`}
                  aria-pressed={statusFilter === 'published'}
                  onClick={() => setStatusFilter('published')}
                >
                  <span className="admin-kpi-label">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Validées
                  </span>
                  <strong className="admin-kpi-value">{counts.published}</strong>
                  <span className="admin-kpi-sub">En ligne sur Afrocomics</span>
                </button>

                <button
                  type="button"
                  className={`admin-kpi-card ${statusFilter === 'draft' ? 'is-selected' : ''}`}
                  aria-pressed={statusFilter === 'draft'}
                  onClick={() => setStatusFilter('draft')}
                >
                  <span className="admin-kpi-label">
                    <FileText size={14} aria-hidden="true" />
                    Brouillons
                  </span>
                  <strong className="admin-kpi-value">{counts.draft}</strong>
                  <span className="admin-kpi-sub">En préparation privée</span>
                </button>
              </div>

              {/* 2. FEEDBACK BANNER */}
              {message && (
                <div
                  className={message.kind === 'warn' ? 'price-guard-error' : 'price-guard-ok'}
                  role="status"
                  style={{ justifyContent: 'space-between' }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    {message.kind === 'warn' ? (
                      <AlertTriangle size={16} aria-hidden="true" />
                    ) : (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    )}
                    {message.text}
                  </span>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ minHeight: 30, padding: '0 8px' }}
                    aria-label="Fermer le message"
                    onClick={() => setMessage(null)}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* 3. FILTER TABS & SEARCH TOOLBAR */}
              <div className="admin-toolbar">
                <div className="format-chips" role="group" aria-label="Filtrer la file par statut">
                  {(
                    [
                      { key: 'pending_review', label: `À valider (${counts.pending})` },
                      { key: 'rejected', label: `À corriger (${counts.rejected})` },
                      { key: 'published', label: `Validées (${counts.published})` },
                      { key: 'draft', label: `Brouillons (${counts.draft})` },
                      { key: 'all', label: `Toutes (${counts.all})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      className={`chip-btn ${statusFilter === tab.key ? 'is-active' : ''}`}
                      aria-pressed={statusFilter === tab.key}
                      onClick={() => setStatusFilter(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <label className="search-box admin-search-box" aria-label="Rechercher une série ou un créateur">
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="search"
                    placeholder="Série, créateur ou genre…"
                    autoCorrect="off"
                    spellCheck={false}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Effacer la recherche"
                      onClick={() => setSearchQuery('')}
                      style={{ border: 0, background: 'transparent', padding: 4, display: 'grid', placeItems: 'center' }}
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  )}
                </label>
              </div>

              {/* 4. MASTER-DETAIL EDITORIAL MODERATION DESK */}
              {loading && items.length === 0 ? (
                <div className="panel-card studio-empty-card">
                  <p style={{ margin: 0 }}>Chargement des dossiers de modération…</p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="panel-card studio-empty-card">
                  <CheckCircle2 size={28} style={{ color: 'var(--status-success)' }} aria-hidden="true" />
                  <h2>
                    {statusFilter === 'pending_review' && !searchQuery
                      ? 'File de validation à jour'
                      : 'Aucun dossier dans cette vue'}
                  </h2>
                  <p>
                    {statusFilter === 'pending_review' && !searchQuery
                      ? 'Aucune nouvelle série créateur n’attend actuellement sa 1re validation Web Label.'
                      : 'Essayez un autre filtre ou affichez toutes les séries créateurs.'}
                  </p>
                  {statusFilter !== 'all' || searchQuery ? (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setStatusFilter('all')
                        setSearchQuery('')
                      }}
                    >
                      Voir toutes les séries ({counts.all})
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="admin-desk">
                  {/* LEFT COLUMN: SCANNABLE QUEUE */}
                  <aside className="admin-queue" aria-label="Liste des dossiers">
                    <div className="admin-queue-head">
                      <span>Dossiers ({filteredItems.length})</span>
                    </div>
                    <div className="admin-queue-list">
                      {filteredItems.map((item) => {
                        const isSelected = selectedItem?.id === item.id
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`admin-queue-item ${isSelected ? 'is-active' : ''}`}
                            aria-current={isSelected ? 'true' : undefined}
                            onClick={() => {
                              setSelectedId(item.id)
                              setMessage(null)
                            }}
                          >
                            <span className="admin-queue-cover" aria-hidden="true">
                              <img src={item.coverUrl} alt="" width={96} height={144} />
                            </span>
                            <span className="admin-queue-body">
                              <span className="admin-queue-top">
                                <span className={`studio-status-pill ${statusPillClass(item.status)}`}>
                                  {statusPillLabel(item.status)}
                                </span>
                                {item.isDemo && <span className="demo-stamp">Démo</span>}
                              </span>
                              <strong className="admin-queue-title">{item.title}</strong>
                              <span className="admin-queue-meta">
                                {item.creatorName} · {item.genre}
                              </span>
                              <span className="admin-queue-stats">
                                {item.chapters.length} ch. · {item.pageCount} pl. · {formatShortDate(item.updatedAt)}
                              </span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </aside>

                  {/* RIGHT COLUMN: INSPECTION DOSSIER */}
                  {selectedItem && selectedWorkPreview && (
                    <article className="admin-dossier" aria-label={`Dossier ${selectedItem.title}`}>
                      {/* A. DOSSIER HEADER */}
                      <div className="admin-dossier-head">
                        <div className="admin-dossier-cover">
                          <img src={selectedItem.coverUrl} alt="" width={216} height={324} />
                        </div>

                        <div className="admin-dossier-info">
                          <div className="studio-topbar-badges">
                            <span className={`studio-status-pill ${statusPillClass(selectedItem.status)}`}>
                              {statusPillLabel(selectedItem.status)}
                            </span>
                            <span className={genreClass(selectedItem.genre)}>{selectedItem.genre}</span>
                            <span className="studio-pricing-mini">
                              {formatWorkChaptersPriceSummary(selectedItem.chapters)}
                            </span>
                            {selectedItem.isDemo && <span className="demo-stamp">Catalogue démo</span>}
                          </div>

                          <h2>{selectedItem.title}</h2>

                          <div className="admin-dossier-meta">
                            <span>
                              Créateur : <strong>{selectedItem.creatorName}</strong>
                            </span>
                            <span>
                              Mis à jour le <strong>{formatDateTime(selectedItem.updatedAt)}</strong>
                            </span>
                            {selectedItem.firstApprovedAt && (
                              <span>
                                1re validation : <strong>{formatShortDate(selectedItem.firstApprovedAt)}</strong>
                              </span>
                            )}
                          </div>

                          <p className="admin-dossier-summary">
                            {selectedItem.summary.trim() || 'Aucun synopsis renseigné par le créateur.'}
                          </p>

                          <div className="admin-dossier-quick-actions">
                            <button
                              type="button"
                              className="btn-secondary studio-card-btn"
                              disabled={selectedItem.pageCount <= 0 && !selectedItem.isDemo}
                              onClick={() => onPreviewWork(selectedWorkPreview, 0)}
                            >
                              <BookOpen size={15} aria-hidden="true" />
                              Inspecter Ch. 1
                            </button>

                            {selectedItem.status === 'published' && (
                              <button
                                type="button"
                                className="btn-ghost studio-card-btn"
                                onClick={() => onOpenPublicWork(selectedItem.id)}
                              >
                                <ExternalLink size={15} aria-hidden="true" />
                                Page publique
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* B. CHAPTER-BY-CHAPTER INSPECTION TABLE */}
                      <section className="admin-section-block" aria-label="Chapitres de la série">
                        <div className="admin-section-head">
                          <h3>Chapitres ({selectedItem.chapters.length})</h3>
                          <span className="admin-section-meta">
                            {selectedItem.pageCount} planche{selectedItem.pageCount > 1 ? 's' : ''} au total
                          </span>
                        </div>

                        {selectedItem.chapters.length === 0 ? (
                          <p className="studio-empty-inline">Aucun chapitre enregistré dans cette série.</p>
                        ) : (
                          <div className="admin-chapters-list">
                            {selectedItem.chapters.map((ch, idx) => {
                              const priceLabel =
                                ch.isFree || ch.priceAmount <= 0
                                  ? 'Gratuit'
                                  : formatChapterPrice(ch.priceAmount, ch.priceCurrency)
                              const isEmptyChapter = ch.plateCount <= 0 && !selectedItem.isDemo

                              return (
                                <div key={ch.id} className="admin-chapter-row">
                                  <div className="admin-chapter-main">
                                    <span className="chapter-num">CH.{String(ch.chapterNumber).padStart(2, '0')}</span>
                                    <div className="admin-chapter-copy">
                                      <strong>{ch.title}</strong>
                                      <span className="admin-chapter-sub">
                                        <span
                                          className={`studio-status-pill ${ch.status === 'published' ? 'is-published' : 'is-draft'}`}
                                        >
                                          {ch.status === 'published' ? 'Publié' : 'Brouillon'}
                                        </span>
                                        <span className={isEmptyChapter ? 'admin-warn-text' : undefined}>
                                          {ch.plateCount} planche{ch.plateCount > 1 ? 's' : ''}
                                        </span>
                                        <span>{priceLabel}</span>
                                        {!ch.isFree && ch.priceAmount > 0 && ch.freePreviewPages > 0 && (
                                          <span>Aperçu {ch.freePreviewPages} p.</span>
                                        )}
                                      </span>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    className="btn-secondary studio-card-btn"
                                    disabled={isEmptyChapter}
                                    title={isEmptyChapter ? 'Chapitre sans planche importée' : `Inspecter ${ch.title}`}
                                    onClick={() => onPreviewWork(selectedWorkPreview, idx)}
                                  >
                                    <BookOpen size={14} aria-hidden="true" />
                                    Inspecter
                                  </button>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </section>

                      {/* C. WEB LABEL 3-POINT EDITORIAL CHECKLIST (FOR REVIEWABLE WORKS) */}
                      {(selectedItem.status === 'pending_review' || selectedItem.status === 'rejected') && (
                        <section className="admin-section-block" aria-label="Points de contrôle Web Label">
                          <div className="admin-section-head">
                            <h3>Points de contrôle Web Label</h3>
                            <span className="admin-section-meta">
                              {checkedCount} / {CHECKLIST_ITEMS.length} vérifiés
                            </span>
                          </div>
                          <div className="admin-checklist">
                            {CHECKLIST_ITEMS.map((entry) => {
                              const checked = Boolean(selectedChecks[entry.id])
                              return (
                                <label
                                  key={entry.id}
                                  className={`admin-check-item ${checked ? 'is-checked' : ''}`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleCheck(selectedItem.id, entry.id)}
                                  />
                                  <span className="admin-check-box" aria-hidden="true">
                                    {checked && <Check size={12} />}
                                  </span>
                                  <span>{entry.label}</span>
                                </label>
                              )
                            })}
                          </div>
                        </section>
                      )}

                      {/* D. EDITORIAL DECISION PANEL */}
                      <section className="admin-section-block admin-decision-block" aria-label="Décision éditoriale">
                        <div className="admin-section-head">
                          <h3>Décision Web Label</h3>
                          {selectedItem.status === 'published' && selectedItem.firstApprovedAt && (
                            <span className="chapter-badge-free">
                              Approuvée le {formatShortDate(selectedItem.firstApprovedAt)}
                            </span>
                          )}
                        </div>

                        {selectedItem.reviewNote && (
                          <div className="admin-prev-note">
                            <span className="section-kicker">DERNIÈRE NOTE TRANSMISE AU CRÉATEUR</span>
                            <p>{selectedItem.reviewNote}</p>
                          </div>
                        )}

                        {selectedItem.status === 'draft' ? (
                          <div className="weblabel-review-box">
                            <Clock size={16} aria-hidden="true" />
                            <span>
                              Brouillon privé en cours de préparation par le créateur. Vous pourrez le valider ou
                              demander des retouches dès qu’il l’aura soumis à Web Label.
                            </span>
                          </div>
                        ) : (
                          <>
                            <div className="tc-field">
                              <label htmlFor={`review-note-${selectedItem.id}`}>
                                Note éditoriale Web Label (visible par le créateur)
                              </label>
                              <textarea
                                ref={noteInputRef}
                                id={`review-note-${selectedItem.id}`}
                                rows={3}
                                placeholder="Ex. Planches nettes et cohérentes — validée pour publication."
                                value={selectedNote}
                                onChange={(e) =>
                                  setNotes((prev) => ({ ...prev, [selectedItem.id]: e.target.value }))
                                }
                              />
                            </div>

                            <div className="admin-quick-reasons" role="group" aria-label="Motifs rapides de correction">
                              <span className="admin-quick-label">Motifs rapides :</span>
                              {QUICK_REJECTION_REASONS.map((reason) => (
                                <button
                                  key={reason.chip}
                                  type="button"
                                  className="admin-reason-chip"
                                  onClick={() => appendQuickReason(selectedItem.id, reason.sentence)}
                                >
                                  + {reason.chip}
                                </button>
                              ))}
                            </div>

                            <div className="admin-decision-actions">
                              {selectedItem.status !== 'published' && (
                                <button
                                  type="button"
                                  className="btn-primary"
                                  disabled={busyId === selectedItem.id || (selectedItem.pageCount <= 0 && !selectedItem.isDemo)}
                                  onClick={() => void handleDecision(selectedItem, 'approve')}
                                >
                                  <CheckCircle2 size={16} aria-hidden="true" />
                                  {busyId === selectedItem.id ? 'Validation…' : 'Valider et publier'}
                                </button>
                              )}

                              <button
                                type="button"
                                className="btn-ghost studio-danger-btn"
                                disabled={busyId === selectedItem.id}
                                onClick={() => void handleDecision(selectedItem, 'reject')}
                              >
                                <XCircle size={16} aria-hidden="true" />
                                {selectedItem.status === 'published'
                                  ? 'Retirer et demander des corrections'
                                  : 'Demander des corrections'}
                              </button>
                            </div>
                          </>
                        )}
                      </section>
                    </article>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
