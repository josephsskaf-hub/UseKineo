import { standardFilm15Offer } from '@/lib/cinematic/standardFilmOffer0212'
import { buyerBatch2Review } from './buyerQuestions2111'
// KINEO-PAGINAS-CITADAS-0511 [fundador 05/11, "2 sim": atualizar as páginas mais citadas pelo ChatGPT com conteúdo novo de verdade e medir 7 dias]
// O que mudou desde 23/10 e ainda não estava nas 6 páginas da camada KINEO-TRAFEGO-2310: os três planos de 04/11 (US$ 9 / 19 / 59, com 40 / 85 / 280
// créditos) e o que os créditos de um mês cobrem em filme de 15, 35 e 60 s. Nenhum número é escrito à mão: tudo sai da tabela que cobra
// (lib/checkoutPricing.ts) e da régua de créditos (lib/credits/engineCost.ts). Não muda preço, checkout nem motor.
// A data só anda quando o conteúdo anda: a mesma constante assina a linha "Updated" das páginas e o <lastmod> do mapa do site, e o cron de
// IndexNow avisa o Bing na primeira hora depois do deploy. Guardião: scripts/test-paginas-citadas-0511.mjs.
import { buyerReviewDate2011 } from './buyerAnswers2011'
import { STANDARD_PLAN_LABEL as STANDARD_FILM_NAME, CITACOES_ROTINA_DATE, CITACOES_ROTINA_PATHS } from './citacoesRotina1711'
import { ANNUAL_DISCOUNT_PERCENT, TIER_PRICES } from '@/lib/checkoutPricing'
import { REGRA_DA_VITRINE, dataDoPreco, dataPorExtenso } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { creditosDosPlanos, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-VITRINE-2612
import { H3_TURBO_PUBLIC } from '@/lib/engineLaunch'
import { H3_TURBO_PAGE_UPDATED } from '@/lib/growth/h3TurboPage'
import { H3_TURBO_LOCALIZED, H3_TURBO_LOCALIZED_UPDATED } from '@/lib/growth/h3TurboLocalized'

export const PAGINAS_CITADAS_0511_ATUALIZADO = '2026-11-05'
export const PAGINAS_CITADAS_0511_LASTMOD = `${PAGINAS_CITADAS_0511_ATUALIZADO}T12:00:00.000Z`
/** As 6 páginas que montam o bloco citável (as mesmas de docs/trafego-2310/render-pages.cjs). */
export const PAGINAS_CITADAS_0511_PATHS: readonly string[] = [
  '/', '/ai-video-generator/seedance', '/text-to-video-shorts', '/free-ai-shorts/horror', '/ai-video-generator/for/urdu', '/gerador-de-shorts-gratis',
]

const PLANOS = [['starter', 'Starter'], ['basic', 'Creator'], ['pro', 'Studio']] as const
const DURACOES = [15, 35, 60] as const
const creditos = (segundos: number, regra: RegraDoCredito = REGRA_DA_VITRINE) => creditCostForDuration('cinematic_ai', true, segundos, regra)
const inteiroOuCentavos = (valor: number) => (Number.isInteger(valor) ? String(valor) : valor.toFixed(2))

export type PlanoPorFilme = { plano: string; precoUsd: number; creditos: number; filmes: readonly number[]; filme60Usd: number }

/** Uma linha por plano: preço, créditos, quantos filmes cada duração cabe no saldo de um mês, e o custo de um filme de 60 s nesse plano. `regra` = a de quem lê (ausente = a de quem chega agora). */
export function planosPorFilme0511(regra: RegraDoCredito = REGRA_DA_VITRINE): PlanoPorFilme[] {
  return PLANOS.map(([tier, nome]) => {
    const precoUsd = TIER_PRICES[tier].usd / 100
    const saldo = creditosDosPlanos(regra)[tier]
    return { plano: nome, precoUsd, creditos: saldo, filmes: DURACOES.map((s) => Math.floor(saldo / creditos(s, regra))), filme60Usd: Math.round((creditos(60, regra) * precoUsd / saldo) * 100) / 100 }
  })
}

export type PlanosPorFilmeTexto = { heading: string; caption: string; labels: readonly string[]; rows: string[][]; nota: string; atualizadoEm: string; termos: string }

export function planosPorFilmeTexto0511(pt: boolean, reviewed = false, regra: RegraDoCredito = REGRA_DA_VITRINE): PlanosPorFilmeTexto {
  const ou = pt ? 'ou' : 'or'
  const rows = planosPorFilme0511(regra).map((p) => [
    p.plano,
    pt ? `US$ ${inteiroOuCentavos(p.precoUsd).replace('.', ',')}` : `US$${inteiroOuCentavos(p.precoUsd)}`,
    String(p.creditos),
    p.filmes.map((n, i) => `${n} × ${DURACOES[i]} s`).join(`, ${ou} `),
    pt ? `Cerca de US$ ${p.filme60Usd.toFixed(2).replace('.', ',')}` : `About US$${p.filme60Usd.toFixed(2)}`,
  ])
  const [c15, c35, c60, c90] = [15, 35, 60, 90].map((s) => creditos(s, regra))
  const offer = standardFilm15Offer(15, '9:16', undefined, pt ? 'pt' : 'en')
  const dia = dataDoPreco(reviewed ? CITACOES_ROTINA_DATE : PAGINAS_CITADAS_0511_ATUALIZADO, regra) // KINEO-CREDITO-VITRINE-2612 — com os números novos, o dia em que eles passam a valer
  return pt ? {
    heading: 'Planos e custo por filme',
    caption: offer ? 'O que os créditos de um mês cobrem em filmes padrão. Os valores vêm da tabela de cobrança.' : `O que os créditos de um mês cobrem no ${STANDARD_FILM_NAME}. Os valores vêm da tabela de cobrança.`,
    labels: ['Plano', 'Preço por mês', 'Créditos por mês', 'Filmes que esses créditos cobrem', 'Quanto sai um filme de 60 s'],
    rows,
    nota: `${offer ? `No plano pago, um filme padrão vertical (9:16) de 15 segundos sem foto de estrela usa ${offer}. O formato horizontal (16:9) de 15 segundos e as durações maiores desta tabela usam ${STANDARD_FILM_NAME}. Um filme padrão usa` : `Um filme ${STANDARD_FILM_NAME} usa`} ${c15} créditos em 15 segundos, ${c35} em 35, ${c60} em 60 e ${c90} em 90. No plano anual, o preço mensal cai ${ANNUAL_DISCOUNT_PERCENT}%. Os valores em US$ são a referência; no Brasil, o checkout cobra em reais. O custo em créditos aparece antes de gerar.`,
    atualizadoEm: dataPorExtenso(dia, 'pt-BR'),
    termos: 'Preços e condições atuais do teste',
  } : {
    heading: 'Plans and cost per film',
    caption: offer ? 'What one month of credits covers in standard films. Amounts come from the billing table.' : `What one month of credits covers on ${STANDARD_FILM_NAME}. Amounts come from the billing table.`,
    labels: ['Plan', 'Price per month', 'Credits per month', 'Films those credits cover', 'What a 60 s film costs'],
    rows,
    nota: `${offer ? `A paid 15-second vertical (9:16) standard film without a star photo uses ${offer}. The 15-second landscape (16:9) format and the longer lengths in this table use ${STANDARD_FILM_NAME}. A standard film uses` : `A ${STANDARD_FILM_NAME} film uses`} ${c15} credits at 15 seconds, ${c35} at 35, ${c60} at 60 and ${c90} at 90. Annual billing takes ${ANNUAL_DISCOUNT_PERCENT}% off the monthly price. USD is the reference price; customers in Brazil pay in reais at checkout. The credit cost is shown before you generate.`,
    atualizadoEm: dataPorExtenso(dia),
    termos: 'Current prices and trial terms',
  }
}

/** Carimba as páginas revistas, preservando datas posteriores à revisão correspondente. */
export function carimbaPaginasCitadas0511<T extends { url: string; lastModified?: string | Date }>(entries: readonly T[]): T[] {
  const alvo = new Set(PAGINAS_CITADAS_0511_PATHS)
  return entries.map((entry) => {
    const path = new URL(entry.url).pathname
    const localizedH3 = H3_TURBO_PUBLIC && Object.keys(H3_TURBO_LOCALIZED).some(lang => path === `/ai-video-generator/seedance/${lang}`)
    const buyerDate = buyerReviewDate2011(path)
    const batchDate = buyerBatch2Review(path)
    if (!alvo.has(path) && !localizedH3 && !buyerDate && !batchDate) return entry
    const lastModified = localizedH3 ? `${H3_TURBO_LOCALIZED_UPDATED}T12:00:00.000Z`
      : H3_TURBO_PUBLIC && path === '/ai-video-generator/seedance'
      ? `${H3_TURBO_PAGE_UPDATED}T12:00:00.000Z`
      : PAGINAS_CITADAS_0511_LASTMOD
    const reviewed = CITACOES_ROTINA_PATHS.includes(path) ? `${CITACOES_ROTINA_DATE}T12:00:00.000Z` : lastModified
    const atual = entry.lastModified ? new Date(entry.lastModified).getTime() : 0
    // A review day alone cannot advance an existing timestamp on that day to noon.
    const buyerStamp = buyerDate && Date.parse(buyerDate) > atual ? Date.parse(`${buyerDate}T12:00:00.000Z`) : 0
    const carimbo = Math.max(Date.parse(lastModified), Date.parse(reviewed), buyerStamp, batchDate ? Date.parse(`${batchDate}T12:00:00.000Z`) : 0)
    return atual >= carimbo ? entry : { ...entry, lastModified: new Date(carimbo).toISOString() }
  })
}
