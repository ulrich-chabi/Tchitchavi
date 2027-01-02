import { ArrowRight, BookOpen } from 'lucide-react'
import { useEffect, useState } from 'react'
import { WorkCard } from '../components/WorkCard'
import type { Creator, Work } from '../data/catalogTypes'
import { formatChapterPrice, uiCopy, type Currency } from '../data/i18n'
import type { PurchasedChapterRecord } from '../lib/afrocomicsApi'
import { creatorPath, followInternalLink, replaceCurrentQuery, workPath } from '../lib/routing'
import type { ReadingProgressEntry } from '../state/useLibraryState'

type LibraryTab = 'continue' | 'unlocked' | 'favorites' | 'following'

const TAB_TO_SLUG: Record<LibraryTab, string> = {
  continue: 'en-cours',
  unlocked: 'debloques',
  favorites: 'favoris',
  following: 'suivis',
}

function readInitialLibraryTab(): LibraryTab {
  const raw = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('onglet') : null
  if (raw === 'en-cours') return 'continue'
  if (raw === 'debloques') return 'unlocked'
  if (raw === 'suivis') return 'following'
  return 'favorites'
}

type LibraryPageProps = {
  works: Work[]
  creators: Creator[]
  isSignedIn: boolean
  favoriteIds: string[]
  unlockedIds: string[]
  unlockedChapterIds: string[]
  purchasedChapters: PurchasedChapterRecord[]
  displayCurrency?: Currency
  followedCreators: string[]
  progressByWork: Record<string, ReadingProgressEntry>
  onOpenWork: (work: Work) => void
  onResumeWork: (work: Work, page: number, chapterIndex: number) => void
  onOpenPurchasedChapter: (record: PurchasedChapterRecord) => void
  onOpenCreator: (name: string) => void
  onGoDiscover: () => void
}

export function LibraryPage({
  works,
  creators,
  isSignedIn,
  favoriteIds,
  unlockedIds,
  unlockedChapterIds,
  purchasedChapters,
  displayCurrency,
  followedCreators,
  progressByWork,
  onOpenWork,
  onResumeWork,
  onOpenPurchasedChapter,
  onOpenCreator,
  onGoDiscover,
}: LibraryPageProps) {
  const t = uiCopy
  const [tab, setTab] = useState<LibraryTab>(readInitialLibraryTab)

  useEffect(() => {
    const params = new URLSearchParams()
    if (tab !== 'favorites') params.set('onglet', TAB_TO_SLUG[tab])
    replaceCurrentQuery(params)
  }, [tab])

  const continueItems = Object.entries(progressByWork)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
    .map(([workId, entry]) => ({ work: works.find((w) => w.id === workId), entry }))
    .filter((item): item is { work: Work; entry: ReadingProgressEntry } => Boolean(item.work))

  const unlockedWorks = unlockedIds
    .map((id) => works.find((w) => w.id === id))
    .filter((w): w is Work => Boolean(w))

  const favoriteWorks = favoriteIds
    .map((id) => works.find((w) => w.id === id))
    .filter((w): w is Work => Boolean(w))

  const purchasedCount = purchasedChapters.length > 0 ? purchasedChapters.length : unlockedWorks.length

  const creatorItems = followedCreators
    .map((name) => {
      const found = creators.find((c) => c.name === name)
      const count = works.filter((w) => w.creator === name).length
      if (!found && count === 0) return null
      return {
        name,
        bio: found?.bio ?? '',
        avatarArt: found?.avatarArt,
        count,
      }
    })
    .filter((item): item is { name: string; bio: string; avatarArt: string | undefined; count: number } => Boolean(item))

  return (
    <div style={{ paddingBottom: 72 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <h1>{t.libraryTitle}</h1>
          <p>{t.librarySub}</p>
          {!isSignedIn && (
            <div className="tc-dialog-notice" style={{ marginTop: 16, maxWidth: 680 }}>
              {t.libraryAccountNotice}
            </div>
          )}
        </div>
      </section>

      <div className="tc-container">
        <div className="tab-bar" role="tablist" aria-label={t.libraryTitle}>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'continue'}
            className={`tab-btn ${tab === 'continue' ? 'is-active' : ''}`}
            onClick={() => setTab('continue')}
          >
            {t.libraryTabContinue} ({continueItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'unlocked'}
            className={`tab-btn ${tab === 'unlocked' ? 'is-active' : ''}`}
            onClick={() => setTab('unlocked')}
          >
            {t.libraryTabUnlocked} ({purchasedCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'favorites'}
            className={`tab-btn ${tab === 'favorites' ? 'is-active' : ''}`}
            onClick={() => setTab('favorites')}
          >
            {t.libraryTabFavorites} ({favoriteWorks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'following'}
            className={`tab-btn ${tab === 'following' ? 'is-active' : ''}`}
            onClick={() => setTab('following')}
          >
            {t.libraryTabFollowing} ({creatorItems.length})
          </button>
        </div>

        {tab === 'continue' &&
          (continueItems.length === 0 ? (
            <div className="empty-card">
              <p>{t.libraryEmptyContinue}</p>
              <button type="button" className="btn-primary" onClick={onGoDiscover}>
                {t.libraryExploreBtn}
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {continueItems.map(({ work, entry }) => {
                const pct = Math.min(100, Math.round((entry.page / Math.max(entry.totalPages, 1)) * 100))
                return (
                  <div key={work.id} className="progress-card">
                    <a
                      href={workPath(work)}
                      className="progress-card-thumb"
                      aria-label={work.title}
                      onClick={(e) => followInternalLink(e, () => onOpenWork(work))}
                    >
                      <img src={work.coverImage} alt="" width={136} height={204} />
                    </a>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <a
                        href={workPath(work)}
                        className="progress-card-title"
                        style={{ textDecoration: 'none' }}
                        onClick={(e) => followInternalLink(e, () => onOpenWork(work))}
                      >
                        {work.title}
                      </a>
                      <span className="progress-card-meta">
                        {work.creator} · Ch. {entry.chapter} · Page {entry.page} / {entry.totalPages}
                      </span>
                      <div className="progress-bar-track">
                        <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-primary progress-card-cta"
                      onClick={() => {
                        const chList = work.customChapters ?? []
                        const foundIdx = chList.findIndex((c) => c.chapterNumber === entry.chapter)
                        const resumeIdx = foundIdx >= 0 ? foundIdx : Math.max(0, entry.chapter - 1)
                        onResumeWork(work, entry.page, resumeIdx)
                      }}
                    >
                      <BookOpen size={16} aria-hidden="true" />
                      {t.resumeAtPage} {entry.page}
                    </button>
                  </div>
                )
              })}
            </div>
          ))}

        {tab === 'unlocked' &&
          (purchasedCount === 0 ? (
            <div className="empty-card">
              <p>{t.libraryEmptyUnlocked}</p>
              <button type="button" className="btn-primary" onClick={onGoDiscover}>
                {t.libraryExploreBtn}
              </button>
            </div>
          ) : purchasedChapters.length > 0 ? (
            <div className="chapters-list">
              {purchasedChapters.map((item) => {
                const publicWork = works.find((w) => w.id === item.workId)
                const isBundle = item.purchaseKind === 'bundle' || item.chapterId === null
                const ch = publicWork?.customChapters?.find((c) => c.id === item.chapterId)
                const workTitle = publicWork?.title ?? item.workTitle ?? 'Série Afrocomics'
                const chNum = ch?.chapterNumber ?? item.chapterNumber ?? 1
                const chTitle = isBundle
                  ? 'Pack Intégral (tous les chapitres)'
                  : ch?.title ?? item.chapterTitle ?? `Chapitre ${chNum}`
                return (
                  <div key={item.id} className="chapter-row">
                    <div className="chapter-row-left">
                      <span className="chapter-num">
                        {isBundle ? 'PACK' : `CH.${String(chNum).padStart(2, '0')}`}
                      </span>
                      <div className="chapter-title-wrap">
                        <strong>{workTitle} · {chTitle}</strong>
                        <span className="progress-card-meta">
                          Acheté le {new Intl.DateTimeFormat('fr-FR').format(new Date(item.paidAt))} ·{' '}
                          {formatChapterPrice(item.amountMinor, item.currency)} · Accès permanent
                        </span>
                      </div>
                    </div>
                    <div className="chapter-row-right">
                      <div className="chapter-row-buttons">
                        <button
                          type="button"
                          className="btn-primary chapter-action-btn"
                          onClick={() => onOpenPurchasedChapter(item)}
                        >
                          <BookOpen size={15} aria-hidden="true" />
                          Lire
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="work-grid work-grid--4">
              {unlockedWorks.map((work) => (
                <WorkCard
                  key={work.id}
                  work={work}
                  unlocked
                  unlockedChapterIds={unlockedChapterIds}
                  displayCurrency={displayCurrency}
                  eager
                  onOpen={onOpenWork}
                />
              ))}
            </div>
          ))}

        {tab === 'favorites' &&
          (favoriteWorks.length === 0 ? (
            <div className="empty-card">
              <p>{t.libraryEmptyFavorites}</p>
              <button type="button" className="btn-primary" onClick={onGoDiscover}>
                {t.libraryExploreBtn}
              </button>
            </div>
          ) : (
            <div className="work-grid work-grid--4">
              {favoriteWorks.map((work) => (
                <WorkCard
                  key={work.id}
                  work={work}
                  unlocked={unlockedIds.includes(work.id)}
                  unlockedChapterIds={unlockedChapterIds}
                  displayCurrency={displayCurrency}
                  eager
                  onOpen={onOpenWork}
                />
              ))}
            </div>
          ))}

        {tab === 'following' &&
          (creatorItems.length === 0 ? (
            <div className="empty-card">
              <p>{t.libraryEmptyFollowing}</p>
              <button type="button" className="btn-primary" onClick={onGoDiscover}>
                {t.libraryExploreBtn}
              </button>
            </div>
          ) : (
            <div className="creator-spotlight-grid">
              {creatorItems.map((creator) => (
                <a
                  key={creator.name}
                  className="creator-spotlight-card"
                  href={creatorPath(creator.name)}
                  onClick={(e) => followInternalLink(e, () => onOpenCreator(creator.name))}
                >
                  <span className="creator-avatar" aria-hidden="true">
                    {creator.avatarArt ? (
                      <img src={creator.avatarArt} alt="" width={112} height={112} />
                    ) : (
                      creator.name.slice(0, 1)
                    )}
                  </span>
                  <span className="creator-spotlight-copy">
                    <strong>{creator.name}</strong>
                    {creator.bio && <p className="creator-spotlight-bio">{creator.bio}</p>}
                    <span className="creator-spotlight-count">
                      {creator.count} {creator.count === 1 ? t.creatorWorkSingular : t.creatorWorksPlural}
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </span>
                </a>
              ))}
            </div>
          ))}
      </div>
    </div>
  )
}
