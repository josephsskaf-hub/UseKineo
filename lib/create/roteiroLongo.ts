// ROTEIRO-LONGO-2312 — o roteiro próprio que não cabe na duração escolhida, resolvido no clique, antes do plano de cenas.
// Puro: mede com a régua que a tela já usa (lib/contadorVoz) e recusa com a regra do servidor (recusaPorFalaMaior1112).
// Nunca reescreve: só escolhe uma duração maior que a tela oferece ou corta o texto da pessoa em duas partes.
import { falaNaReguaDaTela, narracaoDoContador, reguaDoServidorNaTela } from '@/lib/contadorVoz'
import { CAPACIDADE_NATURAL_DA_VOZ_1112, DURATION_FOLLOWS_SCRIPT_CEILING_TOLERANCE, RECUSA_FALA_MAIOR_FATOR_1112, recusaPorFalaMaior1112 } from '@/lib/durationFollowsScript'
import { minCoverageFor } from '@/lib/narrationFit'
import { parseSpeed } from '@/lib/scriptParser'
import { letrasEnchem } from '@/lib/create/falaDoFilmeGratis'
import { falaLimpa2512, segundosDaVoz2512, vozCabeNo15, CABE_NO_15_S, RITMO_DO_15 } from '@/lib/create/vozDeVerdade2512'
import type { NarrationLanguage } from '@/lib/textLanguage'
import { ritmo2912, vozIngles2912 } from './ritmoNarracao2912'

export type PedidoDoRoteiro = {
  script: string
  engine: 'seedance' | 'hollywood'
  language: NarrationLanguage
  vertical?: string | null
  /** A duração pedida. */
  duration: number
  /** As durações que ESTA tela oferece (hoje, até 60 s). */
  opcoes: readonly number[]
  /** null = saldo ainda não lido. */
  saldo: number | null
  /** A função que cobra, em créditos. */
  custo: (segundos: number) => number
  /** A fala que o servidor mediu na recusa. Corrige a estimativa da tela. */
  falaDoServidor?: number | null
  narracaoPronta?: boolean
}
type Comum = { narracaoPronta?: boolean; falaSegundos: number; pedida: number; segundos: number; creditos: number; /** Para encurtar à mão: quantas palavras cabem, e em qual duração. */ palavrasQueCabem: number; cabemEm: number }
export type LimiteDoRoteiro =
  | ({ tipo: 'sobe' } & Comum)
  | ({ tipo: 'divide'; parte1: string; parte2: string; falaDaParte2: number; segundosDaParte2: number; /** Por que a parte 1 tem este tamanho. null = nenhuma das duas frases seria verdade (ex.: o saldo não paga duração nenhuma). */ motivo: 'saldo' | 'maximo' | null } & Comum)

const INICIAL = /(?:^|[\s(«“"'])\p{Lu}\.$/u
const ABREVIACAO = /(?:^|[\s(«“"'])(?:(?:\p{L}\.)+\p{L}|mrs?|ms|dr|drs|sra?|dra|st|jr|sr|prof|vs|no|nr|bzw|z\.\s?b|mt|gen|col|lt)\.$/iu
const FIM_DE_FRASE = /(?:\.(?=[\s"'”’»)\]」』】\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}])|[!?…؟۔。！？।॥])+["'”’»)\]」』】]*/gu
const PAUSA = /(?:[,:](?![\p{N}/])|[;،؛—–、，；：])+["'”’»)\]」』】]*/gu
// Uma conjunção abre a parte 2. "de", por exemplo, só é uma boa fronteira em húngaro.
const CONJUNCOES: Record<NarrationLanguage, string> = {
  en: 'and|but|or|so', pt: 'e|mas|ou', es: 'y|pero|o', hi: 'और|लेकिन|या', fr: 'et|mais|ou', de: 'und|aber|oder', it: 'e|ma|oppure',
  nl: 'en|maar|of', pl: 'i|ale|lub', tr: 've|ama|veya', ru: 'и|но|или', uk: 'і|але|або', ar: 'لكن|أو', ur: 'اور|لیکن|یا',
  id: 'dan|tapi|atau', vi: 'và|nhưng|hoặc', bn: 'এবং|কিন্তু|বা', zh: '但是|可是|然后', yue: '但係|然後', ja: 'しかし|そして|それから',
  ko: '그리고|하지만|또는', th: 'และ|แต่|หรือ', ro: 'și|dar|sau', el: 'και|αλλά|ή', cs: 'a|ale|nebo', fi: 'ja|mutta|tai', bg: 'и|но|или',
  da: 'og|men|eller', he: 'אבל|או', ms: 'dan|tetapi|atau', sk: 'a|ale|alebo', sv: 'och|men|eller', hr: 'i|ali|ili', hu: 'és|de|vagy',
  no: 'og|men|eller', sl: 'in|ampak|ali', ca: 'i|però|o', nn: 'og|men|eller', af: 'en|maar|of',
}
const SEM_ESPACO = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u
/** Entre palavras, nas escritas que não usam espaço. */
function entrePalavras(texto: string): number[] {
  if (!SEM_ESPACO.test(texto) || typeof Intl.Segmenter !== 'function') return []
  return [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(texto)].filter(s => s.isWordLike && s.index > 0).map(s => s.index)
}

/** Os lugares onde o texto pode ser cortado, do melhor (fim de frase) ao último recurso (entre palavras). */
function niveisDeCorte(texto: string, language: NarrationLanguage): number[][] {
  const dentro = new Uint8Array(texto.length + 1)
  for (const m of texto.matchAll(/\[[^\]]*\]/g)) dentro.fill(1, m.index! + 1, m.index! + m[0].length)
  const pontos = (re: RegExp) => [...texto.matchAll(re)].map(m => m.index! + m[0].length).filter(i => !dentro[i] && i < texto.length)
  const frases = pontos(FIM_DE_FRASE).filter(i => {
    const antes = texto.slice(Math.max(0, i - 14), i)
    return !ABREVIACAO.test(antes) && !INICIAL.test(antes)
  })
  const palavras = [...new Set([...pontos(/\s+/g), ...entrePalavras(texto).filter(i => !dentro[i])])].sort((a, b) => a - b)
  const conjuncao = new RegExp('^(?:' + CONJUNCOES[language] + ')' + (SEM_ESPACO.test(CONJUNCOES[language]) ? '' : '(?=\\s)'), 'iu')
  return [frases, pontos(PAUSA), pontos(/\n+/g), palavras.filter(i => conjuncao.test(texto.slice(i))), palavras]
}

export function limiteDoRoteiro(p: PedidoDoRoteiro): LimiteDoRoteiro | null {
  const texto = (p.script ?? '').trim()
  const opcoes = [...new Set(p.opcoes)].filter(d => d > 0).sort((a, b) => a - b)
  if (!texto || !opcoes.length) return null
  const medir = (t: string, segundos: number) => falaNaReguaDaTela(t, reguaDoServidorNaTela({
    engine: p.engine, script: t, language: p.language, vertical: p.vertical ?? null, seconds: segundos }))
  // VOZ-DE-VERDADE-2512 — a régua acima conta palavras e é a do servidor; a voz conta letras. O que a tela oferece tem de passar nas duas.
  const persona = (t: string, segundos: number) => p.vertical ? reguaDoServidorNaTela({ engine: p.engine, script: t, language: p.language, vertical: p.vertical, seconds: segundos }).persona?.defaultSpeed ?? null : null
  const vozCabe = (t: string, d: number, fator: number) => d === 15 && p.engine === 'seedance' ? vozCabeNo15(t, p.language, persona(t, d))
    : p.language === 'en' || (segundosDaVoz2512(t, p.language, 'devagar') ?? 0) <= d * fator
  const estimada = medir(texto, p.duration)
  if (!(estimada > 0)) return null
  const doServidor = Number(p.falaDoServidor)
  const correcao = doServidor > 0 ? doServidor / estimada : 1
  const pronta = p.narracaoPronta && p.engine === 'seedance' && p.language === 'en'
  const fator = pronta ? CAPACIDADE_NATURAL_DA_VOZ_1112 : RECUSA_FALA_MAIOR_FATOR_1112
  const falaEm = (t: string, segundos: number) => pronta && segundos > 15 ? vozIngles2912(t) : medir(t, segundos) * correcao
  const fala = estimada * correcao
  if (!recusaPorFalaMaior1112({ speechSeconds: fala, requestedSeconds: p.duration, duracoes: opcoes, fator })) return null

  const enche = (s: number, d: number, t: string) => s >= d * minCoverageFor(d) || (d === 15 && p.engine === 'seedance' && letrasEnchem(narracaoDoContador(t).narration, d * minCoverageFor(d) * Math.min(1, parseSpeed(t) ?? 1), p.language))
  const cabe = (s: number, d: number, fator: number, t: string) => s <= d * fator && vozCabe(t, d, fator)
  const paga = (d: number) => p.saldo === null || p.custo(d) <= p.saldo
  const palavras = narracaoDoContador(texto).words
  // As palavras que cabem saem da conta mais apertada das duas.
  const naVoz = (d: number) => p.language === 'en' && !(d === 15 && p.engine === 'seedance') ? 0 : (segundosDaVoz2512(texto, p.language, 'devagar', persona(texto, d)) ?? 0) * (d === 15 ? d * CAPACIDADE_NATURAL_DA_VOZ_1112 / (CABE_NO_15_S * RITMO_DO_15) : 1)
  const palavrasEm = (d: number) => { const n = palavras * d * CAPACIDADE_NATURAL_DA_VOZ_1112 / Math.max(falaEm(texto, d), naVoz(d)); return Math.max(1, Math.floor(n < 40 ? n : Math.floor(n / 5) * 5)) }
  const comum = (d: number, cabemEm: number): Comum => ({ falaSegundos: Math.round(fala), pedida: p.duration, segundos: d, creditos: p.custo(d), palavrasQueCabem: palavrasEm(cabemEm), cabemEm })

  const maiores = opcoes.filter(d => d > p.duration && paga(d) && cabe(falaEm(texto, d), d, RECUSA_FALA_MAIOR_FATOR_1112, texto))
  const sobe = maiores.find(d => enche(falaEm(texto, d), d, texto) && cabe(falaEm(texto, d), d, CAPACIDADE_NATURAL_DA_VOZ_1112, texto)) ??
    maiores.find(d => enche(falaEm(texto, d), d, texto)) ?? maiores[0]
  if (sobe !== undefined) return { tipo: 'sobe', ...comum(sobe, p.duration) }

  const pagas = opcoes.filter(paga)
  const alvos = pagas.length ? [...pagas].reverse() : [opcoes.includes(p.duration) ? p.duration : opcoes[0]]
  const menorFilme = Math.min(...opcoes.map(d => d * minCoverageFor(d)))
  const niveis = niveisDeCorte(texto, p.language), ritmo = parseSpeed(texto)
  // Antes de preencher o maior filme até a última palavra, tente duas partes inteiras no passo 1.
  if (pronta) {
    const pares = niveis[0].flatMap(i => {
      const parte1 = texto.slice(0, i).trimEnd(), parte2 = texto.slice(i).trimStart()
      const a = vozIngles2912(parte1), b = vozIngles2912(parte2)
      const d = alvos.find(x => x > 15 && ritmo2912(a, x)?.speed === 1)
      const outra = opcoes.find(x => x > 15 && ritmo2912(b, x)?.speed === 1)
      return d && outra ? [{ parte1, parte2, d, outra, b, ajuste: Math.max(1, a / d, b / outra) }] : []
    }).sort((x, y) => x.ajuste - y.ajuste || Math.abs(x.d - x.outra) - Math.abs(y.d - y.outra))
    if (pares.length) {
      const { parte1, parte2, d, outra, b } = pares[0]
      return { tipo: 'divide', narracaoPronta: true, parte1, parte2, falaDaParte2: Math.round(b), segundosDaParte2: outra,
        motivo: d === opcoes[opcoes.length - 1] ? 'maximo' : null, ...comum(d, d) }
    }
  }
  // Só usar a folga de 1,15x no passo normal. A estimativa da voz já inclui a velocidade escrita.
  const forte = pronta ? fator : DURATION_FOLLOWS_SCRIPT_CEILING_TOLERANCE
  const fraseCabe = (s: number, d: number, t: string) => cabe(s, d, forte, t) ||
    (d === 15 && p.engine === 'seedance' && s <= d * forte && (ritmo ?? 1) === 1 &&
      (segundosDaVoz2512(t, p.language, 'devagar', persona(t, d)) ?? Infinity) <= Math.floor(CABE_NO_15_S * forte * 10) / 10)
  // Letra por letra, sem espaço: a mesma conta serve ao japonês, que não separa as palavras.
  const soLetras = (t: string) => falaLimpa2512(t).replace(/\s/g, '').length, falado = soLetras(texto)
  for (const d of alvos) {
    const proporcao = d / falaEm(texto, d)
    // Frase inteira, pausa, linha, conjunção ou palavra. Todo corte tem de atingir o mínimo da rota.
    for (const [ordem, nivel] of niveis.entries()) {
      // Uma indicação de cena extensa antes da fala pode deslocar até o primeiro sinal para fora da estimativa.
      const cortes = nivel.filter((i, j) => (ordem < 2 && j === 0) || i / texto.length < proporcao * 2).reverse().flatMap(i => {
        const parte1 = texto.slice(0, i).trimEnd(), resto = texto.slice(i).trimStart()
        // Corte no meio de uma linha com rótulo ("Narration: …"): sem repetir o rótulo, a parte 2 deixaria de falar o resto da linha.
        const daFala = soLetras(parte1) + soLetras(resto) === falado ? resto : (/(?:^|\n)[ \t]*(\p{L}[\p{L} ]{1,24}:)[^\n]*$/u.exec(parte1)?.[1] ?? '') + ' ' + resto
        // O ritmo que a pessoa escreveu vale para o texto inteiro: a parte 2 é medida e reaberta com ele.
        const parte2 = ritmo !== null && parseSpeed(daFala) === null ? `Speed: ${ritmo}\n${daFala}` : daFala
        if (!parte1 || !parte2) return []
        const s = falaEm(parte1, d)
        if (!s || !enche(s, d, parte1) || (ordem < 2 && (!soLetras(parte1) || !soLetras(parte2)))) return []
        if (ordem === 0 ? !fraseCabe(s, d, parte1) : !cabe(s, d, fator, parte1)) return []
        // Um corte no meio de uma indicação de cena mudaria o que a voz lê. As duas partes têm de falar as mesmas palavras do todo.
        if (soLetras(parte1) + soLetras(parte2) !== falado) return []
        return [{ parte1, parte2, natural: cabe(s, d, CAPACIDADE_NATURAL_DA_VOZ_1112, parte1), inteira: falaEm(parte2, opcoes[0]) >= menorFilme }]
      })
      const corte = cortes.find(c => c.natural && c.inteira) ?? (ordem === 0 ? cortes.find(c => c.natural) : null) ??
        cortes.find(c => c.inteira) ?? cortes.find(c => c.natural) ?? cortes[0]
      if (!corte) continue
      const fala2 = (x: number) => falaEm(corte.parte2, x)
      const segundosDaParte2 = opcoes.find(x => enche(fala2(x), x, corte.parte2) && cabe(fala2(x), x, CAPACIDADE_NATURAL_DA_VOZ_1112, corte.parte2)) ??
        opcoes.find(x => cabe(fala2(x), x, RECUSA_FALA_MAIOR_FATOR_1112, corte.parte2)) ?? opcoes[opcoes.length - 1]
      return { tipo: 'divide', parte1: corte.parte1, parte2: corte.parte2, falaDaParte2: Math.round(fala2(segundosDaParte2)), segundosDaParte2,
        motivo: d === opcoes[opcoes.length - 1] ? 'maximo' : pagas.length && d === pagas[pagas.length - 1] ? 'saldo' : null, ...comum(d, d) }
    }
  }
  return null
}
