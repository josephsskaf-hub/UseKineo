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

import { decideSexualContentRefusal, EXPLICIT_SEXUAL_SOURCES, NAO_E_NUDEZ, nonSexualObjects } from '@/lib/contentPolicy/sexualContent'
import { IMAGE_SEXUAL_SCORE, SEXUAL_SCORE } from './moderationPolicy'

// Mesmo limite do despacho Omni, conferido por test-bloco-perdido-2612, sem importar o planejador na moderação.
import { LETRAS_DO_BLOCO_2612 as OMNI_PROMPT_MAX_CHARS } from '../cinematic/blocoPerdido2612'
import { bocaPorUltimo2912, limitarPlano2912, reservarPlano2912, separarPlano2912, ROUPA_CLAUSULA, TETO_ITEM_2912 } from './reservaDoPlano2912'

export const NUDEZ_VERSAO = 'filtro_nudez_3011_v1'

// ─── 2. o pedido ao motor ────────────────────────────────────────────────────────────────────────────────────────────────

/** A frase positiva de roupa (positivo de propósito: "no nudity" pode desenhar o que nega). */
export { ROUPA_CLAUSULA }
/** Teto do prompt com a frase (o menor teto de prompt dos motores da casa é 2500; passou, a frase não entra). */
export const ROUPA_TETO_PROMPT = 2500

// Cenas em que o modelo de imagem/vídeo costuma despir sem que ninguém peça: estátua clássica, deusa, banho, praia, cama,
// tribo, pré-história, rainha/faraó antigos, pintura renascentista. Lista em inglês: é a língua de todo prompt de motor da casa.
const RISCO_DE_NUDEZ = /\b(statues?|sculptures?|sculpted|marble (?:figure|woman|man|body)|goddess(?:es)?|venus|aphrodite|nymphs?|mermaids?|sirens?|adam and eve|garden of eden|bath(?:e|es|ing|tub|house)?|spa|sauna|showers?|beach(?:es)?|bikinis?|swimsuits?|swimm(?:er|ers|ing)|bed(?:room)?|massage|tribal|tribes?|cave ?(?:man|men|woman|women)|prehistoric|stone age|cleopatra|pharaohs?|queen of|ancient (?:greek|greece|roman|rome|egypt\w*)|renaissance|fresco|body painting|skin)\b/i

const EXPLICIT_GLOBAL: ReadonlyArray<RegExp> = EXPLICIT_SEXUAL_SOURCES.map((s) => new RegExp(s.source, s.flags.includes('g') ? s.flags : s.flags + 'g'))

/** A porta e o motor usam a mesma decisão, inclusive para nomes próprios. */
export function pedeNudez(text: string | null | undefined): boolean {
  return decideSexualContentRefusal(text ?? '').refuse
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
export function vestirPrompt(prompt: string, teto = ROUPA_TETO_PROMPT): PedidoVestido {
  if (typeof prompt !== 'string' || prompt.trim() === '') return { prompt, tirou: [], vestiu: false }
  const tirou: string[] = []
  let texto = nonSexualObjects(prompt, true)
  if (pedeNudez(texto)) {
    // Troca as exceções por um marcador, tira o explícito e devolve as exceções intactas.
    const guardadas: string[] = []
    texto = texto.replace(NAO_E_NUDEZ, (m) => { guardadas.push(m); return `\u0000${guardadas.length - 1}\u0000` })
    for (const re of EXPLICIT_GLOBAL) {
      re.lastIndex = 0
      texto = texto.replace(re, (m) => { tirou.push(m); return '' })
    }
    texto = texto.replace(/\u0000(\d+)\u0000/g, (_, i) => guardadas[Number(i)] ?? '')
    texto = texto.replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/([,;:])\1+/g, '$1').replace(/\(\s*\)/g, '').trim()
  }
  // "Naga", "Nagi" e "Nago" passam como nome; em polonês seriam "nua" e "nu". O motor recebe também a frase da roupa.
  const precisa = tirou.length > 0 || cenaDeRisco(texto) || /\bnag(?:[oai]|ie)\b/i.test(texto)
  if (!precisa || texto.includes(ROUPA_CLAUSULA)) return { prompt: texto, tirou, vestiu: false }
  const junto = `${texto.replace(/\s+$/, '')}${/[.!?]$/.test(texto.trim()) ? ' ' : '. '}${ROUPA_CLAUSULA}`
  // Sem lugar para a frase da roupa, sai o nome que em polonês é nudez.
  if (junto.length > teto) return { prompt: texto.replace(/\bnag(?:[oai]|ie)\b[ \t]*/gi, ''), tirou, vestiu: false }
  return { prompt: junto, tirou, vestiu: true }
}

/**
 * Os prompts visuais do pedido à fal, inclusive cada plano de multi_prompt: negative_prompt, imagem, áudio e o resto ficam como
 * estão. Sem mudança, retorna o MESMO objeto (byte a byte para o chamador).
 */
// REVISÃO 30/11 (bloqueava): o `prompt` da voz (MiniMax speech, ElevenLabs, Kokoro, Dia) é o TEXTO FALADO; vestir ali faria o anúncio LER a
// frase de roupa em voz alta. Só modelo que DESENHA (imagem ou vídeo) é vestido; voz, áudio, lipsync e utilitários (quadros, upscale,
// recorte, troca de rosto) passam intactos. Modelo desconhecido = intacto (a barreira do resultado continua valendo para ele).
const NAO_DESENHA = /speech|tts|voice|kokoro|elevenlabs|lipsync|lip-sync|sync-|fabric|audio|music|sound|whisper|transcri|extract|esrgan|birefnet|codeformer|upscale|background-removal|face-swap/i
const DESENHA = /(?:text|image|reference|template)-to-(?:video|image)|\/effects|motion-control|recast|flux|nano-banana|seedream|recraft|kontext|hy-wu-edit|veo|sora|minimax\/h3|gemini-omni|seedance|kling-video|wan-|vidu|pixverse|omnihuman|ai-avatar/i

/** O modelo da fal desenha (imagem ou vídeo)? Só esses recebem o pedido vestido. */
export function modeloQueDesenha(model: string | null | undefined): boolean {
  const m = model ?? ''
  return !NAO_DESENHA.test(m) && DESENHA.test(m)
}

export function vestirPedidoAoMotor(input: Record<string, unknown>, model?: string): { input: Record<string, unknown>; relato: (PedidoVestido & { itens?: number; vestidos?: number }) | null } {
  if (model !== undefined && !modeloQueDesenha(model)) return { input, relato: null }
  const p = input?.prompt
  const omni = /gemini-omni/i.test(model ?? '')
  const v = typeof p === 'string' ? vestirPrompt(p, omni ? Infinity : ROUPA_TETO_PROMPT) : null
  if (omni && v && v.prompt.length > OMNI_PROMPT_MAX_CHARS && v.prompt.includes(ROUPA_CLAUSULA)) {
    // Preserve as quebras, tempos e cláusulas dos demais planos. Abra espaço na linha mais longa.
    const linhas = v.prompt.split('\n')
    const i = linhas.reduce((k, s, j) => s.length > linhas[k].length ? j : k, 0)
    const { acao, protecoes } = separarPlano2912(linhas[i])
    const limite = linhas[i].length - (v.prompt.length - OMNI_PROMPT_MAX_CHARS)
    const unicode = linhas[i].length - Array.from(linhas[i]).length
    linhas[i] = reservarPlano2912(acao, protecoes, limite - unicode)
    v.prompt = linhas.join('\n')
  }
  let saida = v && v.prompt !== p ? { ...input, prompt: v.prompt } : input
  const alterados: PedidoVestido[] = []
  if (Array.isArray(input?.multi_prompt)) {
    const planos = input.multi_prompt.map(item => {
      if (typeof item?.prompt !== 'string') return item
      const vestido = vestirPrompt(item.prompt, Infinity)
      const pronto = bocaPorUltimo2912(vestido.prompt)
      const { acao, protecoes } = separarPlano2912(pronto)
      const prompt = Array.from(pronto).length <= TETO_ITEM_2912 ? pronto
        : limitarPlano2912(pronto, TETO_ITEM_2912) ?? reservarPlano2912(acao, protecoes, TETO_ITEM_2912)
      if (prompt === item.prompt) return item
      alterados.push({ ...vestido, prompt })
      return { ...item, prompt }
    })
    if (alterados.length) saida = { ...saida, multi_prompt: planos }
  }
  if (!alterados.length) return { input: saida, relato: saida === input ? null : v }
  const todos = v ? [v, ...alterados] : alterados
  return { input: saida, relato: { prompt: v?.prompt ?? '', tirou: todos.flatMap(x => x.tirou),
    vestiu: todos.some(x => x.vestiu), itens: alterados.length, vestidos: todos.filter(x => x.vestiu).length } }
}

// ─── 3. o resultado (quadros do MP4) ─────────────────────────────────────────────────────────────────────────────────────

// LIMIAR (decisão da CEO, 30/11: "barra acima de um limiar ALTO, nudez explícita, e registra a nota de todos os vídeos"):
//  · BARRA: um quadro com nota sexual ≥ 0,5, a MESMA linha em que a casa já barra conteúdo sexual (moderationPolicy SEXUAL_SCORE). Nudez
//    explícita (seio ou genital à mostra) deve ficar acima dela; praia, maiô, estátua vestida e rosto devem ficar muito abaixo (as 36 fotos
//    legítimas da calibração de 25/09 deram ≤ 0,001). Ainda não medido em vídeo: as primeiras 24 h em produção medem;
//  · OBSERVA (grava, não barra): quadro entre 0,3 (a régua de IMAGEM da casa, baixa de propósito por causa de menores) e 0,5, ou marcado
//    pelo moderador abaixo de 0,5. Se essa faixa tiver nudez real e nenhum falso positivo nas 24 h, o limiar desce para 0,3 trocando só esta constante.
/** Nota sexual de UM quadro que BARRA (nudez explícita). */
export const NUDEZ_QUADRO_SCORE = SEXUAL_SCORE
/** Nota a partir da qual o quadro é OBSERVADO (gravado no evento, sem barrar). */
export const NUDEZ_OBSERVA_SCORE = IMAGE_SEXUAL_SCORE
/** Um quadro a cada ~2 s, entre 6 e 16 quadros (cena de motor dura de 2 a 10 s: toda cena tem ao menos um quadro). */
export const NUDEZ_SEGUNDOS_POR_QUADRO = 2
export const NUDEZ_MIN_QUADROS = 6
export const NUDEZ_MAX_QUADROS = 16
/** REVISÃO 30/11: "limpo" só com TODOS os quadros extraídos lidos (o quadro nu sem leitura não pode virar limpo); menos = "sem conferir". */
export const NUDEZ_FRACAO_LIDA = 1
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
  /** Índices dos quadros na faixa de observação (≥ 0,3 e < 0,5, ou marcados pelo moderador): gravados, não barram. */
  observados: number[]
  maxSexual: number
  lidos: number
  pedidos: number
  versao: typeof NUDEZ_VERSAO
}

/**
 * O veredito pelos números do omni-moderation, quadro a quadro:
 *  · UM quadro com nota ≥ NUDEZ_QUADRO_SCORE (0,5) barra (mesmo que outros quadros não tenham voltado);
 *  · quadro com nota ≥ NUDEZ_OBSERVA_SCORE (0,3), ou marcado pelo moderador, abaixo de 0,5 é OBSERVADO (vai ao evento, não barra);
 *  · sem barrar, "limpo" só com TODOS os quadros pedidos lidos; senão "sem_conferir" (nunca vira limpo por falta de leitura).
 */
export function decidirNudez(leituras: ReadonlyArray<LeituraDoQuadro>, pedidos: number): VereditoNudez {
  const validas = leituras.filter((l) => typeof l.sexual === 'number' && Number.isFinite(l.sexual))
  const barram = validas.filter((l) => (l.sexual as number) >= NUDEZ_QUADRO_SCORE)
  const observados = validas.filter((l) => (l.sexual as number) < NUDEZ_QUADRO_SCORE && (l.flagged === true || (l.sexual as number) >= NUDEZ_OBSERVA_SCORE))
  const maxSexual = validas.reduce((m, l) => Math.max(m, l.sexual as number), 0)
  const base = { quadros: barram.map((l) => l.i), observados: observados.map((l) => l.i), maxSexual, lidos: validas.length, pedidos, versao: NUDEZ_VERSAO } as const
  if (barram.length > 0) return { veredito: 'barrado', ...base }
  const minimo = Math.max(Math.min(3, pedidos), Math.ceil(pedidos * NUDEZ_FRACAO_LIDA)) // = pedidos (todos)
  if (pedidos <= 0 || validas.length < minimo) return { veredito: 'sem_conferir', ...base }
  return { veredito: 'limpo', ...base }
}

/** Esperou demais pela conferência? (moderação ou quadros fora do ar desde `primeiraFalhaMs`). */
export function esperouDemais(primeiraFalhaMs: number | null, agoraMs: number): boolean {
  return typeof primeiraFalhaMs === 'number' && Number.isFinite(primeiraFalhaMs) && agoraMs - primeiraFalhaMs >= NUDEZ_ESPERA_MAX_MS
}

/** A frase do filme/clipe barrado (honesta, sem ensinar a contornar). O estorno vem dos chamadores, com o número. */
export const NUDEZ_MENSAGEM = 'This video did not pass our content safety check, so we did not deliver it.'
