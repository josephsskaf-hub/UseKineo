// KINEO-NOVA-TENTATIVA-GRATIS-1412 — o lado de servidor da nova tentativa do filme grátis (regras em lib/kling4GratisNovaTentativa1412.ts).
// Lê, com a chave de serviço: as reservas desta conta no razão do grátis (kling4_trial_films) nas últimas 24 h, o estorno do débito de cada
// uma (credit_debits) e as reservas de OUTRAS contas no mesmo aparelho (trial_signup_fingerprints). Grava UM evento de servidor por avaliação.
// Nunca lança: erro de leitura = a conta fica como estava (422 antes do débito). Nada aqui chama a fal nem debita crédito.
import type { SupabaseClient } from '@supabase/supabase-js'
import { writeServerEvent } from '@/lib/serverEvents'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { kling4TetoEhRobo } from '@/lib/kling4GratisTeto'
import { kling4TrialReserveMilliusd, releaseKling4Trial, type Kling4TrialReservation } from '@/lib/kling4TrialBudget'
import { motorDoFilmeGratis2511 } from '@/lib/cinematic/chaveDoMotor2511'
import {
  NOVA_TENTATIVA_GRATIS_1412,
  NOVA_TENTATIVA_GRATIS_EVENTO_1412,
  NOVA_TENTATIVA_GRATIS_TETO_1412,
  novaTentativaDesde1412,
  novaTentativaDoGratisMotivo1412,
  novaTentativaParaEvento1412,
  novaTentativaMotivoDepoisDaReserva1412,
  type NovaTentativaMotivo1412,
  type NovaTentativaProva1412,
} from '@/lib/kling4GratisNovaTentativa1412'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu
const MAX_CONTAS_NO_APARELHO = 50
/** Linhas lidas do razão por conta: o bastante para ver "acima do teto" sem varrer a tabela. */
const LIMITE_DE_LINHAS = NOVA_TENTATIVA_GRATIS_TETO_1412 + 8

/** Os job_id das reservas (> 0) da conta na janela. null = leitura falhou. Mesmo critério da função do banco (reserved_milliusd > 0). */
async function reservasDaConta(db: SupabaseClient, userId: string, desde: string): Promise<string[] | null> {
  try {
    const r = await db.from('kling4_trial_films').select('job_id').eq('user_id', userId).gt('reserved_milliusd', 0).gte('reserved_at', desde).limit(LIMITE_DE_LINHAS)
    if (r.error || !Array.isArray(r.data)) return null
    const ids = (r.data as Array<{ job_id?: unknown }>).map((x) => x?.job_id)
    return ids.every((j): j is string => typeof j === 'string' && j.length > 0 && j.length <= 200) ? ids : null
  } catch { return null }
}

/** Quantas das reservas têm o débito correspondente estornado (prova positiva da falha com devolução). null = leitura falhou. */
async function reservasEstornadas(db: SupabaseClient, userId: string, jobIds: string[], refDoDebito: (jobId: string) => string): Promise<number | null> {
  if (jobIds.length === 0) return 0
  try {
    const refs = [...new Set(jobIds.map((j) => refDoDebito(j)))]
    if (refs.length !== jobIds.length || refs.some((x) => typeof x !== 'string' || !x.startsWith('cinematic-'))) return null
    const r = await db.from('credit_debits').select('render_id').eq('user_id', userId).in('render_id', refs).not('refunded_at', 'is', null).limit(refs.length + 4)
    if (r.error || !Array.isArray(r.data)) return null
    const vistos = new Set((r.data as Array<{ render_id?: unknown }>).map((x) => x?.render_id).filter((x): x is string => typeof x === 'string' && refs.includes(x)))
    return vistos.size
  } catch { return null }
}

/** As OUTRAS contas da mesma digital de aparelho. [] = sem digital gravada · null = leitura falhou. */
async function outrasContasNoAparelho(db: SupabaseClient, userId: string): Promise<string[] | null> {
  try {
    const mine = await db.from('trial_signup_fingerprints').select('fingerprint_hash').eq('user_id', userId).limit(10)
    if (mine.error || !Array.isArray(mine.data)) return null
    const hashes = [...new Set((mine.data as Array<{ fingerprint_hash?: string | null }>).map((r) => r.fingerprint_hash).filter((h): h is string => typeof h === 'string' && h.length > 0))]
    if (hashes.length === 0) return []
    const others = await db.from('trial_signup_fingerprints').select('user_id').in('fingerprint_hash', hashes).neq('user_id', userId).limit(MAX_CONTAS_NO_APARELHO)
    if (others.error || !Array.isArray(others.data)) return null
    return [...new Set((others.data as Array<{ user_id?: string | null }>).map((r) => r.user_id).filter((u): u is string => typeof u === 'string'))]
  } catch { return null }
}

async function contarReservas(db: SupabaseClient, userIds: string[], desde: string): Promise<number | null> {
  if (userIds.length === 0) return 0
  try {
    const r = await db.from('kling4_trial_films').select('job_id', { count: 'exact', head: true }).in('user_id', userIds).gt('reserved_milliusd', 0).gte('reserved_at', desde)
    return r.error || typeof r.count !== 'number' ? null : r.count
  } catch { return null }
}

/** Débitos de filme da conta SEM estorno, fora o deste pedido (outro pedido em voo ou filme entregue). null = leitura falhou. A MESMA consulta da elegibilidade da rota. */
async function outrosDebitosEmVoo(db: SupabaseClient, userId: string, proprio: string): Promise<number | null> {
  try {
    const r = await db.from('credit_debits').select('render_id', { count: 'exact', head: true }).eq('user_id', userId).like('render_id', 'cinematic-%').is('refunded_at', null).neq('render_id', proprio)
    return r.error || typeof r.count !== 'number' ? null : r.count
  } catch { return null }
}

async function gravar(userId: string, metadata: Record<string, unknown>): Promise<void> {
  try { await writeServerEvent({ name: NOVA_TENTATIVA_GRATIS_EVENTO_1412, userId, path: '/api/generate-video-cinematic', metadata }) } catch { /* medição: nunca derruba o pedido */ }
}

/**
 * A conta que o teto de 24 h acabou de barrar ganha a nova tentativa? true = segue como o filme grátis de sempre (Gemini → Kling 4), com a
 * reserva de reservarNovaTentativaDoGratis1412. false = fica como estava. A rota só chama para quem PASSOU na trava antifraude e não é robô.
 * `refDoDebito` devolve a referência do débito de um job (a rota passa `cinematic-${cinematicClaimId(user.id, job)}`).
 */
export async function novaTentativaDoGratis1412(db: SupabaseClient, a: {
  userId: string; email: string | null | undefined; generationId: unknown; modoServico: boolean; pago: boolean
  refDoDebito: (jobId: string) => string; now?: number
}): Promise<boolean> {
  try {
    if (NOVA_TENTATIVA_GRATIS_1412 !== 'on') return false
    if (!UUID.test(String(a.userId ?? ''))) return false
    const robo = kling4TetoEhRobo({ modoServico: a.modoServico, generationId: a.generationId })
    const casa = contaDaCasaExata(typeof a.email === 'string' ? a.email : null)
    let prova: NovaTentativaProva1412 = { robo, casa, pago: a.pago === true, reservasConta: null, estornadas: null, reservasAparelho: null }
    if (!robo && !casa && a.pago !== true) {
      const desde = novaTentativaDesde1412(a.now ?? Date.now())
      const jobs = await reservasDaConta(db, a.userId, desde)
      const reservasConta = jobs === null ? null : jobs.length
      // Só lê o estorno e o aparelho de quem ainda pode passar (1..teto reservas): quem está fora não custa leitura.
      const cabe = jobs !== null && jobs.length >= 1 && jobs.length <= NOVA_TENTATIVA_GRATIS_TETO_1412
      const estornadas = cabe ? await reservasEstornadas(db, a.userId, jobs, a.refDoDebito) : null
      const outras = cabe && estornadas === jobs.length ? await outrasContasNoAparelho(db, a.userId) : null
      const reservasAparelho = outras === null ? null : await contarReservas(db, outras, desde)
      prova = { ...prova, reservasConta, estornadas, reservasAparelho }
    }
    const motivo = novaTentativaDoGratisMotivo1412(prova)
    await gravar(a.userId, novaTentativaParaEvento1412({ motivo, fase: 'admissao', generationId: a.generationId, reservasConta: prova.reservasConta, estornadas: prova.estornadas, reservasAparelho: prova.reservasAparelho }))
    return motivo === null
  } catch { return false }
}

const pais = (value: string | null | undefined) => typeof value === 'string' && /^[a-z]{2}$/iu.test(value) ? value.toUpperCase() : null

/**
 * A reserva da nova tentativa: NO RAZÃO do grátis (o teto de US$ 60 por dia UTC vale, código 'cap'), pulando só a regra das 24 h da função do
 * banco (p_cap_24h=false: a rota já provou a regra nova). Depois da própria reserva, duas provas: as reservas da conta na janela (até 1 + teto)
 * e nenhum OUTRO débito de filme sem estorno (2 cliques simultâneos: quem debitou por último vê o débito do outro e desiste). Falhou uma, ou a
 * leitura falhou = devolve a reserva ao dia e recusa com 'teto_24h'. Nunca lança.
 */
export async function reservarNovaTentativaDoGratis1412(db: SupabaseClient, i: {
  jobId: string; userId: string; country?: string | null; clipSeconds?: number | null; refDoDebito: (jobId: string) => string; now?: number
}): Promise<Kling4TrialReservation> {
  try {
    if (NOVA_TENTATIVA_GRATIS_1412 !== 'on') return { allowed: false, reason: 'teto_24h' }
    if (!UUID.test(String(i.userId ?? '')) || typeof i.jobId !== 'string' || i.jobId.trim().length === 0 || i.jobId.length > 200) return { allowed: false, reason: 'unavailable' }
    const reserva = kling4TrialReserveMilliusd(i.clipSeconds)
    if (reserva === null) return { allowed: false, reason: 'unavailable' }
    // A referência do débito DESTE pedido, lida antes de reservar: sem ela não há como provar a corrida, e a reserva nem começa.
    let proprio: unknown = null
    try { proprio = i.refDoDebito(i.jobId) } catch { proprio = null }
    if (typeof proprio !== 'string' || !proprio.startsWith('cinematic-')) return { allowed: false, reason: 'unavailable' }
    try { if ((await motorDoFilmeGratis2511(db)) === 'reserva') return { allowed: false, reason: 'chave_reserva' } } catch { /* o código */ }
    const r = await db.rpc('reserve_kling4_trial', { p_job_id: i.jobId, p_user_id: i.userId, p_country: pais(i.country), p_cap_24h: false, ...(reserva !== 2355 ? { p_reserve_milliusd: reserva } : {}) })
    const row = Array.isArray(r.data) ? r.data[0] : r.data
    if (r.error || !row) return { allowed: false, reason: 'unavailable' }
    if (row.code === 'cap' || row.code === 'duplicate' || row.code === 'teto_24h') return { allowed: false, reason: row.code }
    if (!(row.code === 'ok' && row.reserved_milliusd === reserva)) return { allowed: false, reason: 'unavailable' }
    const identidade = { jobId: i.jobId, userId: i.userId, country: i.country ?? null }
    const naJanela = await contarReservas(db, [i.userId], novaTentativaDesde1412(i.now ?? Date.now()))
    const emVoo = await outrosDebitosEmVoo(db, i.userId, proprio)
    const motivo: NovaTentativaMotivo1412 | null = novaTentativaMotivoDepoisDaReserva1412(naJanela, emVoo)
    if (motivo !== null) {
      try { await releaseKling4Trial(db, identidade) } catch { /* fica reservada: o lado seguro */ }
      await gravar(i.userId, novaTentativaParaEvento1412({ motivo, fase: 'reserva', generationId: i.jobId, reservasConta: naJanela, estornadas: null, reservasAparelho: null }))
      return { allowed: false, reason: 'teto_24h' }
    }
    return { allowed: true, reservedUsd: reserva / 1000, release: () => releaseKling4Trial(db, identidade) }
  } catch { return { allowed: false, reason: 'unavailable' } }
}
