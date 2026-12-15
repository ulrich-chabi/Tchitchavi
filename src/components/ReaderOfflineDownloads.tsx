import { useCallback, useEffect, useState } from 'react'
import { deleteOfflineChapter, listOfflineChapters, type OfflineChapter } from '../lib/offlineReader'

export function ReaderOfflineDownloads({ userId, onOpen, language }: { userId: string; onOpen: (chapterId: string) => void; language: 'fr' | 'en' }) {
  const en = language === 'en'
  const [chapters, setChapters] = useState<OfflineChapter[]>([])
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState('')
  const refresh = useCallback(async () => {
    setBusy(true); setError('')
    try { setChapters(await listOfflineChapters(userId)) }
    catch { setError(en ? 'Offline chapters are unavailable on this device.' : 'Les chapitres hors ligne sont indisponibles sur cet appareil.') }
    finally { setBusy(false) }
  }, [userId, en])
  useEffect(() => {
    let current = true
    listOfflineChapters(userId).then((rows) => { if (current) setChapters(rows) })
      .catch(() => { if (current) setError(en ? 'Offline chapters are unavailable on this device.' : 'Les chapitres hors ligne sont indisponibles sur cet appareil.') })
      .finally(() => { if (current) setBusy(false) })
    return () => { current = false }
  }, [userId, en])
  const remove = async (chapterId: string) => {
    setDeleting(chapterId); setError('')
    try { await deleteOfflineChapter(userId, chapterId); await refresh() }
    catch { setError(en ? 'Could not delete this download.' : 'Ce téléchargement n’a pas pu être supprimé.') }
    finally { setDeleting('') }
  }
  return <section className="account-section offline-downloads">
    <div className="section-heading"><div><span className="section-kicker">{en ? 'ON THIS DEVICE' : 'SUR CET APPAREIL'}</span><h2>{en ? 'Offline reading' : 'Lecture hors ligne'}</h2></div><button className="button-outline" onClick={() => void refresh()} disabled={busy}>{en ? 'Refresh' : 'Actualiser'}</button></div>
    <p>{en ? 'Downloaded chapters are encrypted on this device. The browser may remove its storage; sign in and download again if needed.' : 'Les chapitres téléchargés sont chiffrés sur cet appareil. Le navigateur peut supprimer son stockage; reconnectez-vous et téléchargez à nouveau si nécessaire.'}</p>
    {busy && <p aria-live="polite">{en ? 'Loading downloads…' : 'Chargement des téléchargements…'}</p>}
    {error && <p className="auth-error" role="alert">{error}</p>}
    {!busy && !chapters.length && !error && <p>{en ? 'No chapters downloaded yet.' : 'Aucun chapitre téléchargé pour le moment.'}</p>}
    {chapters.length > 0 && <ul className="offline-list">{chapters.map((chapter) => <li key={chapter.chapterId}>
      <div><strong>{chapter.work.title}</strong><span>{en ? 'Chapter' : 'Chapitre'} {chapter.chapterNumber} · {chapter.chapterTitle}</span><small>{chapter.complete ? (en ? 'Available offline' : 'Disponible hors ligne') : (en ? `Partial download · ${chapter.savedPages}/${chapter.pageCount} pages` : `Téléchargement partiel · ${chapter.savedPages}/${chapter.pageCount} pages`)}</small></div>
      <div className="offline-actions">{chapter.complete && <button className="button-primary" onClick={() => onOpen(chapter.chapterId)}>{en ? 'Read' : 'Lire'}</button>}<button className="button-outline" onClick={() => void remove(chapter.chapterId)} disabled={deleting === chapter.chapterId}>{deleting === chapter.chapterId ? (en ? 'Deleting…' : 'Suppression…') : (en ? 'Delete' : 'Supprimer')}</button></div>
    </li>)}</ul>}
  </section>
}
