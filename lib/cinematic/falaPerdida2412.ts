// KINEO-DIALOGO-VIRA-FALA-2412 — o motor ACEITOU o pedido falado e falhou depois. A consulta do filme roda minutos mais tarde (a aba ou o resgate), sem o
// pedido original: a marca e a ideia da pessoa ficam no registro ASSINADO do filme (`fala_exigida_2412`). Com a marca, a queda não vai ao narrador: o filme
// termina sem entrega, o crédito volta pelo finalizador que já existe (uma trava por filme, estorno conferido antes de soltar) e a tela pergunta. Sem a marca
// (filme antigo, narrador, conta da casa), nada daqui se aplica.
import { recusaDeConteudo } from '@/lib/cinematic/recusaDoMotor2812'
import type { SupabaseClient } from '@supabase/supabase-js'
import { loadVerifiedCinematicClaim, type CinematicClaim } from '@/lib/cinematic/claim'
import { finalizeSceneFailure } from '@/lib/cinematic/sceneFailureFinalizer'
import { razaoDaParada2412 } from '@/lib/cinematic/paradaDaFala2412'
import { DIALOGO_VIRA_2412_VERSAO } from '@/lib/cinematic/dialogoVira2412'
import { writeServerEvent } from '@/lib/serverEvents'
import type { FilmeSemFala2412 } from '@/lib/library/filmeSemFala2412'
import { MOTOR_RECUSOU_2912 } from '@/lib/safety/portaDoFilme2912'

type Registro = Pick<FilmeSemFala2412, 'ideia' | 'modo' | 'motor' | 'look' | 'look_changed'>
const IDEIA_MAX = 12_000
const texto = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : '')

/** O que o nascimento grava. `dialogue_idea` = a ideia que a pessoa escreveu; sem ela, o texto do pedido. */
export function registroDaFala2412(body: unknown): Registro & { versao: string } {
  const b = (body ?? {}) as Record<string, unknown>
  const ideia = texto(b.dialogue_idea, IDEIA_MAX).trim()
  return { versao: DIALOGO_VIRA_2412_VERSAO, ideia: ideia || texto(b.prompt, IDEIA_MAX).trim(), modo: ideia ? 'ai' : b.script_mode === 'verbatim' ? 'verbatim' : 'ai',
    motor: texto(b.engine, 40) || 'seedance', look: texto(b.look, 40) || null, ...(b.look && b.look_changed === true ? { look_changed: true } : {}) }
}
export function falaExigidaNoFilme2412(claim: Pick<CinematicClaim, 'response'>): Registro | null {
  const r = claim.response?.fala_exigida_2412 as Record<string, unknown> | undefined
  return r && typeof r === 'object' && typeof r.versao === 'string'
    ? { ideia: texto(r.ideia, IDEIA_MAX), modo: r.modo === 'verbatim' ? 'verbatim' : 'ai', motor: texto(r.motor, 40) || 'seedance', look: texto(r.look, 40) || null, ...(r.look && r.look_changed === true ? { look_changed: true } : {}) } : null
}
const queda = (claim: Pick<CinematicClaim, 'response'>) => ((claim.response?.kling4_trial as Record<string, unknown> | undefined)?.gemini_queda ?? null) as { estado?: unknown; motivo?: unknown; erro?: unknown } | null

function recusouFala(claim: CinematicClaim) {
  const q = queda(claim)
  return q?.motivo === 'recusa' && typeof q.erro === 'string' && recusaDeConteudo({ error: q.erro }, q.erro.startsWith('http_422 ') ? 422 : null)
}
/** O filme que terminou assim, com o crédito já de volta: o registro só é solto depois do estorno conferido. */
export const filmeParadoSemFala2412 = (claim: CinematicClaim): boolean =>
  claim.status === 'released' && /_refunded$/.test(claim.resolutionReason) && falaExigidaNoFilme2412(claim) !== null && queda(claim)?.estado === 'fala_parada'

export function respostaDoFilmeSemFala2412(claim: CinematicClaim, voltou: boolean): { status: 422 | 503; corpo: Record<string, unknown> } {
  const r = falaExigidaNoFilme2412(claim)
  if (voltou && recusouFala(claim)) return { status: 422, corpo: { motivo: 'conteudo', refunded: true, generationId: claim.generationId, idea: r?.ideia, ...MOTOR_RECUSOU_2912 } }
  return { status: voltou ? 422 : 503, corpo: {
    error: voltou ? 'The characters could not talk in this film, so we stopped it. Your credits were returned.'
      : 'The characters could not talk in this film, so we stopped it. Your automatic credit refund is still being confirmed.',
    reason: 'dialogue_not_possible', dialogueUnavailable: razaoDaParada2412('gemini_caiu'), generationId: claim.generationId,
    refunded: voltou, refundConfirmed: voltou, claimReleased: voltou, retryable: false, idea: r?.ideia ?? '', ideaMode: r?.modo ?? 'ai' } }
}

type Deps = { finalizar?: typeof finalizeSceneFailure; ler?: typeof loadVerifiedCinematicClaim; registrar?: typeof writeServerEvent }
/** Termina o filme. Duas consultas ao mesmo tempo: uma tem a trava, a outra relê o registro e só diz "voltou" se ele já foi solto. */
export async function encerrarFilmeSemFala2412(a: { db: SupabaseClient; secret: string; userId: string; generationId: string; claim: CinematicClaim; path: string }, deps: Deps = {}) {
  const { db, secret, userId, generationId, claim } = a
  const fim = await (deps.finalizar ?? finalizeSceneFailure)({ db, secret, userId, generationId, ids: claim.falRequestIds, models: claim.falModels, allFailed: true,
    motivo: recusouFala(claim) ? 'conteudo' : undefined,
    failed: claim.falRequestIds.flatMap((id, i) => (id ? [{ requestId: id, model: claim.falModels[i] }] : [])) }).catch(() => ({ closed: false, refunded: 0 }))
  let voltou = fim.closed
  if (!voltou) {
    const agora = await (deps.ler ?? loadVerifiedCinematicClaim)({ db, secret, userId, generationId }).catch(() => null)
    voltou = !!agora?.ok && !!agora.claim && filmeParadoSemFala2412(agora.claim)
  } else {
    await (deps.registrar ?? writeServerEvent)({ name: 'dialogue_not_possible', userId, path: a.path, sessionId: generationId, dedupeMinutes: 24 * 60, metadata: {
      generation_id: generationId, versao: DIALOGO_VIRA_2412_VERSAO, razao: razaoDaParada2412('gemini_caiu'), motivo: 'gemini_caiu', detalhe: String(queda(claim)?.motivo ?? ''),
      etapa: 'depois_do_aceite', refunded: true, claim_released: true } }).catch(() => false)
  }
  return { voltou, refunded: fim.refunded, ...respostaDoFilmeSemFala2412(claim, voltou) }
}
