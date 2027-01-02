import type { SupabaseClient } from '@supabase/supabase-js'
import { PAISES_QUE_COMPRAM, paisQueCompra } from '@/lib/admin/painel/paisQueCompra'
import { filmeGratisPermitido, paisDoRequest } from '@/lib/freeFilmPolicy'
import { contaDaCasaExata, isInternalEmail } from '@/lib/internalAccounts'
import { caixaNormalizada } from '@/lib/kling4GratisTrava'
import { kling4GratisPassaNaTrava } from '@/lib/kling4GratisTravaServer'
import { KLING4_TRIAL_LIVE } from '@/lib/kling4TrialPolicy'
import { motorDoFilmeGratis2511 } from '@/lib/cinematic/chaveDoMotor2511'
import { cabemPerdas3112 } from '@/lib/limiteCampanha3012'
import { releaseKling4Trial, type Kling4TrialReservation } from '@/lib/kling4TrialBudget'
import { SEGUNDO_NA_VOLTA_0201 } from './segundoNaVolta0201'

type Conta = { id: string; email?: string | null }
export async function segundoNaVolta(db: SupabaseClient, conta: Conta, headers: Headers, job: string | null = null) {
  try {
    const casa = SEGUNDO_NA_VOLTA_0201 === 'internal' && contaDaCasaExata(conta.email)
    const pais = casa ? null : paisDoRequest(headers), pessoa = caixaNormalizada(conta.email)
    if (!KLING4_TRIAL_LIVE || !pessoa) return false
    if (!casa) {
      if (SEGUNDO_NA_VOLTA_0201 !== 'public' || isInternalEmail(conta.email) ||
          !pais || !paisQueCompra(pais) || !filmeGratisPermitido(pais)) return false
      if (!await kling4GratisPassaNaTrava(db, { userId: conta.id, email: conta.email })) return false
    }
    if (await motorDoFilmeGratis2511(db) === 'reserva') return false
    const dia = new Date().toISOString().slice(0, 10)
    if (!await cabemPerdas3112(db, pais, dia, undefined, 2355)) return false
    // Na consulta, descarte contas e dias inelegíveis antes da leitura externa.
    // Na reserva, a prova vem obrigatoriamente antes da RPC que consome a vaga.
    const comprovada = async () => casa || (await import('./voltaStripe0201')).voltouSemPagar(db, conta.id, headers)
    if (job !== null && !await comprovada()) return false
    const { data, error } = await db.rpc('second_free_reserve_0201', {
      p_user: conta.id, p_email: conta.email, p_person: pessoa, p_country: pais, p_internal: casa,
      p_countries: Array.from(PAISES_QUE_COMPRAM).filter(c => filmeGratisPermitido(c)), p_job: job,
    })
    return !error && data === true && (job !== null || await comprovada())
  } catch { return false }
}

export async function estado0201(db: SupabaseClient, userId: string, jobId: string) {
  const { data, error } = await db.rpc('second_free_state_0201', { p_user: userId, p_job: jobId })
  return !error && (data === 'reserved' || data === 'delivered' || data === 'closed') ? data : null
}

export async function reservado0201(db: SupabaseClient, userId: string, jobId: string) {
  return await estado0201(db, userId, jobId) === 'reserved'
}

// A RPC já reteve o custo no mesmo razão do primeiro filme.
export async function reserva0201(db: SupabaseClient, userId: string, jobId: string): Promise<Kling4TrialReservation> {
  if (!await reservado0201(db, userId, jobId)) return { allowed:false, reason:'unavailable' }
  return { allowed:true, reservedUsd:2.355, release: () => releaseKling4Trial(db, { userId, jobId }) }
}

// Se o outro poll já entregou, somente a cópia efetivamente gravada pode ser mostrada.
export async function reconciliar0201(db: SupabaseClient, userId: string, jobId: string, renderId: string) {
  const state = await estado0201(db, userId, jobId)
  if (state === 'closed') return { phase: 'failed', failure_reason: 'second_free_closed', creditsRefunded: 0, progress: 0 }
  if (state === 'delivered') {
    const { data, error } = await db.from('videos').select('id,video_url,published_via')
      .eq('user_id', userId).eq('render_id', renderId).eq('status', 'completed').maybeSingle()
    if (!error && data?.video_url && data.published_via !== 'quarantine') {
      return { phase: 'done', video_id: data.id, final_video_url: data.video_url, progress: 100, creditsDeducted: false }
    }
  }
  return { phase: 'processing', progress: 98, reconcile: true }
}
