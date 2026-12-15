import { useEffect, useState } from 'react'
import { authClient } from '../lib/auth'

type Day = { date: string; previews: number; sales: number }
type Analytics = { days: Day[]; preview_starts: number; confirmed_sales: number; conversion_indicator: number | null }

export function CreatorAnalytics({ language }: { language: 'fr' | 'en' }) {
  const en = language === 'en'
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    void Promise.resolve().then(async () => {
      if (!authClient) throw new Error('supabase_unavailable')
      const { data, error: rpcError } = await authClient.rpc('get_creator_preview_analytics')
      if (rpcError) throw rpcError
      if (active) setAnalytics(data as Analytics)
    }).catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [])

  if (error) return <p className="auth-notice">{en ? 'Preview statistics will be available after the analytics migration. Your other figures remain available.' : 'Les statistiques d’aperçu seront disponibles après la migration analytique. Vos autres chiffres restent accessibles.'}</p>
  if (!analytics) return <p className="account-intro" aria-live="polite">{en ? 'Loading preview statistics…' : 'Chargement des statistiques d’aperçu…'}</p>

  const max = Math.max(1, ...analytics.days.map((day) => Math.max(day.previews, day.sales)))
  const locale = en ? 'en-GB' : 'fr-FR'
  const formatDay = (value: string) => new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`))
  const conversion = analytics.conversion_indicator === null ? '—' : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(analytics.conversion_indicator)} %`

  return <div className="creator-analytics">
    <h4>{en ? 'Discovery · last 30 days' : 'Découverte · 30 derniers jours'}</h4>
    <div className="creator-metrics-grid">
      <article><strong>{analytics.preview_starts.toLocaleString(locale)}</strong><span>{en ? 'Preview starts' : 'Démarrages d’aperçu'}</span></article>
      <article><strong>{analytics.confirmed_sales.toLocaleString(locale)}</strong><span>{en ? 'Confirmed purchases' : 'Achats confirmés'}</span></article>
      <article><strong>{conversion}</strong><span>{en ? 'Purchases / previews indicator' : 'Indicateur achats / aperçus'}</span></article>
    </div>
    <div className="creator-analytics-legend"><span><i className="preview-key" />{en ? 'Previews' : 'Aperçus'}</span><span><i className="sales-key" />{en ? 'Purchases' : 'Achats'}</span></div>
    <div className="creator-analytics-chart" role="img" aria-label={en ? 'Daily preview starts and confirmed purchases over thirty days' : 'Graphique quotidien des démarrages d’aperçu et achats confirmés, sur trente jours'}>
      {analytics.days.map((day) => <div className="creator-analytics-day" key={day.date} title={en ? `${formatDay(day.date)} · ${day.previews} previews · ${day.sales} purchases` : `${formatDay(day.date)} · ${day.previews} aperçus · ${day.sales} achats`}>
        <span className="creator-analytics-bar preview-key" style={{ height: `${Math.max(day.previews ? 3 : 1, day.previews / max * 100)}%` }} />
        <span className="creator-analytics-bar sales-key" style={{ height: `${Math.max(day.sales ? 3 : 1, day.sales / max * 100)}%` }} />
      </div>)}
    </div>
    <div className="creator-analytics-dates"><span>{analytics.days[0] ? formatDay(analytics.days[0].date) : ''}</span><span>{analytics.days.at(-1) ? formatDay(analytics.days.at(-1)!.date) : ''}</span></div>
    <p className="creator-analytics-note">{en ? 'The indicator is the ratio of paid purchases to preview starts during this period. Each successful opening counts as a preview; visits are not deduplicated and no reader is identified. This shows a trend, not individual attribution.' : 'L’indicateur est le rapport des achats payés aux démarrages d’aperçu sur la période. Un aperçu est compté à chaque ouverture réussie; les visites ne sont pas dédupliquées et aucun lecteur n’est identifié. Ce chiffre donne une tendance, pas une attribution individuelle.'}</p>
  </div>
}
