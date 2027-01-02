// KINEO-FALA-LONGA-GRATIS-2212 — o filme grátis de 15 s que era recusado porque a fala passava de 15,5 s.
//
// Medido em events (17 a 21/12): 10 recusas narration_over_short_clip em 8 contas, 6 ainda sem nenhum filme. Em 17/12 (29d3b0ec2) a fala de
// todo pedido literal passou a voltar inteira, sem encurtar. A tela manda 'verbatim' também no roteiro que o NOSSO escritor escreveu e a
// pessoa aceitou com um clique. E a versão encurtada que media de 15,6 a 16,7 s era jogada fora sem testar um ritmo um pouco mais rápido.
//
// Só no filme grátis narrado (falaDoGratis2212):
//   1. até 16,74 s, a MESMA fala a 1,08x, medida de novo. Coube: nenhuma palavra muda e a velocidade medida é a que vai assinada;
//   2. roteiro do nosso escritor, igual ao que ele entregou a esta conta: volta ao encurtador, como antes de 17/12;
//   3. texto digitado, colado ou editado pela pessoa: nunca encurtado, nem quando o escritor só o arrumou (palavrasDaPessoa2212).
// "Nosso" se prova no servidor: o escritor grava a impressão (sha256) do roteiro inteiro que entregou, e a rota do filme procura a mesma
// impressão na conta. O script_written não serve de prova: guarda só os 200 primeiros caracteres (uma edição depois deles passaria) e o
// navegador consegue mandá-lo. O nosso está em SERVER_ONLY_EVENTS. Leitura que falha ou demora = texto da pessoa. Nada lança.
// Guardião: scripts/test-fala-longa-gratis-2212.mjs.
import { createHash } from 'node:crypto'
import { buscarMapa0201 } from '../mapaPrivado0201'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { citados2712, parseUserScript } from '@/lib/scriptParser'
import type { EncaixeK4 } from '@/lib/kling4TrialEncaixe'
import type { FalaK4 } from '@/lib/kling4TrialScript'
import { frasesDaFala2712 } from '@/lib/cinematic/cortarPorFrases2712'
import { ASSINANTE_15S_RITMO_FORTE_SPEED, ASSINANTE_15S_RITMO_FORTE_TETO_S } from '@/lib/cinematic/assinanteSemH3_0712'
import { falaQueCabeLigada2712 } from '@/lib/cinematic/falaQueCabe2712'

/** Grava o escritor: a impressão do roteiro que entregou a esta conta. Nunca o texto. */
export const ROTEIRO_NOSSO_EVENTO_2212 = 'script_proof_2212'
/** Grava a rota do filme: como a fala do filme grátis terminou. Nunca o texto. */
export const FALA_GRATIS_EVENTO_2212 = 'free_film_speech_2212'

export const GRATIS_RITMO_2212 = 1.08
/** 15,5 s × 1,08: acima disto a fala não cabe nem a 1,08x. */
export const GRATIS_TETO_DO_RITMO_S_2212 = 16.74
export const GRATIS_LEITURA_MS_2212 = 2_000

/**
 * O filme grátis narrado. Fora: o pago e a casa (entram pela porta de 15 s), a fala dos personagens (a voz é do motor, não tem
 * ritmo nosso) e a narração aprovada no editor de Cartoon.
 * FALA-QUE-CABE-2712 — o grátis repetido também: ele não tem o caminho da fala longa do assinante, e em 26/12 uma fala de 16,6 s foi recusada sem tentar 1,08x.
 */
export function falaDoGratis2212(f: { candidato: boolean; porta: unknown; personagens: boolean; cartoon: boolean; literal: boolean }): boolean {
  return f.candidato && (!f.porta || (f.porta === 'gratis_repetido' && falaQueCabeLigada2712())) && !f.personagens && !(f.cartoon && f.literal)
}

/** 1,08 quando vale testar a mesma fala mais rápida; senão null. Só a partir de até 1,0 (sem velocidade = 1,0): nunca passa de 1,08. */
export function ritmoDoGratis2212(fala: FalaK4, velocidade: unknown): number | null {
  if (fala.cabe || fala.reason !== 'narration_over_kling4_15s') return null
  if (fala.seconds === null || !(fala.seconds <= GRATIS_TETO_DO_RITMO_S_2212)) return null
  const atual = typeof velocidade === 'number' && Number.isFinite(velocidade) ? velocidade : 1
  return atual <= 1 ? GRATIS_RITMO_2212 : null
}
/** FALA-QUE-CABE-2712 — 1,15, o passo mais rápido que o filme do assinante já usa: só quando a outra saída é recusar. O teto (17,8 s) é da fala no passo 1,0. */
export function passoForteDoGratis2712(fala: FalaK4, velocidade: unknown): number | null {
  if (!falaQueCabeLigada2712() || fala.cabe || fala.reason !== 'narration_over_kling4_15s' || fala.seconds === null) return null
  const atual = typeof velocidade === 'number' && Number.isFinite(velocidade) && velocidade > 0 ? velocidade : 1
  return atual < ASSINANTE_15S_RITMO_FORTE_SPEED && fala.seconds * atual <= ASSINANTE_15S_RITMO_FORTE_TETO_S ? ASSINANTE_15S_RITMO_FORTE_SPEED : null
}

/** Mede a MESMA fala a 1,08x. Devolve a medida e a velocidade dela só quando coube; senão null, e vale a medida de antes. */
export async function acelerarNoGratis2212(a: {
  fala: FalaK4
  velocidade: unknown
  medir: (ritmo: number) => Promise<FalaK4>
  /** FALA-QUE-CABE-2712 — a última tentativa antes de recusar. */
  forte?: boolean
}): Promise<{ fala: FalaK4; ritmo: number } | null> {
  const ritmo = a.forte ? passoForteDoGratis2712(a.fala, a.velocidade) : ritmoDoGratis2212(a.fala, a.velocidade)
  if (ritmo === null) return null
  try {
    const fala = await a.medir(ritmo)
    return fala.cabe ? { fala, ritmo } : null
  } catch {
    return null
  }
}

const norma = (t: unknown): string => (typeof t === 'string' ? t.replace(/\r\n?/g, '\n').trim().normalize('NFC') : '')
/** sha256 do roteiro INTEIRO. Só a quebra de linha, as pontas e a forma do acento (NFC) são normalizadas: um caractere trocado já é outro texto. */
export function impressaoDoRoteiro2212(texto: unknown): string | null {
  const t = norma(texto)
  return t ? createHash('sha256').update(t).digest('hex') : null
}

/** Escritas em que o espaço não separa as palavras, ou muda de pessoa para pessoa (coreano): a comparação é letra por letra. */
const SEM_ESPACO = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Hangul}]/u
/**
 * As palavras do texto, na ordem, sem o que muda de um aparelho para outro ou numa correção de digitação: a forma da letra (NFC, NFD, ligadura
 * de PDF, "İ" turco), acento, maiúscula, apóstrofo e pontuação.
 */
const palavrasDe = (t: string): string[] => (t.replace(/(?<=\p{L}\p{M}*)['’‘ʼ`´](?=\p{L})/gu, '').normalize('NFKD').replace(/\p{M}+/gu, '').normalize('NFC').toLowerCase().replace(/ı/g, 'i')
  .match(/[\p{L}\p{N}]+/gu) ?? []).flatMap((p) => (SEM_ESPACO.test(p) ? Array.from(p) : [p]))
/** Quantas palavras de `a` aparecem em `b` na mesma ordem, com o que houver no meio (a maior sequência comum). */
function naMesmaOrdem(a: readonly string[], b: readonly string[]): number {
  const numero = new Map([...new Set(a)].map((p, i) => [p, i + 1] as const)) // comparar números: um pedido enorme não segura o servidor
  const x = Uint32Array.from(a, (p) => numero.get(p) ?? 0), linha = new Uint32Array(a.length + 1)
  for (const p of b) {
    const y = numero.get(p)
    if (y === undefined) continue // palavra que não está em `a` não muda a conta
    let diagonal = 0
    for (let i = 1; i <= x.length; i++) {
      const acima = linha[i]
      linha[i] = x[i - 1] === y ? diagonal + 1 : acima > linha[i - 1] ? acima : linha[i - 1]
      diagonal = acima
    }
  }
  return linha[a.length]
}
const PARTE_DA_PESSOA = 0.85, PEDIDO_COM_FALA = 15, PEDIDO_LIDO = 20_000 // parte das palavras · palavras · letras (uns 20 min de fala)
/** O tamanho em palavras: nas escritas letra por letra, uma palavra são umas 2,5 letras. */
const tamanhoDe = (ps: readonly string[]): number => ps.reduce((n, p) => n + (SEM_ESPACO.test(p) ? 0.4 : 1), 0)
/** As frases do pedido que estão no roteiro, em qualquer ordem, somam 15 palavras ou mais, quase inteiras? A instrução e a frase que ficou de fora (menos da metade no roteiro) não entram na conta. */
function frasesDelaNoRoteiro(pedido: string, roteiro: readonly string[]): boolean {
  let total = 0, achadas = 0, tamanho = 0
  for (const frase of pedido.split(/(?<=[.!?:。！？：؟।…])|\n+/u).map(palavrasDe)) {
    const n = naMesmaOrdem(frase, roteiro)
    if (!n || n < frase.length / 2) continue
    total += frase.length; achadas += n; tamanho += tamanhoDe(frase)
  }
  return tamanho >= PEDIDO_COM_FALA && achadas >= total * PARTE_DA_PESSOA
}
/**
 * As palavras deste roteiro são da pessoa? Sim quando o texto colado ficou como veio, e quando 85% das palavras faladas já estavam no pedido, na
 * mesma ordem: com título, rótulo ou instrução no começo, no meio ou no fim, e mesmo que o escritor corrija um erro de digitação. Sim também quando
 * a fala do pedido, ou as frases dele uma a uma, têm 15 palavras ou mais e estão quase inteiras no roteiro (a fala dela com um começo ou um fim nosso,
 * com a instrução na mesma linha, ou com uma frase mudada de lugar). Na dúvida é dela: o filme não encurta.
 * Medido no banco: dos 143 roteiros que viraram filme grátis de 01 a 22/12, 23 são dela por esta conta. Nas 10 recusas de 18 a 21/12, a parte dela ia só até 74%.
 * Fica de fora, de propósito: o número que o escritor passa para extenso ("12%" → "twelve percent"). Descontar cada número que some faria 25 destes 143
 * roteiros nossos virarem dela (o pedido traz tempos de cena, listas, "15 seconds"), e só 2 trocavam mesmo um número por palavra.
 */
export function palavrasDaPessoa2212(f: { roteiro: string; pedido: string; coladoInteiro: boolean }): boolean {
  if (f.coladoInteiro) return true
  const pedido = norma(f.pedido).slice(0, PEDIDO_LIDO), roteiro = palavrasDe(parseUserScript(norma(f.roteiro)).narration), falaDela = palavrasDe(parseUserScript(pedido).narration)
  return naMesmaOrdem(roteiro, palavrasDe(pedido)) >= roteiro.length * PARTE_DA_PESSOA
    || (tamanhoDe(falaDela) >= PEDIDO_COM_FALA && naMesmaOrdem(falaDela, roteiro) >= falaDela.length * PARTE_DA_PESSOA)
    || frasesDelaNoRoteiro(pedido, roteiro)
}

/** A prova que o escritor grava para o roteiro que vai entregar, ou null quando as palavras são da pessoa. Refazer um roteiro que já era nosso continua nosso.
 *  FALA-QUE-CABE-2712 — `nossas`: a fala dela está aqui, com frases que NÓS pusemos em volta ("Narration: «…»" virou 44 palavras). Só as que têm a marca nesta lista podem sair do filme. */
export function provaDoRoteiro2212(f: { roteiro: string; pedido: string; coladoInteiro: boolean; pedidoNosso: boolean }): { sha256: string; nossas?: string[] } | null {
  const sha256 = impressaoDoRoteiro2212(f.roteiro)
  if (!sha256) return null
  if (f.pedidoNosso || !palavrasDaPessoa2212(f)) return { sha256 }
  if (!falaQueCabeLigada2712() || f.coladoInteiro) return null
  const dela = fraseDaPessoa2712(f.pedido), nossas = frasesDaFala2712(parseUserScript(norma(f.roteiro)).narration).filter((x) => !dela(x)).map(marcaDaFrase2712)
  return nossas.length > 0 ? { sha256, nossas: nossas.slice(0, 40) } : null
}
/** A marca de uma frase: 10 letras do sha256 das palavras dela. Nunca o texto. */
export const marcaDaFrase2712 = (frase: string): string => createHash('sha256').update(palavrasDe(frase).join(' ')).digest('hex').slice(0, 10)

/** FALA-QUE-CABE-2712 — esta frase do roteiro é da pessoa? Sim quando 60% das palavras dela estão, na mesma ordem, numa frase do pedido, ou 70% no pedido inteiro (duas frases dela que juntamos numa).
 *  Frase de até 2 palavras: as duas. A nossa frase que embrulha uma fala dela ("e ela sussurra: volte para casa") também fica. Na dúvida é dela. */
export function fraseDaPessoa2712(pedido: unknown): (frase: string) => boolean {
  const texto = norma(pedido).slice(0, PEDIDO_LIDO), divide = (t: string) => t.split(/(?<=[.!?:。！？：؟।…»”"])|\n+/u).map(palavrasDe).filter((l) => l.length > 0)
  const dela = divide(texto), tudo = dela.flat(), citadas = citados2712(texto).flatMap(([a, b]) => divide(texto.slice(a + 1, b))) // "Ela disse ‘Volte para casa!’": a fala é só o que está nas aspas
  const falas = [...dela.filter((l) => l.length > 1), ...citadas] // entre aspas, uma palavra já é fala: “Pare!”
    .map((l) => ` ${l.join(' ')} `)
  const quatro = (p: readonly string[]): string[] => p.slice(3).map((_, i) => p.slice(i, i + 4).join(' ')), seguidas = new Set(dela.flatMap(quatro)) // quatro palavras dela seguidas: a nossa frase leva um pedaço da fala
  return (frase) => { const f = palavrasDe(frase), inteira = ` ${f.join(' ')} `; return f.length === 0 || falas.some((l) => inteira.includes(l)) || quatro(f).some((x) => seguidas.has(x)) || dela.some((l) => naMesmaOrdem(f, l) >= (f.length <= 2 ? f.length : f.length * 0.6)) || (f.length > 2 && naMesmaOrdem(f, tudo) >= f.length * 0.7) }
}

type LeitorDeEventos = { from: (t: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any
type Prova0101 = { idade_0201?: { menor_ideia?: unknown; menor_saida?: unknown; ideia?: unknown }; mapa_0201?: unknown; nossas?: unknown; pose_0101?: unknown; chegada_0101?: unknown; visual_0101?: unknown; lettering_0101?: unknown }
/** As provas que o nosso escritor gravou deste texto, inteiro, para ESTA conta. Falhou, demorou ou não achou = nenhuma. Nunca lança. */
async function provasDoRoteiro(admin: LeitorDeEventos | null, userId: string, roteiro: unknown, tetoMs: number, erro?: () => void): Promise<Prova0101[]> {
  const falha = (): [] => { erro?.(); return [] }
  const sha256 = impressaoDoRoteiro2212(roteiro)
  if (!userId || !sha256) return falha()
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
    const db: LeitorDeEventos | null = admin ?? (url && key ? (createAdminClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) as unknown as LeitorDeEventos) : null)
    if (!db) return falha()
    const leitura = Promise.resolve(db.from('events').select('metadata').eq('user_id', userId).eq('name', ROTEIRO_NOSSO_EVENTO_2212).eq('metadata->>sha256', sha256).limit(2))
      .then(({ data, error }): Prova0101[] => (!error && Array.isArray(data) ? data.map((e) => e?.metadata).filter((m) => m?.sha256 === sha256) : falha()), falha)
    const teto = new Promise<[]>((ok) => { timer = setTimeout(() => ok(falha()), tetoMs) })
    return await Promise.race([leitura, teto])
  } catch {
    return falha()
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}
// A pose e quem chega são independentes. Uma só leitura, sempre do roteiro inteiro.
export async function direcaoDoRoteiro0101(admin: LeitorDeEventos, userId: string, roteiro: unknown, comMapa = false) {
  const privado = comMapa ? buscarMapa0201(userId, impressaoDoRoteiro2212(roteiro)) : null
  let semResposta = false
  const provas = await provasDoRoteiro(admin, userId, roteiro, 1200, () => { semResposta = true })
  const movimento = provas.length > 0 && provas.every(p => p.pose_0101 === 'moving')
  const tipo = provas[0]?.chegada_0101
  const chegada = (tipo === 'person' || tipo === 'animal' || tipo === 'robot') && provas.every(p => p.chegada_0101 === tipo) ? tipo : false
  const visual = provas.length > 0 && provas.every(p => p.visual_0101 === true)
  const numeros = provas[0]?.lettering_0101
  const lettering = Array.isArray(numeros) ? numeros.filter((n): n is string =>
    typeof n === 'string' && provas.every(p => Array.isArray(p.lettering_0101) && p.lettering_0101.includes(n))) : []
  const mapa = provas.length && provas.every(p => (p.mapa_0201 as { motivo?: string } | undefined)?.motivo === 'ok') ? await privado : null
  const idades = semResposta ? [undefined] : provas.filter(p => p.idade_0201 !== undefined || p.pose_0101).map(p => p.idade_0201)
  return { movimento, chegada, ...(idades.length && { idades }), ...(mapa ? { mapa } : {}), ...(visual && { visual: true, lettering }) } as const
}
export async function aberturaEmMovimento0101(admin: LeitorDeEventos, userId: string, roteiro: unknown): Promise<boolean> {
  return (await direcaoDoRoteiro0101(admin, userId, roteiro)).movimento
}

/** Este texto, inteiro, é um roteiro que o nosso escritor entregou a ESTA conta? Falhou, demorou ou não achou = false. Nunca lança. */
export async function roteiroEscritoPorNos2212(admin: LeitorDeEventos | null, userId: string, roteiro: unknown, tetoMs: number = GRATIS_LEITURA_MS_2212): Promise<boolean> {
  return (await provasDoRoteiro(admin, userId, roteiro, tetoMs)).some((p) => p.nossas === undefined)
}
/** FALA-QUE-CABE-2712 — o roteiro traz a fala da pessoa com frases nossas em volta? As marcas dessas frases, as únicas que podem sair do filme. null = não traz, ou não deu para saber. Nunca lança. */
export async function frasesNossas2712(admin: LeitorDeEventos | null, userId: string, roteiro: unknown, tetoMs: number = GRATIS_LEITURA_MS_2212): Promise<ReadonlySet<string> | null> {
  if (!falaQueCabeLigada2712()) return null
  for (const { nossas } of await provasDoRoteiro(admin, userId, roteiro, tetoMs)) {
    if (!Array.isArray(nossas)) continue
    const marcas = nossas.filter((m): m is string => typeof m === 'string' && !!m.trim())
    if (marcas.length) return new Set(marcas)
  }
  return null
}

/** `sem_medida`: a voz não respondeu (ou ficou curta demais) e a rota segue outro caminho; `motivo` diz qual dos dois. */
export type DesfechoDaFala2212 = 'inteira' | 'ritmo' | 'encurtada' | 'recusada' | 'sem_medida'
/** Como a fala terminou, só em números. `ritmo` = a velocidade que NÓS ajustamos na medida que coube (null = nenhuma); `base` = a da 1ª medida. */
export function desfechoDaFala2212(a: { fala: FalaK4; ritmo: number | null; base: unknown; rastro: EncaixeK4['rastro'] | null; palavras: number }) {
  const desfecho: DesfechoDaFala2212 = a.fala.cabe
    ? a.rastro ? 'encurtada' : (a.ritmo ?? 1) > 1 ? 'ritmo' : 'inteira'
    : a.fala.reason === 'narration_over_kling4_15s' ? 'recusada' : 'sem_medida'
  return {
    desfecho,
    motivo: a.fala.reason,
    palavras: a.palavras,
    segundos: a.fala.seconds,
    velocidade: a.fala.cabe && a.ritmo !== null ? a.ritmo : typeof a.base === 'number' ? a.base : 1,
    ...(a.rastro ? { palavras_antes: a.rastro.de.palavras, segundos_antes: a.rastro.de.segundos, rodadas: a.rastro.rodadas, ...(a.rastro.por_frases ? { por_frases: true } : {}) } : {}),
  }
}

/**
 * A recusa por fala longa sai antes do envio do vídeo e se resolve encurtando o texto: não é falha do motor e não conta na trava de 2 falhas em
 * 15 min. Mas quando a voz é medida as imagens das cenas já foram pagas, então sem limite nenhum ela viraria trabalho pago de graça. O limite é dela.
 */
export const FALA_LONGA_LIMITE_2212 = 4
/** A partir de tantas recusas destas em 24 h, só uma tentativa a cada 15 min. Ninguém fica trancado o dia todo: o texto encurtado passa na próxima. */
export const FALA_LONGA_POR_DIA_2212 = 10
const FALA_LONGA_MOTIVO = 'narration_over_short_clip_refunded'
/** Quantos destes pedidos recentes foram devolvidos só porque a fala não coube no clipe. */
export function recusasPorFalaLonga2212(pedidos: readonly { metadata?: unknown }[] | null | undefined): number {
  return (pedidos ?? []).filter(({ metadata }) => {
    const m = (metadata ?? {}) as Record<string, unknown>
    return m.status === 'released' && typeof m.authority === 'string' && /^[a-f0-9]{64}$/i.test(m.authority) && m.resolution_reason === FALA_LONGA_MOTIVO
  }).length
}
/** A conta passou do limite de recusas por fala longa? `recentes` = os pedidos dos últimos 15 min. O dia só é lido de quem acabou de ser recusado. Banco fora do ar = não tranca. Nunca lança. */
export async function falaLongaTrancada2212(admin: LeitorDeEventos, userId: string, recentes: readonly { metadata?: unknown }[] | null | undefined, agora: number): Promise<boolean> {
  const noQuartoDeHora = recusasPorFalaLonga2212(recentes)
  if (noQuartoDeHora === 0 || noQuartoDeHora >= FALA_LONGA_LIMITE_2212) return noQuartoDeHora > 0
  try {
    const { count, error } = await admin.from('events').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('name', 'cinematic_submission_claim')
      .eq('metadata->>resolution_reason', FALA_LONGA_MOTIVO).gte('created_at', new Date(agora - 24 * 60 * 60 * 1000).toISOString())
    return !error && typeof count === 'number' && count >= FALA_LONGA_POR_DIA_2212
  } catch {
    return false
  }
}
