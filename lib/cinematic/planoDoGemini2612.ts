// KINEO-PLANO-DO-GEMINI-2612 — o filme em blocos vai ao Gemini, mas cada plano nascia do texto curto do Kling 4: 410 letras de núcleo e 512 de teto.
// "picks up a green glass bottle" saía "picks up"; "stained with wet black ink" saía "stained". O Gemini recebe um texto por bloco e aceita 20 mil letras.
// Aqui ficam os números dele. A função que encurta é a mesma: sem estes números, o Kling 4 sai letra por letra como sempre.
// Ordem do plano do Gemini: meio, época e lugar; a ação inteira; a ficha; as proteções.
// Módulo puro, sem import: os montadores leem daqui.
export type ModoPlanoDoGemini2612 = 'off' | 'public'
/** 'off' = o plano do Gemini volta a ser o do Kling 4, byte a byte. */
export const PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'public'
export const PLANO_DO_GEMINI_2612_VERSAO = 'plano_do_gemini_2612_v3'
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
const COISA_DELA = String.raw`(?:photo(?:graph)?s?|pictures?|portraits?|paintings?|drawings?|sketch(?:es)?|posters?|images?|statues?|busts?|dolls?|figurines?|letters?|notes?|postcards?|messages?|telegrams?|diar(?:y|ies)|journals?|books?|names?|graves?|tombs?|gravestones?|headstones?|voices?|memor(?:y|ies)|dreams?|visions?|silhouettes? drawn|initials|signatures?|lockets?|gifts?|belongings)`
const NOME_COMPLETO = String.raw`(?:the |her |his |their )?(?:(?:late|dear|old|young|little|lost|missing|friend|sister|brother|mother|father|daughter|son|husband|wife|Mr|Mrs|Ms|Dr|Aunt|Uncle)\.? )*\p{Lu}[\p{L}'-]+(?: \p{Lu}[\p{L}'-]+){0,2}`
/** O retrato, a carta e a lembrança de alguém não põem a pessoa em cena: sai o nome, fica a coisa. Vale na ação e na fala. */
const LEMBRANCA = [
  new RegExp(`\\b(${COISA_DELA}(?: [a-z]+){0,3}?) (?:of|from|about|showing|addressed to|signed by) ${NOME_COMPLETO}(?:(?:,| and|, and) ${NOME_COMPLETO})*`, 'gu'),
  new RegExp(`(?<![\\p{L}])\\p{Lu}[\\p{L}-]+(?: \\p{Lu}[\\p{L}-]+)?['’]s? ((?:[a-z]+ ){0,2}${COISA_DELA})\\b`, 'gu'),
  new RegExp(`\\b(remember(?:s|ed|ing)?|miss(?:es|ed|ing)?|mourn(?:s|ed|ing)?|(?:think|thinks|thinking|thought|dream|dreams|dreaming|dreamed) (?:of|about)|(?:writes?|writing|wrote) to|(?:wait|waits|waiting|waited|look|looks|looking|looked|search|searches|searching|searched|long|longs|longing) for|without) ${NOME_COMPLETO}`, 'gu'),
]
export const semLembranca2612 = (texto: string): string => LEMBRANCA.reduce((t, re) => t.replace(re, '$1'), String(texto ?? ''))
const SOZINHA = /\b(?:alone|all by (?:her|him|it)self|by (?:her|him)self|no one else|nobody else|only person)\b(?! together)/i
/** Os índices de quem está em cena, na ordem das fichas: a ação e o nome que abre cada ficha; a fala, quando a ação não diz que a pessoa está só. */
export function quemEstaEmCena2612(plano: string, fala: string, fichas: ReadonlyArray<{ completo: string; tokens: readonly string[] } | null>): number[] {
  const cena = semLembranca2612(soQuemAparece2612(plano)), so = SOZINHA.test(cena)
  const texto = so ? cena : `${semLembranca2612(fala)} ${cena}`
  const citados = fichas.flatMap((f, i) => (f && citaPeloNome2612(texto, f.completo, f.tokens) ? [i] : []))
  // sozinha é uma pessoa só: a primeira da ação. "Ida and Rose are alone" continua sendo as duas.
  if (!so || citados.length < 2 || /\b(?:are|were) (?:all )?alone\b|\bVisible(?:, seen from behind)?: [^.]*; /.test(cena)) return citados
  const onde = (i: number) => Math.min(...fichas[i]!.tokens.map((t) => cena.toLowerCase().indexOf(t.toLowerCase())).filter((n) => n >= 0), Infinity)
  return [citados.reduce((a, b) => (onde(b) < onde(a) ? b : a))]
}
const PAPEL = /^(?:man|woman|boy|girl|baby|child|kid|teen|toddler|mother|mom|father|dad|son|daughter|sister|brother|grandm\p{L}+|grandf\p{L}+|grandpa|aunt|uncle|wife|husband|widow|bride|groom|friend|neighbou?r|stranger|traveler|traveller|diver|pilot|driver|nurse|doctor|surgeon|astronaut|firefighter|soldier|sailor|chef|cook|guard|keeper|fisherman|farmer|teacher|student|scientist|detective|captain|officer|engineer|worker|miner|builder|mechanic|painter|singer|dancer|musician|writer|reporter|photographer|king|queen|prince|princess|knight|warrior|wizard|witch|ghost|monster|robot|alien|dinosaur|dragon|cat|kitten|dog|puppy|rabbit|bunny|bear|fox|wolf|lion|tiger|elephant|monkey|horse|bird|owl|penguin|mouse|squirrel|turtle|frog|fish|shark|whale|octopus)$/iu
/** O texto cita esta pessoa? "a red rose" não é a Rose: nome próprio pede a maiúscula; papel ("the diver") e nome composto, não. */
export function citaPeloNome2612(texto: string, completo: string, tokens: readonly string[]): boolean {
  const re = (t: string, i = '') => new RegExp(`(?<![\\p{L}\\p{N}])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u' + i)
  return tokens.some((t) => (/^\p{Lu}/u.test(t) && !PAPEL.test(t) && !(t === completo && /\s/.test(t)) ? re(t).test(texto) || re(t.toUpperCase()).test(texto) : re(t, 'i').test(texto)))
}
