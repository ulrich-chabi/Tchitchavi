import { Search, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { WorkCard } from '../components/WorkCard'
import type { Work } from '../data/catalogTypes'
import { GENRES, normalizeSearchText, uiCopy, type Currency } from '../data/i18n'
import { followInternalLink, replaceCurrentQuery, STUDIO_HOME_PATH } from '../lib/routing'

type DiscoverPageProps = {
  works: Work[]
  unlockedIds: string[]
  unlockedChapterIds: string[]
  displayCurrency?: Currency
  initialGenre?: string
  onOpenWork: (work: Work) => void
  onOpenPublish: () => void
}

type PriceFilter = 'all' | 'free' | 'paid-asc' | 'paid-desc'
type SortMode = 'popular' | 'newest' | 'alpha'

function readDiscoverInitial(fallbackGenre: string) {
  const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '')
  const rawPrice = params.get('prix')
  const rawSort = params.get('tri')
  return {
    query: params.get('q') ?? '',
    genre: params.get('genre') || fallbackGenre || 'all',
    priceFilter:
      rawPrice === 'free' || rawPrice === 'paid-asc' || rawPrice === 'paid-desc'
        ? (rawPrice as PriceFilter)
        : ('all' as PriceFilter),
    sortBy:
      rawSort === 'newest' || rawSort === 'alpha' ? (rawSort as SortMode) : ('popular' as SortMode),
  }
}

export function DiscoverPage({
  works,
  unlockedIds,
  unlockedChapterIds,
  displayCurrency,
  initialGenre = 'all',
  onOpenWork,
  onOpenPublish,
}: DiscoverPageProps) {
  const t = uiCopy
  const searchInputRef = useRef<HTMLInputElement>(null)
  const init = useMemo(() => readDiscoverInitial(initialGenre), [initialGenre])

  const [query, setQuery] = useState(init.query)
  const [genre, setGenre] = useState(init.genre)
  const [priceFilter, setPriceFilter] = useState<PriceFilter>(init.priceFilter)
  const [sortBy, setSortBy] = useState<SortMode>(init.sortBy)

  useEffect(() => {
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (genre !== 'all') params.set('genre', genre)
    if (priceFilter !== 'all') params.set('prix', priceFilter)
    if (sortBy !== 'popular') params.set('tri', sortBy)
    replaceCurrentQuery(params)
  }, [query, genre, priceFilter, sortBy])

  const genreOptions = useMemo(() => {
    const dynamicGenres = [...new Set(works.map((w) => w.genre))]
    const ordered = [...GENRES.filter((g) => dynamicGenres.includes(g))]
    for (const g of dynamicGenres) {
      if (!ordered.includes(g as (typeof GENRES)[number])) ordered.push(g as (typeof GENRES)[number])
    }
    return ['all', ...ordered]
  }, [works])

  const filtered = useMemo(() => {
    const q = normalizeSearchText(query)
    const list = works.filter((w) => {
      if (genre !== 'all' && w.genre !== genre) return false
      if (priceFilter === 'free' && w.price > 0) return false
      if ((priceFilter === 'paid-asc' || priceFilter === 'paid-desc') && w.price <= 0) return false
      if (q) {
        const hay = normalizeSearchText(`${w.title} ${w.creator} ${w.genre} ${w.description}`)
        if (!hay.includes(q)) return false
      }
      return true
    })

    const byTitle = (a: Work, b: Work) => a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' })

    if (priceFilter === 'paid-asc') {
      return [...list].sort((a, b) => (a.price !== b.price ? a.price - b.price : byTitle(a, b)))
    }
    if (priceFilter === 'paid-desc') {
      return [...list].sort((a, b) => (a.price !== b.price ? b.price - a.price : byTitle(a, b)))
    }
    if (priceFilter === 'free' && sortBy === 'alpha') {
      return [...list].sort(byTitle)
    }

    if (sortBy === 'alpha') return [...list].sort(byTitle)
    if (sortBy === 'newest') return [...list].reverse()
    return [...list].sort((a, b) => (a.popularityRank ?? 99) - (b.popularityRank ?? 99))
  }, [works, query, genre, priceFilter, sortBy])

  const hasActiveFilters = query.trim() !== '' || genre !== 'all' || priceFilter !== 'all'

  const resetAll = () => {
    setQuery('')
    setGenre('all')
    setPriceFilter('all')
    setSortBy('popular')
  }

  return (
    <div style={{ paddingBottom: 72 }}>
      <section className="page-hero-compact">
        <div className="tc-container">
          <span className="section-kicker">{t.discoverKicker}</span>
          <h1>{t.discoverTitle}</h1>
          <p>{t.discoverSub}</p>
        </div>
      </section>

      <div className="tc-container">
        <search className="discover-controls" aria-label="Filtrer le catalogue">
          <div className="discover-top-row">
            <label className="search-box" aria-label={t.searchPlaceholder}>
              <Search size={18} aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                autoCorrect="off"
                spellCheck={false}
                value={query}
                placeholder={t.searchPlaceholder}
                onChange={(e) => setQuery(e.target.value)}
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

            <div className="filter-select-row filter-select-row--2">
              <div className="select-wrap">
                <select
                  aria-label={t.allPrices}
                  value={priceFilter}
                  onChange={(e) => setPriceFilter(e.target.value as PriceFilter)}
                >
                  <option value="all">{t.allPrices}</option>
                  <option value="free">{t.priceFree}</option>
                  <option value="paid-asc">{t.pricePaidAsc}</option>
                  <option value="paid-desc">{t.pricePaidDesc}</option>
                </select>
              </div>

              <div className="select-wrap">
                <select
                  aria-label={t.sortPopular}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortMode)}
                >
                  <option value="popular">{t.sortPopular}</option>
                  <option value="newest">{t.sortNewest}</option>
                  <option value="alpha">{t.sortAlpha}</option>
                </select>
              </div>
            </div>
          </div>

          <div className="format-chips" role="group" aria-label={t.allGenres}>
            {genreOptions.map((item) => (
              <button
                key={item}
                type="button"
                className={`chip-btn ${genre === item ? 'is-active' : ''}`}
                aria-pressed={genre === item}
                onClick={() => setGenre(item)}
              >
                {item === 'all' ? t.allGenres : item}
              </button>
            ))}
          </div>
        </search>

        <div className="results-bar">
          <span>
            <strong>{filtered.length}</strong>{' '}
            {filtered.length === 1 ? t.resultsCountSingular : t.resultsCountPlural}
          </span>
          {hasActiveFilters && (
            <button type="button" className="btn-ghost" style={{ minHeight: 36, padding: '0 14px' }} onClick={resetAll}>
              {t.clearFilters}
            </button>
          )}
        </div>

        {works.length === 0 ? (
          <div className="empty-card">
            <h2>Les premières séries arrivent bientôt</h2>
            <p>
              Le catalogue public accueille ses premiers auteurs. Vous dessinez une bande dessinée ? Importez votre
              Chapitre 1 et partagez votre premier lien de vente dès aujourd’hui.
            </p>
            <a
              href={STUDIO_HOME_PATH}
              className="btn-primary"
              onClick={(e) => followInternalLink(e, onOpenPublish)}
            >
              <Sparkles size={16} aria-hidden="true" />
              Créer ma première série
            </a>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-card">
            <h2>{t.emptyTitle}</h2>
            <p>{t.emptyBody}</p>
            <button type="button" className="btn-primary" onClick={resetAll}>
              {t.clearFilters}
            </button>
          </div>
        ) : (
          <div className="work-grid">
            {filtered.map((work, index) => (
              <WorkCard
                key={work.id}
                work={work}
                unlocked={unlockedIds.includes(work.id)}
                unlockedChapterIds={unlockedChapterIds}
                displayCurrency={displayCurrency}
                priority={index < 2}
                eager={index < 12}
                onOpen={onOpenWork}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
