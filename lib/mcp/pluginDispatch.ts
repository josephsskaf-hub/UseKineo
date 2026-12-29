// PLUGIN_FILMA_2912 — só uma restrição adicional. A assinatura nunca concede
// acesso, define preço ou substitui a sessão da pessoa e a conta feita pela rota.
import { createHmac, timingSafeEqual } from 'node:crypto'

export const PLUGIN_QUOTE_HEADER = 'x-kineo-plugin-quote'

export function pluginQuoteProof(userId: string, generationId: string, duration: number, credits: number): string | null {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret || !userId || !generationId || !Number.isSafeInteger(duration) || duration <= 0 ||
    !Number.isSafeInteger(credits) || credits < 0) return null
  return createHmac('sha256', secret)
    .update(JSON.stringify(['kineo/chatgpt/quote/v1', userId, generationId, duration, credits]))
    .digest('hex')
}

export function matchesPluginQuote(proof: string, userId: string, generationId: string, duration: number, credits: number): boolean {
  if (!/^[a-f0-9]{64}$/.test(proof)) return false
  const expected = pluginQuoteProof(userId, generationId, duration, credits)
  return !!expected && timingSafeEqual(Buffer.from(proof, 'hex'), Buffer.from(expected, 'hex'))
}
