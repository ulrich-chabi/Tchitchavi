import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import type { Work } from '../data/demoWorks'
import { authClient } from '../lib/auth'

type Notice = { id: string; work_id: string; chapter_id: string; work_title: string; chapter_title: string; read_at: string | null; created_at: string }

export function ReaderNotifications({ userId, works, onOpen, language }: { userId: string; works: Work[]; onOpen: (work: Work, chapterId: string) => void; language: 'fr' | 'en' }) {
  const en = language === 'en'
  const [items, setItems] = useState<Notice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [message, setMessage] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const client = authClient
    if (!client) return
    let cancelled = false
    const load = async () => {
      const { data, error: queryError } = await client.from('reader_notifications')
        .select('id,work_id,chapter_id,work_title,chapter_title,read_at,created_at')
        .eq('user_id', userId).order('created_at', { ascending: false }).limit(50)
      if (cancelled) return
      if (queryError) setError(true)
      else setItems((data ?? []) as Notice[])
      setLoading(false)
    }
    void load()
    return () => { cancelled = true }
  }, [userId, reload])

  const open = async (notice: Notice) => {
    const work = works.find((item) => item.id === notice.work_id)
    if (!work) { setMessage(en ? 'This story is no longer in the public catalogue.' : 'Cette œuvre n’est plus disponible dans le catalogue public.'); return }
    const client = authClient
    if (!client) return
    setBusyId(notice.id); setMessage('')
    if (!notice.read_at) {
      const { error: updateError } = await client.from('reader_notifications')
        .update({ read_at: new Date().toISOString() }).eq('id', notice.id).eq('user_id', userId)
      if (updateError) { setBusyId(''); setMessage(en ? 'Could not mark the notification as read. Try again.' : 'La notification n’a pas pu être marquée comme lue. Réessayez.'); return }
      setItems((current) => current.map((item) => item.id === notice.id ? { ...item, read_at: new Date().toISOString() } : item))
    }
    setBusyId('')
    onOpen(work, notice.chapter_id)
  }

  return <section className="library-block reader-notifications">
    <h2>{en ? 'New chapters' : 'Nouveaux chapitres'}</h2>
    <p className="account-intro">{en ? 'New releases from creators you follow appear here.' : 'Les nouvelles parutions des créateurs que vous suivez apparaissent ici.'}</p>
    {loading ? <p aria-live="polite">{en ? 'Loading notifications…' : 'Chargement des notifications…'}</p>
      : error ? <div className="auth-error" role="alert">{en ? 'Could not load notifications.' : 'Les notifications n’ont pas pu être chargées.'}<button className="filter-reset" onClick={() => { setError(false); setLoading(true); setReload((value) => value + 1) }}>{en ? 'Try again' : 'Réessayer'}</button></div>
        : items.length ? <ul>{items.map((notice) => <li key={notice.id}><strong>{notice.work_title} · {notice.chapter_title}</strong><span>{notice.read_at ? (en ? 'Read' : 'Lue') : (en ? 'New release' : 'Nouvelle parution')} · {new Date(notice.created_at).toLocaleDateString(en ? 'en-GB' : 'fr-FR')}</span><button className="library-open" onClick={() => void open(notice)} disabled={busyId !== '' || !works.some((work) => work.id === notice.work_id)}>{busyId === notice.id ? (en ? 'Opening…' : 'Ouverture…') : works.some((work) => work.id === notice.work_id) ? (en ? 'Open chapter' : 'Ouvrir ce chapitre') : (en ? 'Story unavailable' : 'Œuvre indisponible')} <ArrowRight size={14} /></button></li>)}</ul>
          : <div className="auth-notice">{en ? 'No new chapters yet. Follow a creator to hear about new releases.' : 'Aucun nouveau chapitre. Suivez un créateur pour être informé de ses parutions.'}</div>}
    {message && <p className="auth-message" role="status">{message}</p>}
  </section>
}
