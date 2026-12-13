import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowDown, ArrowLeft, ArrowRight, ChevronDown, ChevronRight, Globe2,
  Heart, Menu, Moon, Search, SlidersHorizontal, Sun, X, ChevronLeft, ChevronRight as ChevronRightIcon,
} from 'lucide-react'
import { demoCreators, demoWorks, type Work } from './data/demoWorks'
import { fetchPreviewPages, fetchValidatedTranslation, fetchWorkChapters, fetchWorks, type PreviewAccess, type PreviewPage, type WorkChapter, usesSupabase } from './lib/catalog'
import { addWorkComment, addWorkToShelf, authClient, createReaderShelf, fetchFavorites, fetchLibrary, fetchProfileRole, fetchReaderShelves, fetchWorkComments, isFavorite, isFollowingCreator, removeWorkFromShelf, requestPasswordReset, saveReadingProgress, setCreatorFollow, setFavorite, signIn, signOut, signUp, updateAccountPassword, type LibraryWork, type ReaderShelf, type WorkComment } from './lib/auth'
import type { User } from '@supabase/supabase-js'
import { appendChapterWithPages, createDraftWithPages, createMyCreator, fetchCreatorDashboardMetrics, fetchMyCreator, fetchMyWorks, publishCreatorChapter, type CreatorAccount, type CreatorDashboardMetrics, type CreatorWorkSummary } from './lib/creator'
import { fetchWorkPrice, simulatePurchase, type WorkPrice } from './lib/checkout'
import { WorkReviews } from './components/WorkReviews'
import { ReportForm } from './components/ReportForm'
import { AdminModeration } from './components/AdminModeration'
import { CreatorWithdrawals } from './components/CreatorWithdrawals'
import { CreatorAIStudio } from './components/CreatorAIStudio'
import { SimilarStories } from './components/SimilarStories'
import { ReadingPass } from './components/ReadingPass'
import { CommentReportPicker } from './components/CommentReportPicker'
import { TrustCenter, type TrustTopic } from './components/TrustCenter'
import './App.css'

type Page = 'home' | 'discover' | 'work' | 'reader' | 'account' | 'creator' | 'trust'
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
        {work.pass_eligible && <span className="pass-badge">PASS</span>}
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
  const [trustTopic, setTrustTopic] = useState<TrustTopic>('terms')
  const [language, setLanguage] = useState<Language>('fr')
  const [dark, setDark] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [works, setWorks] = useState<Work[]>(demoWorks)
  const [selected, setSelected] = useState<Work>(demoWorks[0])
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('')
  const [format, setFormat] = useState('')
  const [country, setCountry] = useState('')
  const [workLanguage, setWorkLanguage] = useState('')
  const [priceBand, setPriceBand] = useState('')
  const [sort, setSort] = useState('newest')
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [previewPages, setPreviewPages] = useState<PreviewPage[]>([])
  const [readerTranslation, setReaderTranslation] = useState<string[]>([])
  const [previewAccess, setPreviewAccess] = useState<PreviewAccess>('preview')
  const [previewWatermarkId, setPreviewWatermarkId] = useState<string | null>(null)
  const [readerChapterTitle, setReaderChapterTitle] = useState('Chapitre 1')
  const [readerChapterNumber, setReaderChapterNumber] = useState(1)
  const [readerChapterId, setReaderChapterId] = useState<string | null>(null)
  const [availableChapters, setAvailableChapters] = useState<WorkChapter[]>([])
  const [chapterWorkId, setChapterWorkId] = useState('')
  const [chapterError, setChapterError] = useState(false)
  const [selectedChapterId, setSelectedChapterId] = useState('')
  const [previewState, setPreviewState] = useState<'demo' | 'loading' | 'ready' | 'error'>('demo')
  const [readerMode, setReaderMode] = useState<'vertical' | 'page'>('vertical')
  const [readerPageNumber, setReaderPageNumber] = useState(1)
  const [requestedReaderPage, setRequestedReaderPage] = useState(1)
  const [requestedReaderChapterId, setRequestedReaderChapterId] = useState('')
  const [progressMessage, setProgressMessage] = useState('')
  const [user, setUser] = useState<User | null>(null)
  const [profileRole, setProfileRole] = useState<'reader' | 'creator' | 'admin'>('reader')
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot' | 'reset_password'>('signin')
  const [passwordRecovery, setPasswordRecovery] = useState(false)
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [authError, setAuthError] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [library, setLibrary] = useState<LibraryWork[]>([])
  const [favoriteWorks, setFavoriteWorks] = useState<Work[]>([])
  const [readerShelves, setReaderShelves] = useState<ReaderShelf[]>([])
  const [newShelfName, setNewShelfName] = useState('')
  const [shelfTarget, setShelfTarget] = useState('')
  const [shelfWorkTarget, setShelfWorkTarget] = useState('')
  const [collectionBusy, setCollectionBusy] = useState(false)
  const [collectionMessage, setCollectionMessage] = useState('')
  const [libraryError, setLibraryError] = useState(false)
  const [libraryBusy, setLibraryBusy] = useState(false)
  const [creatorName, setCreatorName] = useState('')
  const [creatorFollowed, setCreatorFollowed] = useState(false)
  const [creatorBusy, setCreatorBusy] = useState(false)
  const [creatorMessage, setCreatorMessage] = useState('')
  const [favorite, setFavoriteState] = useState(false)
  const [favoriteBusy, setFavoriteBusy] = useState(false)
  const [favoriteMessage, setFavoriteMessage] = useState('')
  const [workComments, setWorkComments] = useState<WorkComment[]>([])
  const [commentsBusy, setCommentsBusy] = useState(false)
  const [commentsError, setCommentsError] = useState(false)
  const [commentDraft, setCommentDraft] = useState('')
  const [commentMessage, setCommentMessage] = useState('')
  const [myCreator, setMyCreator] = useState<CreatorAccount | null>(null)
  const [creatorWorkList, setCreatorWorkList] = useState<CreatorWorkSummary[]>([])
  const [creatorMetrics, setCreatorMetrics] = useState<CreatorDashboardMetrics | null>(null)
  const [creatorMetricsError, setCreatorMetricsError] = useState(false)
  const [creatorLoadState, setCreatorLoadState] = useState<'loading' | 'none' | 'ready' | 'error'>('loading')
  const [creatorFormName, setCreatorFormName] = useState('')
  const [creatorFormCountry, setCreatorFormCountry] = useState('')
  const [creatorFormBio, setCreatorFormBio] = useState('')
  const [creatorFormBusy, setCreatorFormBusy] = useState(false)
  const [creatorFormMessage, setCreatorFormMessage] = useState('')
  const [newWorkTitle, setNewWorkTitle] = useState('')
  const [newWorkGenre, setNewWorkGenre] = useState('Fantasy')
  const [newWorkFormat, setNewWorkFormat] = useState('Webtoon')
  const [newWorkLanguage, setNewWorkLanguage] = useState('Français')
  const [newWorkPrice, setNewWorkPrice] = useState(1500)
  const [newWorkRegionalPrices, setNewWorkRegionalPrices] = useState<Record<string, string>>({ NGN: '', KES: '', EUR: '', USD: '' })
  const [newWorkDescription, setNewWorkDescription] = useState('')
  const [newWorkFiles, setNewWorkFiles] = useState<File[]>([])
  const [newWorkBusy, setNewWorkBusy] = useState(false)
  const [newChapterWorkId, setNewChapterWorkId] = useState('')
  const [newChapterTitle, setNewChapterTitle] = useState('')
  const [newChapterIsPreview, setNewChapterIsPreview] = useState(false)
  const [newChapterFiles, setNewChapterFiles] = useState<File[]>([])
  const [purchaseCurrency, setPurchaseCurrency] = useState('XOF')
  const [workPrice, setWorkPrice] = useState<WorkPrice | null>({ amount: selected.price, currency: 'XOF' })
  const [priceBusy, setPriceBusy] = useState(false)
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [checkoutMessage, setCheckoutMessage] = useState('')
  const t = copy[language]

  useEffect(() => {
    if (!authClient) return
    void authClient.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data: listener } = authClient.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      if (event === 'PASSWORD_RECOVERY') { setPasswordRecovery(true); setAuthMode('reset_password'); setPage('account') }
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    void fetchProfileRole(user.id).then((role) => { if (!cancelled) setProfileRole(role) })
      .catch(() => { if (!cancelled) setProfileRole('reader') })
    return () => { cancelled = true }
  }, [user])

  useEffect(() => {
    if (!user || page !== 'account') return
    let cancelled = false
    void Promise.all([fetchLibrary(), fetchFavorites(), fetchReaderShelves()]).then(([entries, favorites, shelves]) => {
      if (!cancelled) { setLibrary(entries); setFavoriteWorks(favorites); setReaderShelves(shelves) }
    }).catch(() => {
      if (!cancelled) setLibraryError(true)
    }).finally(() => { if (!cancelled) setLibraryBusy(false) })
    return () => { cancelled = true }
  }, [user, page])

  useEffect(() => {
    if (page !== 'work' || selected.is_demo || !usesSupabase) return
    let cancelled = false
    void fetchWorkChapters(selected.id).then((chapters) => {
      if (cancelled) return
      setAvailableChapters(chapters)
      setSelectedChapterId((current) => chapters.some((chapter) => chapter.id === current) ? current : (chapters[0]?.id ?? ''))
      setChapterError(false)
      setChapterWorkId(selected.id)
    }).catch(() => {
      if (!cancelled) { setChapterError(true); setChapterWorkId(selected.id) }
    })
    return () => { cancelled = true }
  }, [page, selected])

  useEffect(() => {
    if (!user || page !== 'account') return
    let cancelled = false
    void fetchMyCreator(user.id).then(async (creator) => {
      if (!creator) {
        if (!cancelled) { setMyCreator(null); setCreatorLoadState('none') }
        return
      }
      const [items, metrics] = await Promise.all([
        fetchMyWorks(creator.id),
        fetchCreatorDashboardMetrics().catch(() => null),
      ])
      if (!cancelled) { setMyCreator(creator); setCreatorWorkList(items); setCreatorMetrics(metrics); setCreatorMetricsError(!metrics); setCreatorLoadState('ready') }
    }).catch(() => { if (!cancelled) setCreatorLoadState('error') })
    return () => { cancelled = true }
  }, [user, page])

  useEffect(() => {
    if (!user || !authClient || page !== 'work' || selected.is_demo) return
    let cancelled = false
    void isFavorite(user.id, selected.id).then((value) => {
      if (!cancelled) setFavoriteState(value)
    }).catch(() => {
      if (!cancelled) setFavoriteMessage('Le statut du favori est indisponible.')
    })
    return () => { cancelled = true }
  }, [user, page, selected])

  useEffect(() => {
    if (page !== 'work' || !usesSupabase) return
    let cancelled = false
    void fetchWorkPrice(selected.id, purchaseCurrency, selected.price).then((price) => {
      if (!cancelled) setWorkPrice(price)
    }).catch(() => { if (!cancelled) setWorkPrice(null) }).finally(() => {
      if (!cancelled) setPriceBusy(false)
    })
    return () => { cancelled = true }
  }, [page, selected, purchaseCurrency])

  useEffect(() => {
    if (!user || !authClient || page !== 'creator') return
    let cancelled = false
    void isFollowingCreator(user.id, creatorName).then((value) => {
      if (!cancelled) setCreatorFollowed(value)
    }).catch(() => {
      if (!cancelled) setCreatorMessage('Le statut du suivi est indisponible.')
    })
    return () => { cancelled = true }
  }, [user, page, creatorName])

  useEffect(() => {
    if (!usesSupabase || page !== 'work' || selected.is_demo) return
    let cancelled = false
    void fetchWorkComments(selected.id).then((items) => {
      if (!cancelled) setWorkComments(items)
    }).catch(() => {
      if (!cancelled) setCommentsError(true)
    }).finally(() => { if (!cancelled) setCommentsBusy(false) })
    return () => { cancelled = true }
  }, [page, selected])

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
    const languageMatches = !workLanguage || work.language.toLowerCase().includes(workLanguage.toLowerCase())
    const priceMatches = !priceBand || (priceBand === 'free' ? work.price === 0 : priceBand === 'under-1500' ? work.price > 0 && work.price < 1500 : priceBand === '1500-2500' ? work.price >= 1500 && work.price <= 2500 : work.price > 2500)
    return text.includes(query.toLocaleLowerCase()) && (!genre || work.genre === genre) && (!format || work.format === format) && (!country || work.country === country) && languageMatches && priceMatches
  }).sort((a, b) => sort === 'price-low' ? a.price - b.price : sort === 'price-high' ? b.price - a.price : 0), [works, query, genre, format, country, workLanguage, priceBand, sort])
  const countries = useMemo(() => Array.from(new Set(works.map((work) => work.country))).sort(), [works])
  const isDemoCatalog = works.length > 0 && works.every((work) => work.is_demo)

  const openWork = (work: Work, resumePage = 1, resumeChapterId = '') => {
    setSelected(work); setRequestedReaderPage(resumePage); setRequestedReaderChapterId(resumeChapterId); setSelectedChapterId(''); setPurchaseCurrency('XOF'); setWorkPrice({ amount: work.price, currency: 'XOF' }); setPriceBusy(usesSupabase); setCheckoutMessage(''); setFavoriteState(false); setFavoriteMessage(''); setWorkComments([]); setCommentMessage(''); setCommentsBusy(usesSupabase && !work.is_demo); setCommentsError(false); setPage('work'); window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const toggleFavorite = async () => {
    if (!user) { openAccount(); setAuthMessage('Connectez-vous pour enregistrer cette œuvre dans vos favoris.'); return }
    if (!authClient || selected.is_demo) { setFavoriteMessage('Les favoris sont disponibles pour les œuvres d’un catalogue Supabase connecté.'); return }
    setFavoriteBusy(true); setFavoriteMessage('')
    try {
      await setFavorite(user.id, selected.id, !favorite)
      setFavoriteState(!favorite)
      setFavoriteMessage(!favorite ? 'Œuvre ajoutée à vos favoris.' : 'Œuvre retirée de vos favoris.')
    } catch { setFavoriteMessage('Le favori n’a pas pu être mis à jour. Réessayez.') }
    finally { setFavoriteBusy(false) }
  }
  const startSimulatedPurchase = async () => {
    if (!user) { openAccount(); setAuthMessage('Connectez-vous pour tester cet achat simulé.'); return }
    if (!usesSupabase || !workPrice) { setCheckoutMessage('Aucun prix disponible dans cette devise sur le catalogue connecté.'); return }
    setCheckoutBusy(true); setCheckoutMessage('')
    try {
      const result = await simulatePurchase(selected.id, purchaseCurrency)
      setCheckoutMessage(result.already_owned ? 'Cette œuvre est déjà dans votre bibliothèque.' : result.simulation_notice + ' L’œuvre a été ajoutée à votre bibliothèque.')
      setLibrary(await fetchLibrary())
    } catch { setCheckoutMessage('Le paiement simulé n’a pas abouti. Aucun débit réel n’a été effectué; réessayez ou consultez la configuration Supabase.') }
    finally { setCheckoutBusy(false) }
  }
  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) { openAccount(); setAuthMessage('Connectez-vous pour participer à la conversation.'); return }
    if (!usesSupabase || selected.is_demo) { setCommentMessage('La conversation est disponible sur les œuvres d’un catalogue Supabase connecté.'); return }
    setCommentsBusy(true); setCommentMessage('')
    try {
      await addWorkComment(user.id, selected.id, commentDraft)
      setCommentDraft('')
      setWorkComments(await fetchWorkComments(selected.id))
      setCommentMessage('Votre commentaire a été publié.')
    } catch { setCommentMessage('Le commentaire n’a pas pu être publié. Vérifiez le texte puis réessayez.') }
    finally { setCommentsBusy(false) }
  }
  const openCreator = async (name: string) => {
    setCreatorName(name); setCreatorMessage(''); setPage('creator'); window.scrollTo({ top: 0, behavior: 'smooth' })
    setCreatorFollowed(false)
  }
  const changePurchaseCurrency = (currency: string) => {
    setPurchaseCurrency(currency)
    setPriceBusy(usesSupabase)
    if (!usesSupabase) setWorkPrice(currency === 'XOF' ? { amount: selected.price, currency: 'XOF' } : null)
  }
  const toggleCreatorFollow = async () => {
    if (!user) { openAccount(); setAuthMessage('Connectez-vous pour suivre ce créateur.'); return }
    setCreatorBusy(true); setCreatorMessage('')
    try {
      await setCreatorFollow(user.id, creatorName, !creatorFollowed)
      setCreatorFollowed(!creatorFollowed)
      setCreatorMessage(!creatorFollowed ? 'Créateur ajouté à vos abonnements.' : 'Créateur retiré de vos abonnements.')
    } catch { setCreatorMessage('Le suivi n’a pas pu être mis à jour. Réessayez.') }
    finally { setCreatorBusy(false) }
  }
  const goDiscover = () => { setPage('discover'); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const goHome = () => { setPage('home'); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const openTrust = (topic: TrustTopic) => { setTrustTopic(topic); setPage('trust'); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const openAccount = () => { if (user) { setLibraryBusy(true); setLibraryError(false) }; setPage('account'); setAuthError(''); setAuthMessage(''); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setAuthBusy(true); setAuthError(''); setAuthMessage('')
    try {
      if (authMode === 'forgot') {
        await requestPasswordReset(authEmail)
        setAuthMessage('Si cette adresse possède un compte, un lien de récupération vient d’être envoyé. Vérifiez votre boîte de réception.')
      } else if (authMode === 'reset_password') {
        if (authPassword.length < 8) throw new Error('Mot de passe trop court.')
        await updateAccountPassword(authPassword)
        setAuthPassword(''); setPasswordRecovery(false); setAuthMode('signin')
        setAuthMessage('Votre mot de passe a été modifié. Vous pouvez maintenant vous reconnecter.')
      } else if (authMode === 'signup') {
        const result = await signUp(authEmail, authPassword, displayName.trim())
        setAuthMessage(result.needsEmailConfirmation ? 'Compte créé. Consultez votre courriel pour confirmer votre adresse avant de vous connecter.' : 'Votre compte est prêt.')
        if (result.user && !result.needsEmailConfirmation) setUser(result.user)
      } else {
        const result = await signIn(authEmail, authPassword)
        setUser(result.user)
        if (result.user) { setLibraryBusy(true); setLibraryError(false) }
        setAuthMessage('Vous êtes connecté.')
      }
    } catch {
      setAuthError(authMode === 'signin' ? 'Connexion impossible. Vérifiez votre adresse et votre mot de passe, puis réessayez.' : authMode === 'forgot' ? 'La demande de récupération n’a pas pu être envoyée. Vérifiez l’adresse et réessayez.' : authMode === 'reset_password' ? 'Le nouveau mot de passe n’a pas pu être enregistré. Vérifiez qu’il contient au moins huit caractères.' : 'Création du compte impossible. Vérifiez les champs ou réessayez plus tard.')
    } finally { setAuthBusy(false) }
  }
  const submitCreatorProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    setCreatorFormBusy(true); setCreatorFormMessage('')
    try {
      const creator = await createMyCreator(user.id, creatorFormName, creatorFormCountry, creatorFormBio)
      const metrics = await fetchCreatorDashboardMetrics().catch(() => null)
      setMyCreator(creator); setCreatorWorkList([]); setCreatorMetrics(null); setCreatorMetricsError(false); setCreatorLoadState('ready')
      setCreatorMetrics(metrics); setCreatorMetricsError(!metrics)
      setCreatorFormMessage('Votre profil créateur est prêt. Vous pouvez préparer un premier brouillon.')
    } catch { setCreatorFormMessage('Le profil n’a pas pu être créé. Vérifiez les champs et réessayez.') }
    finally { setCreatorFormBusy(false) }
  }
  const submitCreatorWork = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user || !myCreator) return
    setNewWorkBusy(true); setCreatorFormMessage('')
    try {
      const work = await createDraftWithPages(user.id, myCreator, {
        title: newWorkTitle, genre: newWorkGenre, format: newWorkFormat, language: newWorkLanguage,
        price: Number(newWorkPrice), prices: { XOF: Number(newWorkPrice), ...Object.fromEntries(Object.entries(newWorkRegionalPrices).map(([currency, amount]) => [currency, amount.trim() ? Number(amount) : null])) }, description: newWorkDescription,
      }, newWorkFiles)
      setNewChapterWorkId(work.id)
      setNewWorkTitle(''); setNewWorkDescription(''); setNewWorkFiles([]); setNewWorkRegionalPrices({ NGN: '', KES: '', EUR: '', USD: '' })
      setCreatorWorkList(await fetchMyWorks(myCreator.id))
      const metrics = await fetchCreatorDashboardMetrics().catch(() => null)
      setCreatorMetrics(metrics); setCreatorMetricsError(!metrics)
      setCreatorFormMessage('Brouillon créé avec ses pages. Vous pouvez le publier après vérification.')
    } catch { setCreatorFormMessage('Le brouillon n’a pas pu être créé. Vérifiez les images (12 maximum, 15 Mo chacune) et réessayez.') }
    finally { setNewWorkBusy(false) }
  }
  const submitCreatorChapter = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user || !myCreator || !newChapterWorkId) return
    setNewWorkBusy(true); setCreatorFormMessage('')
    try {
      const chapter = await appendChapterWithPages(user.id, myCreator, newChapterWorkId, newChapterTitle, newChapterIsPreview, newChapterFiles)
      setNewChapterTitle(''); setNewChapterFiles([]); setNewChapterIsPreview(false)
      setCreatorWorkList(await fetchMyWorks(myCreator.id))
      setCreatorFormMessage('Chapitre ' + chapter.chapter_number + ' enregistré comme brouillon. Vérifiez ses pages avant de le publier.')
    } catch { setCreatorFormMessage('Le chapitre n’a pas pu être enregistré. Vérifiez le titre et les images puis réessayez.') }
    finally { setNewWorkBusy(false) }
  }

  const publishChapter = async (workId: string, chapterId: string) => {
    if (!myCreator) return
    setNewWorkBusy(true); setCreatorFormMessage('')
    try {
      await publishCreatorChapter(myCreator, workId, chapterId)
      const updatedCreator = myCreator.status === 'published' ? myCreator : { ...myCreator, status: 'published' }
      setMyCreator(updatedCreator)
      setCreatorWorkList(await fetchMyWorks(updatedCreator.id))
      const metrics = await fetchCreatorDashboardMetrics().catch(() => null)
      setCreatorMetrics(metrics); setCreatorMetricsError(!metrics)
      setCreatorFormMessage('Chapitre publié. Il est maintenant visible aux lecteurs.')
    } catch { setCreatorFormMessage('Le chapitre n’a pas pu être publié. Vérifiez ses pages et réessayez.') }
    finally { setNewWorkBusy(false) }
  }
  const openPreview = async (chapterId = selectedChapterId || requestedReaderChapterId) => {
    setPage('reader')
    setReaderPageNumber(requestedReaderPage)
    setProgressMessage('')
    setPreviewPages([])
    setReaderTranslation([])
    setPreviewAccess('preview')
    setPreviewWatermarkId(null)
    setReaderChapterTitle(availableChapters.find((chapter) => chapter.id === chapterId)?.title ?? 'Chapitre 1')
    setReaderChapterNumber(availableChapters.find((chapter) => chapter.id === chapterId)?.chapter_number ?? 1)
    setReaderChapterId(chapterId || null)
    if (!usesSupabase) {
      setPreviewState('demo')
      return
    }
    setPreviewState('loading')
    try {
      const result = await fetchPreviewPages(selected.id, chapterId || undefined)
      if (!result?.pages.length) throw new Error('Aucun aperçu chargé.')
      setPreviewPages(result.pages)
      setPreviewAccess(result.access)
      setPreviewWatermarkId(result.watermark_id)
      setReaderChapterTitle(result.chapter_title ?? 'Chapitre 1')
      setReaderChapterNumber(result.chapter_number ?? 1)
      setReaderChapterId(result.chapter_id)
      setPreviewState('ready')
      if (result.access === 'purchased' && user) {
        const saved = library.find((entry) => entry.id === selected.id)
        if (saved?.page_number) setReaderPageNumber(Math.min(saved.page_number, result.pages.length))
        else setReaderPageNumber(Math.min(requestedReaderPage, result.pages.length))
      }
    } catch {
      setPreviewState('error')
    }
  }

  useEffect(() => {
    if (page !== 'reader' || !readerChapterId || !usesSupabase) return
    let current = true
    void fetchValidatedTranslation(selected.id, readerChapterId, language)
      .then((segments) => { if (current) setReaderTranslation(segments) })
      .catch(() => { if (current) setReaderTranslation([]) })
    return () => { current = false }
  }, [page, selected.id, readerChapterId, language])

  useEffect(() => {
    if (page !== 'reader' || previewState !== 'ready' || readerMode !== 'vertical') return
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reader-page]'))
    if (!nodes.length) return
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0]
      const pageNumber = Number((visible?.target as HTMLElement | undefined)?.dataset.readerPage)
      if (Number.isFinite(pageNumber) && pageNumber > 0) setReaderPageNumber(pageNumber)
    }, { threshold: [0.35, 0.6, 0.85] })
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [page, previewState, readerMode, previewPages.length])

  useEffect(() => {
    if (page !== 'reader' || previewState !== 'ready' || readerMode !== 'page') return
    const node = document.querySelector<HTMLElement>('[data-reader-page="' + readerPageNumber + '"]')
    node?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [page, previewState, readerMode, readerPageNumber])

  const resumeLibraryEntry = (entry: LibraryWork) => {
    openWork(entry.work, entry.page_number ?? 1, entry.chapter_id ?? '')
  }

  const leaveReader = () => {
    if (previewState === 'ready' && previewAccess === 'purchased' && user) {
      void saveReadingProgress(user.id, selected.id, readerChapterId, readerPageNumber, readerPageNumber / Math.max(previewPages.length, 1) * 100)
    }
    setCommentsBusy(true)
    setCommentsError(false)
    setPage('work')
  }

  const refreshReaderCollections = async () => {
    if (!user) return
    const [entries, favorites, shelves] = await Promise.all([fetchLibrary(), fetchFavorites(), fetchReaderShelves()])
    setLibrary(entries); setFavoriteWorks(favorites); setReaderShelves(shelves)
  }

  const submitShelf = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user) return
    setCollectionBusy(true); setCollectionMessage('')
    try {
      await createReaderShelf(user.id, newShelfName)
      setNewShelfName('')
      await refreshReaderCollections()
      setCollectionMessage('Étagère créée.')
    } catch { setCollectionMessage('L’étagère n’a pas pu être créée. Vérifiez son nom et réessayez.') }
    finally { setCollectionBusy(false) }
  }

  const submitShelfWork = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!shelfTarget || !shelfWorkTarget) return
    setCollectionBusy(true); setCollectionMessage('')
    try {
      await addWorkToShelf(shelfTarget, shelfWorkTarget)
      await refreshReaderCollections()
      setCollectionMessage('Œuvre ajoutée à l’étagère.')
    } catch { setCollectionMessage('Cette œuvre n’a pas pu être ajoutée. Elle est peut-être déjà dans l’étagère.') }
    finally { setCollectionBusy(false) }
  }

  const deleteShelfWork = async (shelfId: string, workId: string) => {
    setCollectionBusy(true); setCollectionMessage('')
    try {
      await removeWorkFromShelf(shelfId, workId)
      await refreshReaderCollections()
      setCollectionMessage('Œuvre retirée de l’étagère.')
    } catch { setCollectionMessage('L’œuvre n’a pas pu être retirée. Réessayez.') }
    finally { setCollectionBusy(false) }
  }

  const deleteFavorite = async (workId: string) => {
    if (!user) return
    setCollectionBusy(true); setCollectionMessage('')
    try {
      await setFavorite(user.id, workId, false)
      await refreshReaderCollections()
      setCollectionMessage('Œuvre retirée des favoris.')
    } catch { setCollectionMessage('Le favori n’a pas pu être retiré. Réessayez.') }
    finally { setCollectionBusy(false) }
  }

  useEffect(() => {
    if (page !== 'reader' || previewState !== 'ready' || previewAccess !== 'purchased' || !user || !previewPages.length) return
    const progressPercent = readerPageNumber / previewPages.length * 100
    const timer = window.setTimeout(() => {
      void saveReadingProgress(user.id, selected.id, readerChapterId, readerPageNumber, progressPercent)
        .then(() => setProgressMessage('Progression enregistrée.'))
        .catch(() => setProgressMessage('La progression n’a pas pu être enregistrée.'))
    }, 500)
    return () => window.clearTimeout(timer)
  }, [page, previewState, previewAccess, user, selected.id, readerChapterId, readerPageNumber, previewPages.length])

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
          <button className="header-account" onClick={openAccount}>{user ? 'Mon compte' : 'Se connecter'}</button>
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

          {works.some((work) => work.pass_eligible) && <section className="catalog-section pass-catalog-section"><div className="section-heading"><div><span className="section-kicker">LECTURE TEMPORAIRE · 30 JOURS</span><h2>À découvrir avec le Pass</h2><p>Les œuvres du catalogue tournant, proposées par leurs créateurs et choisies par l’administration.</p></div><button className="button-outline" onClick={() => openAccount()}>Voir mon Pass</button></div><div className="work-grid">{works.filter((work) => work.pass_eligible).slice(0, 4).map((work) => <WorkCard key={work.id} work={work} onOpen={openWork} />)}</div></section>}

          <section className="signup-section" id="signup-note"><div><span className="section-kicker">TCHITCHAVI, C’EST AUSSI VOUS</span><h2>{t.makers}</h2><p>Vos prochaines histoires préférées sont peut-être déjà en train de s’écrire.</p></div><button className="button-primary" onClick={goDiscover}>Explorer les œuvres<ArrowRight size={16} /></button><span className="signup-decoration">T.</span></section>
        </>}

        {page === 'discover' && <section className="discovery-page">
          <button className="back-link" onClick={goHome}><ArrowLeft size={15} /> Accueil</button>
          <div className="discovery-heading"><div><span className="section-kicker">LA BIBLIOTHÈQUE TCHITCHAVI</span><h1>{t.all}</h1><p>Des histoires originales, imaginées par des créateurs africains.</p></div>{isDemoCatalog && <span className="demo-catalog-badge"><span />{t.demo}</span>}</div>
          <div className="filter-bar"><label className="search-field"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label="Rechercher une œuvre" /></label><label className="select-field"><SlidersHorizontal size={16} /><select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label={t.genres}><option value="">{t.genres}</option>{genres.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label><label className="select-field"><select value={format} onChange={(e) => setFormat(e.target.value)} aria-label={t.formats}><option value="">{t.formats}</option>{formats.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label><label className="select-field"><select value={workLanguage} onChange={(e) => setWorkLanguage(e.target.value)} aria-label="Filtrer par langue"><option value="">Toutes les langues</option><option value="Français">Français</option><option value="English">English</option></select><ChevronDown size={14} /></label><label className="select-field"><select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Filtrer par pays"><option value="">Tous les pays</option>{countries.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label><label className="select-field"><select value={priceBand} onChange={(e) => setPriceBand(e.target.value)} aria-label="Filtrer par prix"><option value="">Tous les prix</option><option value="free">Gratuit</option><option value="under-1500">Moins de 1 500 FCFA</option><option value="1500-2500">1 500 à 2 500 FCFA</option><option value="over-2500">Plus de 2 500 FCFA</option></select><ChevronDown size={14} /></label><label className="select-field"><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Trier les œuvres"><option value="newest">Nouveautés</option><option value="price-low">Prix croissant</option><option value="price-high">Prix décroissant</option></select><ChevronDown size={14} /></label></div>
          <div className="results-line"><span><strong>{filtered.length}</strong> {t.results}</span><span>FR · EN <span className="muted-dot">●</span> {isDemoCatalog ? 'Œuvres de démonstration' : 'Œuvres publiées'} <button className="filter-reset" onClick={() => { setQuery(''); setGenre(''); setFormat(''); setCountry(''); setWorkLanguage(''); setPriceBand(''); setSort('newest') }}>Effacer les filtres</button></span></div>
          {loadState === 'loading' ? <div className="loading-row">{t.loading}<span className="loading-line" /></div> : loadState === 'error' ? <div className="empty-state"><span className="empty-symbol">!</span><h2>{t.network}</h2><button className="button-outline" onClick={() => window.location.reload()}>{t.retry}</button></div> : filtered.length ? <div className="work-grid discovery-grid">{filtered.map((work) => <WorkCard key={work.id} work={work} onOpen={openWork} />)}</div> : <div className="empty-state"><span className="empty-symbol">⌕</span><h2>{t.emptyTitle}</h2><p>{t.emptyBody}</p><button className="button-outline" onClick={() => { setQuery(''); setGenre(''); setFormat(''); setCountry(''); setWorkLanguage(''); setPriceBand(''); setSort('newest') }}>{t.reset}</button></div>}
        </section>}

        {page === 'work' && <section className="work-detail-page"><button className="back-link" onClick={goDiscover}><ArrowLeft size={15} />{t.back}</button><div className="work-detail"><div className="detail-cover-wrap"><Cover work={selected} className="detail-cover" />{selected.is_demo && <span className="demo-stamp">{t.demoLabel}</span>}</div><div className="detail-copy"><span className="section-kicker">{selected.genre.toUpperCase()} <span className="muted-dot">·</span> {selected.format.toUpperCase()}</span><h1>{selected.title}</h1><p className="detail-byline">{t.by} <strong>{selected.creator}</strong> <span>·</span> {selected.country}</p><p className="detail-description">{selected.description}</p><div className="detail-tags"><span>{selected.language}</span><span>{selected.format}</span><span>{selected.country}</span></div><div className="detail-facts"><span><strong>{selected.chapters}</strong> {t.chapters}</span><span><strong>{selected.pages}</strong> {t.pages}</span><span><Heart size={16} /> Histoire originale</span></div><div className="detail-purchase"><div><label htmlFor="purchase-currency">Devise</label><select id="purchase-currency" value={purchaseCurrency} onChange={(event) => changePurchaseCurrency(event.target.value)}>{['XOF', 'NGN', 'KES', 'EUR', 'USD'].map((currency) => <option key={currency}>{currency}</option>)}</select><strong>{priceBusy ? '…' : workPrice ? new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: workPrice.currency }).format(workPrice.amount) : 'Prix indisponible'}</strong></div><button className="button-primary" onClick={() => void openPreview()}>{t.readPreview}<ArrowRight size={16} /></button><button className="button-outline purchase-test" onClick={() => void startSimulatedPurchase()} disabled={checkoutBusy || priceBusy || !usesSupabase || !workPrice}>{checkoutBusy ? 'Simulation…' : 'Tester l’achat simulé'} <ArrowRight size={16} /></button><p>Aucun débit réel n’est effectué. L’achat de test doit être activé sur Supabase. L’aperçu est gratuit; le reste nécessite un achat.</p></div>{checkoutMessage && <p className="auth-message" role="status">{checkoutMessage}</p>}<button className="favorite-action" onClick={() => void toggleFavorite()} disabled={favoriteBusy}><Heart size={16} fill={favorite ? 'currentColor' : 'none'} />{favoriteBusy ? 'Un instant…' : favorite ? 'Dans mes favoris' : 'Ajouter aux favoris'}</button>{favoriteMessage && <p className="auth-message" role="status">{favoriteMessage}</p>}<button className="creator-link" onClick={() => void openCreator(selected.creator)}><span className="creator-avatar">{selected.creator.slice(0, 1)}</span><span><small>CRÉÉ PAR · VOIR LE PROFIL</small><strong>{selected.creator}</strong></span><ChevronRight size={16} /></button></div></div><div className="detail-lower"><span>{t.about}</span><p>{selected.longDescription}</p></div><section className="work-comments"><div><span className="section-kicker">COMMUNAUTÉ</span><h2>La conversation</h2><p>Échangez avec respect autour de cette histoire.</p></div>{selected.is_demo ? <p className="auth-notice">Les commentaires de démonstration ne représentent pas de vrais lecteurs. La conversation sera ouverte sur le catalogue connecté.</p> : commentsBusy && !workComments.length ? <p aria-live="polite">Chargement des commentaires…</p> : commentsError ? <p className="auth-error" role="alert">Les commentaires n’ont pas pu être chargés.</p> : workComments.length ? <ul className="comment-list">{workComments.map((comment) => <li key={comment.id}><p>{comment.body}</p><time dateTime={comment.created_at}>{new Date(comment.created_at).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB')}</time></li>)}</ul> : <p>Aucun commentaire pour le moment. Lancez la conversation.</p>}{!selected.is_demo && <form className="comment-form" onSubmit={(event) => void submitComment(event)}><label htmlFor="work-comment">Votre commentaire</label><textarea id="work-comment" required maxLength={4000} rows={4} value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} placeholder="Restez bienveillant et respectueux…" /><div><span>{commentDraft.length}/4000</span><button className="button-outline" type="submit" disabled={commentsBusy || !commentDraft.trim()}>{commentsBusy ? 'Publication…' : 'Publier'}</button></div>{commentMessage && <p className="auth-message" role="status">{commentMessage}</p>}</form>}</section></section>}
        {page === 'work' && selected.pass_eligible && <p className="pass-eligibility">Cette œuvre fait partie du catalogue Pass. <button className="filter-reset" onClick={() => { openAccount(); setAuthMessage(user ? 'Consultez votre Pass lecture.' : 'Connectez-vous pour activer le Pass de démonstration.') }}>Voir le Pass</button></p>}

        {page === 'work' && !selected.is_demo && usesSupabase && <section className="chapter-picker">
          <div><span className="section-kicker">LECTURE</span><h2>Choisir un chapitre</h2></div>
          {chapterWorkId !== selected.id ? <p className="account-intro" aria-live="polite">Chargement des chapitres publiés…</p>
            : chapterError ? <div className="auth-error" role="alert">Les chapitres n’ont pas pu être chargés.<button className="filter-reset" onClick={() => { setChapterError(false); void fetchWorkChapters(selected.id).then((chapters) => { setAvailableChapters(chapters); setSelectedChapterId(chapters[0]?.id ?? ''); setChapterWorkId(selected.id) }).catch(() => { setChapterError(true); setChapterWorkId(selected.id) }) }}>Réessayer</button></div>
              : availableChapters.length ? <label htmlFor="chapter-choice">Chapitre<select id="chapter-choice" value={selectedChapterId} onChange={(event) => setSelectedChapterId(event.target.value)}>{availableChapters.map((chapter) => <option key={chapter.id} value={chapter.id}>Chapitre {chapter.chapter_number} · {chapter.title}{chapter.is_free_preview ? ' · aperçu gratuit' : ''}</option>)}</select></label>
                : <p className="auth-notice">Aucun chapitre publié pour l’instant.</p>}
        </section>}

        {page === 'work' && !selected.is_demo && <ReportForm user={user} workId={selected.id} onSignIn={() => { openAccount(); setAuthMessage('Connectez-vous pour signaler cette œuvre.')}} />}

        {page === 'work' && !selected.is_demo && <CommentReportPicker comments={workComments} user={user} onSignIn={() => { openAccount(); setAuthMessage('Connectez-vous pour signaler un commentaire.')}} />}

        {page === 'work' && <WorkReviews key={selected.id + ':' + (user?.id ?? 'anonymous')} work={selected} user={user} onSignIn={() => { openAccount(); setAuthMessage('Connectez-vous pour laisser un avis.')}} />}
        {page === 'work' && !selected.is_demo && usesSupabase && <SimilarStories key={selected.id} workId={selected.id} catalogue={works} onOpen={openWork} />}

        {page === 'creator' && <section className="discovery-page creator-page">
          <button className="back-link" onClick={() => { setCommentsBusy(true); setCommentsError(false); setPage('work') }}><ArrowLeft size={15} /> Retour à l’œuvre</button>
          <div className="creator-profile"><span className="creator-avatar creator-avatar-large">{creatorName.slice(0, 1)}</span><div><span className="section-kicker">PROFIL CRÉATEUR</span><h1>{creatorName}</h1><p>{demoCreators.find((creator) => creator.name === creatorName)?.country ?? 'Afrique de l’Ouest'}</p></div><button className="button-outline" onClick={() => void toggleCreatorFollow()} disabled={creatorBusy}>{creatorBusy ? 'Un instant…' : creatorFollowed ? 'Suivi' : 'Suivre'}</button></div>
          {creatorMessage && <p className="auth-message" role="status">{creatorMessage}</p>}
          <p className="creator-bio">{demoCreators.find((creator) => creator.name === creatorName)?.bio ?? 'Des histoires originales, imaginées par un créateur de la scène africaine.'}</p>
          <div className="section-heading"><div><span className="section-kicker">SON CATALOGUE</span><h2>Les histoires de {creatorName}</h2></div></div>
          <div className="work-grid discovery-grid">{works.filter((work) => work.creator === creatorName).map((work) => <WorkCard key={work.id} work={work} onOpen={openWork} />)}</div>
        </section>}

        {page === 'reader' && (
          <section className="reader-page">
            <button className="back-link" onClick={leaveReader}><ArrowLeft size={15} />{selected.title}</button>
            <div className="reader-title">
              <span className="section-kicker">{previewAccess === 'purchased' ? 'LECTURE ACHETÉE' : previewAccess === 'pass' ? 'LECTURE PASS' : t.readerPreview} · CHAPITRE {readerChapterNumber} · {readerChapterTitle}</span>
              <h1>{selected.title}</h1>
              <p>{previewAccess === 'purchased' ? 'Lecture débloquée pour votre compte. Le lien de page expire rapidement.' : previewAccess === 'pass' ? 'Accès temporaire inclus dans votre Pass actif. Le lien de page expire rapidement.' : t.readerNote}</p>
            </div>
            {previewState === 'ready' && <div className="reader-mode-switch" role="group" aria-label="Mode de lecture">
              <button type="button" className={readerMode === 'vertical' ? 'active' : ''} aria-pressed={readerMode === 'vertical'} onClick={() => setReaderMode('vertical')}>Défilement vertical</button>
              <button type="button" className={readerMode === 'page' ? 'active' : ''} aria-pressed={readerMode === 'page'} onClick={() => setReaderMode('page')}>Page par page</button>
            </div>}
            <div className="reader-page-art" aria-live="polite">
              {previewState === 'loading' && <div className="preview-message">{t.loading}</div>}
              {previewState === 'error' && (
                <div className="preview-message" role="alert">
                  <p>Impossible de charger l’aperçu. Le contenu réservé reste inaccessible.</p>
                  <button className="button-outline" onClick={() => void openPreview()}>{t.retry}</button>
                </div>
              )}
              {previewState === 'ready' && previewPages.filter((page) => readerMode === 'vertical' || page.page_number === readerPageNumber).map((page) => (
                <div className="signed-preview-wrap" key={page.page_number}>
                  <img data-reader-page={page.page_number} className="signed-preview-page" src={page.signed_url} alt={selected.title + ', page ' + page.page_number} loading={readerMode === 'page' ? 'eager' : 'lazy'} referrerPolicy="no-referrer" />
                  {(previewAccess === 'purchased' || previewAccess === 'pass') && previewWatermarkId && <span className="signed-page-watermark" aria-hidden="true">{previewWatermarkId}</span>}
                </div>
              ))}
              {previewState === 'demo' && (
                <div className="preview-panels">
                  <div className="reader-panel panel-one"><span className="panel-moon" /><span className="panel-caption">Dans une ville où les histoires dorment sous la poussière…</span></div>
                  <div className="reader-panel panel-two"><span className="panel-figure" /><span className="panel-dialogue">« Tu entends ? Le vieux baobab raconte encore. »</span></div>
                  <div className="reader-panel panel-three"><span className="panel-window" /><span className="panel-dialogue">Alors, j’ai ouvert le livre.</span></div>
                </div>
              )}
            </div>
            {readerTranslation.length > 0 && <section className="reader-translation"><span className="section-kicker">{language === 'fr' ? 'TRADUCTION VALIDÉE' : 'REVIEWED TRANSLATION'}</span><h2>{language === 'fr' ? 'Les bulles' : 'Speech bubbles'}</h2><ol>{readerTranslation.map((segment, index) => <li key={`${index}:${segment}`}>{segment}</li>)}</ol></section>}
            <div className="reader-controls">
              <span>{previewState === 'demo' ? 'APERÇU DE DÉMONSTRATION · 3 PLANCHES' : (previewAccess === 'purchased' ? 'ACHAT CONFIRMÉ' : previewAccess === 'pass' ? 'PASS ACTIF' : 'APERÇU') + ' · ' + previewPages.length + ' PLANCHES'}{progressMessage && <small className="progress-status" role="status">{progressMessage}</small>}</span>
              {previewState === 'ready' && readerMode === 'page' && <div className="reader-pager"><button type="button" aria-label="Page précédente" onClick={() => setReaderPageNumber((number) => Math.max(1, number - 1))} disabled={readerPageNumber <= 1}><ChevronLeft size={17} /></button><span>Page {readerPageNumber} / {previewPages.length}</span><button type="button" aria-label="Page suivante" onClick={() => setReaderPageNumber((number) => Math.min(previewPages.length, number + 1))} disabled={readerPageNumber >= previewPages.length}><ChevronRightIcon size={17} /></button></div>}
              {previewState !== 'loading' && previewState !== 'error' && <button className="button-primary" onClick={leaveReader}>{t.previewEnd}<ArrowRight size={16} /></button>}
            </div>
          </section>
        )}

        {page === 'trust' && <TrustCenter language={language} topic={trustTopic} onBack={goHome} />}

        {page === 'account' && <section className="account-page">
          <button className="back-link" onClick={goHome}><ArrowLeft size={15} /> Accueil</button>
          <div className="account-card">
            <span className="section-kicker">TCHITCHAVI · VOTRE ESPACE</span>
            {user && passwordRecovery ? <>
              <h1>Choisissez un nouveau mot de passe.</h1>
              <p className="account-intro">Utilisez au moins huit caractères. Après l’enregistrement, vous pourrez vous reconnecter avec ce mot de passe.</p>
              <form className="auth-form" onSubmit={(event) => void submitAuth(event)}>
                <label>Nouveau mot de passe<input required type="password" minLength={8} maxLength={128} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} autoComplete="new-password" /></label>
                {authError && <p className="auth-error" role="alert">{authError}</p>}{authMessage && <p className="auth-message" role="status">{authMessage}</p>}
                <button className="button-primary" type="submit" disabled={authBusy}>{authBusy ? 'Enregistrement…' : 'Enregistrer le nouveau mot de passe'} <ArrowRight size={16} /></button>
              </form>
            </> : user ? <>
              <h1>Ravi de vous retrouver.</h1>
              <p className="account-intro">Connecté avec <strong>{user.email}</strong>. Vos achats restent rattachés à ce compte.</p>
              <ReadingPass userId={user.id} />
              {authMessage && <p className="auth-message" role="status">{authMessage}</p>}
              <div className="library-block">
                <h2>Ma bibliothèque</h2>
                {libraryBusy ? <p className="account-intro" aria-live="polite">Chargement de votre bibliothèque…</p>
                  : libraryError ? <p className="auth-error" role="alert">Votre espace lecteur n’a pas pu être chargé. Réouvrez votre compte pour réessayer.</p>
                    : library.length ? <ul>{library.map((entry) => <li key={entry.id}><strong>{entry.title}</strong><span>Par {entry.creator_name}</span>{entry.progress_percent !== null && <span>Progression · page {entry.page_number} · {Math.round(entry.progress_percent)} %</span>}<button className="library-open" onClick={() => resumeLibraryEntry(entry)}>{entry.progress_percent ? 'Reprendre la lecture' : 'Ouvrir l’œuvre'} <ArrowRight size={14} /></button></li>)}</ul>
                      : <div className="auth-notice">Votre bibliothèque est encore vide. Les œuvres achetées apparaîtront ici.</div>}
              </div>
              <section className="reader-collections">
                <div className="library-block">
                  <h2>Mes favoris</h2>
                  {libraryBusy ? <p className="account-intro" aria-live="polite">Chargement des favoris…</p>
                    : favoriteWorks.length ? <ul>{favoriteWorks.map((work) => <li key={work.id}><strong>{work.title}</strong><span>Par {work.creator} · {work.country}</span><div className="collection-actions"><button className="library-open" onClick={() => openWork(work)}>Ouvrir l’œuvre <ArrowRight size={14} /></button><button className="collection-remove" onClick={() => void deleteFavorite(work.id)} disabled={collectionBusy}>Retirer des favoris</button></div></li>)}</ul>
                      : <div className="auth-notice">Aucun favori pour le moment. Enregistrez une œuvre depuis sa fiche.</div>}
                </div>
                <div className="library-block">
                  <h2>Mes étagères</h2>
                  <form className="collection-form" onSubmit={(event) => void submitShelf(event)}>
                    <label htmlFor="new-shelf-name">Nom de la nouvelle étagère</label><div><input id="new-shelf-name" required minLength={1} maxLength={80} value={newShelfName} onChange={(event) => setNewShelfName(event.target.value)} placeholder="À lire, mes coups de cœur…" /><button className="button-outline" type="submit" disabled={collectionBusy || !newShelfName.trim()}>{collectionBusy ? 'Enregistrement…' : 'Créer'}</button></div>
                  </form>
                  {readerShelves.length > 0 && <form className="collection-form" onSubmit={(event) => void submitShelfWork(event)}>
                    <label htmlFor="shelf-target">Ajouter une œuvre à une étagère</label><div className="creator-form-row"><select id="shelf-target" required value={shelfTarget} onChange={(event) => setShelfTarget(event.target.value)}><option value="">Choisir une étagère</option>{readerShelves.map((shelf) => <option key={shelf.id} value={shelf.id}>{shelf.name}</option>)}</select><select aria-label="Choisir une œuvre" required value={shelfWorkTarget} onChange={(event) => setShelfWorkTarget(event.target.value)}><option value="">Choisir une œuvre</option>{works.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}</select></div><button className="button-outline" type="submit" disabled={collectionBusy || !shelfTarget || !shelfWorkTarget}>Ajouter à l’étagère</button>
                  </form>}
                  {readerShelves.map((shelf) => <section className="shelf-card" key={shelf.id}><h3>{shelf.name}</h3>{shelf.works.length ? <ul>{shelf.works.map((work) => <li key={work.id}><span>{work.title} · {work.creator}</span><button className="collection-remove" onClick={() => void deleteShelfWork(shelf.id, work.id)} disabled={collectionBusy}>Retirer</button></li>)}</ul> : <p className="account-intro">Cette étagère est encore vide.</p>}</section>)}
                </div>
                {collectionMessage && <p className="auth-message" role="status">{collectionMessage}</p>}
              </section>
              <section className="creator-studio">
                <span className="section-kicker">POUR LES CRÉATEURS</span><h2>Votre espace créateur</h2>
                {creatorLoadState === 'loading' ? <p className="account-intro" aria-live="polite">Chargement de votre espace…</p>
                  : creatorLoadState === 'error' ? <p className="auth-error" role="alert">L’espace créateur n’a pas pu être chargé.</p>
                    : creatorLoadState === 'none' ? <form className="auth-form" onSubmit={(event) => void submitCreatorProfile(event)}>
                      <p className="account-intro">Présentez-vous et préparez vos histoires pour les lecteurs.</p>
                      <label>Nom public<input required maxLength={100} value={creatorFormName} onChange={(event) => setCreatorFormName(event.target.value)} /></label>
                      <label>Pays<input required maxLength={80} value={creatorFormCountry} onChange={(event) => setCreatorFormCountry(event.target.value)} placeholder="Ex. Sénégal, Nigeria…" /></label>
                      <label>Biographie<textarea required maxLength={2000} rows={3} value={creatorFormBio} onChange={(event) => setCreatorFormBio(event.target.value)} /></label>
                      <button className="button-primary" type="submit" disabled={creatorFormBusy}>{creatorFormBusy ? 'Création…' : 'Créer mon profil créateur'} <ArrowRight size={16} /></button>
                    </form> : myCreator && <>
                      <p className="account-intro"><strong>{myCreator.display_name}</strong> · {myCreator.country} · Profil {myCreator.status === 'published' ? 'public' : 'brouillon'}</p>
                      <section className="creator-dashboard">
                        <h3>Votre activité</h3>
                        {creatorMetricsError ? <p className="auth-notice">Les chiffres de vente sont indisponibles. Vos œuvres restent accessibles.</p> : creatorMetrics && <>
                          <div className="creator-metrics-grid"><article><strong>{creatorMetrics.works_published} / {creatorMetrics.works_total}</strong><span>Œuvres publiées</span></article><article><strong>{creatorMetrics.paid_sales}</strong><span>Ventes confirmées</span></article><article><strong>{creatorMetrics.unique_readers}</strong><span>Lecteurs acheteurs</span></article></div>
                          {creatorMetrics.wallets.length ? <div className="creator-wallet-list">{creatorMetrics.wallets.map((wallet) => <article key={wallet.currency}><strong>{new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: wallet.currency }).format(Number(wallet.lifetime_earnings))}</strong><span>Revenus cumulés · {wallet.currency}</span><small>{new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: wallet.currency }).format(Number(wallet.pending_balance))} en attente · {new Intl.NumberFormat(language === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency: wallet.currency }).format(Number(wallet.available_balance))} disponibles</small></article>)}</div> : <p className="account-intro">Les ventes et revenus apparaîtront après les premiers achats.</p>}
                        </>}
                      </section>
                      <CreatorWithdrawals creator={myCreator} metrics={creatorMetrics} onRequested={async () => {
                        const latest = await fetchCreatorDashboardMetrics()
                        setCreatorMetrics(latest)
                      }} />
                      <div className="creator-work-list">{creatorWorkList.length ? creatorWorkList.map((work) => <article key={work.id}><div><strong>{work.title}</strong><span>{work.status === 'published' ? 'Publiée' : 'Brouillon'} · {work.chapter_count} chapitres · {work.page_count} pages</span></div><ul className="creator-chapter-list">{work.chapters.map((chapter) => <li key={chapter.id}><span>Chapitre {chapter.chapter_number} · {chapter.title}{chapter.is_free_preview ? ' · aperçu gratuit' : ''}</span>{chapter.status === 'published' ? <small>Publié</small> : <button className="button-outline" onClick={() => void publishChapter(work.id, chapter.id)} disabled={newWorkBusy}>Publier le chapitre</button>}</li>)}</ul></article>) : <p className="auth-notice">Aucune œuvre pour le moment. Préparez un premier chapitre ci-dessous.</p>}</div>
                      <form className="auth-form creator-work-form" onSubmit={(event) => void submitCreatorWork(event)}>
                        <h3>Préparer une œuvre</h3>
                        <label>Titre<input required maxLength={160} value={newWorkTitle} onChange={(event) => setNewWorkTitle(event.target.value)} /></label>
                        <div className="creator-form-row"><label>Genre<select value={newWorkGenre} onChange={(event) => setNewWorkGenre(event.target.value)}>{genres.map((item) => <option key={item}>{item}</option>)}</select></label><label>Format<select value={newWorkFormat} onChange={(event) => setNewWorkFormat(event.target.value)}>{formats.map((item) => <option key={item}>{item}</option>)}</select></label></div>
                        <div className="creator-form-row"><label>Langue<select value={newWorkLanguage} onChange={(event) => setNewWorkLanguage(event.target.value)}><option>Français</option><option>English</option><option>Français · English</option></select></label><label>Prix principal (XOF)<input required type="number" min={0} max={1000000} step={1} value={newWorkPrice} onChange={(event) => setNewWorkPrice(Number(event.target.value))} /></label></div>
                        <fieldset className="price-grid"><legend>Prix régionaux facultatifs</legend><p>Entrez un montant par devise. Aucune conversion automatique n’est appliquée.</p>{Object.keys(newWorkRegionalPrices).map((currency) => <label key={currency}>{currency}<input type="number" min={0} max={1000000} step={1} value={newWorkRegionalPrices[currency]} onChange={(event) => setNewWorkRegionalPrices((current) => ({ ...current, [currency]: event.target.value }))} placeholder="Montant" /></label>)}</fieldset>
                        <label>Résumé<textarea required maxLength={2000} rows={3} value={newWorkDescription} onChange={(event) => setNewWorkDescription(event.target.value)} /></label>
                        <label>Pages du premier chapitre (1 à 12 images)<input required type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={(event) => setNewWorkFiles(Array.from(event.target.files ?? []))} /><small>Les trois premières pages sont marquées comme aperçu gratuit. JPEG, PNG, WebP ou AVIF; 15 Mo maximum par page.</small></label>
                        <button className="button-primary" type="submit" disabled={newWorkBusy || newWorkFiles.length === 0}>{newWorkBusy ? 'Enregistrement…' : 'Créer le brouillon'} <ArrowRight size={16} /></button>
                      </form>
                      {creatorWorkList.length > 0 && <form className="auth-form creator-work-form" onSubmit={(event) => void submitCreatorChapter(event)}>
                        <h3>Ajouter un chapitre</h3>
                        <label>Œuvre<select required value={newChapterWorkId} onChange={(event) => setNewChapterWorkId(event.target.value)}><option value="">Choisir une œuvre</option>{creatorWorkList.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}</select></label>
                        <label>Titre du chapitre<input required maxLength={160} value={newChapterTitle} onChange={(event) => setNewChapterTitle(event.target.value)} placeholder="Ex. Le marché des vents" /></label>
                        <label className="check-field"><input type="checkbox" checked={newChapterIsPreview} onChange={(event) => setNewChapterIsPreview(event.target.checked)} /><span>Rendre ce chapitre entièrement gratuit</span></label>
                        <label>Pages (1 à 12 images)<input required type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={(event) => setNewChapterFiles(Array.from(event.target.files ?? []))} /><small>Si le chapitre est gratuit, toutes ses pages seront ouvertes en aperçu.</small></label>
                        <button className="button-primary" type="submit" disabled={newWorkBusy || !newChapterWorkId || newChapterFiles.length === 0}>{newWorkBusy ? 'Enregistrement…' : 'Enregistrer le brouillon'} <ArrowRight size={16} /></button>
                      </form>}
                      <CreatorAIStudio works={creatorWorkList} language={language} />
                    </>}
                {creatorFormMessage && <p className="auth-message" role="status">{creatorFormMessage}</p>}
              </section>
              {user && profileRole === 'admin' && <AdminModeration />}
              <button className="button-primary" onClick={async () => { await signOut(); setUser(null); setAuthMessage('Vous êtes déconnecté.') }}>Se déconnecter <ArrowRight size={16} /></button>
            </> : <>
              <h1>{authMode === 'forgot' ? 'Récupérez votre compte.' : authMode === 'signup' ? 'Créez votre espace lecteur.' : 'Retrouvez vos histoires.'}</h1>
              <p className="account-intro">{authClient ? authMode === 'forgot' ? 'Un lien sécurisé sera envoyé à l’adresse associée à votre compte.' : 'Connectez-vous pour retrouver vos achats et votre progression de lecture.' : 'La création de compte sera activée dès que le projet Supabase sera configuré.'}</p>
              {!authClient ? <div className="auth-notice" role="status">Les comptes sont indisponibles dans la démo locale. Le catalogue et les aperçus de démonstration restent accessibles.</div> : <form className="auth-form" onSubmit={(event) => void submitAuth(event)}>
                {authMode === 'signup' && <label>Nom affiché<input required maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" /></label>}
                <label>Adresse courriel<input required type="email" maxLength={254} value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} autoComplete="email" /></label>
                {authMode !== 'forgot' && <label>Mot de passe<input required type="password" minLength={8} maxLength={128} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} /></label>}
                {authError && <p className="auth-error" role="alert">{authError}</p>}
                {authMessage && <p className="auth-message" role="status">{authMessage}</p>}
                <button className="button-primary" type="submit" disabled={authBusy}>{authBusy ? 'Un instant…' : authMode === 'forgot' ? 'Envoyer le lien de récupération' : authMode === 'signin' ? 'Se connecter' : 'Créer mon compte'} <ArrowRight size={16} /></button>
                {authMode === 'signin' && <button className="auth-switch" type="button" onClick={() => { setAuthMode('forgot'); setAuthError(''); setAuthMessage('') }}>Mot de passe oublié ?</button>}
                <button className="auth-switch" type="button" onClick={() => { setAuthMode(authMode === 'signin' || authMode === 'forgot' ? 'signup' : 'signin'); setAuthError(''); setAuthMessage('') }}>{authMode === 'signup' ? 'Déjà un compte ? Connectez-vous.' : 'Pas encore de compte ? Créez-en un.'}</button>
              </form>}
            </>}
          </div>
        </section>}
      </main>

      <footer className="site-footer"><div className="footer-main"><button className="brand footer-brand" onClick={goHome}><span className="brand-symbol"><span /></span><span>Tchitchavi<span className="brand-period">.</span></span></button><p>{t.footer}</p><span>{t.footerNote}</span></div><div className="footer-links"><span>EXPLORER</span><button onClick={goDiscover}>Toutes les œuvres</button><button onClick={goDiscover}>Par genre</button><button onClick={() => document.getElementById('creators')?.scrollIntoView({ behavior: 'smooth' })}>La démarche</button></div><div className="footer-links"><span>CONFIANCE</span><button onClick={() => openTrust('terms')}>Conditions d’utilisation</button><button onClick={() => openTrust('refunds')}>Achats et remboursements</button><button onClick={() => openTrust('privacy')}>Données et confidentialité</button><button onClick={() => openTrust('content')}>Règles de contenu</button><button onClick={() => openTrust('copyright')}>Droits d’auteur</button><button onClick={() => openTrust('creator')}>Repères créateurs</button></div><div className="footer-bottom"><span>© Tchitchavi 2026 · Prototype de démonstration</span><span>Fait avec soin, en Afrique de l’Ouest <span className="footer-spark">✳</span></span></div></footer>
      <button className="floating-search" aria-label="Rechercher une œuvre" onClick={goDiscover}><Search size={18} /></button>
    </div>
  )
}

export default App
