import { STANDARD_DURATIONS } from '@/lib/standardDurations'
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
  const pisoLetras = Math.min(teto, Math.ceil(segundos * taxa * 0.95 - 1e-9))
  // Com a densidade desta fala, quantas palavras completam 95% do filme?
  const piso = (fala: string, palavras: number) => {
    const n = contar(fala)
    if (!n || !palavras) return faixa.min
    const porLetras = Math.ceil(palavras * pisoLetras / n)
    return n < pisoLetras ? porLetras : Math.min(faixa.min, porLetras)
  }
  const medir = (fala: string, palavras: number, pps: number) => {
    const porPalavras = palavras / pps
    const porLetras = contar(fala) / taxa
    const decimo = (n: number) => Math.round(n * 10) / 10
    return { segundos: Math.max(porPalavras, porLetras),
      speech_seconds_by: { words: decimo(porPalavras), letters: decimo(porLetras) } }
  }
  const cabe = (fala: string, palavras: number) =>
    contar(fala) >= pisoLetras && palavras >= piso(fala, palavras) && palavras <= faixa.max && contar(fala) <= teto
  const sugestao = (fala: string, palavras: number) => {
    const { segundos: voz } = medir(fala, palavras, palavrasPorSegundo)
    const duracao = STANDARD_DURATIONS.find(d => d > segundos && voz <= d &&
      contar(fala) <= (maxPalavrasDoMultiBloco0912({ segundos: d, palavrasPorSegundo: taxa }) ?? 0) &&
      palavras <= (maxPalavrasDoMultiBloco0912({ segundos: d, palavrasPorSegundo }) ?? 0))
    return { segundos: voz, speechSeconds: Math.round(voz * 10) / 10, suggestedDuration: duracao ?? null }
  }
  return { teto, faixa, pisoLetras, piso, palavrasPorSegundo, contar, medir, cabe, sugestao }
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

const semChamada = (s: string) => s.replace(/(?:^|\n|(?<=[.!?])\s+)(?:CTA\s*:|(?:follow (?:us|me|for)|subscribe\b|like and (?:share|subscribe)|leave a comment\b))[^\n]*\s*$/i, '').trim()
const normalizar = (s: string) => semChamada(s.normalize('NFC')).replace(/[‘’‚‛‹›＇]/gu, "'")
  .replace(/[“”„‟«»「」『』＂〝〞〟❝❞]/gu, '"')
  .replace(/\bcannot\b|\bcan't\b/gi, 'can not').replace(/\bwon't\b/gi, 'will not')
  .replace(/n't\b/gi, ' not').replace(/\bit's\b/gi, 'it is')

function marcas(texto: string, assunto: string) {
  const normal = normalizar(texto)
  const itens = normal.matchAll(/"[^"]*"|(?<![\p{L}\p{N}])'(?:[^']|'(?=[\p{L}\p{N}]))+'(?![\p{L}\p{N}])|[\p{Sc}%‰％]|[+−-]?\d+(?:[.,:/-]\d+)*|[\p{L}\p{M}]+(?:'[\p{L}\p{M}]+)*/gu)
  const fatos: string[] = []
  const nomes = new Set(assunto.match(/\p{Lu}[\p{L}\p{M}]+/gu))
  for (const item of itens) {
    const t = item[0]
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

export function guardaFatos3112(antes: string, depois: string, assunto = ''): boolean {
  return JSON.stringify(marcas(antes, assunto)) === JSON.stringify(marcas(depois, assunto))
}

export function mesmoPayoff3112(antes: string, depois: string): boolean {
  const fim = (s: string) => /^[ \t]*PAYOFF[ \t]*(?:\([^\r\n)]*\))?[ \t]*:[ \t]*(?:\[\s*Pexels\s*:[^\]]*\][ \t]*)?([\s\S]*)/im.exec(s)?.[1]
  const texto = (s: string) => normalizar(fim(s) ?? '').replace(/\s+/g, ' ').replace(/[.!?…,;:\s]+$/u, '').toLowerCase()
  const original = texto(antes)
  return !!original && original === texto(depois)
}
