import { faixaDoRoteiroEmBlocos0912, reguaDoMultiBloco0912, maxPalavrasDoMultiBloco0912 } from '@/lib/cinematic/reguaMultiBloco0912'

type Modo = 'off' | 'internal' | 'public'
export const ROTEIRO_POR_LETRAS_3112: Modo = 'public'

export function reguaPorLetras3112(p: {
  segundos: number; emBlocos: boolean; nosso: boolean; casa: boolean; language: string
  speed?: number | null; modo?: Modo
}) {
  const modo = p.modo ?? ROTEIRO_POR_LETRAS_3112
  if (!p.nosso || !p.emBlocos || p.segundos <= 15 || p.language !== 'en' ||
      !(modo === 'public' || (modo === 'internal' && p.casa))) return null
  const velocidade = typeof p.speed === 'number' && Number.isFinite(p.speed) && p.speed > 0
    ? Math.min(2, Math.max(0.5, p.speed)) : 1
  const taxa = 16.8 * velocidade
  const segundos = p.segundos
  const palavrasPorSegundo = reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', language: p.language, speed: velocidade })
  const faixa = faixaDoRoteiroEmBlocos0912({ segundos, palavrasPorSegundo })
  // A mesma imagem útil menos 0,5 s, com a taxa em caracteres em vez de palavras.
  const teto = maxPalavrasDoMultiBloco0912({ segundos, palavrasPorSegundo: taxa })
  if (!faixa || teto == null || !palavrasPorSegundo) return null
  // Recebe só a fala do parser ou a que vai à voz. Espaço entre cenas conta uma vez.
  const contar = (fala: string) => Array.from(fala.normalize('NFC').replace(/\s+/g, ' ').trim()).length
  const medir = (fala: string, palavras: number, pps: number) => {
    const porPalavras = palavras / pps
    const porLetras = contar(fala) / taxa
    const decimo = (n: number) => Math.round(n * 10) / 10
    return { segundos: Math.max(porPalavras, porLetras),
      speech_seconds_by: { words: decimo(porPalavras), letters: decimo(porLetras) } }
  }
  const cabe = (fala: string, palavras: number) =>
    palavras >= faixa.min && palavras <= faixa.max && contar(fala) <= teto
  return { teto, faixa, palavrasPorSegundo, contar, medir, cabe }
}

export type ReguaPorLetras3112 = NonNullable<ReturnType<typeof reguaPorLetras3112>>

// A fala já vem sem rubricas. Aspas de citação são equivalentes, apóstrofos
// internos continuam dentro da palavra. A ordem e a multiplicidade importam.
const protegidas = new Set((
  'no not never without nobody none nothing neither nor nowhere cannot ' +
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen ' +
  'twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion trillion quadrillion ' +
  'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth ' +
  'twentieth thirtieth fortieth fiftieth sixtieth seventieth eightieth ninetieth hundredth thousandth millionth billionth ' +
  'half quarter dozen percent percentage per cent cents dollar dollars pound pounds euro euros yen yuan rupee rupees peso pesos reais'
).split(' '))

function marcas(texto: string) {
  const normal = texto.normalize('NFC').replace(/[‘’‚‛‹›＇]/gu, "'")
    .replace(/[“”„‟«»「」『』＂〝〞〟❝❞]/gu, '"')
  const itens = normal.match(/"[^"]*"|(?<![\p{L}\p{N}])'(?:[^']|'(?=[\p{L}\p{N}]))+'(?![\p{L}\p{N}])|[\p{Sc}%‰％]|[+−-]?\d+(?:[.,:/-]\d+)*|[\p{L}\p{M}]+(?:'[\p{L}\p{M}]+)*/gu) ?? []
  return itens.filter(t => /[\p{Lu}\p{Sc}\d%"‰％]|^'|n't$/u.test(t) || protegidas.has(t.toLowerCase()))
    .map(t => t.startsWith("'") ? '"' + t.slice(1, -1) + '"' : t)
}

export function guardaFatos3112(antes: string, depois: string): boolean {
  return JSON.stringify(marcas(antes)) === JSON.stringify(marcas(depois))
}

// Compare o trecho completo antes de normalizar a fala, inclusive linhas e pontuação.
export function mesmoPayoff3112(antes: string, depois: string): boolean {
  const fim = (s: string) => /^[ \t]*PAYOFF[ \t]*(?:\([^\r\n)]*\))?[ \t]*:[ \t]*(?:\[\s*Pexels\s*:[^\]]*\][ \t]*)?([\s\S]*)/im.exec(s)?.[1]
  const original = fim(antes)
  return !!original && original === fim(depois)
}
