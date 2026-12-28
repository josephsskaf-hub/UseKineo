// DUAS-FOTOS-2812 — a foto de abertura do filme de 15 s é o primeiro quadro dele: o motor parte dela. As outras cenas ele filma pelo texto. Uma foto só é sorte: às vezes falta o objeto, sobra um braço, ou a imagem volta preta.
// Aqui nascem duas, do mesmo pedido, ao mesmo tempo, com sementes diferentes, e dois leitores baratos dizem qual mostra melhor o que a cena pede. Comparar duas é mais fácil do que acusar uma. Nenhum texto muda: a escolhida entra no lugar de sempre, e o conferente de sempre a julga depois.
// O leitor não sabe qual é a primeira, e olha duas vezes, com a ordem trocada: o gosto por um dos lugares não vira voto. Foto preta perde sem pergunta, pelo tamanho do arquivo. Empate, dúvida ou leitor fora do ar: fica a primeira, que é a foto de hoje.
import { DESEMPATE_2712, DOIS_LEITORES_2712 } from '@/lib/cinematic/olhoDoConferente2712'
import { LEITORES_2712, olharPelaFal2712, type Leitor2712 } from '@/lib/cinematic/olhoDaFal2712'

export const DUAS_FOTOS_2812_VERSAO = 'duas_fotos_2812_v1'
export const DUAS_FOTOS_2812_EVENTO = 'duas_fotos_2812'
export type ModoDuasFotos2812 = 'off' | 'casa' | 'public'
/** 'public' = todas as contas, desde 28/12: em 27 aberturas nossas, 6 trocaram de foto; às cegas, a escolhida foi melhor em 5, igual em 1 e pior em nenhuma. 'casa' = só a conta da casa. Desligar = 'off': uma foto por cena, com a semente de sempre, como antes. */
export const DUAS_FOTOS_2812: ModoDuasFotos2812 = 'public'
export type Quais2812 = 'nenhuma' | 'abertura' | 'todas'
/** Em que cenas nascem duas. No filme de verdade, só na abertura. A casa desliga num pedido com `duas_fotos_2812: false`; no ensaio que só faz as fotos, 'todas' pede todas as cenas. No pedido "como cliente", que não leva chave da casa, só pedindo. */
export function duasFotosQuais2812(o: { casa: boolean; comoCliente?: boolean; ensaio?: boolean; pedido?: unknown }, modo: ModoDuasFotos2812 = DUAS_FOTOS_2812): Quais2812 {
  if (modo === 'off' || (modo === 'casa' && !o.casa)) return 'nenhuma'
  if (o.casa && (o.pedido === false || (modo === 'casa' && o.comoCliente && o.pedido !== true && o.pedido !== 'todas'))) return 'nenhuma'
  return o.casa && o.ensaio && o.pedido === 'todas' ? 'todas' : 'abertura'
}
/** Outra semente, sempre a mesma para o mesmo filme e a mesma cena. */
export const segundaSemente2812 = (semente: number, indice: number): number => (semente + 7_919 * (701 + indice)) % 2_147_483_647
/** Quanto se espera pela segunda foto depois que a primeira chegou; quanto cada leitor tem; e o teto da escolha inteira. */
export const ESPERA_DA_SEGUNDA_2812_MS = 4_000, PRAZO_DOS_DOIS_2812_MS = 7_000, PRAZO_DO_TERCEIRO_2812_MS = 9_000, PRAZO_DA_ESCOLHA_2812_MS = 14_000
export const comPrazo2812 = <T>(p: Promise<T>, ms: number): Promise<T | null> => { let r: ReturnType<typeof setTimeout> | null = null; return Promise.race([p.catch(() => null), new Promise<null>((ok) => { r = setTimeout(() => ok(null), ms) })]).finally(() => { if (r) clearTimeout(r) }) }

export interface CenaDaEscolha2812 { tipo: 'ideia' | 'roteiro'; pedido: string; fala: string; /** o que a cena tem de mostrar */ mostra: string }
/** O filtro do pintor devolve uma imagem toda preta: o arquivo tem uns 30 KB, e uma foto de verdade, 300 KB ou mais. Só o tamanho é pedido. Sem resposta a tempo, não se sabe, e os leitores decidem. */
export const PRETA_ATE_2812 = 60_000, PRAZO_DO_TAMANHO_2812_MS = 1_500
export async function ehPreta2812(url: string, d: { fetchImpl?: typeof fetch } = {}): Promise<boolean> {
  const para = new AbortController(), relogio = setTimeout(() => para.abort(), PRAZO_DO_TAMANHO_2812_MS)
  try { const r = await (d.fetchImpl ?? fetch)(url, { method: 'HEAD', signal: para.signal }), n = Number(r.headers.get('content-length')); return r.ok && n > 0 && n <= PRETA_ATE_2812 } catch { return false } finally { clearTimeout(relogio) }
}
export const SISTEMA_DA_ESCOLHA_2812 = 'A person asked for a very short film (REQUEST). Here is one shot of it: its LINE (what the voice says while the shot is on the screen, in any language) and its TEXT (what the shot must show). Two pictures of this same shot were made: PICTURE 1 and PICTURE 2.\n'
  + 'Which one shows better what the TEXT and the LINE ask for? Look at both before you decide. What counts, in this order: the right person, animal or thing; doing what the TEXT says; with the object and in the place that it names; as many people and animals as it says; with the clothes, colours and look that the REQUEST or the TEXT name.\n'
  + 'Then look for what is visibly wrong: an extra or a missing arm, leg, tail or head, broken hands, an animal that stands like a person when nobody asked for it, somebody twice, an object that nobody could name. The picture with the bigger mistake loses.\n'
  + 'An empty, black or broken picture always loses. Beauty, light and angle do not count.\n'
  + 'When both show it equally well, say "same".\n'
  + 'Reply ONLY with JSON: {"one": "<what PICTURE 1 shows, and its mistake, max 14 words>", "two": "<what PICTURE 2 shows, and its mistake, max 14 words>", "better": "1" | "2" | "same"}'
const limpa = (t: unknown): string => String(t ?? '').replace(/\s+/g, ' ').trim()
export const textoDaEscolha2812 = (c: CenaDaEscolha2812): string => `REQUEST${c.tipo === 'roteiro' ? ' (the person wrote the whole script)' : ''}: ${limpa(c.pedido).slice(0, 900)}\n\nLINE: ${limpa(c.fala).slice(0, 320) || '(none)'}\n\nTEXT: ${limpa(c.mostra).slice(0, 600) || '(none)'}`
/** A foto que ele escolheu. null = não disse, ou disse duas coisas. */
export function lerEscolha2812(cru: string): '1' | '2' | 'same' | null {
  const ditos = [...new Set((cru.match(/\{[^{}]*\}/gu) ?? []).flatMap((x) => { try { const v = (JSON.parse(x) as { better?: unknown }).better, t = typeof v === 'number' ? String(v) : typeof v === 'string' ? limpa(v).toLowerCase() : ''; return /^(?:1|2|same)$/u.test(t) ? [t as '1' | '2' | 'same'] : [] } catch { return [] } }))]
  return ditos.length === 1 ? ditos[0] : null
}

/** voto = a mesma escolha nas duas ordens; 'iguais' = ele disse que tanto faz, ou mudou com a ordem. null = uma das duas respostas não veio. */
export interface Voto2812 { leitor: Leitor2712; voto: 'primeira' | 'segunda' | 'iguais' | null; ms: number; erro: string | null }
/** 'preta' = uma delas veio preta; 'os_dois' = os dois leitores dizem o mesmo; 'desempate' = o terceiro decidiu; 'empate' = ninguém convenceu, fica a primeira; 'sem_resposta' = nenhum dos dois respondeu. */
export interface Escolha2812 { escolhida: 1 | 2; como: 'preta' | 'os_dois' | 'desempate' | 'empate' | 'sem_resposta'; votos: Voto2812[]; usd: number; ms: number }
export interface Deps2812 { fetchImpl?: typeof fetch; chave?: string; agora?: () => number; detalhe?: 'low' | 'high' }
/** Qual das duas mostra melhor a cena. A segunda precisa de dois votos; com um só, o terceiro leitor desempata. Nunca lança. */
export async function escolherFoto2812(c: CenaDaEscolha2812, primeira: string, segunda: string, d: Deps2812 = {}): Promise<Escolha2812> {
  const agora = d.agora ?? Date.now, t0 = agora(), texto = textoDaEscolha2812(c), votos: Voto2812[] = []
  let usd = 0
  const fecha = (escolhida: 1 | 2, como: Escolha2812['como']): Escolha2812 => ({ escolhida, como, votos, usd, ms: Math.round(agora() - t0) })
  const [pretaUm, pretaDois] = await Promise.all([primeira, segunda].map((u) => ehPreta2812(u, d)))
  if (pretaDois) return fecha(1, 'preta')
  if (pretaUm) return fecha(2, 'preta')
  const olhar = async (leitor: Leitor2712, timeoutMs: number): Promise<Voto2812> => {
    const vezes = await Promise.all([false, true].map(async (trocada) => {
      const [um, dois] = trocada ? [segunda, primeira] : [primeira, segunda], r = await olharPelaFal2712({ leitor, sistema: SISTEMA_DA_ESCOLHA_2812, texto, imagem: um, referencias: [dois], detalhe: d.detalhe ?? 'high', pensa: LEITORES_2712[leitor].pensa, maxTokens: leitor === DESEMPATE_2712 ? 900 : 300 }, { fetchImpl: d.fetchImpl, chave: d.chave, agora, timeoutMs }), dito = r.conteudo === null ? null : lerEscolha2812(r.conteudo)
      usd += r.usd
      return { r, voto: dito === null ? null : dito === 'same' ? 'iguais' as const : (dito === '1') === trocada ? 'segunda' as const : 'primeira' as const }
    })), [a, b] = vezes.map((x) => x.voto), falha = vezes.find((x) => x.voto === null)?.r
    return { leitor, voto: a === null || b === null ? null : a === b ? a : 'iguais', ms: Math.round(Math.max(...vezes.map((x) => x.r.ms))), erro: !falha ? null : falha.conteudo !== null ? 'fora_do_formato' : (falha.erro ?? 'sem_resposta').split(':')[0].slice(0, 24) }
  }
  try {
    votos.push(...await Promise.all(DOIS_LEITORES_2712.map((l) => olhar(l, PRAZO_DOS_DOIS_2812_MS))))
    const pelaSegunda = votos.filter((v) => v.voto === 'segunda').length
    if (pelaSegunda === 2) return fecha(2, 'os_dois')
    if (!pelaSegunda) return fecha(1, votos.every((v) => v.voto === null) ? 'sem_resposta' : votos.every((v) => v.voto === 'primeira') ? 'os_dois' : 'empate')
    const cabe = Math.min(PRAZO_DO_TERCEIRO_2812_MS, PRAZO_DA_ESCOLHA_2812_MS - (agora() - t0))
    if (cabe < 2_500) return fecha(1, 'empate')
    const terceiro = await olhar(DESEMPATE_2712, cabe); votos.push(terceiro)
    return fecha(terceiro.voto === 'segunda' ? 2 : 1, terceiro.voto === null || terceiro.voto === 'iguais' ? 'empate' : 'desempate')
  } catch { return fecha(1, 'sem_resposta') }
}
/** As duas fotos de uma cena e a escolha, para o ensaio e o evento. Só endereços das nossas fotos, códigos e números. */
export type DuasFotos2812 = Escolha2812 & { cena: number; primeira: string; segunda: string }
