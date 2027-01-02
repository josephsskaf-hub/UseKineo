import { lembrarQueda3112, prontosVidu3112 } from '@/lib/cinematic/recuperarLongo3112'
import { PRESENCA, alvos3112, jovensEscondidos, podeSeguir, presencaId, abasDoLote, registrarFim } from '@/lib/cinematic/resgate3112'
import { habilitado3112, TERMINA_SEM_A_ABA_3112 } from '@/lib/cinematic/terminaSemAba3112'
import { noDespacho3112, vincularFila3112 } from '@/lib/cinematic/aviso3112'
import { pedeSegundaCutucada } from '@/lib/velocidade3011'
import { sendReadyOnce } from '@/lib/lifecycle/sendReadyOnce1012'
import { readAll } from '@/lib/supabase/readAll'
import { TAKE2_ASSINANTE_0201, takeGeneration } from '@/lib/freeRedo/take2'
import { retryPaidFilmCompleteIntents } from '@/lib/filmComplete/server'
// KINEO-STRANDED-2026-08-18/19 — "o vídeo continua renderizando mesmo com a
// aba fechada" (ordem do fundador, noite de 18/08). Duas gerações do mesmo
// arquivo na mesma noite:
//
// V1 (22h): detectava o render órfão e mandava e-mail "one click to finish".
// V2 (madrugada, ESTE arquivo): o servidor TERMINA O FILME SOZINHO.
//
// O ciclo completo, a cada 15 min:
//   1. Claims cinematográficos `settled` (12min-20h) SEM compose invocado
//      (sem metadata.render_id) → confere no fal se TODAS as cenas terminaram
//      → autoriza as URLs no claim (authorizeCinematicCompletedUrls — a MESMA
//      função assinada que o poller do cliente usa; a cadeia de segurança não
//      muda) → reconstrói o payload de compose a partir da RESPOSTA guardada
//      no claim (hash-verificada) → invoca /api/compose EM PROCESSO no modo
//      serviço (Bearer CRON_SECRET + x-kineo-service-user; ver
//      KINEO-SERVICE-FINISH nas duas rotas).
//   2. Claims COM render_id e vídeo ainda não completo → consulta
//      /api/compose/status em modo serviço (a própria rota persiste o vídeo
//      quando a Creatomate termina) → quando o vídeo existe, e-mail
//      "Your video is ready 🎬" com link direto (1× por geração).
//   3. Compose falhou 2× → fallback: o e-mail de resgate da V1 ("one click
//      to finish"), 1× por geração — nunca fica pior que a V1.
//
// Guard rails: CRON_SECRET fail-closed · máx 3 composes/rodada (TTS é pesado
// e divide os 300s do cron) · dedupe por eventos (stranded_compose_attempt /
// stranded_ready_sent / stranded_rescue_sent) · pula opt-out, contas
// internas, descartáveis.
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { fal } from '@fal-ai/client'
import { recusasDaRodada } from '@/lib/cinematic/recusaDoMotor2812'
import { CINEMATIC_CLAIM_EVENT, authorizeCinematicCompletedUrls, loadVerifiedCinematicClaim, releaseCinematicClaim } from '@/lib/cinematic/claim'
import { STRANDED_MIN_AGE_MS, CINEMATIC_CLIENT_POLL_EVENT, clientStillAlive } from '@/lib/strandedRescue' // KINEO-RESGATE-RAPIDO-2026-09-19
import { tomarVezDoCron } from '@/lib/cronLease' // KINEO-FILME-RAPIDO-1710 — uma rodada por vez com o cron de 1 min
import { cutucarComSegunda, corpoDaCutucada, velocidadeLigada, CUTUCADA_DUPLA_3011, cutucadaCedo, cabeCutucada, comPrazo, CUTUCADA_PIOR_MS, type FilmeDoCron } from '@/lib/velocidade3011' // KINEO-VELOCIDADE-3011 — a 2ª cutucada na hora (o juiz do grátis guarda o veredito e devolve "pending")
import { emailFooterHtml, emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { videoReadyFooter, type VideoReadyFooter } from '@/lib/lifecycle/videoReadyFooter'
import { numerosDoRodape } from '@/lib/credits/filmeNaCompra2612' // KINEO-CREDITO-VITRINE-2612
import { regrasDoEmail } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-VITRINE-2612
import { film60UpsellEligible } from '@/lib/growth/filmReady60s'
import { filmCompleteEmail } from '@/lib/growth/filmCompleteCopy'
import { FILM_COMPLETE_VERSION } from '@/lib/growth/filmComplete'
import { composerUrl } from '@/lib/lifecycle/composerUrl'
import { POST as composePost } from '@/app/api/compose/route'
import { GET as composeStatusGet } from '@/app/api/compose/status/[renderId]/route'
import { RECOVERABLE_EVENT, sanitizeFastComposePayload } from '@/app/api/render-recovery/route'
import { refundRenderCredits } from '@/lib/credits/refund'
import { persistRenderAssets } from '@/lib/renderAssets'
import { CLIP_CREDITS } from '@/lib/cinematic/shotSpec'
import { normalizeAspect } from '@/lib/aspect' // LOTE2-RESGATE-FIEL-2026-09-23
import { resolveNarrationLanguage } from '@/lib/textLanguage' // LOTE2-RESGATE-FIEL-2026-09-23
import { classicSceneRetryHoldRow } from '@/lib/classicSceneRetry' // KINEO-CENA-CLASSICA-2026-09-28
import { authorizeCinematicTerminalFailures } from '@/lib/cinematic/claim' // KINEO-RETENTAR-CENA-1410
import { cenasMortasParaOClaim, type CenaMortaPorIdade } from '@/lib/cinematic/staleSceneDeath' // KINEO-CENA-MORTA-MONTA-0311
import { type FalhaDeCena } from '@/lib/cinematic/sceneRetryPolicy' // KINEO-RETENTAR-CENA-1410
import { BLOCO_PERDIDO_EVENTO_2612, faltaBloco2612, resultadoVazio3112, saldoNoErro2612 } from '@/lib/cinematic/blocoPerdido2612' // KINEO-BLOCO-PERDIDO-2612
import { recoverSceneFailures } from '@/lib/cinematic/sceneRecovery' // KINEO-CENA-RETRY-3010 [TRAVA 8.2 — pedido do fundador 30/10]
import { finalizeSceneFailure } from '@/lib/cinematic/sceneFailureFinalizer'
import { writeServerEvent } from '@/lib/serverEvents'
import { readBlockedUserIds } from '@/lib/admin/filmNotesRead'
import { kling4TrialEngineFromClaim, kling4TrialReplacement } from '@/lib/kling4TrialClaim'
import { encerrarLongo3112 } from '@/lib/cinematic/prazoLongoVidu3112'
import { prazosDoRobo3112 } from '@/lib/cinematic/prazosDoRobo3112'
import { advanceKling4TrialStatus, type Kling4TrialAdvance } from '@/lib/kling4TrialAsyncStatus'
import { chaveDoFilme } from '@/lib/growth/filmePorEmail3012'
import { VOLTA_EMAIL_3012, AVISO_CURTO_2712_VERSAO, EMAIL_FILME_2412_VERSAO, avisoCurto2712Ligado, emailFilme2412, emailFilme2412Ligado, idDoEnvio, type EmailFilme2412 } from '@/lib/growth/emailFilmePronto2412'
import { encerrarFilmeSemFala2412 } from '@/lib/cinematic/falaPerdida2412' // KINEO-DIALOGO-VIRA-FALA-2412
import { advanceKling4PaidStatus, kling4PaidMarker, type Kling4PaidAdvance } from '@/lib/kling4PaidAsyncStatus'
import { quedaDoMotor2812 } from '@/lib/cinematic/motorCaiu2812'
import { reservaTardiaDaPorta0212 } from '@/lib/cinematic/filme15sSemH30212' // KINEO-FILME-15S-SEM-H3-0212 etapa 2 — a reserva H3 tardia da porta tem o reenvio de cena do H3 direto

export const dynamic = 'force-dynamic'
// ═══ KINEO-DATA-CACHE-2026-09-02 (sprint-assinaturas #17) ═══════════════════
// Rota SO-GET no Next 14.2: sem POST no modulo, o store nasce com
// revalidate=false, e `dynamic='force-dynamic'` NAO muda isso (so pula o proxy
// que marcaria a rota como dinamica). Resultado: todo GET do supabase-js (e da
// fal/Creatomate) com URL estavel ia para o Data Cache da Vercel PARA SEMPRE —
// a rota lia o banco como ele estava na PRIMEIRA vez que aquela URL foi pedida.
// Provado em producao 02/09: cron de resgate contando 1 tentativa com 3 no
// banco, marcador stranded_composed invisivel 13 min depois de gravado,
// "claim row missing" logo apos 23505 no MESMO id, e-mail de video pronto
// repetido 15 min depois (be9c6314). Esta linha e o unico interruptor que
// zera o revalidate ANTES do primeiro fetch. Nao remover.
export const fetchCache = 'force-no-store'
export const maxDuration = 300

const RESEND_API_KEY = process.env.RESEND_API_KEY ?? ''
const FROM_EMAIL = 'Kineo Team <hello@usekineo.com>'
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com'
const RESCUE_EVENT = 'stranded_rescue_sent'
const ATTEMPT_EVENT = 'stranded_compose_attempt'
const READY_EVENT = 'stranded_ready_sent'
// KINEO-STRANDED-LOOP-2026-08-19 — o compose NAO grava render_id no metadata
// do claim (a leitura md.render_id nunca disparava a fase 2; o cron re-compos
// o mesmo gen a cada rodada ate o teto — 45 attempts na madrugada, zero email
// ready). Marcador PROPRIO: quando NOS compomos com sucesso, gravamos este
// evento com o render_id da resposta — a fase 2 lê daqui, nao do claim.
const COMPOSED_EVENT = 'stranded_composed'
// KINEO-FILME-RAPIDO-1710 — com o cron a cada 1 min, um compose que a ABA está fazendo (409 pendente, ~50 s) seria contado
// como tentativa nossa a cada minuto: em 2 minutos o teto de 2 tentativas mandaria o e-mail de "um clique para terminar" [KINEO-FILME-RAPIDO-1710]
// com o filme montando. A corrida pendente fica marcada à parte e não conta como tentativa. [KINEO-FILME-RAPIDO-1710]
const PENDING_RACE_EVENT = 'stranded_compose_pending' // KINEO-FILME-RAPIDO-1710
// ⚠️ KINEO-STRANDED-FAST-2026-08-20 — O MOTOR MAIS USADO NÃO TINHA RESGATE.
// Este cron nasceu olhando SÓ o claim cinematográfico. Só que o Kineo 1
// (fast) — 281 dos 410 vídeos da semana — não passa por ele: ele grava
// `compose_submission_claim`. Resultado medido hoje: 32 renders de 26 PESSOAS
// em 7 dias foram entregues ao Creatomate, ficaram prontos lá, e nunca
// chegaram ao cliente, porque quem persiste o vídeo é o polling da ABA. A
// pessoa fechou o navegador e o vídeo dela morreu pronto na prateleira.
// É o pior tipo de perda que existe: o custo já foi pago, o produto já
// existe, e o cliente foi embora achando que não funcionou.
const FAST_READY_EVENT = 'stranded_fast_ready_sent'
const MAX_FAST_PER_RUN = 25
// KINEO-RESGATE-RAPIDO-2026-09-19 — era 12 min cegos (para não montar em dobro com uma aba viva). Caso Axel (19/09
// 01:00 BRT): 100 cr cobrados, aba fechada 01:03, cenas prontas ~01:04, montagem só 01:15 — 12 min parado. Agora a
// idade mínima é STRANDED_MIN_AGE_MS e a proteção contra o dobro é a batida de vida da aba (cinematic_client_poll,
// gravada por /api/cinematic-clip-status): com batida nos últimos CLIENT_ALIVE_MS, a aba está viva e o cron espera.
// Cron passa a rodar a cada 5 min (vercel.json). Ver lib/strandedRescue.ts.
const MIN_AGE_MS = STRANDED_MIN_AGE_MS
const MAX_AGE_MS = 20 * 60 * 60 * 1000
const MAX_COMPOSE_PER_RUN = 3
const MAX_COMPOSE_ATTEMPTS = 2
// sprint-assinaturas #10 — Fase 4. Teto proprio e BAIXO: cada compose carrega
// TTS e divide os mesmos 300s com a Fase 1 (que ja gasta ate 3).
const RECOVERY_ATTEMPT_EVENT = 'stranded_recovery_attempt'
const RECOVERY_COMPOSED_EVENT = 'stranded_recovery_composed'
const MAX_RECOVERY_PER_RUN = 2
// sprint-assinaturas #7 — um 400 do compose e DETERMINISTICO: com o mesmo codigo
// a 2a tentativa devolve o mesmo 400 (e7f9f000, 02/09: 03:07 e 03:15 UTC, ambos
// compose_error_400 pelo custo do claim x duracao resgatada). So um deploy muda
// isso — e o teto de 2 ja tinha sido gasto ANTES do conserto subir, entao o
// cron desistia do filme (5 cenas prontas e pagas) e mandava o e-mail de
// resgate para um trial que 90s antes clicou em checkout. Quando TODOS os
// desfechos anteriores da geracao sao compose_error_4xx, o teto ganha UMA
// tentativa extra: se o codigo mudou, entrega; se nao, 400 de novo e desiste.
// Custo de fornecedor zero (compose nao re-despacha cena).
const OUTCOME_EVENT = 'stranded_outcome'
const EXTRA_ATTEMPT_AFTER_4XX = 1

function isAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) return false
  return req.headers.get('authorization') === `Bearer ${cronSecret}`
}

function isInternalOrJunkEmail(email: string): boolean {
  const e = email.toLowerCase()
  return (
    e.startsWith('josephsskaf') || e.startsWith('josephskaf') ||
    e.endsWith('@shortsforgeai.com') || e.startsWith('test') ||
    e.includes('mailinator') || e.includes('yopmail') || e.includes('tempmail') ||
    e.endsWith('@hutdot.com') || e.endsWith('@beiwoh.com') || e.endsWith('@playboot.com') ||
    e.endsWith('@lanvos.com') || e.endsWith('@minitts.net') || e.endsWith('@dysonc.com')
  )
}

type ClipResult = { requestId: string; model: string; url: string }

/**
 * KINEO-STRANDED-PARTIAL-2026-08-19 — antes: exigia TODAS as cenas COMPLETED
 * e devolvia null a qualquer imperfeição. Isso é MAIS RÍGIDO que o pipeline do
 * cliente, que compõe com os clipes que sobreviveram (o poller marca o clipe
 * morto como failed e segue). Uma cena com 422 travava o filme inteiro pra
 * sempre — e o refund-sweep depois apagava o claim. Agora:
 *   · cena COMPLETED  → entra no filme
 *   · cena FAILED/422 → é PULADA (mesma decisão do cliente)
 *   · cena ainda IN_QUEUE/IN_PROGRESS → espera a próxima rodada (retorna
 *     'pending', porque compor agora perderia uma cena que VAI chegar)
 * Compõe quando não há nenhuma pendente e sobreviveu pelo menos 60% das cenas
 * (piso do FAILFAST: menos que isso é filme mutilado, melhor estornar).
 */
type ClipCollect =
  | { state: 'ready'; clips: ClipResult[]; dead: number }
  | { state: 'pending'; done: number; total: number; dead: number }
  | { state: 'too_few'; done: number; total: number; dead: number }

// ═══ KINEO-CENA-MORTA-2026-09-12 — O CRON PASSA A ENXERGAR CENA MORTA ═══
// H3 de 11/09 09:22 UTC (claim 928eebd1, trial de 30cr): 6 cenas, 4 COMPLETED
// e autorizadas pela aba, 2 nunca. O cron olhou o claim ≥7 vezes em 2 h e não
// gravou nada: `result()` que lançava qualquer coisa ≠ 422/400 virava
// `stillRunning` → 'pending:4/6' para sempre, até o estorno. Uma cena cujo
// STATUS já é COMPLETED é terminal por definição: se o resultado não vem
// (403, 500, sem URL), ela está MORTA e o filme de 4/6 (67% ≥ piso 60%) tem
// de sair. E cena que ainda diz IN_QUEUE quando o claim já tem mais de
// STALE_SCENE_MINUTES também é morta — nenhum motor da casa leva 2 h numa
// cena; o que resta na fila do fornecedor não vai chegar.
const STALE_SCENE_MINUTES = 120
/** 'pending' com claim mais velho que isto deixa `stranded_outcome` (antes: mudo até o estorno). */
const PENDING_STALE_MINUTES = 45

async function collectFinishedClips(
  requestIds: Array<string | null>,
  models: string[],
  claimAgeMinutes = 0,
  rastro?: RastroDaColeta, // KINEO-RETENTAR-CENA-1410 — falhas TERMINAIS provadas pela fila + cenas prontas, para a retomada
  frozenTrialFallback = false,
  authorizedUrls: Array<string | null> = [],
  pisoDaPorta0212 = false, // KINEO-FILME-15S-SEM-H3-0212 etapa 4 — a reserva tardia da porta: o piso conta os slots nulos
  observar?: ReturnType<typeof recusasDaRodada>['observar'],
  response?: Record<string, unknown> | null, inicio?: string,
): Promise<ClipCollect> {
  const staleClaim = claimAgeMinutes >= STALE_SCENE_MINUTES
  let dead = 0
  const falKey = process.env.FAL_KEY
  if (!falKey) return { state: 'pending', done: 0, total: requestIds.length, dead }
  fal.config({ credentials: falKey })
  const out: ClipResult[] = []
  let stillRunning = 0
  let submitted = 0
  // Only independent queue reads overlap. Keep the original slot order, including retries and nulls.
  const slots = Array.from({ length: requestIds.length }, (): RastroDaColeta => ({ prontas: [], falhas: [], mortasPorIdade: [] }))
  async function readSlot(i: number, rastro: RastroDaColeta) {
    const id = requestIds[i]
    const model = models[i]
    if (!id || !model) return
    submitted++
    const approved = authorizedUrls[i]
    if (approved) {
      const clip = { requestId: id, model, url: approved }
      rastro.prontas.push(clip)
      return // Once authorized, a temporary provider outage cannot erase a good scene.
    }
    try {
      const st = await fal.queue.status(model, { requestId: id })
      const status = (st as { status?: string }).status
      const fimDaFila = st as unknown as { request_id?: unknown; error?: unknown; error_type?: unknown } // KINEO-RETENTAR-CENA-1410
      const erroDaFila = fimDaFila.request_id === id && typeof fimDaFila.error === 'string' && fimDaFila.error.trim() ? { message: fimDaFila.error.trim().slice(0, 400), type: typeof fimDaFila.error_type === 'string' ? fimDaFila.error_type : null } : null // KINEO-RETENTAR-CENA-1410
      if (fimDaFila.request_id === id && (status === 'FAILED' || status === 'COMPLETED' && erroDaFila)) observar?.(id, fimDaFila)
      if (frozenTrialFallback && fimDaFila.request_id === id && (status === 'FAILED' || status === 'COMPLETED' && erroDaFila)) {
        dead++
        rastro.falhas.push({ index: i, requestId: id, model, http: null, message: 'provider_terminal_failure', errorType: null })
        return
      }
      if (status === 'IN_QUEUE' || status === 'IN_PROGRESS') {
        // KINEO-CENA-MORTA — claim com 2 h+ e cena ainda na fila: morta.
        if (staleClaim) { dead++; rastro?.mortasPorIdade?.push({ index: i, requestId: id, model }); return } // KINEO-CENA-MORTA-MONTA-0311
        stillRunning++
        return
      }
      if (fimDaFila.request_id !== id) { stillRunning++; return }
      if ((status === 'COMPLETED' && erroDaFila) || status === 'FAILED') {
        rastro.falhas.push({ index: i, requestId: id, model, http: null, message: erroDaFila?.message, errorType: erroDaFila?.type })
        dead++; return
      }
      if (status !== 'COMPLETED') { stillRunning++; return }
      // COMPLETED without a job error still needs a readable result. A failed GET is not a failed inference.
      try {
        const res = await fal.queue.result(model, { requestId: id })
        const data = ((res as { data?: unknown }).data ?? res) as {
          video?: { url?: string }
          output?: { video?: { url?: string } }
        }
        const url = data?.video?.url ?? data?.output?.video?.url ?? null
        const ids = [(res as { request_id?: string }).request_id, (data as { request_id?: string }).request_id]
        if (response?.ativar_vidu_3112 && ids.some(x => x !== undefined && x !== id)) { stillRunning++; return }
        if (url) rastro.prontas.push({ requestId: id, model, url })
        else if (status === 'COMPLETED' && response && resultadoVazio3112(response, inicio, i, id, model)) {
          dead++
          rastro.falhas.push({ index: i, requestId: id, model, http: 200, message: 'video unavailable' })
        }
        else if (staleClaim) { dead++; rastro?.mortasPorIdade?.push({ index: i, requestId: id, model }) } // KINEO-CENA-MORTA-MONTA-0311
        else stillRunning++
        if (!url && erroDaFila) rastro.falhas.push({ index: i, requestId: id, model, http: null, message: erroDaFila.message, errorType: erroDaFila.type }) // KINEO-RETENTAR-CENA-1410
      } catch (e) {
        const httpStatus = typeof (e as { status?: unknown })?.status === 'number' ? (e as { status: number }).status : null
        const queda = await quedaDoMotor2812(e, () => fal.queue.result(model, { requestId: id })) // MOTOR-CAIU-2812
        if (queda && 'url' in queda) { rastro.prontas.push({ requestId: id, model, url: queda.url }); return }
        console.warn(`[stranded] scene ${i + 1} result lookup unavailable (http=${httpStatus ?? 'none'})`)
        if (httpStatus === 400 || httpStatus === 422) {
          const conteudo = observar?.(id, e, httpStatus)
          rastro.falhas.push({ index: i, requestId: id, model, http: httpStatus, ...(conteudo && { errorType: 'content_policy_violation' }), ...(saldoNoErro2612(e) ? { message: saldoNoErro2612(e) } : {}) /* KINEO-BLOCO-PERDIDO-2612 */ })
          dead++
        } else if (queda) { rastro.falhas.push({ index: i, requestId: id, model, http: httpStatus, errorType: queda.caiu, message: '' }); dead++ } // MOTOR-CAIU-2812 — o motor encerrou o trabalho com erro: cena morta, entra na retomada
        else if (staleClaim) { dead++; rastro?.mortasPorIdade?.push({ index: i, requestId: id, model }) } // KINEO-CENA-MORTA-MONTA-0311
        else stillRunning++
      }
    } catch (e) {
      // Falha do PRÓPRIO status(): 422/400 = clipe morto no provedor → pula.
      // Erro de transporte cai aqui; a próxima rodada re-checa (o clipe fica
      // de fora só se continuar inacessível, e o piso de 60% protege o filme).
      const status = typeof (e as { status?: unknown })?.status === 'number' ? (e as { status: number }).status : null
      if (staleClaim) { dead++; rastro?.mortasPorIdade?.push({ index: i, requestId: id, model }); return } // KINEO-CENA-MORTA-MONTA-0311
      stillRunning++
    }
  }
  let cursor = 0
  async function worker() {
    while (cursor < slots.length) {
      const index = cursor++
      await readSlot(index, slots[index])
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, slots.length) }, worker))
  for (const slot of slots) {
    out.push(...slot.prontas)
    rastro?.prontas.push(...slot.prontas)
    rastro?.falhas.push(...slot.falhas)
    rastro?.mortasPorIdade?.push(...(slot.mortasPorIdade ?? []))
  }
  if (stillRunning > 0) return { state: 'pending', done: out.length, total: submitted, dead }
  if (out.length === 0 || out.length < Math.ceil((pisoDaPorta0212 ? requestIds.length : submitted) /* KINEO-FILME-15S-SEM-H3-0212 etapa 4 */ * 0.6)) {
    return { state: 'too_few', done: out.length, total: submitted, dead }
  }
  return { state: 'ready', clips: out, dead }
}
// ═══ KINEO-RETENTAR-CENA-1410 — a cena que a fal derruba com a aba FECHADA ganha a mesma retomada da aba ═══
// KINEO-RETENTAR-CENA-1410 — Antes: a coleta contava a cena como `dead` e o filme saía com N-1 cenas ou caía em too_few (estorno).
// KINEO-RETENTAR-CENA-1410 — Agora, só para falha TERMINAL provada pela fila (COMPLETED + error, id conferido) e retentável
// KINEO-RETENTAR-CENA-1410 — (429/408/5xx/capacidade): até 2 retentativas por cena (aba + cron somadas), com espera, via a
// KINEO-RETENTAR-CENA-1410 — retomada assinada em modo serviço. Nenhum crédito se move aqui: débito e estorno seguem nos donos
// KINEO-RETENTAR-CENA-1410 — de sempre (geração e too_few). Regra pura e testada em lib/cinematic/sceneRetryPolicy.ts.
type RastroDaColeta = { falhas: FalhaDeCena[]; prontas: ClipResult[]; mortasPorIdade?: CenaMortaPorIdade[] } // KINEO-RETENTAR-CENA-1410 + KINEO-CENA-MORTA-MONTA-0311
async function retentarCenasDoFilme(a: { admin: SupabaseClient; secret: string; userId: string; genId: string; claimCreatedAt: unknown; claimAgeMin: number; rastro: RastroDaColeta }): Promise<{ reenviadas: number; segurar: boolean }> { // KINEO-RETENTAR-CENA-1410
  try {
    return await recoverSceneFailures({ db: a.admin, secret: a.secret, userId: a.userId, generationId: a.genId,
      failures: a.rastro.falhas, completed: a.rastro.prontas, via: 'cron' })
  } catch {
    // Reconciliation outage cannot refund under a live retry. The 70-minute limit still ends recovery.
    return { reenviadas: 0, segurar: a.claimAgeMin < 70 }
  }
} // KINEO-RETENTAR-CENA-1410

function serviceHeaders(userId: string): Record<string, string> {
  return {
    'content-type': 'application/json',
    authorization: `Bearer ${process.env.CRON_SECRET}`,
    'x-kineo-service-user': userId,
  }
}

function rescueText(finishUrl: string): string {
  return `Hey — your AI scenes finished rendering. 🎬

You started a video on Kineo and the heavy part is done: every scene came out of the engine and is waiting for you. One click finishes the film — voiceover, captions and music are assembled in about two minutes while you watch.

Finish your video: ${finishUrl}

— Kineo`
}

function rescueHtml(finishUrl: string, userId: string): string {
  return `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1e293b;line-height:1.6">
  <p style="font-size:18px"><b>Your AI scenes finished rendering 🎬</b></p>
  <p>You started a video on Kineo and the heavy part is done. One click finishes the film — voiceover, captions and music are assembled in about two minutes while you watch.</p>
  <p style="margin:26px 0"><a href="${finishUrl}" style="background:#2997ff;color:#ffffff;padding:13px 24px;border-radius:10px;text-decoration:none;font-weight:bold">Finish my video &rarr;</a></p>
  <p style="color:#64748b;font-size:13px">— Kineo</p>
</div>
${emailFooterHtml(userId)}`
}

// ═══ sprint-assinaturas #25 (02/09) — O E-MAIL DE RESGATE ERA UMA CÓPIA MUDA ══
// Medido 02/09 (externos, 14d): 24 filmes resgatados, 22 pessoas, 21 delas com
// UM vídeo na vida. Em 16 dos 24 o vídeo foi persistido NO MESMO SEGUNDO do
// aviso — ou seja, o poke do status (modo serviço) já tinha disparado o
// "⚡ Your Short is ready to download!" da rota de status (com o rodapé por
// situação do #24) e este cron mandava um SEGUNDO "Your video is ready 🎬"
// segundos depois, sem episódio 2, sem plano, sem nada. Em 3 casos foram TRÊS
// e-mails para o mesmo filme (Fase 3 + Fase 2, 15 min depois). Zero downloads
// depois do aviso em 21 das 22 pessoas. Regra nova: (1) se a rota de status
// já carimbou `video_ready_email_sent` para este render, o cron NÃO manda o
// seu (marca o render como notificado e segue); (2) quando o do cron é o
// único que sai (Resend falhou lá, ou vídeo persistido antes do carimbo
// existir), ele leva o MESMO rodapé por situação do #24 — assinante = episódio
// 2 sem preço; trial com saldo = episódio 2 antes do plano; sem saldo = plano
// medido em filmes como este. Nenhum número digitado (tudo vem das funções
// canônicas via lib/lifecycle/videoReadyFooter.ts).
const READY_PAID_PLANS = new Set([
  'starter', 'starter_trial', 'basic', 'basic_trial',
  'pro', 'pro_trial', 'creator', 'creator_trial', 'studio', 'studio_trial',
  'business', // KINEO-BUSINESS-84-2026-10-09
])
const STATUS_READY_STAMP = 'video_ready_email_sent'

type ReadyProfile = { has_paid?: boolean | null; plan?: string | null; video_credits?: number | null } | null
type ReadyVideoRow = { title?: string | null; topic?: string | null; credits_used?: number | null; duration?: number | null; quality_mode?: string | null } | null

function readyIsSubscriber(prof: ReadyProfile): boolean {
  const planName = (prof?.plan ?? 'free').toLowerCase()
  return prof?.has_paid === true || READY_PAID_PLANS.has(planName)
}

/** Mesmas entradas do #24 (rota de status), lidas do perfil e da linha de `videos`. */
function readyFooterFor(prof: ReadyProfile, vid: ReadyVideoRow, pelaRegra: ReturnType<typeof numerosDoRodape> = {}): VideoReadyFooter {
  const credits = typeof prof?.video_credits === 'number' && Number.isFinite(prof.video_credits) ? prof.video_credits : null
  const cost = typeof vid?.credits_used === 'number' && Number.isFinite(vid.credits_used) ? vid.credits_used : 0
  const topic = ((vid?.title ?? '') || (vid?.topic ?? '') || '').trim()
  const duration = typeof vid?.duration === 'number' && Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : null
  return videoReadyFooter({
    isSubscriber: readyIsSubscriber(prof),
    creditsRemaining: credits,
    cost,
    topic,
    durationSeconds: duration,
    appUrl: APP_URL,
    // va-r5 — a porta de entrada paga do rodape exige o predicado ESTREITO do
    // cobrador. (O valor NAO se escreve aqui, nem em comentario: a trava de
    // "nenhum preco digitado neste trecho" do guardiao irmao e literal, e
    // afrouxa-la para caber um comentario meu seria trocar uma protecao real
    // por conforto de escrita. O numero vive em lib/lifecycle/trialEntryFee.)
    // Este e-mail e o unico ponto de contato dos ~7% de entregas que chegam so
    // por e-mail (medicao fv-r5c: 33 so-e-mail + 27 stranded sem tela em 30d) —
    // essa gente nao ve NENHUMA superficie de oferta da tela.
    hasPaid: typeof prof?.has_paid === 'boolean' ? prof.has_paid : null,
    // sprint16h-e W (27/09) — plano CRU do MESMO `prof` (ja lido com has_paid/plan/
    // video_credits): a linha do Studio Ads exige plano em ADS_SUBSCRIBER_PLANS.
    plan: typeof prof?.plan === 'string' ? prof.plan.toLowerCase() : null,
    ...pelaRegra,
  })
}
/** KINEO-CREDITO-VITRINE-2612 — os números do rodapé pela regra do crédito desta conta. Vazio antes da virada. */
async function numerosPelaRegra(admin: SupabaseClient, userId: string, prof: ReadyProfile, vid: ReadyVideoRow): Promise<ReturnType<typeof numerosDoRodape>> {
  return numerosDoRodape({ custo: vid?.credits_used, qualidade: vid?.quality_mode, segundos: vid?.duration }, await regrasDoEmail(admin, userId, readyIsSubscriber(prof)))
}

/** A rota de status já mandou o "⚡ Your Short is ready" deste render? Fail-closed
 *  como o #4: erro na consulta = não manda (perder um e-mail custa um clique;
 *  mandar dois no mesmo segundo custa a confiança). */
async function statusRouteAlreadyEmailed(admin: SupabaseClient, userId: string, renderId: string): Promise<'sent' | 'none' | 'lookup_failed'> {
  const { data, error } = await admin
    .from('events')
    .select('id')
    .eq('name', STATUS_READY_STAMP)
    .eq('user_id', userId)
    .eq('metadata->>render_id', renderId)
    .limit(1)
  if (error) {
    console.error(`[stranded] status-stamp lookup failed render=${renderId.slice(0, 8)}: ${error.message}`)
    return 'lookup_failed'
  }
  return (data ?? []).length > 0 ? 'sent' : 'none'
}

function readyText(videoUrl: string, fullFilm: { text: string } | null = null): string {
  return `Your video is ready. 🎬

You started a film on Kineo and we finished it for you — scenes, voiceover, captions and music, all assembled. Watch and download it here:

${videoUrl}
${fullFilm?.text ?? ''}

Ready for the next one? ${APP_URL}/studio

Post it somewhere? Paste the link in the app afterwards and you get +3 credits back.

— Kineo`
}

function readyHtml(videoUrl: string, userId: string, footer: VideoReadyFooter, fullFilm: { html: string } | null = null): string {
  return `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1e293b;line-height:1.6">
  <p style="font-size:18px"><b>Your video is ready 🎬</b></p>
  <p>You started a film on Kineo and we finished it for you — scenes, voiceover, captions and music, all assembled.</p>
  <p style="margin:26px 0"><a href="${videoUrl}" style="background:${fullFilm ? 'transparent' : '#2997ff'};color:${fullFilm ? '#176dbb' : '#ffffff'};border:${fullFilm ? '1px solid #cbd5e1' : 'none'};padding:13px 24px;border-radius:10px;text-decoration:none;font-weight:bold">Watch my video &rarr;</a></p>
  ${fullFilm?.html ?? ''}
  <!-- rodapé do #24 foi desenhado para fundo escuro (strong em #fff): cartão escuro aqui, senão o saldo some no branco -->
  <div style="background:#161618;color:#fff;padding:4px 20px 20px;border-radius:12px;margin:0 0 6px">${footer.html}</div>
  <p style="color:#64748b;font-size:13px;margin-top:18px">Post it somewhere? Paste the link in the app afterwards and you get +3 credits back.</p>
  <p style="color:#64748b;font-size:13px">— Kineo</p>
</div>
${emailFooterHtml(userId)}`
}

type Novo2412 = { simples: boolean; mail: EmailFilme2412 | null; resendId?: string | null }

/** O e-mail novo com o rodapé de hoje. null (desligado ou sem filme) = o e-mail de hoje, abaixo. */
function readyMail2412(email: string, userId: string, vid: { id?: unknown; title?: string | null; topic?: string | null; thumbnail_url?: string | null }, rawUrl: string, footer: VideoReadyFooter, fullFilm: { text: string; html: string } | null, curto = false, simples = false): EmailFilme2412 | null {
  if (!emailFilme2412Ligado(email)) return null
  const chave = simples && typeof vid.id === 'string' ? chaveDoFilme(vid.id, userId) : null
  if (simples && !chave) return null
  return emailFilme2412({
    chave,
    appUrl: APP_URL, videoId: typeof vid.id === 'string' ? vid.id : null, title: vid.title, topic: vid.topic, frameUrl: vid.thumbnail_url, rawUrl,
    depois: `${fullFilm?.html ?? ''}${footer.html}
    <p style="color:#94a3b8;font-size:13px;margin:18px 0 0">Post it somewhere? Paste the link in the app afterwards and you get +3 credits back.</p>
    ${emailFooterHtml(userId, 'dark')}`,
    depoisTexto: `${fullFilm?.text ?? ''}\nPost it somewhere? Paste the link in the app afterwards and you get +3 credits back.\n`,
    curto, rodape: emailFooterHtml(userId, 'dark'), // AVISO-CURTO-2712
  })
}

// Uma entrega, um resend_id. Só o recibo de envio entra no denominador do painel.
function readyStamps(marker: string, genId: string, userId: string, videoId: string, renderId: string, resendId?: string | null) {
  return [
    { user_id: userId, name: marker, session_id: genId, metadata: { render_id: renderId, email: 'delivery' } },
    { user_id: userId, name: STATUS_READY_STAMP, path: '/api/cron/finish-stranded-renders',
      metadata: { render_id: renderId, video_id: videoId, source_video_id: videoId, resend_id: resendId ?? null,
        email_version: VOLTA_EMAIL_3012, aviso_curto: VOLTA_EMAIL_3012, subscriber: false, publish_pack: false,
        film15_full_offer: false, footer: null, trial_door: false, ads_line: false } },
  ]
}

async function sendEmail(to: string, userId: string, subject: string, text: string, html: string, ready?: { db: SupabaseClient; renderId: string }, novo?: Novo2412): Promise<boolean> {
  try {
    if (novo?.simples && !novo.mail) return false
    const post = (key?: string) => fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', ...(key ? { 'Idempotency-Key': key } : {}) },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to,
        reply_to: 'joseph@usekineo.com',
        ...(novo?.simples ? novo.mail : {
          subject: novo?.mail?.subject ?? subject,
          text: (novo?.mail?.text ?? text) + emailFooterText(userId),
          html: novo?.mail?.html ?? html,
          headers: unsubscribeHeaders(userId),
        }),
      }),
    })
    const res = ready ? await sendReadyOnce(ready.db, userId, ready.renderId, post) : await post()
    if (novo && res?.ok) novo.resendId = await idDoEnvio(res)
    return res?.ok === true
  } catch {
    return false
  }
}

// ═══ sprint-assinaturas #14 (04/09) — O CLIQUE QUE MORREU COM A ABA ══════════
// Medido em produção (14 dias, contas externas): 407 cliques em gerar; 25
// deles, de 21 PESSOAS, não deixaram um único registro no servidor — nem
// claim, nem despacho, nem erro, nem recusa. 19 dessas 21 pessoas NUNCA
// receberam um filme da Kineo na vida. Quando tudo vai bem o claim nasce 20s
// depois do clique (p90 60s); a mediana de tempo até essas pessoas saírem da
// tela é de 7 SEGUNDOS. A janela de vulnerabilidade tem 20 segundos de largura
// e 13 das 25 saíram dentro dela. Nada foi cobrado — e nada foi entregue.
// O par generation_attempt_opened / _closed (a caixa-preta da rota de geração)
// torna isso visível pela primeira vez; esta fase é o que a casa FAZ com a
// informação: um aviso honesto, uma vez só, para quem ficou sem filme nenhum.
const ATTEMPT_OPENED_EVENT = 'generation_attempt_opened'
const ATTEMPT_CLOSED_EVENT = 'generation_attempt_closed'
const ATTEMPT_LOST_EVENT = 'attempt_lost_rescue_sent'
/** Carimbo de MEDIÇÃO: nasce quando o interruptor de envio está desligado.
 *  Nome próprio de propósito — `attempt_lost_rescue_sent` quer dizer "a carta
 *  saiu", e não pode passar a querer dizer "a carta sairia". */
const ATTEMPT_LOST_CANDIDATE_EVENT = 'attempt_lost_rescue_candidate'
/** O sinal de perda que existe para TODOS os motores (o par aberto/fechado
 *  acima só é emitido pelo cinematográfico — ver o bloco da Fase 5). É o mesmo
 *  evento que a `/api/next-action` usa para decidir o estado `attempt_lost`. */
const ATTEMPT_LOSS_SIGNAL_EVENT = 'video_generation_started'
/** Erros que provam que a pessoa FOI AVISADA. Quem viu uma tela de falha não
 *  recebe esta carta: ela diz "nothing was ever made", e para quem teve erro
 *  explícito quem responde é a campanha de failure-recovery, não esta. */
const ATTEMPT_ERROR_EVENTS = ['generation_stage_error', 'video_generation_failed'] as const
/** ⛔ INTERRUPTOR DO ENVIO — `false` = a fase MEDE e não manda nada.
 *  Nasceu desligado de propósito (rotina madrugada-produto de 08/09, cujo
 *  limite escrito é "nenhum e-mail sai"): o detector estava cego desde 04/09 e
 *  a coorte real nunca tinha sido vista, então ligar o envio e o detector no
 *  mesmo commit mandaria a primeira carta da história para uma lista que
 *  ninguém conferiu. Com `false` cada candidato vira uma linha
 *  `attempt_lost_rescue_sent` com `sent:false, would_send:true` — dá para
 *  contar quem receberia, por nome, antes de qualquer carta sair.
 *  Para ligar: trocar esta palavra por `true`. É a única mudança necessária. */
// KINEO-2026-09-08 — ligada pelo fundador ("aprovado"): a carta de socorro sai de verdade.
const ATTEMPT_LOST_SEND_ENABLED = true
// 20 min de piso: mais que o dobro do p90 até o claim (60s), com folga para
// qualquer lentidão do fornecedor. Teto de 24h: depois disso o aviso deixa de
// ser socorro e vira spam.
const ATTEMPT_LOST_MIN_AGE_MS = 20 * 60 * 1000
const ATTEMPT_LOST_MAX_AGE_MS = 24 * 60 * 60 * 1000
const MAX_ATTEMPT_LOST_PER_RUN = 10

function attemptLostText(startUrl: string, topic: string | null): string {
  const linha = topic
    ? `You started a film on Kineo about "${topic}" and it never got off the ground.`
    : 'You started a film on Kineo and it never got off the ground.'
  return `${linha}

The tab closed before our engine picked the job up, so nothing was ever made — and nothing was charged. Your credits are exactly where they were.

It takes one click to start it again, and this time you can close the tab: we email you the moment the film is done.

Start it again: ${startUrl}

— Kineo`
}

function attemptLostHtml(startUrl: string, topic: string | null, userId: string): string {
  const linha = topic
    ? `You started a film on Kineo about <b>${escapeHtmlAttr(topic)}</b> and it never got off the ground.`
    : 'You started a film on Kineo and it never got off the ground.'
  return `
<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1e293b;line-height:1.6">
  <p style="font-size:18px"><b>Your film never started 🎬</b></p>
  <p>${linha}</p>
  <p>The tab closed before our engine picked the job up, so nothing was ever made — and <b>nothing was charged</b>. Your credits are exactly where they were.</p>
  <p>It takes one click to start it again, and this time you can close the tab: we email you the moment the film is done.</p>
  <p style="margin:26px 0"><a href="${startUrl}" style="background:#2997ff;color:#ffffff;padding:13px 24px;border-radius:10px;text-decoration:none;font-weight:bold">Start it again &rarr;</a></p>
  <p style="color:#64748b;font-size:13px">— Kineo</p>
</div>
${emailFooterHtml(userId)}`
}

// O tema vem do texto que a PRÓPRIA pessoa escreveu; escapa antes de entrar no
// HTML do e-mail, sempre.
function escapeHtmlAttr(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// ═══ sprint-assinaturas #4 (02/09) — O E-MAIL "YOUR VIDEO IS READY" SAÍA 16
// VEZES PARA A MESMA PESSOA. Medido no banco (externos, desde 20/08): 74
// e-mails DUPLICADOS de "Your video is ready 🎬" para 14 pessoas — uma trial
// (1948c6fa, 01/09) recebeu 16 cópias, uma a cada 15 min, das 09:45 às 13:45;
// outras 14, 14, 13, 7, 5. TODOS os 9 resgates do Kineo 1 (Fase 3) saíram
// repetidos. O dedupe era um lookup EM LOTE (`.in('session_id', [...200 ids])`)
// cujo erro era ignorado (`const { data } = …`) e cujo resultado alimentava um
// Set; quando o lote falha ou vem incompleto, o Set fica vazio e a rodada
// reenvia para todo mundo — e a rodada seguinte de novo, até a geração sair da
// janela de 20h. Primeiro filme entregue + 16 spams = a pior primeira
// impressão possível, no exato minuto em que a pessoa mais perto de assinar.
// Regra nova, antes de QUALQUER envio: consulta DIRETA por esta geração
// (um `.eq`, sem lista), fail-closed — erro na consulta = NÃO envia (perder um
// e-mail custa um clique; mandar 16 custa o cliente). Quando a consulta direta
// acha um marcador que o lote não tinha, grava `stranded_dedupe_miss` com o
// tamanho do lote e o erro do lote, para a próxima rodada ler a causa em SQL.
type DedupeVerdict = { send: boolean; reason: 'clear' | 'already_sent' | 'lookup_failed' }

async function alreadySentDirect(
  admin: SupabaseClient,
  args: { eventName: string; genId: string; userId: string; batchHad: boolean; batchSize: number; batchError: string | null },
): Promise<DedupeVerdict> {
  const { data, error } = await admin
    .from('events')
    .select('id')
    .eq('name', args.eventName)
    .eq('session_id', args.genId)
    .limit(1)
  if (error) {
    console.error(`[stranded] dedupe lookup failed gen=${args.genId.slice(0, 8)} event=${args.eventName}: ${error.message}`)
    return { send: false, reason: 'lookup_failed' }
  }
  const found = (data ?? []).length > 0
  if (found && !args.batchHad) {
    console.warn(`[stranded] dedupe MISS gen=${args.genId.slice(0, 8)} event=${args.eventName} batch=${args.batchSize} batchError=${args.batchError ?? 'none'}`)
    await admin.from('events').insert({
      user_id: args.userId,
      name: 'stranded_dedupe_miss',
      session_id: args.genId,
      path: '/api/cron/finish-stranded-renders',
      metadata: { event: args.eventName, batch_size: args.batchSize, batch_error: args.batchError },
    })
  }
  return found ? { send: false, reason: 'already_sent' } : { send: true, reason: 'clear' }
}

// KINEO-FILME-RAPIDO-1710 — o cron passou a rodar a cada 1 min (vercel.json; eram 5) com limiares de 90 s (lib/strandedRescue).
// Uma rodada lenta (3 composes em processo) passaria do minuto: a trava garante UMA rodada por vez (lib/cronLease). Erro de [KINEO-FILME-RAPIDO-1710]
// banco na trava = esta rodada não roda (o próximo minuto tenta). O compose continua idempotente por si (claim determinístico). [KINEO-FILME-RAPIDO-1710]
const STRANDED_RUN_LEASE_MS = (maxDuration + 15) * 1000 // KINEO-FILME-RAPIDO-1710
export async function GET(req: NextRequest) { // KINEO-FILME-RAPIDO-1710 — a trava (uma rodada por vez) por fora; a rodada de sempre em rodadaDoResgate
  const inicioDaRodada3011 = Date.now() // KINEO-VELOCIDADE-3011 — o relógio da rodada (a cauda nunca passa de maxDuration/2)
  const montadosAgora3011: FilmeDoCron[] = [] // KINEO-VELOCIDADE-3011 — os filmes que ESTA rodada montou
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) // KINEO-FILME-RAPIDO-1710
  if (req.headers.get('x-kineo-um-filme')) {
    if (!alvos3112.has(req)) return NextResponse.json({}, { status: 403 })
    return rodadaDoResgate(req)
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL // KINEO-FILME-RAPIDO-1710
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY // KINEO-FILME-RAPIDO-1710
  if (!url || !secret || !RESEND_API_KEY) return rodadaDoResgate(req) // as mesmas recusas de sempre, lá dentro // KINEO-FILME-RAPIDO-1710
  const trava = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } }) // KINEO-FILME-RAPIDO-1710
  const vez = await tomarVezDoCron(trava, 'finish-stranded-renders', STRANDED_RUN_LEASE_MS) // KINEO-FILME-RAPIDO-1710
  if (!vez.ok) { // KINEO-FILME-RAPIDO-1710
    console.log(`[stranded] rodada pulada: ${vez.motivo}`) // KINEO-FILME-RAPIDO-1710
    return NextResponse.json({ skipped: vez.motivo }) // KINEO-FILME-RAPIDO-1710
  } // KINEO-FILME-RAPIDO-1710
  let resposta3011: NextResponse // KINEO-VELOCIDADE-3011
  try { // KINEO-FILME-RAPIDO-1710
    if ((await import('@/lib/perrengue/offer')).DODO_PRODUCT_BR) {
      const retry = async () => {
        try { await (await import('@/lib/perrengue/fulfillment')).recover(trava) }
        catch { console.warn('[br-film] pending recovery') }
      }
      const { depoisDaResposta } = await import('@/lib/posResposta')
      if (!depoisDaResposta('br-film', retry)) await retry()
    }
    // An acknowledged paid intent can predate its first cinematic claim. Retry it even when the buyer closed the tab.
    // Bounded to one leased launch; its frozen screenplay/generation id prevent another film or another scene charge.
    try { await retryPaidFilmCompleteIntents(trava, req.nextUrl.origin) }
    catch { console.warn('[stranded] complete-film retry deferred until the next run') }
    resposta3011 = await rodadaDoResgate(req, montadosAgora3011, inicioDaRodada3011) // KINEO-VELOCIDADE-3011 — era: return await rodadaDoResgate(req) // KINEO-FILME-RAPIDO-1710
    // O limite desta leitura não se aplica ao resgate normal nem à liberação da vez.
    const limite = AbortSignal.timeout(15_000)
    const prazos = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => fetch(input, { ...init, signal: limite }) } })
    await prazosDoRobo3112(prazos, secret).catch(() => console.warn('[stranded] prazo Vidu indisponível'))
  } finally { // KINEO-FILME-RAPIDO-1710
    await vez.liberar() // KINEO-FILME-RAPIDO-1710
  } // KINEO-FILME-RAPIDO-1710
  // KINEO-VELOCIDADE-3011 — a cauda, JÁ SEM A TRAVA (a rodada do minuto seguinte não é pulada): o filme montado agora fica pronto no Creatomate em // KINEO-VELOCIDADE-3011
  // 25-30 s; cutucá-lo aos 35 s entrega ~1 min antes da rodada seguinte. Só cutuca status (idempotente: portão compare-and-set, videos_render_id_unique). // KINEO-VELOCIDADE-3011
  if (montadosAgora3011.length > 0) { // KINEO-VELOCIDADE-3011
    const cauda = await cutucadaCedo({ inicioDaRodada: inicioDaRodada3011, maxDurationCronS: maxDuration, filmes: montadosAgora3011, agora: Date.now, dormir: (ms) => new Promise((r) => setTimeout(r, ms)), cutucar: async (f) => corpoDaCutucada(await composeStatusGet(new NextRequest(`${APP_URL}/api/compose/status/${f.renderId}`, { headers: serviceHeaders(f.userId) }), { params: { renderId: f.renderId } })) }) // KINEO-VELOCIDADE-3011
    console.log(`[stranded] KINEO-VELOCIDADE-3011 cauda: ${cauda.motivo} cutucados=${cauda.cutucados} cutucadas=${cauda.cutucadas} rodada=${cauda.fimMs}ms (teto ${maxDuration * 500}ms)`) // KINEO-VELOCIDADE-3011
  } // KINEO-VELOCIDADE-3011
  if (TAKE2_ASSINANTE_0201 !== 'off') {
    const recover = async () => {
      const { data } = await trava.from('take2_runs').select('generation').in('state', ['writing','filming']).limit(1)
      if (!data?.length) return
      const { reconcileTakes } = await import('@/lib/freeRedo/take2Server')
      await reconcileTakes(trava, async (owner, renderId) => {
        const request = new NextRequest(APP_URL + '/api/compose/status/' + encodeURIComponent(renderId), { headers: serviceHeaders(owner) })
        await composeStatusGet(request, { params: { renderId } })
      })
    }
    const { depoisDaResposta } = await import('@/lib/posResposta')
    if (!depoisDaResposta('take2', recover)) await recover().catch(() => {})
  }
  return resposta3011 // KINEO-VELOCIDADE-3011
} // KINEO-FILME-RAPIDO-1710
async function rodadaDoResgate(req: NextRequest, montadosAgora3011: FilmeDoCron[] = [] /* KINEO-VELOCIDADE-3011 */, inicioDaRodada3011: number = Date.now() /* KINEO-VELOCIDADE-3011 — o relógio da rodada, para o teto da 2ª cutucada */): Promise<NextResponse> { // KINEO-FILME-RAPIDO-1710 — era: export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!RESEND_API_KEY) return NextResponse.json({ error: 'RESEND_API_KEY missing' }, { status: 503 })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !secret) return NextResponse.json({ error: 'Supabase env missing' }, { status: 503 })
  const admin = createAdminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })

  const now = Date.now()
  const minIso = new Date(now - MAX_AGE_MS).toISOString()
  const maxIso = new Date(now - MIN_AGE_MS).toISOString()

  const alvo = alvos3112.get(req)
  // Inclui reservas sem claim settled e fora da janela normal de 20h do cron.
  if (!alvo) {
    try {
      const { error } = await admin.rpc('second_free_expire_0201')
      if (error) console.warn('[second-free] expiry unavailable', error.message)
    } catch { console.warn('[second-free] expiry unavailable') }
  }
  if (!alvo) {
    const resume = async () => Promise.allSettled([
      import('@/lib/filaLimpa0101').then(m => m.resumeCopies(admin)),
      import('@/lib/creatomateUsage0101').then(m => m.repairUsage(admin)),
    ])
    await import('@/lib/posResposta').then(m => {
      if (!m.depoisDaResposta('clean-copy', resume)) void resume()
    }).catch(() => console.warn('[clean-copy] resume unavailable'))
  }
  const { data: claims, error: claimErr } = alvo
    ? { data: Date.parse(alvo.linha.created_at) >= Date.parse(minIso) ? [alvo.linha] : [], error: null }
    : await admin
    .from('events')
    .select('user_id, session_id, created_at, metadata')
    .eq('name', CINEMATIC_CLAIM_EVENT)
    .gte('created_at', minIso)
    .lte('created_at', maxIso)
    .order('created_at', { ascending: false })
    .limit(200)
  if (claimErr) {
    console.error('[stranded] claim query failed:', claimErr.message)
    return NextResponse.json({ error: 'claim query failed' }, { status: 500 })
  }

  const pedidos = !alvo && claims && claims.length < 200
    ? [...claims, ...(await jovensEscondidos(admin, maxIso)).slice(0, 200 - claims.length)]
    : claims ?? []
  // Corridas já encerradas pelos motores podem ter saído das 20 h ou dos 200 mais recentes.
  // De dez em dez minutos e só nas últimas 48 h: a leitura não pode crescer com o banco. A seleção não autoriza estorno: o claim será verificado de novo.
  const presas = alvo || new Date().getUTCMinutes() % 10 ? [] : (await admin.from('events').select('user_id, session_id, created_at, metadata')
    .eq('name', CINEMATIC_CLAIM_EVENT).gte('created_at', new Date(Date.now() - 48 * 3_600_000).toISOString()).lte('created_at', maxIso)
    .eq('metadata->>status', 'settled')
    .eq('metadata->response->kling4_trial->gemini_queda->>sem_kling4', 'corrida_sem_clipe')
    .order('created_at', { ascending: true }).limit(20)).data ?? []
  const lote = [...presas, ...pedidos.filter(p => !presas.some(r =>
    r.user_id === p.user_id && r.session_id === p.session_id))].slice(0, 200)
  const candidates = lote.filter((row) => {
    if (alvo && (row.user_id !== alvo.userId || row.session_id !== alvo.generationId)) return false
    const md = row.metadata as Record<string, unknown> | null
    return md && md.status === 'settled'
  })
  // ⚠️ sprint-assinaturas #10 (06/09) — AQUI HAVIA UM `return` CEDO, e ele
  // pulava TAMBEM as fases 3 e 4, que nao dependem de claim cinematografico
  // nenhum. Consequencia medida: o Kineo 1 — o motor mais usado da casa — so
  // era resgatado quando, POR ACASO, existia um claim cinematografico settled
  // na mesma janela de 12min-20h. Sem nenhum, a rodada inteira ia embora sem
  // olhar um unico render do caminho compose. Agora a saida cedo virou
  // marcador: o laco abaixo nao roda com `candidates` vazio (ele ja e um
  // for sobre a lista) e as fases seguintes rodam SEMPRE.
  const noCinematicClaims = candidates.length === 0

  // Dedupe/attempt bookkeeping por geração.
  const genIds = candidates.map((c) => c.session_id).filter((s): s is string => !!s)
  if (alvo && !candidates.length) return NextResponse.json({ checked: 0 })
  const contexto = { route: '/api/cron/finish-stranded-renders', table: 'events' }
  const { data: markerRows, error: markerErr } = alvo
    ? await readAll(() => admin.from('events').select('id, name, session_id, metadata, created_at')
      .eq('user_id', alvo.userId).eq('session_id', alvo.generationId)
      .in('name', [RESCUE_EVENT, ATTEMPT_EVENT, READY_EVENT, FAST_READY_EVENT, COMPOSED_EVENT, OUTCOME_EVENT,
        CINEMATIC_CLIENT_POLL_EVENT, PENDING_RACE_EVENT, CINEMATIC_CLAIM_EVENT, PRESENCA,
        'compose_submission_claim', 'recibo_fim_3112']), contexto)
    : await readAll(() => admin.from('events').select('name, session_id, metadata, created_at')
      .in('name', [RESCUE_EVENT, ATTEMPT_EVENT, READY_EVENT, FAST_READY_EVENT, COMPOSED_EVENT, OUTCOME_EVENT, CINEMATIC_CLIENT_POLL_EVENT])
      .in('session_id', genIds.slice(0, 200)), contexto)
  if (alvo) {
    // Revalida o estado após adquirir a vez, inclusive se outra chamada acabou entre as duas leituras.
    const atual = markerRows?.find(m => 'id' in m && m.id === alvo.linha.id)
    if (markerErr || !atual || atual.metadata?.authority !== alvo.linha.metadata.authority ||
        (alvo.recibo && markerRows?.some(m => 'id' in m && m.id === alvo.recibo))) return NextResponse.json({ checked: 0 })
  }
  // sprint-assinaturas #4 — o erro deste lote era engolido; agora vai pro log e
  // viaja no `stranded_dedupe_miss` quando o lookup direto pega o que o lote perdeu.
  const markerBatchError = markerErr ? markerErr.message.slice(0, 200) : null
  if (markerErr) console.error(`[stranded] marker batch lookup failed (${genIds.length} gens): ${markerErr.message}`)
  const rescued = new Set<string>()
  const readySent = new Set<string>()
  const attempts = new Map<string, number>()
  // sprint-assinaturas #7 — desfechos por geração: só compose_error_4xx libera
  // a tentativa extra; qualquer outro desfecho (ou nenhum) mantém o teto de 2.
  const outcomes = new Map<string, { total: number; only4xx: boolean }>()
  const composedRender = new Map<string, string | null>()
  const lastPoll = new Map<string, number>() // KINEO-RESGATE-RAPIDO — última batida de vida da aba por geração
  // KINEO-FILME-RAPIDO-1710 — corridas pendentes (409) por geração; leitura que falha = mapa vazio = a conta de antes.
  const pendingRaces = new Map<string, number>() // KINEO-FILME-RAPIDO-1710
  if (alvo) {
    pendingRaces.set(alvo.generationId, (markerRows ?? []).filter(m => m.name === PENDING_RACE_EVENT).length)
  } else if (genIds.length > 0) { // KINEO-FILME-RAPIDO-1710
    const { data: raceRows, error: raceErr } = await admin.from('events').select('session_id').eq('name', PENDING_RACE_EVENT).in('session_id', genIds.slice(0, 200)).limit(1000) // KINEO-FILME-RAPIDO-1710
    if (raceErr) console.warn('[stranded] pending-race lookup failed:', raceErr.message) // KINEO-FILME-RAPIDO-1710
    for (const r of raceRows ?? []) { const sid = (r as { session_id?: string | null }).session_id; if (sid) pendingRaces.set(sid, (pendingRaces.get(sid) ?? 0) + 1) } // KINEO-FILME-RAPIDO-1710
  } // KINEO-FILME-RAPIDO-1710
  const ownAttempts = (sid: string) => Math.max(0, (attempts.get(sid) ?? 0) - (pendingRaces.get(sid) ?? 0)) // KINEO-FILME-RAPIDO-1710
  for (const m of markerRows ?? []) {
    const sid = m.session_id as string | null
    if (!sid) continue
    if (m.name === CINEMATIC_CLIENT_POLL_EVENT) { const t = Date.parse(String((m as { created_at?: string }).created_at ?? '')); if (Number.isFinite(t)) lastPoll.set(sid, Math.max(lastPoll.get(sid) ?? 0, t)); continue }
    if (m.name === RESCUE_EVENT) rescued.add(sid)
    // sprint-assinaturas #25 — o aviso da Fase 3 (fast) também conta: 3 filmes
    // em 14d receberam Fase 3 + Fase 2 = dois avisos para o mesmo render.
    else if (m.name === READY_EVENT || m.name === FAST_READY_EVENT) readySent.add(sid)
    else if (m.name === ATTEMPT_EVENT) attempts.set(sid, (attempts.get(sid) ?? 0) + 1)
    else if (m.name === OUTCOME_EVENT) {
      const oc = String((m as { metadata?: { outcome?: unknown } }).metadata?.outcome ?? '')
      const prev = outcomes.get(sid) ?? { total: 0, only4xx: true }
      outcomes.set(sid, { total: prev.total + 1, only4xx: prev.only4xx && /^compose_error_4\d\d$/.test(oc) })
    }
    else if (m.name === COMPOSED_EVENT) {
      const rid = (m as { metadata?: { render_id?: unknown } }).metadata?.render_id
      composedRender.set(sid, typeof rid === 'string' && rid.length > 0 ? rid : null)
    }
  }

  let checked = 0
  let composed = 0
  let ready = 0
  let rescuedCount = 0
  // sprint-assinaturas #17 — `error` = a frase que o compose devolveu. Ate hoje
  // so o status viajava no stranded_outcome e a causa do 503 do wummm709 so
  // existia no log da Vercel (que expira). Agora fica no banco, ao lado.
  const results: Array<{ generation: string; outcome: string; error?: string }> = []

  const abas = alvo ? null : await abasDoLote(admin, candidates)
  for (const claim of candidates) {
    const genId = claim.session_id as string | null
    const userId = claim.user_id as string | null
    if (!genId || !userId) continue
    const md = claim.metadata as Record<string, unknown>
    checked++
    const gen8 = genId.slice(0, 8)
    // KINEO-RESGATE-RAPIDO-2026-09-19 — aba viva (batida nos últimos CLIENT_ALIVE_MS) monta sozinha; o cron espera.
    const pessoa = { userId, generationId: genId }
    const jovem = Date.parse(claim.created_at) > Date.parse(maxIso)
    const viva = clientStillAlive(lastPoll.get(genId), now)
    if (alvo) {
      const aba = markerRows?.find(m => 'id' in m && m.id === presencaId(pessoa))
      if (!aba?.metadata?.escondida && (viva || clientStillAlive(Date.parse(aba?.created_at ?? ''), Date.now()))) continue
    }
    const escondida = abas?.get(presencaId(pessoa))
    if (!alvo && !escondida) {
      if (escondida === false) continue
      if (clientStillAlive(lastPoll.get(genId), now)) { results.push({ generation: gen8, outcome: 'client_alive' }); continue }
      if (jovem) continue
    }

    const claimRenderId = typeof md.render_id === 'string' && md.render_id.length > 0 ? md.render_id : null
    const ourRenderId = composedRender.has(genId) ? composedRender.get(genId) ?? null : null
    const weComposed = composedRender.has(genId)
    if (alvo && ourRenderId && alvo.render !== ourRenderId) continue
    const renderId = alvo ? alvo.render : ourRenderId ?? claimRenderId

    // O usuário terminou SOZINHO (voltou, resume completou)? Então ele estava
    // presente e JÁ VIU — não compor de novo, não mandar e-mail.
    //
    // ═══ sprint-assinaturas #3 (02/09) — "TERMINOU SOZINHO" ERA "FEZ QUALQUER
    // VÍDEO". A pergunta antiga era `videos.status=completed AND created_at >=
    // claim.created_at` para o MESMO USUÁRIO — sem olhar QUAL vídeo. Quem tinha
    // um cinematic encalhado (cenas prontas na fal, compose nunca chamado) e
    // fazia OUTRO vídeo enquanto esperava — um Kineo 1 de 3cr, por exemplo —
    // fazia o cron declarar o encalhado como entregue, pular a Fase 1 para
    // sempre, e o refund-sweep estornar 2h depois com
    // 'cinematic_abandoned_no_delivery'. Medido (14d, externos): 4 dos 21
    // estornos têm exatamente esta assinatura — authorized_completed_urls 0/N
    // (o cron NUNCA conferiu a fal) e 1-2 vídeos completed do mesmo dono depois
    // do claim. Caso ba254eff (01/09 23:11, trial do chatgpt.com, celular):
    // Seedance 19cr aceito 6/6 às 23:12:52, o banner do ChatGPT o levou para
    // /studio às 23:13:47 (poll morreu), voltou às 23:25 e fez um Kineo 1 que
    // saiu às 23:28 — a partir daí o cron pulou o Seedance 8 rodadas seguidas
    // até o estorno de 01:31. Ele viu um vídeo de 3cr e perdeu o de 19cr; o
    // produto pagou a fal pelos dois. A pergunta certa é se ESTA geração foi
    // composta: o compose da aba grava `compose_submission_claim` com
    // session_id = generation_id (é o único caminho de compose para um claim
    // cinematográfico sem marcador nosso). Existe → a pessoa compôs sozinha;
    // não existe → o filme nunca foi montado, e outros vídeos do dono não
    // provam nada sobre este. Trava: o compose que NÓS invocamos (Fase 1)
    // também grava esse claim; se já houve tentativa nossa, a pergunta não se
    // aplica — o teto de 2 tentativas e o e-mail de resgate cuidam desse ramo.
    if (!weComposed && !claimRenderId && !alvo?.render && (attempts.get(genId) ?? 0) === 0) {
      const { data: ownCompose, error: ownComposeErr } = alvo
        ? { data: markerRows?.filter(m => m.name === 'compose_submission_claim'), error: null }
        : await admin
        .from('events')
        .select('id, metadata')
        .eq('name', 'compose_submission_claim')
        .eq('session_id', genId)
        .limit(1)
      if (ownComposeErr) console.warn(`[stranded] own-compose lookup failed gen=${gen8}:`, ownComposeErr.message)
      // KINEO-CENA-CLASSICA-2026-09-28 — a linha pode ser só o mutex de uma retomada de cena CLÁSSICA que não conseguiu se
      // soltar (liberação falhou duas vezes, ou a lambda morreu). Nenhum render final nasceu sob ela; lida como "a pessoa
      // compôs sozinha", o filme ficava sem entrega e sem estorno para sempre (revisão adversarial de 27/09). Não conta:
      // o compose que chamamos abaixo desfaz esse hold (409 pendente) e a rodada seguinte monta.
      if ((ownCompose ?? []).some((row) => !classicSceneRetryHoldRow((row as { metadata?: unknown }).metadata) &&
        !(row as { metadata?: { scene_failure_finalizer?: unknown } }).metadata?.scene_failure_finalizer)) {
        results.push({ generation: gen8, outcome: 'user_finished_themselves' })
        continue
      }
    }

    if (weComposed || renderId) {
      // ── Fase 2: compose já existe — empurra o status e avisa quando pronto ──
      if (readySent.has(genId)) { results.push({ generation: gen8, outcome: 'already_notified' }); continue }
      if (!renderId) { results.push({ generation: gen8, outcome: 'composed_render_id_unknown' }); continue }
    }

    // Perfil (e-mail para os avisos; contas internas ainda GANHAM o finish —
    // só não recebem e-mail).
    const { data: prof } = alvo ? { data: alvo.perfil } : await admin
      .from('profiles')
      // sprint-assinaturas #25 — has_paid/plan/video_credits decidem o rodapé.
      .select('email, email_opted_out, has_paid, plan, video_credits')
      .eq('id', userId)
      .maybeSingle()
    const email = prof?.email ?? ''
    const piloto = habilitado3112(email)
    if ((alvo || jovem || viva) && !piloto) continue
    const medir = async (etapa: string) => {
      if (piloto) await registrarFim(admin, pessoa, alvo?.quem ?? 'robo', etapa, md)
    }
    const comAviso = <T>(fn: () => Promise<T>) => noDespacho3112(() => {
      vincularFila3112(userId, genId, email)
      return fn()
    })
    const isBlocked = (!alvo || (!!renderId && !!email && !isInternalOrJunkEmail(email))) && (await readBlockedUserIds(admin, [userId])).has(userId)
    const mayEmail = !!email && !prof?.email_opted_out && !isInternalOrJunkEmail(email) && !isBlocked && !String(genId).startsWith('kids-') // KINEO-KIDS-VENDA-2010 — geração do desenho infantil vendido (kids-<run>): monta como sempre, mas quem avisa (pronto/resgate) é o passe do cron do Autopilot, na língua do pedido; nem "ready" nem "um clique para terminar" daqui

    if (renderId) {
      try {
        // KINEO-VELOCIDADE-3011 — era: uma cutucada; a que roda o juiz do grátis volta "pending" e o filme esperava o minuto seguinte (120 s). // KINEO-VELOCIDADE-3011
        if (alvo) {
          for (let n = 0; n < 4 && Date.now() - inicioDaRodada3011 < 210000; n++) {
            if (!await podeSeguir(admin, pessoa)) break
            if (alvo.quem === 'aviso_creatomate' && Date.now() - inicioDaRodada3011 >= 210000) break
            const status = await corpoDaCutucada(await composeStatusGet(
              new NextRequest(`${APP_URL}/api/compose/status/${renderId}`, { headers: { ...serviceHeaders(userId), 'x-kineo-fim-3112': '1' } }),
              { params: { renderId } }))
            const fase = (status as { phase?: unknown } | null)?.phase
            if (fase === 'done' || fase === 'failed') alvo.terminal = true
            if (alvo.quem === 'aviso_creatomate' && (fase === 'processing' || fase === 'composing')) {
              // Até o GET virar, compose/status também traduz o processamento do fornecedor como composing.
              if (pedeSegundaCutucada(status)) await medir('revisao_pendente')
              const espera = (n + 1) * 2000
              if (n === 3 || Date.now() - inicioDaRodada3011 + espera >= 210000) break
              await new Promise(r => setTimeout(r, espera))
              continue
            }
            if (!pedeSegundaCutucada(status)) break
            await medir('revisao_pendente')
            if (n > 0 && n < 3) await new Promise(r => setTimeout(r, 3000))
          }
        } else await cutucarComSegunda(async () => corpoDaCutucada(await composeStatusGet(new NextRequest(`${APP_URL}/api/compose/status/${renderId}`, { headers: serviceHeaders(userId) }), { params: { renderId } })), () => cabeCutucada(inicioDaRodada3011, Date.now(), maxDuration) && velocidadeLigada(CUTUCADA_DUPLA_3011, email), async () => comPrazo(composeStatusGet(new NextRequest(`${APP_URL}/api/compose/status/${renderId}`, { headers: serviceHeaders(userId) }), { params: { renderId } }).then(corpoDaCutucada), CUTUCADA_PIOR_MS, null)) // KINEO-VELOCIDADE-3011 — [revisor 30/11] a 2ª só com folga na rodada (≤ maxDuration/2) e com prazo real de 60 s
      } catch (e) {
        console.warn(`[stranded] status poke failed for ${gen8}:`, e instanceof Error ? e.message : String(e))
      }
      const { data: vid } = await admin
        .from('videos')
        .select('id, status, video_url, final_video_url, thumbnail_url, title, topic, credits_used, duration, quality_mode')
        .eq('user_id', userId)
        .eq('render_id', renderId)
        .maybeSingle()
      const finalUrl = (vid?.final_video_url ?? vid?.video_url ?? '') as string
      if (vid?.status === 'completed' && finalUrl) {
        await medir('entregue')
        if (mayEmail) {
          // sprint-assinaturas #4 — confirmação direta antes de enviar (fail-closed).
          const verdict = await alreadySentDirect(admin, { eventName: READY_EVENT, genId, userId, batchHad: readySent.has(genId), batchSize: (markerRows ?? []).length, batchError: markerBatchError })
          if (!verdict.send) { results.push({ generation: gen8, outcome: verdict.reason === 'already_sent' ? 'already_notified_direct' : 'ready_dedupe_lookup_failed' }); continue }
          // sprint-assinaturas #25 — a rota de status (poke em modo serviço) já
          // mandou o "⚡ Your Short is ready" com rodapé? Então este seria o 2º
          // e-mail no mesmo segundo: marca como notificado e não manda.
          const statusMail = await statusRouteAlreadyEmailed(admin, userId, renderId)
          if (statusMail === 'lookup_failed') { results.push({ generation: gen8, outcome: 'ready_status_stamp_lookup_failed' }); continue }
          if (statusMail === 'sent') {
            await admin.from('events').insert({ user_id: userId, name: READY_EVENT, session_id: genId, metadata: { render_id: renderId, email: 'status_route' } })
            results.push({ generation: gen8, outcome: 'ready_notified_by_status' })
            continue
          }
          // Endereço que não recebe: três tentativas seguidas, duas a cada dez minutos, três a cada hora, e o robô para. Uma queda de três horas do e-mail não perde o aviso. O filme continua na Library.
          const { data: falhas } = await admin.from('events').select('created_at').eq('user_id', userId).eq('name', 'stranded_outcome').eq('session_id', genId)
            .contains('metadata', { outcome: 'ready_email_failed' }).order('created_at', { ascending: false }).limit(8)
          const falhou = Array.isArray(falhas) ? falhas : []
          if (falhou.length >= 8) {
            await admin.from('events').insert({ user_id: userId, name: READY_EVENT, session_id: genId, metadata: { render_id: renderId, email: 'gave_up' } })
            results.push({ generation: gen8, outcome: 'ready_email_gave_up' })
            continue
          }
          if (falhou.length >= 3 && Date.now() - Date.parse(falhou[0].created_at) < (falhou.length < 5 ? 10 : 60) * 60_000) { results.push({ generation: gen8, outcome: 'ready_email_wait' }); continue }
          const footer = readyFooterFor(prof, vid, await numerosPelaRegra(admin, userId, prof, vid)) // KINEO-CREDITO-VITRINE-2612
          const fullFilm = typeof vid.id === 'string' && film60UpsellEligible({
            plan: prof?.plan, hasPaid: prof?.has_paid, quality: vid.quality_mode, seconds: vid.duration, delivered: true,
          }) ? filmCompleteEmail({ appUrl: APP_URL, videoId: vid.id }) : null
          const simples = !readyIsSubscriber(prof)
          const novo2412: Novo2412 = { simples, mail: readyMail2412(email, userId, vid, finalUrl, footer, fullFilm && filmCompleteEmail({ appUrl: APP_URL, videoId: vid.id, dark: true }), avisoCurto2712Ligado(email, readyIsSubscriber(prof)), simples) }
          const ok = await sendEmail(email, userId, 'Your video is ready 🎬', readyText(`${APP_URL}/history?utm_source=stranded_ready`, fullFilm), readyHtml(`${APP_URL}/history?utm_source=stranded_ready`, userId, footer, fullFilm), { db: admin, renderId }, novo2412)
          if (ok) {
            if (simples) await admin.from('events').insert(readyStamps(READY_EVENT, genId, userId, vid.id, renderId, novo2412.resendId))
            else await admin.from('events').insert({ user_id: userId, name: READY_EVENT, session_id: genId, metadata: { render_id: renderId, resend_id: novo2412.resendId ?? null, email_version: novo2412.mail ? EMAIL_FILME_2412_VERSAO : null, aviso_curto: novo2412.mail && avisoCurto2712Ligado(email, readyIsSubscriber(prof)) ? AVISO_CURTO_2712_VERSAO : null, footer: footer.kind, trial_door: footer.trialDoor, has_paid: typeof prof?.has_paid === 'boolean' ? prof.has_paid : null, subscriber: readyIsSubscriber(prof), cost: vid?.credits_used ?? null, credits_remaining: prof?.video_credits ?? null, ads_line: footer.adsLine, film15_full_offer: Boolean(fullFilm), film15_offer_version: fullFilm ? FILM_COMPLETE_VERSION : null, source_video_id: fullFilm ? vid.id : null } })
            ready++
            results.push({ generation: gen8, outcome: 'ready_email_sent' })
          } else results.push({ generation: gen8, outcome: 'ready_email_failed' })
        } else {
          await admin.from('events').insert({ user_id: userId, name: READY_EVENT, session_id: genId, metadata: { render_id: renderId, email: 'skipped' } })
          results.push({ generation: gen8, outcome: 'completed_no_email' })
        }
      } else {
        await medir('montagem_pendente')
        results.push({ generation: gen8, outcome: 'render_in_progress' })
      }
      continue
    }

    // ── Fase 1: compose nunca foi invocado ──
    const attemptCount = ownAttempts(genId) // KINEO-FILME-RAPIDO-1710 — 409 pendente (a aba montando) não gasta tentativa; era: attempts.get(genId) ?? 0
    const oc = outcomes.get(genId)
    const attemptCap = oc && oc.total >= MAX_COMPOSE_ATTEMPTS && oc.only4xx
      ? MAX_COMPOSE_ATTEMPTS + EXTRA_ATTEMPT_AFTER_4XX
      : MAX_COMPOSE_ATTEMPTS
    if (attemptCount >= MAX_COMPOSE_ATTEMPTS && attemptCount < attemptCap) {
      console.log(`[stranded] gen=${gen8} extra attempt after ${oc?.total ?? 0}x compose_error_4xx (cap ${attemptCap})`)
    }
    if (attemptCount >= attemptCap && md.engine === 'second-free-0201' && !renderId) {
      const { encerrarMontagem0201 } = await import('@/lib/cinematic/refundOnRejection')
      const closed = await encerrarMontagem0201({ db: admin, secret, userId, generationId: genId })
      results.push({ generation: gen8, outcome: closed ? 'second_free_released' : 'second_free_recheck' })
      continue
    }
    if (alvo && attemptCount >= attemptCap) continue
    if (attemptCount >= attemptCap) {
      // Fallback V1: e-mail de resgate (1× por geração, pra sempre)
      if (!rescued.has(genId) && mayEmail) {
        // sprint-assinaturas #4 — confirmação direta antes de enviar (fail-closed).
        const verdict = await alreadySentDirect(admin, { eventName: RESCUE_EVENT, genId, userId, batchHad: false, batchSize: (markerRows ?? []).length, batchError: markerBatchError })
        if (!verdict.send) { results.push({ generation: gen8, outcome: verdict.reason === 'already_sent' ? 'rescue_already_sent_direct' : 'rescue_dedupe_lookup_failed' }); continue }
        // KINEO-PORTA-DE-EMAIL-2026-09-06: o rótulo `stranded_rescue` vira
        // utm_campaign; sem utm_medium=email o portão mandava cliente p/ /signup.
        const rescueUrl = composerUrl({ base: APP_URL, campaign: 'stranded_rescue' })
        const ok = await sendEmail(email, userId, 'Your AI scenes are ready — one click to finish your video 🎬', rescueText(rescueUrl), rescueHtml(rescueUrl, userId))
        if (ok) {
          await admin.from('events').insert({ user_id: userId, name: RESCUE_EVENT, session_id: genId, metadata: {} })
          rescuedCount++
          results.push({ generation: gen8, outcome: 'rescue_email_sent' })
        } else results.push({ generation: gen8, outcome: 'rescue_email_failed' })
      } else {
        results.push({ generation: gen8, outcome: 'compose_gave_up' })
      }
      continue
    }
    if (composed >= MAX_COMPOSE_PER_RUN) { results.push({ generation: gen8, outcome: 'deferred_budget' }); continue }

    if (alvo) alvo.consultado = true
    await medir('consulta_cenas')
    let paidAdvance: Kling4PaidAdvance | null = null
    if ((md.response as Record<string, unknown> | null)?.kling4_paid) {
      const verifiedPaid = await loadVerifiedCinematicClaim({ db: admin, secret, userId, generationId: genId })
      if (!verifiedPaid.ok || !verifiedPaid.claim || verifiedPaid.claim.status !== 'settled' || !kling4PaidMarker(verifiedPaid.claim)) {
        results.push({ generation: gen8, outcome: 'kling4_paid_claim_unavailable' }); continue
      }
      paidAdvance = await comAviso(() => advanceKling4PaidStatus({ db: admin, secret, userId, generationId: genId, claim: verifiedPaid.claim! }))
      if (paidAdvance.kind === 'pending') { results.push({ generation: gen8, outcome: 'kling4_paid_pending' }); continue }
    }
    let trialAdvance: Kling4TrialAdvance | null = null
    const trialEngine = kling4TrialEngineFromClaim(md.response as Record<string, unknown> | null)
    const trialMarker = (md.response as Record<string, unknown> | null)?.kling4_trial as Record<string, unknown> | undefined
    if (trialEngine === 'kling4' || trialEngine === 'seedance15_fallback' && trialMarker?.fallback_finalized === true) {
      const verified = await loadVerifiedCinematicClaim({ db: admin, secret, userId, generationId: genId })
      if (!verified.ok || !verified.claim || verified.claim.status !== 'settled') {
        results.push({ generation: gen8, outcome: 'kling4_claim_unavailable' }); continue
      }
      trialAdvance = await comAviso(() => advanceKling4TrialStatus({ db: admin, secret, userId, generationId: genId, claim: verified.claim! }))
      if (trialAdvance.kind === 'fala_perdida') { // KINEO-DIALOGO-VIRA-FALA-2412 — a aba fechou: o filme termina aqui, com o mesmo estorno, e a Library mostra a escolha
        const parado = await encerrarFilmeSemFala2412({ db: admin, secret, userId, generationId: genId, claim: trialAdvance.claim, path: '/api/cron/finish-stranded-renders' })
        if (parado.refunded > 0) await writeServerEvent({ name: 'credits_refunded', userId, path: '/api/cron/finish-stranded-renders', sessionId: genId,
          metadata: { render_id: trialAdvance.claim.resolutionReference, amount: parado.refunded, reason: 'provider_all_failed_refunded', why: 'motivo' in parado.corpo && parado.corpo.motivo === 'conteudo' ? 'content_refused' : 'dialogue_not_possible', released: true } })
        results.push({ generation: gen8, outcome: parado.voltou ? 'dialogue_not_possible_refunded' : 'dialogue_refund_pending' }); continue
      }
      if (trialAdvance.kind === 'pending') {
        results.push({ generation: gen8, outcome: 'kling4_trial_pending' }); continue
      }
    }
    const requestIds = paidAdvance?.claim.falRequestIds ?? trialAdvance?.claim.falRequestIds ?? (Array.isArray(md.fal_request_ids) ? (md.fal_request_ids as Array<string | null>) : [])
    const models = paidAdvance?.claim.falModels ?? trialAdvance?.claim.falModels ?? (Array.isArray(md.fal_models) ? (md.fal_models as string[]) : [])
    const frozenTrialFallback = kling4TrialReplacement(trialAdvance?.claim.response ?? md.response, genId) !== null
    const portaTardia0212 = frozenTrialFallback && reservaTardiaDaPorta0212(trialAdvance?.claim.response ?? md.response) // KINEO-FILME-15S-SEM-H3-0212 etapa 2 — a coleta guarda o erro real e a cena falhada ganha o reenvio do H3 direto
    const frozenPaidFallback = paidAdvance ? kling4PaidMarker(paidAdvance.claim)?.fallback_finalized === true : false
    if (requestIds.length === 0) { results.push({ generation: gen8, outcome: 'no_request_ids' }); continue }
    const sourceClaim = await loadVerifiedCinematicClaim({ db: admin, secret, userId, generationId: genId })
    if (!sourceClaim.ok || !sourceClaim.claim || sourceClaim.claim.status !== 'settled' ||
      requestIds.length !== sourceClaim.claim.falRequestIds.length || requestIds.some((id, i) =>
        id !== sourceClaim.claim!.falRequestIds[i] || models[i] !== sourceClaim.claim!.falModels[i])) {
      results.push({ generation: gen8, outcome: 'scene_snapshot_changed' }); continue
    }

    // KINEO-CENA-MORTA-2026-09-12 — a idade do claim viaja para o coletor
    // (cena na fila com 2 h+ é morta) e 'pending' velho vira rastro no banco.
    const claimAgeMin = typeof claim.created_at === 'string' ? Math.max(0, (Date.now() - new Date(claim.created_at).getTime()) / 60_000) : 0
    const rastroDaColeta: RastroDaColeta = { falhas: [], prontas: [], mortasPorIdade: [] } // KINEO-RETENTAR-CENA-1410 + KINEO-CENA-MORTA-MONTA-0311
    const recusas = recusasDaRodada()
    const collectionStartedAt = Date.now()
    let collected: ClipCollect = paidAdvance?.kind === 'ready' && paidAdvance.clips
      ? { state: 'ready', clips: paidAdvance.clips.map((c, i) => ({ requestId: c.id!, model: models[i], url: c.url! })), dead: 0 }
      : paidAdvance?.kind === 'fallback_empty'
        ? { state: 'too_few', done: 0, total: requestIds.length, dead: requestIds.length }
      : trialAdvance?.kind === 'kling_done'
      ? { state: 'ready', clips: [{ requestId: requestIds[0]!, model: models[0], url: trialAdvance.url! }], dead: 0 }
      : trialAdvance?.kind === 'fallback_empty'
        ? { state: 'too_few', done: 0, total: requestIds.length, dead: requestIds.length }
        : await collectFinishedClips(requestIds, models, claimAgeMin, rastroDaColeta, (frozenTrialFallback && !portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 2 */) || frozenPaidFallback, sourceClaim.claim.authorizedCompletedUrls, portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 4 */, recusas.observar, sourceClaim.claim.response, sourceClaim.claim.startedAt) // KINEO-RETENTAR-CENA-1410
    const collectionFinishedAt = Date.now()
    if (sourceClaim.claim.response?.ativar_vidu_3112) {
      const fim = await encerrarLongo3112({ db: admin, secret, userId, generationId: genId }, sourceClaim.claim, 'robo', rastroDaColeta.prontas)
      if (fim) {
        results.push({ generation: gen8, outcome: fim.closed ? 'block_deadline_refunded' : 'scene_finalization_pending' })
        continue
      }
    }
    if (sourceClaim.claim.response?.ativar_vidu_3112) await prontosVidu3112({ db: admin, secret, userId, generationId: genId }, sourceClaim.claim, rastroDaColeta.prontas)
    if (collected.state === 'pending' && sourceClaim.claim.response?.omni_multibloco_0612) {
      const provadas = await lembrarQueda3112({ db: admin, secret, userId, generationId: genId }, sourceClaim.claim, rastroDaColeta.falhas)
      rastroDaColeta.falhas.push(...provadas.filter(f => !rastroDaColeta.prontas.some(p => p.requestId === f.requestId)))
      if (provadas.length && rastroDaColeta.prontas.length + rastroDaColeta.falhas.length === requestIds.length)
        collected = { state: 'too_few', done: rastroDaColeta.prontas.length, total: requestIds.length, dead: rastroDaColeta.falhas.length }
    }
    if ((frozenTrialFallback || frozenPaidFallback) && rastroDaColeta.falhas.length > 0) {
      const failures = await authorizeCinematicTerminalFailures({ db: admin, secret, userId, generationId: genId,
        failed: rastroDaColeta.falhas.map(f => ({ requestId: f.requestId, model: f.model })) })
      if (!failures.ok) { results.push({ generation: gen8, outcome: 'fallback_failure_binding_pending' }); continue }
    }
    // Paid films keep every spoken word: a missing or terminal backup slot cannot drop its narration.
    if (frozenPaidFallback && (requestIds.some(id => !id) || rastroDaColeta.falhas.length > 0 || (rastroDaColeta.mortasPorIdade?.length ?? 0) > 0)) { // KINEO-CENA-MORTA-MONTA-0311: cena morta por idade também cala fala paga
      collected = { state: 'too_few', done: rastroDaColeta.prontas.length, total: requestIds.length,
        dead: requestIds.length - rastroDaColeta.prontas.length }
    }
    // KINEO-BLOCO-PERDIDO-2612 — o filme em blocos não é montado com um bloco a menos: refaz uma vez (logo abaixo) ou devolve os créditos. Bloco ainda na fila continua esperando.
    const blocoPerdido2612 = faltaBloco2612(sourceClaim.claim.response, rastroDaColeta.prontas.length, requestIds.length)
    if (blocoPerdido2612 && collected.state === 'ready') collected = { state: 'too_few', done: rastroDaColeta.prontas.length, total: requestIds.length, dead: collected.dead }
    // One surviving fallback scene can fill the 15s timeline. Pending jobs still wait, and no fourth POST is allowed.
    if (frozenTrialFallback && !portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 3: a porta paga não monta 1 de 3 */ && collected.state === 'too_few' && rastroDaColeta.prontas.length > 0) {
      collected = { state: 'ready', clips: rastroDaColeta.prontas, dead: collected.dead }
    }
    if (collected.dead > 0) console.log(`[stranded] gen=${gen8} dead_scenes=${collected.dead} age=${Math.round(claimAgeMin)}min`)
    // KINEO-RETENTAR-CENA-1410 — cena terminada com erro retentável: refaz ANTES de decidir too_few (estorno) ou montar com N-1.
    if (rastroDaColeta.falhas.length > 0 && !(blocoPerdido2612 && (rastroDaColeta.mortasPorIdade?.length ?? 0) > 0) /* KINEO-BLOCO-PERDIDO-2612 — bloco morto por idade não é falha confirmada: o filme já não sai */ && (!frozenTrialFallback || portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 2 */) && !paidAdvance) { // KINEO-RETENTAR-CENA-1410
      const retentativa = await comAviso(async () => await retentarCenasDoFilme({ admin, secret, userId, genId, claimCreatedAt: claim.created_at, claimAgeMin, rastro: rastroDaColeta })) // KINEO-RETENTAR-CENA-1410
      if (retentativa.segurar) { results.push({ generation: gen8, outcome: `scene_retry_wait:${retentativa.reenviadas}/${requestIds.length}` }); continue } // KINEO-RETENTAR-CENA-1410
    } // KINEO-RETENTAR-CENA-1410
    if (collected.state === 'pending' && claimAgeMin >= PENDING_STALE_MINUTES) {
      results.push({ generation: gen8, outcome: `pending_stale:${collected.done}/${collected.total}`, error: `age=${Math.round(claimAgeMin)}min dead=${collected.dead}` })
      continue
    }
    // ═══ KINEO-SALDO-PARCIAL-2026-09-21 — too_few é TERMINAL: estorna e encerra agora ═══
    // Antes: 'too_few' (nenhuma cena pendente, sobreviventes abaixo do piso de 60%) só virava linha de log e o cron
    // voltava a cada 5 min ao mesmo claim, sem estornar nem encerrar — o fundador viu `too_few:1/4` 5 rodadas
    // seguidas (21/09 01:05→01:25 UTC) enquanto o estorno só viria pela varredura de 100 min e a tela seguia
    // "gerando". Agora: mesmo estorno idempotente do clip-status (refundRenderCredits + releaseCinematicClaim com
    // 'provider_too_few_refunded'); o claim vira 'released', o poller da aba recebe 404 e mostra "créditos devolvidos".
    if (collected.state === 'too_few') {
      const motivo = trialAdvance?.motivo ?? paidAdvance?.motivo ?? recusas.motivo(requestIds, rastroDaColeta.prontas, sourceClaim.claim)
      if ((!frozenTrialFallback || portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 3: estorno do H3 direto */) && !paidAdvance) {
        const finalized = await finalizeSceneFailure({ db: admin, secret, userId, generationId: genId,
          motivo, ids: requestIds, models, allFailed: false, completed: rastroDaColeta.prontas,
          // Se o POST de reserva falhou, o ID ainda pode ser do Omni. Só o próprio motor confirma seu fim.
          failed: trialAdvance?.falhaKling ? [trialAdvance.falhaKling]
            : trialAdvance?.motivo === 'conteudo' && requestIds.length === 1 && requestIds[0] &&
            (trialAdvance.claim.response?.kling4_trial as { gemini_queda?: { motivo?: string } } | undefined)?.gemini_queda?.motivo === 'recusa'
            ? [{ requestId: requestIds[0], model: models[0] }]
            : [...rastroDaColeta.falhas, ...(blocoPerdido2612 ? rastroDaColeta.mortasPorIdade ?? [] : []) /* KINEO-BLOCO-PERDIDO-2612 */].map(f => ({ requestId: f.requestId, model: f.model })) })
        if (blocoPerdido2612 && finalized.closed) await writeServerEvent({ name: BLOCO_PERDIDO_EVENTO_2612, userId, path: '/api/cron/finish-stranded-renders', sessionId: genId, metadata: { generation_id: genId, prontos: collected.done, total: collected.total, devolvido: finalized.refunded } }) // KINEO-BLOCO-PERDIDO-2612
        results.push({ generation: gen8, outcome: finalized.closed ? `too_few_refunded:${collected.done}/${collected.total}` : 'scene_finalization_pending' })
        if (finalized.closed && finalized.refunded > 0) await writeServerEvent({ name: 'credits_refunded', userId,
          path: '/api/cron/finish-stranded-renders', sessionId: genId,
          metadata: { render_id: sourceClaim.claim.resolutionReference, amount: finalized.refunded, reason: 'provider_failed_refunded', why: 'too_few', done: collected.done, total: collected.total, dead: collected.dead, released: true,
            ...(trialAdvance?.motores && { motores: trialAdvance.motores }) } })
        continue
      }
      if (trialAdvance?.kind === 'fallback_empty') console.warn('[kling4-trial]', { generation_id: genId, reason: 'fallback_no_accepted_scenes' })
      const billingReference = typeof md.resolution_reference === 'string' ? md.resolution_reference : ''
      const secondFree = sourceClaim.claim.creditCost === 0 && sourceClaim.claim.engine === 'second-free-0201'
      const paidPromo = paidAdvance?.claim.creditCost === 0 && paidAdvance.claim.engine === 'kling4-promo-v1' &&
        kling4PaidMarker(paidAdvance.claim)?.promo === true
      const remake = takeGeneration(genId) && (md.response as Record<string, unknown> | undefined)?.take2_0201 === true
      const refunded = secondFree || paidPromo || remake ? 0 : billingReference ? await refundRenderCredits(billingReference) : 0
      let refundConfirmed = secondFree || paidPromo || remake || refunded > 0
      if (!refundConfirmed && billingReference) {
        const { data: debit } = await admin.from('credit_debits').select('refunded_at').eq('render_id', billingReference).maybeSingle()
        refundConfirmed = typeof debit?.refunded_at === 'string' && debit.refunded_at.length > 0
      }
      if (!refundConfirmed) {
        console.error(`[stranded] gen=${gen8} too_few ${collected.done}/${collected.total} but refund NOT confirmed (ref=${billingReference || 'none'}) — leaving for refund-sweep`)
        results.push({ generation: gen8, outcome: `too_few_refund_unconfirmed:${collected.done}/${collected.total}` })
        continue
      }
      // KINEO-LACO-DO-TOO-FEW-2026-09-21 — a versão de ontem liberava com reason 'provider_too_few_refunded', que a
      // biblioteca do claim NÃO aceita para claim 'settled' (só provider_all_failed|failed|abandoned_refunded): a
      // liberação falhava em silêncio, o claim seguia 'settled', e o cron voltava a cada 5 min gravando um
      // credits_refunded de 0 cr (298 em 24 h nos 2 renders do fundador) — e cada um deles acordava "online" no
      // painel. O motivo agora é o aceito; o rótulo nosso ('too_few') vai no metadata; o evento só é gravado quando
      // algo aconteceu de verdade (crédito voltou OU claim liberado), e liberação que falha vira desfecho terminal.
      const released = await releaseCinematicClaim({ db: admin, secret, userId, generationId: genId, motivo, reason: 'provider_failed_refunded', reference: billingReference })
      if (!released.ok) {
        console.error(`[stranded] gen=${gen8} too_few refunded but claim release failed: ${released.error}`)
        results.push({ generation: gen8, outcome: `too_few_release_failed:${collected.done}/${collected.total}`, error: String(released.error ?? '').slice(0, 80) })
        continue
      }
      if (refunded > 0 || released.ok) {
        if (!remake) await admin.from('events').insert({
          user_id: userId, name: secondFree ? 'second_free_failed' : paidPromo ? 'kling4_promo_film_failed' : 'credits_refunded', path: '/api/cron/finish-stranded-renders', session_id: genId,
          metadata: { render_id: billingReference, amount: refunded, reason: 'provider_failed_refunded', why: 'too_few', done: collected.done, total: collected.total, dead: collected.dead, released: released.ok },
        })
      }
      console.log(`[stranded] gen=${gen8} too_few ${collected.done}/${collected.total} → refunded ${refunded} cr, claim released=${released.ok}`)
      results.push({ generation: gen8, outcome: `${secondFree || paidPromo ? 'too_few_no_credits_charged' : 'too_few_refunded'}:${collected.done}/${collected.total}` })
      continue
    }
    if (collected.state !== 'ready') {      // KINEO-STRANDED-DIAG-2026-08-19 — antes esta saída era MUDA: o render
      // do fundador ficou 1h sem um único evento e eu fiquei cego. Agora todo
      // pulo deixa rastro no log com a contagem real de cenas.
      console.log(`[stranded] gen=${gen8} skip=${collected.state} clips=${collected.done}/${collected.total}`)
      results.push({ generation: gen8, outcome: `${collected.state}:${collected.done}/${collected.total}` })
      continue
    }
    const clips = collected.clips

    // Autoriza as URLs no claim pela MESMA função assinada do poller.
    const authorized = await authorizeCinematicCompletedUrls({
      db: admin,
      secret,
      userId,
      generationId: genId,
      completed: clips,
    })
    if (!authorized.ok) { results.push({ generation: gen8, outcome: `authorize_failed:${authorized.error}`.slice(0, 60) }); continue }
    // KINEO-CENA-MORTA-MONTA-0311 — a morte por idade sai da memória do cron e vira prova assinada no claim; sem isso
    // o portão do compose (cinematicJobsAreTerminal) seguia vendo a cena como viva e devolvia 409 até o estorno.
    if (rastroDaColeta.mortasPorIdade && rastroDaColeta.mortasPorIdade.length > 0) {
      const decisao = cenasMortasParaOClaim({ requestIds, models, prontas: clips.length,
        mortas: rastroDaColeta.mortasPorIdade, authorizedUrls: authorized.claim?.authorizedCompletedUrls,
        piso: frozenTrialFallback && !portaTardia0212 /* KINEO-FILME-15S-SEM-H3-0212 etapa 3 */ ? 0 : undefined }) // o reserva do trial de 15 s já aceita 1 cena (regra acima)
      if (!decisao.ok) { results.push({ generation: gen8, outcome: `stale_death_refused:${decisao.motivo}` }); continue }
      const bound = await authorizeCinematicTerminalFailures({ db: admin, secret, userId, generationId: genId, failed: decisao.failed })
      if (!bound.ok) { results.push({ generation: gen8, outcome: 'stale_death_binding_pending', error: String(bound.error ?? '').slice(0, 80) }); continue }
      console.log(`[stranded] gen=${gen8} stale_dead_bound=${decisao.failed.length} age=${Math.round(claimAgeMin)}min`)
    }

    // Recarrega o claim verificado: response (hash-conferida) + URLs na ordem.
    const reloaded = await loadVerifiedCinematicClaim({ db: admin, secret, userId, generationId: genId })
    if (!reloaded.ok || !reloaded.claim) { results.push({ generation: gen8, outcome: 'reload_failed' }); continue }
    const vClaim = reloaded.claim
    const response = (vClaim.response ?? {}) as Record<string, unknown>
    const onlyUrls = (list: unknown): string[] =>
      Array.isArray(list) ? list.filter((u): u is string => typeof u === 'string' && u.length > 0) : []
    let clipUrls = onlyUrls(vClaim.authorizedCompletedUrls)
    if (clipUrls.length === 0) {
      // ═══ sprint-assinaturas #14 (02/09) — shaunish2097 (TAAFT, 03:37 UTC):
      // Seedance 19cr aceito 5/5, clicou no checkout do Creator ENQUANTO
      // esperava o 1º filme, e o cron saiu daqui com `no_authorized_urls` 6
      // rodadas seguidas (04:03→05:16) até o estorno de 05:30 — com o claim
      // no banco mostrando 5/5 URLs autorizadas. A biblioteca (claim.ts) foi
      // executada em simulação com o mesmo fluxo (authorize → reload) e
      // devolve as 5 URLs; ou seja, ALGUMA das leituras deste cron enxerga o
      // claim diferente do banco, e este ramo escondia qual. Duas coisas:
      // (1) LOG de cada visão do claim (reload / retorno do authorize / linha
      //     do lote / clipes recém-conferidos na fal) para a próxima rodada
      //     provar a causa; (2) FALLBACK: o compose re-verifica clip_urls
      //     contra o claim ASSINADO (compose/route.ts `inputsMatch`) — então é
      //     seguro tentar com a primeira visão que tenha URLs. Se nenhuma
      //     bater, o compose devolve 400 e o cron já trata (compose_error_400,
      //     teto de tentativas, e-mail de resgate). O pior caso continua sendo
      //     o de hoje: filme pago e nunca montado.
      const fromAuthorize = authorized.ok && authorized.claim ? onlyUrls(authorized.claim.authorizedCompletedUrls) : []
      const fromBatchRow = onlyUrls(md.authorized_completed_urls)
      const fromFal = requestIds.map((id) => clips.find((c) => c.requestId === id)?.url ?? '').filter((u) => u.length > 0)
      const shape = (list: unknown) => Array.isArray(list) ? list.map((u) => (typeof u === 'string' ? (u ? 'url' : 'empty') : String(u))).join(',') : typeof list
      console.warn(
        `[stranded] gen=${gen8} no_authorized_urls diag reload=[${shape(vClaim.authorizedCompletedUrls)}] ` +
        `authorize=[${authorized.ok && authorized.claim ? shape(authorized.claim.authorizedCompletedUrls) : 'n/a'}] ` +
        `batch=[${shape(md.authorized_completed_urls)}] fal=${fromFal.length}/${requestIds.length} status=${vClaim.status}`,
      )
      const fallback = fromAuthorize.length > 0 ? { src: 'authorize', urls: fromAuthorize }
        : fromBatchRow.length > 0 ? { src: 'batch_row', urls: fromBatchRow }
        : fromFal.length > 0 ? { src: 'fal', urls: fromFal }
        : null
      if (!fallback) { results.push({ generation: gen8, outcome: 'no_authorized_urls' }); continue }
      console.warn(`[stranded] gen=${gen8} composing with ${fallback.src} URLs (${fallback.urls.length}) — reload had none`)
      await admin.from('events').insert({ user_id: userId, name: 'stranded_diag', session_id: genId, path: '/api/cron/finish-stranded-renders', metadata: { outcome: `no_authorized_urls_fallback:${fallback.src}`, reload_shape: shape(vClaim.authorizedCompletedUrls).slice(0, 200) } })
      clipUrls = fallback.urls
    }

    const sceneSeconds = Array.isArray(response.scene_seconds) ? (response.scene_seconds as number[]) : null
    const duration =
      typeof response.duration === 'number' && response.duration > 0
        ? response.duration
        : sceneSeconds
          ? Math.max(15, Math.min(90, Math.round(sceneSeconds.reduce((a, b) => a + (Number(b) || 0), 0))))
          : 60
    const payload: Record<string, unknown> = {
      generationId: genId,
      clip_urls: clipUrls,
      voiceover_script: typeof response.voiceover_script === 'string' ? response.voiceover_script : '',
      scene_captions: Array.isArray(response.scene_captions) ? response.scene_captions : [],
      duration,
      // KINEO-RESGATE-COM-PEDIDO-2026-09-19 — o claim cinematográfico guarda o pedido em response.prompt, não em topic; sem
      // este fallback o vídeo resgatado nascia com topic NULL e o painel de coerência dizia "prompt vazio no banco" (filme 2 do Axel).
      topic: typeof response.topic === 'string' ? response.topic : typeof response.prompt === 'string' ? response.prompt : undefined,
      quality: vClaim.quality,
      // LOTE2-RESGATE-FIEL-2026-09-23 — o resgate não mandava formato nem língua: o /api/compose lê os dois SÓ do corpo, então
      // um filme 16:9 ou em francês resgatado voltava 9:16 com voz e fonte de legenda inglesas. O formato vem do claim
      // assinado (response.aspect); a língua não é guardada no claim, então sai da própria narração (detector de 6 línguas —
      // as outras 10 continuam caindo no padrão; dívida anotada em docs/growth/VARREDURA-LIMITES-2026-09-23.md).
      ...(normalizeAspect(response.aspect) !== '9:16' ? { aspect: normalizeAspect(response.aspect) } : {}),
      language: typeof response.language === 'string' && response.language ? response.language : resolveNarrationLanguage('en', typeof response.voiceover_script === 'string' ? response.voiceover_script : '').language,
      ...(Array.isArray(response.scene_engines) && response.scene_engines.length > 0
        ? {
            scene_engines: response.scene_engines,
            scene_narrations: response.scene_narrations ?? [],
            scene_seconds: response.scene_seconds ?? [],
            scene_dialogues: response.scene_dialogues ?? [],
          }
        : {}),
    }

    // sprint-assinaturas #1 — o insert era cego: se falhasse, o compose rodava
    // sem marcador e o teto de 2 tentativas nunca contava.
    if ((alvo || escondida) && (vClaim.status !== 'settled' || !await podeSeguir(admin, pessoa))) continue
    const { error: attemptErr } = await admin.from('events').insert({ user_id: userId, name: ATTEMPT_EVENT, session_id: genId, metadata: {
      attempt: attemptCount + 1,
      // Server observation only. Provider completion may have happened before we polled.
      clip_check_ms: Math.max(0, collectionFinishedAt - collectionStartedAt),
      observed_to_attempt_ms: Math.max(0, Date.now() - collectionFinishedAt),
      cron_to_check_ms: Math.max(0, collectionStartedAt - inicioDaRodada3011),
    } })
    if (attemptErr) console.error(`[stranded] attempt marker insert failed gen=${gen8}:`, attemptErr.message)
    try {
      const composeReq = new NextRequest(`${APP_URL}/api/compose`, {
        method: 'POST',
        headers: serviceHeaders(userId),
        body: JSON.stringify(payload),
      })
      const res = await composePost(composeReq)
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null
      if (res.ok) {
        composed++
        const rid =
          (typeof json?.renderId === 'string' && json.renderId) ||
          (typeof json?.render_id === 'string' && json.render_id) ||
          (typeof (json?.render as { id?: unknown } | undefined)?.id === 'string' && (json?.render as { id: string }).id) ||
          null
        await admin.from('events').insert({ user_id: userId, name: COMPOSED_EVENT, session_id: genId, metadata: { render_id: rid } })
        await medir('montado')
        console.log(`[stranded] server-finish composed gen=${gen8} renderId=${rid ?? '?'}`)
        results.push({ generation: gen8, outcome: 'composed_server_side' })
        if (rid) montadosAgora3011.push({ renderId: rid, userId, email: email || null, montadoEm: Date.now() }) // KINEO-VELOCIDADE-3011
      } else if (res.status === 409 && json?.pending === true) {
        await admin.from('events').insert({ user_id: userId, name: PENDING_RACE_EVENT, session_id: genId, metadata: { attempt: attemptCount + 1 } }) // KINEO-FILME-RAPIDO-1710
        results.push({ generation: gen8, outcome: 'compose_pending_race' })
      } else {
        console.error(`[stranded] compose failed gen=${gen8}: ${res.status} ${JSON.stringify(json).slice(0, 200)}`)
        const composeErr = typeof json?.error === 'string' ? json.error : JSON.stringify(json ?? null)
        results.push({ generation: gen8, outcome: `compose_error_${res.status}`, error: composeErr.slice(0, 200) })
      }
    } catch (e) {
      console.error(`[stranded] compose threw gen=${gen8}:`, e instanceof Error ? e.message : String(e))
      results.push({ generation: gen8, outcome: 'compose_threw', error: (e instanceof Error ? e.message : String(e)).slice(0, 200) })
    }
  }

  // ═══ FASE 3 — RESGATE DO CAMINHO COMPOSE (Kineo 1 e qualquer motor) ═══════
  // Mesma mecânica da Fase 2, outra porta de entrada: aqui o compose JÁ foi
  // submetido (o claim tem render_id), então nunca há re-submissão nem custo
  // novo de fornecedor — só cutucamos o status, que faz a própria rota
  // persistir o vídeo, e avisamos a pessoa. Barato e idempotente.
  // A chamada local termina aqui. Nada de varrer outros filmes ou executar campanhas.
  if (alvo) {
    const falha = results.find(r => /^compose_(error_|threw)/.test(r.outcome))
    if (falha) await admin.from('events').insert({ name: OUTCOME_EVENT, session_id: alvo.generationId,
      user_id: alvo.userId, metadata: { outcome: falha.outcome } })
    return NextResponse.json({ checked, composed, ready, results })
  }
  let fastReady = 0
  try {
    const { data: fastClaims } = await admin
      .from('events')
      .select('user_id, session_id, created_at, metadata')
      .eq('name', 'compose_submission_claim')
      .gte('created_at', minIso)
      .lte('created_at', maxIso)
      .order('created_at', { ascending: false })
      .limit(200)

    const fastGenIds = (fastClaims ?? []).map((c) => c.session_id).filter((x): x is string => !!x)
    // O lote de montagens pode conter filmes que ficaram fora do lote de cenas.
    const marcasRapidas = async () => {
      if (!fastGenIds.length) return { data: [], error: null }
      const ids = fastGenIds.slice(0, 200)
      if (TERMINA_SEM_A_ABA_3112 === 'off') {
        return readAll(() => admin.from('events').select('session_id')
          .in('name', [FAST_READY_EVENT, READY_EVENT]).in('session_id', ids), contexto)
      }
      const lote = await readAll(() => admin.from('events').select('id,name,user_id,session_id,metadata,created_at')
        .in('name', [FAST_READY_EVENT, READY_EVENT, PRESENCA]).in('session_id', ids), contexto)
      const data = lote.data?.filter(m => {
        if (m.name !== PRESENCA) return true
        const id = presencaId({ userId: m.user_id, generationId: m.session_id })
        if (m.id === id && m.metadata?.escondida === true) abas?.set(id, true)
        else if (m.id === id && clientStillAlive(Date.parse(m.created_at), Date.now())) abas?.set(id, false)
        return false
      })
      return { data, error: lote.error }
    }
    const { data: fastMarkers, error: fastMarkerErr } = await marcasRapidas()
    const alreadyFast = new Set((fastMarkers ?? []).map((m) => m.session_id as string))
    // sprint-assinaturas #4 — 9 de 9 resgates do Kineo 1 saíram repetidos; o erro
    // deste lote também era engolido.
    const fastBatchError = fastMarkerErr ? fastMarkerErr.message.slice(0, 200) : null
    if (fastMarkerErr) console.error(`[stranded-fast] marker batch lookup failed (${fastGenIds.length} gens): ${fastMarkerErr.message}`)

    for (const row of fastClaims ?? []) {
      if (fastReady >= MAX_FAST_PER_RUN) break
      const genId = row.session_id as string | null
      const userId = row.user_id as string | null
      const md = row.metadata as Record<string, unknown> | null
      if (!genId || !userId || !md) continue
      if (alreadyFast.has(genId) || abas?.get(presencaId({ userId, generationId: genId })) === false) continue
      const renderId = typeof md.render_id === 'string' ? md.render_id : null
      if (!renderId) continue

      // Já existe vídeo para este render? Então a aba da pessoa deu conta.
      const { data: existing } = await admin
        .from('videos')
        .select('id, status, video_url, final_video_url')
        .eq('user_id', userId)
        .eq('render_id', renderId)
        .maybeSingle()
      if (existing?.status === 'completed') continue

      // Cutuca o status em modo serviço — a rota persiste o vídeo se a
      // Creatomate terminou. Sem custo de fornecedor: o render já foi pago.
      try {
        // KINEO-VELOCIDADE-3011 — a 2ª cutucada na hora, como na Fase 2 (o e-mail só é lido quando a 1ª pede a 2ª). // KINEO-VELOCIDADE-3011
        await cutucarComSegunda(async () => corpoDaCutucada(await composeStatusGet(new NextRequest(`${APP_URL}/api/compose/status/${renderId}`, { headers: serviceHeaders(userId) }), { params: { renderId } })), async () => cabeCutucada(inicioDaRodada3011, Date.now(), maxDuration) && velocidadeLigada(CUTUCADA_DUPLA_3011, ((await admin.from('profiles').select('email').eq('id', userId).maybeSingle()).data as { email?: string | null } | null)?.email ?? null), async () => comPrazo(composeStatusGet(new NextRequest(`${APP_URL}/api/compose/status/${renderId}`, { headers: serviceHeaders(userId) }), { params: { renderId } }).then(corpoDaCutucada), CUTUCADA_PIOR_MS, null)) // KINEO-VELOCIDADE-3011 — [revisor 30/11] idem Fase 2
      } catch (e) {
        console.warn(`[stranded-fast] status poke failed ${renderId.slice(0, 8)}:`, e instanceof Error ? e.message : String(e))
        continue
      }

      const { data: vid } = await admin
        .from('videos')
        .select('id, status, video_url, final_video_url, thumbnail_url, title, topic, credits_used, duration, quality_mode')
        .eq('user_id', userId)
        .eq('render_id', renderId)
        .maybeSingle()
      const finalUrl = (vid?.final_video_url ?? vid?.video_url ?? '') as string
      if (vid?.status !== 'completed' || !finalUrl) continue

      // sprint-assinaturas #25 — has_paid/plan/video_credits decidem o rodapé.
      const { data: prof } = await admin.from('profiles').select('email, email_opted_out, has_paid, plan, video_credits').eq('id', userId).maybeSingle()
      const email = (prof?.email ?? '') as string
      const mayEmailFast = !!email && !prof?.email_opted_out && !isInternalOrJunkEmail(email) && !(await readBlockedUserIds(admin, [userId])).has(userId)
      if (mayEmailFast) {
        // sprint-assinaturas #4 — confirmação direta antes de enviar (fail-closed).
        const verdict = await alreadySentDirect(admin, { eventName: FAST_READY_EVENT, genId, userId, batchHad: alreadyFast.has(genId), batchSize: (fastMarkers ?? []).length, batchError: fastBatchError })
        if (!verdict.send) { results.push({ generation: genId.slice(0, 8), outcome: verdict.reason === 'already_sent' ? 'fast_already_notified_direct' : 'fast_dedupe_lookup_failed' }); continue }
        // sprint-assinaturas #25 — mesma regra da Fase 2: se a rota de status já
        // avisou (com rodapé), não mandar o 2º e-mail; senão, mandar COM rodapé.
        const statusMail = await statusRouteAlreadyEmailed(admin, userId, renderId)
        if (statusMail === 'lookup_failed') { results.push({ generation: genId.slice(0, 8), outcome: 'fast_ready_status_stamp_lookup_failed' }); continue }
        if (statusMail === 'sent') {
          await admin.from('events').insert({ user_id: userId, name: FAST_READY_EVENT, session_id: genId, metadata: { render_id: renderId, email: 'status_route' } })
          results.push({ generation: genId.slice(0, 8), outcome: 'fast_ready_notified_by_status' })
          continue
        }
        const footer = readyFooterFor(prof, vid, await numerosPelaRegra(admin, userId, prof, vid)) // KINEO-CREDITO-VITRINE-2612
        const link = `${APP_URL}/history?utm_source=stranded_fast_ready`
        const simples = !readyIsSubscriber(prof)
        const novo2412: Novo2412 = { simples, mail: readyMail2412(email, userId, vid, finalUrl, footer, null, avisoCurto2712Ligado(email, readyIsSubscriber(prof)), simples) }
        const ok = await sendEmail(email, userId, 'Your video is ready 🎬', readyText(link), readyHtml(link, userId, footer), { db: admin, renderId }, novo2412)
        if (ok) {
          if (simples) await admin.from('events').insert(readyStamps(FAST_READY_EVENT, genId, userId, vid.id, renderId, novo2412.resendId))
          else await admin.from('events').insert({ user_id: userId, name: FAST_READY_EVENT, session_id: genId, metadata: { render_id: renderId, resend_id: novo2412.resendId ?? null, email_version: novo2412.mail ? EMAIL_FILME_2412_VERSAO : null, aviso_curto: novo2412.mail && avisoCurto2712Ligado(email, readyIsSubscriber(prof)) ? AVISO_CURTO_2712_VERSAO : null, footer: footer.kind, trial_door: footer.trialDoor, has_paid: typeof prof?.has_paid === 'boolean' ? prof.has_paid : null, subscriber: readyIsSubscriber(prof), cost: vid?.credits_used ?? null, credits_remaining: prof?.video_credits ?? null, ads_line: footer.adsLine } })
          fastReady++
          results.push({ generation: genId.slice(0, 8), outcome: 'fast_ready_email_sent' })
        }
      } else {
        await admin.from('events').insert({ user_id: userId, name: FAST_READY_EVENT, session_id: genId, metadata: { render_id: renderId, email: 'skipped' } })
        results.push({ generation: genId.slice(0, 8), outcome: 'fast_recovered_no_email' })
      }
    }
  } catch (e) {
    console.error('[stranded-fast] phase failed:', e instanceof Error ? e.message : String(e))
  }

  console.log(`[stranded] checked=${checked} composed=${composed} ready=${ready} rescued=${rescuedCount} fastReady=${fastReady}`)
  // ═══ KINEO-LINHA-PERDIDA-2026-08-28 — entrega sem linha na biblioteca ════
  //
  // O CASO QUE REVELOU: omargamer2130, 27/08 20:31. O funil dele está
  // PERFEITO nos eventos — claim, checkpoint, generate_completed,
  // video_ready_viewed, até o convite de compartilhar. Ele ASSISTIU o vídeo.
  // Mas o insert canônico em `videos` falhou UMA vez naquela noite (o
  // [history] insert FAILED foi para um log da Vercel que expira) e não
  // existia segunda chance: o vídeo dele sumiu do My Videos para sempre, e o
  // painel ainda o listava como "cobrado sem entrega". Um cliente feliz na
  // hora, roubado depois.
  //
  // O PASSE: toda entrega das últimas 72h (generate_completed com render_id)
  // que não tem linha em `videos` ganha um poke no MESMO status route que o
  // resgate fast usa logo acima — a rota refaz o GET no Creatomate e roda o
  // insert canônico, que é idempotente (videos_render_id_unique). Custo de
  // fornecedor: zero (o render já foi pago e o GET é grátis). O contrato
  // vira: NENHUMA entrega fica sem linha por mais de um ciclo do cron.
  let relinked = 0
  try {
    const { data: doneEvents } = await admin
      .from('events')
      .select('user_id, metadata')
      .eq('name', 'generate_completed')
      .gte('created_at', new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(500)
    const vistos = new Set<string>()
    for (const ev of doneEvents ?? []) {
      const meta = (ev as { metadata?: Record<string, unknown> }).metadata ?? {}
      const renderId = typeof meta.render_id === 'string' ? meta.render_id : ''
      const userId = (ev as { user_id?: string | null }).user_id ?? ''
      if (!renderId || !userId || vistos.has(renderId)) continue
      vistos.add(renderId)
      const { data: row } = await admin
        .from('videos').select('id').eq('render_id', renderId).limit(1).maybeSingle()
      if (row) continue
      try {
        const statusReq = new NextRequest(`${APP_URL}/api/compose/status/${renderId}`, { headers: serviceHeaders(userId) })
        await composeStatusGet(statusReq, { params: { renderId } })
        const { data: reborn } = await admin
          .from('videos').select('id').eq('render_id', renderId).limit(1).maybeSingle()
        if (reborn) {
          relinked += 1
          await admin.from('events').insert({
            user_id: userId,
            name: 'video_row_relinked',
            path: '/api/cron/finish-stranded-renders',
            metadata: { render_id: renderId, reason: 'delivered_but_row_missing' },
          })
        }
      } catch (e) {
        console.warn(`[relink] poke failed ${renderId.slice(0, 8)}:`, e instanceof Error ? e.message : String(e))
      }
    }
  } catch (e) {
    console.error('[relink] pass failed:', e instanceof Error ? e.message : String(e))
  }

  // ═══ FASE 5 — O CLIQUE QUE MORREU COM A ABA (sprint-assinaturas #14) ══════
  // Aberto e nunca fechado = a função de geração foi morta no meio. Não há o
  // que compor nem o que cutucar: o trabalho nunca rodou. O que existe é uma
  // pessoa que apertou gerar e não recebeu nada, e que hoje some sem que a
  // casa saiba. Regras de contenção, todas deliberadas:
  //   · só quem NUNCA recebeu um filme (é a coorte que dói: 19 das 21);
  //   · uma vez por geração E uma vez por PESSOA, para sempre;
  //   · falha de leitura do lote de dedupe = NÃO manda nada (fail-closed — a
  //     lição do #4, quando o erro engolido virou 9 e-mails repetidos);
  //   · teto por rodada, opt-out e contas internas/descartáveis fora.
  let attemptsLost = 0
  let attemptsLostWouldSend = 0
  try {
    const lostFloorIso = new Date(Date.now() - ATTEMPT_LOST_MAX_AGE_MS).toISOString()
    const lostCeilIso = new Date(Date.now() - ATTEMPT_LOST_MIN_AGE_MS).toISOString()
    // KINEO-TENTATIVA-PERDIDA-VE-O-FAST-2026-09-08 — esta fase procurava
    // `generation_attempt_opened` SEM `generation_attempt_closed`. Medido hoje,
    // e o resultado é que a coorte era vazia por construção, por DOIS motivos
    // somados:
    //   1. o par aberto/fechado é emitido em UM arquivo só,
    //      `app/api/generate-video-cinematic/route.ts`. O Fast — o motor
    //      padrão, o único gratuito e o de maior volume do funil — não emite
    //      nenhum dos dois. Todas as pessoas que esta carta descreve usaram
    //      Fast, então nenhuma delas jamais teve um `opened` para abrir;
    //   2. mesmo dentro do cinematográfico, a história inteira tem 61 abertos
    //      e 61 fechados. "Aberto sem fechado" nunca aconteceu uma vez.
    // Consequência: `attempt_lost_rescue_sent` tem ZERO linhas desde que
    // nasceu, em 04/09. A carta existe, está escrita, tem cron de 15 em 15
    // minutos — e nunca teve para quem sair.
    //
    // O sinal que EXISTE para todo motor é o mesmo que a `/api/next-action` já
    // usa para o estado `attempt_lost`: `video_generation_started`, evento de
    // CLIENTE (112 em 3 dias, 100% com `session_id`). Medido em 7 dias, contas
    // externas: 184 pessoas despacharam, 158 receberam filme, 26 não; 11
    // dessas 26 não têm NENHUM erro registrado, e 9 das 11 não têm sequer
    // `generation_dispatch_received` — o POST morreu dentro do navegador e o
    // servidor nunca soube que existiu. É exatamente a frase da carta:
    // "the tab closed before our engine picked the job up".
    const { data: openedRows, error: openedErr } = await admin
      .from('events')
      .select('user_id, session_id, created_at, metadata')
      .eq('name', ATTEMPT_LOSS_SIGNAL_EVENT)
      .gte('created_at', lostFloorIso)
      .lte('created_at', lostCeilIso)
      .order('created_at', { ascending: false })
      .limit(200)
    if (openedErr) throw new Error(`opened lookup failed: ${openedErr.message}`)

    const openedGenIds = (openedRows ?? [])
      .map((r) => r.session_id)
      .filter((x): x is string => typeof x === 'string' && x.length > 0)

    if (openedGenIds.length > 0) {
      const { data: settledRows, error: settledErr } = await readAll(() => admin
        .from('events')
        .select('session_id')
        .in('name', [ATTEMPT_CLOSED_EVENT, ATTEMPT_LOST_EVENT, ATTEMPT_LOST_CANDIDATE_EVENT])
        .in('session_id', openedGenIds.slice(0, 200)), { route: '/api/cron/finish-stranded-renders', table: 'events' })
      // fail-closed: sem a lista de já-fechados/já-avisados não se manda nada.
      if (settledErr) throw new Error(`settled lookup failed: ${settledErr.message}`)
      const settled = new Set((settledRows ?? []).map((r) => r.session_id as string))

      // O teto por rodada passa a contar CANDIDATOS EXAMINADOS, não cartas
      // enviadas. Com o envio desligado (abaixo) nenhuma carta sai, e um teto
      // que só contasse envio deixaria o laço varrer os 200 candidatos fazendo
      // 4 consultas cada — 800 leituras por rodada, de 15 em 15 minutos. O
      // custo por rodada fica idêntico ao de antes.
      let examinados = 0
      for (const row of openedRows ?? []) {
        if (examinados >= MAX_ATTEMPT_LOST_PER_RUN) break
        const genId = typeof row.session_id === 'string' ? row.session_id : null
        const userId = typeof row.user_id === 'string' ? row.user_id : null
        if (!genId || !userId) continue
        if (settled.has(genId)) continue

        const md = (row.metadata ?? {}) as Record<string, unknown>
        if (md.dry_run === true) continue
        examinados += 1

        // Um aviso destes por pessoa, para sempre — quem já recebeu e não
        // voltou não recebe um segundo.
        // ⚠ `sent = 'true'` NÃO é decoração. Enquanto o interruptor está
        // desligado esta fase grava uma linha por candidato; se o dedupe
        // contasse a LINHA em vez do ENVIO, cada pessoa medida hoje ficaria
        // queimada para sempre e a carta continuaria sem sair no dia em que o
        // envio fosse ligado — o remédio se desarmaria sozinho ao ser medido
        // (memória `sentinela-lido-como-valor-real`).
        const { count: priorCount, error: priorErr } = await admin
          .from('events')
          .select('id', { count: 'exact', head: true })
          .eq('name', ATTEMPT_LOST_EVENT)
          .eq('user_id', userId)
          .eq('metadata->>sent', 'true')
        if (priorErr || (priorCount ?? 0) > 0) continue

        // Quem VIU uma tela de erro já foi avisado, e por outra campanha. Esta
        // carta afirma "nothing was ever made — and nothing was charged"; para
        // quem recebeu erro explícito (e estorno) isso seria uma segunda
        // versão dos fatos. Fail-closed: leitura que falha não vira carta.
        const { count: avisado, error: avisadoErr } = await admin
          .from('events')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .in('name', ATTEMPT_ERROR_EVENTS as unknown as string[])
          .gte('created_at', row.created_at as string)
        if (avisadoErr || (avisado ?? 0) > 0) continue

        // A coorte é quem nunca viu um filme sair. Quem já recebeu algum não
        // precisa de socorro: sabe que o produto funciona.
        const { count: filmes, error: filmesErr } = await admin
          .from('videos')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .eq('status', 'completed')
        if (filmesErr || (filmes ?? 0) > 0) continue

        const { data: prof } = await admin
          .from('profiles')
          .select('email, email_opted_out')
          .eq('id', userId)
          .maybeSingle()
        const email = prof?.email as string | undefined
        if (!email || prof?.email_opted_out || isInternalOrJunkEmail(email) || (await readBlockedUserIds(admin, [userId])).has(userId)) continue

        const hintRaw = typeof md.topic_hint === 'string' ? md.topic_hint.trim() : ''
        const hintComplete = md.topic_complete === true
        const topic = hintRaw.length > 0 ? hintRaw : null
        // O prefil só acontece quando o texto guardado é o texto INTEIRO da
        // pessoa. Roteiro truncado nunca é reenviado em nome dela: nesse caso
        // o e-mail nomeia o tema e o botão leva ao Studio, sem inventar nada.
        const startUrl = hintComplete && topic
          // KINEO-PORTA-DE-EMAIL-2026-09-06: `attempt_lost` vira utm_campaign e o
          // prefill viaja pelo helper (que já codifica e corta em 120; a dica
          // tem no máximo 90). O ramo sem prefill abaixo segue igual.
          ? composerUrl({ base: APP_URL, campaign: 'attempt_lost', prompt: topic })
          : `${APP_URL}/studio?utm_source=attempt_lost`

        // ⛔ O ENVIO É CONDICIONAL. Com o interruptor desligado nenhuma carta
        // sai: a fase grava quem RECEBERIA, sob outro nome de evento, e o
        // resto do caminho (coorte, filtros, URL) roda idêntico ao dia em que
        // ele for ligado — é a mesma decisão, sem a carta.
        const ok = ATTEMPT_LOST_SEND_ENABLED
          ? await sendEmail(
              email,
              userId,
              'Your film never started — one click to make it 🎬',
              attemptLostText(startUrl, topic),
              attemptLostHtml(startUrl, topic, userId),
            )
          : false
        const { error: stampErr } = await admin.from('events').insert({
          user_id: userId,
          name: ATTEMPT_LOST_SEND_ENABLED ? ATTEMPT_LOST_EVENT : ATTEMPT_LOST_CANDIDATE_EVENT,
          session_id: genId,
          path: '/api/cron/finish-stranded-renders',
          metadata: {
            generation_id: genId,
            sent: ok,
            would_send: !ATTEMPT_LOST_SEND_ENABLED,
            signal: ATTEMPT_LOSS_SIGNAL_EVENT,
            prefilled: hintComplete && !!topic,
            opened_at: row.created_at,
          },
        })
        if (stampErr) console.error('[attempt-lost] stamp insert failed:', stampErr.message)
        if (ok) attemptsLost += 1
        if (!ATTEMPT_LOST_SEND_ENABLED) attemptsLostWouldSend += 1
      }
    }
  } catch (e) {
    console.error('[attempt-lost] pass failed:', e instanceof Error ? e.message : String(e))
  }

  // ═══ FASE 4 — O FILME QUE FICOU PRONTO E NUNCA FOI MONTADO ════════════════
  // sprint-assinaturas #10 (06/09). As fases 1-3 entram por um claim escrito
  // DEPOIS do compose (`compose_submission_claim`) ou pelo claim cinematográfico.
  // Existe um estado ANTES dos dois: o Kineo 1 terminou os clipes, o cliente
  // montou o payload inteiro e o gravou no `localStorage` — e a aba morreu antes
  // de chamar o compose. Medido em 7 dias (contas externas): 89 pessoas
  // despacharam, 21 não têm filme nenhum, e 19 delas NUNCA foram tocadas por
  // este cron, porque não havia por onde tocá-las. Em 30 dias são 95 pessoas.
  //
  // A `/api/render-recovery` torna esse payload durável no servidor no mesmo
  // instante em que ele já é durável no navegador; aqui a gente o termina, pelo
  // MESMO /api/compose e pelo MESMO modo serviço da Fase 1 — que substitui só o
  // cookie, então custo por tier e recusa por saldo rodam idênticos. Nada de
  // pipeline de qualidade é tocado: o filme montado é exatamente o que o cliente
  // montaria. Quem avisa a pessoa é a Fase 3, que pega o `compose_submission_claim`
  // recém-nascido na rodada seguinte — sem copy nova e sem promessa nova.
  let fastFinished = 0
  try {
    const { data: recoverables, error: recErr } = await admin
      .from('events')
      .select('user_id, session_id, metadata, created_at')
      .eq('name', RECOVERABLE_EVENT)
      .gte('created_at', minIso)
      .lte('created_at', maxIso)
      .order('created_at', { ascending: false })
      .limit(80)
    if (recErr) console.error('[stranded-recovery] lookup failed:', recErr.message)

    const recGenIds = (recoverables ?? []).map((r) => r.session_id).filter((x): x is string => !!x)
    // Um único lote para as duas perguntas que decidem tudo: já tentei este? e
    // a pessoa compôs sozinha? Erro de lote NÃO vira "pode compor" — sem a
    // resposta a gente pula a fase inteira, senão um PostgREST ruim recompõe
    // filme que já existe (a lição do #4, que mandou 9 resgates repetidos).
    const { data: recMarkers, error: recMarkerErr } = recGenIds.length > 0
      ? await readAll(() => admin
          .from('events')
          .select('session_id, name')
          .in('name', [RECOVERY_ATTEMPT_EVENT, 'compose_submission_claim'])
          .in('session_id', recGenIds.slice(0, 200)), { route: '/api/cron/finish-stranded-renders', table: 'events' })
      : { data: [] as Array<{ session_id: string | null; name: string }>, error: null }
    if (recMarkerErr) console.error('[stranded-recovery] marker batch failed:', recMarkerErr.message)

    if (!recMarkerErr) {
      const attemptsByGen = new Map<string, number>()
      const composedGens = new Set<string>()
      for (const m of recMarkers ?? []) {
        const sid = m.session_id as string | null
        if (!sid) continue
        if (m.name === RECOVERY_ATTEMPT_EVENT) attemptsByGen.set(sid, (attemptsByGen.get(sid) ?? 0) + 1)
        else composedGens.add(sid)
      }

      // ═══ RESGATE-SEM-DUPLICATA-2026-09-24 — um pedido, um filme ═══
      // Caso blackmanager284 (24/09 03:32Z): a rede dele derrubava a resposta do Kineo 1 (~16 s) enquanto o servidor
      // terminava (~34 s); o navegador repetiu o pedido 6 vezes e o servidor deixou 6 filmes prontos para montar, cada um
      // com generationId próprio. Este laço deduplica por generationId, então montaria até 6 cópias e gastaria o trial
      // inteiro da pessoa em duplicatas. Agora: por pessoa + mesmo tema, só o pedido MAIS NOVO é montado (a lista vem em
      // ordem decrescente); os irmãos mais velhos viram 'recovery_superseded_duplicate' e nunca cobram.
      const recoveryKeysSeen = new Set<string>()
      for (const row of recoverables ?? []) {
        if (fastFinished >= MAX_RECOVERY_PER_RUN) { results.push({ generation: 'recovery', outcome: 'recovery_deferred_budget' }); break }
        const genId = row.session_id as string | null
        const userId = row.user_id as string | null
        const md = row.metadata as Record<string, unknown> | null
        if (!genId || !userId || !md) continue
        const gen8 = genId.slice(0, 8)
        const temaResgate = String(((md as { payload?: { topic?: unknown } }).payload?.topic) ?? '').trim().slice(0, 300)
        const chaveResgate = `${userId}|${temaResgate}`
        if (recoveryKeysSeen.has(chaveResgate)) { results.push({ generation: gen8, outcome: 'recovery_superseded_duplicate' }); continue }
        recoveryKeysSeen.add(chaveResgate)
        // A pessoa terminou sozinha (voltou e o resume compôs) → não existe
        // filme a resgatar, e recompor cobraria de novo por um filme entregue.
        if (composedGens.has(genId)) { results.push({ generation: gen8, outcome: 'recovery_user_finished' }); continue }
        const tried = attemptsByGen.get(genId) ?? 0
        if (tried >= MAX_COMPOSE_ATTEMPTS) { results.push({ generation: gen8, outcome: 'recovery_gave_up' }); continue }

        const { data: prof } = await admin.from('profiles').select('email').eq('id', userId).maybeSingle()
        const email = (prof?.email ?? '') as string
        if (!email || isInternalOrJunkEmail(email)) { results.push({ generation: gen8, outcome: 'recovery_skipped_account' }); continue }

        // Revalida o payload guardado com a MESMA função da rota de escrita.
        // Defesa em profundidade: a linha já nasceu limpa, mas o que vira
        // compose no modo serviço nunca deve depender de uma validação feita
        // em outro deploy.
        const payload = sanitizeFastComposePayload(genId, (md as { payload?: unknown }).payload)
        if (!payload) { results.push({ generation: gen8, outcome: 'recovery_payload_rejected' }); continue }

        const { error: recAttemptErr } = await admin.from('events').insert({
          user_id: userId, name: RECOVERY_ATTEMPT_EVENT, session_id: genId,
          path: '/api/cron/finish-stranded-renders', metadata: { attempt: tried + 1 },
        })
        // Marcador antes do compose e fail-closed: sem marcador durável a
        // rodada seguinte recomporia o mesmo filme para sempre.
        if (recAttemptErr) {
          console.error(`[stranded-recovery] attempt marker failed gen=${gen8}:`, recAttemptErr.message)
          results.push({ generation: gen8, outcome: 'recovery_marker_failed' })
          continue
        }
        try {
          const composeReq = new NextRequest(`${APP_URL}/api/compose`, {
            method: 'POST',
            headers: serviceHeaders(userId),
            body: JSON.stringify(payload),
          })
          const res = await composePost(composeReq)
          const json = (await res.json().catch(() => null)) as Record<string, unknown> | null
          if (res.ok) {
            fastFinished++
            const rid =
              (typeof json?.renderId === 'string' && json.renderId) ||
              (typeof json?.render_id === 'string' && json.render_id) ||
              null
            await admin.from('events').insert({ user_id: userId, name: RECOVERY_COMPOSED_EVENT, session_id: genId, metadata: { render_id: rid } })
            console.log(`[stranded-recovery] composed gen=${gen8} renderId=${rid ?? '?'}`)
            results.push({ generation: gen8, outcome: 'recovery_composed' })
          } else {
            const composeErr = typeof json?.error === 'string' ? json.error : JSON.stringify(json ?? null)
            console.error(`[stranded-recovery] compose failed gen=${gen8}: ${res.status} ${composeErr.slice(0, 200)}`)
            results.push({ generation: gen8, outcome: `recovery_compose_error_${res.status}`, error: composeErr.slice(0, 200) })
          }
        } catch (e) {
          console.error(`[stranded-recovery] compose threw gen=${gen8}:`, e instanceof Error ? e.message : String(e))
          results.push({ generation: gen8, outcome: 'recovery_compose_threw' })
        }
      }
    }
  } catch (e) {
    console.error('[stranded-recovery] phase failed:', e instanceof Error ? e.message : String(e))
  }

  // ═══ sprint-assinaturas #1 (02/09) — O CRON ERA MUDO NO CAMINHO QUE MAIS
  // IMPORTA. Medido no banco: 7 pessoas EXTERNAS em 5 dias (28/08→01/09), todas
  // no PRIMEIRO vídeo do trial, Seedance despachado e aceito, TODAS as cenas
  // prontas na fal (authorized_completed_urls cheio), compose NUNCA invocado,
  // zero stranded_* no rastro, estorno 'cinematic_abandoned_no_delivery' 2h
  // depois. 137 créditos devolvidos, 0 vídeos, 0 dessas 7 voltou. Nos logs da
  // Vercel o cron rodou 8 vezes na janela e só imprimiu 'checked=13 composed=0'
  // — cada desfecho ficava no JSON de resposta que ninguém lê. A partir daqui
  // TODO desfecho vai pro log (uma linha por rodada) e os desfechos terminais
  // silenciosos viram evento `stranded_outcome` no banco, para a próxima rodada
  // ler a causa em SQL em vez de adivinhar. Não muda nenhuma decisão do cron.
  // ═══ FASE C — CLIPES SEM DESFECHO (KINEO-CLIPE-ORFAO-2026-09-12) ═══════════
  // Os DOIS primeiros clipes reais do modo clipe (nik*** 00:42 e cem*** 09:44 de
  // 12/09) morreram do mesmo jeito: `clip_submitted` com request_id, 5cr
  // debitados, a pessoa saiu da tela em <3 min e NINGUÉM mais olhou a fal — o
  // /api/clip-status só roda enquanto a aba faz poll. O clipe ficou pronto
  // para ninguém e a varredura estornou horas depois. Este é o finisher do
  // servidor: mesma regra do clip-status (persistir no bucket ANTES de
  // declarar entregue, linha em videos, clip_completed; falha → estorno +
  // clip_failed). Fila com 30 min+ = morta (nenhum clipe de 12 s leva isso).
  let clipsFinished = 0
  try {
    const clipKey = process.env.FAL_KEY
    const { data: clipRows } = await admin
      .from('events')
      .select('user_id, session_id, created_at, metadata')
      .eq('name', 'clip_submitted')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .lte('created_at', new Date(Date.now() - 3 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(50)
    if (clipKey && (clipRows ?? []).length > 0) {
      fal.config({ credentials: clipKey })
      for (const row of clipRows ?? []) {
        const renderId = typeof row.session_id === 'string' ? row.session_id : ''
        const userId = typeof row.user_id === 'string' ? row.user_id : ''
        const md = (row.metadata ?? {}) as Record<string, unknown>
        const requestId = typeof md.request_id === 'string' ? md.request_id : ''
        const model = typeof md.model === 'string' ? md.model : ''
        const gen8 = renderId.slice(5, 13)
        if (!renderId.startsWith('clip-') || !userId || !requestId || !model) continue
        const { data: done } = await admin.from('videos').select('id').eq('render_id', renderId).limit(1)
        if ((done ?? []).length > 0) continue
        const { data: closed } = await admin.from('events').select('id').in('name', ['clip_completed', 'clip_failed']).eq('session_id', renderId).limit(1)
        if ((closed ?? []).length > 0) continue
        const ageMin = (Date.now() - new Date(row.created_at as string).getTime()) / 60_000
        let st: { status?: string; request_id?: unknown; error?: unknown }
        try { st = (await fal.queue.status(model, { requestId })) as typeof st } catch (e) {
          results.push({ generation: gen8, outcome: 'clip_status_unreachable', error: e instanceof Error ? e.message.slice(0, 80) : String(e) })
          continue
        }
        const failClip = async (why: string) => {
          const refunded = await refundRenderCredits(renderId)
          await admin.from('events').insert({ name: 'clip_failed', user_id: userId, path: '/api/cron/finish-stranded-renders', session_id: renderId, metadata: { render_id: renderId, request_id: requestId, refunded, why, age_min: Math.round(ageMin), provider_status: st.status ?? null } })
          results.push({ generation: gen8, outcome: `clip_failed:${why}` })
        }
        if (st.status === 'IN_QUEUE' || st.status === 'IN_PROGRESS') {
          if (ageMin >= 30) await failClip('stale_in_queue')
          else results.push({ generation: gen8, outcome: `clip_pending:${Math.round(ageMin)}min` })
          continue
        }
        const jobError = typeof st.error === 'string' && st.error.trim().length > 0
        if (st.status !== 'COMPLETED' || jobError) { await failClip(st.status === 'COMPLETED' ? 'completed_with_error' : `provider_${String(st.status ?? 'unknown').toLowerCase()}`); continue }
        let providerUrl: string | null = null
        try {
          const result = await fal.queue.result(model, { requestId })
          const data = ((result as { data?: unknown }).data ?? result) as { video?: { url?: string }; output?: { video?: { url?: string } } }
          providerUrl = data?.video?.url ?? data?.output?.video?.url ?? null
        } catch { /* cai no failClip abaixo */ }
        if (!providerUrl) { await failClip('completed_without_result'); continue }
        const persisted = await persistRenderAssets({ userId, renderId, videoUrl: providerUrl, snapshotUrl: null, downloadTimeoutMs: 45_000 })
        const seconds = typeof md.seconds === 'number' ? md.seconds : 10
        const topic = typeof md.topic === 'string' ? md.topic : ''
        const { error: insErr } = await admin.from('videos').insert({
          user_id: userId, render_id: renderId, status: 'completed', quality_mode: 'clip', duration: seconds, credits_used: CLIP_CREDITS,
          topic, title: topic.slice(0, 80), video_url: persisted.videoUrl, final_video_url: persisted.videoUrl,
          platform: md.aspect === '16:9' ? 'YouTube' : 'YouTube Shorts',
        })
        if (insErr && !/duplicate|unique/i.test(insErr.message)) { results.push({ generation: gen8, outcome: 'clip_videos_insert_failed', error: insErr.message.slice(0, 80) }); continue }
        await admin.from('events').insert({ name: 'clip_completed', user_id: userId, path: '/api/cron/finish-stranded-renders', session_id: renderId, metadata: { render_id: renderId, request_id: requestId, video_url: persisted.videoUrl, seconds, credits: CLIP_CREDITS, finished_by: 'cron', age_min: Math.round(ageMin) } })
        clipsFinished++
        results.push({ generation: gen8, outcome: 'clip_completed_by_cron' })
      }
    }
  } catch (e) {
    console.error('[stranded] clip phase failed:', e instanceof Error ? e.message : String(e))
  }

  // ═══ FASE D — FILME ENTREGUE COM LINK DO FORNECEDOR (KINEO-LINK-DO-FORNECEDOR-2026-09-12) ═
  // Ficha 7 do diário dos 20 filmes: o download para o nosso bucket estourou os
  // 25 s da rota e o filme foi entregue com a URL do Creatomate/Backblaze
  // (`render_asset_left_on_vendor`) — link que morre em ~30 dias. Aqui, com
  // 45 s de prazo, o mp4 é copiado e a linha em videos passa a apontar para casa.
  let repersisted = 0
  try {
    const { data: vendorRows } = await admin
      .from('videos')
      .select('id, user_id, render_id, video_url, final_video_url, created_at')
      .eq('status', 'completed')
      .gte('created_at', new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString())
      // KINEO-FILME-RAPIDO-1710 — o "pronto" na hora grava a linha com o link do Creatomate e copia DEPOIS da resposta
      // (5–25 s). Linha com menos de 2 min é dessa cópia em curso: a fase D só pega o que a cópia de fundo não conseguiu. // KINEO-FILME-RAPIDO-1710
      .lte('created_at', new Date(Date.now() - 2 * 60 * 1000).toISOString()) // KINEO-FILME-RAPIDO-1710
      .or('video_url.ilike.%backblazeb2.com%,video_url.ilike.%creatomate%,final_video_url.ilike.%backblazeb2.com%,final_video_url.ilike.%creatomate%')
      .order('created_at', { ascending: false })
      .limit(4)
    for (const v of vendorRows ?? []) {
      const userId = typeof v.user_id === 'string' ? v.user_id : ''
      const vendorUrl = [v.final_video_url, v.video_url].find((u) => typeof u === 'string' && /backblazeb2\.com|creatomate/i.test(u)) as string | undefined
      const renderId = typeof v.render_id === 'string' && v.render_id ? v.render_id : (typeof v.id === 'string' ? v.id : '')
      if (!userId || !vendorUrl || !renderId) continue
      const gen8 = String(v.id).slice(0, 8)
      const persisted = await persistRenderAssets({ userId, renderId, videoUrl: vendorUrl, snapshotUrl: null, downloadTimeoutMs: 45_000 })
      if (persisted.videoUrl === vendorUrl) { results.push({ generation: gen8, outcome: 'vendor_url_still_unreachable' }); continue }
      const { error: upErr } = await admin.from('videos').update({ video_url: persisted.videoUrl, final_video_url: persisted.videoUrl }).eq('id', v.id)
      if (upErr) { results.push({ generation: gen8, outcome: 'vendor_url_update_failed', error: upErr.message.slice(0, 80) }); continue }
      await admin.from('events').insert({ name: 'render_asset_repersisted', user_id: userId, path: '/api/cron/finish-stranded-renders', session_id: String(v.id), metadata: { render_id: renderId, from: vendorUrl.slice(0, 120), to: persisted.videoUrl.slice(0, 160) } })
      repersisted++
      results.push({ generation: gen8, outcome: 'vendor_url_repersisted' })
    }
  } catch (e) {
    console.error('[stranded] vendor-url phase failed:', e instanceof Error ? e.message : String(e))
  }
  console.log(`[stranded] clips_finished=${clipsFinished} vendor_repersisted=${repersisted}`)

  const SILENT_TERMINAL = /^(ready_dedupe_lookup_failed|rescue_dedupe_lookup_failed|fast_dedupe_lookup_failed|authorize_failed|reload_failed|no_authorized_urls|compose_error_|compose_threw|compose_gave_up|composed_render_id_unknown|ready_email_failed|rescue_email_failed|too_few|pending_stale|clip_failed:|clip_completed_by_cron|clip_status_unreachable|clip_videos_insert_failed|vendor_url_repersisted|vendor_url_still_unreachable|vendor_url_update_failed)/
  const outcomeLine = results.map((r) => `${r.generation}:${r.outcome}`).join(' ')
  console.log(`[stranded] outcomes ${outcomeLine || '(none)'}`)
  try {
    const rows = results
      .filter((r) => SILENT_TERMINAL.test(r.outcome))
      .map((r) => {
        const claim = candidates.find((c) => typeof c.session_id === 'string' && c.session_id.startsWith(r.generation))
        return claim && typeof claim.user_id === 'string' && typeof claim.session_id === 'string'
          ? { user_id: claim.user_id, name: 'stranded_outcome', session_id: claim.session_id, path: '/api/cron/finish-stranded-renders', metadata: { outcome: r.outcome.slice(0, 120), ...(r.error ? { error: r.error } : {}) } }
          : null
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
    if (rows.length > 0) {
      const { error: outcomeErr } = await admin.from('events').insert(rows)
      if (outcomeErr) console.error('[stranded] outcome events insert failed:', outcomeErr.message)
    }
  } catch (e) {
    console.error('[stranded] outcome logging failed:', e instanceof Error ? e.message : String(e))
  }

  return NextResponse.json({ checked, composed, ready, rescued: rescuedCount, fastReady, fastFinished, relinked, attemptsLost, attemptsLostWouldSend, results, ...(noCinematicClaims ? { note: 'no settled claims in window' } : {}) })
}
