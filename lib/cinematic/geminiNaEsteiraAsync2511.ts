// KINEO-GEMINI-NA-ESTEIRA-2511 — o acompanhamento do filme grátis que nasceu no Gemini Omni Flash 1.2 (lib/kling4TrialAsyncStatus o chama). Ordem:
//   pronto = entrega; falha provada (422/FAILED) = queda na hora; passou do prazo = UMA consulta (já feita aqui) e a espera extra só se está rodando;
//   KINEO-TRIAL-OMNI-0212 [dono 02/12]: com TRIAL_OMNI_0212 'on', passar do prazo NÃO derruba o Gemini — só a API sem resposta depois do prazo + o extra
//   (duas consultas seguidas) e os tetos [revisor 02/12]: na fila 15 min, rodando ou ilegível 30 min; quem ganha a vez pede à fal o cancelamento do Gemini;
//   a queda = (1) UM servidor ganha a vez no claim, (2) UM POST do Kling 4 reference com a entrada EXATA guardada no nascimento, (3) o claim troca para o
//   Kling 4 (daí, a lógica de hoje: prazo de 8 min e a reserva das cenas). Sem recibo do Kling 4 (recusado, incerto, ou o dono da vez sumido) = a reserva de
//   hoje, direto. Nenhuma linha aqui debita crédito. Cada queda grava o evento gemini_esteira_queda (motivo, erro da fal, sem texto de cliente).
import { randomUUID } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { CinematicClaim } from '@/lib/cinematic/claim'
import { iniciarQuedaDoGemini2511, semKling4NaQuedaDoGemini2511, trocarGeminiPorKling4_2511 } from '@/lib/cinematic/claim'
import { GEMINI_QUEDA_EVENTO, GEMINI_QUEDA_ORFA_MS, EnvioDoKling4Incerto, cancelarGeminiNaFal, decisaoDoGemini, pollGeminiTrialVideo, submitKling4DaQueda, type ConsultaDoGemini } from '@/lib/cinematic/geminiNaEsteira2511'
import { ensureKling4TrialFallback } from '@/lib/kling4TrialFallback'
import { ehModeloGeminiDoGratis } from '@/lib/cinematic/trialOmni0212' // KINEO-TRIAL-OMNI-0212
import { gravarSeloDoFilmeGratis2511 } from '@/lib/kling4TrialBudget' // [revisora 25/11, conserto 1]
import { writeServerEvent } from '@/lib/serverEvents'
import { reservarKling4DaPorta0212 } from '@/lib/cinematic/filme15sSemH30212Server' // KINEO-FILME-15S-SEM-H3-0212
import { fazFotosNaQueda2712, lerReservaGuardada2712, reservaComFotos2712, type FotosNaQuedaNoEvento2712 } from '@/lib/cinematic/soAFotoQueVai2712' // SO-A-FOTO-QUE-VAI-2712

type Identity = { db: SupabaseClient; secret: string; userId: string; generationId: string; claim: CinematicClaim; now?: number }
type Avanco = { kind: 'ordinary' | 'pending' | 'kling_done' | 'fallback_empty' | 'fala_perdida' /* KINEO-DIALOGO-VIRA-FALA-2412 */; claim: CinematicClaim; url?: string; motivo?: 'conteudo' }
export type DepsDoGemini = {
  pollGemini?: (requestId: string) => Promise<ConsultaDoGemini>
  submitKling?: (model: string, input: Record<string, unknown>) => Promise<string>
  cancelGemini?: (requestId: string) => Promise<boolean> // KINEO-TRIAL-OMNI-0212 [revisor 02/12]
  fallback?: typeof ensureKling4TrialFallback
  evento?: (metadata: Record<string, unknown>) => void
  kling4DaPorta?: (generationId: string) => Promise<boolean> // KINEO-FILME-15S-SEM-H3-0212 — só para o guardião
  fotosNaQueda?: Parameters<typeof fazFotosNaQueda2712>[1] & { atrasadas?: string[] } // SO-A-FOTO-QUE-VAI-2712 — só para o guardião
}

/** O claim é de um filme que está no Gemini agora (o marcador e o modelo assinados dizem). */
export function filmeNoGemini2511(claim: CinematicClaim): boolean {
  const m = claim.response?.kling4_trial as Record<string, unknown> | undefined
  return !!m && m.motor_do_clipe === 'gemini_omni_flash' && ehModeloGeminiDoGratis(claim.falModels[0]) // KINEO-TRIAL-OMNI-0212: ref, i2v e t2v (era só o ref)
}

export async function avancarGemini2511(args: Identity, deps: DepsDoGemini = {}): Promise<Avanco> {
  const claim = args.claim
  const marker = claim.response?.kling4_trial as Record<string, unknown>
  const gid = claim.falRequestIds[0]
  if (claim.falRequestIds.length !== 1 || !gid || marker.original_request_id !== gid) return { kind: 'pending', claim }
  const pronto = claim.authorizedCompletedUrls[0]
  if (pronto) return { kind: 'kling_done', claim, url: pronto }
  const now = args.now ?? Date.now()
  const evento = deps.evento ?? ((metadata: Record<string, unknown>) => { void writeServerEvent({ name: GEMINI_QUEDA_EVENTO, userId: args.userId, path: '/api/cinematic-clip-status', sessionId: args.generationId, metadata: { generation_id: args.generationId, ...metadata } }).catch(() => false) })
  const reserva = async (c: CinematicClaim): Promise<Avanco> => {
    let r: Awaited<ReturnType<typeof ensureKling4TrialFallback>>
    try { r = await (deps.fallback ?? ensureKling4TrialFallback)({ ...args, claim: c, reason: 'provider_failed' }) } catch { return { kind: 'pending', claim: c } }
    if (!r.ok || r.pending) return { kind: 'pending', claim: r.claim }
    if (r.noAccepted && !r.claim.authorizedCompletedUrls.some(Boolean)) {
      const m = r.claim.response?.kling4_trial as { gemini_queda?: { sem_kling4?: string } } | undefined
      const recusado = !r.ambiguous && r.claim.falRequestIds[0] === gid && m?.gemini_queda?.sem_kling4 === 'kling4_conteudo'
      return { kind: 'fallback_empty', claim: r.claim, ...(recusado ? { motivo: 'conteudo' } : {}) }
    }
    return { kind: 'ordinary', claim: r.claim }
  }
  const semKling4 = async (porque: string): Promise<Avanco> => {
    const r = await semKling4NaQuedaDoGemini2511({ db: args.db, secret: args.secret, userId: args.userId, generationId: args.generationId, geminiRequestId: gid, porque }).catch(() => null)
    return r?.ok ? reserva(r.claim) : { kind: 'pending', claim }
  }
  const queda = marker.gemini_queda as { estado?: string; token?: string; desde?: string } | undefined
  if (queda?.estado === 'sem_kling4') return reserva(claim)
  if (queda?.estado === 'fala_parada') return { kind: 'fala_perdida', claim } // KINEO-DIALOGO-VIRA-FALA-2412 — quem chamou termina o filme (estorno com trava); repetir é seguro
  if (queda?.estado === 'iniciada') {
    const desde = typeof queda.desde === 'string' ? Date.parse(queda.desde) : NaN
    if (Number.isFinite(desde) && now - desde < GEMINI_QUEDA_ORFA_MS) return { kind: 'pending', claim } // o dono da vez está enviando
    evento({ motivo: 'dono_sumiu', gemini_request_id: gid, kling4_aceito: false })
    return semKling4('dono_sumiu')
  }
  const enviado = typeof marker.submitted_at === 'string' ? Date.parse(marker.submitted_at) : NaN
  if (!Number.isFinite(enviado)) return { kind: 'pending', claim }
  let c: ConsultaDoGemini
  try { c = await (deps.pollGemini ?? ((id: string) => pollGeminiTrialVideo(id, { apiKey: process.env.FAL_KEY ?? '' })))(gid) } catch { return { kind: 'pending', claim } }
  const d = decisaoDoGemini(c, now - enviado)
  if (d.acao === 'entregar') return { kind: 'kling_done', claim, url: d.url }
  if (d.acao === 'esperar') return { kind: 'pending', claim }
  // a queda: UM servidor ganha a vez
  const token = randomUUID(), agoraIso = new Date(now).toISOString()
  const ini = await iniciarQuedaDoGemini2511({ ...args, geminiRequestId: gid, token, motivo: d.motivo, erro: d.erro, agoraIso }).catch(() => null)
  if (!ini?.ok) return { kind: 'pending', claim }
  const minha = (ini.claim.response?.kling4_trial as Record<string, unknown> | undefined)?.gemini_queda as { token?: string; estado?: string } | undefined
  if (minha?.token !== token) return { kind: 'pending', claim: ini.claim }
  // KINEO-TRIAL-OMNI-0212 [revisor 02/12, conserto 2] — só quem ganhou a vez, e só sem falha provada: pede à fal o cancelamento do Gemini (na fila não cobra;
  // best-effort, nunca lança) antes do POST do Kling 4, para a queda não pagar dois motores
  const geminiCancelado = d.motivo === 'recusa' ? null : await (deps.cancelGemini ?? ((id: string) => cancelarGeminiNaFal(id, { apiKey: process.env.FAL_KEY ?? '' })))(gid).catch(() => false)
  if (minha.estado === 'fala_parada') { // KINEO-DIALOGO-VIRA-FALA-2412 — pediu fala: nenhum POST do Kling 4 narrado
    evento({ motivo: d.motivo, erro: d.erro, gemini_request_id: gid, gemini_cancelado: geminiCancelado, kling4_aceito: false, sem_kling4: 'fala_exigida' })
    return { kind: 'fala_perdida', claim: ini.claim }
  }
  const guardada = marker.kling4_reserva as { model: string; input: Record<string, unknown> }
  // KINEO-FILME-15S-SEM-H3-0212 — o filme padrão de 15 s (porta_0212) tem teto próprio de Kling 4 por dia: estourou (ou a contagem falhou) = a reserva H3 de hoje, sem POST do Kling 4
  if (typeof marker.porta_0212 === 'string' && !(await (deps.kling4DaPorta ?? ((g: string) => reservarKling4DaPorta0212(args.db, { userId: args.userId, generationId: g, origem: 'queda_do_gemini' }).then((r) => r.ok)))(args.generationId).catch(() => false))) {
    evento({ motivo: d.motivo, erro: d.erro, gemini_request_id: gid, gemini_cancelado: geminiCancelado, kling4_aceito: false, sem_kling4: 'teto_kling4_0212' })
    const r = await semKling4NaQuedaDoGemini2511({ db: args.db, secret: args.secret, userId: args.userId, generationId: args.generationId, geminiRequestId: gid, porque: 'teto_kling4_0212' }).catch(() => null)
    return r?.ok ? reserva(r.claim) : { kind: 'pending', claim: ini.claim }
  }
  // SO-A-FOTO-QUE-VAI-2712 — as fotos que só a reserva usa são feitas agora, por quem ganhou a vez, e com o Kling 4 já liberado. Falhou, ou não há o que fazer: o pedido guardado, igual
  let entrada = guardada.input, fotosNaQueda: FotosNaQuedaNoEvento2712 | null = null
  const comFotos = lerReservaGuardada2712(marker.reserva_com_fotos_2712)
  if (comFotos) {
    const t0 = Date.now()
    try {
      const quem = deps.fotosNaQueda ?? (await import('@/lib/cinematic/soAFotoQueVaiServer2712')).fotosNaQuedaDeVerdade2712({ userId: args.userId, casa: comFotos.casa }), feitas = await fazFotosNaQueda2712(comFotos.fotos, quem)
      entrada = reservaComFotos2712(guardada.input, comFotos.com, feitas); fotosNaQueda = { pedidas: comFotos.fotos.length, feitas: feitas.size, ms: Date.now() - t0, ...(quem.atrasadas?.length ? { atrasadas: [...quem.atrasadas] } : {}) }
    } catch { entrada = guardada.input; fotosNaQueda = { pedidas: comFotos.fotos.length, feitas: 0, ms: Date.now() - t0 } }
  }
  let kid: string
  try { kid = await (deps.submitKling ?? ((m: string, i: Record<string, unknown>) => submitKling4DaQueda(m, i, { apiKey: process.env.FAL_KEY ?? '' })))(guardada.model, entrada) }
  catch (e) {
    const porque = e instanceof EnvioDoKling4Incerto ? (e.ambiguo ? 'kling4_incerto' : e.conteudo ? 'kling4_conteudo' : 'kling4_recusado') : 'kling4_incerto'
    evento({ motivo: d.motivo, erro: d.erro, gemini_request_id: gid, gemini_cancelado: geminiCancelado, kling4_aceito: false, sem_kling4: porque, ...(fotosNaQueda ? { fotos_na_queda: fotosNaQueda } : {}) })
    const r = await semKling4NaQuedaDoGemini2511({ db: args.db, secret: args.secret, userId: args.userId, generationId: args.generationId, geminiRequestId: gid, porque }).catch(() => null)
    return r?.ok ? reserva(r.claim) : { kind: 'pending', claim: ini.claim }
  }
  evento({ motivo: d.motivo, erro: d.erro, gemini_request_id: gid, gemini_cancelado: geminiCancelado, kling4_aceito: true, kling4_request_id: kid, ...(fotosNaQueda ? { fotos_na_queda: fotosNaQueda } : {}) })
  // o recibo do Kling 4: repetir a GRAVAÇÃO é seguro; repetir o POST não
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const t = await trocarGeminiPorKling4_2511({ ...args, geminiRequestId: gid, token, kling4RequestId: kid, agoraIso, ...(entrada !== guardada.input ? { entrada } : {}) }).catch(() => null)
    if (t?.ok) { await gravarSeloDoFilmeGratis2511(args.db, { jobId: args.generationId, userId: args.userId, marker: t.claim.response?.kling4_trial }); return { kind: 'pending', claim: t.claim } } // [revisora 25/11, conserto 1] a queda: "Kling 4.0" com os dois custos
  }
  return { kind: 'pending', claim: ini.claim }
}
