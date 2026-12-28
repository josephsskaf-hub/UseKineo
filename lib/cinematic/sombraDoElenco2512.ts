// KINEO-SOMBRA-DO-ELENCO-2512 — as duas leituras do elenco (lib/cinematic/leitorDoElenco2512.ts) rodam nos filmes de verdade SÓ PARA MEDIR: nenhum filme lê o resultado.
// A pergunta que ela responde: o que a leitura viu teria previsto a cena fora do pedido, que o avaliador aponta depois?
// O filme nunca espera: começa em paralelo, por waitUntil, com 6 s de prazo; sem waitUntil, não roda. Falha, prazo, teto ou erro do banco = nada acontece.
// O registro guarda quem, em que plano e sim/não. O texto do cliente NÃO entra nele: o pedido e os planos já estão no claim do filme.
import type { OpcoesSemanticas } from '@/lib/cinematic/sujeitoObrigatorio'
import { acaoDoPlano } from '@/lib/kling4Trial'
import { lerOnde2512, lerTrechos2512, opcoesDoModelo2512, LEITOR_DO_ELENCO_2512_VERSAO, type Onde2512, type PerguntaOnde2512, type TrechoLido2512 } from '@/lib/cinematic/leitorDoElenco2512'

export type ModoSombra2512 = 'off' | 'public'
/** 'off' = nenhuma leitura e nenhum registro. Desligada em 27/12: em 48 horas a leitura não previu nenhuma cena fora do pedido (docs/semana-3/MEDIDA-DEPOIS-DOS-CONSERTOS-2612.md). Religar = 'public'. */
export const SOMBRA_DO_ELENCO_2512: ModoSombra2512 = 'off'
export const SOMBRA_DO_ELENCO_2512_VERSAO = 'sombra_do_elenco_2512_v2'
export const SOMBRA_DO_ELENCO_EVENTO_2512 = 'elenco_sombra_2512'
/** US$ por dia, no relógio de Brasília. Chegou perto: não lê mais até o dia virar. */
export const SOMBRA_TETO_DIA_USD_2512 = 0.2
/** O máximo que um filme pode custar (4.000 letras de pedido, 14 planos, respostas no limite). Reserva de quem começa e custo de quem falhou sem dizer o uso. */
export const SOMBRA_RESERVA_USD_2512 = 0.003
export const SOMBRA_PRAZO_MS_2512 = 6_000
/** gpt-6-luna, US$ por token (docs/MIGRACAO-MODELOS-OPENAI-2026-10-14.md). */
const PRECO = { entrada: 0.1 / 1e6, saida: 0.5 / 1e6 }

export interface FilmeDaSombra2512 {
  /** O pedido do cliente, como ele escreveu. */ pedido: string
  /** Quem o filme tem: o nome e a ficha que o código escreveu (null = lido do pedido, sem ficha). */ pessoas: ReadonlyArray<{ nome: string; ficha: string | null }>
  /** A imagem que o roteiro pediu em cada plano. */ planos: readonly string[]
  /** O texto final de cada plano, com a ficha. */ finais: readonly string[]
  lingua?: string | null
}
const palavras = (t: string) => new Set((t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => Array.from(w).length >= 4))
/** Quanto da aparência pedida chegou ao texto final: 0 a 1. */
function chegou(trecho: string, texto: string): number {
  const p = [...palavras(trecho)], t = palavras(texto)
  return p.length ? Math.round((p.filter((w) => t.has(w)).length / p.length) * 100) / 100 : 1
}
export type MotivoDaSombra2512 = 'aparencia_nao_chegou' | 'ficha_em_quem_nao_esta' | 'em_cena_sem_ficha'
export interface ResumoDaSombra2512 {
  /** A regra foi escrita antes de olhar qualquer nota. */ previu: boolean; motivos: MotivoDaSombra2512[]
  pessoas: Array<{ nome: string; tem_ficha: boolean; trecho: boolean; recusa: string | null; idade: boolean; chegou: number | null }>
  planos: Array<{ plano: number; nome: string; onde: Onde2512; ficha_no_plano: boolean }>
}
const temFicha = (final: string, ficha: string | null): boolean => !!ficha && ficha.trim().length >= 12 && final.includes(ficha.trim().slice(0, 40))
/** Cruza as duas leituras com o texto final. Pedido fora do inglês: a aparência não se compara (o texto final é em inglês). */
export function resumirSombra2512(f: FilmeDaSombra2512, lidos: readonly TrechoLido2512[] | null, perguntas: readonly PerguntaOnde2512[], onde: readonly Onde2512[] | null): ResumoDaSombra2512 {
  const motivos = new Set<MotivoDaSombra2512>(), ingles = /^en/i.test(String(f.lingua ?? '')), fichaDe = (n: string) => f.pessoas.find((p) => p.nome === n)?.ficha ?? null
  const planos = (onde ?? []).map((o, i) => ({ plano: perguntas[i].plano + 1, nome: perguntas[i].nome, onde: o, ficha_no_plano: temFicha(f.finais[perguntas[i].plano] ?? '', fichaDe(perguntas[i].nome)) }))
  const pessoas = (lidos ?? []).map((l) => {
    const c = l.trecho && ingles ? chegou(l.trecho, f.finais.join(' ')) : null
    if (c !== null && c < 0.5) motivos.add('aparencia_nao_chegou')
    return { nome: l.nome, tem_ficha: !!fichaDe(l.nome), trecho: !!l.trecho, recusa: l.recusa, idade: l.idade !== null, chegou: c }
  })
  for (const p of planos) {
    if (p.onde !== 'in_person' && p.ficha_no_plano) motivos.add('ficha_em_quem_nao_esta')
    if (p.onde === 'in_person' && !p.ficha_no_plano && pessoas.some((x) => x.nome === p.nome && x.trecho)) motivos.add('em_cena_sem_ficha')
  }
  return { previu: motivos.size > 0, motivos: [...motivos], pessoas, planos }
}

export interface LinhaDaSombra2512 { filme: unknown; estado: unknown; usd: unknown; /** o identificador único da reserva, para achá-la de volta */ reserva?: unknown }
/** Os estados que contam no gasto do dia ('sem_nomes' não custa e fica fora da lista). */
export const ESTADOS_COM_CUSTO_2512 = ['reserva', 'lido', 'falhou', 'teto'] as const
/** O gasto do dia: o resultado de cada filme; a reserva que ainda não tem resultado (lendo, ou o registro final falhou) conta inteira. */
export function somaDoDia2512(linhas: readonly LinhaDaSombra2512[]): number {
  const filmes = new Map<string, { reservas: number; fechados: number; usd: number }>()
  for (const l of linhas) {
    const k = String(l.filme ?? ''), f = filmes.get(k) ?? { reservas: 0, fechados: 0, usd: 0 }, usd = Number(l.usd)
    if (l.estado === 'reserva') f.reservas++
    else { f.fechados++; f.usd += Number.isFinite(usd) && usd >= 0 ? usd : SOMBRA_RESERVA_USD_2512 }
    filmes.set(k, f)
  }
  return [...filmes.values()].reduce((s, f) => s + f.usd + Math.max(0, f.reservas - f.fechados) * SOMBRA_RESERVA_USD_2512, 0)
}
/** O banco que a sombra usa: as linhas com custo desde `desde` (null = não deu para saber, ou a lista veio cortada) e o registro, que devolve true só quando gravou. */
export interface PortasDaSombra2512 {
  linhasDesde: (desde: string) => Promise<readonly LinhaDaSombra2512[] | null>
  gravar: (metadata: Record<string, unknown>) => Promise<boolean>
  fetchImpl?: typeof fetch; apiKey?: string; agora?: number; novoId?: () => string
}
/** 00:00 de hoje em Brasília, em ISO. */
export const inicioDoDia2512 = (agora = Date.now()): string => { const d = new Date(agora - 3 * 3600_000); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 3)).toISOString() }

/** Lê e grava. Nunca lança; devolve o que fez, para o teste. */
export async function rodarSombra2512(f: FilmeDaSombra2512, portas: PortasDaSombra2512, modo: ModoSombra2512 = SOMBRA_DO_ELENCO_2512): Promise<'off' | 'sem_nomes' | 'teto' | 'sem_reserva' | 'gravou' | 'sem_registro' | 'erro'> {
  try {
    if (modo !== 'public') return 'off'
    const base = { versao: SOMBRA_DO_ELENCO_2512_VERSAO, leitor: LEITOR_DO_ELENCO_2512_VERSAO }
    const vistos = new Set<string>(), pessoas = f.pessoas.map((p) => ({ ...p, nome: p.nome.replace(/\s+/g, ' ').trim() })).filter((p) => { const k = p.nome.toLowerCase(); return !!k && k.length <= 80 && !vistos.has(k) && !!vistos.add(k) }).slice(0, 8)
    if (!pessoas.length) { await portas.gravar({ ...base, estado: 'sem_nomes', usd: 0 }); return 'sem_nomes' }
    // reserva ANTES de chamar e confere DEPOIS de reservar: filmes no mesmo segundo se enxergam, e o teto não passa. Sem saber o gasto, não gasta.
    const desde = inicioDoDia2512(portas.agora), cabe = (l: readonly LinhaDaSombra2512[] | null, falta: number): boolean => l !== null && somaDoDia2512(l) + falta <= SOMBRA_TETO_DIA_USD_2512 + 1e-9
    if (!cabe(await portas.linhasDesde(desde), SOMBRA_RESERVA_USD_2512)) return 'teto'
    const reserva = (portas.novoId ?? (() => crypto.randomUUID()))()
    if ((await portas.gravar({ ...base, estado: 'reserva', reserva, usd: SOMBRA_RESERVA_USD_2512 })) !== true) return 'sem_reserva'
    // writeServerEvent pode dizer que gravou e ter gravado só o nome: a reserva só vale quando volta do banco, com o identificador e o valor
    const depois = await portas.linhasDesde(desde)
    if (!depois?.some((x) => x.reserva === reserva && x.estado === 'reserva' && Number(x.usd) === SOMBRA_RESERVA_USD_2512)) return 'sem_reserva'
    if (!cabe(depois, 0)) { await portas.gravar({ ...base, estado: 'teto', usd: 0 }); return 'teto' }
    let usd = 0, semUso = 0
    const doFetch = portas.fetchImpl ?? fetch
    const medido = (async (u: Parameters<typeof fetch>[0], i?: RequestInit) => {
      semUso++
      const r = await doFetch(u, i), uso = await r.clone().json().then((j: { usage?: { prompt_tokens?: number; completion_tokens?: number } }) => j?.usage, () => undefined)
      const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null), entrada = n(uso?.prompt_tokens), saida = n(uso?.completion_tokens)
      usd += (entrada ?? 0) * PRECO.entrada + (saida ?? 0) * PRECO.saida // cada campo conhecido entra; faltou um, a reserva inteira segue valendo
      if (entrada !== null && saida !== null) semUso--
      return r
    }) as typeof fetch
    const opts: OpcoesSemanticas = { ...opcoesDoModelo2512('substituto', medido), timeoutMs: SOMBRA_PRAZO_MS_2512, prazoTotalMs: SOMBRA_PRAZO_MS_2512, tentativasExtras: 0, ...(portas.apiKey ? { apiKey: portas.apiKey } : {}) }
    const filme = { ...f, pessoas, planos: f.planos.map((p) => acaoDoPlano(p)) }, nomes = pessoas.map((p) => p.nome)
    const [a, b] = await Promise.all([lerTrechos2512(filme.pedido, nomes, opts), lerOnde2512(filme.planos, nomes, opts)])
    const r = resumirSombra2512(filme, a.lidos, b.perguntas, b.onde)
    const gravou = await portas.gravar({ ...base, estado: a.lidos || b.onde ? 'lido' : 'falhou', ...r, erro_trecho: a.erro, erro_onde: b.erro, ms_trecho: a.ms, ms_onde: b.ms, usd: Math.ceil((semUso ? Math.max(SOMBRA_RESERVA_USD_2512, usd) : usd) * 1e6 - 1e-6) / 1e6 /* faltou o uso de uma chamada: a reserva inteira, e nunca menos que o custo conhecido */ })
    return gravou === true ? 'gravou' : 'sem_registro' // a reserva segue contando inteira
  } catch { return 'erro' }
}
