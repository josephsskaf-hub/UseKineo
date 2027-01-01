import type { SupabaseClient } from '@supabase/supabase-js'
import { composeClaimId, COMPOSE_CLAIM_EVENT, COMPOSE_CLAIM_PATH, verifyComposeClaim } from '@/lib/composeClaim'
import { idDaVez, tomarVezDoCron } from '@/lib/cronLease'
import { clientStillAlive } from '@/lib/strandedRescue'
import { cinematicClaimId, CINEMATIC_CLAIM_EVENT, verifyCinematicClaimRow, type CinematicClaim } from './claim'
import { habilitado3112, TERMINA_SEM_A_ABA_3112 } from './terminaSemAba3112'

export const PRESENCA = 'aba_filme_3112'
type Quem = 'aviso_fal' | 'aviso_creatomate' | 'aba_escondida' | 'robo'
export type Aviso = { quem: Quem; pedido?: string }
export type Alvo = Pessoa & {
  quem: Quem; render?: string; recibo?: string; linha: Linha; perfil: Perfil
  terminal?: boolean; consultado?: boolean
}
export const alvos3112 = new WeakMap<Request, Alvo>() // só a chamada local pode selecionar um filme
type Pessoa = { userId: string; generationId: string }
export const presencaId = (p: Pessoa) => idDaVez(PRESENCA + ':' + p.userId + ':' + p.generationId)

export async function marcarAba(db: SupabaseClient, p: Pessoa, escondida: boolean) {
  const { error } = await db.from('events').upsert({
    id: presencaId(p), name: PRESENCA, user_id: p.userId, session_id: p.generationId,
    path: '/api/fim-sem-aba', created_at: new Date().toISOString(), metadata: { escondida },
  })
  return !error
}

export async function presenca(db: SupabaseClient, p: Pessoa) {
  const { data, error } = await db.from('events').select('metadata,created_at')
    .eq('id', presencaId(p)).eq('name', PRESENCA).eq('user_id', p.userId).maybeSingle()
  if (error) return 'erro'
  if (!data) return 'ausente'
  if (data.metadata?.escondida === true) return 'escondida'
  return clientStillAlive(Date.parse(data.created_at), Date.now()) ? 'visivel' : 'ausente'
}

export async function podeSeguir(db: SupabaseClient, p: Pessoa) {
  const aba = await presenca(db, p)
  if (aba === 'escondida') return true
  if (aba !== 'ausente') return false
  const r = await db.from('events').select('created_at').eq('name', 'cinematic_client_poll')
    .eq('user_id', p.userId).eq('session_id', p.generationId).order('created_at', { ascending: false }).limit(1).maybeSingle()
  return !r.error && !clientStillAlive(Date.parse(r.data?.created_at), Date.now())
}

export function pedidoAtual(claim: CinematicClaim, pedido: string) {
  const trial = claim.response?.kling4_trial as { motor_2912?: {
    rascunho_0101?: { pedido?: string; revisao?: { pedido?: string; ampliacao?: string } }; kling?: string; segundaChance?: { estado?: string; id?: string }
  } } | undefined
  const motor = trial?.motor_2912
  const revisao = motor?.rascunho_0101?.revisao
  return revisao?.pedido === pedido || revisao?.ampliacao === pedido || motor?.rascunho_0101?.pedido === pedido || claim.falRequestIds.includes(pedido) || motor?.kling === pedido ||
    (motor?.segundaChance?.estado === 'aceito' && motor.segundaChance.id === pedido)
}

export async function registrarFim(db: SupabaseClient, p: Pessoa, quem: Quem | 'robo', etapa: string, md: Record<string, unknown>) {
  type Motor = { submitted_at?: string }
  const r = md.response as { kling4_trial?: Motor; kling4_paid?: Motor } | undefined
  const envio = Date.parse(r?.kling4_trial?.submitted_at || r?.kling4_paid?.submitted_at || String(md.completed_at))
  if (!Number.isFinite(envio)) return
  try {
    await db.from('events').insert({ name: 'fim_sem_aba_3112', user_id: p.userId, session_id: p.generationId,
      path: quem === 'robo' ? '/api/cron/finish-stranded-renders' : '/api/fim-sem-aba',
      metadata: { quem, etapa, segundos_desde_o_envio: Math.max(0, Math.floor((Date.now() - envio) / 1000)) } })
  } catch { /* medição não bloqueia entrega */ }
}

// Agrupa os identificadores determinísticos na mesma leitura. A URL não contém
// usuário, e o vínculo dos dois registros é revalidado com a identidade assinada.
export type Origem = Pessoa | { claim: string; montagem: string }
type Linha = { id: string; user_id: string; session_id: string; name: string; path: string; created_at: string; metadata: Record<string, unknown> }
type Perfil = { email: string | null; email_opted_out: boolean | null; has_paid: boolean | null; plan: string | null; video_credits: number | null }

export async function acordar3112(db: SupabaseClient, secret: string, origem: Origem, sinal: Aviso,
  executar: (alvo: Alvo) => Promise<unknown>) {
  if (TERMINA_SEM_A_ABA_3112 === 'off') return
  const { claim: id, montagem } = 'claim' in origem ? origem : {
    claim: cinematicClaimId(origem.userId, origem.generationId),
    montagem: composeClaimId(origem.userId, origem.generationId),
  }
  const recibo = sinal.pedido ? idDaVez(['fim3112', id, sinal.quem, sinal.pedido].join(':')) : undefined
  const ids = recibo ? [id, montagem, recibo] : [id, montagem]
  if ('userId' in origem) ids.push(presencaId(origem))
  const lote = await db.from('events').select('id,name,user_id,path,session_id,metadata,created_at').in('id', ids)
  if (lote.error || !lote.data || (recibo && lote.data.some(r => r.id === recibo))) return
  const linha: Linha | undefined = lote.data.find(r => r.id === id)
  if (!linha) return
  const p = { userId: linha.user_id, generationId: linha.session_id }
  const { userId, generationId } = p
  const lido = verifyCinematicClaimRow({ row: linha, secret, ...p })
  if (!lido.ok || lido.claim.status !== 'settled' || montagem !== composeClaimId(userId, generationId)) return
  const claim = lido.claim
  const compose = lote.data.find(r => r.id === montagem)
  const md = compose?.metadata
  const render = typeof md?.render_id === 'string' ? md.render_id : undefined
  if (!render && sinal.quem === 'aviso_fal' && (!sinal.pedido || !pedidoAtual(claim, sinal.pedido))) return
  if (sinal.quem === 'robo' && (render || !claim.authorizedCompletedUrls[0])) return
  if (!render && sinal.quem === 'aviso_creatomate') return
  if (render) {
    if (compose?.name !== COMPOSE_CLAIM_EVENT || compose.path !== COMPOSE_CLAIM_PATH ||
        compose.user_id !== userId || compose.session_id !== generationId || md.generation_id !== generationId ||
        md.status !== 'done' || md.quality !== claim.quality || !Number.isInteger(md.cost) || md.cost < 0 ||
        !verifyComposeClaim(secret, { ...p, claimId: montagem, status: 'done', renderId: render,
          quality: md.quality, cost: md.cost }, md.authority)) return
    // Uma cena da montagem original já foi consumida. O conserto tem outros pedidos.
    if (sinal.quem === 'aviso_fal' && sinal.pedido && pedidoAtual(claim, sinal.pedido)) return
    if (sinal.quem === 'aviso_fal' || (sinal.quem === 'aviso_creatomate' && sinal.pedido !== render)) {
      if (claim.response?.duration !== 15 || !sinal.pedido) return
      const { reciboDoConserto3112 } = await import('@/lib/free15GateServer')
      if (!await reciboDoConserto3112({ db, secret, userId, renderId: render }, sinal.quem === 'aviso_fal', sinal.pedido)) return
    }
    const salvo = await db.from('videos').select('status').eq('user_id', userId).eq('render_id', render).maybeSingle()
    if (salvo.error || salvo.data?.status === 'completed') return
  }
  if (sinal.quem === 'aba_escondida') {
    const aba = lote.data.find(r => r.id === presencaId(p))
    if (aba?.name !== PRESENCA || aba.user_id !== userId || aba.metadata?.escondida !== true) return
  } else if (!await podeSeguir(db, p)) return
  const perfil = await db.from('profiles').select('email, email_opted_out, has_paid, plan, video_credits')
    .eq('id', userId).maybeSingle()
  if (perfil.error || !perfil.data || !habilitado3112(perfil.data.email)) return
  if (claim.creditCost > 0) {
    const debit = await db.from('credit_debits').select('refunded_at').eq('render_id', claim.resolutionReference).maybeSingle()
    if (debit.error || !debit.data || debit.data.refunded_at) return
  }

  // A própria trava tenta no máximo duas inserções (a segunda só se a anterior
  // expirou ou foi liberada). Uma rodada lê todos os blocos, mesmo com avisos simultâneos.
  const vez = await tomarVezDoCron(db, 'fim3112:' + userId + ':' + generationId, 315000)
  if (!vez.ok) return
  try {
    if (!render && sinal.quem === 'aviso_fal' && claim.falRequestIds.length > 1) {
      await new Promise(resolve => setTimeout(resolve, 150))
    }
    const alvo: Alvo = { ...p, quem: sinal.quem, render, recibo, linha, perfil: perfil.data }
    await executar(alvo)
    if (recibo && (render ? alvo.terminal : alvo.consultado)) {
      await db.from('events').insert({
        id: recibo, name: 'recibo_fim_3112', session_id: generationId, user_id: userId,
        path: '/api/fim-sem-aba', metadata: { quem: sinal.quem },
      })
    }
  } finally { await vez.liberar() }
}

/** Só acrescenta pedidos jovens com sinal explícito. Preserva a janela e o limite do lote anterior. */
export async function jovensEscondidos(db: SupabaseClient, corte: string) {
  if (TERMINA_SEM_A_ABA_3112 === 'off') return []
  // A aba pode sair durante o preparo da fala, antes do registro do pedido.
  // Amplia só a busca do sinal. O corte de idade do pedido continua o mesmo.
  const inicioDosSinais = new Date(Date.parse(corte) - 60000).toISOString()
  const { data } = await db.from('events').select('id,user_id,session_id')
    .eq('name', PRESENCA).gte('created_at', inicioDosSinais).eq('metadata->>escondida', 'true').limit(200)
  const ids = (data ?? []).filter(r => r.id === presencaId({ userId: r.user_id, generationId: r.session_id }))
    .map(r => cinematicClaimId(r.user_id, r.session_id))
  if (!ids.length) return []
  const jovens = await db.from('events').select('user_id, session_id, created_at, metadata')
    .eq('name', CINEMATIC_CLAIM_EVENT).in('id', ids).gt('created_at', corte)
  return jovens.data ?? []
}

// Uma leitura por lote, inclusive para reconhecer uma volta antes do primeiro poll.
export async function abasDoLote(db: SupabaseClient, pedidos: { user_id: string; session_id: string }[]) {
  const abas = new Map<string, boolean>()
  if (TERMINA_SEM_A_ABA_3112 === 'off' || !pedidos.length) return abas
  const ids = pedidos.map(p => presencaId({ userId: p.user_id, generationId: p.session_id }))
  const { data } = await db.from('events').select('id,metadata,created_at').eq('name', PRESENCA).in('id', ids)
  for (const m of data ?? []) {
    if (m.metadata?.escondida === true) abas.set(m.id, true)
    else if (clientStillAlive(Date.parse(m.created_at), Date.now())) abas.set(m.id, false)
  }
  return abas
}
