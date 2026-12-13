import { useEffect, useState, type FormEvent } from 'react'
import type { CreatorWorkSummary } from '../lib/creator'
import { fetchAutomaticTranslations, runCreatorAssistant, type AutomaticTranslation } from '../lib/ai'

type Props = { works: CreatorWorkSummary[]; language: 'fr' | 'en' }

export function CreatorAIStudio({ works, language }: Props) {
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('Fantasy')
  const [notes, setNotes] = useState('')
  const [copyConsent, setCopyConsent] = useState(false)
  const [description, setDescription] = useState('')
  const [keywords, setKeywords] = useState<string[]>([])
  const [copyExample, setCopyExample] = useState(false)
  const [workId, setWorkId] = useState('')
  const [chapterId, setChapterId] = useState('')
  const [sourceLanguage, setSourceLanguage] = useState<'fr' | 'en'>('fr')
  const [segmentsText, setSegmentsText] = useState('')
  const [translationConsent, setTranslationConsent] = useState(false)
  const [translations, setTranslations] = useState<AutomaticTranslation[]>([])
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const refreshTranslations = async () => {
    const items = await fetchAutomaticTranslations(works)
    setTranslations(items)
    setDrafts(Object.fromEntries(items.map((item) => [item.id, item.content.segments.join('\n')])))
  }
  useEffect(() => {
    if (!works.length) return
    let current = true
    void fetchAutomaticTranslations(works).then((items) => {
      if (!current) return
      setTranslations(items)
      setDrafts(Object.fromEntries(items.map((item) => [item.id, item.content.segments.join('\n')])))
    }).catch(() => { if (current) setError('Les brouillons de traduction ne sont pas accessibles.') })
    return () => { current = false }
  }, [works])

  const submitCopy = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy('copy'); setError(''); setMessage('')
    try {
      const result = await runCreatorAssistant({ mode: 'creator_copy', consent: copyConsent, title, genre, notes, language })
      if (typeof result.description !== 'string' || !Array.isArray(result.keywords)) throw new Error('Réponse invalide')
      setDescription(result.description)
      setKeywords(result.keywords.filter((value): value is string => typeof value === 'string'))
      setCopyExample(result.example === true)
      setMessage(result.example === true ? 'Exemple de rédaction : adaptez-le à votre histoire.' : 'Brouillon automatique prêt : relisez chaque détail avant de l’utiliser.')
    } catch { setError('Le brouillon n’a pas pu être généré. Vérifiez la configuration du service et réessayez.') }
    finally { setBusy('') }
  }

  const submitTranslation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy('translate'); setError(''); setMessage('')
    const segments = segmentsText.split('\n').map((line) => line.trim()).filter(Boolean)
    try {
      const result = await runCreatorAssistant({
        mode: 'translate', consent: translationConsent, work_id: workId, ...(chapterId ? { chapter_id: chapterId } : {}),
        source_language: sourceLanguage, target_language: sourceLanguage === 'fr' ? 'en' : 'fr', segments,
      })
      if (!Array.isArray(result.segments) || result.segments.some((value) => typeof value !== 'string')) throw new Error('Réponse invalide')
      if (result.example === true) {
        setMessage('Exemple uniquement : aucun texte réel n’a été traduit ni enregistré. Configurez le fournisseur IA pour créer un brouillon de traduction.')
      } else {
        setSegmentsText('')
        await refreshTranslations()
        setMessage('Traduction automatique enregistrée en brouillon. Elle ne sera pas visible publiquement avant validation humaine.')
      }
    } catch { setError('La traduction n’a pas abouti. Vérifiez les langues, les textes et la configuration du service.') }
    finally { setBusy('') }
  }

  const review = async (item: AutomaticTranslation, status: 'validated' | 'rejected') => {
    setBusy(item.id); setError(''); setMessage('')
    const segments = (drafts[item.id] ?? '').split('\n').map((line) => line.trim())
    if (segments.length !== item.content.segments.length || segments.some((line) => !line || line.length > 1000)) {
      setError('Gardez le même nombre de lignes et vérifiez que chaque ligne contient au plus 1 000 caractères.')
      setBusy(''); return
    }
    try {
      await runCreatorAssistant({ mode: 'review_translation', work_id: item.work_id, translation_id: item.id, status, segments })
      await refreshTranslations()
      setMessage(status === 'validated' ? 'Traduction corrigée et validée. Elle peut maintenant être affichée.' : 'Traduction refusée et retirée des brouillons.')
    } catch { setError('La révision n’a pas été enregistrée.') }
    finally { setBusy('') }
  }

  const selectedWork = works.find((work) => work.id === workId)
  return <section className="creator-ai-studio">
    <span className="section-kicker">OUTILS D’ASSISTANCE · IA</span><h3>Préparer et traduire vos textes</h3>
    <p className="account-intro">Les fonctions produisent des brouillons uniquement. Les œuvres entièrement générées par IA ne sont pas acceptées. Quand un fournisseur est configuré, votre accord est requis avant l’envoi du texte.</p>
    <form className="auth-form" onSubmit={(event) => void submitCopy(event)}>
      <h4>Description et mots-clés</h4>
      <label>Titre<input required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <label>Genre<input required maxLength={80} value={genre} onChange={(event) => setGenre(event.target.value)} /></label>
      <label>Notes de l’auteur<textarea maxLength={1500} rows={4} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Personnages, décor et enjeux que vous avez définis…" /></label>
      <label className="check-field"><input required type="checkbox" checked={copyConsent} onChange={(event) => setCopyConsent(event.target.checked)} /><span>J’accepte l’envoi de ces notes à l’assistance IA lorsqu’elle est configurée.</span></label>
      <button className="button-outline" type="submit" disabled={busy !== ''}>{busy === 'copy' ? 'Préparation…' : 'Créer un brouillon'}</button>
      {description && <div className="ai-result"><strong>{copyExample ? 'Exemple à adapter' : 'Brouillon à relire'}</strong><p>{description}</p><label>Mots-clés suggérés<input value={keywords.join(', ')} onChange={(event) => setKeywords(event.target.value.split(',').map((word) => word.trim()).filter(Boolean))} /></label></div>}
    </form>
    <form className="auth-form creator-work-form" onSubmit={(event) => void submitTranslation(event)}>
      <h4>Traduire des bulles</h4>
      <label>Œuvre<select required value={workId} onChange={(event) => { const work = works.find((item) => item.id === event.target.value); setWorkId(event.target.value); setChapterId(work?.chapters[0]?.id ?? '') }}><option value="">Choisir une œuvre</option>{works.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}</select></label>
      {selectedWork && <label>Chapitre<select required value={chapterId} onChange={(event) => setChapterId(event.target.value)}><option value="">Choisir un chapitre</option>{selectedWork.chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>Chapitre {chapter.chapter_number} · {chapter.title}</option>)}</select></label>}
      <label>Langue source<select value={sourceLanguage} onChange={(event) => setSourceLanguage(event.target.value as 'fr' | 'en')}><option value="fr">Français → anglais</option><option value="en">English → French</option></select></label>
      <label>Une bulle par ligne<textarea required maxLength={12000} rows={5} value={segmentsText} onChange={(event) => setSegmentsText(event.target.value)} placeholder="Chaque ligne devient une bulle traduite." /></label>
      <small>100 bulles maximum, 500 caractères chacune. Évitez d’inclure des données personnelles.</small>
      <label className="check-field"><input required type="checkbox" checked={translationConsent} onChange={(event) => setTranslationConsent(event.target.checked)} /><span>J’accepte l’envoi de ces textes au fournisseur IA configuré.</span></label>
      <button className="button-outline" type="submit" disabled={busy !== '' || !workId || !segmentsText.trim()}>{busy === 'translate' ? 'Traduction…' : 'Traduire en brouillon'}</button>
    </form>
    {translations.length > 0 && <div className="automatic-translations"><h4>Traductions à relire</h4>{translations.map((item) => <article key={item.id}>
      <strong>{item.works?.title ?? 'Œuvre'} · {item.source_language.toUpperCase()} → {item.target_language.toUpperCase()}</strong>
      <span className="automatic-label">TRADUCTION AUTOMATIQUE · NON PUBLIQUE</span>
      <label>Une ligne par bulle<textarea rows={5} value={drafts[item.id] ?? ''} onChange={(event) => setDrafts((current) => ({ ...current, [item.id]: event.target.value }))} /></label>
      <div className="admin-report-actions"><button className="button-outline" disabled={busy !== ''} onClick={() => void review(item, 'rejected')}>Refuser</button><button className="button-primary" disabled={busy !== ''} onClick={() => void review(item, 'validated')}>Valider après relecture</button></div>
    </article>)}</div>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
  </section>
}
