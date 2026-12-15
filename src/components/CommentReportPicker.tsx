import { useState } from 'react'
import type { User } from '@supabase/supabase-js'
import type { WorkComment } from '../lib/auth'
import { ReportForm } from './ReportForm'

export function CommentReportPicker({ comments, user, onSignIn, language = 'fr' }: { comments: WorkComment[]; user: User | null; onSignIn: () => void; language?: 'fr' | 'en' }) {
  const [commentId, setCommentId] = useState('')
  if (!comments.length) return null
  return <section className="comment-report-picker">
    <label htmlFor="comment-to-report">{language === 'fr' ? 'Signaler un commentaire' : 'Report a comment'}<select id="comment-to-report" value={commentId} onChange={(event) => setCommentId(event.target.value)}><option value="">{language === 'fr' ? 'Choisir un commentaire' : 'Choose a comment'}</option>{comments.map((comment) => <option key={comment.id} value={comment.id}>{comment.body.slice(0, 110)}{comment.body.length > 110 ? '…' : ''}</option>)}</select></label>
    {commentId && <ReportForm key={commentId} user={user} commentId={commentId} onSignIn={onSignIn} language={language} />}
  </section>
}
