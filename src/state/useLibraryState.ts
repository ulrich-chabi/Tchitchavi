import type { User } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { COVER_PRESETS, demoCreators, demoWorks, type Creator, type Work } from '../data/demoWorks'
import type { Currency } from '../data/i18n'
import {
  DEFAULT_STUDIO_PROJECTS,
  studioProjectToWork,
  type PriceRevision,
  type StudioChapter,
  type StudioPlate,
  type StudioProject,
  type StudioWorkStatus,
} from '../data/studioTypes'
import {
  addRemoteChapter,
  createRemoteStudioProject,
  deleteRemoteChapter,
  deleteRemotePlate,
  deleteRemoteStudioProject,
  fetchMyStudioProjects,
  fetchPublicCatalog,
  fetchUserLibraryData,
  fetchUserProfile,
  persistChapterOrder,
  persistPlateOrder,
  recordChapterPriceRevisionRemote,
  runSandboxChapterCheckout,
  saveProgressRemote,
  setCreatorFollowRemote,
  setFavoriteRemote,
  updateRemoteChapter,
  updateRemoteStudioProject,
  updateUserProfile,
  uploadCoverToStorage,
  uploadPlatesToPrivateStorage,
  type PurchasedChapterRecord,
  type UserProfile,
} from '../lib/n2Api'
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
  unlockedIds: string[]
  unlockedChapterIds: string[]
  followedCreators: string[]
  progressByWork: Record<string, ReadingProgressEntry>
  readerPrefs: ReaderPrefs
  studioProjects: StudioProject[]
}

const STORAGE_KEY = 'afrocomics:n2:guest:v2'
const LEGACY_KEYS = ['afrocomics:n2:guest:v1', 'afrocomics:n1:library:v3']

const defaultGuestState: GuestLibrary = {
  favoriteIds: [],
  unlockedIds: [],
  unlockedChapterIds: [],
  followedCreators: [],
  progressByWork: {},
  readerPrefs: { mode: 'scroll' },
  studioProjects: DEFAULT_STUDIO_PROJECTS,
}

function loadGuestState(): GuestLibrary {
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      for (const key of LEGACY_KEYS) {
        raw = window.localStorage.getItem(key)
        if (raw) break
      }
    }
    if (!raw) return defaultGuestState
    const parsed = JSON.parse(raw) as Partial<GuestLibrary>
    return {
      favoriteIds: Array.isArray(parsed.favoriteIds) ? parsed.favoriteIds : [],
      unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [],
      unlockedChapterIds: Array.isArray(parsed.unlockedChapterIds) ? parsed.unlockedChapterIds : [],
      followedCreators: Array.isArray(parsed.followedCreators) ? parsed.followedCreators : [],
      progressByWork: parsed.progressByWork && typeof parsed.progressByWork === 'object' ? parsed.progressByWork : {},
      readerPrefs: { mode: parsed.readerPrefs?.mode === 'page' ? 'page' : 'scroll' },
      studioProjects:
        Array.isArray(parsed.studioProjects) && parsed.studioProjects.length > 0
          ? parsed.studioProjects
          : DEFAULT_STUDIO_PROJECTS,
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

  const [catalogWorks, setCatalogWorks] = useState<Work[]>(() => (isSupabaseConfigured ? [] : demoWorks))
  const [catalogCreators, setCatalogCreators] = useState<Creator[]>(() => (isSupabaseConfigured ? [] : demoCreators))
  const [catalogLoading, setCatalogLoading] = useState<boolean>(isSupabaseConfigured)
  const [catalogError, setCatalogError] = useState<string | null>(null)

  const [authReady, setAuthReady] = useState<boolean>(!isSupabaseConfigured)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)

  const [remoteFavoriteIds, setRemoteFavoriteIds] = useState<string[]>([])
  const [remoteUnlockedIds, setRemoteUnlockedIds] = useState<string[]>([])
  const [remoteUnlockedChapterIds, setRemoteUnlockedChapterIds] = useState<string[]>([])
  const [purchasedChapters, setPurchasedChapters] = useState<PurchasedChapterRecord[]>([])
  const [remoteFollowedCreators, setRemoteFollowedCreators] = useState<string[]>([])
  const [remoteProgressByWork, setRemoteProgressByWork] = useState<Record<string, ReadingProgressEntry>>({})
  const [remoteStudioProjects, setRemoteStudioProjects] = useState<StudioProject[]>([])
  const [studioLoading, setStudioLoading] = useState(false)

  // Track hydrated user ID so tab-focus / mobile file-picker return never re-fetches or unmounts Studio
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

  // 1. Fetch public catalogue & creators from Supabase N2
  const refreshCatalog = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setCatalogWorks(demoWorks)
      setCatalogCreators(demoCreators)
      setCatalogLoading(false)
      return
    }
    try {
      setCatalogError(null)
      const { works, creators } = await fetchPublicCatalog()
      setCatalogWorks(works.length > 0 ? works : demoWorks)
      setCatalogCreators(creators.length > 0 ? creators : demoCreators)
    } catch (err) {
      setCatalogError(err instanceof Error ? err.message : 'Erreur de connexion au catalogue.')
      setCatalogWorks((prev) => (prev.length > 0 ? prev : demoWorks))
      setCatalogCreators((prev) => (prev.length > 0 ? prev : demoCreators))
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
        setCatalogWorks(works.length > 0 ? works : demoWorks)
        setCatalogCreators(creators.length > 0 ? creators : demoCreators)
      })
      .catch((err: unknown) => {
        if (!active) return
        setCatalogError(err instanceof Error ? err.message : 'Erreur de connexion au catalogue.')
        setCatalogWorks((prev) => (prev.length > 0 ? prev : demoWorks))
        setCatalogCreators((prev) => (prev.length > 0 ? prev : demoCreators))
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
      setRemoteUnlockedChapterIds([])
      setPurchasedChapters([])
      setRemoteFollowedCreators([])
      setRemoteProgressByWork({})
      setRemoteStudioProjects([])
      setStudioLoading(false)
      return
    }

    const isSameUser = syncedUserIdRef.current === signedUser.id
    syncedUserIdRef.current = signedUser.id
    if (!options?.silent && !isSameUser) {
      setStudioLoading(true)
    }
    try {
      const [prof, libData, studioData] = await Promise.all([
        fetchUserProfile(signedUser.id, signedUser.email ?? ''),
        fetchUserLibraryData(signedUser.id),
        fetchMyStudioProjects(signedUser.id),
      ])
      if (syncedUserIdRef.current !== signedUser.id) return
      setProfile(prof)
      if (libData) {
        setRemoteFavoriteIds(libData.favoriteIds)
        setRemoteUnlockedIds(libData.unlockedIds)
        setRemoteUnlockedChapterIds(libData.unlockedChapterIds)
        setPurchasedChapters(libData.purchasedChapters)
        setRemoteFollowedCreators(libData.followedCreators)
        setRemoteProgressByWork(libData.progressByWork)
      }
      setRemoteStudioProjects(studioData)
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
    if (!supabase) return { error: 'Backend Supabase non configuré.' }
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
      if (!supabase) return { error: 'Backend Supabase non configuré.' }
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

  // 4. Unified reader state
  const isSignedIn = Boolean(user && isSupabaseConfigured)
  const favoriteIds = isSignedIn ? remoteFavoriteIds : guest.favoriteIds
  const unlockedIds = isSignedIn ? remoteUnlockedIds : guest.unlockedIds
  const unlockedChapterIds = isSignedIn ? remoteUnlockedChapterIds : guest.unlockedChapterIds
  const followedCreators = isSignedIn ? remoteFollowedCreators : guest.followedCreators
  const progressByWork = isSignedIn ? remoteProgressByWork : guest.progressByWork
  const studioProjects = isSignedIn ? remoteStudioProjects : isSupabaseConfigured ? [] : guest.studioProjects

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

  // 5. Server-side sandbox chapter checkout (Chariow model)
  const completeChapterCheckout = useCallback(
    async (
      workId: string,
      chapterId: string,
      currency: Currency,
      paymentMethod: 'card' | 'paypal' | 'apple' | 'google',
    ): Promise<{ ok: boolean; error: string | null }> => {
      if (isSupabaseConfigured) {
        if (!user) return { ok: false, error: 'Veuillez vous connecter pour finaliser cet achat test.' }
        const res = await runSandboxChapterCheckout({ workId, chapterId, currency, paymentMethod })
        if (res.ok) {
          const libData = await fetchUserLibraryData(user.id)
          if (libData) {
            setRemoteUnlockedIds(libData.unlockedIds)
            setRemoteUnlockedChapterIds(libData.unlockedChapterIds)
            setPurchasedChapters(libData.purchasedChapters)
          }
        }
        return res
      }
      commitGuest((prev) => ({
        ...prev,
        unlockedIds: prev.unlockedIds.includes(workId) ? prev.unlockedIds : [workId, ...prev.unlockedIds],
        unlockedChapterIds: prev.unlockedChapterIds.includes(chapterId)
          ? prev.unlockedChapterIds
          : [chapterId, ...prev.unlockedChapterIds],
      }))
      return { ok: true, error: null }
    },
    [user, commitGuest],
  )

  // 6. Creator Studio actions (live Postgres + Private Storage)
  const createStudioProject = useCallback(async (): Promise<StudioProject> => {
    if (isSignedIn && user) {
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
    }

    const now = Date.now()
    const preset = COVER_PRESETS[Math.floor(now / 1000) % COVER_PRESETS.length]
    const created: StudioProject = {
      id: `studio-work-${now}`,
      title: 'Nouvelle série',
      creator: 'Votre Studio',
      genre: 'Action',
      priceHistory: [],
      summary: '',
      coverImage: preset.src,
      accentHex: preset.accent,
      status: 'draft',
      firstApprovedAt: null,
      updatedAt: now,
      chapters: [
        {
          id: `ch-${now}-1`,
          chapterNumber: 1,
          title: 'Chapitre 1 — Ouverture',
          summary: '',
          status: 'draft',
          isFree: false,
          priceAmount: 1500,
          priceCurrency: 'XOF',
          freePreviewPages: 2,
          authorNote: '',
          plates: [],
          updatedAt: now,
        },
      ],
    }
    commitGuest((prev) => ({ ...prev, studioProjects: [created, ...prev.studioProjects] }))
    return created
  }, [isSignedIn, user, profile, commitGuest])

  const updateStudioProject = useCallback(
    async (projectId: string, patch: Partial<StudioProject>): Promise<{ status?: StudioWorkStatus; error: string | null }> => {
      if (isSignedIn && user && isUuid(projectId)) {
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
          nextPatch.genre !== undefined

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
      }

      commitGuest((prev) => ({
        ...prev,
        studioProjects: prev.studioProjects.map((p) =>
          p.id === projectId ? { ...p, ...patch, updatedAt: Date.now() } : p,
        ),
      }))
      return { status: patch.status, error: null }
    },
    [isSignedIn, user, refreshCatalog, commitGuest],
  )

  const deleteStudioProject = useCallback(
    async (projectId: string): Promise<{ error: string | null }> => {
      if (isSignedIn && user && isUuid(projectId)) {
        const res = await deleteRemoteStudioProject(projectId)
        if (res.error) return res
        setRemoteStudioProjects((prev) => prev.filter((p) => p.id !== projectId))
        void refreshCatalog()
        return { error: null }
      }
      commitGuest((prev) => ({
        ...prev,
        studioProjects: prev.studioProjects.filter((p) => p.id !== projectId),
      }))
      return { error: null }
    },
    [isSignedIn, user, refreshCatalog, commitGuest],
  )

  const addChapter = useCallback(
    async (projectId: string): Promise<StudioChapter> => {
      if (isSignedIn && user && isUuid(projectId)) {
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
      }
      const now = Date.now()
      let created: StudioChapter = {
        id: `ch-${now}`,
        title: 'Nouveau chapitre',
        summary: '',
        status: 'draft',
        isFree: false,
        priceAmount: 1500,
        priceCurrency: 'XOF',
        freePreviewPages: 2,
        authorNote: '',
        plates: [],
        updatedAt: now,
      }
      commitGuest((prev) => ({
        ...prev,
        studioProjects: prev.studioProjects.map((p) => {
          if (p.id !== projectId) return p
          const nextNum = p.chapters.length + 1
          created = {
            id: `ch-${now}-${nextNum}`,
            chapterNumber: nextNum,
            title: `Chapitre ${nextNum}`,
            summary: '',
            status: 'draft',
            isFree: false,
            priceAmount: 1500,
            priceCurrency: 'XOF',
            freePreviewPages: nextNum === 1 ? 2 : 0,
            authorNote: '',
            plates: [],
            updatedAt: now,
          }
          return { ...p, chapters: [...p.chapters, created], updatedAt: now }
        }),
      }))
      return created
    },
    [isSignedIn, user, remoteStudioProjects, commitGuest],
  )

  const updateChapter = useCallback(
    (projectId: string, chapterId: string, patch: Partial<StudioChapter>) => {
      if (isSignedIn && user && isUuid(chapterId)) {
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
        return
      }
      commitGuest((prev) => ({
        ...prev,
        studioProjects: prev.studioProjects.map((p) =>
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
      }))
    },
    [isSignedIn, user, refreshCatalog, commitGuest],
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
      const normalizedAmount = input.isFree ? 0 : Math.max(0, Math.round(input.priceAmount))
      const normalizedPreview = input.isFree ? 0 : Math.max(0, Math.min(5, Math.round(input.freePreviewPages)))

      if (isSignedIn && user && isUuid(projectId) && isUuid(chapterId)) {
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
        if (project.status === 'published' && chapter.status === 'published' && priceChanged) {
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
          if (!revRes.error && revRes.revision) {
            newRevision = revRes.revision
          }
        }

        setRemoteStudioProjects((prev) =>
          prev.map((p) => {
            if (p.id !== projectId) return p
            return {
              ...p,
              updatedAt: Date.now(),
              priceHistory: newRevision ? [newRevision, ...(p.priceHistory ?? [])] : p.priceHistory,
              chapters: p.chapters.map((c) =>
                c.id === chapterId
                  ? {
                      ...c,
                      isFree: input.isFree,
                      priceAmount: normalizedAmount,
                      priceCurrency: input.priceCurrency,
                      freePreviewPages: normalizedPreview,
                      updatedAt: Date.now(),
                    }
                  : c,
              ),
            }
          }),
        )
        void refreshCatalog()
        return { error: null }
      }

      commitGuest((prev) => ({
        ...prev,
        studioProjects: prev.studioProjects.map((p) => {
          if (p.id !== projectId) return p
          const target = p.chapters.find((c) => c.id === chapterId)
          const now = Date.now()
          const nextHistory = [...(p.priceHistory ?? [])]
          if (target && p.status === 'published' && (target.priceAmount !== normalizedAmount || target.priceCurrency !== input.priceCurrency)) {
            nextHistory.unshift({
              id: `rev-${now}`,
              chapterId,
              changedAt: now,
              previousAmount: target.priceAmount,
              previousCurrency: target.priceCurrency,
              nextAmount: normalizedAmount,
              nextCurrency: input.priceCurrency,
              reason: input.reason,
            })
          }
          return {
            ...p,
            updatedAt: now,
            priceHistory: nextHistory,
            chapters: p.chapters.map((c) =>
              c.id === chapterId
                ? {
                    ...c,
                    isFree: input.isFree,
                    priceAmount: normalizedAmount,
                    priceCurrency: input.priceCurrency,
                    freePreviewPages: normalizedPreview,
                    updatedAt: now,
                  }
                : c,
            ),
          }
        }),
      }))
      return { error: null }
    },
    [isSignedIn, user, remoteStudioProjects, refreshCatalog, commitGuest],
  )

  const deleteChapter = useCallback(
    async (projectId: string, chapterId: string): Promise<{ error: string | null }> => {
      if (isSignedIn && user && isUuid(chapterId)) {
        const res = await deleteRemoteChapter(chapterId)
        if (res.error) return res
        let remainingChapters: StudioChapter[] = []
        setRemoteStudioProjects((prev) =>
          prev.map((p) => {
            if (p.id !== projectId) return p
            const numbered = p.chapters
              .filter((c) => c.id !== chapterId)
              .map((c, idx) => ({ ...c, chapterNumber: idx + 1 }))
            remainingChapters = numbered
            return { ...p, updatedAt: Date.now(), chapters: numbered }
          }),
        )
        void persistChapterOrder(remainingChapters).then(() => refreshCatalog())
        return { error: null }
      }
      commitGuest((prev) => ({
        ...prev,
        studioProjects: prev.studioProjects.map((p) =>
          p.id !== projectId
            ? p
            : { ...p, updatedAt: Date.now(), chapters: p.chapters.filter((ch) => ch.id !== chapterId) },
        ),
      }))
      return { error: null }
    },
    [isSignedIn, user, refreshCatalog, commitGuest],
  )

  const moveChapter = useCallback(
    (projectId: string, chapterId: string, dir: -1 | 1) => {
      const reorder = (list: StudioProject[]) =>
        list.map((p) => {
          if (p.id !== projectId) return p
          const idx = p.chapters.findIndex((c) => c.id === chapterId)
          const target = idx + dir
          if (idx < 0 || target < 0 || target >= p.chapters.length) return p
          const next = [...p.chapters]
          const [item] = next.splice(idx, 1)
          next.splice(target, 0, item)
          const numbered = next.map((c, i) => ({ ...c, chapterNumber: i + 1 }))
          if (isSignedIn && isUuid(projectId)) void persistChapterOrder(numbered)
          return { ...p, chapters: numbered, updatedAt: Date.now() }
        })

      if (isSignedIn) {
        setRemoteStudioProjects(reorder)
        return
      }
      commitGuest((prev) => ({ ...prev, studioProjects: reorder(prev.studioProjects) }))
    },
    [isSignedIn, commitGuest],
  )

  const addPlatesToChapter = useCallback(
    async (projectId: string, chapterId: string, newPlates: StudioPlate[]) => {
      if (isSignedIn && user && isUuid(projectId) && isUuid(chapterId)) {
        const proj = remoteStudioProjects.find((p) => p.id === projectId)
        const ch = proj?.chapters.find((c) => c.id === chapterId)
        const startNum = (ch?.plates.length ?? 0) + 1
        const uploaded = await uploadPlatesToPrivateStorage(user.id, projectId, chapterId, startNum, newPlates)
        setRemoteStudioProjects((prev) =>
          prev.map((p) =>
            p.id !== projectId
              ? p
              : {
                  ...p,
                  updatedAt: Date.now(),
                  chapters: p.chapters.map((c) =>
                    c.id === chapterId ? { ...c, plates: [...c.plates, ...uploaded], updatedAt: Date.now() } : c,
                  ),
                },
          ),
        )
        return
      }
      commitGuest((prev) => ({
        ...prev,
        studioProjects: prev.studioProjects.map((p) =>
          p.id !== projectId
            ? p
            : {
                ...p,
                updatedAt: Date.now(),
                chapters: p.chapters.map((ch) =>
                  ch.id === chapterId ? { ...ch, plates: [...ch.plates, ...newPlates], updatedAt: Date.now() } : ch,
                ),
              },
        ),
      }))
    },
    [isSignedIn, user, remoteStudioProjects, commitGuest],
  )

  const movePlate = useCallback(
    (projectId: string, chapterId: string, plateId: string, dir: -1 | 1) => {
      const reorder = (list: StudioProject[]) =>
        list.map((p) => {
          if (p.id !== projectId) return p
          return {
            ...p,
            updatedAt: Date.now(),
            chapters: p.chapters.map((ch) => {
              if (ch.id !== chapterId) return ch
              const idx = ch.plates.findIndex((pl) => pl.id === plateId)
              const target = idx + dir
              if (idx < 0 || target < 0 || target >= ch.plates.length) return ch
              const next = [...ch.plates]
              const [item] = next.splice(idx, 1)
              next.splice(target, 0, item)
              if (isSignedIn && isUuid(chapterId)) void persistPlateOrder(next)
              return { ...ch, plates: next, updatedAt: Date.now() }
            }),
          }
        })

      if (isSignedIn) {
        setRemoteStudioProjects(reorder)
        return
      }
      commitGuest((prev) => ({ ...prev, studioProjects: reorder(prev.studioProjects) }))
    },
    [isSignedIn, commitGuest],
  )

  const deletePlate = useCallback(
    (projectId: string, chapterId: string, plateId: string) => {
      if (isSignedIn && user && isUuid(plateId)) {
        const proj = remoteStudioProjects.find((p) => p.id === projectId)
        const ch = proj?.chapters.find((c) => c.id === chapterId)
        const target = ch?.plates.find((pl) => pl.id === plateId)
        const remainingPlates = (ch?.plates ?? []).filter((pl) => pl.id !== plateId)
        const becameEmptyAndPublished = remainingPlates.length === 0 && ch?.status === 'published'
        setRemoteStudioProjects((prev) =>
          prev.map((p) =>
            p.id !== projectId
              ? p
              : {
                  ...p,
                  updatedAt: Date.now(),
                  chapters: p.chapters.map((c) =>
                    c.id === chapterId
                      ? {
                          ...c,
                          plates: c.plates.filter((pl) => pl.id !== plateId),
                          status: becameEmptyAndPublished ? 'draft' : c.status,
                        }
                      : c,
                  ),
                },
          ),
        )
        void deleteRemotePlate(plateId, target?.storagePath).then(async () => {
          await persistPlateOrder(remainingPlates)
          if (becameEmptyAndPublished) {
            await updateRemoteChapter(chapterId, { status: 'draft' })
            await refreshCatalog()
          }
        })
        return
      }
      commitGuest((prev) => ({
        ...prev,
        studioProjects: prev.studioProjects.map((p) =>
          p.id !== projectId
            ? p
            : {
                ...p,
                updatedAt: Date.now(),
                chapters: p.chapters.map((ch) => {
                  if (ch.id !== chapterId) return ch
                  const nextPlates = ch.plates.filter((pl) => pl.id !== plateId)
                  return {
                    ...ch,
                    plates: nextPlates,
                    status: nextPlates.length === 0 ? 'draft' : ch.status,
                    updatedAt: Date.now(),
                  }
                }),
              },
        ),
      }))
    },
    [isSignedIn, user, remoteStudioProjects, refreshCatalog, commitGuest],
  )

  const publishedStudioWorks: Work[] = useMemo(() => {
    if (isSupabaseConfigured) return []
    return guest.studioProjects.filter((p) => p.status === 'published').map(studioProjectToWork)
  }, [guest.studioProjects])

  const allWorks: Work[] = useMemo(() => {
    if (isSupabaseConfigured) return catalogWorks
    return [...publishedStudioWorks, ...demoWorks]
  }, [catalogWorks, publishedStudioWorks])

  const refreshStudioProjects = useCallback(async () => {
    if (!user || !isSupabaseConfigured) return
    const projects = await fetchMyStudioProjects(user.id)
    setRemoteStudioProjects(projects)
  }, [user])

  return {
    isSupabaseConfigured,
    catalogLoading,
    catalogError,
    allWorks,
    catalogCreators,
    refreshCatalog,
    authReady,
    user,
    profile,
    isSignedIn,
    signIn,
    signUp,
    signOut,
    saveProfile,
    favoriteIds,
    unlockedIds,
    unlockedChapterIds,
    purchasedChapters,
    followedCreators,
    progressByWork,
    readerPrefs: guest.readerPrefs,
    studioProjects,
    studioLoading,
    refreshStudioProjects,
    publishedStudioWorks,
    storageWarning,
    toggleFavorite,
    toggleFollowCreator,
    saveProgress,
    updateReaderPrefs,
    completeChapterCheckout,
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
