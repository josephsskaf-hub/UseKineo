import { takeGeneration } from '@/lib/freeRedo/take2'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  COMPOSE_CLAIM_EVENT,
  COMPOSE_CLAIM_PATH,
  composeClaimId,
  validComposeGenerationId,
  verifyComposeClaim,
} from '@/lib/composeClaim'
import {
  AVATAR_CLAIM_EVENT,
  AVATAR_CLAIM_PATH,
  avatarClaimId,
  validAvatarGenerationId,
  verifyAvatarClaim,
} from '@/lib/avatar/claim'
import { geracoesDaTemporada2612 } from '@/lib/temporada2612/reserva'
import {
  CINEMATIC_CLAIM_EVENT,
  verifyCinematicClaimRow,
} from '@/lib/cinematic/claim'

// Provider jobs normally settle in minutes. Two hours matches the existing
// avatar hold and fails closed for abandoned/ambiguous submissions without
// locking a buyer forever.
export const ACTIVE_COMPOSE_CREDIT_HOLD_TTL_MS = 2 * 60 * 60 * 1000

type HoldInspection =
  | { ok: true; totalHeld: number; currentSeen: boolean }
  | { ok: false; error: string }

/**
 * Sum every server-signed, unsettled provider hold for one user. Compose and
 * Avatar use separate claim types, but Avatar->Compose keeps the generation id;
 * grouping by that id prevents double-reserving the same 110-credit video.
 */
/** Tamanho do lote do .in() de credit_debits (URL do PostgREST tem teto; 100 refs ≈ 4,6 KB). */
export const PROVIDER_DEBIT_REF_CHUNK = 100

// KINEO-RESERVA-PAGINADA-1411 [CEO 14/11 12:02, P0] — a leitura dos claims era UMA consulta com .limit(1000) e recusava ao vir 1000 linhas: um teto de VIDA da conta
// (a do fundador chegou a 1000 em 14/11 e todo filme voltou 503 "Your credit reservation could not be verified"). Agora lê em páginas de 1000
// (a mesma ordem: created_at desc, id desc) até vir uma página vazia; a decisão sobre cada linha é a MESMA. Teto de segurança explícito: 20
// páginas com dados; ainda havendo linha depois delas, recusa como antes. Erro do banco em qualquer página recusa.
// KINEO-RESERVA-POR-CHAVE-1411 [revisor da CEO 14/11 12:16] — a página seguinte é pedida pela ÚLTIMA CHAVE LIDA (created_at e id menores que a última
// linha vista), não pela posição: um claim APAGADO entre as páginas (compose solta o pedido, avatar, unlock) fazia a linha 1001 subir para a 1000 e
// ninguém a lia (reserva de 300 sumia da soma). Pela chave, apagar ou gravar no meio da leitura não pula nem repete linha; por isso não há
// mais deduplicação. Só a página VAZIA encerra (servidor que devolve menos que 1000 por resposta não corta a leitura). Chave ilegível = recusa.
export const HOLD_SCAN_PAGE = 1000
export const HOLD_SCAN_MAX_PAGES = 20
/** A chave da página seguinte vai DENTRO do filtro do PostgREST: só data/hora e uuid (sem aspas, vírgula, parêntese nem espaço de sobra). */
export const HOLD_SCAN_CHAVE = /^[0-9A-Za-z:.+\- ]{1,64}$/

export async function inspectActiveComposeCreditHolds(args: {
  db: SupabaseClient
  secret: string
  userId: string
  currentClaimId: string
}): Promise<HoldInspection> {
  const activeSince = new Date(Date.now() - ACTIVE_COMPOSE_CREDIT_HOLD_TTL_MS).toISOString()
  const data: Array<Record<string, unknown>> = [] // KINEO-RESERVA-PAGINADA-1411 — era: uma consulta .limit(1000) que recusava ao vir 1000 linhas
  let cursor: { createdAt: string; id: string } | null = null // KINEO-RESERVA-POR-CHAVE-1411 — era: deslocamento pela posição (range)
  for (let pagina = 0; ; pagina++) {
    let consulta = args.db
      .from('events')
      .select('id,name,user_id,path,session_id,metadata,created_at')
      .in('name', [COMPOSE_CLAIM_EVENT, AVATAR_CLAIM_EVENT, CINEMATIC_CLAIM_EVENT])
      .eq('user_id', args.userId)
    if (cursor) consulta = consulta.or(`created_at.lt."${cursor.createdAt}",and(created_at.eq."${cursor.createdAt}",id.lt."${cursor.id}")`)
    const { data: lote, error } = await consulta
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(HOLD_SCAN_PAGE)
    if (error) return { ok: false, error: error.message }
    if (!lote || lote.length === 0) break
    if (pagina >= HOLD_SCAN_MAX_PAGES) return { ok: false, error: 'credit hold scan truncated; refusing provider submission' }
    const linhas = lote as Array<Record<string, unknown>>
    data.push(...linhas)
    const ultima = linhas[linhas.length - 1]
    const createdAt = typeof ultima.created_at === 'string' ? ultima.created_at : ''
    const id = typeof ultima.id === 'string' ? ultima.id : ''
    if (!HOLD_SCAN_CHAVE.test(createdAt) || !HOLD_SCAN_CHAVE.test(id)) return { ok: false, error: 'credit hold scan cursor unreadable; refusing provider submission' }
    cursor = { createdAt, id }
  }

  // Avatar and Cinematic claims begin as balance holds, then become real
  // upfront debits before the first paid provider POST. Once that ledger row
  // exists, counting the signed claim as a hold as well would reserve the same
  // credits twice. Only an exact, unrefunded credit_debits row for this user
  // can turn a verified hold into an already-spent debit.
  const candidateProviderDebitRefs = [...new Set((data ?? []).flatMap((raw) => {
    const row = raw as { name?: unknown; id?: unknown }
    if (
      (row.name !== AVATAR_CLAIM_EVENT && row.name !== CINEMATIC_CLAIM_EVENT) ||
      typeof row.id !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(row.id)
    ) return []
    return [`${row.name === AVATAR_CLAIM_EVENT ? 'avatar' : 'cinematic'}-${row.id}`]
  }))]
  const confirmedProviderDebits = new Map<string, { userId: string; amount: number }>()
  const refundedAvatarDebits = new Map<string, { userId: string; amount: number }>() // KINEO-AVATAR-ESTORNO-2010 — crédito devolvido não pode renascer como hold do claim abandonado
  if (candidateProviderDebitRefs.length > 0) {
    // KINEO-HOLD-EM-LOTES-2026-10-09 — conta com centenas de claims (a do fundador tem 517) fazia um único
    // .in('render_id', [...517]) virar uma URL de ~24 KB e o PostgREST respondia 400 "Bad Request": a rota
    // recusava TODO render da conta com "Your credit reservation could not be verified". Lotes de 100.
    const debitRows: Array<{ render_id?: unknown; user_id?: unknown; amount?: unknown; refunded_at?: unknown }> = []
    for (let i = 0; i < candidateProviderDebitRefs.length; i += PROVIDER_DEBIT_REF_CHUNK) {
      const { data: lote, error: debitError } = await args.db
        .from('credit_debits')
        .select('render_id,user_id,amount,refunded_at')
        .in('render_id', candidateProviderDebitRefs.slice(i, i + PROVIDER_DEBIT_REF_CHUNK))
      if (debitError) {
        return { ok: false, error: `provider debit verification failed: ${debitError.message}` }
      }
      debitRows.push(...(lote ?? []))
    }
    for (const row of debitRows) {
      const reference = typeof row.render_id === 'string' ? row.render_id : ''
      const userId = typeof row.user_id === 'string' ? row.user_id : ''
      const amount = typeof row.amount === 'number' ? row.amount : Number(row.amount)
      const refunded = typeof row.refunded_at === 'string' && Boolean(row.refunded_at)
      if (reference.startsWith('avatar-') && userId && Number.isFinite(amount) && amount > 0 && refunded) refundedAvatarDebits.set(reference, { userId, amount }) // KINEO-AVATAR-ESTORNO-2010 — somente ledger real confirmado
      if (reference && userId && Number.isFinite(amount) && amount > 0 && !refunded) {
        confirmedProviderDebits.set(reference, { userId, amount })
      }
    }
  }

  const costByGeneration = new Map<string, number>()
  let currentSeen = false
  for (const raw of data ?? []) {
    const row = raw as {
      id?: unknown
      name?: unknown
      user_id?: unknown
      path?: unknown
      session_id?: unknown
      metadata?: unknown
      created_at?: unknown
    }
    const metadata = row.metadata && typeof row.metadata === 'object'
      ? row.metadata as Record<string, unknown>
      : {}
    const claimId = typeof row.id === 'string' ? row.id : ''
    if (row.name === COMPOSE_CLAIM_EVENT) {
      if (metadata.credit_hold !== true) continue
      if (typeof metadata.credit_hold_settled_at === 'string' && metadata.credit_hold_settled_at) continue
      const status = metadata.status === 'done'
        ? 'done'
        : metadata.status === 'pending'
          ? 'pending'
          : null
      const createdAt = typeof row.created_at === 'string' ? row.created_at : ''
      if (status === 'pending' && (!createdAt || createdAt < activeSince)) continue
      const generationId = typeof row.session_id === 'string' ? row.session_id : ''
      const metadataGenerationId = typeof metadata.generation_id === 'string' ? metadata.generation_id : ''
      const quality = typeof metadata.quality === 'string' ? metadata.quality : ''
      const cost = typeof metadata.cost === 'number' && Number.isInteger(metadata.cost) ? metadata.cost : null
      const renderId = typeof metadata.render_id === 'string' ? metadata.render_id.trim() : ''
      const valid = Boolean(
        status && quality && cost !== null && cost > 0 && cost <= 1000 &&
        validComposeGenerationId(generationId) && metadataGenerationId === generationId &&
        claimId === composeClaimId(args.userId, generationId) &&
        row.user_id === args.userId && row.path === COMPOSE_CLAIM_PATH &&
        (status === 'pending' || Boolean(renderId)) &&
        verifyComposeClaim(args.secret, {
          claimId,
          userId: args.userId,
          generationId,
          status: status!,
          ...(renderId ? { renderId } : {}),
          quality,
          cost: cost!,
        }, metadata.authority),
      )
      if (!valid) {
        console.error('[compose-hold] ignored invalid compose hold:', claimId || 'missing-id')
        continue
      }
      const existingCost = costByGeneration.get(generationId)
      if (existingCost !== undefined && existingCost !== cost) {
        return { ok: false, error: `conflicting hold costs for generation ${generationId}` }
      }
      costByGeneration.set(generationId, cost as number)
      if (claimId === args.currentClaimId) currentSeen = true
      continue
    }

    if (row.name === AVATAR_CLAIM_EVENT) {
      const status = metadata.status === 'done'
        ? 'done'
        : metadata.status === 'pending'
          ? 'pending'
          : metadata.status === 'settled'
            ? 'settled'
            : null
      if (status === 'settled') continue
      const createdAt = typeof row.created_at === 'string' ? row.created_at : ''
      if (status === 'pending' && (!createdAt || createdAt < activeSince)) continue
      const generationId = typeof row.session_id === 'string' ? row.session_id : ''
      const fingerprint = typeof metadata.fingerprint === 'string' ? metadata.fingerprint : ''
      const responseHash = typeof metadata.response_hash === 'string' ? metadata.response_hash : ''
      const cost = typeof metadata.credit_cost === 'number' && Number.isInteger(metadata.credit_cost)
        ? metadata.credit_cost
        : null
      const valid = Boolean(
        status && fingerprint && cost !== null && cost > 0 && cost <= 1000 &&
        validAvatarGenerationId(generationId) && claimId === avatarClaimId(args.userId, generationId) &&
        row.user_id === args.userId && row.path === AVATAR_CLAIM_PATH &&
        (status === 'pending' || Boolean(responseHash)) &&
        verifyAvatarClaim(args.secret, {
          claimId,
          userId: args.userId,
          generationId,
          status: status as 'pending' | 'done',
          fingerprint,
          creditCost: cost!,
          ...(responseHash ? { responseHash } : {}),
        }, metadata.authority),
      )
      if (!valid) {
        console.error('[compose-hold] ignored invalid avatar hold:', claimId || 'missing-id')
        continue
      }
      const billingReference = `avatar-${claimId}`
      const returnedDebit = refundedAvatarDebits.get(billingReference) // KINEO-AVATAR-ESTORNO-2010
      if (metadata.abandoned_refund_claimed_at && returnedDebit?.userId === args.userId && returnedDebit.amount === cost) continue // KINEO-AVATAR-ESTORNO-2010 — claim já verificado + estorno exato: saldo livre, entrega revogada
      const confirmedDebit = confirmedProviderDebits.get(billingReference)
      if (
        confirmedDebit?.userId === args.userId &&
        confirmedDebit.amount === cost
      ) {
        if (claimId === args.currentClaimId) currentSeen = true
        continue
      }
      const existingCost = costByGeneration.get(generationId)
      if (existingCost !== undefined && existingCost !== cost) {
        return { ok: false, error: `conflicting hold costs for generation ${generationId}` }
      }
      costByGeneration.set(generationId, cost as number)
      if (claimId === args.currentClaimId) currentSeen = true
      continue
    }

    if (row.name === CINEMATIC_CLAIM_EVENT) {
      const generationId = typeof row.session_id === 'string' ? row.session_id : ''
      const verified = verifyCinematicClaimRow({
        row,
        secret: args.secret,
        userId: args.userId,
        generationId,
      })
      if (!verified.ok) {
        console.error('[compose-hold] ignored invalid cinematic hold:', claimId || 'missing-id')
        continue
      }
      if (verified.claim.status === 'settled' || verified.claim.status === 'released') continue
      const createdAt = typeof row.created_at === 'string' ? row.created_at : ''
      if (verified.claim.status === 'pending' && (!createdAt || createdAt < activeSince)) continue
      if (typeof takeGeneration === 'function' && takeGeneration(generationId)) {
        if (claimId === args.currentClaimId) currentSeen = true
        continue
      }
      const cost = verified.claim.creditCost
      const confirmedDebit = confirmedProviderDebits.get(`cinematic-${claimId}`)
      if (confirmedDebit?.userId === args.userId && confirmedDebit.amount === cost) {
        if (claimId === args.currentClaimId) currentSeen = true
        continue
      }
      const existingCost = costByGeneration.get(generationId)
      if (existingCost !== undefined && existingCost !== cost) {
        return { ok: false, error: `conflicting hold costs for generation ${generationId}` }
      }
      costByGeneration.set(generationId, cost)
      if (claimId === args.currentClaimId) currentSeen = true
    }
  }

  // TEMPORADA-2612 — entre a reserva e o débito, o episódio de uma temporada não prende crédito da pessoa: ele já está pago à parte.
  for (const g of await geracoesDaTemporada2612(args.db, args.userId, [...costByGeneration.keys()])) costByGeneration.delete(g)
  const totalHeld = [...costByGeneration.values()].reduce((sum, cost) => sum + cost, 0)
  return { ok: true, totalHeld, currentSeen }
}

/** Mark a completed/failed provider job's hold as released without deleting the
 * deterministic claim needed for replay and render-intent recovery. */
export async function settleComposeCreditHoldForRender(args: {
  userId: string
  renderId: string
  reason: 'debited' | 'provider_failed'
}): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !secret || !args.renderId) return false
  const db = createAdminClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: claim, error } = await db
    .from('events')
    .select('id,name,user_id,path,session_id,metadata')
    .eq('name', COMPOSE_CLAIM_EVENT)
    .eq('user_id', args.userId)
    .contains('metadata', { status: 'done', render_id: args.renderId, credit_hold: true })
    .limit(1)
    .maybeSingle()
  if (error) {
    console.error('[compose-hold] settlement lookup failed:', error.message)
    return false
  }
  if (!claim) return true

  const metadata = claim.metadata && typeof claim.metadata === 'object'
    ? claim.metadata as Record<string, unknown>
    : {}
  if (typeof metadata.credit_hold_settled_at === 'string' && metadata.credit_hold_settled_at) return true
  const generationId = typeof claim.session_id === 'string' ? claim.session_id : ''
  const quality = typeof metadata.quality === 'string' ? metadata.quality : ''
  const cost = typeof metadata.cost === 'number' && Number.isInteger(metadata.cost) ? metadata.cost : null
  const claimId = typeof claim.id === 'string' ? claim.id : ''
  if (
    !validComposeGenerationId(generationId) || !quality || cost === null || cost <= 0 ||
    claimId !== composeClaimId(args.userId, generationId) ||
    claim.name !== COMPOSE_CLAIM_EVENT || claim.user_id !== args.userId ||
    claim.path !== COMPOSE_CLAIM_PATH || metadata.generation_id !== generationId ||
    !verifyComposeClaim(secret, {
      claimId,
      userId: args.userId,
      generationId,
      status: 'done',
      renderId: args.renderId,
      quality,
      cost,
    }, metadata.authority)
  ) {
    console.error('[compose-hold] rejected invalid settlement claim:', claimId || args.renderId)
    return false
  }

  const settledMetadata = {
    ...metadata,
    credit_hold_settled_at: new Date().toISOString(),
    credit_hold_settlement_reason: args.reason,
  }
  const { data: updated, error: updateError } = await db
    .from('events')
    .update({ metadata: settledMetadata })
    .eq('id', claimId)
    .eq('user_id', args.userId)
    .eq('name', COMPOSE_CLAIM_EVENT)
    .select('id')
    .maybeSingle()
  if (updateError || updated?.id !== claimId) {
    console.error('[compose-hold] settlement update failed:', updateError?.message ?? 'claim missing')
    return false
  }
  return true
}

/** A failed free Fast provider job must not consume one of the advertised
 * 3 previews/24h. Delete only the signed, zero-cost completed claim tied to
 * this terminal render; successful free claims remain as quota receipts. */
export async function releaseFailedFreeFastClaim(args: {
  userId: string
  renderId: string
}): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !secret || !args.renderId) return false
  const db = createAdminClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data: claim, error } = await db
    .from('events')
    .select('id,name,user_id,path,session_id,metadata')
    .eq('name', COMPOSE_CLAIM_EVENT)
    .eq('user_id', args.userId)
    .contains('metadata', {
      status: 'done',
      render_id: args.renderId,
      quality: 'fast',
      cost: 0,
      credit_hold: false,
    })
    .limit(1)
    .maybeSingle()
  if (error) {
    console.error('[compose-hold] free Fast release lookup failed:', error.message)
    return false
  }
  if (!claim) return true
  const metadata = claim.metadata && typeof claim.metadata === 'object'
    ? claim.metadata as Record<string, unknown>
    : {}
  const generationId = typeof claim.session_id === 'string' ? claim.session_id : ''
  const claimId = typeof claim.id === 'string' ? claim.id : ''
  if (
    !validComposeGenerationId(generationId) ||
    claimId !== composeClaimId(args.userId, generationId) ||
    claim.name !== COMPOSE_CLAIM_EVENT || claim.user_id !== args.userId ||
    claim.path !== COMPOSE_CLAIM_PATH || metadata.generation_id !== generationId ||
    !verifyComposeClaim(secret, {
      claimId,
      userId: args.userId,
      generationId,
      status: 'done',
      renderId: args.renderId,
      quality: 'fast',
      cost: 0,
    }, metadata.authority)
  ) {
    console.error('[compose-hold] rejected invalid free Fast release claim:', claimId || args.renderId)
    return false
  }
  const { data: deleted, error: deleteError } = await db
    .from('events')
    .delete()
    .eq('id', claimId)
    .eq('user_id', args.userId)
    .eq('name', COMPOSE_CLAIM_EVENT)
    .select('id')
    .maybeSingle()
  if (deleteError || deleted?.id !== claimId) {
    console.error('[compose-hold] free Fast release failed:', deleteError?.message ?? 'claim missing')
    return false
  }
  return true
}
