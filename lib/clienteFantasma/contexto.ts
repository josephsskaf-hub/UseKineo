import type { NextRequest } from 'next/server'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import type { Orcamento } from './modelo'
import { EMAIL_DO_ENSAIO_2412 } from '@/lib/cinematic/desenhoFalado2412'
import { freeWeeklyFilmCredits } from '@/lib/freeWeeklyFilm'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701'

// Capacidade local. Nem cookie, nem cabeçalho, nem JSON conseguem criar uma entrada.
// Cada POST recebe um objeto novo. Nenhuma troca global de cliente ou identidade.
type Contexto = { pessoa: User; banco: SupabaseClient; modelo: ReturnType<Orcamento['porCaso']> }
const internos = new WeakMap<NextRequest, Contexto>()
export const fantasma = (req: NextRequest) => internos.get(req)
// Cabeçalhos de clientes não mudam a resposta normal. Se o cron perder
// a referência interna, impedir que a chamada caia no fluxo de cobrança.
export function recusarEnsaio(req: NextRequest) {
  const ctx = fantasma(req)
  const marcado = req.headers?.get?.('x-kineo-fantasma') === '1'
  if (!ctx && !marcado) return false
  const autorizado = !!process.env.CRON_SECRET && req.headers.get('authorization') === 'Bearer ' + process.env.CRON_SECRET
  if (!ctx) return autorizado
  return !autorizado || !marcado || req.headers.get('x-kineo-service-user') !== ctx.pessoa.id
}
export function interno(req: NextRequest, ctx: Contexto) {
  internos.set(req, ctx)
  return req
}

// Só o cenário varia. A identidade vem do Auth, nunca dos parâmetros do GET.
// Projeta as leituras de uma conta nova. Não há método de escrita nem RPC.
export function perfil(pessoa: User, gratis: boolean, regra: RegraDoCredito): SupabaseClient {
  const dados = { plan: gratis ? 'free' : 'pro', has_paid: !gratis, video_credits: gratis ? freeWeeklyFilmCredits(regra) : 500,
    trial_status: gratis ? 'expired' : null, created_at: new Date().toISOString() }
  return {
    auth: { getUser: async () => ({ data: { user: { ...pessoa, email: EMAIL_DO_ENSAIO_2412 } } }) },
    from(tabela: string) {
      if (!['profiles','videos','credit_debits','events','generation_claims'].includes(tabela)) throw Error('leitura')
      const linha = async () => ({ data: tabela === 'profiles' ? dados : null, error: null })
      const q = { select: () => q, eq: () => q, neq: () => q, like: () => q, is: () => q, gte: () => q,
        order: () => q, limit: () => q, in: () => q, maybeSingle: linha, single: linha,
        then: (ok: (v: unknown) => unknown) => ok({ count: 0, data: [], error: null }) }
      return q
    },
  } as unknown as SupabaseClient
}
