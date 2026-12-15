import type { Work } from '../data/demoWorks'
import type { PreviewPage } from './catalog'

const DATABASE = 'tchitchavi-offline-reader'
const DATABASE_VERSION = 1

export type OfflineChapter = {
  userId: string
  chapterId: string
  workId: string
  work: Work
  chapterTitle: string
  chapterNumber: number
  pageCount: number
  savedPages: number
  progressPage: number
  complete: boolean
  updatedAt: string
}

type OfflinePage = {
  userId: string
  chapterId: string
  workId: string
  pageNumber: number
  mimeType: string
  iv: ArrayBuffer
  ciphertext: ArrayBuffer
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains('keys')) database.createObjectStore('keys', { keyPath: 'userId' })
      if (!database.objectStoreNames.contains('chapters')) {
        const store = database.createObjectStore('chapters', { keyPath: ['userId', 'chapterId'] })
        store.createIndex('byUser', 'userId', { unique: false })
      }
      if (!database.objectStoreNames.contains('pages')) {
        const store = database.createObjectStore('pages', { keyPath: ['userId', 'chapterId', 'pageNumber'] })
        store.createIndex('byUserChapter', ['userId', 'chapterId'], { unique: false })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Le stockage hors ligne est indisponible.'))
    request.onblocked = () => reject(new Error('Fermez un autre onglet Tchitchavi pour préparer le stockage hors ligne.'))
  })
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Le stockage hors ligne a échoué.'))
  })
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = transaction.onerror = () => reject(transaction.error ?? new Error('La transaction hors ligne a échoué.'))
  })
}

async function getUserKey(userId: string): Promise<CryptoKey> {
  const database = await openDatabase()
  try {
    const read = database.transaction('keys', 'readonly')
    const existing = await requestResult(read.objectStore('keys').get(userId)) as { userId: string; key: CryptoKey } | undefined
    if (existing?.key) return existing.key
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
    const write = database.transaction('keys', 'readwrite')
    write.objectStore('keys').put({ userId, key })
    await transactionComplete(write)
    return key
  } finally { database.close() }
}

export async function prepareOfflineChapter(chapter: Omit<OfflineChapter, 'savedPages' | 'progressPage' | 'complete' | 'updatedAt'>) {
  const database = await openDatabase()
  try {
    const tx = database.transaction('chapters', 'readwrite')
    const store = tx.objectStore('chapters')
    const existing = await requestResult(store.get([chapter.userId, chapter.chapterId])) as OfflineChapter | undefined
    store.put({
      ...chapter,
      savedPages: existing?.savedPages ?? 0,
      progressPage: existing?.progressPage ?? 1,
      complete: false,
      updatedAt: new Date().toISOString(),
    } satisfies OfflineChapter)
    await transactionComplete(tx)
  } finally { database.close() }
}

export async function listOfflineChapters(userId: string): Promise<OfflineChapter[]> {
  const database = await openDatabase()
  try {
    const tx = database.transaction('chapters', 'readonly')
    const rows = await requestResult(tx.objectStore('chapters').index('byUser').getAll(userId)) as OfflineChapter[]
    await transactionComplete(tx)
    return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  } finally { database.close() }
}

export async function hasOfflinePage(userId: string, chapterId: string, pageNumber: number): Promise<boolean> {
  const database = await openDatabase()
  try {
    const tx = database.transaction('pages', 'readonly')
    const row = await requestResult(tx.objectStore('pages').get([userId, chapterId, pageNumber]))
    await transactionComplete(tx)
    return Boolean(row)
  } finally { database.close() }
}

export async function storeEncryptedOfflinePage(userId: string, chapterId: string, workId: string, pageNumber: number, blob: Blob) {
  const key = await getUserKey(userId)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const additionalData = new TextEncoder().encode(`${userId}:${chapterId}:${pageNumber}`)
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData }, key, await blob.arrayBuffer())
  const database = await openDatabase()
  try {
    const tx = database.transaction(['pages', 'chapters'], 'readwrite')
    tx.objectStore('pages').put({ userId, chapterId, workId, pageNumber, mimeType: blob.type || 'image/jpeg', iv: iv.buffer, ciphertext } satisfies OfflinePage)
    const chapters = tx.objectStore('chapters')
    const metadata = await requestResult(chapters.get([userId, chapterId])) as OfflineChapter | undefined
    if (metadata) chapters.put({ ...metadata, savedPages: Math.max(metadata.savedPages, 0) + 1, updatedAt: new Date().toISOString() })
    await transactionComplete(tx)
  } finally { database.close() }
}

export async function completeOfflineDownload(userId: string, chapterId: string, pageCount: number) {
  const database = await openDatabase()
  try {
    const tx = database.transaction(['chapters', 'pages'], 'readwrite')
    const store = tx.objectStore('chapters')
    const metadata = await requestResult(store.get([userId, chapterId])) as OfflineChapter | undefined
    const pages = await requestResult(tx.objectStore('pages').index('byUserChapter').getAll([userId, chapterId])) as OfflinePage[]
    if (!metadata || pages.length !== pageCount) throw new Error('Le chapitre n’est pas entièrement téléchargé. Réessayez pour reprendre.')
    store.put({ ...metadata, pageCount, savedPages: pages.length, complete: true, updatedAt: new Date().toISOString() })
    await transactionComplete(tx)
  } finally { database.close() }
}

export async function readOfflineChapter(userId: string, chapterId: string): Promise<{ chapter: OfflineChapter; pages: PreviewPage[]; objectUrls: string[] }> {
  const database = await openDatabase()
  try {
    const tx = database.transaction(['chapters', 'pages', 'keys'], 'readonly')
    const [chapter, pages, keyRecord] = await Promise.all([
      requestResult(tx.objectStore('chapters').get([userId, chapterId])) as Promise<OfflineChapter | undefined>,
      requestResult(tx.objectStore('pages').index('byUserChapter').getAll([userId, chapterId])) as Promise<OfflinePage[]>,
      requestResult(tx.objectStore('keys').get(userId)) as Promise<{ userId: string; key: CryptoKey } | undefined>,
    ])
    await transactionComplete(tx)
    if (!chapter || !chapter.complete || !keyRecord?.key || pages.length !== chapter.pageCount) throw new Error('Ce chapitre hors ligne est incomplet ou indisponible.')
    const objectUrls: string[] = []
    try {
      const sorted = pages.sort((a, b) => a.pageNumber - b.pageNumber)
      const displayPages = await Promise.all(sorted.map(async (page) => {
        const additionalData = new TextEncoder().encode(`${userId}:${chapterId}:${page.pageNumber}`)
        const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: page.iv, additionalData }, keyRecord.key, page.ciphertext)
        const url = URL.createObjectURL(new Blob([plaintext], { type: page.mimeType }))
        objectUrls.push(url)
        return { page_number: page.pageNumber, signed_url: url }
      }))
      return { chapter, pages: displayPages, objectUrls }
    } catch (error) {
      objectUrls.forEach((url) => URL.revokeObjectURL(url))
      throw error
    }
  } finally { database.close() }
}

export async function saveOfflineProgress(userId: string, chapterId: string, pageNumber: number) {
  const database = await openDatabase()
  try {
    const tx = database.transaction('chapters', 'readwrite')
    const store = tx.objectStore('chapters')
    const metadata = await requestResult(store.get([userId, chapterId])) as OfflineChapter | undefined
    if (metadata) store.put({ ...metadata, progressPage: pageNumber, updatedAt: new Date().toISOString() })
    await transactionComplete(tx)
  } finally { database.close() }
}

export async function deleteOfflineChapter(userId: string, chapterId: string) {
  const database = await openDatabase()
  try {
    const tx = database.transaction(['chapters', 'pages'], 'readwrite')
    tx.objectStore('chapters').delete([userId, chapterId])
    const store = tx.objectStore('pages')
    const pages = await requestResult(store.index('byUserChapter').getAll([userId, chapterId])) as OfflinePage[]
    for (const page of pages) store.delete([userId, chapterId, page.pageNumber])
    await transactionComplete(tx)
  } finally { database.close() }
}
