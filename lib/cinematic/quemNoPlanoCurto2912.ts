// QUEM-NO-PLANO-CURTO-2912 — cada plano curto leva só a ficha de quem está na imagem ou na frase dele.
//
// O defeito: o servidor junta partes do roteiro em cenas e abre cada cena em planos curtos (planoPorParte2412). A ficha era decidida por cena, e cada plano curto herdava a de todos: na cena em que o
// suspeito olha as mãos e, na parte seguinte, uma investigadora examina a caminhonete, o plano dela ia ao motor com a ficha dele.
// Aqui ficam as peças do caminho: a lista dos planos curtos para a leitura do filme, a leitura da cena (é a do primeiro plano dela, o que a foto da cena mostra) e o texto do plano sem quem não está nele.
// Quem decide é foraDosCurtos2912 (fichaSoOndeCita3011), ao lado da regra da cena. Vale só no modo 'vale' de QUEM_APARECE_2812; em 'observa' o filme não muda uma letra e o evento conta. Módulo puro, sem rede.
import { ehPecaDaCasa2912 } from '@/lib/cinematic/fichaInteira2912'
import { trechosDaFichaDoPlano } from '@/lib/cinematic/fichaReprovada1911'
import { donosDoTrecho, type PersonagemDaFicha } from '@/lib/cinematic/fichaSoOndeCita3011'
import type { Leitura2812 } from '@/lib/cinematic/quemAparece2812'
import { PALAVRAS_DE_PLANO_ESCRITO_2412, partesPorCena2412, type ParteDoRoteiro2412 } from './planoPorParte2412'
import { lugarDaImagem2612 } from './parteDoAutor2612'

/** A mesma marca longa que abre uma parte dividida também manda quando a fala ocupa a cena inteira. */
export function imagensAvulsas2912(partes: readonly ParteDoRoteiro2412[], falas: readonly string[], limpar: (t: string) => string) {
  const imagens = new Map<number, string>()
  partesPorCena2412(partes, falas, true)?.forEach((grupo, i) => {
    if (grupo.length !== 1) return
    const marca = partes[grupo[0]].pexelsQuery.trim().replace(/\s+/gu, ' ')
    if (marca && marca.split(' ').length >= PALAVRAS_DE_PLANO_ESCRITO_2412) {
      const limpa = limpar(marca).trim()
      if (limpa) imagens.set(i, limpa)
    }
  })
  return imagens
}

export function planoDaImagem2912(plano: string, anterior: string, escrita: string, novo: (imagem: string) => string): string {
  const imagem = escrita.replace(/[.\s]+$/u, '')
  if (!imagem || (anterior.trim().replace(/[.\s]+$/u, '') === imagem && plano.includes(imagem))) return plano
  const lugar = anterior && lugarDaImagem2612(plano, anterior)
  if (!lugar) return novo(imagem + '.')
  return plano.slice(0, lugar.de) + imagem + (plano.slice(lugar.de, lugar.ate).endsWith('.') ? '.' : '') + plano.slice(lugar.ate)
}

/** Só a referência do filme curto muda de titular. Não promover alguém por falta de dados ou por falha de foto. */
export function unicoQueFicou2912(elenco: readonly PersonagemDaFicha[], restantes: readonly PersonagemDaFicha[], semFolha: ReadonlySet<string>): boolean {
  const principais = elenco.filter((p) => p.protagonista)
  return principais.length === 1 && semFolha.has(principais[0].nome) && restantes.length === 1 &&
    restantes[0].tipo === 'humano' && !restantes[0].protagonista && !semFolha.has(restantes[0].nome)
}

/** Um plano curto do filme: de que cena é, qual parte dela mostra (null = a cena inteira), a frase e a imagem. */
export interface PlanoCurto2912 { cena: number; parte: number | null; olhar?: number; fala: string; plano: string; marcador?: string | null; /** a imagem do plano como foi escrita, sem o que a casa põe em volta */ imagem?: string | null }
/** Quem do elenco não está no plano, e se há gente nele ("a female investigator"): a boca fechada e a roupa da época continuam valendo para ela. */
export interface ForaDoPlano2912 { humano?: boolean; fora: readonly string[]; gente: boolean; /** Pessoas identificadas pela deixa completa, inclusive por papel ou pronome. */ presentes?: readonly string[] }
export interface ForaDoCurto2912 extends ForaDoPlano2912 { quem: Array<{ nome: string; indice: number; por: 'leitor' | 'regra'; /** o plano herdou a ficha dele: é o que sai de fato */ comFicha: boolean }> }
/** O que a rota guarda de cada plano curto de uma cena dividida: quem sai, se há gente, e a ficha que a cena perdeu e este plano mostra. */
export interface NoPlanoCurto2912 extends ForaDoPlano2912 { volta: readonly string[] }
export const chaveDoCurto2912 = (cena: number, p: { parte: number | null; olhar?: number }): string => `${cena}:${p.parte ?? 'cena'}:${p.olhar ?? 0}`

type Parte = { prompt: string; voiceover: string; parte: number; olhar?: number; inteiro?: string | null; imagem?: string | null }
/** Os planos curtos do filme, na ordem em que passam. */
export function curtosDoFilme2912(cenas: ReadonlyArray<{ fala: string; plano: string; imagem?: string | null }>, partes: (cena: number) => readonly Parte[] | null, marcador?: (parte: number) => string | null | undefined): PlanoCurto2912[] {
  return cenas.flatMap((c, i): PlanoCurto2912[] => {
    const ps = partes(i)
    return ps && ps.length > 1 ? ps.map((p) => ({ cena: i, parte: p.parte, ...(p.olhar ? { olhar: p.olhar } : {}), fala: p.voiceover, plano: p.inteiro || p.prompt, marcador: marcador?.(p.parte) ?? null, imagem: p.imagem ?? null })) : [{ cena: i, parte: null, fala: c.fala, plano: c.plano, imagem: c.imagem ?? null }]
  })
}
/** A leitura por cena: a do primeiro plano dela, porque a foto e o texto da cena mostram a primeira parte. */
export function leituraDasCenas2912(l: Leitura2812, curtos: readonly PlanoCurto2912[]): Leitura2812 {
  const primeiros = curtos.flatMap((c, k) => (k === 0 || curtos[k - 1].cena !== c.cena ? [k] : []))
  return { ...l, total: primeiros.length, cenas: l.cenas?.length === curtos.length ? primeiros.map((k, i) => ({ ...l.cenas![k], cena: i + 1 })) : null }
}

const semPonto = (s: string): string => s.replace(/\s+/gu, ' ').trim().replace(/[\s.]+$/u, '')
const FIM_DA_LISTA = /(?:\s*—\s*clearly visible in frame[\s\S]*|\.)\s*$/u, ROTULO = /^[\s\S]*?(?:where they appear|in this shot|Visible(?:, seen from behind)?|Identity|consistent design):\s*/u
/** O trecho com a lista de pessoas, sem as que saem. Cada pedaço entre "; " é de quem abriu por último: a ficha escrita no elenco diz onde a dele acaba. '' = não sobra ninguém. */
function listaSem(trecho: string, saem: readonly PersonagemDaFicha[]): string {
  const rotulo = ROTULO.exec(trecho)?.[0] ?? '', fim = FIM_DA_LISTA.exec(trecho)?.[0] ?? '', pedacos = trecho.slice(rotulo.length, trecho.length - fim.length).split(/;\s+/u)
  let de: PersonagemDaFicha | null = null
  const ficam = pedacos.filter((x) => {
    const abre = donosDoTrecho(`Identity: ${x.replace(/^the\s+([^;,]{1,60}?)\s+is\s/iu, '$1, ')}`, saem)[0]
    if (abre) { de = abre; return false }
    if (!de) return true
    const dela = String(de.canonica ?? '').split(/;\s+/u).map(semPonto), este = semPonto(x)
    if (ehPecaDaCasa2912(x) || dela.some((y) => y === este || (este.length > 8 && y.startsWith(este)))) return false
    de = null
    return true
  })
  return ficam.length ? rotulo + ficam.join('; ') + fim : ''
}
/** O plano sem a ficha de quem não está nele, cada uma inteira, e com a que a cena perdeu e ele mostra. Sem nada a tirar nem a devolver, o mesmo texto. */
export function planoDoCurto2912(plano: string, lido: NoPlanoCurto2912, elenco: readonly PersonagemDaFicha[]): string {
  const fichas = elenco.flatMap((p) => (p.canonica ? [p.canonica] : [])), saem = elenco.filter((p) => lido.fora.includes(p.nome))
  let t = plano
  if (saem.length) for (const trecho of trechosDaFichaDoPlano(plano, fichas)) {
    const donos = donosDoTrecho(trecho, elenco)
    if (!donos.some((p) => saem.includes(p))) continue
    t = t.replace(trecho, () => (trecho.startsWith('The only person in this shot') ? ' ' : ` ${listaSem(trecho, saem)} `))
  }
  for (const x of lido.volta) if (!t.includes(x.trim())) t = `${t.trimEnd()} ${x.trim()}`
  return t === plano ? plano : t.replace(/\s{2,}/gu, ' ').replace(/\s+(?=[.,;])/gu, '').trim()
}
/** As fichas do plano que são só dele: o que a cena perde quando ele não está na primeira parte. */
export const fichasSoDele2912 = (plano: string, nome: string, elenco: readonly PersonagemDaFicha[]): string[] =>
  trechosDaFichaDoPlano(plano, elenco.flatMap((p) => (p.canonica ? [p.canonica] : []))).filter((t) => { const d = donosDoTrecho(t, elenco); return d.length === 1 && d[0].nome === nome })
