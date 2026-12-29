import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  BookOpen,
  CheckCircle2,
  LogIn,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Work } from '../data/demoWorks'
import { formatChapterPrice, type Currency } from '../data/i18n'
import type { PurchasedChapterRecord, UserProfile } from '../lib/n2Api'
import {
  ADMIN_PATH,
  chapterSalesPath,
  followInternalLink,
  STUDIO_HOME_PATH,
  workPath,
  type BackTarget,
} from '../lib/routing'

type AccountPageProps = {
  isSupabaseConfigured: boolean
  authReady: boolean
  profile: UserProfile | null
  works: Work[]
  purchasedChapters: PurchasedChapterRecord[]
  postAuthNotice?: string | null
  back: BackTarget
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>
  onSignUp: (
    email: string,
    password: string,
    displayName: string,
  ) => Promise<{ error: string | null; needsConfirmation?: boolean }>
  onSignOut: () => Promise<void>
  onSaveProfile: (patch: { displayName?: string; preferredCurrency?: Currency }) => Promise<{ error: string | null }>
  onGoLibrary: () => void
  onGoStudio: () => void
  onGoAdmin: () => void
  onOpenWork: (work: Work) => void
  onOpenChapterSales: (work: Work, chapterNumber: number) => void
  onOpenPurchasedChapter: (record: PurchasedChapterRecord) => void
}

export function AccountPage({
  isSupabaseConfigured,
  authReady,
  profile,
  works,
  purchasedChapters,
  postAuthNotice,
  back,
  onSignIn,
  onSignUp,
  onSignOut,
  onSaveProfile,
  onGoLibrary,
  onGoStudio,
  onGoAdmin,
  onOpenWork,
  onOpenChapterSales,
  onOpenPurchasedChapter,
}: AccountPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [editName, setEditName] = useState(profile?.displayName ?? '')
  const [editCurrency, setEditCurrency] = useState<Currency>(profile?.preferredCurrency ?? 'XOF')

  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNotice(null)

    if (!email.trim() || password.length < 6) {
      setError('Saisissez une adresse e-mail valide et un mot de passe d’au moins 6 caractères.')
      return
    }

    setBusy(true)
    try {
      if (mode === 'login') {
        const res = await onSignIn(email, password)
        if (res.error) setError(res.error)
      } else {
        const res = await onSignUp(email, password, displayName || email.split('@')[0])
        if (res.error) {
          setError(res.error)
        } else if (res.needsConfirmation) {
          setNotice('Compte créé ! Vérifiez votre boîte e-mail pour confirmer votre adresse puis connectez-vous.')
          setMode('login')
        }
      }
    } finally {
      setBusy(false)
    }
  }

  const handleProfileSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const res = await onSaveProfile({
        displayName: editName.trim() || profile?.displayName,
        preferredCurrency: editCurrency,
      })
      if (res.error) setError(res.error)
      else setNotice('Profil enregistré sur Supabase.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ paddingBottom: 80 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <a href={back.href} className="back-link" onClick={(e) => followInternalLink(e, back.onBack)}>
            <ArrowLeft size={16} aria-hidden="true" />
            {back.label}
          </a>
          <span className="section-kicker">Compte Afrocomics · Produit test N2</span>
          <h1>{profile ? `Compte · ${profile.displayName}` : 'Connexion & Compte'}</h1>
          <p>
            {profile
              ? 'Votre bibliothèque, vos chapitres achetés et vos séries créateur sont synchronisés en temps réel sur Supabase.'
              : 'Connectez-vous ou créez un compte pour retrouver vos chapitres achetés, synchroniser votre bibliothèque et vendre vos BD chapitre par chapitre.'}
          </p>
        </div>
      </section>

      <section className="tc-section tc-section--compact">
        <div className="tc-container">
          <div className="studio-narrow-stack">
            {!isSupabaseConfigured && (
              <div className="weblabel-review-box" role="alert">
                <AlertTriangle size={18} aria-hidden="true" />
                <span>Backend Supabase non configuré dans cet environnement. Ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY.</span>
              </div>
            )}

            {!profile && postAuthNotice && (
              <div className="tc-dialog-notice" role="status">
                <CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 6 }} aria-hidden="true" />
                {postAuthNotice}
              </div>
            )}

            {error && (
              <div className="price-guard-error" role="alert">
                <AlertTriangle size={17} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="price-guard-ok" role="status">
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}

            {!authReady ? (
              <div className="studio-page-card">
                <p style={{ margin: 0 }}>Vérification de votre session…</p>
              </div>
            ) : !profile ? (
              <div className="studio-page-card">
                <div className="tab-bar" role="tablist" aria-label="Mode d’authentification" style={{ marginTop: 0 }}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    className={`tab-btn ${mode === 'login' ? 'is-active' : ''}`}
                    onClick={() => {
                      setMode('login')
                      setError(null)
                    }}
                  >
                    <LogIn size={15} aria-hidden="true" />
                    Se connecter
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signup'}
                    className={`tab-btn ${mode === 'signup' ? 'is-active' : ''}`}
                    onClick={() => {
                      setMode('signup')
                      setError(null)
                    }}
                  >
                    <UserPlus size={15} aria-hidden="true" />
                    Créer un compte
                  </button>
                </div>

                <form className="tc-form" onSubmit={(e) => void handleAuthSubmit(e)} noValidate>
                  {mode === 'signup' && (
                    <div className="tc-field">
                      <label htmlFor="auth-name">Nom affiché (lecteur ou studio)</label>
                      <input
                        id="auth-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        maxLength={80}
                        placeholder="Ex. Kofi ou Studio Kora"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="tc-field">
                    <label htmlFor="auth-email">Adresse e-mail</label>
                    <input
                      id="auth-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      autoCorrect="off"
                      spellCheck={false}
                      required
                      placeholder="vous@exemple.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>

                  <div className="tc-field">
                    <label htmlFor="auth-password">Mot de passe (6 caractères minimum)</label>
                    <input
                      id="auth-password"
                      name="password"
                      type="password"
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      minLength={6}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>

                  <button type="submit" className="btn-primary" disabled={busy || !isSupabaseConfigured}>
                    {busy
                      ? 'Traitement…'
                      : mode === 'login'
                        ? 'Se connecter'
                        : 'Créer mon compte Afrocomics'}
                  </button>
                </form>
              </div>
            ) : (
              <>
                <div className="studio-live-price-banner">
                  <div>
                    <span className="section-kicker">SESSION ACTIVE SUPABASE</span>
                    <strong className="studio-live-price-value">{profile.email}</strong>
                  </div>
                  <div className="studio-topbar-badges">
                    <span className="studio-status-pill is-published">
                      {profile.role === 'admin'
                        ? 'Admin Web Label'
                        : profile.creatorId
                          ? 'Créateur & Lecteur'
                          : 'Lecteur'}
                    </span>
                    <button type="button" className="btn-ghost studio-card-btn" onClick={() => void onSignOut()}>
                      <LogOut size={15} aria-hidden="true" />
                      Déconnexion
                    </button>
                  </div>
                </div>

                <div className="studio-work-card-actions">
                  <a
                    href="/bibliotheque"
                    className="btn-secondary"
                    onClick={(e) => followInternalLink(e, onGoLibrary)}
                  >
                    <BookMarked size={16} aria-hidden="true" />
                    Ma Bibliothèque
                  </a>
                  <a
                    href={STUDIO_HOME_PATH}
                    className="btn-primary"
                    onClick={(e) => followInternalLink(e, onGoStudio)}
                  >
                    <Sparkles size={16} aria-hidden="true" />
                    Espace créateur
                  </a>
                  {profile.role === 'admin' && (
                    <a
                      href={ADMIN_PATH}
                      className="btn-gold"
                      onClick={(e) => followInternalLink(e, onGoAdmin)}
                    >
                      <ShieldCheck size={16} aria-hidden="true" />
                      Validation Web Label
                    </a>
                  )}
                </div>

                <form className="studio-page-card tc-form" onSubmit={(e) => void handleProfileSave(e)}>
                  <div className="studio-page-head">
                    <h2>Paramètres du profil</h2>
                    <p>Enregistrés dans votre compte Afrocomics en temps réel.</p>
                  </div>

                  <div className="tc-form-row">
                    <div className="tc-field">
                      <label htmlFor="profile-display-name">Nom affiché</label>
                      <input
                        id="profile-display-name"
                        type="text"
                        maxLength={80}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                      />
                    </div>
                    <div className="tc-field">
                      <label htmlFor="profile-currency">Devise préférée</label>
                      <select
                        id="profile-currency"
                        value={editCurrency}
                        onChange={(e) => setEditCurrency(e.target.value as Currency)}
                      >
                        <option value="XOF">F CFA (XOF)</option>
                        <option value="EUR">Euro (€)</option>
                        <option value="USD">Dollar ($)</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn-primary" disabled={busy}>
                      {busy ? 'Enregistrement…' : 'Enregistrer'}
                    </button>
                  </div>
                </form>

                {/* PURCHASED CHAPTERS HISTORY */}
                <section className="studio-page-card" aria-label="Mes chapitres achetés">
                  <div className="studio-page-head">
                    <h2>Mes chapitres achetés ({purchasedChapters.length})</h2>
                    <p>Chaque chapitre acheté reste accessible à vie dans votre compte lecteur.</p>
                  </div>

                  {purchasedChapters.length === 0 ? (
                    <p className="studio-empty-inline">Aucun chapitre acheté pour le moment.</p>
                  ) : (
                    <div className="studio-revision-list">
                      {purchasedChapters.map((item) => {
                        const work = works.find((w) => w.id === item.workId)
                        const ch = work?.customChapters?.find((c) => c.id === item.chapterId)
                        const fallbackTitle = item.workTitle ?? 'Série Afrocomics'
                        const fallbackChNum = ch?.chapterNumber ?? item.chapterNumber ?? 1
                        const fallbackChTitle = ch?.title ?? item.chapterTitle ?? `Chapitre ${fallbackChNum}`
                        return (
                          <div key={item.id} className="studio-revision-item">
                            <div className="studio-revision-top">
                              <strong>
                                {work && ch ? (
                                  <a
                                    href={chapterSalesPath(work, ch.chapterNumber)}
                                    style={{ textDecoration: 'none' }}
                                    onClick={(e) =>
                                      followInternalLink(e, () => onOpenChapterSales(work, ch.chapterNumber))
                                    }
                                  >
                                    {work.title} — CH.{String(ch.chapterNumber).padStart(2, '0')} ({ch.title})
                                  </a>
                                ) : work ? (
                                  <a
                                    href={workPath(work)}
                                    style={{ textDecoration: 'none' }}
                                    onClick={(e) => followInternalLink(e, () => onOpenWork(work))}
                                  >
                                    {work.title}
                                  </a>
                                ) : (
                                  `${fallbackTitle} — CH.${String(fallbackChNum).padStart(2, '0')} (${fallbackChTitle})`
                                )}
                              </strong>
                              <span className="studio-pricing-mini">
                                {formatChapterPrice(item.amountMinor, item.currency)}
                              </span>
                            </div>
                            <div className="studio-revision-top">
                              <span className="studio-revision-policy">
                                Acheté le {new Intl.DateTimeFormat('fr-FR').format(new Date(item.paidAt))} · Accès permanent
                              </span>
                              <button
                                type="button"
                                className="btn-secondary chapter-action-btn"
                                onClick={() => onOpenPurchasedChapter(item)}
                              >
                                <BookOpen size={14} aria-hidden="true" />
                                Lire
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
