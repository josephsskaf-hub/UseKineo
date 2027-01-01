// SO-A-FOTO-QUE-VAI-2712 — no filme de 15 s o motor recebe a folha do personagem, ou UMA foto: a da primeira cena. As outras fotos feitas com a folha eram pagas e não iam a lugar nenhum.
//
// Medido em 27/12 (10 dias, 80 filmes com personagem): 285 fotos com a folha, a US$ 0,15 cada, e só 34 chegaram ao motor. O bloco delas leva de 36 a 48 s, a maior parte da espera antes do envio. Elas serviam para provar a
// folha, e quem a prova agora é a leitura dela (figurasDaFoto2612.ts): só com a folha lida e aceita as fotos deixam de ser feitas.
// A reserva ainda usa as das outras cenas: quando o Gemini recusa (10 filmes em 30 dias), o Kling 4 recebe a primeira foto e as do meio. Elas passam a ser feitas nessa hora, e não antes: o pedido de cada uma fica guardado no
// registro assinado do filme. Falhou uma, ou o tempo acabou: o Kling 4 vai sem ela, com o texto da cena, como sempre foi quando faltava foto. Módulo puro: quem faz e quem confere a foto chega de fora.
import type { FilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import type { Figura2612 } from '@/lib/cinematic/figurasDaFoto2612'
import { PERSONAGEM_STILL_USD, type FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { REFERENCIA_UNICA_2411, admitirReferenciaComDesenho0312, admitirReferenciaUnica2411 } from '@/lib/cinematic/referenciaUnica2411'

/** O motor vai receber a folha? A mesma admissão do envio, perguntada antes das fotos, com o elenco e as folhas de agora. Erro ou dúvida = não, e a foto da primeira cena é feita. */
export function folhaVaiAoMotor2712(a: { snapshot: FilmQualitySnapshot | null | undefined; elenco: FilmQualitySnapshot['characters']; folhas: ReadonlyArray<{ nome: string; url: string }>; email: string | null | undefined; estilizado: boolean; textoDoFilme: string; /** a régua do desenho vale neste filme (decidirDesenhoFicha0312) */ desenho: boolean }): boolean {
  if (!a.snapshot || !a.folhas.length) return false
  try {
    const snapshot = { ...a.snapshot, characters: a.elenco, characterReferences: a.folhas.map((f) => ({ nome: f.nome, url: f.url })) }, filme = { estilizado: a.estilizado, textoDoFilme: a.textoDoFilme }
    const r = (a.desenho ? admitirReferenciaComDesenho0312 : admitirReferenciaUnica2411)(REFERENCIA_UNICA_2411, a.email, snapshot, filme)
    return !!r && 'referencia' in r
  } catch { return false }
}

// ═══ A foto feita na hora da queda ═══
/** O que basta para fazer a foto de uma cena depois: o pedido pronto e as folhas. A `marca` fica no lugar do endereço dela enquanto os planos são escritos: o texto de cada plano sai como se a foto existisse (a escala, o corte dos 512), e o
 *  pedido ao Gemini, que não recebe as fotos do meio, é o de antes. Antes de qualquer envio ao Kling 4, e no que o registro guarda como imagem, ela vira a foto de verdade ou nada (`semMarca2712`). */
export interface FotoNaQueda2712 { marca: string; cena: number; prompt: string; mostra: string; fala: string; /** na ordem em que vão ao gerador: as pessoas, e a do objeto por último */ folhas: string[]; pessoas: PessoaDaFoto2712[]; /** o conferente pergunta quem está na foto (a peça `conferente` vale nesta conta) */ quem: boolean }
export interface PessoaDaFoto2712 { nome: string; nucleo: string; tipo: FichaDePersonagem['tipo']; canonica: string; genero: string | null; url: string; /** o que a leitura da folha viu */ visto: Figura2612 | null }
const MARCA = 'https://foto-na-queda.invalid/2712/cena-'
export const marcaDaFoto2712 = (cena: number): string => `${MARCA}${cena}`
export const semMarca2712 = (u: string | null | undefined): string | null => (u && !u.startsWith(MARCA) ? u : null)
export const temMarca2712 = (pedido: unknown): boolean => JSON.stringify(pedido ?? null).includes(MARCA)
/** Da hora em que o Gemini recusa até o pedido ao Kling 4: fazer e conferir as fotos, ao mesmo tempo. Quem ganha a vez da queda tem 90 s (GEMINI_QUEDA_ORFA_MS), e o envio leva até 10. */
export const PRAZO_DAS_FOTOS_NA_QUEDA_MS = 50_000
type Entrada = Record<string, unknown>
const planosDe = (e: Entrada): Array<Record<string, unknown>> => (Array.isArray(e.multi_prompt) ? (e.multi_prompt as Array<Record<string, unknown>>) : [])
const meioDe = (e: Entrada): string[] => (Array.isArray(e.middle_image_urls) ? (e.middle_image_urls as unknown[]).filter((u): u is string => typeof u === 'string') : [])
const USA_A_FOTO = /use middle keyframe (\d+)\./
/** O pedido da reserva com as fotos que saíram. `sem` e `com` são os dois que o montador do Kling 4 fez: sem as fotos, e com a marca de cada uma no lugar. A cena cuja foto não saiu volta ao texto dela no `sem`. */
export function reservaComFotos2712(sem: Entrada, com: Entrada, feitas: ReadonlyMap<string, string>): Entrada {
  const a = planosDe(sem), b = planosDe(com), doMeio = meioDe(com)
  if (typeof com.start_image_url !== 'string' || a.length !== b.length) return sem
  const meio: string[] = []
  const planos = b.map((plano, i) => {
    const texto = String(plano.prompt ?? ''), k = Number(USA_A_FOTO.exec(texto)?.[1] ?? 0), pedida = doMeio[k - 1]
    if (!k) return plano
    const url = semMarca2712(pedida) ?? feitas.get(pedida ?? '')
    if (!url) return a[i]
    meio.push(url)
    return { ...plano, prompt: texto.replace(USA_A_FOTO, `use middle keyframe ${meio.length}.`) }
  })
  return meio.length ? { ...com, multi_prompt: planos, middle_image_urls: meio } : sem
}
/** O que o registro guarda delas. `atrasadas`: os pedidos que a fal aceitou e não entregou no prazo. São pagos, e o número deles mostra lá quanto demoraram. */
export function prazoFotos3112(restanteMs: number, quantidade: number, margemMilliusd = Infinity) {
  const janela = Math.min(PRAZO_DAS_FOTOS_NA_QUEDA_MS, restanteMs - 10_000)
  return janela >= 20_000 && margemMilliusd >= Math.round(quantidade * PERSONAGEM_STILL_USD * 1000) ? janela : 0
}

export interface FotosNaQuedaNoEvento2712 { pedidas: number; feitas: number; ms: number; atrasadas?: string[] }
/** Faz e confere as fotos guardadas, todas ao mesmo tempo, e devolve só as aprovadas que chegaram no prazo. Nunca lança. */
export async function fazFotosNaQueda2712(pedidos: ReadonlyArray<FotoNaQueda2712>, deps: { fazer: (p: FotoNaQueda2712) => Promise<string | null>; conferir: (p: FotoNaQueda2712, url: string) => Promise<boolean> }, prazoMs = PRAZO_DAS_FOTOS_NA_QUEDA_MS): Promise<Map<string, string>> {
  const prontas = new Map<string, string>(); let relogio: ReturnType<typeof setTimeout> | undefined
  const todas = Promise.all(pedidos.map(async (p) => { try { const url = await deps.fazer(p); if (url && await deps.conferir(p, url)) prontas.set(p.marca, url) } catch { /* sem esta foto, a cena vai pelo texto */ } }))
  await Promise.race([todas, new Promise<void>((ok) => { relogio = setTimeout(ok, prazoMs) })]); clearTimeout(relogio)
  return new Map(prontas)
}
/** O pedido guardado para a queda: o de sempre, mais o que falta para fazer as fotos na hora. */
export interface ReservaGuardada2712 { com: Entrada; fotos: FotoNaQueda2712[]; /** a conta é da casa: a chave dos leitores novos vale */ casa: boolean }
const texto = (v: unknown): v is string => typeof v === 'string' && v.length > 0
export function lerReservaGuardada2712(v: unknown): ReservaGuardada2712 | null {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null, com = o?.com && typeof o.com === 'object' ? (o.com as Entrada) : null
  const fotos = Array.isArray(o?.fotos) ? (o.fotos as FotoNaQueda2712[]).filter((f) => !!f && texto(f.marca) && texto(f.prompt) && Array.isArray(f.folhas) && f.folhas.length > 0 && f.folhas.every((u) => texto(u) && u.startsWith('https://')) && Array.isArray(f.pessoas) && f.pessoas.length > 0) : []
  return com && fotos.length ? { com, fotos: fotos.slice(0, 4), casa: o?.casa === true } : null
}

// ═══ A conta do filme ═══
/** As fotos feitas com a folha, quantas delas estão no pedido que foi ao motor, e o que custaram. Medido em todas as contas: é o antes e o depois. */
export function contaDasFotos2712(feitas: ReadonlyArray<string>, entradas: unknown): { feitas: number; no_motor: number; usd: number } {
  const foi = JSON.stringify(entradas ?? null), fotos = [...new Set(feitas.filter(Boolean))]
  return { feitas: fotos.length, no_motor: fotos.filter((u) => foi.includes(JSON.stringify(u))).length, usd: Math.round(fotos.length * PERSONAGEM_STILL_USD * 100) / 100 }
}
