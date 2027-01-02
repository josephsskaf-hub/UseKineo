// KINEO-FILME-15S-SEM-H3-0212 [dono 02/12, "Caminho A"] — o MiniMax H3 Turbo sai do filme PADRÃO de 15 s. O filme que hoje vai direto ao H3 (o pagante,
// a conta grátis que já teve filme e a casa) entra na MESMA esteira do filme grátis: Gemini Omni Flash 1.2 → Kling 4.0 (recusa ou falha do Gemini) → a
// reserva H3 Turbo de hoje (só como última). O débito é o do filme padrão de 15 s (creditCostForDuration: 10 créditos desde 02/12), no mesmo ensureCinematicDebit/debitVideoCredits.
// O que muda em relação ao filme grátis:
//   · nenhuma reserva no razão do filme grátis (kling4_trial_films / reserve_kling4_trial, US$ 60 por dia): a reserva desta porta não toca o banco;
//   · a queda para o Kling 4.0 tem teto próprio por dia UTC (FILME_15S_KLING4_TETO_DIA_0212), contado nos eventos FILME_15S_KLING4_EVENTO_0212 que a rota
//     e o acompanhamento gravam ANTES de cada POST do Kling 4; estourou (ou a contagem falhou) = a reserva H3 de hoje;
//   · o marcador do claim leva `porta_0212` (o filme não é "o 1º filme grátis": o refazer de cena grátis do 1º filme não vale para ele).
// Portas que NÃO mudam aqui: trava antifraude e teto de 24 h do grátis, teto diário e chave 'reserva' do grátis, Kling 4 pago, desenho infantil (pedido avulso/cron e template /kids-cartoon), refazer cena
// e o clipe. Módulo PURO (sem import de lista de contas, sem banco): a rota decide a casa com contaDaCasaExata e passa o booleano.
// Guardião: scripts/test-filme-15s-sem-h3-0212.mjs.
import { GEMINI_OMNI_NOME_PUBLICO_2511 } from '@/lib/cinematic/geminiNaEsteiraChave2511'

export type ModoFilme15sSemH30212 = 'off' | 'internal' | 'public'
/** 'off' = o filme padrão de 15 s de antes, byte a byte (direto ao H3). 'internal' = só a conta da casa exata. 'public' = todos. */
export const FILME_15S_SEM_H3_0212: ModoFilme15sSemH30212 = 'public' // KINEO-GEMINI-15S-PUBLICO-0212 [dono 02/12 23:22: "eu quero colocar para os clientes o Gemini, não o H3"] — era 'internal'
export const FILME_15S_SEM_H3_0212_VERSAO = 'filme15_sem_h3_0212_v1'
/** O nome público do motor que o filme de 15 s tenta primeiro (o mesmo da ficha da fal: google/gemini-omni-flash/v1.2). */
import { custo0201, direto0201, nomePadrao0201, custoComReserva0201 } from './motorPadrao0201'
export const FILME_15S_MOTOR_NOME_0212 = nomePadrao0201(GEMINI_OMNI_NOME_PUBLICO_2511)
/** Quedas para o Kling 4.0 por dia UTC nesta porta (US$ 2,355 cada: no máximo US$ 23,55 por dia). Estourou = a reserva H3 de hoje. */
export const FILME_15S_KLING4_TETO_DIA_0212 = 10
/** Evento gravado ANTES de cada POST do Kling 4 desta porta (nascimento ou queda do Gemini): é o contador do teto acima. */
export const FILME_15S_KLING4_EVENTO_0212 = 'film15_kling4_0212'
/** Evento único por filme: o motor que entregou e o custo assumido (o mesmo formato de free_film_engine_used). */
export const FILME_15S_MOTOR_EVENTO_0212 = 'film15_engine_used_0212'
/** Preços assumidos (US$ por segundo): Gemini 720p (lib/cinematic/geminiNaEsteira2511), Kling 4 720p (lib/kling4TrialPolicy), H3 Turbo 768p (lib/freeRedo/core). */
export const FILME_15S_USD_POR_S_0212 = { gemini: 0.0819, kling4: 0.157, h3: 0.04 } as const

export function filme15sSemH3Ligado(modo: ModoFilme15sSemH30212, casaExata: boolean): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata)
}

export type PortaDoFilme15s0212 = 'pago' | 'gratis_repetido' | 'casa'
/**
 * A porta do filme padrão de 15 s (null = o caminho de antes). Entra só quem HOJE iria direto ao H3: não é candidato ao filme grátis, não é desenho infantil,
 * não é o ensaio do Kling 4 grátis, não tem estrela, pediu 9:16 (o Gemini e o Kling 4 só fazem vertical) e é (a) da casa, (b) pagante, ou (c) grátis admitido
 * com filme ou débito anterior PROVADO (contagem lida). Quem passou na elegibilidade do grátis e caiu na trava antifraude ou no teto de 24 h fica fora.
 */
export function portaDoFilme15s0212(f: {
  ligado: boolean; filme15s: boolean; candidatoGratis: boolean; desenhoInfantil: boolean; ensaioK4: boolean; estrela: boolean; aspecto: string
  casaExata: boolean; pago: boolean; admitidoGratis: boolean; filmesAntes: number | null; debitosAntes: number | null; barradoNaTrava: boolean
}): PortaDoFilme15s0212 | null {
  if (!f.ligado || !f.filme15s || f.candidatoGratis || f.desenhoInfantil || f.ensaioK4 || f.estrela || f.aspecto !== '9:16') return null
  if (f.casaExata) return 'casa'
  if (f.pago) return 'pago'
  if (!f.admitidoGratis || f.barradoNaTrava) return null
  const filmes = f.filmesAntes, debitos = f.debitosAntes
  if (typeof filmes !== 'number' || typeof debitos !== 'number') return null
  return filmes > 0 || debitos > 0 ? 'gratis_repetido' : null
}

/** A queda para o Kling 4.0 cabe no teto do dia? Contagem que falhou (null) = não cabe (o lado seguro: a reserva H3). */
export function kling4DaPortaCabe0212(usadosHoje: number | null, teto: number = FILME_15S_KLING4_TETO_DIA_0212): boolean {
  return typeof usadosHoje === 'number' && Number.isFinite(usadosHoje) && usadosHoje >= 0 && usadosHoje < teto
}

/** O começo do dia UTC (a janela do teto). */
export function inicioDoDiaUtc0212(agoraMs: number): string {
  const d = new Date(agoraMs)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString()
}

/** A ordem que a porta tenta (para o ensaio dizer o motor). A chave sem deploy 'kling4' tira o Gemini; 'reserva' manda direto à reserva H3. */
export function ordemDaPorta0212(chave: 'gemini' | 'kling4' | 'reserva' | null, geminiLigado: boolean, kling4Cabe: boolean): ('gemini_omni_flash' | 'kling4' | 'h3_max_turbo')[] {
  if (chave === 'reserva') return ['h3_max_turbo']
  const ordem: ('gemini_omni_flash' | 'kling4' | 'h3_max_turbo')[] = []
  if (chave !== 'kling4' && (chave === 'gemini' || geminiLigado)) ordem.push('gemini_omni_flash')
  if (kling4Cabe) ordem.push('kling4')
  ordem.push('h3_max_turbo')
  return ordem
}

/**
 * O evento único por filme (pura): o motor que ENTREGOU e o custo assumido de tudo o que a porta mandou à fal. Lê o marcador assinado do claim.
 * Gemini entregou = 15 s de Gemini; Kling 4 entregou = Kling 4 (+ o Gemini, se foi a queda dele); reserva H3 = os clipes do H3 + o que foi tentado antes.
 */
export function seloDoFilme15s0212(marker: Record<string, unknown> | null | undefined, falModels: readonly string[], i: { generationId: string; porta: string }): Record<string, unknown> | null {
  if (!marker || typeof marker !== 'object' || typeof marker.porta_0212 !== 'string') return null
  return custoComReserva0201(marker, seloDaReserva0212(marker, falModels, i))
}
function seloDaReserva0212(marker: Record<string, unknown>, falModels: readonly string[], i: { generationId: string; porta: string }) {
  const gemini = (marker.origem_0201 as { custo_usd?: number })?.custo_usd && typeof marker.gemini_est_usd === 'number' && marker.motor_2912 && (marker.motor_2912 as { rascunho_0101?: unknown }).rascunho_0101 ? marker.gemini_est_usd : Math.round(15 * FILME_15S_USD_POR_S_0212.gemini * 10000) / 10000
  const kling4 = Math.round(15 * FILME_15S_USD_POR_S_0212.kling4 * 1000) / 1000
  if (marker.motor_0201 && direto0201(marker.engine_used)) return {
    generation_id: i.generationId, porta: i.porta, engine_used: marker.engine_used, modelo: falModels[0],
    cost_usd: custo0201(marker.engine_used), cost_basis: 'assumed_per_second', seconds: 15, versao: FILME_15S_SEM_H3_0212_VERSAO }
  const v = marker.vidu_3112 as { cost_usd: number } | undefined
  if (v && marker.engine_used === 'kling4') return { generation_id: i.generationId, porta: i.porta,
    engine_used: marker.motor_do_clipe, modelo: falModels[0], cost_usd: v.cost_usd,
    cost_basis: 'assumed_per_second', seconds: 15, versao: FILME_15S_SEM_H3_0212_VERSAO }
  const tentouGemini = marker.motor_do_clipe === 'gemini_omni_flash' || marker.reserva_de === 'gemini_omni_flash'
  const engine = marker.engine_used
  if (engine === 'kling4' && marker.motor_do_clipe === 'gemini_omni_flash') {
    return { generation_id: i.generationId, porta: i.porta, engine_used: 'gemini_omni_flash', modelo: falModels[0] ?? null, cost_usd: gemini, cost_basis: 'assumed_per_second', seconds: 15, versao: FILME_15S_SEM_H3_0212_VERSAO }
  }
  if (engine === 'kling4') {
    return { generation_id: i.generationId, porta: i.porta, engine_used: 'kling4', modelo: falModels[0] ?? null, cost_usd: Math.round(((tentouGemini ? gemini : 0) + kling4) * 10000) / 10000, gemini_tentado: tentouGemini, cost_basis: 'assumed_per_second', seconds: 15, versao: FILME_15S_SEM_H3_0212_VERSAO }
  }
  if (engine === 'seedance15_fallback') {
    const cenas = Array.isArray(marker.fallback_scenes) ? (marker.fallback_scenes as { duration?: unknown }[]) : []
    const segundosH3 = cenas.reduce((s, c) => s + (Number.isFinite(Number(c?.duration)) ? Number(c.duration) : 0), 0)
    const kling4Tentado = typeof marker.original_request_id === 'string' && marker.motor_do_clipe !== 'gemini_omni_flash'
    const h3 = Math.round(segundosH3 * FILME_15S_USD_POR_S_0212.h3 * 10000) / 10000
    return { generation_id: i.generationId, porta: i.porta, engine_used: 'h3_max_turbo', modelo: falModels[0] ?? null, cost_usd: Math.round(((tentouGemini ? gemini : 0) + (kling4Tentado ? kling4 : 0) + h3) * 10000) / 10000,
      gemini_tentado: tentouGemini, kling4_tentado: kling4Tentado, motivo: typeof marker.fallback_reason === 'string' ? marker.fallback_reason : null, cost_basis: 'assumed_per_second', seconds: 15, versao: FILME_15S_SEM_H3_0212_VERSAO }
  }
  return null
}

// ═══ KINEO-FILME-15S-SEM-H3-0212 etapa 2 [revisor independente 02/12: os bloqueios para um dia ligar 'public'] ═══
/** etapa 2: o evento do teto do Kling 4 que DESISTIU (a contagem depois do próprio insert passou do teto): renomeado, sai da contagem do dia. */
export const FILME_15S_KLING4_DEVOLVIDO_0212 = 'film15_kling4_0212_devolvido'

/**
 * etapa 3 [revisor 02/12: a contagem defasada que devolvia 10 sem a própria linha furava para 11] — a leitura DEPOIS do próprio insert traz os ids do dia
 * (limite teto+1). Passa só quem PROVA: a própria linha está na leitura e a leitura tem no máximo `teto` linhas. Leitura nula, sem a própria linha ou com
 * teto+1 linhas = desiste.
 */
export function kling4DaPortaProvou0212(idsDoDia: readonly string[] | null, proprioId: string, teto: number = FILME_15S_KLING4_TETO_DIA_0212): boolean {
  return Array.isArray(idsDoDia) && idsDoDia.length <= teto && typeof proprioId === 'string' && proprioId.length > 0 && idsDoDia.includes(proprioId)
}

/** etapa 3: o fim (exclusivo) do dia UTC que começa em inicioDoDiaUtc0212. */
export function fimDoDiaUtc0212(agoraMs: number): string {
  return new Date(Date.parse(inicioDoDiaUtc0212(agoraMs)) + 86_400_000).toISOString()
}

/**
 * etapa 3 [revisor 02/12, bloqueio 1] — na reserva tardia da porta, o slot NULO (o envio da reserva que não deixou id: recusado ou AMBÍGUO) nunca é
 * reenviado, ambíguo ou não. É a invariante de lib/cinematic/claim.ts (switchKling4TrialToSeedanceFallback: "Null slots are deliberately excluded after the
 * three once-only attempts finish. They are never retried"), que grava submission_uncertain:false mesmo com fallback_ambiguous:true. Fora da porta = false.
 */
/**
 * etapa 4 [revisor 02/12, PEDIDO H 2.2] — a reserva tardia da porta pode terminar com slots NULOS (['h3-0', null, null]) que nunca são reenviados
 * (slotNuloDaPortaBarrado0212). O piso de 60% conta TODOS os slots da porta (slot nulo = cena que falhou), e não só os enviados: 1 de 3 = abaixo do piso.
 * Fora da porta = o número de sempre (só os enviados).
 */
export function slotsDoPisoDaPorta0212(response: unknown, ids: readonly (string | null)[], enviados: number): number {
  return reservaTardiaDaPorta0212(response) ? ids.length : enviados
}

/** etapa 4: na aba, a porta com slot nulo e abaixo do piso (contando os nulos) vai ao estorno do finalizador, como o cron. Fora da porta = false. */
export function portaComSlotNuloAbaixoDoPiso0212(response: unknown, ids: readonly (string | null)[], prontas: number): boolean {
  return reservaTardiaDaPorta0212(response) && ids.some((id) => !id) && prontas < Math.ceil(ids.length * 0.6)
}

export function slotNuloDaPortaBarrado0212(response: unknown, oldRequestId: string | null | undefined): boolean {
  return reservaTardiaDaPorta0212(response) && (oldRequestId === null || oldRequestId === undefined || oldRequestId === '')
}

/**
 * etapa 2: a reserva H3 TARDIA da porta (o Gemini ou o Kling 4 foram aceitos e o filme caiu nas cenas do H3; marcador assinado com porta_0212). Para a
 * recuperação de cena (reenvio da cena falhada), ela é um H3 direto: o pagante desta porta tem o mesmo reenvio que tinha antes da obra. Sem a porta = false.
 */
export function reservaTardiaDaPorta0212(response: unknown): boolean {
  if (!response || typeof response !== 'object' || Array.isArray(response)) return false
  const m = (response as Record<string, unknown>).kling4_trial as Record<string, unknown> | undefined
  return !!m && typeof m === 'object' && typeof m.porta_0212 === 'string' && m.engine_used === 'seedance15_fallback' && m.fallback_finalized === true
}

/**
 * etapa 2: o que o nascimento pode ter cobrado antes de cair no H3. A rota marca a fase ('gemini' | 'kling4') e a contagem de POSTs antes de cada envio;
 * só o envio que POSTOU e terminou ambíguo (reason 'provider_submit_failed': nem recusa explícita, nem erro antes do POST) é 'possivel'.
 */
export function cobrancaDoNascimento0212(i: { reason: string | null | undefined; fase: 'gemini' | 'kling4' | null; postsAntes: number; postsDepois: number }): { gemini: 'nao' | 'possivel'; kling4: 'nao' | 'possivel' } {
  const ambiguo = i.reason === 'provider_submit_failed' && Number.isFinite(i.postsDepois) && Number.isFinite(i.postsAntes) && i.postsDepois > i.postsAntes
  return { gemini: ambiguo && i.fase === 'gemini' ? 'possivel' : 'nao', kling4: ambiguo && i.fase === 'kling4' ? 'possivel' : 'nao' }
}

/** etapa 2: o selo do filme que NASCEU no H3 (nenhum Gemini nem Kling 4 aceito). O custo assumido soma o envio ambíguo que pode ter cobrado. */
export function seloDoNascimentoH3_0212(i: { generationId: string; porta: string; segundosH3: number; estourouTeto: boolean; motivo: string | null | undefined; postsAntes: number
  cobranca: { gemini: 'nao' | 'possivel'; kling4: 'nao' | 'possivel' } }): Record<string, unknown> {
  const h3 = i.segundosH3 * FILME_15S_USD_POR_S_0212.h3
  const gemini = i.cobranca.gemini === 'possivel' ? 15 * FILME_15S_USD_POR_S_0212.gemini : 0
  const kling4 = i.cobranca.kling4 === 'possivel' ? 15 * FILME_15S_USD_POR_S_0212.kling4 : 0
  return { generation_id: i.generationId, porta: i.porta, engine_used: 'h3_max_turbo', modelo: null, motivo: i.estourouTeto ? 'teto_kling4_0212' : i.motivo ?? null,
    cost_usd: Math.round((h3 + gemini + kling4) * 10000) / 10000, gemini_cobrado: i.cobranca.gemini, kling4_cobrado: i.cobranca.kling4, posts_antes: i.postsAntes,
    cost_basis: 'assumed_per_second', seconds: 15, versao: FILME_15S_SEM_H3_0212_VERSAO }
}
