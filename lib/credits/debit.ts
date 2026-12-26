// KINEO-REVERSE-TRIAL-P1-2026-08-06 — PONTO ÚNICO DE DÉBITO EM CÓDIGO.
//
// Até 06/08 o RPC `debit_video_credits` era chamado direto em 8 lugares
// (compose/status, cinematic, avatar, voice, scene, gesture, animate, render
// legado). O RPC continua sendo a autoridade atômica no banco — este wrapper
// NÃO muda uma vírgula do débito em si: mesmo RPC, mesmos parâmetros, mesmo
// formato de retorno ({ data: saldo novo | null, error }).
//
// O que ele acrescenta: TODO débito bem-sucedido passa por um único lugar, e é
// aqui que o hard cap do reverse trial (40 créditos, adendo A1 de 06/08) é
// contabilizado — atrás
// da flag KINEO_REVERSE_TRIAL_ENABLED (default OFF ⇒ comportamento idêntico
// ao rpc direto, byte a byte). Um débito novo no futuro DEVE usar este wrapper
// em vez do rpc cru; senão ele não soma no cap (a classe de bug que a revisão
// adversarial desta fase existe para pegar).

import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import { REVERSE_TRIAL_ENABLED, recordReverseTrialDebitForRender } from '@/lib/reverseTrial'

// KINEO-DEBITO-SO-SERVIDOR-0411 — todo débito passa pela variante _service, que
// só o service_role executa. O RPC de sessão ficava aberto a qualquer logado e
// gravava no ledger o custo que o cliente mandasse: custo 1.000.000 numa chave
// inventada virava 1.000.000 de créditos no estorno automático de 2 h depois, e
// custo 0 numa chave previsível (enhance-<videoId>) tornava grátis o débito real.
// O userId vem do chamador, sempre já autenticado (auth.getUser ou CRON_SECRET).
function serviceDebitClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export interface DebitResult {
  /** Saldo novo devolvido pelo RPC, ou null quando o RPC falhou/atipou. */
  data: number | null
  error: { message?: string; code?: string } | null
}

export async function debitVideoCredits(
  supabase: SupabaseClient,
  // KINEO-SERVICE-DEBIT-2026-08-25 — `service: true` = chamador é o finisher
  // (cron, client admin, SEM sessão): auth.uid() é nulo e o RPC de sessão
  // levanta 'not authenticated'. Medido: TODO resgate premium do cron desde
  // 19/08 falhou o débito e RECUSOU a entrega (~96 usuários,
  // PREMIUM-DEBIT-FAILED em loop). A variante _service recebe o usuário
  // explícito e só o service_role executa (grants na migration). Mesma
  // idempotência, mesmo custo autoritativo de render_jobs.
  args: { userId: string; renderId: string; cost: number; service?: boolean },
): Promise<DebitResult> {
  // KINEO-DEBITO-SO-SERVIDOR-0411 — chamador em modo serviço já tem client admin; o de sessão não serve mais para o RPC.
  const db = args.service ? supabase : serviceDebitClient()
  if (!db) {
    console.error('[credits/debit] service-role env missing — debit refused')
    return { data: null, error: { message: 'debit service unavailable' } }
  }
  const { data, error } = await db.rpc('debit_video_credits_service', {
    p_render: args.renderId,
    p_cost: args.cost,
    p_user: args.userId,
  })
  const balance = typeof data === 'number' ? data : null

  // Contabilidade do trial SÓ depois de débito confirmado (error nulo E saldo
  // numérico) e custo > 0. Nunca lança; nunca altera o resultado do débito.
  //
  // KINEO-TRIAL-DOUBLECOUNT-2026-08-07 — "sem erro" NÃO é sinônimo de "debitou".
  // O RPC é idempotente por render: no replay ele devolve o saldo atual e não
  // tira nada. A versão anterior somava o custo no teto do trial nesse no-op —
  // o 1º trial real morreu com 20 dos 40 créditos ainda no saldo porque a mesma
  // request cinematic chama o débito duas vezes (upfront + confirmação). Quem
  // decide agora se soma é o par (linha real em credit_debits, reserva única em
  // trial_debit_ledger), nunca a confiança no chamador. Ver o bloco em
  // lib/reverseTrial.ts.
  if (REVERSE_TRIAL_ENABLED && !error && balance !== null && args.cost > 0) {
    try {
      await recordReverseTrialDebitForRender({
        userId: args.userId,
        renderId: args.renderId,
        fallbackCost: args.cost,
      })
    } catch (e) {
      console.error('[credits/debit] trial cap accounting non-fatal:', e instanceof Error ? e.message : String(e))
    }
  }

  return { data: balance, error: error ?? null }
}

/** TEMPORADA-2612 — o episódio de uma temporada comprada é cobrado da reserva dele, nunca do saldo. Mesmo registro em credit_debits, mesma forma de resposta; o
 *  saldo devolvido é o da pessoa, que não mudou. O teste grátis não entra na conta: nada saiu dele. */
export async function debitarDaTemporada2612(args: { runId: string; userId: string; renderId: string; cost: number; generationId: string }): Promise<DebitResult> {
  const db = serviceDebitClient()
  if (!db) return { data: null, error: { message: 'debit service unavailable' } }
  const { data, error } = await db.rpc('season_charge_run_2612', { p_run: args.runId, p_user: args.userId, p_render: args.renderId, p_cost: args.cost, p_generation: args.generationId })
  return { data: typeof data === 'number' ? data : null, error: error ?? null }
}
