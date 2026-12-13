import { useEffect, useState } from 'react'
import type { ContentReport } from '../lib/auth'
import { authClient, fetchAdminReports, moderateContent, updateAdminReportStatus } from '../lib/auth'
import { AdminPayouts } from './AdminPayouts'
import { AdminPlatformSettings } from './AdminPlatformSettings'
import { AdminPassCatalog } from './AdminPassCatalog'

type ReportWithContext = ContentReport & { work_title: string | null; work_status: string | null; comment_body: string | null; comment_status: string | null }

export function AdminModeration() {
  const [reports, setReports] = useState<ReportWithContext[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const refresh = async () => {
    const items = await fetchAdminReports()
    if (!authClient || !items.length) { setReports(items.map((item) => ({ ...item, work_title: null, work_status: null, comment_body: null, comment_status: null }))); return }
    const workIds = [...new Set(items.flatMap((item) => item.work_id ? [item.work_id] : []))]
    const commentIds = [...new Set(items.flatMap((item) => item.comment_id ? [item.comment_id] : []))]
    const [works, comments] = await Promise.all([
      workIds.length ? authClient.from('works').select('id,title,status').in('id', workIds) : Promise.resolve({ data: [], error: null }),
      commentIds.length ? authClient.from('comments').select('id,body,status').in('id', commentIds) : Promise.resolve({ data: [], error: null }),
    ])
    if (works.error || comments.error) throw works.error ?? comments.error
    const workRows = new Map((works.data ?? []).map((work) => [work.id, work]))
    const commentRows = new Map((comments.data ?? []).map((comment) => [comment.id, comment]))
    setReports(items.map((item) => ({
      ...item,
      work_title: item.work_id ? workRows.get(item.work_id)?.title ?? null : null,
      work_status: item.work_id ? workRows.get(item.work_id)?.status ?? null : null,
      comment_body: item.comment_id ? commentRows.get(item.comment_id)?.body ?? null : null,
      comment_status: item.comment_id ? commentRows.get(item.comment_id)?.status ?? null : null,
    })))
  }

  const loadReports = async (isCurrent: () => boolean) => {
    try { await refresh() }
    catch { if (isCurrent()) setError('Les signalements ne peuvent pas être chargés.') }
    finally { if (isCurrent()) setLoading(false) }
  }

  useEffect(() => {
    let cancelled = false
    // The async query owns this screen's loading, error, and result state.
    // oxlint-disable-next-line react(set-state-in-effect)
    void loadReports(() => !cancelled)
    return () => { cancelled = true }
  }, [])

  const act = async (report: ReportWithContext, action: 'hide' | 'archive' | 'restore' | 'resolved' | 'dismissed') => {
    setBusyId(report.id); setError(''); setMessage('')
    try {
      if (action === 'hide' || action === 'archive' || action === 'restore') {
        const target = action === 'hide'
          ? { commentId: report.comment_id ?? undefined }
          : action === 'archive'
            ? { workId: report.work_id ?? undefined }
            : report.comment_id && report.comment_status === 'hidden'
              ? { commentId: report.comment_id }
              : { workId: report.work_id ?? undefined }
        await moderateContent(target, action)
        setMessage(action === 'hide' ? 'Commentaire masqué.' : action === 'archive' ? 'Œuvre archivée.' : 'Contenu remis en ligne.')
      } else {
        await updateAdminReportStatus(report.id, action)
        setMessage(action === 'resolved' ? 'Signalement marqué comme traité.' : 'Signalement classé sans suite.')
      }
      await refresh()
    } catch { setError('Cette action de modération a échoué. Vérifiez les droits puis réessayez.') }
    finally { setBusyId('') }
  }

  return <>
  <AdminPlatformSettings />
  <AdminPassCatalog />
  <AdminPayouts />
  <section className="admin-moderation">
    <span className="section-kicker">ADMINISTRATION</span><h2>Signalements à examiner</h2>
    {loading ? <p className="account-intro" aria-live="polite">Chargement de la file de modération…</p>
      : error && !reports.length ? <p className="auth-error" role="alert">{error} <button className="filter-reset" onClick={() => { setLoading(true); setError(''); void refresh().catch(() => setError('Les signalements ne peuvent pas être chargés.')).finally(() => setLoading(false)) }}>Réessayer</button></p>
        : reports.length ? <ul className="admin-report-list">{reports.map((report) => <li key={report.id}>
          <div className="admin-report-meta"><strong>{report.reason === 'copyright' ? 'Droits d’auteur' : report.reason === 'safety' ? 'Sécurité' : report.reason === 'spam' ? 'Spam' : 'Autre'}</strong><span>{report.status === 'open' ? 'Nouveau' : 'En cours'} · {new Date(report.created_at).toLocaleDateString('fr-FR')}</span></div>
          <p>{report.work_title ? 'Œuvre : ' + report.work_title : report.comment_body ? 'Commentaire : ' + report.comment_body : 'Contenu supprimé ou indisponible'}</p>
          {report.details && <p className="admin-report-details">{report.details}</p>}
          <small>Référence du compte signalant : {report.reporter_id}</small>
          <div className="admin-report-actions">{report.comment_id && report.comment_status === 'visible' && <button className="button-outline" disabled={busyId === report.id} onClick={() => void act(report, 'hide')}>Masquer le commentaire</button>}{report.comment_id && report.comment_status === 'hidden' && <button className="report-open" disabled={busyId === report.id} onClick={() => void act(report, 'restore')}>Rendre visible</button>}{report.work_id && report.work_status === 'published' && <button className="button-outline" disabled={busyId === report.id} onClick={() => void act(report, 'archive')}>Archiver l’œuvre</button>}{report.work_id && report.work_status === 'archived' && <button className="report-open" disabled={busyId === report.id} onClick={() => void act(report, 'restore')}>Réactiver l’œuvre</button>}<button className="report-open" disabled={busyId === report.id} onClick={() => void act(report, 'dismissed')}>Classer sans suite</button><button className="button-primary" disabled={busyId === report.id} onClick={() => void act(report, 'resolved')}>Marquer comme traité</button></div>
        </li>)}</ul> : <div className="auth-notice">La file est vide. Aucun signalement ouvert.</div>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && reports.length > 0 && <p className="auth-error" role="alert">{error}</p>}
  </section>
  </>
}
