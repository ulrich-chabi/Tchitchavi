import { authClient } from './auth'

export type WorkPrice = { amount: number; currency: string }
export type SimulatedPurchase = {
  amount: number
  currency: string
  status: 'paid'
  already_owned: boolean
  simulation_notice: string
}

export async function fetchWorkPrice(workId: string, currency: string, fallbackXof: number): Promise<WorkPrice | null> {
  if (!authClient) return currency === 'XOF' ? { amount: fallbackXof, currency: 'XOF' } : null
  const { data, error } = await authClient.from('work_prices').select('amount,currency').eq('work_id', workId).eq('currency', currency).maybeSingle()
  if (error) throw error
  if (data) return data
  return currency === 'XOF' ? { amount: fallbackXof, currency: 'XOF' } : null
}

export async function simulatePurchase(workId: string, currency: string): Promise<SimulatedPurchase> {
  if (!authClient) throw new Error('Le paiement simulé nécessite Supabase.')
  const { data, error } = await authClient.functions.invoke('create-checkout', { body: { work_id: workId, currency } })
  if (error) throw error
  if (!data || data.status !== 'paid' || data.provider !== 'simulated') throw new Error('Réponse de paiement simulé invalide.')
  return data as SimulatedPurchase
}
