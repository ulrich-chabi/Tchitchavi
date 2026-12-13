import { useState } from 'react'
import type { User } from '@supabase/supabase-js'
import type { WorkComment } from '../lib/auth'
import { ReportForm } from './ReportForm'

export function CommentReportPicker({ comments, user, onSignIn }: { comments: WorkComment[]; user: User | null; onSignIn: () => void }) {
  const [commentId, setCommentId] = useState('')
  if (!comments.length) return null
  return <section className="comment-report-picker">
    <label htmlFor="comment-to-report">Signaler un commentaire<select id="comment-to-report" value={commentId} onChange={(event) => setCommentId(event.target.value)}><option value="">Choisir un commentaire</option>{comments.map((comment) => <option key={comment.id} value={comment.id}>{comment.body.slice(0, 110)}{comment.body.length > 110 ? '…' : ''}</option>)}</select></label>
    {commentId && <ReportForm key={commentId} user={user} commentId={commentId} onSignIn={onSignIn} />}
  </section>
}
