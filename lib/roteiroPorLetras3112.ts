import { maxPalavrasDoMultiBloco0912 } from '@/lib/cinematic/reguaMultiBloco0912'
import { narracaoPronta2812 } from '@/lib/narracaoPronta2812'

export function tetoDoEscritor3112(segundos: number, idioma: string, assunto: string, velocidade: number | null) {
  if (idioma !== 'en' || ![30, 35, 45, 60].includes(segundos) || narracaoPronta2812(assunto) ||
      /\b(?:read this|say exactly|exact words|word[ -]for[ -]word|exactly as written|verbatim|use my text|do not change a word|palavras exatas|palavra por palavra)\b/i.test(assunto.replace(/\s+/g, ' '))) return null
  return maxPalavrasDoMultiBloco0912({ segundos, palavrasPorSegundo: 16.8 * (velocidade ?? 1) })
}

export const contarLetras3112 = (fala: string) => Array.from(fala.normalize('NFC').replace(/\s+/g, ' ').trim()).length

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

const semChamada = (s: string) => s.replace(/(?:^|\n|(?<=[.!?])\s+)(?:CTA\s*:|(?:follow (?:us|me|for)|subscribe\b|like and (?:share|subscribe)|leave a comment\b))[^\n]*\s*$/i, '').trim()
const normalizar = (s: string) => semChamada(s.normalize('NFC')).replace(/[‘’‚‛‹›＇]/gu, "'")
  .replace(/[“”„‟«»「」『』＂〝〞〟❝❞]/gu, '"')
  .replace(/\bcannot\b|\bcan't\b/gi, 'can not').replace(/\bwon't\b/gi, 'will not')
  .replace(/n't\b/gi, ' not').replace(/\bit's\b/gi, 'it is')

function marcas(texto: string, nomes: Set<string>) {
  const normal = normalizar(texto)
  const itens = normal.matchAll(/"[^"]*"|(?<![\p{L}\p{N}])'(?:[^']|'(?=[\p{L}\p{N}]))+'(?![\p{L}\p{N}])|[\p{Sc}%‰％]|[+−-]?\d+(?:[.,:/-]\d+)*|[\p{L}\p{M}]+(?:'[\p{L}\p{M}]+)*/gu)
  const fatos: string[] = []
  for (const item of itens) {
    const t = item[0]
    if (/^one$/i.test(t) && /^ of the [a-z]+est\b/i.test(normal.slice(item.index! + t.length))) continue
    if (/[\p{Sc}\d%"‰％]|^'/u.test(t)) {
      fatos.push(t.startsWith("'") ? '"' + t.slice(1, -1) + '"' : t)
    } else if (protegidas.has(t.toLowerCase())) fatos.push(t.toLowerCase())
    else if (/^\p{Lu}/u.test(t) && !/^I(?:'|$)/.test(t)) {
      const inicial = /(?:^|[.!?…\n])\s*$/u.test(normal.slice(0, item.index))
      if (!inicial || nomes.has(t) || /\p{Lu}/u.test(t.slice(1))) fatos.push(t)
    }
  }
  return fatos
}

export function guardaFatos3112(antes: string, depois: string): boolean {
  // A posição do nome pode mudar. A capitalização do pedido não comprova um nome.
  const nomes = new Set<string>()
  for (const fala of [antes, depois]) {
    for (const frase of normalizar(fala).split(/(?<=[.!?…])\s+|\n+/u)) {
      for (const t of frase.match(/[\p{L}\p{M}]+(?:'[\p{L}\p{M}]+)*/gu)?.slice(1) ?? []) {
        if (/^\p{Lu}/u.test(t)) nomes.add(t)
      }
    }
  }
  return JSON.stringify(marcas(antes, nomes)) === JSON.stringify(marcas(depois, nomes))
}

export function mesmoPayoff3112(antes: string, depois: string): boolean {
  const fim = (s: string) => /^[ \t]*PAYOFF[ \t]*(?:\([^\r\n)]*\))?[ \t]*:[ \t]*(?:\[\s*Pexels\s*:[^\]]*\][ \t]*)?([\s\S]*)/im.exec(s)?.[1]
  const texto = (s: string) => normalizar(fim(s) ?? '').replace(/\s+/g, ' ').replace(/[.!?…,;:\s]+$/u, '').toLowerCase()
  const original = texto(antes)
  return !!original && original === texto(depois)
}
