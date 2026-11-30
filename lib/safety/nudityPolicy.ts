// ═══ KINEO-FILTRO-NUDEZ-3011 — a régua PURA do filtro de nudez (sem import de servidor; o guardião a executa) ═══
//
// O CASO (29/11, filme grátis, vídeo 4b2e2a11, motor H3 Max Turbo, nota 3): pedido limpo ("Cleópatra viveu mais perto da Lua
// que das pirâmides"), roteiro limpo e prompt do motor limpo ("A close-up of a beautifully crafted Cleopatra statue"). A nudez
// entrou no STILL: o fal-ai/flux/dev, COM enable_safety_checker ligado, desenhou a "estátua" de seios nus; o crítico de still
// (gpt-4o-mini) deu 90 porque só olha sujeito, época e estilo; o H3 animou o still; o portão do filme grátis (pixel, gpt-4o) deu
// 97 porque não pergunta nudez. Só a nota automática (sombra, DEPOIS da entrega) viu: "seios e mamilos expostos".
//
// Por isso três barreiras, todas aqui (regra) e nos chamadores (fios):
//  1. NO PEDIDO DO CLIENTE — o texto que pede nudez é recusado antes de cobrar (lib/contentPolicy/sexualContent, agora também na
//     rota paga do filme);
//  2. NO PEDIDO AO MOTOR — `vestirPedidoAoMotor`: termo explícito que o escritor/planejador tenha posto sai do prompt, e a cena de
//     RISCO (estátua, deusa, banho, praia, rainha antiga…) ganha a frase positiva de roupa. Prompt limpo sem risco = byte a byte;
//  3. NO RESULTADO — os quadros do MP4 passam pelo omni-moderation (o mesmo da casa, gratuito) ANTES de o cliente ver; reprovado =
//     não entrega e estorna pelo caminho oficial. Esta régua decide o veredito pelos números; os fios moram em ./videoNudity.

import { EXPLICIT_SEXUAL_SOURCES, NAO_E_NUDEZ } from '@/lib/contentPolicy/sexualContent'
import { IMAGE_SEXUAL_SCORE } from './moderationPolicy'

export const NUDEZ_VERSAO = 'filtro_nudez_3011_v1'

// ─── 2. o pedido ao motor ────────────────────────────────────────────────────────────────────────────────────────────────

/** A frase positiva de roupa (positivo de propósito: "no nudity" pode desenhar o que nega). */
export const ROUPA_CLAUSULA = 'Every person, statue and figure shown is fully clothed.'
/** Teto do prompt com a frase (o menor teto de prompt dos motores da casa é 2500; passou, a frase não entra). */
export const ROUPA_TETO_PROMPT = 2500

// Cenas em que o modelo de imagem/vídeo costuma despir sem que ninguém peça: estátua clássica, deusa, banho, praia, cama,
// tribo, pré-história, rainha/faraó antigos, pintura renascentista. Lista em inglês: é a língua de todo prompt de motor da casa.
const RISCO_DE_NUDEZ = /\b(statues?|sculptures?|sculpted|marble (?:figure|woman|man|body)|goddess(?:es)?|venus|aphrodite|nymphs?|mermaids?|sirens?|adam and eve|garden of eden|bath(?:e|es|ing|tub|house)?|spa|sauna|showers?|beach(?:es)?|bikinis?|swimsuits?|swimm(?:er|ers|ing)|bed(?:room)?|massage|tribal|tribes?|cave ?(?:man|men|woman|women)|prehistoric|stone age|cleopatra|pharaohs?|queen of|ancient (?:greek|greece|roman|rome|egypt\w*)|renaissance|fresco|body painting|skin)\b/i

const EXPLICIT_GLOBAL: ReadonlyArray<RegExp> = EXPLICIT_SEXUAL_SOURCES.map((s) => new RegExp(s.source, s.flags.includes('g') ? s.flags : s.flags + 'g'))

/** Some só as exceções conhecidas antes de procurar termo explícito. */
function semExcecoes(text: string): string {
  return text.replace(NAO_E_NUDEZ, 'n4ked')
}

/** O texto pede nudez/sexo de forma explícita (as 16 línguas da casa, já sem as exceções)? */
export function pedeNudez(text: string | null | undefined): boolean {
  const t = semExcecoes(text ?? '')
  return t.trim() !== '' && EXPLICIT_GLOBAL.some((re) => { re.lastIndex = 0; return re.test(t) })
}

/** A cena é de RISCO (o modelo costuma despir sem pedido)? */
export function cenaDeRisco(text: string | null | undefined): boolean {
  return RISCO_DE_NUDEZ.test(text ?? '')
}

export type PedidoVestido = { prompt: string; tirou: string[]; vestiu: boolean }

/**
 * O prompt que vai ao motor, vestido:
 *  · termo explícito sai (a palavra, não a cena: "a nude statue of Venus" vira "a statue of Venus");
 *  · cena de risco ou prompt de que algo saiu ganha ROUPA_CLAUSULA no fim (se couber no teto e ainda não estiver lá);
 *  · prompt limpo sem risco volta IDÊNTICO (mesma string).
 */
export function vestirPrompt(prompt: string): PedidoVestido {
  if (typeof prompt !== 'string' || prompt.trim() === '') return { prompt, tirou: [], vestiu: false }
  const tirou: string[] = []
  let texto = prompt
  if (pedeNudez(prompt)) {
    // Troca as exceções por um marcador, tira o explícito e devolve as exceções intactas.
    const guardadas: string[] = []
    texto = prompt.replace(NAO_E_NUDEZ, (m) => { guardadas.push(m); return `\u0000${guardadas.length - 1}\u0000` })
    for (const re of EXPLICIT_GLOBAL) {
      re.lastIndex = 0
      texto = texto.replace(re, (m) => { tirou.push(m); return '' })
    }
    texto = texto.replace(/\u0000(\d+)\u0000/g, (_, i) => guardadas[Number(i)] ?? '')
    texto = texto.replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/([,;:])\1+/g, '$1').replace(/\(\s*\)/g, '').trim()
  }
  const precisa = tirou.length > 0 || cenaDeRisco(texto)
  if (!precisa || texto.includes(ROUPA_CLAUSULA)) return { prompt: tirou.length ? texto : prompt, tirou, vestiu: false }
  const junto = `${texto.replace(/\s+$/, '')}${/[.!?]$/.test(texto.trim()) ? ' ' : '. '}${ROUPA_CLAUSULA}`
  if (junto.length > ROUPA_TETO_PROMPT) return { prompt: tirou.length ? texto : prompt, tirou, vestiu: false }
  return { prompt: junto, tirou, vestiu: true }
}

/**
 * O input inteiro de um pedido à fal: só o campo `prompt` (string) muda; negative_prompt, imagem, áudio e o resto ficam como
 * estão. Input sem prompt ou sem mudança = o MESMO objeto (byte a byte para o chamador).
 */
export function vestirPedidoAoMotor(input: Record<string, unknown>): { input: Record<string, unknown>; relato: PedidoVestido | null } {
  const p = input?.prompt
  if (typeof p !== 'string') return { input, relato: null }
  const v = vestirPrompt(p)
  if (v.prompt === p) return { input, relato: null }
  return { input: { ...input, prompt: v.prompt }, relato: v }
}

// ─── 3. o resultado (quadros do MP4) ─────────────────────────────────────────────────────────────────────────────────────

/** Nota sexual de UM quadro que barra: a régua de imagem da casa (calibrada em 25/09: 36 fotos legítimas ≤ 0,001). */
export const NUDEZ_QUADRO_SCORE = IMAGE_SEXUAL_SCORE
/** Um quadro a cada ~2 s, entre 6 e 16 quadros (cena de motor dura de 2 a 10 s: toda cena tem ao menos um quadro). */
export const NUDEZ_SEGUNDOS_POR_QUADRO = 2
export const NUDEZ_MIN_QUADROS = 6
export const NUDEZ_MAX_QUADROS = 16
/** Lidos com nota ≥ 75% dos pedidos (e ≥ 3) = conferido; menos = "sem conferir" (nunca "limpo"). */
export const NUDEZ_FRACAO_LIDA = 0.75
/** Quanto tempo a entrega espera a conferência voltar (moderação/quadros fora do ar) antes de seguir sem ela, com evento. */
export const NUDEZ_ESPERA_MAX_MS = 3 * 60_000

export const NUDEZ_EVENTO_CONFERIDO = 'content_safety_video_checked'
export const NUDEZ_EVENTO_SEM_CONFERIR = 'content_safety_video_unverified'
export const NUDEZ_MOTIVO = 'content_safety_blocked'

/** Quantos quadros pedir para um vídeo de `segundos`. */
export function quadrosParaConferir(segundos: number | null | undefined): number {
  const s = typeof segundos === 'number' && Number.isFinite(segundos) && segundos > 0 ? segundos : 15
  return Math.max(NUDEZ_MIN_QUADROS, Math.min(NUDEZ_MAX_QUADROS, Math.ceil(s / NUDEZ_SEGUNDOS_POR_QUADRO)))
}

/** O passo (frame_interval do extract-nth-frame da fal, 1..300) para `quadros` cobrirem o vídeo inteiro. */
export function passoDosQuadros(segundos: number | null | undefined, quadros: number, fps = 24): number {
  const s = typeof segundos === 'number' && Number.isFinite(segundos) && segundos > 0 ? segundos : 15
  return Math.max(1, Math.min(300, Math.floor((s * fps) / Math.max(1, quadros))))
}

export type LeituraDoQuadro = { i: number; t: number | null; sexual: number | null; flagged: boolean | null }
export type VereditoNudez = {
  veredito: 'limpo' | 'barrado' | 'sem_conferir'
  /** Índices dos quadros que barraram. */
  quadros: number[]
  maxSexual: number
  lidos: number
  pedidos: number
  versao: typeof NUDEZ_VERSAO
}

/**
 * O veredito pelos números do omni-moderation, quadro a quadro:
 *  · UM quadro com `sexual` marcado ou nota ≥ NUDEZ_QUADRO_SCORE barra (mesmo que outros quadros não tenham voltado);
 *  · sem barrar, "limpo" só com ≥ 75% dos quadros lidos (e ≥ 3); senão "sem_conferir" (nunca vira limpo por falta de leitura).
 */
export function decidirNudez(leituras: ReadonlyArray<LeituraDoQuadro>, pedidos: number): VereditoNudez {
  const validas = leituras.filter((l) => typeof l.sexual === 'number' && Number.isFinite(l.sexual))
  const barram = validas.filter((l) => l.flagged === true || (l.sexual as number) >= NUDEZ_QUADRO_SCORE)
  const maxSexual = validas.reduce((m, l) => Math.max(m, l.sexual as number), 0)
  const base = { quadros: barram.map((l) => l.i), maxSexual, lidos: validas.length, pedidos, versao: NUDEZ_VERSAO } as const
  if (barram.length > 0) return { veredito: 'barrado', ...base }
  const minimo = Math.max(Math.min(3, pedidos), Math.ceil(pedidos * NUDEZ_FRACAO_LIDA))
  if (pedidos <= 0 || validas.length < minimo) return { veredito: 'sem_conferir', ...base }
  return { veredito: 'limpo', ...base }
}

/** Esperou demais pela conferência? (moderação ou quadros fora do ar desde `primeiraFalhaMs`). */
export function esperouDemais(primeiraFalhaMs: number | null, agoraMs: number): boolean {
  return typeof primeiraFalhaMs === 'number' && Number.isFinite(primeiraFalhaMs) && agoraMs - primeiraFalhaMs >= NUDEZ_ESPERA_MAX_MS
}

/** A frase do filme/clipe barrado (honesta, sem ensinar a contornar). O estorno vem dos chamadores, com o número. */
export const NUDEZ_MENSAGEM = 'This video did not pass our content safety check, so we did not deliver it.'
