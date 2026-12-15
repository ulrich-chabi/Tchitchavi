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
    }).catch(() => { if (current) setError(language === 'en' ? 'Translation drafts are unavailable.' : 'Les brouillons de traduction ne sont pas accessibles.') })
    return () => { current = false }
  }, [works, language])

  const submitCopy = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy('copy'); setError(''); setMessage('')
    try {
      const result = await runCreatorAssistant({ mode: 'creator_copy', consent: copyConsent, title, genre, notes, language })
      if (typeof result.description !== 'string' || !Array.isArray(result.keywords)) throw new Error('Réponse invalide')
      setDescription(result.description)
      setKeywords(result.keywords.filter((value): value is string => typeof value === 'string'))
      setCopyExample(result.example === true)
      setMessage(result.example === true ? (language === 'en' ? 'Writing example: adapt it to your story.' : 'Exemple de rédaction : adaptez-le à votre histoire.') : (language === 'en' ? 'Automatic draft ready. Review every detail before using it.' : 'Brouillon automatique prêt : relisez chaque détail avant de l’utiliser.'))
    } catch { setError(language === 'en' ? 'Could not generate a draft. Check the service setup and try again.' : 'Le brouillon n’a pas pu être généré. Vérifiez la configuration du service et réessayez.') }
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
        setMessage(language === 'en' ? 'Example only: no real text was translated or saved. Configure an AI provider to create a translation draft.' : 'Exemple uniquement : aucun texte réel n’a été traduit ni enregistré. Configurez le fournisseur IA pour créer un brouillon de traduction.')
      } else {
        setSegmentsText('')
        await refreshTranslations()
        setMessage(language === 'en' ? 'Automatic translation saved as a draft. It will not be public until a human reviews it.' : 'Traduction automatique enregistrée en brouillon. Elle ne sera pas visible publiquement avant validation humaine.')
      }
    } catch { setError(language === 'en' ? 'Translation failed. Check the languages, text and service setup.' : 'La traduction n’a pas abouti. Vérifiez les langues, les textes et la configuration du service.') }
    finally { setBusy('') }
  }

  const review = async (item: AutomaticTranslation, status: 'validated' | 'rejected') => {
    setBusy(item.id); setError(''); setMessage('')
    const segments = (drafts[item.id] ?? '').split('\n').map((line) => line.trim())
    if (segments.length !== item.content.segments.length || segments.some((line) => !line || line.length > 1000)) {
      setError(language === 'en' ? 'Keep the same number of lines and make sure each line is no longer than 1,000 characters.' : 'Gardez le même nombre de lignes et vérifiez que chaque ligne contient au plus 1 000 caractères.')
      setBusy(''); return
    }
    try {
      await runCreatorAssistant({ mode: 'review_translation', work_id: item.work_id, translation_id: item.id, status, segments })
      await refreshTranslations()
      setMessage(status === 'validated' ? (language === 'en' ? 'Translation edited and approved. It can now be displayed.' : 'Traduction corrigée et validée. Elle peut maintenant être affichée.') : (language === 'en' ? 'Translation rejected and removed from drafts.' : 'Traduction refusée et retirée des brouillons.'))
    } catch { setError(language === 'en' ? 'Could not save the review.' : 'La révision n’a pas été enregistrée.') }
    finally { setBusy('') }
  }

  const selectedWork = works.find((work) => work.id === workId)
  return <section className="creator-ai-studio">
    <span className="section-kicker">{language === 'en' ? 'AI ASSISTANCE TOOLS' : 'OUTILS D’ASSISTANCE · IA'}</span><h3>{language === 'en' ? 'Draft and translate your text' : 'Préparer et traduire vos textes'}</h3>
    <p className="account-intro">{language === 'en' ? 'These tools create drafts only. Fully AI-generated stories are not accepted. When a provider is configured, you must consent before text is sent.' : 'Les fonctions produisent des brouillons uniquement. Les œuvres entièrement générées par IA ne sont pas acceptées. Quand un fournisseur est configuré, votre accord est requis avant l’envoi du texte.'}</p>
    <form className="auth-form" onSubmit={(event) => void submitCopy(event)}>
      <h4>{language === 'en' ? 'Description and keywords' : 'Description et mots-clés'}</h4>
      <label>{language === 'en' ? 'Title' : 'Titre'}<input required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <label>{language === 'en' ? 'Genre' : 'Genre'}<input required maxLength={80} value={genre} onChange={(event) => setGenre(event.target.value)} /></label>
      <label>{language === 'en' ? 'Author notes' : 'Notes de l’auteur'}<textarea maxLength={1500} rows={4} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={language === 'en' ? 'Characters, setting and themes you have chosen…' : 'Personnages, décor et enjeux que vous avez définis…'} /></label>
      <label className="check-field"><input required type="checkbox" checked={copyConsent} onChange={(event) => setCopyConsent(event.target.checked)} /><span>{language === 'en' ? 'I agree to send these notes to the AI assistant when it is configured.' : 'J’accepte l’envoi de ces notes à l’assistance IA lorsqu’elle est configurée.'}</span></label>
      <button className="button-outline" type="submit" disabled={busy !== ''}>{busy === 'copy' ? (language === 'en' ? 'Preparing…' : 'Préparation…') : (language === 'en' ? 'Create a draft' : 'Créer un brouillon')}</button>
      {description && <div className="ai-result"><strong>{copyExample ? (language === 'en' ? 'Example to adapt' : 'Exemple à adapter') : (language === 'en' ? 'Draft to review' : 'Brouillon à relire')}</strong><p>{description}</p><label>{language === 'en' ? 'Suggested keywords' : 'Mots-clés suggérés'}<input value={keywords.join(', ')} onChange={(event) => setKeywords(event.target.value.split(',').map((word) => word.trim()).filter(Boolean))} /></label></div>}
    </form>
    <form className="auth-form creator-work-form" onSubmit={(event) => void submitTranslation(event)}>
      <h4>{language === 'en' ? 'Translate speech bubbles' : 'Traduire des bulles'}</h4>
      <label>{language === 'en' ? 'Story' : 'Œuvre'}<select required value={workId} onChange={(event) => { const work = works.find((item) => item.id === event.target.value); setWorkId(event.target.value); setChapterId(work?.chapters[0]?.id ?? '') }}><option value="">{language === 'en' ? 'Choose a story' : 'Choisir une œuvre'}</option>{works.map((work) => <option key={work.id} value={work.id}>{work.title}</option>)}</select></label>
      {selectedWork && <label>{language === 'en' ? 'Chapter' : 'Chapitre'}<select required value={chapterId} onChange={(event) => setChapterId(event.target.value)}><option value="">{language === 'en' ? 'Choose a chapter' : 'Choisir un chapitre'}</option>{selectedWork.chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{language === 'en' ? 'Chapter' : 'Chapitre'} {chapter.chapter_number} · {chapter.title}</option>)}</select></label>}
      <label>{language === 'en' ? 'Source language' : 'Langue source'}<select value={sourceLanguage} onChange={(event) => setSourceLanguage(event.target.value as 'fr' | 'en')}><option value="fr">Français → English</option><option value="en">English → français</option></select></label>
      <label>{language === 'en' ? 'One bubble per line' : 'Une bulle par ligne'}<textarea required maxLength={12000} rows={5} value={segmentsText} onChange={(event) => setSegmentsText(event.target.value)} placeholder={language === 'en' ? 'Each line becomes one translated bubble.' : 'Chaque ligne devient une bulle traduite.'} /></label>
      <small>{language === 'en' ? 'Up to 100 bubbles, 500 characters each. Do not include personal information.' : '100 bulles maximum, 500 caractères chacune. Évitez d’inclure des données personnelles.'}</small>
      <label className="check-field"><input required type="checkbox" checked={translationConsent} onChange={(event) => setTranslationConsent(event.target.checked)} /><span>{language === 'en' ? 'I agree to send this text to the configured AI provider.' : 'J’accepte l’envoi de ces textes au fournisseur IA configuré.'}</span></label>
      <button className="button-outline" type="submit" disabled={busy !== '' || !workId || !segmentsText.trim()}>{busy === 'translate' ? (language === 'en' ? 'Translating…' : 'Traduction…') : (language === 'en' ? 'Translate as draft' : 'Traduire en brouillon')}</button>
    </form>
    {translations.length > 0 && <div className="automatic-translations"><h4>{language === 'en' ? 'Translations to review' : 'Traductions à relire'}</h4>{translations.map((item) => <article key={item.id}>
      <strong>{item.works?.title ?? (language === 'en' ? 'Story' : 'Œuvre')} · {item.source_language.toUpperCase()} → {item.target_language.toUpperCase()}</strong>
      <span className="automatic-label">{language === 'en' ? 'AUTOMATIC TRANSLATION · NOT PUBLIC' : 'TRADUCTION AUTOMATIQUE · NON PUBLIQUE'}</span>
      <label>{language === 'en' ? 'One line per bubble' : 'Une ligne par bulle'}<textarea rows={5} value={drafts[item.id] ?? ''} onChange={(event) => setDrafts((current) => ({ ...current, [item.id]: event.target.value }))} /></label>
      <div className="admin-report-actions"><button className="button-outline" disabled={busy !== ''} onClick={() => void review(item, 'rejected')}>{language === 'en' ? 'Reject' : 'Refuser'}</button><button className="button-primary" disabled={busy !== ''} onClick={() => void review(item, 'validated')}>{language === 'en' ? 'Approve after review' : 'Valider après relecture'}</button></div>
    </article>)}</div>}
    {message && <p className="auth-message" role="status">{message}</p>}{error && <p className="auth-error" role="alert">{error}</p>}
  </section>
}
