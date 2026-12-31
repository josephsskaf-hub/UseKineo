// KINEO-FATIA-16S-SEM-H3-0612 [CEO 06/12 11:03 · TREM-DE-HORA-EM-HORA-0612 · Faixa 3]:
// Primeira fatia isolada do "filme de cliente sem H3": fecha os 3 vazamentos exatos que ainda mandam filmes de até 16 s
// para o MiniMax h3_max_turbo (nota média 3,68 vs 7,08 do Gemini Omni; 8 dos 29 filmes H3 dos últimos 7 d tinham ≤ 16 s):
//   (1) 15 s em 16:9: o schema do Gemini Omni Flash v1.2 aceita '16:9' e '9:16' (lib/cinematic/trialOmni0212.ts:10), mas
//       portaDoFilme15s0212 travava estritamente em '9:16';
//   (2) 15 s /kids-cartoon pago ou da casa (nunca o grátis nem barrado na trava antifraude);
//   (3) fala medida entre 15,6 s e 16,5 s (arredonda para 16 s em videos.duration e caía direto no H3, sobretudo em
//       porta0212 && verbatim que não reescreve o texto): tenta ajuste imperceptível de ritmo 1,08x (16,5 / 1,08 = 15,28 s
//       <= 15,5 s) SEM apagar nem reescrever uma única palavra do roteiro e mantendo o custo de 1 bloco Omni (US$ 1,2285).
// Módulo PURO (sem banco, sem rede, sem lista de contas). Chave nasce em 'internal' (OFF = 1335829cc byte a byte).
// Nunca toca preço, trial, trava antifraude ou razão do grátis (kling4_trial_films).
import { GEMINI_OMNI_REF_MODEL_0212, GEMINI_OMNI_I2V_MODEL, GEMINI_OMNI_T2V_MODEL } from '@/lib/cinematic/trialOmni0212'
import type { PortaDoFilme15s0212 } from '@/lib/cinematic/filme15sSemH30212'
import { CENARIO_FIXO_3112, clausulaCenarioFixo3112 } from './cenarioFixo3112'
import { aplicarCabecalhoSemDialogoOmni0812, type ModoMotorGuia0812 } from '@/lib/cinematic/motoresGuias0812' // KINEO-MOTORES-GUIAS-0812 G2 (também em 16:9)

export type ModoFatia16sSemH30612 = 'off' | 'internal' | 'public'
/** 'off' = origin/main 1335829cc byte a byte · 'internal' = só casa exata · 'public' = clientes (decisão CEO com prova). */
export const FATIA_16S_SEM_H3_0612: ModoFatia16sSemH30612 = 'internal'
export const FATIA_16S_SEM_H3_0612_VERSAO = 'fatia_16s_sem_h3_0612_v1'

export const FATIA_16S_TETO_BLOCO_S = 15.5
export const FATIA_16S_TETO_RITMO_S = 16.5
export const FATIA_16S_RITMO_AJUSTE = 1.08
export const FATIA_16S_OMNI_USD = 1.2285

export function fatia16sLigada(modo: ModoFatia16sSemH30612 = FATIA_16S_SEM_H3_0612, casaExata = false): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata === true)
}

export type MotivoAntesH3Fatia16s =
  | 'aspecto_16x9_fora_da_porta0212'
  | 'desenho_infantil_fora_da_porta0212'
  | 'desenho_infantil_16x9_fora_da_porta0212'

export interface PortaFatia16s0612 {
  versao: string
  porta: PortaDoFilme15s0212
  aspecto: '9:16' | '16:9'
  motivo_antes_h3: MotivoAntesH3Fatia16s
}

/**
 * Segunda porta cirúrgica para filmes de 15 s que a porta0212 deixou cair no H3 por serem 16:9 ou /kids-cartoon pago/casa.
 * Nunca admite candidato ao grátis, barrado na trava antifraude, estrela, ou aspecto fora de 9:16 / 16:9.
 * Com a fatia geral interna, só o Cartoon narrado de assinante tem entrada pública própria.
 * A chave 'off' desliga também essa entrada. O ritmo e o 16:9 continuam com a chave geral.
 */
export function portaFatia16s0612(f: {
  modo?: ModoFatia16sSemH30612
  casaExata: boolean
  filme15s: boolean
  candidatoGratis: boolean
  desenhoInfantil: boolean
  cartoonNarradoAssinante?: boolean
  ensaioK4: boolean
  estrela: boolean
  aspecto: string
  pago: boolean
  admitidoGratis: boolean
  filmesAntes: number | null
  debitosAntes: number | null
  barradoNaTrava: boolean
}): PortaFatia16s0612 | null {
  const modo = f.modo ?? FATIA_16S_SEM_H3_0612
  const cartoonVertical = modo === 'internal' && f.cartoonNarradoAssinante === true &&
    f.pago && f.desenhoInfantil && f.aspecto === '9:16'
  if (!cartoonVertical && !fatia16sLigada(modo, f.casaExata)) return null
  if (!f.filme15s || f.candidatoGratis || f.ensaioK4 || f.estrela || f.barradoNaTrava) return null
  if (f.aspecto !== '9:16' && f.aspecto !== '16:9') return null
  const eh16x9 = f.aspecto === '16:9'
  if (!eh16x9 && !f.desenhoInfantil) return null // 9:16 não-infantil já pertence à porta0212

  let porta: PortaDoFilme15s0212 | null = null
  if (f.casaExata) porta = 'casa'
  else if (f.pago) porta = 'pago'
  else if (!f.desenhoInfantil && f.admitidoGratis && typeof f.filmesAntes === 'number' && typeof f.debitosAntes === 'number' && (f.filmesAntes > 0 || f.debitosAntes > 0)) {
    porta = 'gratis_repetido'
  }
  if (!porta) return null

  const motivo_antes_h3: MotivoAntesH3Fatia16s =
    eh16x9 && f.desenhoInfantil
      ? 'desenho_infantil_16x9_fora_da_porta0212'
      : eh16x9
        ? 'aspecto_16x9_fora_da_porta0212'
        : 'desenho_infantil_fora_da_porta0212'

  return { versao: FATIA_16S_SEM_H3_0612_VERSAO, porta, aspecto: f.aspecto, motivo_antes_h3 }
}

export type DecisaoRitmoFatia16s0612 =
  | { tentar: false }
  | { tentar: true; novoSpeed: number; motivo_antes_h3: 'fala_15_6_a_16_5s_caiu_no_h3' }

/**
 * Para falas medidas entre 15,6 s e 16,5 s que hoje caem em h3_max_turbo (narration_over_kling4_15s),
 * autoriza uma re-medição a 1,08x (sem apagar nem reescrever nenhuma palavra do cliente).
 * OFF ou fora da casa ou fora de (15,5..16,5] ou já acelerado (>1,0) = { tentar: false }.
 */
export function tentarRitmoFatia16s0612(args: {
  modo?: ModoFatia16sSemH30612
  casaExata: boolean
  fala: { cabe: boolean; reason: string | null; seconds: number | null }
  scriptSpeedAtual?: number | null
}): DecisaoRitmoFatia16s0612 {
  if (!fatia16sLigada(args.modo ?? FATIA_16S_SEM_H3_0612, args.casaExata)) return { tentar: false }
  if (args.fala.cabe || args.fala.reason !== 'narration_over_kling4_15s') return { tentar: false }
  const s = args.fala.seconds
  if (typeof s !== 'number' || !Number.isFinite(s) || s <= FATIA_16S_TETO_BLOCO_S || s > FATIA_16S_TETO_RITMO_S) {
    return { tentar: false }
  }
  const speedAtual = typeof args.scriptSpeedAtual === 'number' && Number.isFinite(args.scriptSpeedAtual) ? args.scriptSpeedAtual : 1
  if (speedAtual > 1.0) return { tentar: false }
  return { tentar: true, novoSpeed: FATIA_16S_RITMO_AJUSTE, motivo_antes_h3: 'fala_15_6_a_16_5s_caiu_no_h3' }
}

const ETIQUETA_K4_RE = /^Scene \d+: (?:use the start image\.|use middle keyframe \d+\.|text-directed shot, no new keyframe for this scene\.)\s*/
const REF_AT_RE = /@Image([12])\b/g

export type PayloadGemini16x9_0612 =
  | { prompt: string; image_urls: string[]; duration: 15; resolution: '720p'; aspect_ratio: '16:9' }
  | { prompt: string; image_url: string; duration: 15; resolution: '720p'; aspect_ratio: '16:9' }
  | { prompt: string; duration: 15; resolution: '720p'; aspect_ratio: '16:9' }

export interface EntradaGemini16x9_0612 {
  model: string
  entrada: PayloadGemini16x9_0612
}

/**
 * Converte a entrada já montada pelo buildKling4TrialInput (ref/i2v/t2v) para o payload 16:9 válido do
 * Gemini Omni Flash v1.2 (schema fal: aspect_ratio '16:9'|'9:16', duration 15, resolution '720p', image_urls/image_url).
 */
export function adaptarEntradaGemini16x9_0612(args: {
  wireModel: string
  wireInput: Record<string, unknown>
  nomesRef?: ReadonlyArray<string | null | undefined>
  casaExata?: boolean
  modoG2?: ModoMotorGuia0812
}): EntradaGemini16x9_0612 | null {
  const inp = args.wireInput
  if (!inp || typeof inp !== 'object' || inp.duration !== 15 || inp.resolution !== '720p') return null
  const tiros = inp.multi_prompt
  if (!Array.isArray(tiros) || tiros.length < 1 || tiros.length > 6) return null

  const ehRef = args.wireModel === 'kling/v4/reference-to-video'
  const fotos = ehRef ? inp.image_urls : null
  const still = !ehRef && args.wireModel === 'kling/v4/image-to-video' ? inp.start_image_url : null
  if (ehRef && (!Array.isArray(fotos) || fotos.length < 1 || fotos.length > 2 || !fotos.every((u) => typeof u === 'string' && /^https:\/\/\S+$/.test(u)))) {
    return null
  }
  if (!ehRef && args.wireModel === 'kling/v4/image-to-video' && (typeof still !== 'string' || !/^https:\/\/\S+$/.test(still))) {
    return null
  }

  let t = 0
  const linhas: string[] = []
  for (let k = 0; k < tiros.length; k++) {
    const s = tiros[k] && typeof tiros[k] === 'object' ? (tiros[k] as Record<string, unknown>) : null
    const d = s?.duration
    const pBruto = typeof s?.prompt === 'string' ? s.prompt.replace(ETIQUETA_K4_RE, '').trim() : ''
    if (typeof d !== 'number' || !Number.isInteger(d) || d < 1 || !pBruto) return null
    if (!ehRef && /@Image\d|<IMAGE_REF_\d+>/.test(pBruto)) return null
    const p = ehRef
      ? pBruto.replace(REF_AT_RE, (_m, n) => `the character in the ${Number(n) === 1 ? 'first' : 'second'} reference image`)
      : pBruto
    linhas.push(`${t}-${t + d} s (shot ${k + 1}, hard cut): ${p}`)
    t += d
  }
  if (t !== 15) return null

  const nomes = (args.nomesRef ?? []).map((n) => String(n ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean)
  const cabecaPartes = [
    `15-second widescreen 16:9 film, ${tiros.length} shot${tiros.length === 1 ? '' : 's'} with hard cuts. Camera upright, level horizontal horizon.`,
  ]
  if (ehRef) {
    const rotulos = (fotos as string[]).map((_, idx) => {
      const ord = idx === 0 ? 'first' : 'second'
      return nomes[idx] ? `the ${ord} reference image shows ${nomes[idx]}` : `the ${ord} reference image`
    })
    cabecaPartes.push(`REFERENCES: ${rotulos.join(' and ')}; keep each appearance consistent across every shot.`)
  } else if (still) {
    cabecaPartes.push('The provided image is the first frame of shot 1.')
  }
  const cabecaTexto = aplicarCabecalhoSemDialogoOmni0812(cabecaPartes.join(' '), { casaExata: args.casaExata === true, modo: args.modoG2 }) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112 · KINEO-MOTORES-GUIAS-0812 G2 (16:9 narrado)
  let prompt = [cabecaTexto, ...linhas].join('\n')
  if (prompt.length > 20_000) return null
  if (CENARIO_FIXO_3112 === 'public' && linhas.length > 1) {
    const cenario = clausulaCenarioFixo3112(linhas.join(' '), /: (?:3D animated|Anime|Illustrated) film\./.test(linhas[0]))
    if (prompt.length + 1 + cenario.length <= 20_000) prompt = prompt.replace('\n', () => ' ' + cenario + '\n')
  }

  if (ehRef) {
    return {
      model: GEMINI_OMNI_REF_MODEL_0212,
      entrada: { prompt, image_urls: [...(fotos as string[])], duration: 15, resolution: '720p', aspect_ratio: '16:9' },
    }
  }
  if (still) {
    return {
      model: GEMINI_OMNI_I2V_MODEL,
      entrada: { prompt, image_url: still as string, duration: 15, resolution: '720p', aspect_ratio: '16:9' },
    }
  }
  return {
    model: GEMINI_OMNI_T2V_MODEL,
    entrada: { prompt, duration: 15, resolution: '720p', aspect_ratio: '16:9' },
  }
}

export interface RelatoEnsaioFatia16s0612 {
  versao: string
  modo: ModoFatia16sSemH30612
  ativa: boolean
  porta: PortaDoFilme15s0212 | null
  aspecto: string
  motivo_antes_h3: string | null
  destino_novo: 'gemini_omni_15s' | 'caminho_atual'
  ritmo_max_sem_reescrita: number
  custo_omni_usd: number
  cenas_texto_curto: Array<{ cena: number; chars: number; texto_curto: string }>
}

/** Relatório de ensaio sem gasto (dry_run:true) com o texto curto de cada cena para a CEO decidir a abertura. */
export function relatoEnsaioFatia16s0612(args: {
  modo?: ModoFatia16sSemH30612
  casaExata: boolean
  duration: number
  aspecto: string
  porta0212: PortaDoFilme15s0212 | null
  fatia: PortaFatia16s0612 | null
  cenasCurtas: readonly string[]
}): RelatoEnsaioFatia16s0612 | null {
  const modo = args.modo ?? FATIA_16S_SEM_H3_0612
  if (!fatia16sLigada(modo, args.casaExata)) return null
  if (args.duration !== 15) return null
  const ativa = args.fatia !== null
  return {
    versao: FATIA_16S_SEM_H3_0612_VERSAO,
    modo,
    ativa,
    porta: args.fatia?.porta ?? args.porta0212,
    aspecto: args.aspecto,
    motivo_antes_h3: args.fatia?.motivo_antes_h3 ?? null,
    destino_novo: ativa || args.porta0212 ? 'gemini_omni_15s' : 'caminho_atual',
    ritmo_max_sem_reescrita: FATIA_16S_RITMO_AJUSTE,
    custo_omni_usd: FATIA_16S_OMNI_USD,
    cenas_texto_curto: args.cenasCurtas.map((t, i) => ({
      cena: i + 1,
      chars: Array.from(String(t ?? '')).length,
      texto_curto: String(t ?? ''),
    })),
  }
}
