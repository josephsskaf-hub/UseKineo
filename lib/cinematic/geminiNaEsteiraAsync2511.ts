import { reservarEnvio0201 } from '@/lib/limiteCampanha3012'
// KINEO-GEMINI-NA-ESTEIRA-2511 — o acompanhamento do filme grátis que nasceu no Gemini Omni Flash 1.2 (lib/kling4TrialAsyncStatus o chama). Ordem:
//   pronto = entrega; falha provada (422/FAILED) = queda na hora; passou do prazo = UMA consulta (já feita aqui) e a espera extra só se está rodando;
//   KINEO-TRIAL-OMNI-0212 [dono 02/12]: com TRIAL_OMNI_0212 'on', passar do prazo NÃO derruba o Gemini — só a API sem resposta depois do prazo + o extra
//   (duas consultas seguidas) e os tetos [revisor 02/12]: na fila 15 min, rodando ou ilegível 30 min; quem ganha a vez pede à fal o cancelamento do Gemini;
//   a queda = (1) UM servidor ganha a vez no claim, (2) UM POST do Kling 4 reference com a entrada EXATA guardada no nascimento, (3) o claim troca para o
//   Kling 4 (daí, a lógica de hoje: prazo de 8 min e a reserva das cenas). Sem recibo do Kling 4 (recusado, incerto, ou o dono da vez sumido) = a reserva de
//   hoje, direto. Nenhuma linha aqui debita crédito. Cada queda grava o evento gemini_esteira_queda (motivo, erro da fal, sem texto de cliente).
import { reporMapa0201 } from '@/lib/mapaPrivado0201'
import { cancelarReservaUmaVez3112, encerrarNoPrazo3112, prazoVidu3112 } from './prazoVidu3112'
import { consultarOmniVidu3112, enviarVidu3112, consultarReserva3112, medirVidu3112 } from './envioVidu3112'
import { falhaCorridaVidu3112, complementoVidu3112, fecharVidu3112, ultimoKling3112 } from './acompanharVidu3112'
import { entradaVidu0101, RESERVA_VIDU_3112, cabeEnvio3112, custoVidu3112, type MarcaVidu } from './reservaVidu3112'
import { loadVerifiedCinematicClaim, transicaoMotor2912, vincularVidu3112 } from './claim'
import { comMotivoDaRecusa2812, recusaDeConteudo, textoRecusado3112 } from './recusaDoMotor2812'
import type { Kling4TrialAdvance } from '@/lib/kling4TrialAsyncStatus'
import { ONDA_DO_MOTOR_3112, falhaOmni3112, lerOnda3112 } from './ondaDoMotor3112'
import {
  acertarTeto2912, usaTeto2912, cancelarKling2912, erroFornecedor2912, SILENCIO_2912, type Motor2912,
  MOTOR_BOM_DE_NOVO_3012, ESPERA_NARRADO_MS, ESPERA_CORRIDA_MS, erroNarrado3012,
} from './motorCaiu2912'
import { GeminiRecusadoNoEnvio, submitGeminiTrialVideo, type EntradaDoGemini } from './geminiNaEsteira2511'
import { decisaoNoPrazoDoKling4, K4_ESPERA_QUEM_RODA_1911, K4_ESPERA_EXTRA_MS } from '@/lib/kling4TrialReserva1911'
import { KLING4_TRIAL_TIMEOUT_MS, pollKling4TrialVideo } from '@/lib/kling4Trial'
import { corridaCabe3112 } from '@/lib/limiteCampanha3012'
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
import { prazoFotos3112, fazFotosNaQueda2712, lerReservaGuardada2712, reservaComFotos2712, type FotosNaQuedaNoEvento2712 } from '@/lib/cinematic/soAFotoQueVai2712' // SO-A-FOTO-QUE-VAI-2712
import { contaFotos3112 } from './custoFotos3112'

const ESPERAS_FALA_MS = [0, 10_000, 20_000, 40_000] as const
const TETO_FALA_MS = 360_000
const DONO_REENVIO_MS = 20_000
type Identity = { db: SupabaseClient; secret: string; userId: string; generationId: string; claim: CinematicClaim; now?: number }
type Avanco = Kling4TrialAdvance

function erroOmni(c: ConsultaDoGemini) {
  if (c.status !== 'failed') return 'prazo'
  if (!c.apiFora && recusaDeConteudo({ message: c.erro })) return 'conteudo'
  return /^http_\d{3}\b/.exec(c.erro ?? '')?.[0] ?? 'falhou'
}
export type DepsDoGemini = {
  pollGemini?: (requestId: string) => Promise<ConsultaDoGemini>
  submitKling?: (model: string, input: Record<string, unknown>) => Promise<string>
  cancelGemini?: (requestId: string) => Promise<boolean> // KINEO-TRIAL-OMNI-0212 [revisor 02/12]
  fallback?: typeof ensureKling4TrialFallback
  evento?: (metadata: Record<string, unknown>) => void
  kling4DaPorta?: (generationId: string) => Promise<boolean> // KINEO-FILME-15S-SEM-H3-0212 — só para o guardião
  fotosNaQueda?: Parameters<typeof fazFotosNaQueda2712>[1] & { atrasadas?: string[]; conta?: { nano: number } } // SO-A-FOTO-QUE-VAI-2712 — só para o guardião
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
  const corte0101 = (marker.motor_2912 as { rascunho_0101?: { pronto?: number } } | undefined)?.rascunho_0101
  if (corte0101?.pronto) return (await import('./rascunho0101')).avancar0101(args)
  const now = args.now ?? Date.now()
  const ajustarCorrida = RESERVA_VIDU_3112 !== 'off'
  const inicioFilme = Date.parse(String(marker.primeiro_envio_3112 ?? marker.submitted_at))
  const prazoFinal = ajustarCorrida && now - inicioFilme >= KLING4_TRIAL_TIMEOUT_MS + K4_ESPERA_EXTRA_MS
  if (now >= prazoVidu3112(claim.response)) return encerrarNoPrazo3112(args)
  const evento = deps.evento ?? ((metadata: Record<string, unknown>) => {
    void import('./registroMotor0201').then(m => m.falha0201(args, 'gemini', m.motivo0201(metadata.motivo === 'prazo' ? 'prazo' : metadata.erro),
      'fila', metadata.vidu_aceito ? 'vidu_q4' : metadata.kling4_aceito ? 'kling4' : null)).catch(() => {})
    void writeServerEvent({ name: GEMINI_QUEDA_EVENTO, userId: args.userId, path: '/api/cinematic-clip-status', sessionId: args.generationId, metadata: { generation_id: args.generationId, ...metadata } }).catch(() => false) })
  const reserva = async (c: CinematicClaim): Promise<Avanco> => {
    let r: Awaited<ReturnType<typeof ensureKling4TrialFallback>>
    try { r = await (deps.fallback ?? ensureKling4TrialFallback)({ ...args, claim: c, reason: 'provider_failed' }) } catch { return { kind: 'pending', claim: c } }
    if (!r.ok || r.pending) return { kind: 'pending', claim: r.claim }
    if (r.noAccepted && !r.claim.authorizedCompletedUrls.some(Boolean)) {
      const m = r.claim.response?.kling4_trial as { gemini_queda?: { estado?: string; sem_kling4?: string; motivo?: string; erro?: string }; motor_2912?: Motor2912; fallback_started?: boolean } | undefined
      // A transição assinada da corrida só ocorre após o fim ou o prazo dos motores.
      // Também cobre os claims já presos, sem comprar outra cena ou repetir um POST.
      if (m?.gemini_queda?.sem_kling4 === 'corrida_sem_clipe') {
        const motor = m.motor_2912
        const chance = motor?.segundaChance
        const incerto = chance?.estado === 'incerto' || chance?.estado === 'enviando' ||
          motor?.reenvio === 'incerto' || motor?.reenvio === 'enviando'
        if (!motor?.kling || motor.vencedor || m.gemini_queda.estado !== 'sem_kling4' || m.fallback_started ||
            r.ambiguous || r.claim.authority !== c.authority || r.claim.falRequestIds[0] !== gid ||
            (incerto && !prazoFinal && !(now - motor.inicioKling! >= KLING4_TRIAL_TIMEOUT_MS))) return { kind: 'pending', claim: r.claim }
        const motores = [
          { motor: 'omni', erro: motor.erroOmni ?? (chance ? 'http_5xx' : 'sem_detalhe') },
          { motor: 'kling4', erro: motor.erroKling ?? 'sem_detalhe' },
        ]
        if (chance && chance.estado !== 'espera') motores.push({ motor: 'omni_3', erro: motor.erroTerceiro ??
          (incerto ? 'sem_recibo_prazo' : chance.estado === 'recusado' ? 'recusado' : 'sem_detalhe') })
        // falhaKling é a prova do slot cobrado. Na corrida esse ID continua sendo do Omni.
        return { kind: 'fallback_empty', claim: r.claim, falhaKling: { requestId: gid, model: claim.falModels[0] },
          // O texto é a causa quando o Omni o recusou, sozinho ou junto com o Kling. Omni fora do ar nunca culpa a pessoa.
          motores, ...(textoRecusado3112([motor.erroOmni, motor.erroTerceiro], motor.erroKling === 'content_policy_violation') ? { motivo: 'conteudo' } : {}) }
      }
      const queda = m?.gemini_queda
      const recusado = !r.ambiguous && r.claim.falRequestIds[0] === gid && queda?.sem_kling4 === 'kling4_conteudo'
      // O Kling recusou já no POST. Só um 5xx do trabalho confirmado pelo Omni prova o fim do ID.
      const http = queda?.motivo === 'api_fora' && /^http_5\d\d\b/.exec(queda.erro ?? '')?.[0]
      if (recusado && http && !m?.fallback_started && r.claim.authority === c.authority) {
        return { kind: 'fallback_empty', claim: r.claim, falhaKling: { requestId: gid, model: claim.falModels[0] },
          motores: [{ motor: 'omni', erro: http }, { motor: 'kling4', erro: 'content_policy_violation' }] }
      }
      return { kind: 'fallback_empty', claim: r.claim, ...(textoRecusado3112(queda, recusado) ? { motivo: 'conteudo' } : {}) }
    }
    return { kind: 'ordinary', claim: r.claim }
  }
  const semKling4 = async (porque: string): Promise<Avanco> => {
    const r = await semKling4NaQuedaDoGemini2511({ db: args.db, secret: args.secret, userId: args.userId, generationId: args.generationId, geminiRequestId: gid, porque }).catch(() => null)
    return r?.ok ? reserva(r.claim) : { kind: 'pending', claim }
  }
  const motor = marker.motor_2912 as Motor2912 | undefined
  const queda = marker.gemini_queda as { erro?: string; estado?: string; token?: string; desde?: string } | undefined
  if (queda?.estado === 'sem_kling4') {
    if (motor?.vidu && (queda as { sem_kling4?: string }).sem_kling4 === 'corrida_sem_clipe') return falhaCorridaVidu3112(claim)
    return reserva(claim)
  }
  if (queda?.estado === 'fala_parada') return { kind: 'fala_perdida', claim } // KINEO-DIALOGO-VIRA-FALA-2412 — quem chamou termina o filme (estorno com trava); repetir é seguro
  if (queda?.estado === 'iniciada') {
    const desde = typeof queda.desde === 'string' ? Date.parse(queda.desde) : NaN
    if (Number.isFinite(desde) && now - desde < GEMINI_QUEDA_ORFA_MS) return { kind: 'pending', claim } // o dono da vez está enviando
    evento({ motivo: 'dono_sumiu', gemini_request_id: gid, kling4_aceito: false })
    if (motor && queda.erro === 'silencio_2912') {
      const r = await transicaoMotor2912(args, { ...motor, semKling: 'dono_sumiu' }).catch(() => null)
      return r?.ok ? { kind: 'pending', claim: r.claim } : { kind: 'pending', claim }
    }
    return semKling4('dono_sumiu')
  }
  const enviado = typeof marker.submitted_at === 'string' ? Date.parse(marker.submitted_at) : NaN
  if (!Number.isFinite(enviado)) return { kind: 'pending', claim }
  const idade = now - enviado
  const falado = !!claim.response?.fala_exigida_2412
  const agora = () => args.now ?? Date.now()
  const original = (claim.response?.scene_fal_inputs as EntradaDoGemini[] | undefined)?.[0]
  const narrado = MOTOR_BOM_DE_NOVO_3012 === 'public' && !falado && claim.response?.duration === 15 &&
    original?.duration === 15 && !!original.prompt
  const falha = falado ? motor?.falhaFala : narrado && motor?.falhaNarrada
  const pendente: Avanco = { kind: 'pending', claim }
  const poll = deps.pollGemini ?? (motor?.vidu ? consultarOmniVidu3112 : (id: string) => pollGeminiTrialVideo(id, { apiKey: process.env.FAL_KEY ?? '' }))
  const cancelar = deps.cancelGemini ?? ((id: string) => cancelarGeminiNaFal(id, { apiKey: process.env.FAL_KEY ?? '' }))
  const registrar = (name: string, dados: Record<string, unknown>) => writeServerEvent({ name, userId: args.userId,
    path: '/api/cinematic-clip-status', sessionId: args.generationId, metadata: { generation_id: args.generationId, ...dados } }).catch(() => false)
  const semCorrida = async (motivo: string, base: CinematicClaim = claim): Promise<Avanco> => {
    if (!motor) return pendente
    const r = await transicaoMotor2912({ ...args, claim: base }, { ...motor, semKling: motivo }).catch(() => null)
    return r?.ok ? { kind: 'pending', claim: r.claim } : pendente
  }
  if (motor?.reenvio === 'enviando' && now - (motor.desde ?? 0) < DONO_REENVIO_MS) return pendente
  // Inclui o dono que sumiu depois do POST, antes de gravar o recibo.
  const semRecibo = motor?.reenvio === 'incerto' || motor?.reenvio === 'enviando'
  const ler = async (id = gid): Promise<ConsultaDoGemini> => {
    try { return await poll(id) } catch { return { status: 'processing', url: null, erro: 'rede', apiFora: true } }
  }
  // Um reserva encerrado ou sem recibo não dá prova de falha do outro motor.
  // Não disputar de novo nem gastar crédito enquanto um POST ainda puder estar vivo.
  const marca = motor?.vidu
  const comErroOmni = (m: Motor2912, g: ConsultaDoGemini | null): Motor2912 => {
    if (!g || g.status !== 'failed') return m
    if (!m.segundaChance) return { ...m, erroOmni: erroOmni(g) }
    return m.segundaChance.estado === 'aceito' ? { ...m, erroTerceiro: erroOmni(g) } : m
  }
  const omniPendente = (g: ConsultaDoGemini | null) => semRecibo || motor?.segundaChance?.estado === 'incerto' ||
    motor?.segundaChance?.estado === 'enviando' || !!g && g.status !== 'failed'
  if (motor && marca && (motor.semKling || marca.troca && !marca.fim)) {
    const chance = motor.segundaChance
    const id = chance ? chance.estado === 'aceito' ? chance.id : null : gid
    const g = id ? await ler(id) : null
    if (id && g?.status === 'done' && g.url) {
      const r = await transicaoMotor2912(args, { ...motor, vencedor: 'omni' }, { url: g.url })
      if (!r.ok) return pendente
      await gravarSeloDoFilmeGratis2511(args.db, { jobId: args.generationId, userId: args.userId, marker: r.claim.response?.kling4_trial })
      return { kind: 'kling_done', claim: r.claim, url: g.url }
    }
    if (!marca.fim || marca.motivo === 'incerto' || marca.motivo === 'kling_incerto' || omniPendente(g)) return pendente
    const fim = await transicaoMotor2912(args, comErroOmni(motor, g), { reserva: 'corrida_sem_clipe' })
    return fim.ok ? falhaCorridaVidu3112(fim.claim) : pendente
  }
  // O primeiro resultado utilizável não aguarda a outra API. Se as duas
  // respostas já estão prontas na mesma rodada, a preferência é do Omni.
  if (motor?.kling) {
    const kid = motor.kling
    const v = motor.vidu?.id === kid && !motor.vidu.kling ? motor.vidu : undefined
    let omniNaFila = false, klingNaFila = false
    // O navegador conhece o primeiro ID e o do reenvio. O terceiro recibo
    // fica só no claim assinado, inclusive se a chave desligar durante a corrida.
    const chance = motor.segundaChance
    const terceiro = chance?.estado === 'aceito' ? chance.id : undefined
    let semCustoOmni = chance?.estado === 'espera' || chance?.estado === 'recusado'
    const lerTerceiro = async (): Promise<ConsultaDoGemini> => {
      if (!terceiro) return { status: 'failed', url: null, erro: null }
      // A consulta normal pode levar 32 s. Não segurar o prazo do Kling por uma API lenta.
      let timer: ReturnType<typeof setTimeout> | undefined
      try {
        return await Promise.race([ler(terceiro), new Promise<ConsultaDoGemini>(resolve => {
          timer = setTimeout(() => resolve(marca
            ? { status: 'processing', url: null, erro: null, apiFora: true }
            : { status: 'processing', url: null, erro: null }), 5000)
        })])
      } finally { clearTimeout(timer) }
    }
    const omni = (chance ? lerTerceiro() : ler()).then(r => {
      omniNaFila = r.status === 'pending'
      if (terceiro && r.status === 'failed' && /^http_(504|400|422)\b/i.test(r.erro ?? '')) semCustoOmni = true
      return r
    })
      .then(r => ({ ...r, motor: 'omni' as const }))
    let klingFalhou = chance?.estado === 'aceito' && !!chance.klingFalhou
    const kling = (klingFalhou ? Promise.resolve({ status: 'failed' as const, url: null, motivo: undefined })
      : motor.vidu ? consultarReserva3112(kid, now - motor.inicioKling!, !!v, true)
      : comMotivoDaRecusa2812(f => pollKling4TrialVideo(kid, { apiKey: process.env.FAL_KEY ?? '', fetchImpl: f })))
      .then(r => { klingNaFila = r.status === 'pending'; klingFalhou = !!chance && r.status === 'failed'; return r })
      .then(r => ({ ...r, motor: 'kling4' as const }))
    const primeiro = await Promise.race([omni, kling])
    let pronto = primeiro.status === 'done' ? primeiro : await (primeiro.motor === 'omni' ? kling : omni)
    if (pronto.motor === 'kling4' && pronto.status === 'done') {
      // A leitura do Omni tem mais etapas assíncronas. Empate no mesmo
      // ciclo do servidor favorece o original, sem esperar uma rede lenta.
      const empate = await Promise.race([omni, new Promise<null>(resolve => setTimeout(() => resolve(null), 0))])
      if (empate?.status === 'done' && empate.url) pronto = empate
    }
    if (pronto.status === 'done' && pronto.url) {
      const fim = v && custoVidu3112({ ...v, fim: pronto.motor === 'omni' ? 'cancelado' : 'ok' })
      const r = await transicaoMotor2912(args, { ...motor, ...(fim && { vidu: fim }), vencedor: v && pronto.motor === 'kling4' ? 'vidu_q4' : pronto.motor }, { url: pronto.url }).catch(() => null)
      if (!r?.ok) return pendente
      // Descontar apenas com IN_QUEUE observado antes do cancelamento aceito.
      // Consulta lenta, processamento ou empate mantêm os dois custos.
      // Sem o segundo ID, a fila e o cancelamento do primeiro não provam economia.
      const naFila = !semRecibo && (pronto.motor === 'omni' ? klingNaFila : omniNaFila)
      const cancelou = klingFalhou || ((semRecibo || semCustoOmni || (chance && !terceiro)) && pronto.motor === 'kling4') ? false :
        await (pronto.motor === 'omni' && motor.vidu ? cancelarReservaUmaVez3112(args, kid, !!v, false) : pronto.motor === 'omni' ? cancelarKling2912(kid) : cancelar(terceiro ?? gid)).catch(() => false)
      if (fim) await fecharVidu3112({ ...args, claim: r.claim }, fim)
      else if (!motor.vidu && usaTeto2912(marker)) {
        // Um 504 terminal confirmado também não é cobrado. Recibo incerto mantém os dois custos.
        const resultado = semCustoOmni ? 'cancelled_omni' : naFila && cancelou
          ? (pronto.motor === 'omni' ? 'cancelled_kling4' : 'cancelled_omni') : 'both'
        await acertarTeto2912(args, resultado)
      }
      await Promise.all([registrar('corrida_dos_motores_2912', { vencedor: v && pronto.motor === 'kling4' ? 'vidu_q4' : pronto.motor, segundos: Math.floor(idade / 1000), cancelado: cancelou,
        ...(chance && chance.estado !== 'espera' ? { por: 'segunda_chance' } : {}) }),
        gravarSeloDoFilmeGratis2511(args.db, { jobId: args.generationId, userId: args.userId, marker: r.claim.response?.kling4_trial })])
      return { kind: 'kling_done', claim: r.claim, url: pronto.url }
    }
    const g = await omni, k = await kling
    const erroKling = motor.erroKling ?? (k.status !== 'failed' ? 'prazo' : k.motivo ? 'content_policy_violation' : 'falhou')
    const idadeKling = now - motor.inicioKling!
    if (chance) {
      // Não mudar a assinatura sob o POST de outro servidor, nem na virada do prazo.
      if (!prazoFinal && chance.estado === 'enviando' && now - (chance.desde ?? chance.apos) < DONO_REENVIO_MS) return pendente
    }
    if (motor.vidu) {
      const conteudo = 'motivo' in k && k.motivo === 'conteudo'
      const cancelado = 'cancelado' in k && k.cancelado
      if (v && k.status === 'failed' && !cancelado) {
        return ultimoKling3112(args, conteudo ? { ...v, recusaVidu: true } : v, comErroOmni(motor, g), omniPendente(g))
      }
      const prazo = idadeKling >= KLING4_TRIAL_TIMEOUT_MS && decisaoNoPrazoDoKling4({
        status: k.status, temUrl: false, idadeMs: idadeKling, prazoMs: KLING4_TRIAL_TIMEOUT_MS }) === 'timeout'
      if (k.status === 'failed' || prazo) {
        if (k.status !== 'failed' && (!('vivo' in k && k.vivo) ||
            !await cancelarReservaUmaVez3112(args, kid, !!v).catch(() => false))) return pendente
        // O recibo público continua sendo o do Omni até haver um vencedor.
        const motivo = conteudo ? 'conteudo' : prazo || cancelado ? 'prazo' : 'falha'
        const fim = custoVidu3112({ ...motor.vidu, fim: conteudo ? 'conteudo' : 'falha_tecnica', motivo })
        const r = await transicaoMotor2912(args, { ...comErroOmni(motor, g), vidu: fim, kling: undefined,
          ...(!v && { erroKling }), semKling: motivo }, omniPendente(g) ? {} : { reserva: 'corrida_sem_clipe' })
        if (!r.ok) return pendente
        if (v) await fecharVidu3112({ ...args, claim: r.claim }, fim)
        if (omniPendente(g)) return { ...pendente, claim: r.claim }
        return falhaCorridaVidu3112(r.claim)
      }
      if (!chance || idadeKling >= KLING4_TRIAL_TIMEOUT_MS) return pendente
    }
    const vigente = !prazoFinal && (idadeKling < KLING4_TRIAL_TIMEOUT_MS || (K4_ESPERA_QUEM_RODA_1911 &&
      decisaoNoPrazoDoKling4({ status: k.status, temUrl: false, idadeMs: idadeKling, prazoMs: KLING4_TRIAL_TIMEOUT_MS }) === 'esperar'))
    if (chance) {
      if (vigente && klingFalhou && chance.estado === 'aceito' && g.status !== 'failed') {
        // FAILED é terminal, mas não prova que o Kling saiu de graça.
        if (chance.klingFalhou) return pendente
        const r = await transicaoMotor2912(args, { ...motor, erroKling, segundaChance: { ...chance, klingFalhou: true } }).catch(() => null)
        return r?.ok ? { kind: 'pending', claim: r.claim } : pendente
      }
      if (vigente && k.status !== 'failed') {
        if (terceiro && g.status === 'failed') {
          const r = await transicaoMotor2912(args, { ...motor, erroTerceiro: erroOmni(g), segundaChance: { apos: chance.apos, estado: semCustoOmni ? 'recusado' : 'falhou' } }).catch(() => null)
          return r?.ok ? { kind: 'pending', claim: r.claim } : pendente
        }
        if (!narrado || chance.estado !== 'espera' || now < chance.apos || idadeKling >= KLING4_TRIAL_TIMEOUT_MS) return pendente
        if (motor.vidu && !cabeEnvio3112(motor.vidu, 'omni')) return pendente
        const enviando = { ...motor, segundaChance: { ...chance, estado: 'enviando' as const, desde: agora() } }
        const dono = await transicaoMotor2912(args, enviando).catch(() => null)
        if (!dono?.ok) return pendente
        if (usaTeto2912(marker) && !await reservarEnvio0201(args, 'reenvio')) return pendente
        const eventoEnvio = registrar('gemini_esteira_reenvio_2912', { tentativa: 3, esperou_ms: agora() - chance.apos + ESPERA_CORRIDA_MS })
        let erroTerceiro: string | undefined
        const recibo = await submitGeminiTrialVideo(await reporMapa0201(args.userId, original), { apiKey: process.env.FAL_KEY ?? '', prazoDoReciboMs: 5000 }, claim.falModels[0])
          .then(job => ({ ...chance, estado: 'aceito' as const, id: job.requestId }))
          .catch(e => {
            if (motor.vidu && e instanceof GeminiRecusadoNoEnvio) erroTerceiro = 'http_' + e.http
            return { ...chance, estado: e instanceof GeminiRecusadoNoEnvio ? 'recusado' as const : 'incerto' as const }
          })
        const salvar = () => transicaoMotor2912({ ...args, claim: dono.claim }, { ...motor, segundaChance: recibo, ...(erroTerceiro && { erroTerceiro }),
          ...(motor.vidu && recibo.estado !== 'recusado' && { vidu: custoVidu3112({ ...motor.vidu, omni: motor.vidu.omni + 1 }) }) }).catch(() => null)
        let salvo = await salvar()
        if (!salvo?.ok) salvo = await salvar()
        await eventoEnvio
        if (motor.vidu?.kling && recibo.estado !== 'recusado')
          await medirVidu3112(args, custoVidu3112({ ...motor.vidu, omni: motor.vidu.omni + 1 }))
        if (!salvo?.ok && 'id' in recibo) await cancelar(recibo.id).catch(() => false)
        return salvo?.ok ? { kind: 'pending', claim: salvo.claim } : pendente
      }
    } else {
      if (k.status !== 'failed' && (ajustarCorrida ? vigente : idadeKling < KLING4_TRIAL_TIMEOUT_MS)) return pendente
      if (!prazoFinal && g.status !== 'failed' && decisaoDoGemini(g, idade).acao === 'esperar') return pendente
    }
    const fim = { ...motor, erroKling, ...(chance ? (terceiro ? { erroTerceiro: erroOmni(g) } : {}) : { erroOmni: erroOmni(g) }) }
    const r = await transicaoMotor2912(args, fim, { reserva: 'corrida_sem_clipe' }).catch(() => null)
    if (r?.ok && ajustarCorrida) {
      if (k.status !== 'failed') await cancelarKling2912(kid).catch(() => false)
      if (!chance && !semRecibo && g.status !== 'failed') await cancelar(gid).catch(() => false)
    }
    if (r?.ok && chance) {
      const cancelado = terceiro && g.status !== 'failed' && await cancelar(terceiro).catch(() => false)
      await acertarTeto2912(args, semCustoOmni || (omniNaFila && cancelado) ? 'cancelled_omni' : 'both')
    }
    return r?.ok ? reserva(r.claim) : pendente
  }
  // Não deixar uma consulta de rede de até 32 s adiar o segundo motor.
  const silencio = motor && !motor.semCorrida && !motor.semKling && !claim.response?.fala_exigida_2412 && idade >= SILENCIO_2912
  let c: ConsultaDoGemini
  if (falha) {
    // O ID já terminou. A espera pertence ao claim, sem prender o servidor nem reiniciar a cada consulta.
    if (now < falha.apos && (!falado || idade < TETO_FALA_MS)) return pendente
    c = { status: 'failed', url: null, erro: falha.erro, apiFora: true }
  } else if (silencio) {
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      c = await Promise.race([ler(), new Promise<ConsultaDoGemini>(resolve => {
        timer = setTimeout(() => resolve({ status: 'processing', url: null, erro: null }), 1000)
      })])
    } finally { clearTimeout(timer) }
  } else {
    try { c = motor ? await ler() : await poll(gid) } catch { return pendente }
  }
  // O prazo para abrir outro pedido é do filme. Fila, processamento e consulta são do ID atual.
  const idadeDoPedido = falado && motor?.reenvio === 'aceito' && typeof motor.desde === 'number'
    ? now - motor.desde : idade
  let d = decisaoDoGemini(c, idadeDoPedido)
  if (d.acao === 'entregar') {
    if (!motor) return { kind: 'kling_done', claim, url: d.url }
    if (typeof corte0101 !== 'undefined' && corte0101 && motor.primeiro === gid && !motor.semKling && !motor.reenvio)
      return (await import('./rascunho0101')).avancar0101(args, d.url)
    const r = await transicaoMotor2912(args, { ...motor, vencedor: 'omni' }, { url: d.url }).catch(() => null)
    if (!r?.ok) return pendente
    if (usaTeto2912(marker)) {
      // Se o segundo POST foi recusado, só o Omni pode ser cobrado.
      if (motor.semKling === 'kling4_recusado' || motor.semKling === 'kling4_conteudo') {
        await acertarTeto2912(args, 'rejected_kling4')
      } else if (motor.semKling) {
        await acertarTeto2912(args, 'both')
      } else {
        await acertarTeto2912(args, 'omni')
      }
    }
    return { kind: 'kling_done', claim: r.claim, url: d.url }
  }
  const erro = motor && (narrado ? erroNarrado3012(c, usaTeto2912(marker)) : erroFornecedor2912(c))
  // A fala continua com as mesmas tentativas. Uma recusa dentro de um 504 não vira
  // indisponibilidade quando a telemetria reduz o detalhe a um código HTTP.
  const semSinal = falado && erro && (motor?.falhaFala?.semSinal || !falhaOmni3112(c.erro))
  const feitos = motor?.reenviosFala ?? (motor?.reenvio === 'aceito' ? 1 : 0)
  const espera = ESPERAS_FALA_MS[feitos]
  const podeReenviar = motor && (falado
    ? !semRecibo && espera !== undefined && agora() - enviado < TETO_FALA_MS
    : !motor.reenvio && idade <= 120_000 && (!narrado || agora() - enviado + (falha ? 0 : ESPERA_NARRADO_MS) <= 120_000))
  // O prazo da espera original começa na falha, mesmo se a consulta da onda expirar.
  const falhouEm = ONDA_DO_MOTOR_3112 === 'public' && narrado && !falha && motor && erro && podeReenviar &&
    !motor.semKling && idade >= 0 && !marker.fala_2511 && claim.response?.estrela_sobretaxa_cr == null &&
    claim.response?.aspect !== '16:9' && String(original?.aspect_ratio) !== '16:9' &&
    falhaOmni3112(c.erro) ? agora() : null
  const porta = typeof marker.porta_0212 === 'string' || motor?.porta
  const reservarPorta = (onda: boolean) => (deps.kling4DaPorta ?? ((g: string) =>
    reservarKling4DaPorta0212(args.db, { userId: args.userId, generationId: g, origem: 'queda_do_gemini', unica: onda })
      .then(r => r.ok)))(args.generationId).catch(() => false)
  let onda = falhouEm === null ? null : await lerOnda3112(args.db, falhouEm, args.generationId)
  if (onda && porta && !await reservarPorta(true)) onda = null
  if (!onda && motor && erro && podeReenviar && !motor.semKling && idade >= 0) {
    const entrada = original
    if (entrada?.duration === 15 && entrada.prompt) {
      if (narrado && !falha) {
        const r = await transicaoMotor2912(args, { ...motor, falhaNarrada: { erro, apos: (falhouEm ?? agora()) + ESPERA_NARRADO_MS } }).catch(() => null)
        return r?.ok ? { kind: 'pending', claim: r.claim } : pendente
      }
      if (falado && espera && !falha) {
        const r = await transicaoMotor2912(args, { ...motor, falhaFala: { erro, apos: agora() + espera, ...(semSinal ? { semSinal: true } : {}) } }).catch(() => null)
        return r?.ok ? { kind: 'pending', claim: r.claim } : pendente
      }
      const { falhaFala: anterior, falhaNarrada, ...base } = motor
      const envio = { ...base, ...(falado ? { reenviosFala: feitos + 1, anteriores: [...(base.anteriores ?? []), gid].slice(-6) } : {}), reenvio: 'enviando' as const, desde: falado ? agora() : now }
      const ini = await transicaoMotor2912(args, envio).catch(() => null)
      if (!ini?.ok) return pendente
      // A própria transição pode atravessar o limite. A consulta seguinte fecha pela queda habitual.
      if (falado && agora() - enviado >= TETO_FALA_MS) return { kind: 'pending', claim: ini.claim }
      let semPedido = narrado && agora() - enviado > 120_000
      if (!semPedido && usaTeto2912(marker) && !await reservarEnvio0201(args, 'reenvio')) semPedido = true
      const eventoReenvio = !semPedido && registrar('gemini_esteira_reenvio_2912', { segundos: Math.floor(idade / 1000), erro: semSinal ? 'recusa' : erro, ...(falado ? { reenvio: feitos + 1 } : {}),
        ...(narrado && falhaNarrada ? { tentativa: 2, esperou_ms: agora() - falhaNarrada.apos + ESPERA_NARRADO_MS } : {}) })
      const job = semPedido ? null : await submitGeminiTrialVideo(await reporMapa0201(args.userId, entrada), { apiKey: process.env.FAL_KEY ?? '' }, claim.falModels[0]).catch(e => {
        semPedido = narrado && e instanceof GeminiRecusadoNoEnvio
        return null
      })
      const recibo = { ...envio, reenvio: job ? 'aceito' as const : semPedido ? 'sem_pedido' as const : 'incerto' as const }
      const gravar = () => transicaoMotor2912({ ...args, claim: ini.claim }, recibo, { omni: job?.requestId }).catch(() => null)
      let r = await gravar()
      if (!r?.ok) r = await gravar()
      await eventoReenvio
      if (!r?.ok) return pendente
      if (!job) return avancarGemini2511({ ...args, claim: r.claim }, { ...deps, pollGemini: async () => c })
      await Promise.all([cancelar(gid).catch(() => false), gravarSeloDoFilmeGratis2511(args.db, { userId: args.userId, jobId: args.generationId, marker: r.claim.response?.kling4_trial })])
      return { kind: 'pending', claim: r.claim }
    }
  }
  if (erro) d = { acao: 'queda', motivo: 'api_fora', erro: semSinal ? 'recusa' : erro }
  if (motor?.semKling) {
    if (d.acao === 'esperar') return pendente
    const r = await transicaoMotor2912(args, motor, { reserva: motor.semKling }).catch(() => null)
    return r?.ok ? reserva(r.claim) : pendente
  }
  // Complemento negado: preservar a decisão normal de espera ou queda para Kling sozinho.
  const corrida = !motor?.semCorrida && !claim.response?.fala_exigida_2412 && (semRecibo || (silencio && c.status !== 'failed'))
  if (corrida) d = { acao: 'queda', motivo: 'prazo', erro: 'silencio_2912' }
  if (d.acao === 'esperar') return pendente
  // a queda: UM servidor ganha a vez
  const token = randomUUID(), agoraIso = new Date(now).toISOString()
  const ini = await iniciarQuedaDoGemini2511({ ...args, geminiRequestId: gid, token, motivo: d.motivo, erro: d.erro, agoraIso }).catch(() => null)
  if (!ini?.ok) return { kind: 'pending', claim }
  const minha = (ini.claim.response?.kling4_trial as Record<string, unknown> | undefined)?.gemini_queda as { token?: string; estado?: string } | undefined
  if (minha?.token !== token) return { kind: 'pending', claim: ini.claim }
  if (onda) void writeServerEvent({ name: 'onda_do_motor_3112', userId: args.userId, path: '/api/cinematic-clip-status',
    sessionId: args.generationId, metadata: { ...onda, poupou: 'reenvio' } }).catch(() => false)
  // KINEO-TRIAL-OMNI-0212 [revisor 02/12, conserto 2] — só quem ganhou a vez, e só sem falha provada: pede à fal o cancelamento do Gemini (na fila não cobra;
  // best-effort, nunca lança) antes do POST do Kling 4, para a queda não pagar dois motores
  const segunda = narrado && erro && motor && (onda || motor.reenvio === 'aceito') && usaTeto2912(marker) && !motor.semCorrida
  const cancelarNaQueda = async () => segunda ? null : cancelar(gid).catch(() => false)
  const geminiCancelado = corrida || d.motivo === 'recusa' ? null : await cancelarNaQueda()
  if (minha.estado === 'fala_parada') { // KINEO-DIALOGO-VIRA-FALA-2412 — pediu fala: nenhum POST do Kling 4 narrado
    evento({ motivo: d.motivo, erro: d.erro, gemini_request_id: gid, gemini_cancelado: geminiCancelado, kling4_aceito: false, sem_kling4: 'fala_exigida' })
    return { kind: 'fala_perdida', claim: ini.claim }
  }
  const guardada = marker.kling4_reserva as { model: string; input: Record<string, unknown> }
  // KINEO-FILME-15S-SEM-H3-0212 — o filme padrão de 15 s (porta_0212) tem teto próprio de Kling 4 por dia: estourou (ou a contagem falhou) = a reserva H3 de hoje, sem POST do Kling 4
  if (porta && !onda && !await reservarPorta(false)) {
    evento({ motivo: d.motivo, erro: d.erro, gemini_request_id: gid, gemini_cancelado: geminiCancelado, kling4_aceito: false, sem_kling4: 'teto_kling4_0212' })
    if (corrida) return semCorrida('teto_kling4_0212', ini.claim)
    const r = await semKling4NaQuedaDoGemini2511({ db: args.db, secret: args.secret, userId: args.userId, generationId: args.generationId, geminiRequestId: gid, porque: 'teto_kling4_0212' }).catch(() => null)
    return r?.ok ? reserva(r.claim) : { kind: 'pending', claim: ini.claim }
  }
  let vidu: MarcaVidu | undefined
  if (RESERVA_VIDU_3112 !== 'off' && marker.ativar_vidu_3112 === true && motor && narrado && marker.fala_2511 == null && claim.response?.aspect === '9:16') {
    const caminho = corrida ? 'corrida' : onda ? 'onda' : 'queda'
    const omni = motor.reenvio === 'aceito' || semRecibo ? 2 : 1
    // Antes de qualquer segundo motor, garantir o complemento global e o do país.
    let limiteMilliusd: number | undefined
    if (!await complementoVidu3112(args, marker, limite => {
      limiteMilliusd = limite
      return custoVidu3112({ caminho, inicio: now, segundos: 15, omni, vidu: true, kling: false }).cost_usd * 1000 <= limite
    })) {
      if (corrida) return semCorrida('teto', ini.claim)
      return semKling4('teto')
    }
    if (usaTeto2912(marker) && !await reservarEnvio0201(args, 'vidu')) return corrida ? semCorrida('teto', ini.claim) : semKling4('teto')
    const envio = await enviarVidu3112(args, await reporMapa0201(args.userId, entradaVidu0101(original, marker)), caminho, omni)
    vidu = envio.marca
    if (limiteMilliusd !== undefined) vidu.limiteMilliusd = limiteMilliusd
    if (vidu.kling && !cabeEnvio3112(vidu, 'kling'))
      vidu = envio.marca = custoVidu3112({ ...vidu, kling: false, motivo: 'teto', fim: 'falha_tecnica' })
    if (!vidu.kling) {
      const chance = segunda && envio.job ? { segundaChance: { estado: 'espera' as const, apos: agora() + ESPERA_CORRIDA_MS } } : null
      const base = { ...args, claim: ini.claim }
      const salvar = () => corrida && !envio.job
        ? transicaoMotor2912(base, { ...motor, vidu, semKling: vidu!.motivo })
        : (corrida || chance) && envio.job
        ? transicaoMotor2912(base, { ...motor, ...chance, vidu, kling: envio.job.requestId, inicioKling: vidu!.inicio })
        : vincularVidu3112(base, envio.marca, now, { token })
      let t = await salvar().catch(() => null)
      if (!t?.ok) t = await salvar().catch(() => null)
      if (!t?.ok) {
        if (envio.job) {
          // Uma resposta perdida da gravação pode esconder um recibo já vinculado.
          const atual = await loadVerifiedCinematicClaim(args).catch(() => null)
          const registrado = (atual?.ok ? atual.claim?.response?.kling4_trial : undefined) as { vidu_3112?: MarcaVidu } | undefined
          if (atual?.ok && (!registrado || registrado.vidu_3112?.id !== envio.job.requestId))
            await cancelarReservaUmaVez3112(args, envio.job.requestId, true, false).catch(() => false)
        }
        return pendente
      }
      evento({ motivo: d.motivo, erro: d.erro, gemini_request_id: gid, vidu_aceito: !!envio.job, kling4_aceito: false })
      if (!envio.job) {
        await fecharVidu3112({ ...args, claim: t.claim }, vidu)
        if (corrida || vidu.motivo === 'incerto') return { ...pendente, claim: t.claim }
        return { kind: 'fallback_empty', claim: t.claim, falhaKling: { requestId: gid, model: claim.falModels[0] },
          ...(textoRecusado3112(d, !!vidu.recusaVidu) && { motivo: 'conteudo' }) }
      }
      return { kind: 'pending', claim: t.claim }
    }
  }
  // SO-A-FOTO-QUE-VAI-2712 — as fotos que só a reserva usa são feitas agora, por quem ganhou a vez, e com o Kling 4 já liberado. Falhou, ou não há o que fazer: o pedido guardado, igual
  if (!vidu && corrida && motor && usaTeto2912(marker) && !await acertarTeto2912(args, 'reserve_race')) {
    // Sem espaço, manter o Omni e a queda normal para o Kling se ele falhar.
    const r = await transicaoMotor2912({ ...args, claim: ini.claim }, { ...motor, semCorrida: true }).catch(() => null)
    return r?.ok ? { kind: 'pending', claim: r.claim } : pendente
  }
  let entrada = guardada.input, fotosNaQueda: FotosNaQuedaNoEvento2712 | null = null
  const comFotos = lerReservaGuardada2712(marker.reserva_com_fotos_2712)
  const prazoFotos = comFotos && prazoFotos3112(prazoVidu3112(ini.claim.response) - agora(), comFotos.fotos.length,
    vidu?.limiteMilliusd === undefined ? Infinity : vidu.limiteMilliusd - vidu.cost_usd * 1000)
  if (comFotos && prazoFotos) {
    const t0 = Date.now()
    try {
      const quem = deps.fotosNaQueda ?? (await import('@/lib/cinematic/soAFotoQueVaiServer2712')).fotosNaQuedaDeVerdade2712({ userId: args.userId, casa: comFotos.casa }, [], usaTeto2912(marker) ? contaFotos3112(args, typeof marker.country === 'string' ? marker.country : null, 'queda') : undefined), feitas = await fazFotosNaQueda2712(comFotos.fotos, quem, prazoFotos)
      entrada = reservaComFotos2712(guardada.input, comFotos.com, feitas); fotosNaQueda = { pedidas: comFotos.fotos.length, feitas: feitas.size, ms: Date.now() - t0, ...(quem.atrasadas?.length ? { atrasadas: [...quem.atrasadas] } : {}) }
    } catch { entrada = guardada.input; fotosNaQueda = { pedidas: comFotos.fotos.length, feitas: 0, ms: Date.now() - t0 } }
  }
  // A trava do envio já tem um único dono. Só a corrida compra dois clipes.

  if (vidu && agora() >= prazoVidu3112(ini.claim.response)) return encerrarNoPrazo3112({ ...args, claim: ini.claim })
  if (usaTeto2912(marker) && !await reservarEnvio0201(args, 'kling')) return corrida ? semCorrida('teto', ini.claim) : semKling4('teto')
  let kid: string
  try { kid = await (deps.submitKling ?? ((m: string, i: Record<string, unknown>) => submitKling4DaQueda(m, i, { apiKey: process.env.FAL_KEY ?? '' })))(guardada.model, entrada) }
  catch (e) {
    const porque = e instanceof EnvioDoKling4Incerto ? (e.ambiguo ? 'kling4_incerto' : e.conteudo ? 'kling4_conteudo' : 'kling4_recusado') : 'kling4_incerto'
    if (vidu) {
      await medirVidu3112(args, custoVidu3112({ ...vidu, kling: e instanceof EnvioDoKling4Incerto && !e.ambiguo ? false : true }))
      if (usaTeto2912(marker)) await acertarTeto2912(args, 'both')
    }
    evento({ motivo: d.motivo, erro: d.erro, gemini_request_id: gid, gemini_cancelado: geminiCancelado, kling4_aceito: false, sem_kling4: porque, ...(fotosNaQueda ? { fotos_na_queda: fotosNaQueda } : {}) })
    if (vidu) {
      const fim = custoVidu3112({ ...vidu, fim: porque === 'kling4_conteudo' ? 'conteudo' : 'falha_tecnica',
        motivo: porque === 'kling4_incerto' ? 'kling_incerto' : porque, kling: porque === 'kling4_incerto' })
      const r = await transicaoMotor2912({ ...args, claim: ini.claim }, { ...motor!, ...(!corrida && { erroOmni: erroOmni(c) }), vidu: fim, semKling: porque,
        erroKling: porque === 'kling4_conteudo' ? 'content_policy_violation' : porque },
        corrida || fim.kling ? {} : { reserva: 'corrida_sem_clipe' })
      if (r.ok && !corrida && !fim.kling) return falhaCorridaVidu3112(r.claim)
      return r.ok ? { ...pendente, claim: r.claim } : pendente
    }
    if (corrida) return semCorrida(porque, ini.claim)
    const r = await semKling4NaQuedaDoGemini2511({ db: args.db, secret: args.secret, userId: args.userId, generationId: args.generationId, geminiRequestId: gid, porque }).catch(() => null)
    return r?.ok ? reserva(r.claim) : { kind: 'pending', claim: ini.claim }
  }
  const aceitoEm = agora()
  evento({ motivo: d.motivo, erro: d.erro, gemini_request_id: gid, gemini_cancelado: geminiCancelado, kling4_aceito: true, kling4_request_id: kid, ...(fotosNaQueda ? { fotos_na_queda: fotosNaQueda } : {}) })
  // O token da queda tem um só dono. Reservar uma vez, após o aceite e fora da repetição do recibo.
  if (vidu) {
    await medirVidu3112(args, vidu)
    if (usaTeto2912(marker)) await acertarTeto2912(args, 'both')
  }
  let dupla = vidu ? segunda : segunda && await acertarTeto2912(args, 'reserve_race')
  if (!vidu && dupla && onda && !await corridaCabe3112(args.db, typeof marker.country === 'string' ? marker.country : null, args.generationId, enviado)) {
    await acertarTeto2912(args, 'cancelled_omni')
    dupla = false
  }
  const chance = dupla ? { segundaChance: { estado: 'espera' as const, apos: aceitoEm + ESPERA_CORRIDA_MS } } : null
  // o recibo do Kling 4: repetir a GRAVAÇÃO é seguro; repetir o POST não
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    if ((corrida || chance) && motor) {
      const r = await transicaoMotor2912({ ...args, claim: ini.claim }, { ...motor, ...chance, ...(vidu && { vidu }), kling: kid, inicioKling: now,
        ...(entrada !== guardada.input ? { entradaKling: entrada } : {}) }).catch(() => null)
      if (r?.ok) return { kind: 'pending', claim: r.claim }
      continue
    }
    const t = vidu ? await vincularVidu3112({ ...args, claim: ini.claim }, vidu, now, { token, klingId: kid, entrada }).catch(() => null)
      : await trocarGeminiPorKling4_2511({ ...args, geminiRequestId: gid, token, kling4RequestId: kid, agoraIso, ...(entrada !== guardada.input ? { entrada } : {}) }).catch(() => null)
    if (t?.ok) { await gravarSeloDoFilmeGratis2511(args.db, { jobId: args.generationId, userId: args.userId, marker: t.claim.response?.kling4_trial }); return { kind: 'pending', claim: t.claim } } // [revisora 25/11, conserto 1] a queda: "Kling 4.0" com os dois custos
  }
  if (narrado && usaTeto2912(marker)) {
    // Uma gravação pode ter funcionado e só a confirmação ter se perdido.
    const atual = await loadVerifiedCinematicClaim(args).catch(() => null)
    const salvo = atual?.ok && atual.claim
    const m = salvo && salvo.response?.kling4_trial as { motor_2912?: Motor2912 } | undefined
    if (salvo && (salvo.falRequestIds.includes(kid) || (m && m.motor_2912?.kling === kid))) return { kind: 'pending', claim: salvo }
    // Sem leitura não há prova de que ele ficou sem dono: não cancelar.
    if (salvo) {
      await cancelarKling2912(kid).catch(() => false)
      if (chance) await acertarTeto2912(args, 'cancelled_omni')
    }
  }
  return { kind: 'pending', claim: ini.claim }
}
