// KINEO-ASSINANTE-SEM-H3-0712 [CEO 07/12 17:57 · PAGANTE-MOTOR-RESPOSTA-0712 · 20:58 ASSINANTE-SEM-H3-TERCEIRO-DEGRAU-0712 · Faixa 3]:
// Tira o MiniMax H3 Turbo de TODO caminho do assinante de 15 a 30 s (incluindo fala > 15,5 s na porta paga de 15 s).
// Ordem do dono (07/12 ~18:22): "a gente tem que tirar o outro motor de tudo, né? O H3. Eu já falei que eu queria o
// Gemini e o Kling só dentro da casa."
//
// Camadas quando ASSINANTE_SEM_H3_0712 está ligada ('internal' para a casa; 'public' para todo assinante):
//   1. Ajuste de ritmo antes do encurtador (15,6..16,5 s): testa 1,08x sem apagar uma única palavra (0 corte).
//   2. Encurtador (não-verbatim): ativa `insiste: true` para não desistir na 1ª rodada por recusa transitória.
//   3. Ajuste de ritmo pós-encurtador (15,6..17,8 s): se ainda passou de 15,5 s, testa 1,15x (dentro de [0,7..1,3] do compose).
//   4. Fala ainda > 15,5 s (até 30 s, ex. verbatim longo ou encurtador esgotado):
//      · 1º degrau: Gemini Omni Flash (2 blocos <= 15 s via despacharOmniMultiBloco0612, narrador)
//      · 2º degrau: Kling 4 (1 clipe de 16..30 s no schema 3..30 s, respeitando o teto diário)
//      · 3º degrau: SEM FILME + ESTORNO AUTOMÁTICO (NUNCA H3!).
//   5. Bloqueio duro anti-H3 (`decidirBloqueioH3Assinante0712`): se Gemini e Kling 4 falharem em QUALQUER caminho
//      do assinante de 15 a 30 s (<= 15,5 s, 15,6..30 s, falha parcial, teto do Kling 4, > 30 s, sem medida ou 0 blocos
//      no multi-bloco 17..30 s), retorna `{ ids: [], models: [] }` → o caminho oficial (`releaseBirthClaim` / estorno)
//      devolve 100% dos créditos, devolve a mensagem honesta que já existe e grava o evento `assinante_sem_h3_recusado_0712`.
//      Nenhum filme do assinante de 15 a 30 s cai em reserva antiga nem altera o selo da tela.
//
// Módulo PURO (sem banco, sem rede, sem lista de contas). Nasceu em 'off' (origin/main 6752b9675 byte a byte),
// passou por 'internal' (07/12) e está em 'public' desde CEO 08/12 (prova 8/8 de imagem e áudio).
// Guardião: scripts/test-assinante-sem-h3-0712.mjs.
import type { PortaDoFilme15s0212 } from '@/lib/cinematic/filme15sSemH30212'

export type ModoAssinanteSemH3_0712 = 'off' | 'internal' | 'public'

/**
 * Chave da ponta do assinante sem H3 (15 a 30 s).
 * 'off' = origin/main 6752b9675 byte a byte (nasce desligada).
 * 'internal' = apenas conta da casa exata (validação interna e ensaio).
 * 'public' = todo assinante (virar esta única linha para abrir).
 */
export const ASSINANTE_SEM_H3_0712: ModoAssinanteSemH3_0712 = 'public' // CEO 08/12, prova 8/8 de imagem e áudio (filme pago da casa, Gemini Omni 15,0 s) — era 'internal'; reverter = 'internal'
export const ASSINANTE_SEM_H3_0712_VERSAO = 'assinante_sem_h3_0712_v2'
export const ASSINANTE_SEM_H3_0712_EVENTO = 'assinante_sem_h3_recusado_0712'

export const ASSINANTE_15S_TETO_BLOCO_S = 15.5
export const ASSINANTE_15S_RITMO_SUAVE_TETO_S = 16.5
export const ASSINANTE_15S_RITMO_SUAVE_SPEED = 1.08
export const ASSINANTE_15S_RITMO_FORTE_TETO_S = 17.8
export const ASSINANTE_15S_RITMO_FORTE_SPEED = 1.15
export const ASSINANTE_15S_MULTIBLOCO_TETO_S = 30
export const ASSINANTE_SEM_H3_MIN_DURACAO_S = 15
export const ASSINANTE_SEM_H3_MAX_DURACAO_S = 30

/**
 * Ativa apenas na porta paga (em 'public') ou na casa/pago da conta exata da casa (em 'internal').
 * Nunca afeta o 1º filme grátis (porta === null sem paganteAtivo), grátis repetido, trava antifraude, teto 24 h nem preço.
 */
export function assinanteSemH3Ligado0712(args: {
  modo?: ModoAssinanteSemH3_0712
  casaExata: boolean
  porta: PortaDoFilme15s0212 | null
}): boolean {
  const modo = args.modo ?? ASSINANTE_SEM_H3_0712
  if (modo === 'off') return false
  if (modo === 'internal') return args.casaExata === true && (args.porta === 'casa' || args.porta === 'pago')
  return args.porta === 'pago' || (args.casaExata === true && args.porta === 'casa')
}

export type DecisaoRitmoAssinante0712 =
  | { tentar: false }
  | { tentar: true; novoSpeed: number; fase: 'antes_do_encaixe' | 'pos_encaixe' }

/**
 * Decide ajuste de ritmo (dentro de [0,7..1,3] do compose, sem apagar nenhuma palavra) quando a fala do assinante
 * passa de 15,5 s:
 *   · antes_do_encaixe: 15,6..16,5 s → 1,08x (imperceptível, 0 corte)
 *   · pos_encaixe: 15,6..17,8 s → 1,15x (após encurtador falhar ou em verbatim, ainda dentro de 1 bloco Gemini 15 s)
 */
export function decidirRitmoAssinante15s0712(args: {
  modo?: ModoAssinanteSemH3_0712
  casaExata: boolean
  porta: PortaDoFilme15s0212 | null
  fala: { cabe: boolean; reason: string | null; seconds: number | null }
  scriptSpeedAtual?: number | null
  fase: 'antes_do_encaixe' | 'pos_encaixe'
}): DecisaoRitmoAssinante0712 {
  if (!assinanteSemH3Ligado0712({ modo: args.modo, casaExata: args.casaExata, porta: args.porta })) {
    return { tentar: false }
  }
  if (args.fala.cabe || args.fala.reason !== 'narration_over_kling4_15s') return { tentar: false }
  const s = args.fala.seconds
  if (typeof s !== 'number' || !Number.isFinite(s) || s <= ASSINANTE_15S_TETO_BLOCO_S) return { tentar: false }
  const speedAtual = typeof args.scriptSpeedAtual === 'number' && Number.isFinite(args.scriptSpeedAtual) ? args.scriptSpeedAtual : 1
  if (speedAtual > 1.0) return { tentar: false }
  if (args.fase === 'antes_do_encaixe') {
    if (s > ASSINANTE_15S_RITMO_SUAVE_TETO_S) return { tentar: false }
    return { tentar: true, novoSpeed: ASSINANTE_15S_RITMO_SUAVE_SPEED, fase: 'antes_do_encaixe' }
  }
  if (s > ASSINANTE_15S_RITMO_FORTE_TETO_S) return { tentar: false }
  return { tentar: true, novoSpeed: ASSINANTE_15S_RITMO_FORTE_SPEED, fase: 'pos_encaixe' }
}

/** No assinante (não-verbatim), o encurtador insiste nas 3 rodadas em vez de desistir na 1ª recusa. */
export function insistirNoEncaixeAssinante0712(args: {
  modo?: ModoAssinanteSemH3_0712
  casaExata: boolean
  porta: PortaDoFilme15s0212 | null
  verbatim: boolean
}): boolean {
  if (args.verbatim) return false
  return assinanteSemH3Ligado0712({ modo: args.modo, casaExata: args.casaExata, porta: args.porta })
}

export type DegrauMotorAssinante0712 = 'gemini_omni_flash' | 'kling4' | 'sem_filme_estorno'

export type PlanoFalaLongaAssinante0712 =
  | { ativo: false; motivo: string }
  | {
      ativo: true
      versao: string
      segundosNecessarios: number
      tentarOmniMultiBloco: boolean
      tentarKling4Reserva: boolean
      ordemMotores: DegrauMotorAssinante0712[]
    }

/**
 * Quando a fala do assinante em 15 s AINDA passa de 15,5 s depois do ritmo e do encurtador (ex.: verbatim longo
 * ou encurtador esgotado), decide a rota SEM H3:
 *   1) Gemini Omni Flash Multi-Bloco (2 blocos <= 15 s, total 16..30 s) — se narrador
 *   2) Queda em Kling 4 (1 clipe de 16..30 s, schema 3..30 s) — se 9:16 e Gemini aceitou 0 blocos
 *   3) 3º degrau = SEM FILME + ESTORNO (NUNCA H3!).
 */
export function planoFalaLongaAssinante0712(args: {
  modo?: ModoAssinanteSemH3_0712
  casaExata: boolean
  porta: PortaDoFilme15s0212 | null
  fala: { cabe: boolean; reason: string | null; seconds: number | null } | null
  aspecto: string
  ehStandard: boolean
  estrelaAtiva: boolean
  modoVoz: 'narrador' | 'personagens'
}): PlanoFalaLongaAssinante0712 {
  if (!assinanteSemH3Ligado0712({ modo: args.modo, casaExata: args.casaExata, porta: args.porta })) {
    return { ativo: false, motivo: 'chave_ou_porta_inativa' }
  }
  if (!args.fala || args.fala.cabe || args.fala.reason !== 'narration_over_kling4_15s') {
    return { ativo: false, motivo: 'fala_ja_coube_ou_outro_motivo' }
  }
  const s = args.fala.seconds
  if (typeof s !== 'number' || !Number.isFinite(s) || s <= ASSINANTE_15S_TETO_BLOCO_S) {
    return { ativo: false, motivo: 'segundos_invalidos' }
  }
  if (s > ASSINANTE_15S_MULTIBLOCO_TETO_S) {
    return { ativo: false, motivo: 'acima_teto_30s' }
  }
  if (!args.ehStandard || args.estrelaAtiva) {
    return { ativo: false, motivo: 'fora_standard_sem_estrela' }
  }
  const segundosNecessarios = Math.min(ASSINANTE_15S_MULTIBLOCO_TETO_S, Math.max(16, Math.ceil(s - 1e-9)))
  const tentarOmniMultiBloco = args.modoVoz === 'narrador' && (args.aspecto === '9:16' || args.aspecto === '16:9')
  const tentarKling4Reserva = args.aspecto === '9:16'
  if (!tentarOmniMultiBloco && !tentarKling4Reserva) {
    return { ativo: false, motivo: 'sem_motor_compativel' }
  }
  const ordemMotores: DegrauMotorAssinante0712[] = []
  if (tentarOmniMultiBloco) ordemMotores.push('gemini_omni_flash')
  if (tentarKling4Reserva) ordemMotores.push('kling4')
  ordemMotores.push('sem_filme_estorno')
  return {
    ativo: true,
    versao: ASSINANTE_SEM_H3_0712_VERSAO,
    segundosNecessarios,
    tentarOmniMultiBloco,
    tentarKling4Reserva,
    ordemMotores,
  }
}

export type MotivoBloqueioH3Assinante0712 =
  | 'gemini_e_kling4_falharam'
  | 'falha_parcial_omni'
  | 'teto_kling4_0212'
  | 'fala_acima_30s'
  | 'fala_sem_medida'
  | 'chave_reserva_bloqueada'
  | 'omni_multibloco_zero_aceitos'
  | 'plano_indisponivel'

export type DecisaoBloqueioH3Assinante0712 =
  | { bloquearH3: false }
  | {
      bloquearH3: true
      acao: 'sem_filme_estorno'
      motivo: MotivoBloqueioH3Assinante0712
      evento: {
        versao: string
        porta: string
        duracao: number
        motivo: MotivoBloqueioH3Assinante0712
        segundos_fala: number | null
        gemini_tentado: boolean
        kling4_tentado: boolean
        caiu_no_h3: false
      }
    }

/**
 * Trava dura do 3º degrau (SEM H3 para assinante de 15 a 30 s):
 * Se a chave estiver ligada ('internal' para casa; 'public' para assinante) e o filme Standard de 15 a 30 s
 * NÃO tiver job aceito no Gemini Omni nem no Kling 4, BLOQUEIA a queda em `submitAllScenes` (H3) e manda
 * para o caminho oficial de estorno (`{ ids: [], models: [] }` → `releaseBirthClaim` + mensagem honesta).
 * Chave 'off' ou fora do escopo = `{ bloquearH3: false }` (6752b9675 byte a byte).
 */
export function decidirBloqueioH3Assinante0712(args: {
  modo?: ModoAssinanteSemH3_0712
  casaExata: boolean
  porta: PortaDoFilme15s0212 | null
  paganteAtivo: boolean
  duracao: number
  ehStandard: boolean
  estrelaAtiva: boolean
  temJobKling4OuGemini: boolean
  temOmniMultiBlocoAceito: boolean
  falhaParcialOmni?: boolean
  geminiTentado?: boolean
  kling4Tentado?: boolean
  tetoKling4Estourou?: boolean
  falaSegundos?: number | null
  motivoAnterior?: string | null
}): DecisaoBloqueioH3Assinante0712 {
  const modo = args.modo ?? ASSINANTE_SEM_H3_0712
  if (modo === 'off') return { bloquearH3: false }
  if (!args.ehStandard || args.estrelaAtiva) return { bloquearH3: false }
  const duracaoValida =
    typeof args.duracao === 'number' &&
    Number.isFinite(args.duracao) &&
    args.duracao >= ASSINANTE_SEM_H3_MIN_DURACAO_S &&
    args.duracao <= ASSINANTE_SEM_H3_MAX_DURACAO_S
  if (!duracaoValida) return { bloquearH3: false }

  const ehPortaPaga15s = assinanteSemH3Ligado0712({ modo, casaExata: args.casaExata, porta: args.porta })
  const ehPagante16a30s =
    args.duracao > 15 &&
    ((modo === 'internal' && args.casaExata === true) || (modo === 'public' && (args.paganteAtivo === true || args.casaExata === true)))
  if (!ehPortaPaga15s && !ehPagante16a30s) return { bloquearH3: false }

  if (args.temJobKling4OuGemini || args.temOmniMultiBlocoAceito) return { bloquearH3: false }

  const segundosFala =
    typeof args.falaSegundos === 'number' && Number.isFinite(args.falaSegundos)
      ? Math.round(args.falaSegundos * 100) / 100
      : null

  let motivo: MotivoBloqueioH3Assinante0712 = 'gemini_e_kling4_falharam'
  if (args.falhaParcialOmni) motivo = 'falha_parcial_omni'
  else if (args.tetoKling4Estourou) motivo = 'teto_kling4_0212'
  else if (args.motivoAnterior === 'chave_reserva') motivo = 'chave_reserva_bloqueada'
  else if (segundosFala !== null && segundosFala > ASSINANTE_15S_MULTIBLOCO_TETO_S) motivo = 'fala_acima_30s'
  else if (args.motivoAnterior === 'narration_unmeasured_kling4' || args.motivoAnterior === 'narration_measure_timeout_kling4') motivo = 'fala_sem_medida'
  else if (ehPagante16a30s && !ehPortaPaga15s) motivo = 'omni_multibloco_zero_aceitos'
  else if (args.motivoAnterior === 'fallback_plan_unavailable') motivo = 'plano_indisponivel'

  return {
    bloquearH3: true,
    acao: 'sem_filme_estorno',
    motivo,
    evento: {
      versao: ASSINANTE_SEM_H3_0712_VERSAO,
      porta: args.porta ?? (ehPagante16a30s ? 'pagante_16_30s' : 'pago'),
      duracao: args.duracao,
      motivo,
      segundos_fala: segundosFala,
      gemini_tentado: args.geminiTentado === true,
      kling4_tentado: args.kling4Tentado === true,
      caiu_no_h3: false,
    },
  }
}

/**
 * Relatório de ensaio sem gasto (`dry_run: true`, conta da casa): mostra a decisão real com a chave atual
 * (inclusive na porta `casa` em `'internal'`) E a simulação com a chave ligada ('public'), usando a fala
 * MEDIDA quando disponível para bater com o pedido real.
 */
export function relatoEnsaioAssinanteSemH3_0712(args: {
  modo?: ModoAssinanteSemH3_0712
  casaExata: boolean
  duration: number
  porta: PortaDoFilme15s0212 | null
  verbatim: boolean
  aspecto: string
  ehStandard: boolean
  estrelaAtiva: boolean
  modoVoz: 'narrador' | 'personagens'
  palavrasFala: number
  palavrasPorSegundo: number
  falaMedidaSegundos?: number | null
}): Record<string, unknown> | null {
  if (!args.casaExata || args.duration < ASSINANTE_SEM_H3_MIN_DURACAO_S || args.duration > ASSINANTE_SEM_H3_MAX_DURACAO_S) {
    return null
  }
  const modo = args.modo ?? ASSINANTE_SEM_H3_0712
  const wps = typeof args.palavrasPorSegundo === 'number' && Number.isFinite(args.palavrasPorSegundo) && args.palavrasPorSegundo > 0 ? args.palavrasPorSegundo : 2.5
  const estimadaS = Math.round((args.palavrasFala / wps) * 100) / 100
  const medidaS =
    typeof args.falaMedidaSegundos === 'number' && Number.isFinite(args.falaMedidaSegundos) && args.falaMedidaSegundos > 0
      ? Math.round(args.falaMedidaSegundos * 100) / 100
      : null
  const falaUsadaS = medidaS ?? estimadaS
  const fonteFala: 'medida' | 'estimada' = medidaS !== null ? 'medida' : 'estimada'
  const passouDe155 = falaUsadaS > ASSINANTE_15S_TETO_BLOCO_S
  const falaSim = { cabe: !passouDe155, reason: passouDe155 ? 'narration_over_kling4_15s' : 'fits', seconds: falaUsadaS }

  const simularCom = (modoSim: ModoAssinanteSemH3_0712, casaSim: boolean, portaSim: PortaDoFilme15s0212 | null) => {
    const ritmoAntes = decidirRitmoAssinante15s0712({ modo: modoSim, casaExata: casaSim, porta: portaSim, fala: falaSim, fase: 'antes_do_encaixe' })
    const insisteEncaixe = insistirNoEncaixeAssinante0712({ modo: modoSim, casaExata: casaSim, porta: portaSim, verbatim: args.verbatim })
    // No pedido real (route.ts:9022), `if (porta0212 && verbatim) return fala` sai antes do 1,15x pos_encaixe,
    // levando fala verbatim > 16,5 s direto ao degrau de filme mais longo (planoFalaLongaAssinante0712).
    const ritmoDepois = args.verbatim
      ? { tentar: false as const }
      : decidirRitmoAssinante15s0712({ modo: modoSim, casaExata: casaSim, porta: portaSim, fala: falaSim, fase: 'pos_encaixe' })
    const planoLonga = planoFalaLongaAssinante0712({
      modo: modoSim,
      casaExata: casaSim,
      porta: portaSim,
      fala: falaSim,
      aspecto: args.aspecto,
      ehStandard: args.ehStandard,
      estrelaAtiva: args.estrelaAtiva,
      modoVoz: args.modoVoz,
    })
    const estrategia = args.duration > 15
      ? 'omni_multibloco_sem_h3'
      : !passouDe155
        ? 'cabe_direto_gemini_15s'
        : ritmoAntes.tentar
          ? 'ritmo_1_08x_gemini_15s'
          : insisteEncaixe
            ? 'encurtar_3_rodadas_ou_ritmo_1_15x_ou_omni_multibloco'
            : ritmoDepois.tentar
              ? 'ritmo_1_15x_gemini_15s'
              : planoLonga.ativo
                ? 'omni_multibloco_depois_kling4_sem_h3'
                : 'sem_filme_estorno'
    return {
      estrategia,
      ritmo_1_08x: ritmoAntes.tentar,
      encurtador_insiste_3_rodadas: insisteEncaixe,
      ritmo_1_15x_pos_encaixe: ritmoDepois.tentar,
      plano_se_ainda_acima_15_5s: planoLonga,
      terceiro_degrau: 'sem_filme_estorno',
      h3_permitido: false,
      evento_recusa: ASSINANTE_SEM_H3_0712_EVENTO,
    }
  }

  const portaSim: PortaDoFilme15s0212 = args.porta ?? 'pago'
  const decisaoNestePedido = simularCom(modo, args.casaExata, args.porta)
  const simulacaoPublic = simularCom('public', args.casaExata, portaSim)

  return {
    versao: ASSINANTE_SEM_H3_0712_VERSAO,
    chave: modo,
    ativa_neste_pedido: assinanteSemH3Ligado0712({ modo, casaExata: args.casaExata, porta: args.porta }),
    porta: args.porta,
    duracao: args.duration,
    verbatim: args.verbatim,
    palavras_fala: args.palavrasFala,
    fala_estimada_s: estimadaS,
    fala_medida_s: medidaS,
    fala_usada_s: falaUsadaS,
    fonte_fala: fonteFala,
    passou_de_15_5s: passouDe155,
    decisao_neste_pedido: decisaoNestePedido,
    simulacao_em_public: simulacaoPublic,
  }
}
