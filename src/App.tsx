import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown, ArrowLeft, ArrowRight, ChevronDown, ChevronRight, Globe2,
  Heart, Menu, Moon, Search, SlidersHorizontal, Sun, X,
} from 'lucide-react'
import { demoWorks, type Work } from './data/demoWorks'
import { fetchPreviewPages, fetchWorks, type PreviewPage, usesSupabase } from './lib/catalog'
import './App.css'

type Page = 'home' | 'discover' | 'work' | 'reader'
type Language = 'fr' | 'en'

const copy = {
  fr: {
    navDiscover: 'Découvrir', navCreators: 'La démarche', navPass: 'Sélections',
    eyebrow: 'LES HISTOIRES D’ICI VONT LOIN', hero: 'Des mondes à ouvrir.\nDes voix à faire vivre.',
    intro: 'Mangas, BD, comics et webtoons imaginés par des créateurs africains. Lisez un aperçu, trouvez votre prochaine histoire et gardez vos achats dans votre bibliothèque.',
    explore: 'Explorer les histoires', latest: 'Les dernières parutions',
    latestSub: 'Des univers nouveaux, directement depuis leurs créateurs.', seeAll: 'Tout découvrir',
    pick: 'À découvrir', pickSub: 'Des histoires choisies pour commencer.',
    makers: 'Des histoires, des créateurs, une place pour chacun.',
    makersSub: 'Tchitchavi accompagne les voix qui racontent le continent et ses diasporas.',
    become: 'Parcourir les histoires', quote: 'Chaque histoire ouvre une porte. À vous de choisir le monde.',
    search: 'Titre, créateur, genre…', all: 'Toutes les histoires', results: 'œuvres à découvrir',
    genres: 'Tous les genres', formats: 'Tous les formats', emptyTitle: 'On prépare les prochaines histoires',
    emptyBody: 'Aucune œuvre ne correspond à cette recherche. Modifiez vos filtres ou parcourez tout le catalogue.',
    reset: 'Effacer les filtres', retry: 'Réessayer', loading: 'Les histoires arrivent…',
    demo: 'Catalogue de démonstration', demoLabel: 'DÉMO', back: 'Retour au catalogue',
    readPreview: 'Lire l’aperçu gratuit', from: 'À partir de', pages: 'pages', chapters: 'chapitres',
    by: 'Par', about: 'À propos de l’histoire',
    readerPreview: 'Aperçu gratuit', readerNote: 'Ceci est un aperçu. Les pages réservées aux acheteurs restent protégées.',
    previewEnd: 'Fin de l’aperçu', theme: 'Changer le thème', language: 'Changer de langue',
    footer: 'Les histoires africaines méritent leur espace.',
    footerNote: 'Une plateforme indépendante, faite pour les lecteurs et les créateurs.',
    network: 'Le catalogue n’a pas pu être chargé.',
  },
  en: {
    navDiscover: 'Discover', navCreators: 'About', navPass: 'Selections',
    eyebrow: 'STORIES FROM HERE GO FAR', hero: 'Worlds to open.\nVoices to bring to life.',
    intro: 'Manga, comics and webtoons imagined by African creators. Read a preview, find your next story and keep every purchase in your library.',
    explore: 'Explore stories', latest: 'Fresh from the creators',
    latestSub: 'New worlds, shared straight from their creators.', seeAll: 'Explore all',
    pick: 'Worth discovering', pickSub: 'A few stories to get you started.',
    makers: 'Stories, creators, room for everyone.',
    makersSub: 'Tchitchavi gives space to voices telling stories across Africa and its diaspora.',
    become: 'Browse the stories', quote: 'Every story opens a door. Choose the world you want to enter.',
    search: 'Title, creator, genre…', all: 'All stories', results: 'stories to explore',
    genres: 'All genres', formats: 'All formats', emptyTitle: 'We’re getting the next stories ready',
    emptyBody: 'Nothing matches this search. Change your filters or browse the full catalogue.',
    reset: 'Clear filters', retry: 'Try again', loading: 'Loading stories…',
    demo: 'Demo catalogue', demoLabel: 'DEMO', back: 'Back to catalogue',
    readPreview: 'Read free preview', from: 'From', pages: 'pages', chapters: 'chapters',
    by: 'By', about: 'About this story',
    readerPreview: 'Free preview', readerNote: 'This is a preview. Pages reserved for buyers remain protected.',
    previewEnd: 'End of preview', theme: 'Change theme', language: 'Change language',
    footer: 'African stories deserve their own space.',
    footerNote: 'An independent platform for readers and creators.',
    network: 'The catalogue could not be loaded.',
  },
}

const genres = ['Fantasy', 'Aventure', 'Science-fiction', 'Action', 'Romance', 'Mythes & contes', 'Humour']
const formats = ['Manga', 'BD', 'Comics', 'Webtoon']

function Cover({ work, className = '' }: { work: Work; className?: string }) {
  return (
    <div className={'cover-art cover-' + work.art + ' ' + className} role="img" aria-label={work.title + ' — ' + work.creator}>
      <span className="cover-orbit" aria-hidden="true" />
      <span className="cover-sun" aria-hidden="true" />
      <span className="cover-mark" aria-hidden="true">{work.mark}</span>
      <span className="cover-title">{work.title}</span>
      <span className="cover-byline">{work.creator}</span>
      <span className="cover-kind">{work.format}</span>
    </div>
  )
}

function WorkCard({ work, onOpen }: { work: Work; onOpen: (work: Work) => void }) {
  return (
    <button className="work-card" onClick={() => onOpen(work)} aria-label={'Voir ' + work.title + ', par ' + work.creator}>
      <span className="card-cover-wrap">
        <Cover work={work} className="card-cover" />
        {work.is_demo && <span className="demo-stamp">DÉMO</span>}
        <span className="card-format">{work.format}</span>
      </span>
      <span className="work-card-info">
        <span className="work-card-title">{work.title}</span>
        <span className="work-card-creator">{work.creator} <span aria-hidden="true">·</span> {work.country}</span>
        <span className="work-card-bottom"><span>{work.genre}</span><span className="work-price">{work.price.toLocaleString('fr-FR')} FCFA</span></span>
      </span>
    </button>
  )
}

function App() {
  const [page, setPage] = useState<Page>('home')
  const [language, setLanguage] = useState<Language>('fr')
  const [dark, setDark] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [works, setWorks] = useState<Work[]>(demoWorks)
  const [selected, setSelected] = useState<Work>(demoWorks[0])
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('')
  const [format, setFormat] = useState('')
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [previewPages, setPreviewPages] = useState<PreviewPage[]>([])
  const [previewState, setPreviewState] = useState<'demo' | 'loading' | 'ready' | 'error'>('demo')
  const t = copy[language]

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoadState('loading')
      try {
        const catalog = await fetchWorks()
        if (!cancelled) {
          setWorks(catalog)
          setLoadState('ready')
        }
      } catch {
        if (!cancelled) setLoadState('error')
      }
    }
    void load()
    return () => { cancelled = true }
  }, [])

  const filtered = useMemo(() => works.filter((work) => {
    const text = (work.title + ' ' + work.creator + ' ' + work.genre + ' ' + work.country).toLocaleLowerCase()
    return text.includes(query.toLocaleLowerCase()) && (!genre || work.genre === genre) && (!format || work.format === format)
  }), [works, query, genre, format])
  const isDemoCatalog = works.length > 0 && works.every((work) => work.is_demo)

  const openWork = (work: Work) => { setSelected(work); setPage('work'); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const goDiscover = () => { setPage('discover'); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const goHome = () => { setPage('home'); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const openPreview = async () => {
    setPage('reader')
    setPreviewPages([])
    if (!usesSupabase) {
      setPreviewState('demo')
      return
    }
    setPreviewState('loading')
    try {
      const pages = await fetchPreviewPages(selected.id)
      if (!pages?.length) throw new Error('Aucun aperçu chargé.')
      setPreviewPages(pages)
      setPreviewState('ready')
    } catch {
      setPreviewState('error')
    }
  }

  return (
    <div className={'site-shell ' + (dark ? 'theme-dark' : '')}>
      <div className="topline"><span>Des histoires qui nous ressemblent.</span><span className="topline-right"><span className="top-dot" /> Une scène ouverte aux imaginaires africains</span></div>
      <header className="site-header">
        <button className="brand" onClick={goHome} aria-label="Tchitchavi — accueil"><span className="brand-symbol"><span /></span><span>Tchitchavi<span className="brand-period">.</span></span></button>
        <nav className={'main-nav ' + (menuOpen ? 'is-open' : '')} aria-label="Navigation principale">
          <button className={page === 'discover' ? 'active' : ''} onClick={goDiscover}>{t.navDiscover}</button>
          <button onClick={() => document.getElementById('creators')?.scrollIntoView({ behavior: 'smooth' })}>{t.navCreators}</button>
          <button onClick={() => document.getElementById('selections')?.scrollIntoView({ behavior: 'smooth' })}>{t.navPass}</button>
        </nav>
        <div className="header-actions">
          <button className="icon-button language-button" aria-label={t.language} onClick={() => setLanguage(language === 'fr' ? 'en' : 'fr')}><Globe2 size={17} /><span>{language.toUpperCase()}</span></button>
          <button className="icon-button theme-button" aria-label={t.theme} onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="icon-button menu-toggle" aria-label="Ouvrir le menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
        </div>
      </header>

      <main>
        {page === 'home' && <>
          <section className="hero-section">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" />{t.eyebrow}</div>
              <h1>{t.hero.split('\n').map((line, index) => <span key={line}>{index === 1 ? <>{line.split(' ').slice(0, -1).join(' ')} <em>{line.split(' ').at(-1)}</em></> : line}<br /></span>)}</h1>
              <p className="hero-description">{t.intro}</p>
              <div className="hero-ctas"><button className="button-primary" onClick={goDiscover}>{t.explore}<ArrowRight size={17} /></button><button className="button-text" onClick={() => document.getElementById('latest')?.scrollIntoView({ behavior: 'smooth' })}>Voir les nouveautés <ArrowDown size={15} /></button></div>
              <div className="hero-note"><span className="note-rule" />Pour les lecteurs. Pour celles et ceux qui racontent.</div>
            </div>
            <div className="hero-art" aria-label="Sélection de couvertures originales de démonstration">
              <div className="hero-art-caption"><span className="caption-star">✳</span><span>Des histoires<br />sans frontières</span></div>
              <div className="hero-paper" />
              <div className="hero-book hero-book-back"><Cover work={works[2] ?? demoWorks[2]} /></div>
              <div className="hero-book hero-book-front"><Cover work={works[0] ?? demoWorks[0]} /></div>
              <div className="hero-orbit-line" />
              <div className="hero-counter"><span>✳</span><span className="counter-divider" /><span>Histoires de démonstration</span></div>
              <span className="demo-stamp hero-demo-stamp">CATALOGUE DÉMO</span>
              <span className="hero-side-label">UNE NOUVELLE PAGE S’OUVRE</span>
            </div>
          </section>

          <section className="intro-strip"><span className="intro-star">✳</span><span>Un espace dédié aux mangas, BD, comics et webtoons d’Afrique et de sa diaspora.</span><button onClick={goDiscover}>Notre catalogue <ArrowRight size={14} /></button></section>

          <section className="catalog-section" id="latest">
            <div className="section-heading"><div><span className="section-kicker">LE CATALOGUE</span><h2>{t.latest}</h2><p>{t.latestSub}</p></div><button className="link-arrow" onClick={goDiscover}>{t.seeAll}<ArrowRight size={16} /></button></div>
            {loadState === 'loading' ? <div className="loading-row" aria-live="polite">{t.loading}<span className="loading-line" /></div> : loadState === 'error' ? <div className="error-panel" role="alert"><span>{t.network}</span><button onClick={() => window.location.reload()}>{t.retry}</button></div> : <div className="work-grid featured-grid">{works.slice(0, 4).map((work) => <WorkCard key={work.id} work={work} onOpen={openWork} />)}</div>}
            <div className="catalog-foot"><span>Chaque œuvre porte la signature de son créateur.</span><button className="button-outline" onClick={goDiscover}>{t.all}<ArrowRight size={15} /></button></div>
          </section>

          <section className="statement-section" id="creators"><div className="statement-index">02 <span>—</span> L’ESPRIT TCHITCHAVI</div><div className="statement-content"><p className="statement-mark">«</p><h2>{t.quote}</h2><p className="statement-sub">{t.makersSub}</p><button className="button-light" onClick={goDiscover}>{t.become}<ArrowRight size={16} /></button></div><div className="statement-drawing" aria-hidden="true"><span className="drawing-sun" /><span className="drawing-circle" /><span className="drawing-line" /></div></section>

          <section className="curated-section" id="selections"><div className="section-heading"><div><span className="section-kicker">UNE PORTE D’ENTRÉE</span><h2>{t.pick}</h2><p>{t.pickSub}</p></div></div><div className="curated-layout">{works.slice(4, 7).map((work, index) => <button key={work.id} className={'curated-card curated-' + (index + 1)} onClick={() => openWork(work)}><Cover work={work} className="curated-cover" /><span className="curated-meta"><span>{work.genre} · {work.country}</span><strong>{work.title}</strong><span>{work.creator}<ArrowRight size={14} /></span></span></button>)}</div></section>

          <section className="signup-section" id="signup-note"><div><span className="section-kicker">TCHITCHAVI, C’EST AUSSI VOUS</span><h2>{t.makers}</h2><p>Vos prochaines histoires préférées sont peut-être déjà en train de s’écrire.</p></div><button className="button-primary" onClick={goDiscover}>Explorer les œuvres<ArrowRight size={16} /></button><span className="signup-decoration">T.</span></section>
        </>}

        {page === 'discover' && <section className="discovery-page">
          <button className="back-link" onClick={goHome}><ArrowLeft size={15} /> Accueil</button>
          <div className="discovery-heading"><div><span className="section-kicker">LA BIBLIOTHÈQUE TCHITCHAVI</span><h1>{t.all}</h1><p>Des histoires originales, imaginées par des créateurs africains.</p></div>{isDemoCatalog && <span className="demo-catalog-badge"><span />{t.demo}</span>}</div>
          <div className="filter-bar"><label className="search-field"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label="Rechercher une œuvre" /></label><label className="select-field"><SlidersHorizontal size={16} /><select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label={t.genres}><option value="">{t.genres}</option>{genres.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label><label className="select-field"><select value={format} onChange={(e) => setFormat(e.target.value)} aria-label={t.formats}><option value="">{t.formats}</option>{formats.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label></div>
          <div className="results-line"><span><strong>{filtered.length}</strong> {t.results}</span><span>FR · EN <span className="muted-dot">●</span> {isDemoCatalog ? 'Œuvres de démonstration' : 'Œuvres publiées'}</span></div>
          {loadState === 'loading' ? <div className="loading-row">{t.loading}<span className="loading-line" /></div> : loadState === 'error' ? <div className="empty-state"><span className="empty-symbol">!</span><h2>{t.network}</h2><button className="button-outline" onClick={() => window.location.reload()}>{t.retry}</button></div> : filtered.length ? <div className="work-grid discovery-grid">{filtered.map((work) => <WorkCard key={work.id} work={work} onOpen={openWork} />)}</div> : <div className="empty-state"><span className="empty-symbol">⌕</span><h2>{t.emptyTitle}</h2><p>{t.emptyBody}</p><button className="button-outline" onClick={() => { setQuery(''); setGenre(''); setFormat('') }}>{t.reset}</button></div>}
        </section>}

        {page === 'work' && <section className="work-detail-page"><button className="back-link" onClick={goDiscover}><ArrowLeft size={15} />{t.back}</button><div className="work-detail"><div className="detail-cover-wrap"><Cover work={selected} className="detail-cover" />{selected.is_demo && <span className="demo-stamp">{t.demoLabel}</span>}</div><div className="detail-copy"><span className="section-kicker">{selected.genre.toUpperCase()} <span className="muted-dot">·</span> {selected.format.toUpperCase()}</span><h1>{selected.title}</h1><p className="detail-byline">{t.by} <strong>{selected.creator}</strong> <span>·</span> {selected.country}</p><p className="detail-description">{selected.description}</p><div className="detail-tags"><span>{selected.language}</span><span>{selected.format}</span><span>{selected.country}</span></div><div className="detail-facts"><span><strong>{selected.chapters}</strong> {t.chapters}</span><span><strong>{selected.pages}</strong> {t.pages}</span><span><Heart size={16} /> Histoire originale</span></div><div className="detail-purchase"><div><span>Prix de l’œuvre</span><strong>{selected.price.toLocaleString('fr-FR')} <small>FCFA</small></strong></div><button className="button-primary" onClick={() => void openPreview()}>{t.readPreview}<ArrowRight size={16} /></button><p>Aperçu accessible sans achat. Le reste se débloque après achat.</p></div><div className="creator-link"><span className="creator-avatar">{selected.creator.slice(0, 1)}</span><span><small>CRÉÉ PAR</small><strong>{selected.creator}</strong></span><ChevronRight size={16} /></div></div></div><div className="detail-lower"><span>{t.about}</span><p>{selected.longDescription}</p></div></section>}

        {page === 'reader' && (
          <section className="reader-page">
            <button className="back-link" onClick={() => setPage('work')}><ArrowLeft size={15} />{selected.title}</button>
            <div className="reader-title">
              <span className="section-kicker">{t.readerPreview} · {selected.title}</span>
              <h1>{selected.title}</h1>
              <p>{t.readerNote}</p>
            </div>
            <div className="reader-page-art" aria-live="polite">
              {previewState === 'loading' && <div className="preview-message">{t.loading}</div>}
              {previewState === 'error' && (
                <div className="preview-message" role="alert">
                  <p>Impossible de charger l’aperçu. Le contenu réservé reste inaccessible.</p>
                  <button className="button-outline" onClick={() => void openPreview()}>{t.retry}</button>
                </div>
              )}
              {previewState === 'ready' && previewPages.map((page) => (
                <img
                  className="signed-preview-page"
                  key={page.page_number}
                  src={page.signed_url}
                  alt={selected.title + ', page ' + page.page_number}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
              ))}
              {previewState === 'demo' && (
                <div className="preview-panels">
                  <div className="reader-panel panel-one"><span className="panel-moon" /><span className="panel-caption">Dans une ville où les histoires dorment sous la poussière…</span></div>
                  <div className="reader-panel panel-two"><span className="panel-figure" /><span className="panel-dialogue">« Tu entends ? Le vieux baobab raconte encore. »</span></div>
                  <div className="reader-panel panel-three"><span className="panel-window" /><span className="panel-dialogue">Alors, j’ai ouvert le livre.</span></div>
                </div>
              )}
            </div>
            <div className="reader-controls">
              <span>{previewState === 'demo' ? 'APERÇU DE DÉMONSTRATION · 3 PLANCHES' : 'APERÇU · ' + previewPages.length + ' PLANCHES'}</span>
              {previewState !== 'loading' && previewState !== 'error' && <button className="button-primary" onClick={() => setPage('work')}>{t.previewEnd}<ArrowRight size={16} /></button>}
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer"><div className="footer-main"><button className="brand footer-brand" onClick={goHome}><span className="brand-symbol"><span /></span><span>Tchitchavi<span className="brand-period">.</span></span></button><p>{t.footer}</p><span>{t.footerNote}</span></div><div className="footer-links"><span>EXPLORER</span><button onClick={goDiscover}>Toutes les œuvres</button><button onClick={goDiscover}>Par genre</button><button onClick={() => document.getElementById('creators')?.scrollIntoView({ behavior: 'smooth' })}>La démarche</button></div><div className="footer-links"><span>À PROPOS</span><button onClick={() => document.getElementById('creators')?.scrollIntoView({ behavior: 'smooth' })}>La démarche</button><button onClick={goDiscover}>Parcourir le catalogue</button></div><div className="footer-bottom"><span>© Tchitchavi 2026 · Prototype de démonstration</span><span>Fait avec soin, en Afrique de l’Ouest <span className="footer-spark">✳</span></span></div></footer>
      <button className="floating-search" aria-label="Rechercher une œuvre" onClick={goDiscover}><Search size={18} /></button>
    </div>
  )
}

export default App




