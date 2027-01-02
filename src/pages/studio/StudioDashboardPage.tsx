import {
  Activity,
  ArrowRight,
  BookOpen,
  Eye,
  FileText,
  FolderPlus,
  Layers,
  LogIn,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Work } from '../../data/catalogTypes'
import { formatChapterPrice, type Currency } from '../../data/i18n'
import {
  formatWorkChaptersPriceSummary,
  studioProjectToWork,
  studioStatusClass,
  studioStatusLabel,
  type PromoCodeRecord,
  type StudioProject,
} from '../../data/studioTypes'
import { isValidMetaPixelId, isValidTikTokPixelId } from '../../lib/creatorPixels'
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
  metaPixelId: string
  tiktokPixelId: string
  promoCodes: PromoCodeRecord[]
  storageWarning: string | null
  onGoAccount: () => void
  onCreateProject: () => Promise<StudioProject>
  onSavePixels: (input: { metaPixelId: string; tiktokPixelId: string }) => Promise<{ error: string | null }>
  onCreatePromo: (input: {
    code: string
    workId: string | null
    discountType: 'percent' | 'fixed'
    discountValue: number
    discountCurrency: Currency
    maxUses: number | null
    expiresAt: string | null
  }) => Promise<{ error: string | null }>
  onTogglePromo: (promoId: string, active: boolean) => Promise<{ error: string | null }>
  onDeletePromo: (promoId: string) => Promise<{ error: string | null }>
  onOpenWorkEditor: (workId: string) => void
  onOpenWorkChapters: (workId: string) => void
  onOpenRules: () => void
  onOpenPublicWork: (work: Work) => void
  onNotify?: (text: string, kind?: 'info' | 'success' | 'warn') => void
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
  metaPixelId,
  tiktokPixelId,
  promoCodes,
  storageWarning,
  onGoAccount,
  onCreateProject,
  onSavePixels,
  onCreatePromo,
  onTogglePromo,
  onDeletePromo,
  onOpenWorkEditor,
  onOpenWorkChapters,
  onOpenRules,
  onOpenPublicWork,
  onNotify,
}: StudioDashboardPageProps) {
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const [metaInput, setMetaInput] = useState(metaPixelId)
  const [tiktokInput, setTiktokInput] = useState(tiktokPixelId)
  const [savingPixels, setSavingPixels] = useState(false)
  const [pixelMsg, setPixelMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const [promoCodeInput, setPromoCodeInput] = useState('')
  const [promoType, setPromoType] = useState<'percent' | 'fixed'>('percent')
  const [promoValue, setPromoValue] = useState('20')
  const [promoCurrency, setPromoCurrency] = useState<Currency>('XOF')
  const [promoWorkId, setPromoWorkId] = useState<string>('')
  const [promoMaxUses, setPromoMaxUses] = useState<string>('')
  const [promoExpires, setPromoExpires] = useState<string>('')
  const [creatingPromo, setCreatingPromo] = useState(false)
  const [promoMsg, setPromoMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const handleSavePixels = async () => {
    if (!isValidMetaPixelId(metaInput)) {
      setPixelMsg({ kind: 'err', text: 'Identifiant Meta Pixel invalide (10 à 20 chiffres attendus).' })
      return
    }
    if (!isValidTikTokPixelId(tiktokInput)) {
      setPixelMsg({ kind: 'err', text: 'Identifiant TikTok Pixel invalide (10 à 30 lettres ou chiffres).' })
      return
    }
    setSavingPixels(true)
    setPixelMsg(null)
    try {
      const res = await onSavePixels({ metaPixelId: metaInput, tiktokPixelId: tiktokInput })
      if (res.error) {
        setPixelMsg({ kind: 'err', text: res.error })
      } else {
        setPixelMsg({ kind: 'ok', text: 'Pixels enregistrés pour vos pages séries et chapitres.' })
        onNotify?.('Pixels publicitaires mis à jour.', 'success')
      }
    } finally {
      setSavingPixels(false)
    }
  }

  const handleCreatePromo = async () => {
    const cleanVal = Math.round(Number(promoValue) || 0)
    const parsedMax = promoMaxUses.trim() ? Math.round(Number(promoMaxUses)) : null
    setCreatingPromo(true)
    setPromoMsg(null)
    try {
      const res = await onCreatePromo({
        code: promoCodeInput,
        workId: promoWorkId || null,
        discountType: promoType,
        discountValue: cleanVal,
        discountCurrency: promoCurrency,
        maxUses: parsedMax,
        expiresAt: promoExpires.trim() ? `${promoExpires}T23:59:59Z` : null,
      })
      if (res.error) {
        setPromoMsg({ kind: 'err', text: res.error })
      } else {
        setPromoCodeInput('')
        setPromoMaxUses('')
        setPromoExpires('')
        setPromoMsg({ kind: 'ok', text: 'Code promo créé et actif immédiatement au paiement.' })
        onNotify?.('Code promo créé.', 'success')
      }
    } finally {
      setCreatingPromo(false)
    }
  }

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
                Importez vos images ou votre PDF, fixez le prix de chaque chapitre en F CFA, € ou $, puis partagez un
                lien de vente direct lisible sur téléphone sans PDF téléchargeable.
              </p>
            </div>

            <div className="studio-dash-hero-actions">
              <a
                href={STUDIO_RULES_PATH}
                className="btn-secondary"
                onClick={(e) => followInternalLink(e, onOpenRules)}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                Guide créateurs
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
              <h2>Connectez-vous pour ouvrir votre espace créateur</h2>
              <p>
                Importez vos planches en images ou PDF, décidez du prix de chaque chapitre en F CFA, € ou $ et récupérez
                vos liens de vente dès la première validation.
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
              <p style={{ margin: 0 }}>Chargement de vos séries…</p>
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
                            <span>
                              {item.chapters.length} chapitre{item.chapters.length > 1 ? 's' : ''} ({publishedCh}{' '}
                              publié{publishedCh > 1 ? 's' : ''})
                            </span>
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

              {/* OUTILS MARKETING & CONVERSION ADS (PIXELS META/TIKTOK + CODES PROMO) */}
              <div className="studio-ads-section">
                <div className="section-header" style={{ marginBottom: 18 }}>
                  <div>
                    <span className="section-kicker">OUTILS PUBLICITAIRES &amp; CONVERSION</span>
                    <h2>Pixels Ads &amp; Codes promo</h2>
                    <p>
                      Suivez vos campagnes Facebook, Instagram ou TikTok et lancez des codes de réduction sur vos
                      chapitres ou packs intégraux.
                    </p>
                  </div>
                </div>

                <div className="studio-ads-grid">
                  {/* CARD 1: META & TIKTOK PIXELS */}
                  <article className="studio-page-card studio-ads-card">
                    <div className="studio-ads-card-head">
                      <Activity size={18} aria-hidden="true" />
                      <h3>Pixels Meta &amp; TikTok</h3>
                    </div>
                    <p className="studio-ads-card-sub">
                      Enregistrez vos identifiants pour mesurer <code>ViewContent</code>, <code>InitiateCheckout</code>{' '}
                      et <code>Purchase</code> sur vos fiches publiques. Aucun script ne charge avant l’accord explicite
                      du visiteur.
                    </p>

                    <div className="tc-field">
                      <label htmlFor="studio-meta-pixel">Meta Pixel ID (Facebook / Instagram)</label>
                      <input
                        id="studio-meta-pixel"
                        type="text"
                        inputMode="numeric"
                        value={metaInput}
                        placeholder="Ex. 123456789012345"
                        maxLength={20}
                        onChange={(e) => setMetaInput(e.target.value)}
                      />
                    </div>

                    <div className="tc-field">
                      <label htmlFor="studio-tiktok-pixel">TikTok Pixel ID</label>
                      <input
                        id="studio-tiktok-pixel"
                        type="text"
                        value={tiktokInput}
                        placeholder="Ex. C8ABCDEF12345678"
                        maxLength={30}
                        onChange={(e) => setTiktokInput(e.target.value)}
                      />
                    </div>

                    {pixelMsg && (
                      <div className={pixelMsg.kind === 'err' ? 'price-guard-error' : 'tc-dialog-notice'} role="status">
                        {pixelMsg.text}
                      </div>
                    )}

                    <button
                      type="button"
                      className="btn-primary"
                      disabled={savingPixels}
                      onClick={() => void handleSavePixels()}
                    >
                      {savingPixels ? 'Enregistrement…' : 'Enregistrer mes pixels'}
                    </button>
                  </article>

                  {/* CARD 2: CREATOR PROMO CODES */}
                  <article className="studio-page-card studio-ads-card">
                    <div className="studio-ads-card-head">
                      <Tag size={18} aria-hidden="true" />
                      <h3>Codes promo créateur</h3>
                    </div>
                    <p className="studio-ads-card-sub">
                      Créez des codes à durée limitée pour vos lancements de Chapitre 1, campagnes Ads ou abonnés.
                      Vérifiés côté serveur avant chaque paiement.
                    </p>

                    <div className="studio-promo-form-grid">
                      <div className="tc-field">
                        <label htmlFor="promo-code-name">Code (majuscules)</label>
                        <input
                          id="promo-code-name"
                          type="text"
                          value={promoCodeInput}
                          placeholder="LANCEMENT20"
                          maxLength={24}
                          onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                        />
                      </div>

                      <div className="tc-field">
                        <label htmlFor="promo-discount-type">Type de remise</label>
                        <select
                          id="promo-discount-type"
                          value={promoType}
                          onChange={(e) => setPromoType(e.target.value as 'percent' | 'fixed')}
                        >
                          <option value="percent">Pourcentage (5 % à 90 %)</option>
                          <option value="fixed">Montant fixe</option>
                        </select>
                      </div>

                      <div className="tc-field">
                        <label htmlFor="promo-discount-val">
                          {promoType === 'percent' ? 'Remise (%)' : 'Montant déduit'}
                        </label>
                        <input
                          id="promo-discount-val"
                          type="number"
                          min={promoType === 'percent' ? 5 : 1}
                          max={promoType === 'percent' ? 90 : undefined}
                          value={promoValue}
                          onChange={(e) => setPromoValue(e.target.value)}
                        />
                      </div>

                      {promoType === 'fixed' && (
                        <div className="tc-field">
                          <label htmlFor="promo-currency">Devise</label>
                          <select
                            id="promo-currency"
                            value={promoCurrency}
                            onChange={(e) => setPromoCurrency(e.target.value as Currency)}
                          >
                            <option value="XOF">F CFA (XOF)</option>
                            <option value="EUR">Euro (€)</option>
                            <option value="USD">Dollar ($)</option>
                          </select>
                        </div>
                      )}

                      <div className="tc-field">
                        <label htmlFor="promo-scope-work">Série ciblée</label>
                        <select
                          id="promo-scope-work"
                          value={promoWorkId}
                          onChange={(e) => setPromoWorkId(e.target.value)}
                        >
                          <option value="">Toutes mes séries</option>
                          {projects.map((proj) => (
                            <option key={proj.id} value={proj.id}>
                              {proj.title.trim() || 'Sans titre'}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="tc-field">
                        <label htmlFor="promo-max-uses">Limite d’utilisations (optionnel)</label>
                        <input
                          id="promo-max-uses"
                          type="number"
                          min={1}
                          value={promoMaxUses}
                          placeholder="Illimité"
                          onChange={(e) => setPromoMaxUses(e.target.value)}
                        />
                      </div>

                      <div className="tc-field">
                        <label htmlFor="promo-expires-at">Date de fin (optionnel)</label>
                        <input
                          id="promo-expires-at"
                          type="date"
                          value={promoExpires}
                          onChange={(e) => setPromoExpires(e.target.value)}
                        />
                      </div>
                    </div>

                    {promoMsg && (
                      <div className={promoMsg.kind === 'err' ? 'price-guard-error' : 'tc-dialog-notice'} role="status">
                        {promoMsg.text}
                      </div>
                    )}

                    <button
                      type="button"
                      className="btn-primary"
                      disabled={creatingPromo || !promoCodeInput.trim()}
                      onClick={() => void handleCreatePromo()}
                    >
                      <Plus size={15} aria-hidden="true" />
                      {creatingPromo ? 'Création…' : 'Créer ce code promo'}
                    </button>

                    {promoCodes.length > 0 && (
                      <div className="studio-promo-list" aria-label="Vos codes promo existants">
                        {promoCodes.map((promo) => {
                          const targetProj = promo.workId ? projects.find((p) => p.id === promo.workId) : null
                          const discountText =
                            promo.discountType === 'percent'
                              ? `-${promo.discountValue} %`
                              : `-${formatChapterPrice(promo.discountValue, promo.discountCurrency)}`
                          return (
                            <div key={promo.id} className="studio-promo-row">
                              <div className="studio-promo-row-info">
                                <div className="studio-promo-row-head">
                                  <strong>{promo.code}</strong>
                                  <span className="studio-pricing-mini">{discountText}</span>
                                  <span className={`studio-status-pill ${promo.active ? 'is-published' : 'is-draft'}`}>
                                    {promo.active ? 'Actif' : 'En pause'}
                                  </span>
                                </div>
                                <span className="studio-promo-row-meta">
                                  {targetProj ? targetProj.title : 'Toutes vos séries'} · {promo.usesCount}
                                  {promo.maxUses !== null ? ` / ${promo.maxUses}` : ''} utilisation
                                  {promo.usesCount > 1 ? 's' : ''}
                                  {promo.expiresAt
                                    ? ` · Fin ${new Intl.DateTimeFormat('fr-FR').format(new Date(promo.expiresAt))}`
                                    : ''}
                                </span>
                              </div>
                              <div className="studio-promo-row-actions">
                                <button
                                  type="button"
                                  className="studio-icon-mini"
                                  aria-label={promo.active ? `Mettre en pause ${promo.code}` : `Réactiver ${promo.code}`}
                                  onClick={() => void onTogglePromo(promo.id, !promo.active)}
                                >
                                  {promo.active ? <Pause size={14} /> : <Play size={14} />}
                                </button>
                                <button
                                  type="button"
                                  className="studio-icon-mini studio-icon-mini--danger"
                                  aria-label={`Supprimer ${promo.code}`}
                                  onClick={() => void onDeletePromo(promo.id)}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </article>
                </div>
              </div>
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
