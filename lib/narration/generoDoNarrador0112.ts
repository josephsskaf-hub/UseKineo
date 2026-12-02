// ═══ KINEO-FILTROS-2-3-0112 (c) [dono 01/12 22:47, Mesa do Gemini: "quando o pedido diz o gênero do narrador, a voz escolhida respeita"] ═══
// A voz da narração nasce de selectPersonaForScript (lib/narration/niche-mapping.ts) pelo NICHO do texto: um pedido de mistério com "female narrator"
// saía na onyx (grave, masculina); "narradora" num filme de bicho, idem. Este módulo PURO (sem rede, sem banco, sem import) lê o gênero pedido e troca
// só a VOZ da persona escolhida (ritmo, ganchos e tudo mais ficam). Quem pede nada: o de sempre, byte a byte.
//   · generoDoNarradorPedido(texto) — só o pedido EXPLÍCITO de narrador ou de voz da narração ("male narrator", "narrated by a woman", "voz masculina",
//     "narradora", "female voiceover"; a lista exata vem abaixo, na volta 2). Os dois gêneros
//     no mesmo pedido, ou nenhum: null. "Narrador" sozinho (o genérico do português) não decide nada.
//   · personaComGenero(persona, genero) — a voz trocada pela do gênero pedido quando a da persona é do outro gênero ou neutra (onyx para homem, nova
//     para mulher: as vozes que a casa já usa no inglês e que soam naturais em pt/es). O id ElevenLabs da persona sai junto (ele é da voz antiga).
//   · O gênero viaja assinado no claim (response.narration_gender) do /api/generate-video-cinematic ao /api/compose e ao aquecimento do clique
//     (generoDoNarradorNoClaim): a chave do cache da voz já inclui a voz, então um aquecimento sem o gênero só erra o cache, nunca a voz.
export type GeneroDoNarrador = 'male' | 'female'
export const GENERO_DO_NARRADOR_0112_VERSAO = 'genero_do_narrador_0112_v1'

// KINEO-FILTROS-2-3-0112 (c) volta 2 [revisor independente 02/12] — só conta PEDIDO EXPLÍCITO de narrador ou de voz da narração: "A woman's voice whispers
// from the fog" e "a male host interviews…" são cena, não pedido. Valem: "male/female narrator", "male/female narration", "male/female voice-over",
// "male/female storyteller", "narrated by a man/woman", "narrator: male", "voz masculina/feminina" (sem "uma voz … sussurra"), "narradora", "locutora",
// "narrador homem/masculino". "male voice" solto e "man's voice" solto não contam.
const MASCULINO_RE = /(?<![\p{L}])(?:(?:male|man|masculine) (?:narrator|narration|voice-?over|voiceover|storyteller)|narrated by (?:a |an )?(?:man|male)|narrator\s*[:=]\s*male|(?<!(?:uma|una) )voz (?:masculina|de homem|de hombre)|narra(?:dor|ção|ción) (?:homem|masculin[oa]|hombre|com voz masculina|en voz masculina|em voz masculina)|locutor (?:homem|masculino)|voix masculine|narrateur homme)(?![\p{L}])/iu
const FEMININO_RE = /(?<![\p{L}])(?:(?:female|woman|feminine) (?:narrator|narration|voice-?over|voiceover|storyteller)|narrated by (?:a |an )?(?:woman|female)|narrator\s*[:=]\s*female|(?<!(?:uma|una) )voz (?:feminina|femenina|de mulher|de mujer)|narradora|locutora|voix féminine|narratrice)(?![\p{L}])/iu

/** O gênero do narrador que o pedido escreve; null = não pediu (ou pediu os dois). */
export function generoDoNarradorPedido(texto: unknown): GeneroDoNarrador | null {
  const t = typeof texto === 'string' ? texto.replace(/\s+/g, ' ') : ''
  if (!t) return null
  const m = MASCULINO_RE.test(t), f = FEMININO_RE.test(t)
  return m === f ? null : m ? 'male' : 'female'
}

/** O gênero de cada voz da OpenAI que a casa usa (alloy é neutra: nenhum pedido a aceita como a do gênero). */
export const GENERO_DA_VOZ_0112: Readonly<Record<string, GeneroDoNarrador | 'neutra'>> = {
  onyx: 'male', echo: 'male', fable: 'male', ash: 'male', ballad: 'male', verse: 'male',
  nova: 'female', shimmer: 'female', coral: 'female', sage: 'female',
  alloy: 'neutra',
}
export const VOZ_DO_GENERO_0112 = { male: 'onyx', female: 'nova' } as const

/** A voz que fala: a da persona, ou a do gênero pedido quando a da persona não é dele. */
export function vozComGenero<V extends string>(voz: V, genero: GeneroDoNarrador | null | undefined): V | (typeof VOZ_DO_GENERO_0112)[GeneroDoNarrador] {
  if (genero !== 'male' && genero !== 'female') return voz
  return GENERO_DA_VOZ_0112[voz] === genero ? voz : VOZ_DO_GENERO_0112[genero]
}

/** A persona com a voz do gênero pedido (o resto igual). Sem pedido ou voz já do gênero: o MESMO objeto. */
export function personaComGenero<P extends { voice: string; elevenVoiceId?: string }>(persona: P, genero: GeneroDoNarrador | null | undefined): P {
  const voz = vozComGenero(persona.voice, genero)
  if (voz === persona.voice) return persona
  return { ...persona, voice: voz, elevenVoiceId: undefined } as P
}

/** O gênero assinado no claim (response.narration_gender); qualquer outra coisa = null (o de sempre). */
export function generoDoNarradorNoClaim(response: unknown): GeneroDoNarrador | null {
  const r = response && typeof response === 'object' ? (response as Record<string, unknown>) : null
  const g = r?.narration_gender
  return g === 'male' || g === 'female' ? g : null
}
