import { authClient } from './auth'

export type WorkPrice = { amount: number; currency: string }
export type CheckoutResult =
  | {
    amount: number
    currency: string
    credit_applied?: number
    status: 'paid'
    provider: string
    already_owned: boolean
    simulation_notice?: string
  }
  | {
    amount: number
    currency: string
    status: 'pending'
    provider: 'fedapay' | 'wave'
    provider_reference: string
    checkout_url: string
  }
export type SimulatedPurchase = Extract<CheckoutResult, { status: 'paid' }>
export type SimulatedPreorder = { preorder_id: string; status: 'paid'; amount?: number; currency?: string; already_reserved: boolean; simulation_notice?: string }

async function throwFunctionError(error: unknown): Promise<never> {
  if (error && typeof error === 'object' && 'context' in error) {
    const context = (error as { context?: unknown }).context
    if (context instanceof Response) {
      let body: { error?: unknown } | null = null
      try {
        body = await context.clone().json() as { error?: unknown }
      } catch { /* Preserve the original request error if no JSON error body exists. */ }
      if (typeof body?.error === 'string') throw new Error(body.error)
    }
  }
  throw error
}

export async function fetchChapterPrice(chapterId: string, currency: string): Promise<WorkPrice | null> {
  if (!authClient) return null
  const { data, error } = await authClient.from('chapter_prices').select('amount,currency').eq('chapter_id', chapterId).eq('currency', currency).maybeSingle()
  if (error) await throwFunctionError(error)
  return data
}

export async function fetchWorkPrice(workId: string, currency: string, fallbackXof: number): Promise<WorkPrice | null> {
  if (!authClient) return currency === 'XOF' ? { amount: fallbackXof, currency: 'XOF' } : null
  const { data, error } = await authClient.from('work_prices').select('amount,currency').eq('work_id', workId).eq('currency', currency).maybeSingle()
  if (error) await throwFunctionError(error)
  if (data) return data
  return currency === 'XOF' ? { amount: fallbackXof, currency: 'XOF' } : null
}

export async function simulatePurchase(workId: string, currency: string): Promise<CheckoutResult> {
  if (!authClient) throw new Error('Le paiement nécessite Supabase.')
  const { data, error } = await authClient.functions.invoke('create-checkout', { body: { work_id: workId, currency } })
  if (error) await throwFunctionError(error)
  if (!data) throw new Error('Réponse de paiement invalide.')
  if (data.status === 'pending' && typeof data.checkout_url === 'string' && data.checkout_url.startsWith('https://')) {
    return data as CheckoutResult
  }
  if (data.status === 'paid') return data as CheckoutResult
  throw new Error('Réponse de paiement invalide.')
}

export async function simulatePreorder(workId: string, currency: string): Promise<SimulatedPreorder> {
  if (!authClient) throw new Error('La précommande simulée nécessite Supabase.')
  const { data, error } = await authClient.functions.invoke('create-preorder', { body: { work_id: workId, currency } })
  if (error) await throwFunctionError(error)
  if (!data || data.status !== 'paid' || typeof data.preorder_id !== 'string') throw new Error('Réponse de précommande simulée invalide.')
  return data as SimulatedPreorder
}

export async function simulateChapterPurchase(chapterId: string, currency: string): Promise<SimulatedPurchase> {
  if (!authClient) throw new Error('L’achat simulé nécessite Supabase.')
  const { data, error } = await authClient.functions.invoke('create-chapter-checkout', { body: { chapter_id: chapterId, currency } })
  if (error) await throwFunctionError(error)
  if (!data || data.status !== 'paid' || data.provider !== 'simulated') throw new Error('Réponse d’achat simulé invalide.')
  return data as SimulatedPurchase
}

export async function simulateBundlePurchase(bundleId: string): Promise<{ amount: number; currency: string; already_owned: boolean; simulation_notice: string; work_count: number }> {
  if (!authClient) throw new Error('Le paiement simulé nécessite Supabase.')
  const { data, error } = await authClient.functions.invoke('create-bundle-checkout', { body: { bundle_id: bundleId } })
  if (error) await throwFunctionError(error)
  if (!data || data.status !== 'paid' || data.provider !== 'simulated') throw new Error('Réponse de paiement du pack invalide.')
  return data
}
