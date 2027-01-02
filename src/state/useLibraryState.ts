import type { User } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Creator, Work } from '../data/catalogTypes'
import type { Currency } from '../data/i18n'
import {
  type PriceRevision,
  type PromoCodeRecord,
  type StudioChapter,
  type StudioPlate,
  type StudioProject,
  type StudioWorkStatus,
} from '../data/studioTypes'
import {
  addRemoteChapter,
  createCreatorPromoCodeRemote,
  createRemoteStudioProject,
  deleteCreatorPromoCodeRemote,
  deleteRemoteChapter,
  deleteRemotePlate,
  deleteRemoteStudioProject,
  fetchMyPromoCodes,
  fetchMyStudioProjects,
  fetchPublicCatalog,
  fetchUserLibraryData,
  fetchUserProfile,
  initiateChapterCheckout,
  persistChapterOrder,
  persistPlateOrder,
  previewCheckoutPromo,
  recordChapterPriceRevisionRemote,
  saveProgressRemote,
  setCreatorFollowRemote,
  setFavoriteRemote,
  toggleCreatorPromoCodeRemote,
  updateCreatorPixelsRemote,
  updateRemoteChapter,
  updateRemoteStudioProject,
  updateUserProfile,
  uploadCoverToStorage,
  uploadPlatesToPrivateStorage,
  type PromoPreviewResult,
  type PurchasedChapterRecord,
  type UserProfile,
} from '../lib/afrocomicsApi'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'

export type ReadingProgressEntry = {
  chapter: number
  page: number
  totalPages: number
  updatedAt: number
}

export type ReaderPrefs = {
  mode: 'scroll' | 'page'
}

type GuestLibrary = {
  favoriteIds: string[]
  followedCreators: string[]
  progressByWork: Record<string, ReadingProgressEntry>
  readerPrefs: ReaderPrefs
}

const STORAGE_KEY = 'afrocomics:reader:v1'
const OBSOLETE_KEYS = ['afrocomics:n2:guest:v2', 'afrocomics:n2:guest:v1', 'afrocomics:n1:library:v3', 'afrocomics:n1:library:v1']

const defaultGuestState: GuestLibrary = {
  favoriteIds: [],
  followedCreators: [],
  progressByWork: {},
  readerPrefs: { mode: 'scroll' },
}

function loadGuestState(): GuestLibrary {
  if (typeof window === 'undefined') return defaultGuestState
  try {
    for (const key of OBSOLETE_KEYS) {
      window.localStorage.removeItem(key)
    }
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultGuestState
    const parsed = JSON.parse(raw) as Partial<GuestLibrary>
    return {
      favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : [],
      followedCreators: Array.isArray(parsed.followedCreators) ? parsed.followedCreators : [],
      progressByWork: parsed.progressByWork && typeof parsed.progressByWork === 'object' ? parsed.progressByWork : {},
      readerPrefs: { mode: parsed.readerPrefs?.mode === 'page' ? 'page' : 'scroll' },
    }
  } catch {
    return defaultGuestState
  }
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

export function useLibraryState() {
  const [guest, setGuest] = useState<GuestLibrary>(() => loadGuestState())
  const [storageWarning, setStorageWarning] = useState<string | null>(null)

  const [catalogWorks, setCatalogWorks] = useState<Work[]>([])
  const [catalogCreators, setCatalogCreators] = useState<Creator[]>([])
  const [catalogLoading, setCatalogLoading] = useState<boolean>(
    typeof window !== 'undefined' && isSupabaseConfigured,
  )
  const [catalogError, setCatalogError] = useState<string | null>(null)

  const [authReady, setAuthReady] = useState<boolean>(
    typeof window === 'undefined' || !isSupabaseConfigured,
  )
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)

  const [remoteFavoriteIds, setRemoteFavoriteIds] = useState<string[]>([])
  const [remoteUnlockedIds, setRemoteUnlockedIds] = useState<string[]>([])
  const [remoteBundleUnlockedWorkIds, setRemoteBundleUnlockedWorkIds] = useState<string[]>([])
  const [remoteUnlockedChapterIds, setRemoteUnlockedChapterIds] = useState<string[]>([])
  const [purchasedChapters, setPurchasedChapters] = useState<PurchasedChapterRecord[]>([])
  const [remoteFollowedCreators, setRemoteFollowedCreators] = useState<string[]>([])
  const [remoteProgressByWork, setRemoteProgressByWork] = useState<Record<string, ReadingProgressEntry>>({})
  const [remoteStudioProjects, setRemoteStudioProjects] = useState<StudioProject[]>([])
  const [remotePromoCodes, setRemotePromoCodes] = useState<PromoCodeRecord[]>([])
  const [studioLoading, setStudioLoading] = useState(false)

  const syncedUserIdRef = useRef<string | null>(null)
  const workPatchTimersRef = useRef<Record<string, number>>({})
  const workPendingPatchesRef = useRef<Record<string, Partial<StudioProject>>>({})
  const chapterPatchTimersRef = useRef<Record<string, number>>({})
  const chapterPendingPatchesRef = useRef<Record<string, Partial<StudioChapter>>>({})
  const progressTimerRef = useRef<Record<string, number>>({})

  useEffect(() => {
    const workTimers = workPatchTimersRef
    const chTimers = chapterPatchTimersRef
    const progTimers = progressTimerRef
    return () => {
      Object.values(workTimers.current).forEach((id) => window.clearTimeout(id))
      Object.values(chTimers.current).forEach((id) => window.clearTimeout(id))
      Object.values(progTimers.current).forEach((id) => window.clearTimeout(id))
    }
  }, [])

  const commitGuest = useCallback((updater: (prev: GuestLibrary) => GuestLibrary) => {
    setGuest((prev) => {
      const next = updater(prev)
      if (next === prev) return prev
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        setStorageWarning(null)
      } catch {
        setStorageWarning('Stockage local presque plein sur cet appareil.')
      }
      return next
    })
  }, [])

  // 1. Fetch live public catalogue & creators from Supabase
  const refreshCatalog = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setCatalogWorks([])
      setCatalogCreators([])
      setCatalogLoading(false)
      return
    }
    try {
      setCatalogError(null)
      const { works, creators } = await fetchPublicCatalog()
      setCatalogWorks(works)
      setCatalogCreators(creators)
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Erreur de connexion au catalogue.')
    } finally {
      setCatalogLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let active = true
    void fetchPublicCatalog()
      .then(({ works, creators }) => {
        if (!active) return
        setCatalogError(null)
        setCatalogWorks(works)
        setCatalogCreators(creators)
      })
      .catch((err: unknown) => {
        if (!active) return
        setCatalogError(err instanceof Error ? err.message : 'Erreur de connexion au catalogue.')
      })
      .finally(() => {
        if (active) setCatalogLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  // 2. Load authenticated user profile + library + studio projects
  const syncSignedInUser = useCallback(async (signedUser: User | null, options?: { silent?: boolean }) => {
    if (!signedUser || !isSupabaseConfigured) {
      syncedUserIdRef.current = null
      setProfile(null)
      setRemoteFavoriteIds([])
      setRemoteUnlockedIds([])
      setRemoteBundleUnlockedWorkIds([])
      setRemoteUnlockedChapterIds([])
      setPurchasedChapters([])
      setRemoteFollowedCreators([])
      setRemoteProgressByWork({})
      setRemoteStudioProjects([])
      setRemotePromoCodes([])
      setStudioLoading(false)
      return
    }

    const isSameUser = syncedUserIdRef.current === signedUser.id
    syncedUserIdRef.current = signedUser.id
    if (!options?.silent && !isSameUser) {
      setStudioLoading(true)
    }
    try {
      const [prof, libData, studioData, promoData] = await Promise.all([
        fetchUserProfile(signedUser.id, signedUser.email ?? ''),
        fetchUserLibraryData(signedUser.id),
        fetchMyStudioProjects(signedUser.id),
        fetchMyPromoCodes(signedUser.id),
      ])
      if (syncedUserIdRef.current !== signedUser.id) return
      setProfile(prof)
      if (libData) {
        setRemoteFavoriteIds(libData.favoriteIds)
        setRemoteUnlockedIds(libData.unlockedIds)
        setRemoteBundleUnlockedWorkIds(libData.bundleUnlockedWorkIds)
        setRemoteUnlockedChapterIds(libData.unlockedChapterIds)
        setPurchasedChapters(libData.purchasedChapters)
        setRemoteFollowedCreators(libData.followedCreators)
        setRemoteProgressByWork(libData.progressByWork)
      }
      setRemoteStudioProjects(studioData)
      setRemotePromoCodes(promoData)
    } finally {
      if (syncedUserIdRef.current === signedUser.id) {
        setStudioLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!supabase) return
    let active = true

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      const currentUser = data.session?.user ?? null
      setUser(currentUser)
      setAuthReady(true)
      if (currentUser?.id !== syncedUserIdRef.current) {
        void syncSignedInUser(currentUser)
      }
    })

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      const nextUser = session?.user ?? null
      setAuthReady(true)

      if (event === 'TOKEN_REFRESHED') {
        if (nextUser) setUser(nextUser)
        return
      }
      if (nextUser && nextUser.id === syncedUserIdRef.current && event !== 'USER_UPDATED') {
        return
      }

      setUser(nextUser)
      void syncSignedInUser(nextUser, { silent: event === 'USER_UPDATED' })
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [syncSignedInUser])

  // 3. Auth actions
  const signIn = useCallback(async (email: string, password: string): Promise<{ error: string | null }> => {
    if (!supabase) return { error: 'Service d’authentification indisponible.' }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      if (error.message.toLowerCase().includes('invalid login')) {
        return { error: 'Adresse e-mail ou mot de passe incorrect.' }
      }
      if (error.message.toLowerCase().includes('email not confirmed')) {
        return { error: 'Veuillez confirmer votre adresse e-mail via le lien reçu avant de vous connecter.' }
      }
      return { error: error.message }
    }
    return { error: null }
  }, [])

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      displayName: string,
    ): Promise<{ error: string | null; needsConfirmation?: boolean }> => {
      if (!supabase) return { error: 'Service d’authentification indisponible.' }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { display_name: displayName.trim() },
        },
      })
      if (error) {
        if (error.message.toLowerCase().includes('already registered')) {
          return { error: 'Un compte existe déjà avec cette adresse e-mail. Essayez de vous connecter.' }
        }
        return { error: error.message }
      }
      const needsConfirmation = Boolean(data.user && !data.session)
      return { error: null, needsConfirmation }
    },
    [],
  )

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
  }, [])

  const saveProfile = useCallback(
    async (patch: { displayName?: string; preferredCurrency?: Currency }) => {
      if (!user) return { error: 'Non connecté.' }
      const res = await updateUserProfile(user.id, patch)
      if (!res.error) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                displayName: patch.displayName?.trim() || prev.displayName,
                preferredCurrency: patch.preferredCurrency ?? prev.preferredCurrency,
              }
            : prev,
        )
      }
      return res
    },
    [user],
  )

  const saveCreatorPixels = useCallback(
    async (input: { metaPixelId: string; tiktokPixelId: string }): Promise<{ error: string | null }> => {
      if (!user) return { error: 'Connexion requise.' }
      const res = await updateCreatorPixelsRemote(user.id, profile?.displayName || user.email || 'Créateur', input)
      if (!res.error) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                creatorId: prev.creatorId ?? res.creatorId ?? null,
                metaPixelId: res.metaPixelId ?? '',
                tiktokPixelId: res.tiktokPixelId ?? '',
              }
            : prev,
        )
        void refreshCatalog()
      }
      return { error: res.error }
    },
    [user, profile, refreshCatalog],
  )

  const createPromoCode = useCallback(
    async (input: {
      code: string
      workId: string | null
      discountType: 'percent' | 'fixed'
      discountValue: number
      discountCurrency: Currency
      maxUses: number | null
      expiresAt: string | null
    }): Promise<{ error: string | null }> => {
      if (!user) return { error: 'Connexion requise.' }
      const res = await createCreatorPromoCodeRemote(user.id, profile?.displayName || user.email || 'Créateur', input)
      if (res.promo) {
        setRemotePromoCodes((prev) => [res.promo!, ...prev])
      }
      return { error: res.error }
    },
    [user, profile],
  )

  const togglePromoCode = useCallback(
    async (promoId: string, active: boolean): Promise<{ error: string | null }> => {
      if (!user) return { error: 'Connexion requise.' }
      const res = await toggleCreatorPromoCodeRemote(promoId, active)
      if (!res.error) {
        setRemotePromoCodes((prev) => prev.map((p) => (p.id === promoId ? { ...p, active } : p)))
      }
      return res
    },
    [user],
  )

  const deletePromoCode = useCallback(
    async (promoId: string): Promise<{ error: string | null }> => {
      if (!user) return { error: 'Connexion requise.' }
      const res = await deleteCreatorPromoCodeRemote(promoId)
      if (!res.error) {
        setRemotePromoCodes((prev) => prev.filter((p) => p.id !== promoId))
      }
      return res
    },
    [user],
  )

  // 4. Unified reader state
  const isSignedIn = Boolean(user && isSupabaseConfigured)
  const favoriteIds = isSignedIn ? remoteFavoriteIds : guest.favoriteIds
  const unlockedIds = isSignedIn ? remoteUnlockedIds : []
  const bundleUnlockedWorkIds = isSignedIn ? remoteBundleUnlockedWorkIds : []
  const unlockedChapterIds = isSignedIn ? remoteUnlockedChapterIds : []
  const followedCreators = isSignedIn ? remoteFollowedCreators : guest.followedCreators
  const progressByWork = isSignedIn ? remoteProgressByWork : guest.progressByWork
  const studioProjects = isSignedIn ? remoteStudioProjects : []
  const promoCodes = isSignedIn ? remotePromoCodes : []

  const toggleFavorite = useCallback(
    (workId: string) => {
      if (isSignedIn && user && isUuid(workId)) {
        const exists = remoteFavoriteIds.includes(workId)
        setRemoteFavoriteIds((prev) => (exists ? prev.filter((id) => id !== workId) : [workId, ...prev]))
        void setFavoriteRemote(user.id, workId, !exists)
        return
      }
      commitGuest((prev) => ({
        ...prev,
        favoriteIds: prev.favoriteIds.includes(workId)
          ? prev.favoriteIds.filter((id) => id !== workId)
          : [workId, ...prev.favoriteIds],
      }))
    },
    [isSignedIn, user, remoteFavoriteIds, commitGuest],
  )

  const toggleFollowCreator = useCallback(
    (creatorName: string) => {
      if (isSignedIn && user) {
        const creatorObj = catalogCreators.find((c) => c.name === creatorName)
        const exists = remoteFollowedCreators.includes(creatorName)
        setRemoteFollowedCreators((prev) =>
          exists ? prev.filter((name) => name !== creatorName) : [creatorName, ...prev],
        )
        if (creatorObj && isUuid(creatorObj.id)) {
          void setCreatorFollowRemote(user.id, creatorObj.id, !exists)
        }
        return
      }
      commitGuest((prev) => ({
        ...prev,
        followedCreators: prev.followedCreators.includes(creatorName)
          ? prev.followedCreators.filter((name) => name !== creatorName)
          : [creatorName, ...prev.followedCreators],
      }))
    },
    [isSignedIn, user, catalogCreators, remoteFollowedCreators, commitGuest],
  )

  const saveProgress = useCallback(
    (workId: string, chapter: number, page: number, totalPages: number) => {
      const now = Date.now()
      if (isSignedIn && user && isUuid(workId)) {
        setRemoteProgressByWork((prev) => {
          const existing = prev[workId]
          if (existing && existing.chapter === chapter && existing.page === page && existing.totalPages === totalPages) {
            return prev
          }
          return {
            ...prev,
            [workId]: { chapter, page, totalPages, updatedAt: now },
          }
        })
        if (progressTimerRef.current[workId]) {
          window.clearTimeout(progressTimerRef.current[workId])
        }
        const uid = user.id
        progressTimerRef.current[workId] = window.setTimeout(() => {
          delete progressTimerRef.current[workId]
          void saveProgressRemote(uid, workId, chapter, page, totalPages)
        }, 800)
        return
      }
      commitGuest((prev) => {
        const existing = prev.progressByWork[workId]
        if (existing && existing.chapter === chapter && existing.page === page && existing.totalPages === totalPages) {
          return prev
        }
        return {
          ...prev,
          progressByWork: {
            ...prev.progressByWork,
            [workId]: { chapter, page, totalPages, updatedAt: now },
          },
        }
      })
    },
    [isSignedIn, user, commitGuest],
  )

  const updateReaderPrefs = useCallback(
    (patch: Partial<ReaderPrefs>) => {
      commitGuest((prev) => ({
        ...prev,
        readerPrefs: { ...prev.readerPrefs, ...patch },
      }))
    },
    [commitGuest],
  )

  // 5. Server-side live chapter / series bundle checkout + promo preview (zero simulated payment)
  const validatePromoCode = useCallback(
    async (params: {
      purchaseKind: 'chapter' | 'bundle'
      workId: string
      chapterId?: string
      currency: Currency
      promoCode: string
    }): Promise<PromoPreviewResult> => {
      if (!isSupabaseConfigured) {
        return { valid: false, error: 'Service momentanément indisponible.' }
      }
      return previewCheckoutPromo(params)
    },
    [],
  )

  const startChapterCheckout = useCallback(
    async (
      purchaseKind: 'chapter' | 'bundle',
      workId: string,
      chapterId: string | undefined,
      currency: Currency,
      paymentMethod: 'card' | 'paypal' | 'apple' | 'google',
      waiveWithdrawal: boolean,
      returnUrl: string,
      promoCode?: string,
    ): Promise<{ ok: boolean; redirectUrl?: string; error: string | null }> => {
      if (!isSupabaseConfigured || !user) {
        return { ok: false, error: 'Veuillez vous connecter pour finaliser votre achat.' }
      }
      const res = await initiateChapterCheckout({
        purchaseKind,
        workId,
        chapterId,
        currency,
        paymentMethod,
        promoCode,
        waiveWithdrawal,
        returnUrl,
      })
      if (!res.ok) {
        return { ok: false, error: res.error }
      }
      if (res.mode === 'redirect' && res.checkoutUrl) {
        return { ok: true, redirectUrl: res.checkoutUrl, error: null }
      }
      const libData = await fetchUserLibraryData(user.id)
      if (libData) {
        setRemoteUnlockedIds(libData.unlockedIds)
        setRemoteBundleUnlockedWorkIds(libData.bundleUnlockedWorkIds)
        setRemoteUnlockedChapterIds(libData.unlockedChapterIds)
        setPurchasedChapters(libData.purchasedChapters)
      }
      return { ok: true, error: null }
    },
    [user],
  )

  // 6. Creator Studio actions (live Postgres + Private Storage)
  const createStudioProject = useCallback(async (): Promise<StudioProject> => {
    if (!isSignedIn || !user) {
      throw new Error('Connexion requise pour créer une série.')
    }
    const created = await createRemoteStudioProject(user.id, profile?.displayName || user.email || 'Créateur')
    setRemoteStudioProjects((prev) => [created, ...prev])
    if (created.creatorId) {
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              creatorId: prev.creatorId ?? created.creatorId ?? null,
              creatorDisplayName: prev.creatorDisplayName ?? created.creator,
            }
          : prev,
      )
    }
    return created
  }, [isSignedIn, user, profile])

  const updateStudioProject = useCallback(
    async (projectId: string, patch: Partial<StudioProject>): Promise<{ status?: StudioWorkStatus; error: string | null }> => {
      if (!isSignedIn || !user || !isUuid(projectId)) {
        return { error: 'Connexion requise.' }
      }
      const nextPatch = { ...patch }
      if (nextPatch.coverImage?.startsWith('data:')) {
        try {
          nextPatch.coverImage = await uploadCoverToStorage(user.id, projectId, nextPatch.coverImage)
        } catch (err) {
          return { error: err instanceof Error ? err.message : 'Erreur upload couverture.' }
        }
      }

      let isAlreadyPublished = false
      let canUpdateSlug = false
      setRemoteStudioProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p
          isAlreadyPublished = p.status === 'published'
          canUpdateSlug = !p.firstApprovedAt
          return { ...p, ...nextPatch, updatedAt: Date.now() }
        }),
      )

      const isImmediate =
        nextPatch.status !== undefined ||
        nextPatch.coverImage !== undefined ||
        nextPatch.genre !== undefined ||
        nextPatch.bundleEnabled !== undefined ||
        nextPatch.bundlePriceAmount !== undefined ||
        nextPatch.bundlePriceCurrency !== undefined

      const mergedPatch = { ...(workPendingPatchesRef.current[projectId] ?? {}), ...nextPatch }
      if (workPatchTimersRef.current[projectId]) {
        window.clearTimeout(workPatchTimersRef.current[projectId])
        delete workPatchTimersRef.current[projectId]
      }

      if (!isImmediate) {
        workPendingPatchesRef.current[projectId] = mergedPatch
        workPatchTimersRef.current[projectId] = window.setTimeout(() => {
          const payload = workPendingPatchesRef.current[projectId]
          delete workPendingPatchesRef.current[projectId]
          delete workPatchTimersRef.current[projectId]
          if (!payload) return
          void updateRemoteStudioProject(projectId, payload, { canUpdateSlug }).then((res) => {
            if (!res.error && res.slug) {
              setRemoteStudioProjects((prev) =>
                prev.map((p) => (p.id === projectId ? { ...p, slug: res.slug } : p)),
              )
            }
            if (!res.error && isAlreadyPublished) void refreshCatalog()
          })
        }, 450)
        return { error: null }
      }

      delete workPendingPatchesRef.current[projectId]
      const res = await updateRemoteStudioProject(projectId, mergedPatch, { canUpdateSlug })
      if (!res.error) {
        setRemoteStudioProjects((prev) =>
          prev.map((p) =>
            p.id === projectId
              ? { ...p, status: res.status ?? p.status, slug: res.slug ?? p.slug }
              : p,
          ),
        )
        if (isAlreadyPublished || nextPatch.status !== undefined || res.status === 'published') {
          void refreshCatalog()
        }
      }
      return res
    },
    [isSignedIn, user, refreshCatalog],
  )

  const deleteStudioProject = useCallback(
    async (projectId: string): Promise<{ error: string | null }> => {
      if (!isSignedIn || !user || !isUuid(projectId)) return { error: 'Connexion requise.' }
      const res = await deleteRemoteStudioProject(projectId)
      if (res.error) return res
      setRemoteStudioProjects((prev) => prev.filter((p) => p.id !== projectId))
      void refreshCatalog()
      return { error: null }
    },
    [isSignedIn, user, refreshCatalog],
  )

  const addChapter = useCallback(
    async (projectId: string): Promise<StudioChapter> => {
      if (!isSignedIn || !user || !isUuid(projectId)) {
        throw new Error('Connexion requise.')
      }
      const proj = remoteStudioProjects.find((p) => p.id === projectId)
      const maxNum = (proj?.chapters ?? []).reduce(
        (max, ch, idx) => Math.max(max, ch.chapterNumber ?? idx + 1),
        0,
      )
      const nextNum = maxNum + 1
      const created = await addRemoteChapter(projectId, nextNum)
      setRemoteStudioProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, chapters: [...p.chapters, created], updatedAt: Date.now() } : p,
        ),
      )
      return created
    },
    [isSignedIn, user, remoteStudioProjects],
  )

  const updateChapter = useCallback(
    (projectId: string, chapterId: string, patch: Partial<StudioChapter>) => {
      if (!isSignedIn || !user || !isUuid(chapterId)) return
      setRemoteStudioProjects((prev) =>
        prev.map((p) =>
          p.id !== projectId
            ? p
            : {
                ...p,
                updatedAt: Date.now(),
                chapters: p.chapters.map((ch) =>
                  ch.id === chapterId ? { ...ch, ...patch, updatedAt: Date.now() } : ch,
                ),
              },
        ),
      )

      const isImmediate =
        patch.status !== undefined ||
        patch.isFree !== undefined ||
        patch.priceAmount !== undefined ||
        patch.priceCurrency !== undefined ||
        patch.freePreviewPages !== undefined ||
        patch.chapterNumber !== undefined

      const merged = { ...(chapterPendingPatchesRef.current[chapterId] ?? {}), ...patch }
      if (chapterPatchTimersRef.current[chapterId]) {
        window.clearTimeout(chapterPatchTimersRef.current[chapterId])
        delete chapterPatchTimersRef.current[chapterId]
      }

      if (!isImmediate) {
        chapterPendingPatchesRef.current[chapterId] = merged
        chapterPatchTimersRef.current[chapterId] = window.setTimeout(() => {
          const payload = chapterPendingPatchesRef.current[chapterId]
          delete chapterPendingPatchesRef.current[chapterId]
          delete chapterPatchTimersRef.current[chapterId]
          if (!payload) return
          void updateRemoteChapter(chapterId, payload)
        }, 450)
        return
      }

      delete chapterPendingPatchesRef.current[chapterId]
      void updateRemoteChapter(chapterId, merged).then(() => {
        void refreshCatalog()
      })
    },
    [isSignedIn, user, refreshCatalog],
  )

  const reviseChapterPricing = useCallback(
    async (
      projectId: string,
      chapterId: string,
      input: {
        isFree: boolean
        priceAmount: number
        priceCurrency: Currency
        freePreviewPages: number
        reason: string
      },
    ): Promise<{ error: string | null }> => {
      if (!isSignedIn || !user || !isUuid(projectId) || !isUuid(chapterId)) {
        return { error: 'Connexion requise.' }
      }
      const normalizedAmount = input.isFree ? 0 : Math.max(0, Math.round(input.priceAmount))
      const normalizedPreview = input.isFree ? 0 : Math.max(0, Math.min(5, Math.round(input.freePreviewPages)))

      const project = remoteStudioProjects.find((p) => p.id === projectId)
      const chapter = project?.chapters.find((c) => c.id === chapterId)
      if (!project || !chapter) return { error: 'Chapitre introuvable.' }

      const res = await updateRemoteChapter(chapterId, {
        isFree: input.isFree,
        priceAmount: normalizedAmount,
        priceCurrency: input.priceCurrency,
        freePreviewPages: normalizedPreview,
      })
      if (res.error) return res

      const priceChanged =
        chapter.priceAmount !== normalizedAmount || chapter.priceCurrency !== input.priceCurrency

      let newRevision: PriceRevision | null = null
      if (priceChanged && project.status === 'published' && chapter.status === 'published') {
        const revRes = await recordChapterPriceRevisionRemote({
          workId: projectId,
          chapterId,
          userId: user.id,
          previousAmount: chapter.priceAmount,
          previousCurrency: chapter.priceCurrency,
          nextAmount: normalizedAmount,
          nextCurrency: input.priceCurrency,
          reason: input.reason,
        })
        newRevision = revRes.revision
      }

      setRemoteStudioProjects((prev) =>
        prev.map((p) =>
          p.id !== projectId
            ? p
            : {
                ...p,
                updatedAt: Date.now(),
                priceHistory: newRevision ? [newRevision, ...(p.priceHistory ?? [])] : p.priceHistory,
                chapters: p.chapters.map((ch) =>
                  ch.id !== chapterId
                    ? ch
                    : {
                        ...ch,
                        isFree: input.isFree,
                        priceAmount: normalizedAmount,
                        priceCurrency: input.priceCurrency,
                        freePreviewPages: normalizedPreview,
                        updatedAt: Date.now(),
                      },
                ),
              },
        ),
      )

      if (project.status === 'published') {
        void refreshCatalog()
      }
      return { error: null }
    },
    [isSignedIn, user, remoteStudioProjects, refreshCatalog],
  )

  const deleteChapter = useCallback(
    async (projectId: string, chapterId: string): Promise<{ error: string | null }> => {
      if (!isSignedIn || !user || !isUuid(chapterId)) return { error: 'Connexion requise.' }
      const delRes = await deleteRemoteChapter(chapterId)
      if (delRes.error) return delRes
      let reindexed: StudioChapter[] = []
      setRemoteStudioProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p
          reindexed = p.chapters
            .filter((c) => c.id !== chapterId)
            .map((c, idx) => ({ ...c, chapterNumber: idx + 1 }))
          return { ...p, chapters: reindexed, updatedAt: Date.now() }
        }),
      )
      if (reindexed.length > 0) {
        void persistChapterOrder(reindexed).then(() => refreshCatalog())
      } else {
        void refreshCatalog()
      }
      return { error: null }
    },
    [isSignedIn, user, refreshCatalog],
  )

  const moveChapter = useCallback(
    (projectId: string, chapterId: string, dir: -1 | 1) => {
      if (!isSignedIn || !user) return
      let reordered: StudioChapter[] = []
      setRemoteStudioProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p
          const idx = p.chapters.findIndex((c) => c.id === chapterId)
          const nextIdx = idx + dir
          if (idx < 0 || nextIdx < 0 || nextIdx >= p.chapters.length) return p
          const copy = [...p.chapters]
          ;[copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]]
          reordered = copy.map((c, i) => ({ ...c, chapterNumber: i + 1 }))
          return { ...p, chapters: reordered, updatedAt: Date.now() }
        }),
      )
      if (reordered.length > 0) {
        void persistChapterOrder(reordered).then(() => refreshCatalog())
      }
    },
    [isSignedIn, user, refreshCatalog],
  )

  const addPlatesToChapter = useCallback(
    async (projectId: string, chapterId: string, plates: StudioPlate[]) => {
      if (!isSignedIn || !user || !isUuid(projectId) || !isUuid(chapterId)) return
      const proj = remoteStudioProjects.find((p) => p.id === projectId)
      const ch = proj?.chapters.find((c) => c.id === chapterId)
      const startPage = (ch?.plates.length ?? 0) + 1
      const uploaded = await uploadPlatesToPrivateStorage(user.id, projectId, chapterId, startPage, plates)
      setRemoteStudioProjects((prev) =>
        prev.map((p) =>
          p.id !== projectId
            ? p
            : {
                ...p,
                updatedAt: Date.now(),
                chapters: p.chapters.map((c) =>
                  c.id !== chapterId ? c : { ...c, plates: [...c.plates, ...uploaded], updatedAt: Date.now() },
                ),
              },
        ),
      )
      if (proj?.status === 'published') void refreshCatalog()
    },
    [isSignedIn, user, remoteStudioProjects, refreshCatalog],
  )

  const movePlate = useCallback(
    (projectId: string, chapterId: string, plateId: string, dir: -1 | 1) => {
      if (!isSignedIn || !user) return
      let reordered: StudioPlate[] = []
      setRemoteStudioProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p
          return {
            ...p,
            updatedAt: Date.now(),
            chapters: p.chapters.map((ch) => {
              if (ch.id !== chapterId) return ch
              const idx = ch.plates.findIndex((pl) => pl.id === plateId)
              const nextIdx = idx + dir
              if (idx < 0 || nextIdx < 0 || nextIdx >= ch.plates.length) return ch
              const copy = [...ch.plates]
              ;[copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]]
              reordered = copy
              return { ...ch, plates: copy, updatedAt: Date.now() }
            }),
          }
        }),
      )
      if (reordered.length > 0) void persistPlateOrder(reordered)
    },
    [isSignedIn, user],
  )

  const deletePlate = useCallback(
    (projectId: string, chapterId: string, plateId: string) => {
      if (!isSignedIn || !user) return
      let targetStoragePath: string | undefined
      let remaining: StudioPlate[] = []
      let demotedToDraft = false
      setRemoteStudioProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p
          return {
            ...p,
            updatedAt: Date.now(),
            chapters: p.chapters.map((ch) => {
              if (ch.id !== chapterId) return ch
              const found = ch.plates.find((pl) => pl.id === plateId)
              targetStoragePath = found?.storagePath
              remaining = ch.plates.filter((pl) => pl.id !== plateId)
              const nextStatus = remaining.length === 0 && ch.status === 'published' ? 'draft' : ch.status
              if (nextStatus !== ch.status) demotedToDraft = true
              return { ...ch, status: nextStatus, plates: remaining, updatedAt: Date.now() }
            }),
          }
        }),
      )
      void deleteRemotePlate(plateId, targetStoragePath)
        .then(() => (remaining.length > 0 ? persistPlateOrder(remaining) : undefined))
        .then(() => (demotedToDraft ? updateRemoteChapter(chapterId, { status: 'draft' }) : undefined))
        .then(() => refreshCatalog())
    },
    [isSignedIn, user, refreshCatalog],
  )

  const refreshStudioProjects = useCallback(async () => {
    if (!isSignedIn || !user) return
    const list = await fetchMyStudioProjects(user.id)
    setRemoteStudioProjects(list)
  }, [isSignedIn, user])

  const allWorks = useMemo(() => catalogWorks, [catalogWorks])

  return {
    isSupabaseConfigured,
    authReady,
    isSignedIn,
    user,
    profile,
    catalogLoading,
    catalogError,
    catalogCreators,
    allWorks,
    favoriteIds,
    unlockedIds,
    bundleUnlockedWorkIds,
    unlockedChapterIds,
    purchasedChapters,
    followedCreators,
    progressByWork,
    readerPrefs: guest.readerPrefs,
    studioProjects,
    promoCodes,
    studioLoading,
    storageWarning,
    signIn,
    signUp,
    signOut,
    saveProfile,
    saveCreatorPixels,
    createPromoCode,
    togglePromoCode,
    deletePromoCode,
    validatePromoCode,
    refreshCatalog,
    refreshStudioProjects,
    toggleFavorite,
    toggleFollowCreator,
    saveProgress,
    updateReaderPrefs,
    startChapterCheckout,
    createStudioProject,
    updateStudioProject,
    deleteStudioProject,
    addChapter,
    updateChapter,
    reviseChapterPricing,
    deleteChapter,
    moveChapter,
    addPlatesToChapter,
    movePlate,
    deletePlate,
  }
}
