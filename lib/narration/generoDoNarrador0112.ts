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
// volta 3 [revisor independente 02/12: VOLTA] — "narradora"/"locutora" soltas e "female narrator" no meio da história contavam: "A locutora da rádio
// desaparece", "A história de uma narradora que perdeu a voz", "The female narrator of the novel is unreliable", "Ouviu-se voz feminina no corredor" davam
// female. Agora só conta INSTRUÇÃO DE PRODUÇÃO: (1) um verbo de pedido antes ("use a male voice", "with a female narrator", "com narração feminina",
// "quero voz masculina", "con voz femenina"); (2) "narrated/voiced/told by a woman", "narrado por uma mulher"; (3) "female voiceover", "female narrator
// voice" (termo de produção); (4) rótulo "Narrator: female", "Voz: masculina"; (5) entre parênteses ou colchetes "(female narrator)"; (6) a frase
// inteira que ABRE ou FECHA o pedido é só o marcador ("Female narrator.", "Narradora.", "Voz masculina, tom grave."). Personagem da história não conta.
type Partes = { en: string; pt: string; so: string }
const PARTES: Record<GeneroDoNarrador, Partes> = {
  male: { en: 'male|man|masculine', pt: 'masculin[oa]|de homem|homem|de hombre|hombre|masculine', so: 'narrateur|locutor homem' },
  female: { en: 'female|woman|feminine', pt: 'feminin[oa]|femenin[oa]|de mulher|mulher|de mujer|mujer|féminine', so: 'narradora|locutora|narratrice' },
}
const ADJ_DE_VOZ = '(?:(?:deep|calm|warm|soft|young|old|older|british|american|strong|gentle|dramatic|clear|natural|friendly|grave|suave|calma|calmo|jovem|joven|grav[ea]|quente|cálida|calida)\\s+)?'
const TERMO_EN = 'narrator|narration|voice-?over|voiceover|storyteller'
const TERMO_PT = 'narrador|narradora|narração|narracao|narración|narracion|locutor|locutora|locução|locucao|locución|locucion|voz|voix|narrateur'
const VERBO_EN = 'use|using|with|want|need|prefer|choose|pick|get|in'
const VERBO_PT = 'com|con|avec|usar|use|usa|usando|quero|queria|prefiro|prefiero|quiero|escolha|elige|pon|ponha|coloque'
function padroes(g: GeneroDoNarrador): RegExp[] {
  const p = PARTES[g]
  const B = '(?<![\\p{L}])', E = '(?![\\p{L}])'
  return [
    // (1) verbo de pedido + (artigo) + adjetivo de voz? + gênero + termo; "voice" sozinho só com verbo que não é "with/in" (um robô "with a male voice" é cena)
    new RegExp(`${B}(?:${VERBO_EN})\\s+(?:(?:a|an|the)\\s+)?${ADJ_DE_VOZ}(?:${p.en})\\s+(?:${TERMO_EN})${E}`, 'iu'),
    new RegExp(`${B}(?:use|using|want|need|prefer|choose|pick)\\s+(?:(?:a|an|the)\\s+)?${ADJ_DE_VOZ}(?:${p.en})\\s+voice${E}`, 'iu'),
    new RegExp(`${B}(?:${VERBO_PT})\\s+(?:(?:um|uma|un|una|une)\\s+)?(?:${TERMO_PT})\\s+(?:${p.pt})${E}`, 'iu'),
    ...(g === 'female' ? [new RegExp(`${B}(?:${VERBO_PT}|por)\\s+(?:(?:uma|una|une)\\s+)?(?:narradora|locutora|narratrice)${E}`, 'iu')] : []),
    // (2) narrado por
    new RegExp(`${B}(?:narrated|voiced|told|read)\\s+by\\s+(?:a\\s+|an\\s+)?(?:${p.en})(?:\\s+(?:voice|narrator))?${E}`, 'iu'),
    new RegExp(`${B}(?:narrad[oa]|contad[oa]|locutad[oa])\\s+(?:por|par)\\s+(?:um|uma|un|una|une)\\s+(?:${p.pt})${E}`, 'iu'),
    // (3) termo de produção
    new RegExp(`${B}(?:${p.en})\\s+(?:voice-?over|voiceover|narrator\\s+voice|voice\\s+narration)${E}`, 'iu'),
    // (4) rótulo
    new RegExp(`${B}(?:narrator|voice|narration|voice-?over|${TERMO_PT})\\s*[:=]\\s*(?:${p.en}|${p.pt})${E}`, 'iu'),
    // (5) entre parênteses ou colchetes
    new RegExp(`[(\\[]\\s*${ADJ_DE_VOZ}(?:(?:${p.en})\\s+(?:${TERMO_EN}|voice)|(?:${TERMO_PT})\\s+(?:${p.pt})|${p.so})\\s*[)\\]]`, 'iu'),
  ]
}
const PADROES: Record<GeneroDoNarrador, RegExp[]> = { male: padroes('male'), female: padroes('female') }
/** (6) a frase que abre ou fecha o pedido é só o marcador: "Female narrator.", "Narradora.", "Voz masculina, tom grave.", "Male voiceover please". */
function marcadorDaPonta(frase: string, g: GeneroDoNarrador): boolean {
  const p = PARTES[g]
  const resto = '(?:\\s*[,;-]\\s*(?:(?:tom|tone|tono|ritmo|pace|calm|warm|deep|grave|suave|calmo|calma|lento|slow|please|por favor|s\\.v\\.p\\.)[\\p{L}\\s]{0,24}))?'
  return new RegExp(`^${ADJ_DE_VOZ}(?:(?:${p.en})\\s+(?:${TERMO_EN}|voice)|(?:${TERMO_PT})\\s+(?:${p.pt})|${p.so})(?:\\s+(?:please|por favor))?${resto}[.!]?$`, 'iu').test(frase.trim())
}

/** O gênero do narrador que o pedido escreve como instrução de produção; null = não pediu (ou pediu os dois, ou só a história tem narradora). */
export function generoDoNarradorPedido(texto: unknown): GeneroDoNarrador | null {
  const t = typeof texto === 'string' ? texto.replace(/[ \t]+/g, ' ').trim() : ''
  if (!t) return null
  const frases = t.split(/(?<=[.!?])\s+|\n+/u).map((s) => s.trim()).filter(Boolean)
  const pontas = frases.length > 0 ? [frases[0], frases[frases.length - 1]] : []
  const pede = (g: GeneroDoNarrador) => PADROES[g].some((re) => re.test(t.replace(/\s+/g, ' '))) || pontas.some((f) => marcadorDaPonta(f, g))
  const m = pede('male'), f = pede('female')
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

/** volta 3 [revisor 02/12: com a ElevenLabs ligada, "male" caía na Rachel]: o gênero das vozes ElevenLabs que as personas usam (lib/narration/personas.ts)
 *  e a voz ElevenLabs de cada gênero (Adam e Rachel, já da casa). Id fora da tabela não serve como do gênero. */
export const GENERO_DA_VOZ_ELEVEN_0112: Readonly<Record<string, GeneroDoNarrador>> = {
  '21m00Tcm4TlvDq8ikWAM': 'female', // Rachel
  EXAVITQu4vr4xnSDxMaL: 'female', // Bella
  pNInz6obpgDQGcFmaJgB: 'male', // Adam
  VR6AewLTigWG4xSOukaG: 'male', // Arnold
  ErXwobaYiN019PkySvjV: 'male', // Antoni
  TxGEqnHWrfWFTfGW9XjX: 'male', // Josh
}
export const VOZ_ELEVEN_DO_GENERO_0112 = { male: 'pNInz6obpgDQGcFmaJgB', female: '21m00Tcm4TlvDq8ikWAM' } as const
/** A voz ElevenLabs que fala: a da persona se já é do gênero pedido; senão a do gênero. Sem pedido: a da persona (ou nada). */
export function vozElevenComGenero(id: string | undefined, genero: GeneroDoNarrador | null | undefined): string | undefined {
  if (genero !== 'male' && genero !== 'female') return id
  return id && GENERO_DA_VOZ_ELEVEN_0112[id] === genero ? id : VOZ_ELEVEN_DO_GENERO_0112[genero]
}

/** A persona com a voz do gênero pedido (o resto igual), na OpenAI e na ElevenLabs. Sem pedido ou as duas vozes já do gênero: o MESMO objeto. */
export function personaComGenero<P extends { voice: string; elevenVoiceId?: string }>(persona: P, genero: GeneroDoNarrador | null | undefined): P {
  const voz = vozComGenero(persona.voice, genero)
  const eleven = vozElevenComGenero(persona.elevenVoiceId, genero)
  if (voz === persona.voice && eleven === persona.elevenVoiceId) return persona
  return { ...persona, voice: voz, elevenVoiceId: eleven } as P
}

/** O gênero assinado no claim (response.narration_gender); qualquer outra coisa = null (o de sempre). */
export function generoDoNarradorNoClaim(response: unknown): GeneroDoNarrador | null {
  const r = response && typeof response === 'object' ? (response as Record<string, unknown>) : null
  const g = r?.narration_gender
  return g === 'male' || g === 'female' ? g : null
}
