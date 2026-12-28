// AUTO-REFUND (TAAFT reviewer feedback) — when a render FAILS after credits
// were debited, give them back automatically instead of routing the user to
// support. All refunds go through the refund_render_credits SQL function
// (SECURITY DEFINER, service_role-only), which claims the credit_debits row
// with a conditional UPDATE (WHERE refunded_at IS NULL ... RETURNING) — the
// same race-safe pattern as referral qualify — so a render can NEVER be
// refunded twice, no matter how many polls/tabs/crons race.
//
// Ledger key conventions (credit_debits.render_id):
//   <creatomate-id>        — main pipeline (compose/status, debit on SUCCESS)
//   animate-<falRequestId> — Animate feature (upfront debit)
//   legacy-<creatomate-id> — legacy /api/render path (upfront debit)
import { randomUUID } from 'node:crypto'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import { COMPOSE_CLAIM_EVENT } from '@/lib/composeClaim'
import { CINEMATIC_CLAIM_EVENT, releaseCinematicClaim } from '@/lib/cinematic/claim'
// KINEO-TRIAL-DOUBLECOUNT-2026-08-07 — ver o bloco do estorno em lib/reverseTrial.ts.
import { recordReverseTrialRefundForRender } from '@/lib/reverseTrial'
import { descontarDiferencaDevolvida } from '@/lib/credits/diferencaDevolvida2412'
import { loadVerifiedAvatarClaimForBillingReference } from '@/lib/avatar/reservation' // KINEO-AVATAR-ESTORNO-2010
import {
  ENHANCE_HOLD_MS,
  GENERIC_SWEEP_EXCLUDED_PATTERNS,
  SYNC_MEDIA_DELIVERY_WINDOW_MS,
  SYNC_MEDIA_PRODUCTS,
  enhanceHold,
  enhanceHoldAge,
  enhanceRefundDecision,
  enhanceVideoIdFromRenderId,
  hasDeliveryInWindow,
  isGenericSweepCandidate,
} from '@/lib/credits/sweepScope'

function adminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.warn('[refund] service-role env missing — refunds disabled')
    return null
  }
  return createAdminClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/**
 * Refund whatever was debited for this render (video OR avatar credits —
 * the ledger row's `kind` decides which balance gets the credits back).
 * Idempotent: returns the amount refunded, or 0 when there is no debit for
 * this render or it was already refunded. Never throws.
 */
export async function refundRenderCredits(renderId: string): Promise<number> {
  const id = (renderId ?? '').trim()
  if (!id) return 0
  const db = adminClient()
  if (!db) return 0
  try {
    const { data, error } = await db.rpc('refund_render_credits', { p_render: id })
    if (error) {
      console.error(`[refund] RPC error render=${id}:`, error.message)
      return 0
    }
    const amount = typeof data === 'number' ? data : 0
    if (amount > 0) {
      console.log(`[refund] auto-refunded ${amount} credits for render=${id}`)
      // KINEO-TRIAL-DOUBLECOUNT-2026-08-07 — o teto segue o dinheiro. O RPC só
      // devolve amount > 0 para o ÚNICO chamador que reivindicou a linha (UPDATE
      // condicional em refunded_at), então isto roda uma vez por estorno; e a
      // própria contabilidade é idempotente pela linha do ledger. Nunca lança e
      // NUNCA altera o valor devolvido: dinheiro de volta não pode falhar por
      // causa de contabilidade de trial.
      try {
        await recordReverseTrialRefundForRender(id)
      } catch (e) {
        console.error(`[refund] trial cap release non-fatal render=${id}:`, e instanceof Error ? e.message : String(e))
      }
      return amount - await descontarDiferencaDevolvida(db, id, amount) // KINEO-SOBRA-NO-ESTORNO-2412: sempre > 0, porque o preço entregue é > 0
    }
    return amount
  } catch (e) {
    console.error(`[refund] threw render=${id}:`, e instanceof Error ? e.message : String(e))
    return 0
  }
}

/**
 * Backstop sweep — roda de HORA EM HORA desde KINEO-CREDIT-STUCK-2026-08-08
 * (era 1×/dia; ver o cabeçalho de app/api/cron/refund-sweep/route.ts para o
 * porquê e o custo). Encontra `video` debits mais velhos que 2h que nunca
 * produziram uma linha em `videos` (a SUCCESS row always carries render_id —
 * the #357 hard guarantee) and refunds them.
 *
 * Excluded on purpose:
 *   animate-% — Animate clips never persist to `videos`, so "no videos row"
 *               is their NORMAL success state; sweeping them would refund
 *               successful clips. Their failures are refunded live by
 *               /api/avatar-status instead.
 *   legacy-%  — same reason: the legacy /api/render path never persists to
 *               `videos`. Its failures are refunded live by /api/render/[id].
 *   gesture-% — KINEO-GESTURE-2026-07-10: transparent gesture clips never
 *               persist to `videos` (the WebM IS the product, no compose).
 *               Their failures are refunded live by /api/gesture-clip-status.
 *   cinematic-% — cinematic birth jobs debit before authenticated Fal polling;
 *                 their final video uses a different Creatomate render id, so
 *                 the "no videos row keyed by render_id" test above would
 *                 refund every SUCCESSFUL cinematic render. They are swept by
 *                 sweepAbandonedCinematicDebits() below instead, which maps
 *                 the birth claim to its compose render id before deciding.
 *   avatar-% — avatar birth jobs also debit before authenticated Fal polling;
 *              their final compose uses another render id. Fal failures are
 *              refunded live by /api/avatar-status.
 *   KINEO-ESTORNO-INDEVIDO-2026-09-29 — a lista inteira (com adsv2%, clips-%,
 *   image-/imgedit-/audio-/upscale-/voice-clone-/scene-gen-/enhance%) mora em
 *   lib/credits/sweepScope.ts GENERIC_SWEEP_EXCLUDED_PATTERNS. Chave nova cuja
 *   entrega NÃO vira linha em `videos` = entra na lista NO MESMO commit.
 */
export async function sweepStuckRenderDebits(): Promise<{
  scanned: number
  refunded: number
  creditsReturned: number
}> {
  const result = { scanned: 0, refunded: 0, creditsReturned: 0 }
  const db = adminClient()
  if (!db) return result

  const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
  let query = db
    .from('credit_debits')
    .select('render_id, amount')
    .eq('kind', 'video')
    .is('refunded_at', null)
    .lt('created_at', cutoff)
  // KINEO-ESTORNO-INDEVIDO-2026-09-29 — a lista de exclusão mora em lib/credits/sweepScope.ts (lib pura,
  // guardada por scripts/test-estorno-indevido-2026-09-29.mjs), com o porquê de cada chave. Antes eram
  // .not() soltos aqui, e image-/imgedit-/audio-/upscale-/enhance-/enhance4k-/voice-clone-/scene-gen-
  // ficaram de fora: todo sucesso desses produtos (que não grava linha em `videos`) era estornado 2-3 h
  // depois. ATENÇÃO (herdado do KINEO-CLIPES-2026-09-29): 'clips-%' não casa com 'clip-%' — o Modo Clipe
  // do Studio (clip-<uuid>) grava linha em `videos` e CONTINUA nesta varredura.
  for (const pattern of GENERIC_SWEEP_EXCLUDED_PATTERNS) query = query.not('render_id', 'like', pattern)
  const { data: debits, error } = await query.order('created_at', { ascending: false }).limit(200)

  if (error) {
    console.error('[refund/sweep] debit query failed:', error.message)
    return result
  }
  // Segunda camada, MESMA lista: se um .not() se perder no builder, o JS ainda recusa a chave.
  const candidates = (debits ?? []).filter((d) => isGenericSweepCandidate(d.render_id as string))
  result.scanned = candidates.length
  if (candidates.length === 0) return result

  // A completed render ALWAYS has a videos row keyed by render_id (#357).
  const { data: vids, error: vidErr } = await db
    .from('videos')
    .select('render_id')
    .in('render_id', candidates.map((d) => d.render_id))
  if (vidErr) {
    // Fail CLOSED: if we can't confirm which renders completed, refund nothing.
    console.error('[refund/sweep] videos lookup failed — skipping sweep:', vidErr.message)
    return result
  }
  const completed = new Set((vids ?? []).map((v) => v.render_id as string))

  for (const d of candidates) {
    if (completed.has(d.render_id as string)) continue
    const amount = await refundRenderCredits(d.render_id as string)
    if (amount > 0) {
      result.refunded += 1
      result.creditsReturned += amount
    }
  }
  if (result.refunded > 0) {
    console.log(
      `[refund/sweep] refunded ${result.refunded} stuck render(s), ${result.creditsReturned} credits returned`
    )
  }
  return result
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-CREDIT-INTEGRITY-2026-08-05 — the cinematic hole.
//
// INCIDENTE (05/08, conta do fundador): dois renders cinematográficos (seedance
// 20cr + veo 90cr) foram DEBITADOS no submit, chegaram ao estágio `fal_polling`
// e nunca entregaram. Nenhuma linha em `videos`, nenhum refund, 110 créditos
// evaporados — e a tela ainda dizia "Credits are only charged on successful
// delivery".
//
// POR QUE ACONTECEU: os motores cinematográficos debitam ANTES de submeter ao
// fal (chave determinística `cinematic-<claimId>`), e o ÚNICO refund existente
// era AO VIVO — /api/generate-video-cinematic quando a submissão falha e
// /api/cinematic-clip-status quando TODOS os clipes falham. Os dois exigem que
// a aba do usuário continue fazendo polling. Aba fechada, rede caída, poll
// travado, fal parado em IN_PROGRESS para sempre = ninguém nunca chama o
// refund. E `sweepStuckRenderDebits()` excluía `cinematic-%` de propósito.
//
// O QUE ESTA VARREDURA FAZ: para cada débito `cinematic-%` não reembolsado e
// mais velho que o cutoff, decide "isto ENTREGOU?" pela mesma cadeia que o
// resto do sistema já usa como verdade:
//   credit_debits.render_id  →  events(cinematic_submission_claim,
//   metadata.resolution_reference = render_id)  →  session_id = generationId
//   →  events(compose_submission_claim, mesmo user + session_id)
//   →  metadata.render_id (id do Creatomate)  →  linha em `videos`
// Se existe linha em `videos`, ENTREGOU: não reembolsa, nunca.
// Se não existe claim de compose nenhum, o render provadamente nunca chegou a
// ser submetido para composição (o claim é escrito ANTES de qualquer POST ao
// provedor) → abandonado → reembolsa.
//
// FALHA FECHADA: qualquer erro de consulta pula a linha (roda de novo na hora
// seguinte — KINEO-CREDIT-STUCK-2026-08-08 tirou esta varredura do ritmo diário).
// Melhor devolver tarde do que devolver o que foi entregue.
//
// IDEMPOTÊNCIA: o dinheiro volta por refund_render_credits (UPDATE condicional
// WHERE refunded_at IS NULL ... RETURNING), então dois crons simultâneos, ou
// esta varredura correndo com o refund ao vivo, jamais reembolsam duas vezes —
// só uma das chamadas recebe amount > 0. O evento de auditoria e o release do
// claim só acontecem nessa chamada vencedora.
// ═══════════════════════════════════════════════════════════════════════════

// Um render cinematográfico realista (submissão + clipes no fal + compose)
// termina em minutos.
//
// KINEO-RENDER-FANTASMA-2026-08-14 — as 3h eram margem escolhida no escuro, e a
// margem tinha dono: quem pagava por ela era a pessoa com 20 dos 40 créditos do
// trial presos. Agora existe a medição. Sobre TODOS os débitos `cinematic-%`
// entregues em 30 dias (50 rendes, os três motores juntos, e este corte não
// filtra por valor — por isso a conta é feita no pior de todos, não só no de
// 20cr): 20cr → p95 7,4 min, máx 14,3 · 90cr → máx 8,9 · 150cr → máx 6,5.
// O pior caso da casa inteira é 14,3 min. 45 min continua sendo 3,1x isso, ou
// seja segue sem tocar em NADA que já tenha dado certo alguma vez — mas o cron
// roda de hora em hora (:30), então o estorno passa a cair entre 45 e 105 min
// em vez dos 185–230 min medidos nos 7 renders travados de 11–14/08.
// A regra de decisão não mudou: o sweep continua falhando FECHADO em qualquer
// ambiguidade (claim não `settled`, vídeo entregue, erro de leitura) — o que
// mudou é só quanto tempo o crédito da pessoa fica refém antes da pergunta.
// KINEO-STRANDED-RACE-2026-08-19 — 45min matava o finisher no berço: o
// teste do fundador (gen 0ad0b67c) foi ESTORNADO às 45min enquanto o cron
// finish-stranded-renders (15/15min) ainda esperava as 7 cenas Seedance
// ficarem prontas — dois robôs nossos disputando o mesmo render, e o do
// estorno ganhava sempre. 100min = janela folgada pro finisher compor
// (cenas prontas em 10-25min + compose 2-4min) e ainda MUITO abaixo do que
// um humano toleraria esperando crédito de volta.
const CINEMATIC_ABANDON_CUTOFF_MS = 100 * 60 * 1000

function metadataOf(row: { metadata?: unknown } | null): Record<string, unknown> {
  return row?.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
    ? row.metadata as Record<string, unknown>
    : {}
}

function textField(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

// ═══ KINEO-CREDITO-PRESO-2026-09-03 (sprint-assinaturas #5) ═════════════════
// A MESMA varredura, agora também chamável para UMA pessoa, ao vivo.
//
// MEDIDO EM PRODUÇÃO (30d, externos, `compose_refused` reason=
// 'credits_held_by_render'): 16 recusas, 10 pessoas, ZERO viraram filme em 24h,
// 8 das 10 nunca viram um filme da Kineo na vida. Os 16 débitos que seguravam o
// crédito foram TODOS estornados depois — o crédito voltava; a pessoa não.
// A rota de geração passa a chamar isto ANTES de recusar, para que o estorno
// aconteça no segundo do clique em vez de na varredura horária.
//
// `opts.userId` restringe APENAS a consulta de candidatos. Nada mais muda:
// mesmo `CINEMATIC_ABANDON_CUTOFF_MS`, mesma cadeia de prova de não-entrega,
// mesmo estorno idempotente, mesmo `releaseCinematicClaim`. Sem `opts`, o
// comportamento é byte-a-byte o do cron horário — que continua o dono do caso
// geral.
export async function sweepAbandonedCinematicDebits(opts?: { userId?: string; limit?: number }): Promise<{
  scanned: number
  delivered: number
  refunded: number
  creditsReturned: number
  // KINEO-RENDER-FANTASMA-2026-08-14 — claim de compose sem render_id: nem
  // entregue nem abandono provado. Contado à parte justamente para que ficar
  // preso aqui seja VISÍVEL na resposta do cron, e não vire um silêncio novo.
  ambiguous: number
}> {
  const result = { scanned: 0, delivered: 0, refunded: 0, creditsReturned: 0, ambiguous: 0 }
  const db = adminClient()
  if (!db) return result
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) return result

  const cutoff = new Date(Date.now() - CINEMATIC_ABANDON_CUTOFF_MS).toISOString()
  let debitQuery = db
    .from('credit_debits')
    // created_at entrou no select por causa do ÓRFÃO-PENDENTE (ver passo 1b):
    // é a única ponte possível entre um débito e um claim que morreu antes de
    // ganhar resolution_reference.
    .select('render_id, user_id, amount, created_at')
    .eq('kind', 'video')
    .is('refunded_at', null)
    .like('render_id', 'cinematic-%')
    .lt('created_at', cutoff)
  // KINEO-CREDITO-PRESO-2026-09-03 — o único desvio do caminho do cron, e ele é
  // um ESTREITAMENTO: menos candidatos, nunca outros. Sem `opts.userId` esta
  // linha não roda e a varredura continua vendo a base inteira.
  if (opts?.userId) debitQuery = debitQuery.eq('user_id', opts.userId)
  const { data: debits, error } = await debitQuery
    .order('created_at', { ascending: false })
    .limit(Math.min(Math.max(Math.trunc(Number(opts?.limit ?? 200)) || 200, 1), 200))

  if (error) {
    console.error('[refund/cinematic-sweep] debit query failed:', error.message)
    return result
  }
  const candidates = debits ?? []
  result.scanned = candidates.length
  if (candidates.length === 0) return result

  for (const debit of candidates) {
    const billingReference = textField(debit.render_id)
    const userId = textField(debit.user_id)
    if (!billingReference || !userId) continue

    // 1) The signed birth claim that owns this ledger key.
    const { data: birthRow, error: birthError } = await db
      .from('events')
      .select('user_id, session_id, metadata')
      .eq('name', CINEMATIC_CLAIM_EVENT)
      .eq('user_id', userId)
      .eq('metadata->>resolution_reference', billingReference)
      .maybeSingle()
    if (birthError) {
      console.warn(`[refund/cinematic-sweep] birth claim lookup failed ref=${billingReference}:`, birthError.message)
      continue
    }
    // ═══ KINEO-ORFAO-PENDENTE-2026-08-24 ════════════════════════════════════
    // 1b) Débito SEM claim de nascimento localizável. Durante três dias isto
    // foi lido como "sem dono verificável → falha fechado → pula", e o pulo
    // era eterno: `resolution_reference` — a chave usada na busca acima — SÓ É
    // ESCRITA QUANDO O CLAIM RESOLVE. Um claim que morre em `pending` (o
    // despacho caiu entre o débito e o POST no fal) nunca ganha a referência,
    // logo nunca é encontrado, logo nunca é estornado. Fail-closed virou
    // prisão perpétua: 7 clientes reais, 110 créditos, 21→24/08 — e a lista
    // era quase idêntica à coorte "gastou e não recebeu nada" do painel #295,
    // ou seja, este buraco vinha fabricando exatamente os clientes que o
    // fundador pediu para investigar.
    //
    // A regra do resgate, deliberadamente estreita para continuar fail-closed
    // em tudo que não seja ESTE caso:
    //   · o claim irmão é do MESMO usuário, nasceu a ≤60s do débito (medido:
    //     os 8 casos reais nasceram 1-2s antes do débito);
    //   · está em `pending` — nunca despachou, nunca resolveu;
    //   · não tem fal_request_ids (prova de que nenhum fornecedor foi pago);
    //   · e o débito já passou do cutoff geral (45min), então nenhum retry
    //     vivo ainda pode resolvê-lo.
    // Qualquer outra combinação continua caindo no `continue` de sempre.
    if (!birthRow) {
      const debitAt = textField((debit as { created_at?: unknown }).created_at)
      if (!debitAt) continue
      const t = new Date(debitAt).getTime()
      const { data: orphan, error: orphanError } = await db
        .from('events')
        .select('user_id, metadata')
        .eq('name', CINEMATIC_CLAIM_EVENT)
        .eq('user_id', userId)
        .eq('metadata->>status', 'pending')
        .gte('created_at', new Date(t - 60_000).toISOString())
        .lte('created_at', new Date(t + 60_000).toISOString())
        .limit(1)
        .maybeSingle()
      if (orphanError || !orphan) continue // ambíguo → fail closed de verdade
      const orphanMeta = metadataOf(orphan)
      if (textField(orphanMeta.fal_request_ids)) continue // chegou a despachar → não é órfão
      const amount = await refundRenderCredits(billingReference)
      if (amount <= 0) continue
      result.refunded += 1
      result.creditsReturned += amount
      await db.from('events').insert({
        user_id: userId,
        name: 'credits_refunded',
        path: '/api/cron/refund-sweep',
        metadata: {
          billing_reference: billingReference,
          amount,
          reason: 'pending_orphan_no_dispatch',
        },
      })
      continue
    }

    const birthMeta = metadataOf(birthRow)
    // Only a `settled` claim carries a live upfront debit. `released` already
    // resolved (refunded live); `pending`/`done` are handled by the birth route.
    if (textField(birthMeta.status) !== 'settled') continue
    const generationId = textField(birthRow.session_id)
    if (!generationId) continue

    // 2) Did this generation ever reach compose? The compose claim is written
    //    BEFORE any provider POST, so its absence proves non-delivery.
    const { data: composeRow, error: composeError } = await db
      .from('events')
      .select('metadata')
      .eq('name', COMPOSE_CLAIM_EVENT)
      .eq('user_id', userId)
      .eq('session_id', generationId)
      .limit(1)
      .maybeSingle()
    if (composeError) {
      console.warn(`[refund/cinematic-sweep] compose claim lookup failed gen=${generationId}:`, composeError.message)
      continue
    }

    // 3) A compose render id with a persisted `videos` row = DELIVERED. Hands off.
    const composeRenderId = textField(metadataOf(composeRow).render_id)
    if (composeRenderId) {
      const { data: video, error: videoError } = await db
        .from('videos')
        .select('render_id')
        .eq('user_id', userId)
        .eq('render_id', composeRenderId)
        .limit(1)
        .maybeSingle()
      if (videoError) {
        console.warn(`[refund/cinematic-sweep] videos lookup failed render=${composeRenderId}:`, videoError.message)
        continue // fail CLOSED — never refund a render we could not verify
      }
      if (video) {
        result.delivered += 1
        continue
      }
    } else if (composeRow) {
      // KINEO-RENDER-FANTASMA-2026-08-14 — buraco achado pela revisão adversarial
      // ao encurtar o corte de 3h para 45 min. O passo 2 diz que a AUSÊNCIA do
      // claim de compose prova não-entrega; o que estava escrito no código era
      // outra coisa. A linha do compose nasce com status 'pending' e SEM
      // render_id (é gravada ANTES do POST na Creatomate, justamente para provar
      // "chegou no compose") e só recebe o render_id no UPDATE de conclusão. Se
      // a invocação morre no meio, sobra uma linha pending sem render_id — e o
      // `if (composeRenderId)` acima pulava o teste de entrega inteiro, jogando
      // esse caso no mesmo balde de "nunca chegou no compose". São duas coisas
      // diferentes: uma é abandono provado, a outra é AMBIGUIDADE, e a regra
      // desta varredura é falhar FECHADO em ambiguidade, como ela já faz nos
      // três erros de leitura acima. Com o corte a 45 min esse caso passa a ser
      // alcançável muito mais cedo, então a guarda deixa de ser teórica.
      // O crédito não fica preso: o próximo ciclo reavalia de hora em hora, e
      // quando o claim resolver de um jeito ou de outro o caso sai daqui.
      console.warn(
        `[refund/cinematic-sweep] compose claim sem render_id (ambiguo, nao estornado) gen=${generationId} ref=${billingReference}`,
      )
      result.ambiguous += 1
      continue
    }

    // 4) Never delivered. Give the money back, then record the audit trail.
    const amount = await refundRenderCredits(billingReference)
    if (amount <= 0) continue
    result.refunded += 1
    result.creditsReturned += amount

    const { error: auditError } = await db.from('events').insert({
      user_id: userId,
      name: 'credits_refunded',
      path: '/api/cron/refund-sweep',
      session_id: generationId,
      metadata: {
        render_id: billingReference,
        amount,
        reason: 'cinematic_abandoned_no_delivery',
        quality: textField(birthMeta.quality) || null,
        engine: textField(birthMeta.engine) || null,
        refunded_at: new Date().toISOString(),
      },
    })
    if (auditError) {
      console.error(`[refund/cinematic-sweep] audit event failed ref=${billingReference}:`, auditError.message)
    }

    // Land the claim in its terminal `released` state so the birth route and
    // compose/status agree the debit is gone (and a replay cannot re-settle it).
    const released = await releaseCinematicClaim({
      db,
      secret,
      userId,
      generationId,
      reason: 'provider_abandoned_refunded',
      reference: billingReference,
    })
    if (!released.ok) {
      console.error(`[refund/cinematic-sweep] claim release failed gen=${generationId}:`, released.error)
    }
    console.log(`[refund/cinematic-sweep] refunded ${amount} credits ref=${billingReference}`)
  }

  if (result.refunded > 0) {
    console.log(
      `[refund/cinematic-sweep] refunded ${result.refunded} abandoned cinematic render(s), ` +
      `${result.creditsReturned} credits returned (${result.delivered} delivered, untouched)`
    )
  }
  return result
}

// ═══ KINEO-AVATAR-SWEEP-2026-08-28 — o buraco irmão finalmente fecha ═══════
//
// docs/GATES-ABERTOS.md:1932 avisava desde 05/08: "avatar-% tem EXATAMENTE o
// mesmo buraco (debita no submit, refund só ao vivo, excluído do sweep) —
// prioridade alta — é dinheiro do cliente". O Avatar debita 70-110 créditos
// ANTES do primeiro POST pago, e o único estorno era o vivo, dentro de
// /api/avatar-status — que só roda enquanto o cliente está com a aba aberta.
// Quem fechava a aba num avatar que falhou perdia o crédito PARA SEMPRE:
// `sweepStuckRenderDebits` exclui 'avatar-%' de propósito (linha ~119) e a
// varredura cinematográfica só olha 'cinematic-%'.
//
// Hoje (28/08) a tabela tem ZERO débitos avatar na história — o produto está
// invisível nos seletores — então esta varredura nasce protetiva, não
// corretiva. É exatamente a hora certa: fechar o alçapão ANTES do primeiro
// cliente cair nele, que é o contrário do que aconteceu com o cinematic
// (7 clientes presos em 21-24/08 até o ÓRFÃO-PENDENTE fechar).
//
// A regra, deliberadamente conservadora:
//   · débito 'avatar-%', sem estorno, mais velho que 6h (avatar leva minutos;
//     6h só caem os realmente abandonados — nenhum retry vivo alcança);
//   · SEM vídeo completed do mesmo dono entre o débito e agora. Avatar
//     entregue vira filme via /api/compose, que SEMPRE cria linha em
//     `videos`; existir vídeo na janela = provável entrega → PULA (nunca
//     estornar entrega de verdade — na dúvida, o caso fica `ambiguous` e
//     visível no log do cron, o mesmo contrato do sweep cinematográfico);
//   · claim assinado pelo id do ledger, sem entrega/settlement; o RPC devolve // KINEO-AVATAR-ESTORNO-2010
//     créditos e auditoria só ao vencedor, inclusive com sweeps concorrentes. // KINEO-AVATAR-ESTORNO-2010
export async function sweepAbandonedAvatarDebits(): Promise<{
  scanned: number
  refunded: number
  creditsReturned: number
  ambiguous: number
}> {
  const result = { scanned: 0, refunded: 0, creditsReturned: 0, ambiguous: 0 }
  const db = adminClient()
  if (!db) return result

  const cutoff = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
  const { data: debits, error } = await db
    .from('credit_debits')
    .select('render_id, user_id, amount, created_at')
    .eq('kind', 'video')
    .is('refunded_at', null)
    .like('render_id', 'avatar-%')
    .lt('created_at', cutoff)
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) {
    console.error('[refund/avatar-sweep] debit query failed:', error.message)
    return result
  }
  const candidates = debits ?? []
  result.scanned = candidates.length

  for (const debit of candidates) {
    const renderId = textField(debit.render_id)
    const userId = textField(debit.user_id)
    const debitAt = textField((debit as { created_at?: unknown }).created_at)
    if (!renderId || !userId || !debitAt) continue

    // Entrega provável? Um avatar que completou vira filme pelo compose e
    // deixa linha em `videos`. Nunca estornar por cima de entrega.
    const { data: delivered, error: vidErr } = await db
      .from('videos')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .gte('created_at', debitAt)
      .limit(1)
      .maybeSingle()
    if (vidErr) {
      result.ambiguous += 1
      continue
    }
    if (delivered) {
      result.ambiguous += 1
      continue
    }

    // render_id = avatar-<claimId>, NÃO o requestId do provedor. Sem claim verificável, nunca estornar. // KINEO-AVATAR-ESTORNO-2010
    const loaded = await loadVerifiedAvatarClaimForBillingReference({ db, secret: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '', userId, billingReference: renderId }) // KINEO-AVATAR-ESTORNO-2010
    if (!loaded.ok || !loaded.claim || loaded.claim.creditCost !== Number(debit.amount) || loaded.claim.status === 'settled' || loaded.claim.completedVideoUrl) { // KINEO-AVATAR-ESTORNO-2010
      result.ambiguous += 1 // KINEO-AVATAR-ESTORNO-2010
      continue // KINEO-AVATAR-ESTORNO-2010
    } // KINEO-AVATAR-ESTORNO-2010
    const claim = loaded.claim // KINEO-AVATAR-ESTORNO-2010
    const { data: reserved, error: reserveError } = await db.from('events').update({ metadata: { ...claim.metadata, abandoned_refund_claimed_at: claim.metadata.abandoned_refund_claimed_at ?? new Date().toISOString() } }).eq('id', claim.claimId).eq('user_id', userId).eq('name', 'avatar_submission_claim').eq('metadata->>authority', claim.authority).select('id').maybeSingle() // KINEO-AVATAR-ESTORNO-2010 — CAS partilhado com binding/completion; URL ou settlement concorrente muda a assinatura e vence o estorno
    if (reserveError || reserved?.id !== claim.claimId) { result.ambiguous += 1; continue } // KINEO-AVATAR-ESTORNO-2010 — marker persiste se o RPC falhar, permitindo retry sem entregar o MP4
    const credits = await refundRenderCredits(renderId) // KINEO-AVATAR-ESTORNO-2010
    if (credits > 0) { // KINEO-AVATAR-ESTORNO-2010
      result.refunded += 1
      result.creditsReturned += credits // KINEO-AVATAR-ESTORNO-2010
      await db.from('events').insert({
        user_id: userId,
        name: 'credits_refunded',
        path: '/api/cron/refund-sweep',
        metadata: { billing_reference: renderId, amount: credits, reason: 'abandoned_avatar' }, // KINEO-AVATAR-ESTORNO-2010
      })
    }
  }
  return result
}

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-ADS-V2-2026-09-28 — a rede de estorno do anúncio v2 (Studio Ads com foto real animada).
//
// POR QUE UMA VARREDURA PRÓPRIA: o anúncio v2 debita NO INÍCIO (chave 'adsv2-<order>-<generation>') e passa minutos
// na fal (Kling O3 ~2 min por plano) antes da montagem; a refação ('adsv2redo-<id>') idem. A varredura genérica acima
// estornaria todo pedido em andamento há mais de 2 h — por isso o prefixo 'adsv2%' está excluído lá — e quem decide
// aqui é a TABELA DO PEDIDO (ads_v2_orders.billing_ref = chave do débito), não a ausência de linha em videos.
//
// REGRAS (falha FECHADA — qualquer erro de leitura pula a linha e tenta na hora seguinte):
//   · pedido 'delivered' ou com linha em videos (render_id = chave) → ENTREGOU, nunca estorna;
//   · pedido 'failed'/'cancelled' (ou rascunho/planejado com débito órfão) → estorna (idempotente no RPC);
//   · pedido 'generating'/'assembling' iniciado há mais de 2 h → UPDATE condicional →failed; só o VENCEDOR estorna;
//   · débito sem pedido nenhum → não estorna (não há prova de nada) e aparece no log como ambíguo.
// ═══════════════════════════════════════════════════════════════════════════
const ADS_V2_ABANDON_CUTOFF_MS = 2 * 60 * 60 * 1000
// KINEO-VARREDURAS-ESTORNO-1411 [CEO 14/11 12:30, item 3] — a busca lia as 200 MAIS ANTIGAS com refunded_at nulo e sem limite inferior: débito ENTREGUE
// fica nulo para sempre e, passando de 200, o abandonado novo nunca era estornado.
// KINEO-VARREDURAS-SEGUIMENTO-1411 [revisor da CEO 14/11: (a) "tirar o ENTREGUE da busca pelo pedido em vez de cortar por 14 dias"; (b) "abandonado atrás
// de 2000 débitos pendurados nunca é alcançado"] — a busca agora PARTE DO PEDIDO: só os pedidos NÃO entregues (status diferente de delivered, sem vídeo)
// que têm referência de cobrança, das mais novas para as mais antigas, em páginas de 200 pela ÚLTIMA CHAVE (created_at e id), até 20 páginas por rodada;
// para cada página, os débitos adsv2 ainda não devolvidos daquelas referências. O entregue nunca é lido (não ocupa página), o abandonado de qualquer
// idade é alcançado (sem corte de 14 dias) e a decisão sobre cada débito é a MESMA de antes. Débito sem pedido nenhum (adsv2redo-…) segue sem estorno,
// como antes (não há prova); ele só não é mais contado como "ambíguo" porque a busca não passa por ele.
export const ADS_V2_SWEEP_PAGE = 200
export const ADS_V2_SWEEP_MAX_PAGES = 20
const ADS_V2_SWEEP_CHAVE = /^[0-9A-Za-z:._+\- ]{1,128}$/
const ADS_V2_DEBIT_REF_CHUNK = 100

type AdsV2OrderRow = { id: string; user_id: string; status: string; billing_ref: string; started_at: string | null; video_id: string | null; created_at: string }
// KINEO-ADSV2-SEM-PEDIDO-1411 [CEO 14/11, respostas (2) e (3) do seguimento das varreduras] — dois avisos no resultado, nenhum estorno novo:
//   · semPedido: débitos adsv2 (adsv2-/adsv2redo-) ainda não devolvidos, com mais de 2 h, SEM pedido em ads_v2_orders. A varredura parte do pedido e não os
//     vê; a contagem os mostra. Janela de 48 h (o cron é de hora em hora: cada um aparece em ~46 rodadas) e no máximo 500 linhas, para nunca crescer com
//     os entregues de sempre. Erro de leitura = null (não sabemos), nunca 0. Só conta: não estorna (sem pedido não há prova).
//   · truncado: a rodada leu as 20 páginas CHEIAS (4000 pedidos não entregues) e parou; o resto fica para a próxima. console.error para ver antes de
//     virar problema (CEO: "são 14 pedidos; 4000 está longe" — cursor guardado não agora).
export const ADS_V2_SEM_PEDIDO_JANELA_MS = 48 * 60 * 60 * 1000
export const ADS_V2_SEM_PEDIDO_MAX = 500
type AdsV2SweepResult = { scanned: number; refunded: number; creditsReturned: number; stalledFailed: number; ambiguous: number; truncado: boolean; semPedido: number | null }
async function contarDebitosAdsV2SemPedido(db: NonNullable<ReturnType<typeof adminClient>>, cutoff: string): Promise<number | null> {
  try {
    const desde = new Date(Date.now() - ADS_V2_SEM_PEDIDO_JANELA_MS).toISOString()
    const { data, error } = await db
      .from('credit_debits')
      .select('render_id')
      .eq('kind', 'video')
      .is('refunded_at', null)
      .like('render_id', 'adsv2%')
      .gte('created_at', desde)
      .lt('created_at', cutoff)
      .order('created_at', { ascending: false })
      .limit(ADS_V2_SEM_PEDIDO_MAX)
    if (error) return null
    const linhas = (data ?? []) as { render_id: string }[]
    if (linhas.length >= ADS_V2_SEM_PEDIDO_MAX) console.error(`[refund/ads-v2-sweep] semPedido: ${ADS_V2_SEM_PEDIDO_MAX} débitos na janela de 48 h — a contagem é parcial`)
    const refs = [...new Set(linhas.map((d) => String(d.render_id)))]
    const comPedido = new Set<string>()
    for (let i = 0; i < refs.length; i += ADS_V2_DEBIT_REF_CHUNK) {
      const { data: os, error: e } = await db.from('ads_v2_orders').select('billing_ref').in('billing_ref', refs.slice(i, i + ADS_V2_DEBIT_REF_CHUNK))
      if (e) return null
      for (const o of os ?? []) comPedido.add(String((o as { billing_ref: string }).billing_ref))
    }
    const n = refs.filter((r) => !comPedido.has(r)).length
    if (n > 0) console.error(`[refund/ads-v2-sweep] ${n} débito(s) do Anúncio v2 sem pedido nas últimas 48 h: a varredura não os estorna (sem prova)`)
    return n
  } catch {
    return null
  }
}

/** A rede do Anúncio v2 + os dois avisos (semPedido e truncado). */
export async function sweepAbandonedAdsV2Debits(): Promise<AdsV2SweepResult> {
  const r = await varrerPedidosAdsV2()
  const db = adminClient()
  const semPedido = db ? await contarDebitosAdsV2SemPedido(db, new Date(Date.now() - ADS_V2_ABANDON_CUTOFF_MS).toISOString()) : null
  return { ...r, semPedido }
}

async function varrerPedidosAdsV2(): Promise<Omit<AdsV2SweepResult, 'semPedido'>> { // KINEO-ADSV2-SEM-PEDIDO-1411 — era: export async function sweepAbandonedAdsV2Debits (o nome público agora soma a contagem)
  const result = { scanned: 0, refunded: 0, creditsReturned: 0, stalledFailed: 0, ambiguous: 0, truncado: false }
  const db = adminClient()
  if (!db) return result
  const cutoff = new Date(Date.now() - ADS_V2_ABANDON_CUTOFF_MS).toISOString()
  let cursor: { createdAt: string; id: string } | null = null
  for (let pagina = 0; pagina < ADS_V2_SWEEP_MAX_PAGES; pagina++) {
    let q = db
      .from('ads_v2_orders')
      .select('id, user_id, status, billing_ref, started_at, video_id, created_at')
      .neq('status', 'delivered')
      .is('video_id', null)
      .not('billing_ref', 'is', null)
    if (cursor) q = q.or(`created_at.lt."${cursor.createdAt}",and(created_at.eq."${cursor.createdAt}",id.lt."${cursor.id}")`)
    const { data: pedidos, error: ordersErr } = await q.order('created_at', { ascending: false }).order('id', { ascending: false }).limit(ADS_V2_SWEEP_PAGE)
    if (ordersErr) {
      // Tabela ainda não aplicada (42P01/PGRST205) ou leitura fora: não estorna nada.
      console.error('[refund/ads-v2-sweep] orders lookup failed — skipping:', ordersErr.message)
      return result
    }
    const orders = (pedidos ?? []) as AdsV2OrderRow[]
    if (orders.length === 0) return result
    const byRef = new Map<string, AdsV2OrderRow>()
    for (const o of orders) if (typeof o.billing_ref === 'string' && o.billing_ref.startsWith('adsv2')) byRef.set(o.billing_ref, o)
    const refs = [...byRef.keys()]
    const candidates: { render_id: string; user_id: string; amount: number }[] = []
    for (let i = 0; i < refs.length; i += ADS_V2_DEBIT_REF_CHUNK) {
      const { data: debits, error } = await db
        .from('credit_debits')
        .select('render_id, user_id, amount, created_at')
        .eq('kind', 'video')
        .is('refunded_at', null)
        .lt('created_at', cutoff)
        .in('render_id', refs.slice(i, i + ADS_V2_DEBIT_REF_CHUNK))
      if (error) {
        console.error('[refund/ads-v2-sweep] debit query failed:', error.message)
        return result
      }
      candidates.push(...((debits ?? []) as { render_id: string; user_id: string; amount: number }[]))
    }
    result.scanned += candidates.length
    const delivered = new Set<string>()
    if (candidates.length) {
      const { data: vids, error: vidErr } = await db.from('videos').select('render_id').in('render_id', candidates.map((d) => d.render_id))
      if (vidErr) {
        console.error('[refund/ads-v2-sweep] videos lookup failed — skipping:', vidErr.message)
        return result
      }
      for (const v of vids ?? []) delivered.add(v.render_id as string)
    }

    for (const d of candidates) {
      const order = byRef.get(d.render_id)
      if (!order || order.user_id !== d.user_id) { result.ambiguous += 1; continue }
      if (order.status === 'delivered' || order.video_id || delivered.has(d.render_id)) continue
      if (order.status === 'generating' || order.status === 'assembling') {
        const started = Date.parse(order.started_at ?? '')
        if (!Number.isFinite(started) || started > Date.now() - ADS_V2_ABANDON_CUTOFF_MS) continue
        const won = await db
          .from('ads_v2_orders')
          .update({ status: 'failed', failed_at: new Date().toISOString(), error: 'swept_stalled_2h' })
          .eq('id', order.id)
          .in('status', ['generating', 'assembling'])
          .is('video_id', null)
          .select('id')
          .maybeSingle()
        if (won.error || !won.data) continue
        result.stalledFailed += 1
      }
      const amount = await refundRenderCredits(d.render_id)
      if (amount > 0) {
        result.refunded += 1
        result.creditsReturned += amount
        await db.from('events').insert({
          user_id: d.user_id,
          name: 'credits_refunded',
          path: '/api/cron/refund-sweep',
          metadata: { billing_reference: d.render_id, order_id: order.id, amount, reason: 'abandoned_ads_v2' },
        })
      }
    }
    if (orders.length < ADS_V2_SWEEP_PAGE) return result
    const ultima = orders[orders.length - 1]
    if (!ADS_V2_SWEEP_CHAVE.test(String(ultima.created_at)) || !ADS_V2_SWEEP_CHAVE.test(String(ultima.id))) { console.error('[refund/ads-v2-sweep] cursor unreadable — stopping this run'); return result }
    cursor = { createdAt: String(ultima.created_at), id: String(ultima.id) }
  }
  // KINEO-ADSV2-SEM-PEDIDO-1411 — as 20 páginas vieram CHEIAS: pode haver pedido mais antigo que esta rodada não leu
  result.truncado = true
  console.error(`[refund/ads-v2-sweep] truncado: ${ADS_V2_SWEEP_MAX_PAGES} páginas cheias (${ADS_V2_SWEEP_MAX_PAGES * ADS_V2_SWEEP_PAGE} pedidos não entregues); o resto fica para a próxima rodada`)
  return result
}

// ═══ KINEO-ESTORNO-INDEVIDO-2026-09-29 — redes com a prova CERTA ═══════════════
// A varredura genérica acima julga "entregou" por linha em `videos`; imagem,
// áudio e enhance nunca gravam essa linha e eram estornados SEMPRE (medido em
// 29/09: 32 imagens, 22 áudios e 11 enhances ENTREGUES e devolvidos). Agora
// saem dela (lib/credits/sweepScope.ts) e cada um tem a sua rede, que só
// estorna quando a prova DO PRODUTO falta:
//   image-/imgedit-/audio- → linha em `images`/`audios` do mesmo dono até 3 min
//     depois do débito (rota síncrona de 60 s: a falha comum já estorna na hora;
//     aqui só sobra a requisição que morreu no meio);
//   enhance-/enhance4k-    → videos.enhanced_url do vídeo da chave, ou o vídeo
//     pronto no fornecedor, que lib/enhance/deliver.ts entrega na Library (LIMITES-2812).
// upscale-/voice-clone-/scene-gen- não gravam prova por débito: ficam só com o
// estorno da própria rota (que existe em todos os caminhos de falha).
// Todo estorno daqui grava `credits_refunded` com o motivo — rastro por pessoa.
// Janela de revisão: débitos entre 24 h e 2 h atrás (o cron roda de hora em hora,
// cada débito é julgado ~22 vezes; sem piso, todo sucesso seria relido para sempre).
// ═══════════════════════════════════════════════════════════════════════════
const PRODUCT_SWEEP_MIN_AGE_MS = 2 * 60 * 60 * 1000
const PRODUCT_SWEEP_MAX_AGE_MS = 24 * 60 * 60 * 1000
const ENHANCE_GIVE_UP_MS = 20 * 60 * 60 * 1000 // LIMITES-2812

type ProductDebit = { render_id: string; user_id: string; amount: number; created_at: string }

async function logProductRefund(db: SupabaseClient, d: ProductDebit, amount: number, reason: string, extra?: Record<string, unknown>) {
  const { error } = await db.from('events').insert({
    user_id: d.user_id,
    name: 'credits_refunded',
    path: '/api/cron/refund-sweep',
    metadata: { billing_reference: d.render_id, amount, reason, debited_at: d.created_at, ...(extra ?? {}) },
  })
  if (error) console.warn(`[refund/product-sweep] event insert failed ref=${d.render_id}:`, error.message)
}

export async function sweepAbandonedMediaDebits(): Promise<{
  scanned: number
  delivered: number
  refunded: number
  creditsReturned: number
}> {
  const result = { scanned: 0, delivered: 0, refunded: 0, creditsReturned: 0 }
  const db = adminClient()
  if (!db) return result
  const newest = new Date(Date.now() - PRODUCT_SWEEP_MIN_AGE_MS).toISOString()
  const oldest = new Date(Date.now() - PRODUCT_SWEEP_MAX_AGE_MS).toISOString()

  for (const product of SYNC_MEDIA_PRODUCTS) {
    const { data: debits, error } = await db
      .from('credit_debits')
      .select('render_id, user_id, amount, created_at')
      .eq('kind', 'video')
      .is('refunded_at', null)
      .like('render_id', product.pattern)
      .lt('created_at', newest)
      .gt('created_at', oldest)
      .order('created_at', { ascending: true })
      .limit(200)
    if (error) {
      console.error(`[refund/media-sweep] ${product.prefix} debit query failed:`, error.message)
      continue
    }
    const candidates = (debits ?? []) as ProductDebit[]
    result.scanned += candidates.length
    if (candidates.length === 0) continue

    // Uma leitura por produto: linhas dos donos na faixa [1º débito, último débito + janela].
    const users = Array.from(new Set(candidates.map((d) => d.user_id)))
    // min/max calculados (não candidates[0]/[n-1]): a faixa não pode depender da ordem que o banco devolveu.
    const times = candidates.map((d) => Date.parse(d.created_at)).filter((t) => Number.isFinite(t))
    if (times.length === 0) continue
    const from = new Date(Math.min(...times) - 5000).toISOString()
    const to = new Date(Math.max(...times) + SYNC_MEDIA_DELIVERY_WINDOW_MS).toISOString()
    const { data: rows, error: rowsErr } = await db
      .from(product.table)
      .select('user_id, created_at')
      .in('user_id', users)
      .gte('created_at', from)
      .lte('created_at', to)
      .limit(5000)
    if (rowsErr) {
      // Fail CLOSED: sem a prova lida, nada é estornado.
      console.error(`[refund/media-sweep] ${product.table} lookup failed — skipping ${product.prefix}:`, rowsErr.message)
      continue
    }
    const deliveries = (rows ?? []) as { user_id: string; created_at: string }[]
    if (deliveries.length >= 5000) {
      // Leitura possivelmente truncada = prova incompleta: não estorna nada deste produto nesta rodada.
      console.error(`[refund/media-sweep] ${product.table} lookup hit the 5000-row cap — skipping ${product.prefix}`)
      continue
    }
    for (const d of candidates) {
      if (hasDeliveryInWindow(d, deliveries)) { result.delivered += 1; continue }
      const amount = await refundRenderCredits(d.render_id)
      if (amount > 0) {
        result.refunded += 1
        result.creditsReturned += amount
        await logProductRefund(db, d, amount, 'abandoned_sync_media', { table: product.table })
      }
    }
  }
  if (result.refunded > 0) {
    console.log(`[refund/media-sweep] refunded ${result.refunded} abandoned media debit(s), ${result.creditsReturned} credits`)
  }
  return result
}

export async function sweepAbandonedEnhanceDebits(): Promise<{
  scanned: number
  delivered: number
  noVideoRow: number
  pending: number
  refunded: number
  creditsReturned: number
}> {
  const result = { scanned: 0, delivered: 0, noVideoRow: 0, pending: 0, refunded: 0, creditsReturned: 0 }
  const db = adminClient()
  if (!db) return result
  const newest = new Date(Date.now() - PRODUCT_SWEEP_MIN_AGE_MS).toISOString()
  const oldest = new Date(Date.now() - PRODUCT_SWEEP_MAX_AGE_MS).toISOString()
  const { data: debits, error } = await db
    .from('credit_debits')
    .select('render_id, user_id, amount, created_at')
    .eq('kind', 'video')
    .is('refunded_at', null)
    .like('render_id', 'enhance%')
    .lt('created_at', newest)
    .gt('created_at', oldest)
    .order('created_at', { ascending: true })
    .limit(200)
  if (error) {
    console.error('[refund/enhance-sweep] debit query failed:', error.message)
    return result
  }
  const candidates = ((debits ?? []) as ProductDebit[]).filter((d) => enhanceVideoIdFromRenderId(d.render_id))
  result.scanned = candidates.length
  if (candidates.length === 0) return result
  const ids = Array.from(new Set(candidates.map((d) => enhanceVideoIdFromRenderId(d.render_id) as string)))
  type EnhanceVideo = { id: string; user_id: string; enhanced_url: string | null; enhance_request_id?: string | null }
  const { data: vids, error: vidErr } = await db.from('videos').select('id, user_id, enhanced_url, enhance_request_id').in('id', ids)
  if (vidErr) {
    console.error('[refund/enhance-sweep] videos lookup failed — skipping:', vidErr.message)
    return result
  }
  const byId = new Map<string, EnhanceVideo>()
  for (const v of (vids ?? []) as EnhanceVideo[]) byId.set(String(v.id), v)

  for (const d of candidates) {
    const video = byId.get(enhanceVideoIdFromRenderId(d.render_id) as string)
    const decision = enhanceRefundDecision(video && video.user_id === d.user_id ? video : null)
    if (decision === 'delivered') { result.delivered += 1; continue }
    if (decision === 'no_video_row') { result.noVideoRow += 1; continue }
    // LIMITES-2812 — o pedido na linha do vídeo decide. Sendo preparado agora, ou pronto no fornecedor (deliverFinishedEnhances o entrega), segue
    // cobrado. Em andamento ou sem resposta do fornecedor, a próxima rodada pergunta de novo, até 20 h. O que é devolvido sai da linha: o próximo clique começa e cobra do zero.
    const mark = video?.enhance_request_id ?? null
    if (mark) {
      const held = enhanceHoldAge(mark)
      const late = Date.now() - Date.parse(d.created_at) > ENHANCE_GIVE_UP_MS // esta varredura olha 24 h para trás: antes de sair da vista, o que não foi entregue volta
      const waiting = held !== null
        ? held < ENHANCE_HOLD_MS
        : !late && (await (await import('@/lib/enhance/jobState')).enhanceJobState(mark)) !== 'over'
      if (waiting) { result.pending += 1; continue }
    }
    // Duas conferências antes de devolver, porque a aba da pessoa pode agir enquanto esta rodada anda. (1) A cobrança segue aberta? Um pedido novo só
    // começa depois que a anterior foi devolvida, então, se ela segue aberta, a marca lida acima é a dela. (2) A marca ainda é essa? Quem a troca fica
    // com o pedido: a aba que entregar depois disso não grava, e a que entregou antes já a tirou.
    const { data: open } = await db.from('credit_debits').select('render_id, refunded_at').eq('render_id', d.render_id).maybeSingle()
    if (!open || (open as { refunded_at: string | null }).refunded_at) continue
    const hold = enhanceHold(randomUUID())
    if (mark && video) {
      const { data: mine } = await db.from('videos').update({ enhance_request_id: hold }).eq('id', video.id).eq('enhance_request_id', mark).is('enhanced_url', null).select('id')
      if (!mine?.length) { result.pending += 1; continue }
    }
    const amount = await refundRenderCredits(d.render_id)
    if (amount > 0) {
      result.refunded += 1
      result.creditsReturned += amount
      await logProductRefund(db, d, amount, 'abandoned_enhance')
    }
    if (mark && video) await db.from('videos').update({ enhance_request_id: null }).eq('id', video.id).eq('enhance_request_id', hold)
  }
  if (result.refunded > 0) {
    console.log(`[refund/enhance-sweep] refunded ${result.refunded} undelivered enhance(s), ${result.creditsReturned} credits`)
  }
  return result
}
