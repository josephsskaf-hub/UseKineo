// KINEO-PLANO-DO-GEMINI-2612 — o filme em blocos vai ao Gemini, mas cada plano nascia do texto curto do Kling 4: 410 letras de núcleo e 512 de teto.
// "picks up a green glass bottle" saía "picks up"; "stained with wet black ink" saía "stained". O Gemini recebe um texto por bloco e aceita 20 mil letras.
// Aqui ficam os números dele. A função que encurta é a mesma: sem estes números, o Kling 4 sai letra por letra como sempre.
// Ordem do plano do Gemini: meio, época e lugar; a ação inteira; a ficha; as proteções.
// Módulo puro, sem import: os montadores leem daqui.
export type ModoPlanoDoGemini2612 = 'off' | 'public'
/** 'off' = o plano do Gemini volta a ser o do Kling 4, byte a byte. */
export const PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'public'
export const PLANO_DO_GEMINI_2612_VERSAO = 'plano_do_gemini_2612_v5'
/** O núcleo do plano (meio, ação, ficha e proteção de texto), sem câmera nem boca. */
export const NUCLEO_DO_GEMINI_2612 = 1_300
/** O teto de um plano dentro do bloco. Cinco planos por bloco, no máximo: 8 mil letras de 20 mil. */
export const TETO_DO_PLANO_2612 = 1_600
/** A ficha e os rótulos de lugar, luz e produto. */
export const FICHA_DO_GEMINI_2612 = 600
export const ROTULO_DO_GEMINI_2612 = 180

export const planoDoGeminiLigado2612 = (modo: ModoPlanoDoGemini2612 = PLANO_DO_GEMINI_2612): boolean => modo === 'public'

const REPETIDAS = /^(?:photorealistic|ultra-detailed|dramatic cinematic lighting|cinematic lighting|smooth camera motion|)$/i
/** O que o cabeçalho do bloco e a frente do plano já dizem sai do fim da ação; a ação fica palavra por palavra. */
export function acaoLimpaDoGemini2612(acao: string, origemNaFrente = ''): string {
  let t = String(acao ?? '').replace(/\s*(?:The scene|This scene|It) is an? ?\.(?=\s|$)/gi, '') // o toco da frase da época, que já foi para a frente
  const origem = origemNaFrente.trim()
  if (origem) t = t.split(origem).join('').replace(/\s{2,}/g, ' ')
  const partes = t.trim().replace(/,(?:\s*,)+/g, ',').split(/,\s*/)
  while (partes.length > 1 && REPETIDAS.test(partes[partes.length - 1].replace(/[.\s]+$/, ''))) partes.pop()
  return partes.join(', ').trim().replace(/([.!?])\s+photorealistic$/i, '$1')
}

/** A ficha só diz QUEM está no plano: o nome que abre cada pessoa. O resto (roupa, adereço, parente citado) não põe ninguém em cena. */
export function soQuemAparece2612(plano: string): string {
  return String(plano ?? '').replace(/\b(Visible(?:, seen from behind)?|Identity|Named character): ([\s\S]*?)(?<!\b(?:Mr|Mrs|Ms|Dr|Prof|St|Capt|Lt|Sgt|Det|Gen|Col|Jr|Sr))\.(?=\s|$)/g, (_t, rotulo: string, ficha: string) => {
    const pessoas = rotulo.startsWith('Visible') ? ficha.split('; ') : [ficha]
    return `${rotulo}: ${pessoas.map((p) => p.split(/[,;:(–—]|\s(?:with|wearing|holding|in|from|beside|near|next)\s/)[0].trim()).join('; ')}.`
  })
}
/** Só a forma fechada: alguém SEGURA ou OLHA um retrato pronto de outra pessoa, ou está diante do túmulo dela. Tirar a foto agora, carta, espera e lembrança ficam como hoje: a pessoa pode estar ali. */
const RETRATO = 'photo(?:graph)?s?|pictures?|portraits?|paintings?'
const NOME_COMPLETO = String.raw`(?:(?:her|his|their|late|dead|dear|old|young|little|lost|missing|friend|sister|brother|mother|father|daughter|son|husband|wife) )*\p{Lu}[\p{L}-]+(?: \p{Lu}[\p{L}-]+)?`
const SEGURA = String.raw`(?:hold(?:s|ing)?|clutch(?:es|ing)?|carr(?:y|ies|ying)|hug(?:s|ging)?|kiss(?:es|ing)?|keep(?:s|ing)?|kept|still keeps|look(?:s|ing)? at|star(?:es?|ing) at|gaz(?:es?|ing) at)`
export const semRetrato2612 = (texto: string): string => String(texto ?? '')
  .replace(new RegExp(`\\b(${SEGURA} (?:an?|the|her|his|their|one|this|that|old)(?: [\\p{Ll}-]+){0,3}? (?:${RETRATO})) of ${NOME_COMPLETO}(?!['’\\p{L}]|,? (?:who|whom|whose|as|while|and|with)\\b| \\p{Lu})`, 'gu'), '$1')
  .replace(/(?<!\p{L})\p{Lu}\p{L}+['’]s ((?:[a-z]+ )?(?:grave|tomb|headstone))\b/gu, '$1')
const SOZINHA = /(?<!\b(?:not|never|no longer) )\b(?:alone|by (?:her|him)self)\b/i
/** Os índices de quem está em cena: a ação e o nome que abre cada ficha, e a fala como hoje. Só quando a ação diz "alone" e mostra alguém, a fala não chama mais ninguém. Na dúvida, as duas. */
export function quemEstaEmCena2612(plano: string, fala: string, fichas: ReadonlyArray<{ completo: string; tokens: readonly string[] } | null>): number[] {
  const cena = semRetrato2612(soQuemAparece2612(plano))
  const citados = (texto: string) => fichas.flatMap((f, i) => (f && citaPeloNome2612(texto, f.completo, f.tokens) ? [i] : []))
  const naCena = SOZINHA.test(cena) ? citados(cena) : []
  return naCena.length > 0 ? naCena : citados(`${semRetrato2612(fala)} ${cena}`)
}
const PAPEL = /^(?:man|woman|boy|girl|baby|child|kid|teen|toddler|mother|mom|father|dad|son|daughter|sister|brother|grandm\p{L}+|grandf\p{L}+|grandpa|aunt|uncle|wife|husband|widow|bride|groom|friend|neighbou?r|stranger|traveler|traveller|diver|pilot|driver|nurse|doctor|surgeon|astronaut|firefighter|soldier|sailor|chef|cook|guard|keeper|fisherman|farmer|teacher|student|scientist|detective|captain|officer|engineer|worker|miner|builder|mechanic|painter|singer|dancer|musician|writer|reporter|photographer|king|queen|prince|princess|knight|warrior|wizard|witch|ghost|monster|robot|alien|dinosaur|dragon|cat|kitten|dog|puppy|rabbit|bunny|bear|fox|wolf|lion|tiger|elephant|monkey|horse|bird|owl|penguin|mouse|squirrel|turtle|frog|fish|shark|whale|octopus)$/iu
/** O texto cita esta pessoa? "a red rose" não é a Rose: nome próprio pede a maiúscula; papel ("the diver") e nome composto, não. */
export function citaPeloNome2612(texto: string, completo: string, tokens: readonly string[]): boolean {
  const re = (t: string, i = '') => new RegExp(`(?<![\\p{L}\\p{N}])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u' + i)
  return tokens.some((t) => (/^\p{Lu}/u.test(t) && !PAPEL.test(t) && !(t === completo && /\s/.test(t)) ? re(t).test(texto) || re(t.toUpperCase()).test(texto) : re(t, 'i').test(texto)))
}
