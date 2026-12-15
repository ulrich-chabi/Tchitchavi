import { useCallback, useEffect, useState } from 'react'
import type { ContentReport } from '../lib/auth'
import { authClient, fetchAdminReports, moderateContent, updateAdminReportStatus } from '../lib/auth'
import { AdminPayouts } from './AdminPayouts'
import { AdminPlatformSettings } from './AdminPlatformSettings'
import { AdminPassCatalog } from './AdminPassCatalog'
import { AdminEditorialCuration } from './AdminEditorialCuration'
import { AdminUserManagement } from './AdminUserManagement'
import { AdminReferralSettings } from './AdminReferralSettings'

type ReportWithContext = ContentReport & { work_title: string | null; work_status: string | null; comment_body: string | null; comment_status: string | null }

export function AdminModeration({ language = 'fr' }: { language?: 'fr' | 'en' }) {
  const isFrench = language === 'fr'
  const [reports, setReports] = useState<ReportWithContext[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadReports = useCallback(async (): Promise<ReportWithContext[]> => {
    const items = await fetchAdminReports()
    if (!authClient || !items.length) { return items.map((item) => ({ ...item, work_title: null, work_status: null, comment_body: null, comment_status: null })) }
    const workIds = [...new Set(items.flatMap((item) => item.work_id ? [item.work_id] : []))]
    const commentIds = [...new Set(items.flatMap((item) => item.comment_id ? [item.comment_id] : []))]
    const [works, comments] = await Promise.all([
      workIds.length ? authClient.from('works').select('id,title,status').in('id', workIds) : Promise.resolve({ data: [], error: null }),
      commentIds.length ? authClient.from('comments').select('id,body,status').in('id', commentIds) : Promise.resolve({ data: [], error: null }),
    ])
    if (works.error || comments.error) throw works.error ?? comments.error
    const workRows = new Map((works.data ?? []).map((work) => [work.id, work]))
    const commentRows = new Map((comments.data ?? []).map((comment) => [comment.id, comment]))
    return items.map((item) => ({
      ...item,
      work_title: item.work_id ? workRows.get(item.work_id)?.title ?? null : null,
      work_status: item.work_id ? workRows.get(item.work_id)?.status ?? null : null,
      comment_body: item.comment_id ? commentRows.get(item.comment_id)?.body ?? null : null,
      comment_status: item.comment_id ? commentRows.get(item.comment_id)?.status ?? null : null,
    }))
  }, [])

  const refresh = useCallback(async () => {
    setReports(await loadReports())
  }, [loadReports])

  useEffect(() => {
    let cancelled = false
    void loadReports().then((items) => { if (!cancelled) setReports(items) })
      .catch(() => { if (!cancelled) setError(language === 'fr' ? 'Les signalements ne peuvent pas être chargés.' : 'Reports could not be loaded.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [language, loadReports])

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
        setMessage(isFrench ? (action === 'hide' ? 'Commentaire masqué.' : action === 'archive' ? 'Œuvre archivée.' : 'Contenu remis en ligne.') : (action === 'hide' ? 'Comment hidden.' : action === 'archive' ? 'Work archived.' : 'Content restored.'))
      } else {
        await updateAdminReportStatus(report.id, action)
        setMessage(isFrench ? (action === 'resolved' ? 'Signalement marqué comme traité.' : 'Signalement classé sans suite.') : (action === 'resolved' ? 'Report marked as resolved.' : 'Report dismissed.'))
      }
      await refresh()
    } catch { setError(isFrench ? 'Cette action de modération a échoué. Vérifiez les droits puis réessayez.' : 'This moderation action failed. Check permissions and try again.') }
    finally { setBusyId('') }
  }

  return <>
  <AdminPlatformSettings language={language} />
  <AdminPassCatalog language={language} />
  <AdminEditorialCuration language={language} />
  <AdminUserManagement language={language} />
  <AdminReferralSettings language={language} />
  <AdminPayouts language={language} />
  <section className="admin-moderation">
    <span className="section-kicker">{isFrench ? 'ADMINISTRATION' : 'ADMINISTRATION'}</span><h2>{isFrench ? 'Signalements à examiner' : 'Reports to review'}</h2>
    {loading ? <p className="account-intro" aria-live="polite">{isFrench ? 'Chargement de la file de modération…' : 'Loading moderation queue…'}</p>
      : error && !reports.length ? <p className="auth-error" role="alert">{error} <button className="filter-reset" onClick={() => { setLoading(true); setError(''); void refresh().catch(() => setError(isFrench ? 'Les signalements ne peuvent pas être chargés.' : 'Reports could not be loaded.')).finally(() => setLoading(false)) }}>{isFrench ? 'Réessayer' : 'Try again'}</button></p>
        : reports.length ? <ul className="admin-report-list">{reports.map((report) => <li key={report.id}>
          <div className="admin-report-meta"><strong>{report.reason === 'copyright' ? (isFrench ? 'Droits d’auteur' : 'Copyright') : report.reason === 'safety' ? (isFrench ? 'Sécurité' : 'Safety') : report.reason === 'spam' ? 'Spam' : (isFrench ? 'Autre' : 'Other')}</strong><span>{report.status === 'open' ? (isFrench ? 'Nouveau' : 'New') : (isFrench ? 'En cours' : 'In progress')} · {new Date(report.created_at).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')}</span></div>
          <p>{report.work_title ? (isFrench ? 'Œuvre : ' : 'Work: ') + report.work_title : report.comment_body ? (isFrench ? 'Commentaire : ' : 'Comment: ') + report.comment_body : (isFrench ? 'Contenu supprimé ou indisponible' : 'Content removed or unavailable')}</p>
          {report.details && <p className="admin-report-details">{report.details}</p>}
          <small>{isFrench ? 'Référence du compte signalant :' : 'Reporter account ID:'} {report.reporter_id}</small>
          <div className="admin-report-actions">{report.comment_id && report.comment_status === 'visible' && <button className="button-outline" disabled={busyId === report.id} onClick={() => void act(report, 'hide')}>{isFrench ? 'Masquer le commentaire' : 'Hide comment'}</button>}{report.comment_id && report.comment_status === 'hidden' && <button className="report-open" disabled={busyId === report.id} onClick={() => void act(report, 'restore')}>{isFrench ? 'Rendre visible' : 'Restore comment'}</button>}{report.work_id && report.work_status === 'published' && <button className="button-outline" disabled={busyId === report.id} onClick={() => void act(report, 'archive')}>{isFrench ? 'Archiver l’œuvre' : 'Archive work'}</button>}{report.work_id && report.work_status === 'archived' && <button className="report-open" disabled={busyId === report.id} onClick={() => void act(report, 'restore')}>{isFrench ? 'Réactiver l’œuvre' : 'Restore work'}</button>}<button className="report-open" disabled={busyId === report.id} onClick={() => void act(report, 'dismissed')}>{isFrench ? 'Classer sans suite' : 'Dismiss report'}</button><button className="button-primary" disabled={busyId === report.id} onClick={() => void act(report, 'resolved')}>{isFrench ? 'Marquer comme traité' : 'Mark as resolved'}</button></div>
        </li>)}</ul> : <div className="auth-notice">{isFrench ? 'La file est vide. Aucun signalement ouvert.' : 'The queue is empty. There are no open reports.'}</div>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && reports.length > 0 && <p className="auth-error" role="alert">{error}</p>}
  </section>
  </>
}
