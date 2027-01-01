import { ArrowRight, Search, Sparkles, UserCheck, UserPlus, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { DEFAULT_COVER_SRC, type Creator, type Work } from '../data/catalogTypes'
import { GENRES, normalizeSearchText, uiCopy } from '../data/i18n'
import { creatorPath, followInternalLink, genreClass, replaceCurrentQuery, STUDIO_HOME_PATH } from '../lib/routing'

type CreatorsPageProps = {
  works: Work[]
  creators: Creator[]
  followedCreators: string[]
  onToggleFollow: (name: string) => void
  onOpenCreator: (name: string) => void
  onOpenStudio: () => void
}

type CreatorSortMode = 'popular' | 'works' | 'alpha'

type DirectoryCreator = {
  id: string
  name: string
  bio: string
  avatarArt: string
  workCount: number
  genres: string[]
  bestRank: number
}

const PAGE_SIZE = 12

function readCreatorsInitial() {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')
  const rawSort = params.get('tri')
  return {
    query: params.get('q') ?? '',
    genre: params.get('genre') || 'all',
    sortBy:
      rawSort === 'works' || rawSort === 'alpha' ? (rawSort as CreatorSortMode) : ('popular' as CreatorSortMode),
  }
}

export function CreatorsPage({
  works,
  creators,
  followedCreators,
  onToggleFollow,
  onOpenCreator,
  onOpenStudio,
}: CreatorsPageProps) {
  const t = uiCopy
  const init = useMemo(() => readCreatorsInitial(), [])
  const [query, setQuery] = useState(init.query)
  const [genre, setGenre] = useState(init.genre)
  const [sortBy, setSortBy] = useState<CreatorSortMode>(init.sortBy)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  useEffect(() => {
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (genre !== 'all') params.set('genre', genre)
    if (sortBy !== 'popular') params.set('tri', sortBy)
    replaceCurrentQuery(params)
  }, [query, genre, sortBy])

  const allCreators = useMemo<DirectoryCreator[]>(() => {
    const byName = new Map<string, DirectoryCreator>()

    for (const item of creators) {
      const creatorWorks = works.filter((w) => w.creator === item.name)
      if (creatorWorks.length === 0) continue
      const genres = [...new Set(creatorWorks.map((w) => w.genre))]
      const bestRank = creatorWorks.reduce((min, w) => Math.min(min, w.popularityRank ?? 99), 99)
      byName.set(item.name, {
        id: item.id,
        name: item.name,
        bio: item.bio,
        avatarArt: item.avatarArt,
        workCount: creatorWorks.length,
        genres,
        bestRank,
      })
    }

    for (const work of works) {
      if (!byName.has(work.creator)) {
        const creatorWorks = works.filter((w) => w.creator === work.creator)
        byName.set(work.creator, {
          id: `studio-creator-${work.creator}`,
          name: work.creator,
          bio: 'Créateur indépendant publiant sur Afrocomics.',
          avatarArt: work.coverImage || DEFAULT_COVER_SRC,
          workCount: creatorWorks.length,
          genres: [...new Set(creatorWorks.map((w) => w.genre))],
          bestRank: 0,
        })
      }
    }

    return [...byName.values()]
  }, [works, creators])

  const genreOptions = useMemo(() => {
    const present = new Set(allCreators.flatMap((c) => c.genres))
    return ['all', ...GENRES.filter((g) => present.has(g))]
  }, [allCreators])

  const filtered = useMemo(() => {
    const q = normalizeSearchText(query)
    const list = allCreators.filter((c) => {
      if (genre !== 'all' && !c.genres.includes(genre)) return false
      if (q) {
        const hay = normalizeSearchText(`${c.name} ${c.bio} ${c.genres.join(' ')}`)
        if (!hay.includes(q)) return false
      }
      return true
    })

    const byName = (a: DirectoryCreator, b: DirectoryCreator) =>
      a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' })

    if (sortBy === 'alpha') return [...list].sort(byName)
    if (sortBy === 'works') {
      return [...list].sort((a, b) => (b.workCount !== a.workCount ? b.workCount - a.workCount : byName(a, b)))
    }
    return [...list].sort((a, b) => (a.bestRank !== b.bestRank ? a.bestRank - b.bestRank : byName(a, b)))
  }, [allCreators, query, genre, sortBy])

  const visibleCreators = filtered.slice(0, visibleCount)
  const hasMore = filtered.length > visibleCount
  const hasFilters = query.trim() !== '' || genre !== 'all'

  const resetFilters = () => {
    setQuery('')
    setGenre('all')
    setSortBy('popular')
    setVisibleCount(PAGE_SIZE)
  }

  return (
    <div style={{ paddingBottom: 72 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <div className="creators-hero-row">
            <div>
              <span className="section-kicker">{t.creatorsKicker}</span>
              <h1>{t.creatorsPageTitle}</h1>
              <p>{t.creatorsPageSub}</p>
            </div>
            <a
              href={STUDIO_HOME_PATH}
              className="btn-primary"
              onClick={(e) => followInternalLink(e, onOpenStudio)}
            >
              <Sparkles size={16} aria-hidden="true" />
              {t.navPublish}
            </a>
          </div>
        </div>
      </section>

      <div className="tc-container">
        <search className="discover-controls" aria-label="Rechercher un créateur">
          <div className="discover-top-row">
            <label className="search-box" aria-label={t.creatorsSearchPlaceholder}>
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                value={query}
                autoCorrect="off"
                spellCheck={false}
                placeholder={t.creatorsSearchPlaceholder}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setVisibleCount(PAGE_SIZE)
                }}
              />
              {query && (
                <button
                  type="button"
                  aria-label={t.clearFilters}
                  onClick={() => setQuery('')}
                  style={{ border: 0, background: 'transparent', padding: 4, display: 'grid', placeItems: 'center' }}
                >
                  <X size={16} />
                </button>
              )}
            </label>

            <div className="select-wrap" style={{ minWidth: 200 }}>
              <select
                aria-label="Trier les créateurs"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CreatorSortMode)}
              >
                <option value="popular">{t.sortPopular}</option>
                <option value="works">Plus d’œuvres publiées</option>
                <option value="alpha">{t.sortAlpha}</option>
              </select>
            </div>
          </div>

          <div className="format-chips" role="group" aria-label="Filtrer par genre d’œuvres">
            {genreOptions.map((item) => (
              <button
                key={item}
                type="button"
                className={`chip-btn ${genre === item ? 'is-active' : ''}`}
                aria-pressed={genre === item}
                onClick={() => {
                  setGenre(item)
                  setVisibleCount(PAGE_SIZE)
                }}
              >
                {item === 'all' ? t.allGenres : item}
              </button>
            ))}
          </div>
        </search>

        <div className="results-bar">
          <span>
            <strong>{filtered.length}</strong>{' '}
            {filtered.length === 1 ? 'créateur' : 'créateurs'}
          </span>
          {hasFilters && (
            <button
              type="button"
              className="btn-ghost"
              style={{ minHeight: 36, padding: '0 14px' }}
              onClick={resetFilters}
            >
              {t.clearFilters}
            </button>
          )}
        </div>

        {allCreators.length === 0 ? (
          <div className="empty-card">
            <h2>Aucun créateur publié pour le moment</h2>
            <p>
              Votre profil d’auteur ou de studio apparaît automatiquement ici dès la première validation Web Label de
              votre série.
            </p>
            <a
              href={STUDIO_HOME_PATH}
              className="btn-primary"
              onClick={(e) => followInternalLink(e, onOpenStudio)}
            >
              <Sparkles size={16} aria-hidden="true" />
              Ouvrir mon espace créateur
            </a>
          </div>
        ) : visibleCreators.length === 0 ? (
          <div className="empty-card">
            <h2>Aucun créateur trouvé</h2>
            <p>Essayez un autre nom ou réinitialisez vos filtres pour parcourir tous les auteurs.</p>
            <button type="button" className="btn-primary" onClick={resetFilters}>
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <>
            <div className="creators-directory-grid">
              {visibleCreators.map((creator) => {
                const isFollowing = followedCreators.includes(creator.name)
                return (
                  <article key={creator.id} className="creator-dir-card">
                    <div className="creator-dir-top">
                      <a
                        href={creatorPath(creator.name)}
                        className="creator-dir-identity"
                        onClick={(e) => followInternalLink(e, () => onOpenCreator(creator.name))}
                      >
                        <span className="creator-avatar" aria-hidden="true">
                          <img src={creator.avatarArt} alt="" width={112} height={112} loading="lazy" />
                        </span>
                        <span className="creator-dir-name-wrap">
                          <strong>{creator.name}</strong>
                          <span className="creator-dir-count">
                            {creator.workCount}{' '}
                            {creator.workCount === 1 ? t.creatorWorkSingular : t.creatorWorksPlural}
                          </span>
                        </span>
                      </a>

                      <button
                        type="button"
                        className={`creator-follow-mini ${isFollowing ? 'is-following' : ''}`}
                        aria-pressed={isFollowing}
                        onClick={() => onToggleFollow(creator.name)}
                      >
                        {isFollowing ? (
                          <>
                            <UserCheck size={14} aria-hidden="true" />
                            <span>{t.creatorFollowing}</span>
                          </>
                        ) : (
                          <>
                            <UserPlus size={14} aria-hidden="true" />
                            <span>{t.creatorFollow}</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="creator-dir-bio">{creator.bio}</p>

                    <div className="creator-dir-footer">
                      <div className="creator-dir-genres">
                        {creator.genres.slice(0, 3).map((g) => (
                          <span key={g} className={genreClass(g)}>
                            {g}
                          </span>
                        ))}
                      </div>
                      <a
                        href={creatorPath(creator.name)}
                        className="creator-dir-link"
                        onClick={(e) => followInternalLink(e, () => onOpenCreator(creator.name))}
                      >
                        Voir le profil
                        <ArrowRight size={14} aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                )
              })}
            </div>

            {hasMore && (
              <div className="creators-load-more">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                >
                  Afficher plus de créateurs ({filtered.length - visibleCount} restants)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
