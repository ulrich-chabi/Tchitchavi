import { authClient } from './auth'

export type CreatorAccount = { id: string; display_name: string; country: string; biography: string; status: string }
export type CreatorChapterSummary = { id: string; chapter_number: number; title: string; status: 'draft' | 'published' | 'archived'; is_free_preview: boolean }
export type CreatorWorkSummary = { id: string; title: string; status: 'draft' | 'published' | 'archived'; preorder_enabled: boolean; is_homepage_featured: boolean; chapter_count: number; page_count: number; chapters: CreatorChapterSummary[] }
export type CreatorDashboardMetrics = {
  works_total: number
  works_published: number
  paid_sales: number
  unique_readers: number
  wallets: Array<{ currency: string; available_balance: number; pending_balance: number; lifetime_earnings: number }>
}

function requireClient() {
  if (!authClient) throw new Error('Les outils créateur nécessitent Supabase.')
  return authClient
}

function validateCreatorPages(files: File[]) {
  const maxBytes = 80 * 1024 * 1024
  if (files.length < 1 || files.length > 80) throw new Error('Choisissez entre 1 et 80 pages par chapitre.')
  if (files.some((file) => !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 15 * 1024 * 1024)) {
    throw new Error('Chaque page doit être une image JPEG, PNG, WebP ou AVIF de 15 Mo maximum.')
  }
  if (files.reduce((total, file) => total + file.size, 0) > maxBytes) throw new Error('Les pages d’un chapitre ne doivent pas dépasser 80 Mo au total.')
}

export async function fetchCreatorDashboardMetrics(): Promise<CreatorDashboardMetrics> {
  const client = requireClient()
  const { data, error } = await client.rpc('get_creator_dashboard_metrics')
  if (error) throw error
  return data as CreatorDashboardMetrics
}

export type CreatorWithdrawal = {
  id: string; amount: number; currency: string; payout_method: 'mobile_money' | 'bank_transfer';
  payout_details: { recipient_name: string; account_identifier: string; country: string; bank_name?: string };
  status: 'pending' | 'approved' | 'paid' | 'rejected'; review_note: string; payout_reference: string; created_at: string
}

export async function fetchMyWithdrawals(creatorId: string): Promise<CreatorWithdrawal[]> {
  const client = requireClient()
  const { data, error } = await client.from('withdrawal_requests')
    .select('id,amount,currency,payout_method,payout_details,status,review_note,payout_reference,created_at')
    .eq('creator_id', creatorId).order('created_at', { ascending: false }).limit(30)
  if (error) throw error
  return (data ?? []) as CreatorWithdrawal[]
}

export async function requestCreatorWithdrawal(input: {
  amount: number; currency: string; payoutMethod: 'mobile_money' | 'bank_transfer';
  recipientName: string; accountIdentifier: string; country: string; bankName: string
}) {
  const client = requireClient()
  const { data, error } = await client.rpc('request_creator_withdrawal', {
    p_amount: input.amount, p_currency: input.currency, p_payout_method: input.payoutMethod,
    p_payout_details: {
      recipient_name: input.recipientName, account_identifier: input.accountIdentifier,
      country: input.country, bank_name: input.bankName,
    },
  })
  if (error) throw error
  return data as string
}

export async function fetchMyCreator(userId: string): Promise<CreatorAccount | null> {
  const client = requireClient()
  const { data, error } = await client.from('creators').select('id, display_name, country, biography, status').eq('profile_id', userId).maybeSingle()
  if (error) throw error
  return data
}

export async function fetchPublicCreator(displayName: string): Promise<Pick<CreatorAccount, 'display_name' | 'country' | 'biography'> | null> {
  const client = requireClient()
  const { data, error } = await client.from('creators').select('display_name,country,biography')
    .eq('display_name', displayName).eq('status', 'published').eq('is_demo', false).limit(1).maybeSingle()
  if (error) throw error
  return data
}

export async function createMyCreator(userId: string, displayName: string, country: string, biography: string) {
  const client = requireClient()
  const { data, error } = await client.from('creators').insert({
    profile_id: userId,
    display_name: displayName.trim(),
    country: country.trim(),
    biography: biography.trim(),
    status: 'draft',
    is_demo: false,
  }).select('id, display_name, country, biography, status').single()
  if (error) throw error
  return data as CreatorAccount
}

export async function fetchMyWorks(creatorId: string): Promise<CreatorWorkSummary[]> {
  const client = requireClient()
  const { data, error } = await client.from('works').select('id, title, status, preorder_enabled, is_homepage_featured, chapter_count, page_count').eq('creator_id', creatorId).order('created_at', { ascending: false })
  if (error) throw error
  const items = (data ?? []) as Array<Omit<CreatorWorkSummary, 'chapters'>>
  if (!items.length) return []
  const { data: chapters, error: chaptersError } = await client.from('work_chapters')
    .select('id,work_id,chapter_number,title,status,is_free_preview')
    .in('work_id', items.map((work) => work.id)).order('chapter_number', { ascending: true })
  if (chaptersError) throw chaptersError
  return items.map((work) => ({
    ...work,
    chapters: (chapters ?? []).filter((chapter) => chapter.work_id === work.id).map(({ work_id: _workId, ...chapter }) => chapter as CreatorChapterSummary),
  }))
}

export async function appendChapterWithPages(
  userId: string,
  creator: CreatorAccount,
  workId: string,
  title: string,
  isFreePreview: boolean,
  prices: Record<string, number | null>,
  files: File[],
) {
  const client = requireClient()
  const cleanTitle = title.trim()
  if (!cleanTitle || cleanTitle.length > 160) throw new Error('Le titre du chapitre est requis.')
  validateCreatorPages(files)
  const { data: work, error: workError } = await client.from('works').select('id,page_count').eq('id', workId).eq('creator_id', creator.id).maybeSingle()
  if (workError || !work) throw workError ?? new Error('Œuvre introuvable.')
  const { data: latest, error: latestError } = await client.from('work_chapters').select('chapter_number').eq('work_id', workId).order('chapter_number', { ascending: false }).limit(1)
  if (latestError) throw latestError
  const chapterNumber = (latest?.[0]?.chapter_number ?? 0) + 1
  let chapterId = ''
  const uploaded: string[] = []
  try {
    const { data: chapter, error: chapterError } = await client.from('work_chapters').insert({
      work_id: workId,
      chapter_number: chapterNumber,
      title: cleanTitle,
      status: 'draft',
      is_free_preview: isFreePreview,
      is_demo: false,
    }).select('id').single()
    if (chapterError) throw chapterError
    chapterId = chapter.id
    if (!isFreePreview) {
      const chapterPriceRows = Object.entries(prices)
        .filter(([, amount]) => amount !== null && amount > 0)
        .map(([currency, amount]) => ({ chapter_id: chapterId, currency, amount, is_demo: false }))
      if (!chapterPriceRows.some((price) => price.currency === 'XOF')) throw new Error('Définissez un prix XOF pour ce chapitre.')
      const { error: priceError } = await client.from('chapter_prices').insert(chapterPriceRows)
      if (priceError) throw priceError
    }
    const pageRows = []
    for (const [index, file] of files.entries()) {
      const extension = file.type.split('/')[1].replace('jpeg', 'jpg')
      const path = `${userId}/${workId}/${chapterId}/page-${String(index + 1).padStart(3, '0')}.${extension}`
      const { error: uploadError } = await client.storage.from('work-pages').upload(path, file, { contentType: file.type, upsert: false })
      if (uploadError) throw uploadError
      uploaded.push(path)
      pageRows.push({ chapter_id: chapterId, page_number: index + 1, storage_path: path, is_preview: isFreePreview && index < Math.min(3, files.length), is_demo: false })
    }
    const { error: pagesError } = await client.from('work_pages').insert(pageRows)
    if (pagesError) throw pagesError
    const { error: countError } = await client.from('works').update({ chapter_count: chapterNumber, page_count: (work.page_count ?? 0) + files.length }).eq('id', workId)
    if (countError) throw countError
    return { id: chapterId, chapter_number: chapterNumber, title: cleanTitle }
  } catch (error) {
    if (uploaded.length) await client.storage.from('work-pages').remove(uploaded)
    if (chapterId) await client.from('work_chapters').delete().eq('id', chapterId)
    throw error
  }
}

export async function createDraftWithPages(
  userId: string,
  creator: CreatorAccount,
  input: { title: string; genre: string; format: string; language: string; price: number; prices: Record<string, number | null>; description: string; preorderEnabled: boolean; readerEffect: 'none' | 'fade' | 'slide' },
  files: File[],
) {
  const client = requireClient()
  validateCreatorPages(files)

  let workId = ''
  let chapterId = ''
  const uploaded: string[] = []
  try {
    const { data: work, error: workError } = await client.from('works').insert({
      creator_id: creator.id,
      title: input.title.trim(),
      creator_name: creator.display_name,
      country: creator.country,
      genre: input.genre,
      format: input.format,
      language: input.language,
      price: input.price,
      description: input.description.trim(),
      long_description: input.description.trim(),
      status: 'draft',
      preorder_enabled: input.preorderEnabled,
      reader_effect: input.readerEffect,
      is_demo: false,
    }).select('id').single()
    if (workError) throw workError
    workId = work.id

    const additionalPrices = Object.entries(input.prices)
      .filter(([, amount]) => amount !== null)
      .map(([currency, amount]) => ({ work_id: workId, currency, amount, is_demo: false }))
    if (!additionalPrices.some((price) => price.currency === 'XOF')) additionalPrices.push({ work_id: workId, currency: 'XOF', amount: input.price, is_demo: false })
    const { error: priceError } = await client.from('work_prices').insert(additionalPrices)
    if (priceError) throw priceError

    const { data: chapter, error: chapterError } = await client.from('work_chapters').insert({
      work_id: workId,
      chapter_number: 1,
      title: 'Chapitre 1',
      status: 'draft',
      is_free_preview: false,
      is_demo: false,
    }).select('id').single()
    if (chapterError) throw chapterError
    chapterId = chapter.id

    const pageRows = []
    for (const [index, file] of files.entries()) {
      const extension = file.type.split('/')[1].replace('jpeg', 'jpg')
      const path = `${userId}/${workId}/${chapterId}/page-${String(index + 1).padStart(3, '0')}.${extension}`
      const { error: uploadError } = await client.storage.from('work-pages').upload(path, file, { contentType: file.type, upsert: false })
      if (uploadError) throw uploadError
      uploaded.push(path)
      pageRows.push({ chapter_id: chapterId, page_number: index + 1, storage_path: path, is_preview: index < Math.min(3, files.length), is_demo: false })
    }
    const { error: pagesError } = await client.from('work_pages').insert(pageRows)
    if (pagesError) throw pagesError
    const { error: countError } = await client.from('works').update({ chapter_count: 1, page_count: files.length }).eq('id', workId)
    if (countError) throw countError
    return { id: workId, title: input.title.trim() }
  } catch (error) {
    if (uploaded.length) await client.storage.from('work-pages').remove(uploaded)
    if (workId) await client.from('works').delete().eq('id', workId)
    throw error
  }
}

export async function publishCreatorChapter(creator: CreatorAccount, workId: string, chapterId: string) {
  const client = requireClient()
  const { data: work, error: fetchError } = await client.from('works').select('page_count,status').eq('id', workId).eq('creator_id', creator.id).maybeSingle()
  if (fetchError || !work) throw fetchError ?? new Error('Œuvre introuvable.')
  if (!work.page_count) throw new Error('Ajoutez au moins une page avant la publication.')
  const { data: chapter, error: chapterFetchError } = await client.from('work_chapters').select('id').eq('id', chapterId).eq('work_id', workId).maybeSingle()
  if (chapterFetchError || !chapter) throw chapterFetchError ?? new Error('Chapitre introuvable.')

  if (creator.status !== 'published') {
    const { error } = await client.from('creators').update({ status: 'published' }).eq('id', creator.id)
    if (error) throw error
  }
  const publishedAt = new Date().toISOString()
  const { error: chapterError } = await client.from('work_chapters').update({ status: 'published', published_at: publishedAt }).eq('id', chapterId)
  if (chapterError) throw chapterError
  if (work.status !== 'published') {
    const { error: workUpdateError } = await client.from('works').update({ status: 'published', preorder_enabled: false, published_at: publishedAt }).eq('id', workId)
    if (workUpdateError) throw workUpdateError
  }
}

export async function publishCreatorWork(creator: CreatorAccount, workId: string) {
  const client = requireClient()
  const { data: chapter, error } = await client.from('work_chapters').select('id').eq('work_id', workId).eq('chapter_number', 1).maybeSingle()
  if (error || !chapter) throw error ?? new Error('Premier chapitre introuvable.')
  await publishCreatorChapter(creator, workId, chapter.id)
}
