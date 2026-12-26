// KINEO-PLANO-DO-GEMINI-2612 — o filme em blocos vai ao Gemini, mas cada plano nascia do texto curto do Kling 4: 410 letras de núcleo e 512 de teto.
// "picks up a green glass bottle" saía "picks up"; "stained with wet black ink" saía "stained". O Gemini recebe um texto por bloco e aceita 20 mil letras.
// Aqui ficam os números dele. A função que encurta é a mesma: sem estes números, o Kling 4 sai letra por letra como sempre.
// Ordem do plano do Gemini: meio, época e lugar; a ação inteira; a ficha; as proteções.
// Módulo puro, sem import: os montadores leem daqui.
export type ModoPlanoDoGemini2612 = 'off' | 'public'
/** 'off' = o plano do Gemini volta a ser o do Kling 4, byte a byte. */
export const PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'public'
export const PLANO_DO_GEMINI_2612_VERSAO = 'plano_do_gemini_2612_v2'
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
/** O texto em que se procura quem está em cena: a ação, os nomes da ficha e a fala. Plano que mostra a pessoa sozinha não chama ninguém pela fala. */
export function textoDeQuemEstaEmCena2612(plano: string, fala: string): string {
  const cena = soQuemAparece2612(plano)
  return /\b(?:alone|all by (?:her|him|it)self|by (?:her|him)self|no one else|nobody else|only person)\b/i.test(cena) ? cena : `${fala} ${cena}`
}
const PAPEL = /^(?:man|woman|boy|girl|baby|child|kid|teen|toddler|mother|mom|father|dad|son|daughter|sister|brother|grandm\p{L}+|grandf\p{L}+|grandpa|aunt|uncle|wife|husband|widow|bride|groom|friend|neighbou?r|stranger|traveler|traveller|diver|pilot|driver|nurse|doctor|surgeon|astronaut|firefighter|soldier|sailor|chef|cook|guard|keeper|fisherman|farmer|teacher|student|scientist|detective|captain|officer|engineer|worker|miner|builder|mechanic|painter|singer|dancer|musician|writer|reporter|photographer|king|queen|prince|princess|knight|warrior|wizard|witch|ghost|monster|robot|alien|dinosaur|dragon|cat|kitten|dog|puppy|rabbit|bunny|bear|fox|wolf|lion|tiger|elephant|monkey|horse|bird|owl|penguin|mouse|squirrel|turtle|frog|fish|shark|whale|octopus)$/iu
/** O texto cita esta pessoa? "a red rose" não é a Rose: nome próprio pede a maiúscula; papel ("the diver") e nome composto, não. */
export function citaPeloNome2612(texto: string, completo: string, tokens: readonly string[]): boolean {
  const re = (t: string, i = '') => new RegExp(`(?<![\\p{L}\\p{N}])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u' + i)
  return tokens.some((t) => (/^\p{Lu}/u.test(t) && !PAPEL.test(t) && !(t === completo && /\s/.test(t)) ? re(t).test(texto) || re(t.toUpperCase()).test(texto) : re(t, 'i').test(texto)))
}
