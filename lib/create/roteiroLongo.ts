// ROTEIRO-LONGO-2312 — o roteiro próprio que não cabe na duração escolhida, resolvido no clique, antes do plano de cenas.
// Puro: mede com a régua que a tela já usa (lib/contadorVoz) e recusa com a regra do servidor (recusaPorFalaMaior1112).
// Nunca reescreve: só escolhe uma duração maior que a tela oferece ou corta o texto da pessoa em duas partes.
import { falaNaReguaDaTela, narracaoDoContador, reguaDoServidorNaTela } from '@/lib/contadorVoz'
import { CAPACIDADE_NATURAL_DA_VOZ_1112, RECUSA_FALA_MAIOR_FATOR_1112, recusaPorFalaMaior1112 } from '@/lib/durationFollowsScript'
import { minCoverageFor } from '@/lib/narrationFit'
import type { NarrationLanguage } from '@/lib/textLanguage'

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
}
type Comum = { falaSegundos: number; pedida: number; segundos: number; creditos: number; /** Para encurtar à mão: quantas palavras cabem, e em qual duração. */ palavrasQueCabem: number; cabemEm: number }
export type LimiteDoRoteiro =
  | ({ tipo: 'sobe' } & Comum)
  | ({ tipo: 'divide'; parte1: string; parte2: string; falaDaParte2: number; segundosDaParte2: number; /** Por que a parte 1 tem este tamanho. null = nenhuma das duas frases seria verdade (ex.: o saldo não paga duração nenhuma). */ motivo: 'saldo' | 'maximo' | null } & Comum)

const ABREVIACAO = /(?:^|[\s(«“"'])(?:\p{Lu}|(?:\p{L}\.)+\p{L}|mrs?|ms|dr|drs|sra?|dra|st|jr|sr|prof|vs|no|nr|bzw|z\.\s?b|mt|gen|col|lt)\.$/iu
const FIM_DE_FRASE = /[.!?…؟۔]+["'”’»)\]]*(?=\s)|[。！？।]+["'”’»)\]]*/gu
const PAUSA = /[,;:،؛—–]+(?=\s)/gu

/** Os lugares onde o texto pode ser cortado, do melhor (fim de frase) ao último recurso (entre palavras). */
function niveisDeCorte(texto: string): number[][] {
  const dentro = new Uint8Array(texto.length + 1)
  for (const m of texto.matchAll(/\[[^\]]*\]/g)) dentro.fill(1, m.index! + 1, m.index! + m[0].length)
  const pontos = (re: RegExp) => [...texto.matchAll(re)].map(m => m.index! + m[0].length).filter(i => !dentro[i] && i < texto.length)
  const frases = pontos(FIM_DE_FRASE).filter(i => !ABREVIACAO.test(texto.slice(Math.max(0, i - 14), i)))
  return [frases, pontos(/\n+/g), pontos(PAUSA), pontos(/\s+/g)]
}

export function limiteDoRoteiro(p: PedidoDoRoteiro): LimiteDoRoteiro | null {
  const texto = (p.script ?? '').trim()
  const opcoes = [...new Set(p.opcoes)].filter(d => d > 0).sort((a, b) => a - b)
  if (!texto || !opcoes.length) return null
  const medir = (t: string, segundos: number) => falaNaReguaDaTela(t, reguaDoServidorNaTela({
    engine: p.engine, script: t, language: p.language, vertical: p.vertical ?? null, seconds: segundos }))
  const estimada = medir(texto, p.duration)
  if (!(estimada > 0)) return null
  const doServidor = Number(p.falaDoServidor)
  const correcao = doServidor > 0 ? doServidor / estimada : 1
  const falaEm = (t: string, segundos: number) => medir(t, segundos) * correcao
  const fala = estimada * correcao
  if (!recusaPorFalaMaior1112({ speechSeconds: fala, requestedSeconds: p.duration, duracoes: opcoes })) return null

  const enche = (s: number, d: number) => s >= d * minCoverageFor(d)
  const cabe = (s: number, d: number, fator: number) => s <= d * fator
  const paga = (d: number) => p.saldo === null || p.custo(d) <= p.saldo
  const palavras = narracaoDoContador(texto).words
  const palavrasEm = (d: number) => Math.max(1, Math.floor(palavras * d * CAPACIDADE_NATURAL_DA_VOZ_1112 / falaEm(texto, d) / 5) * 5)
  const comum = (d: number, cabemEm: number): Comum => ({ falaSegundos: Math.round(fala), pedida: p.duration, segundos: d, creditos: p.custo(d), palavrasQueCabem: palavrasEm(cabemEm), cabemEm })

  const maiores = opcoes.filter(d => d > p.duration && paga(d) && cabe(falaEm(texto, d), d, RECUSA_FALA_MAIOR_FATOR_1112))
  const sobe = maiores.find(d => enche(falaEm(texto, d), d) && cabe(falaEm(texto, d), d, CAPACIDADE_NATURAL_DA_VOZ_1112)) ??
    maiores.find(d => enche(falaEm(texto, d), d)) ?? maiores[0]
  if (sobe !== undefined) return { tipo: 'sobe', ...comum(sobe, p.duration) }

  const pagas = opcoes.filter(paga)
  const alvos = pagas.length ? [...pagas].reverse() : [opcoes.includes(p.duration) ? p.duration : opcoes[0]]
  const menorFilme = Math.min(...opcoes.map(d => d * minCoverageFor(d)))
  const niveis = niveisDeCorte(texto)
  for (const d of alvos) {
    const proporcao = d / falaEm(texto, d)
    for (const nivel of niveis) {
      const cortes = nivel.filter(i => i / texto.length < proporcao * 2).reverse().flatMap(i => {
        const parte1 = texto.slice(0, i).trimEnd(), parte2 = texto.slice(i).trimStart()
        if (!parte1 || !parte2) return []
        const s = falaEm(parte1, d)
        if (!enche(s, d) || !cabe(s, d, RECUSA_FALA_MAIOR_FATOR_1112)) return []
        // Um corte no meio de uma indicação de cena mudaria o que a voz lê. As duas partes têm de falar as mesmas palavras do todo.
        if (narracaoDoContador(parte1).words + narracaoDoContador(parte2).words !== palavras) return []
        return [{ parte1, parte2, natural: cabe(s, d, CAPACIDADE_NATURAL_DA_VOZ_1112), inteira: falaEm(parte2, opcoes[0]) >= menorFilme }]
      })
      const corte = cortes.find(c => c.natural && c.inteira) ?? cortes.find(c => c.inteira) ?? cortes.find(c => c.natural) ?? cortes[0]
      if (!corte) continue
      const fala2 = (x: number) => falaEm(corte.parte2, x)
      const segundosDaParte2 = opcoes.find(x => enche(fala2(x), x) && cabe(fala2(x), x, CAPACIDADE_NATURAL_DA_VOZ_1112)) ??
        opcoes.find(x => cabe(fala2(x), x, RECUSA_FALA_MAIOR_FATOR_1112)) ?? opcoes[opcoes.length - 1]
      return { tipo: 'divide', parte1: corte.parte1, parte2: corte.parte2, falaDaParte2: Math.round(fala2(segundosDaParte2)), segundosDaParte2,
        motivo: d === opcoes[opcoes.length - 1] ? 'maximo' : pagas.length && d === pagas[pagas.length - 1] ? 'saldo' : null, ...comum(d, d) }
    }
  }
  return null
}
