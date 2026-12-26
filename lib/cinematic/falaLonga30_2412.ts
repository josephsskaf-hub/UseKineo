// KINEO-FALA-LONGA-30-2412 [CEO 24/12] — fala entre personagens em 30 s: UM diálogo escrito para o filme inteiro, gravado em dois trechos de 15 s no
// Gemini Omni 1.2 (o motor que já fala no filme de 15 s). Regras desta etapa:
//   1. o corte cai entre duas FALAS inteiras: nenhuma frase atravessa a emenda, e o último segundo de cada trecho não tem fala;
//   2. os dois pedidos levam as MESMAS imagens de quem fala, na mesma ordem, e a MESMA frase de voz, letra por letra. O motor não tem campo de voz e
//      ignora o áudio de referência: a mesma voz é PEDIDA, não garantida. O ensaio diz isso e põe ao lado um clipe único de 30 s no Kling 4.0;
//   3. na emenda a imagem corta seco e o som dos dois trechos se cruza por até 0,3 s, sempre dentro do silêncio;
//   4. tudo ou nada: um trecho recusado (no envio ou depois) devolve o crédito. Não existe narrador nem outro motor de reserva aqui;
//   5. chave fechada: só a conta exata da casa. Cliente nunca entra, e nenhum preço muda.
// Puro: sem rede e sem banco. Quem chama o motor e o estorno é a rota.
import { contaDaCasaExata } from '@/lib/internalAccounts'
import type { FichaDePersonagem } from '@/lib/cinematic/folhaDePersonagem'
import { elencoDoDialogo2412, type MotivoDoFilmeFalado2412, type SecaoFalada2412 } from '@/lib/cinematic/dialogoVira2412'
import { CAUDA_DA_BOCA_2511, PALAVRAS_POR_SEGUNDO_2511, PISO_DO_PLANO_FALADO_2511, FIM_COM_FOLGA_2512, conferirFala2511, geminiFaladoDoKling4, lerFalas2511, nomesDaFala2511, vozDaFicha2511,
  type EntradaFaladaDoGemini, type LinhaDeFala2511 } from '@/lib/cinematic/falaDosPersonagens2511'
import { falasDoRoteiroSemElenco2511 } from '@/lib/cinematic/roteiroFalado2511'
import { escritaNaoLatina2511, textoDizMenor2511 } from '@/lib/cinematic/referenciaUnica2411'
import { GEMINI_OMNI_REF_MODEL, GEMINI_OMNI_REF_USD_PER_S_720P } from '@/lib/cinematic/geminiNaEsteira2511'
import { PERSONAGEM_FOLHA_USD } from '@/lib/cinematic/folhaDePersonagem'

export const FALA_LONGA_30_2412_VERSAO = 'fala_longa_30_2412_v1'
export type ModoFalaLonga2412 = 'off' | 'internal'
/** 'internal' = só a conta exata da casa; 'off' = o de antes, byte a byte. Não existe valor para cliente: abrir pede nota 8 no filme de 30 s e outra decisão. */
export const FALA_LONGA_30_2412: ModoFalaLonga2412 = 'internal'
export const falaLongaLigada2412 = (email: string | null | undefined, modo: ModoFalaLonga2412 = FALA_LONGA_30_2412): boolean => modo === 'internal' && contaDaCasaExata(email)

export const SEGUNDOS_DO_FILME_2412 = 30
export const SEGUNDOS_DO_TRECHO_2412 = 15
/** O fim de cada trecho sem fala: a última palavra nunca encosta na emenda. */
export const SILENCIO_NO_FIM_2412 = 1
export const PALAVRAS_MIN_DO_TRECHO_2412 = 12
/** O tempo de fala do trecho (15 s menos o silêncio do fim) a 3 palavras por segundo. */
export const PALAVRAS_MAX_DO_TRECHO_2412 = PALAVRAS_POR_SEGUNDO_2511 * (SEGUNDOS_DO_TRECHO_2412 - SILENCIO_NO_FIM_2412)
const PLANOS_POR_TRECHO = 6
/** As seções que o nosso escritor usa no filme falado de 30 s: quatro por trecho. */
export const SECOES_DO_FILME_30_2412 = ['HOOK', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'MICRO REWARD 4', 'MICRO REWARD 5', 'MICRO REWARD 6', 'PAYOFF'] as const

/** Este pedido é o filme falado de 30 s da casa? (O motor padrão: os outros têm a própria estrada.) */
export const falaLongaPedida2412 = (a: { voiceMode: unknown; segundos: unknown; padrao: boolean; email: string | null | undefined; modo?: ModoFalaLonga2412 }): boolean =>
  a.voiceMode === 'characters' && a.segundos === SEGUNDOS_DO_FILME_2412 && a.padrao && falaLongaLigada2412(a.email, a.modo)

const palavras = (t: string): number => String(t ?? '').trim().split(/\s+/u).filter(Boolean).length
const daLinha = (l: ReadonlyArray<LinhaDeFala2511>): number => l.reduce((n, x) => n + palavras(x.texto), 0)

/** O tempo de cada plano do trecho: o que as palavras pedem (no máximo 3 por segundo, no mínimo 2 s), 1 s de silêncio no último, e a sobra para quem
 *  fala mais. Inteiros que somam 15. Não cabe = null. */
export function temposDoTrecho2412(palavrasPorPlano: ReadonlyArray<number>): number[] | null {
  const n = palavrasPorPlano.length
  if (!n || n > PLANOS_POR_TRECHO) return null
  const d = palavrasPorPlano.map((w, i) => Math.max(PISO_DO_PLANO_FALADO_2511, Math.ceil(w / PALAVRAS_POR_SEGUNDO_2511)) + (i === n - 1 ? SILENCIO_NO_FIM_2412 : 0))
  let falta = SEGUNDOS_DO_TRECHO_2412 - d.reduce((a, b) => a + b, 0)
  if (falta < 0) return null
  const util = (i: number): number => d[i] - (i === n - 1 ? SILENCIO_NO_FIM_2412 : 0)
  for (; falta > 0; falta--) { // o segundo que sobra vai a quem está mais apertado
    let k = 0
    for (let i = 1; i < n; i++) if (palavrasPorPlano[i] / util(i) > palavrasPorPlano[k] / util(k)) k = i
    d[k]++
  }
  return d
}

/** A frase acabou? Reticências ficam no ar: na emenda não valem. */
export const fraseInteira2412 = (t: string): boolean => /[^.…][.!?]["'”’)]*$/u.test(String(t ?? '').trim())

export type PlanoFalado2412 = { cue: string; falas: LinhaDeFala2511[]; segundos: number }
export type TrechoFalado2412 = { planos: PlanoFalado2412[]; palavras: number }
export type PlanoDaFalaLonga2412 = { trechos: [TrechoFalado2412, TrechoFalado2412]; elenco: FichaDePersonagem[] }
export type MotivoDaFalaLonga2412 = MotivoDoFilmeFalado2412 | 'curto' | 'sem_corte' | 'estilo' | 'lingua' | 'quadro'

/** Onde o diálogo se divide: entre duas seções, com os dois lados cabendo em 15 s, a frase inteira antes do corte e as palavras o mais iguais possível. */
export function corteDaFalaLonga2412(porSecao: ReadonlyArray<{ palavras: number; fim: string }>): number | null {
  const total = porSecao.reduce((n, s) => n + s.palavras, 0)
  let melhor: { corte: number; peso: number } | null = null, antes = 0
  for (let c = 1; c < porSecao.length; c++) {
    antes += porSecao[c - 1].palavras
    const lados = [porSecao.slice(0, c), porSecao.slice(c)]
    if (!fraseInteira2412(porSecao[c - 1].fim)) continue
    if (Math.min(antes, total - antes) < PALAVRAS_MIN_DO_TRECHO_2412 || lados.some((l) => temposDoTrecho2412(l.map((s) => s.palavras)) === null)) continue
    const peso = Math.abs(total - 2 * antes)
    if (!melhor || peso < melhor.peso) melhor = { corte: c, peso }
  }
  return melhor?.corte ?? null
}

/** O roteiro inteiro lido: quem fala, onde corta e o que cada plano diz. Fora da régua = o motivo, antes de qualquer cobrança. */
export function planoDaFalaLonga2412(secoes: ReadonlyArray<SecaoFalada2412>, textoDoFilme: string, bicho: { estilizado: boolean } | null): PlanoDaFalaLonga2412 | { motivo: MotivoDaFalaLonga2412 } {
  const ditas = secoes.map((s) => String(s?.voiceover ?? '').trim())
  const lidas = ditas.length >= 2 && ditas.every(Boolean) ? falasDoRoteiroSemElenco2511(ditas) : null
  if (!lidas) return { motivo: 'sem_falas' }
  if (lidas.palavras < 2 * PALAVRAS_MIN_DO_TRECHO_2412) return { motivo: 'curto' }
  if (lidas.palavras > 2 * PALAVRAS_MAX_DO_TRECHO_2412) return { motivo: 'longo' }
  const semRotulo = ditas.map((d) => d.replace(/(^|[.!?…"”'’]\s*|\n\s*)\p{Lu}[\p{L}'’.-]*(?:\s+\p{Lu}[\p{L}'’.-]*){0,2}\s*:/gu, '$1 '))
  const corte = corteDaFalaLonga2412(semRotulo.map((t) => ({ palavras: palavras(t), fim: t })))
  if (corte === null) return { motivo: 'sem_corte' }
  // a descrição de quem fala mora na 1ª marca em que ele aparece, que pode ser do outro trecho: as duas leituras do elenco veem todas as marcas
  const marcas = secoes.map((s) => String(s?.pexelsQuery ?? '')).join('] [')
  const lados = [ditas.slice(0, corte), ditas.slice(corte)]
  const elenco: FichaDePersonagem[] = []
  for (const lado of lados) {
    const e = elencoDoDialogo2412(lado.map((voiceover, i) => ({ voiceover, pexelsQuery: i === 0 ? marcas : '' })), textoDoFilme, bicho)
    if ('motivo' in e) return e
    for (const f of e.elenco) if (!elenco.some((x) => x.nome.toLowerCase() === f.nome.toLowerCase())) elenco.push({ ...f, protagonista: elenco.length === 0 })
  }
  // as travas de DUAS pessoas valem para o filme, mesmo quando cada trecho só tem uma falando
  if (elenco.length > 2 || (elenco.length === 2 && (bicho?.estilizado || elenco.some((f) => f.tipo !== 'humano')))) return { motivo: 'muitos' }
  if (elenco.length === 2 && (textoDizMenor2511(textoDoFilme) || escritaNaoLatina2511(textoDoFilme))) return { motivo: 'menor' }
  const nomes = nomesDaFala2511(elenco.map((f) => [f.nome, f.nucleo]), elenco)
  const trechos: TrechoFalado2412[] = []
  for (let k = 0; k < 2; k++) {
    const l = lerFalas2511(lados[k], nomes, lados[k].length)
    if ('motivo' in l) return { motivo: l.motivo === 'fala_longa' ? 'longo' : 'sem_falas' }
    const tempos = temposDoTrecho2412(l.falas.map(daLinha))
    if (!tempos) return { motivo: 'longo' }
    trechos.push({ palavras: l.falas.reduce((n, x) => n + daLinha(x), 0),
      planos: l.falas.map((falas, i) => ({ falas, segundos: tempos[i], cue: cueSemFicha2412(String(secoes[k === 0 ? i : corte + i]?.pexelsQuery ?? ''), elenco) })) })
  }
  return { trechos: trechos as [TrechoFalado2412, TrechoFalado2412], elenco }
}

/** A marca do plano sem a ficha de quem fala (a imagem de referência já mostra a pessoa): "Keeper, a 62-year-old man in a navy coat, wipes the lens" → "Keeper wipes the lens". */
export function cueSemFicha2412(cue: string, elenco: ReadonlyArray<{ nome: string; canonica?: string }>): string {
  let t = cue.replace(/\s+/g, ' ').trim()
  for (const f of elenco) {
    const ficha = String(f.canonica ?? '').trim()
    const i = ficha.length > f.nome.length ? t.toLowerCase().indexOf(ficha.toLowerCase()) : -1
    if (i < 0) continue
    const resto = t.slice(i + ficha.length).replace(/^\s*[,;:]\s*/u, ' ')
    const repete = new RegExp(`^\\s*(?:and\\s+)?${f.nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(resto)
    t = `${t.slice(0, i)}${repete ? '' : t.slice(i, i + f.nome.length)}${resto}`.replace(/\s+/g, ' ').trim()
  }
  return t.replace(/^[\s,;:.]+|[\s,;:.]+$/gu, '')
}

/** O timbre escrito junto da voz da ficha: mais detalhe = menos espaço para o motor inventar outra voz no 2º trecho, e duas pessoas nunca com o mesmo timbre. */
const TIMBRE = ['low and warm, with an even, unhurried pace', 'lighter and crisp, with a steady pace'] as const
export const vozesDaFalaLonga2412 = (elenco: ReadonlyArray<FichaDePersonagem>, estilizado: boolean): string[] =>
  elenco.map((f, k) => `${vozDaFicha2511(f, estilizado, f.tipo !== 'humano')}, ${TIMBRE[k] ?? TIMBRE[0]}`)

/** O fecho dos dois pedidos. Igual nos dois, letra por letra, fora a 1ª frase (a metade). */
const METADE = ['This clip is the first half of one continuous 30-second scene.', 'This clip is the second half of one continuous 30-second scene and goes on from the first half without a new introduction.'] as const
const CONTINUIDADE = 'Both halves share the same place, the same light, the same time of day, the same clothes and the same voices. ' +
  'SOUND: the natural ambient sound of the place stays soft and even from the first frame to the last; no music, no sound effect at the start or at the end. ' +
  'TIMING: the first word starts just after the clip opens; the last word ends one second before the clip ends, and that last second has only the ambient sound, with every mouth closed. ' +
  'No subtitles, no captions and no text on the image.'

/** Os dois pedidos ao motor, prontos para o envio. `fotos[k]` = a imagem de `elenco[k]`. */
export function pedidosDaFalaLonga2412(a: { plano: PlanoDaFalaLonga2412; elenco: ReadonlyArray<FichaDePersonagem>; fotos: ReadonlyArray<string>; look: string; estilizado: boolean }): { pedidos: [EntradaFaladaDoGemini, EntradaFaladaDoGemini] } | { motivo: string } {
  const vozes = vozesDaFalaLonga2412(a.elenco, a.estilizado), nomes = a.elenco.map((f) => f.nome)
  const cita = (cue: string, nome: string): boolean => new RegExp(`(?<![\\p{L}\\p{N}])${nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(cue)
  const lugar = a.plano.trechos[0].planos[0].cue, look = a.look.replace(/\s+/g, ' ').trim()
  const prontos: EntradaFaladaDoGemini[] = []
  for (let k = 0; k < 2; k++) {
    const t = a.plano.trechos[k]
    const multi_prompt = t.planos.map((p) => {
      const noPlano = nomes.flatMap((n, r) => (p.falas.some((l) => l.ref === r) || cita(p.cue, n) ? [`@Image${r + 1} (${n})`] : []))
      return { duration: p.segundos, prompt: `${noPlano.join(' and ')}. ${p.cue}.${CAUDA_DA_BOCA_2511}` }
    })
    const g = geminiFaladoDoKling4({ duration: SEGUNDOS_DO_TRECHO_2412, resolution: '720p', aspect_ratio: '9:16', image_urls: [...a.fotos], multi_prompt }, nomes, t.planos.map((p) => p.falas), vozes,
      { fichas: a.elenco /* roupa e quadro em todo plano, como no filme de 15 s: as duas metades mostram a mesma pessoa */, tipos: a.elenco.map((f) => f.tipo), tempos: t.planos.map((p) => p.segundos) })
    if ('motivo' in g) return g
    prontos.push({ ...g.entrada, prompt: [g.entrada.prompt.replace(` ${FIM_COM_FOLGA_2512}`, '') /* o fecho abaixo já diz quando a fala acaba, nas duas metades */, `STYLE: ${look}.`, `${METADE[k]} The scene opened with: ${lugar}. ${CONTINUIDADE}`].join('\n') })
  }
  return { pedidos: prontos as [EntradaFaladaDoGemini, EntradaFaladaDoGemini] }
}

// ── o custo previsto (fornecedor), para a CEO decidir a gravação. Nada aqui é preço ao cliente.
/** Kling 4.0 com áudio, 720p, por segundo (fal.ai/models/kling/v4/reference-to-video, lido em 24/12/2026). */
export const KLING4_USD_POR_SEGUNDO_720P_2412 = 0.157
const MONTAGEM_USD = 0.33 // a mesma provisão do filme em blocos (OMNI_CUSTO_NAO_VIDEO_USD)
const usd = (n: number): number => Math.round(n * 100) / 100
export function custoDaFalaLonga2412(falantes: number): { gemini_dois_trechos: { motor_usd: number; total_usd: number }; kling4_clipe_unico: { motor_usd: number; total_usd: number } } {
  const resto = falantes * PERSONAGEM_FOLHA_USD + MONTAGEM_USD
  const g = SEGUNDOS_DO_FILME_2412 * GEMINI_OMNI_REF_USD_PER_S_720P, k = SEGUNDOS_DO_FILME_2412 * KLING4_USD_POR_SEGUNDO_720P_2412
  return { gemini_dois_trechos: { motor_usd: usd(g), total_usd: usd(g + resto) }, kling4_clipe_unico: { motor_usd: usd(k), total_usd: usd(k + resto) } }
}

/** O ensaio sem gasto: o texto de cada trecho, o pedido exato (com o lugar das imagens marcado), o custo previsto e o que NÃO está garantido. */
export function ensaioDaFalaLonga2412(plano: PlanoDaFalaLonga2412, elenco: ReadonlyArray<FichaDePersonagem>, look: string, estilizado: boolean): Record<string, unknown> {
  const fotos = elenco.map((_, k) => `https://imagem.invalid/quem-fala-${k + 1}`)
  const p = pedidosDaFalaLonga2412({ plano, elenco, fotos, look, estilizado })
  return {
    versao: FALA_LONGA_30_2412_VERSAO, veredito: 'motivo' in p ? 'FAIL' : 'PASS', ...('motivo' in p ? { motivo: p.motivo } : {}),
    quem_fala: elenco.map((f) => ({ nome: f.nome, ficha: f.canonica, tipo: f.tipo })), vozes: vozesDaFalaLonga2412(elenco, estilizado),
    trechos: plano.trechos.map((t, k) => ({ trecho: k + 1, segundos: SEGUNDOS_DO_TRECHO_2412, palavras: t.palavras,
      planos: t.planos.map((x) => ({ segundos: x.segundos, imagem: x.cue, falas: x.falas.map((l) => `${l.nome}: ${l.texto}`) })), ...('pedidos' in p ? { pedido: p.pedidos[k].prompt } : {}) })),
    motor: GEMINI_OMNI_REF_MODEL, custo_previsto: custoDaFalaLonga2412(elenco.length),
    mesma_voz: { garantida: false, porque: 'o motor não tem campo de voz e ignora áudio de referência; os dois pedidos levam a mesma imagem e a mesma frase de voz', garantiria: 'um clipe único de 30 s no Kling 4.0 (um só pedido, sem emenda) ou o voice_ids dele' },
    recusa: 'um trecho recusado devolve o crédito inteiro; não há narrador nem outro motor de reserva',
  }
}

// ── o envio: tudo ou nada. Quem envia, cancela e estorna é a rota.
export type EnvioDaFalaLonga2412 = { ids: [string, string]; models: [string, string] } | { motivo: string; trecho: 1 | 2; ambiguo: boolean }
export async function enviarFalaLonga2412(pedidos: readonly [EntradaFaladaDoGemini, EntradaFaladaDoGemini], deps: {
  enviar: (entrada: EntradaFaladaDoGemini) => Promise<{ requestId: string; model: string }>
  recusado: (erro: unknown) => boolean
  cancelar: (job: { requestId: string; model: string }) => Promise<unknown>
}): Promise<EnvioDaFalaLonga2412> {
  const aceitos: Array<{ requestId: string; model: string }> = []
  for (const entrada of pedidos) {
    try { aceitos.push(await deps.enviar(entrada)) } catch (erro) {
      for (const job of aceitos) await deps.cancelar(job).catch(() => null) // o trecho que já entrou na fila não serve sozinho
      return { motivo: deps.recusado(erro) ? 'gemini_recusou_no_envio' : 'sem_gemini', trecho: (aceitos.length + 1) as 1 | 2, ambiguo: !deps.recusado(erro) }
    }
  }
  return { ids: [aceitos[0].requestId, aceitos[1].requestId], models: [aceitos[0].model, aceitos[1].model] }
}

// ── o claim assinado: quem confere os clipes e quem monta leem só isto.
export type MarcaDaFalaLonga2412 = { versao: string; falas: [LinhaDeFala2511[][], LinhaDeFala2511[][]]; palavras: [number, number] }
export const marcaDaFalaLonga2412 = (p: PlanoDaFalaLonga2412): MarcaDaFalaLonga2412 => ({ versao: FALA_LONGA_30_2412_VERSAO,
  falas: [p.trechos[0].planos.map((x) => x.falas), p.trechos[1].planos.map((x) => x.falas)], palavras: [p.trechos[0].palavras, p.trechos[1].palavras] })
export function lerMarcaDaFalaLonga2412(resposta: unknown): MarcaDaFalaLonga2412 | null {
  const m = resposta && typeof resposta === 'object' ? (resposta as Record<string, unknown>).fala_longa_2412 as Partial<MarcaDaFalaLonga2412> | undefined : undefined
  return m && m.versao === FALA_LONGA_30_2412_VERSAO && Array.isArray(m.falas) && m.falas.length === 2 && m.falas.every((t) => Array.isArray(t) && t.some((p) => Array.isArray(p) && p.length > 0)) ? (m as MarcaDaFalaLonga2412) : null
}
/** Os dois trechos chegaram? Qualquer outra coisa não vira filme. */
export const falaLongaCompleta2412 = (urls: ReadonlyArray<unknown>, models: ReadonlyArray<unknown> | null | undefined): boolean =>
  urls.length === 2 && urls.every((u) => typeof u === 'string' && /^https:\/\/\S+$/.test(u)) && urls[0] !== urls[1] && Array.isArray(models) && models.length === 2 && models.every((m) => m === GEMINI_OMNI_REF_MODEL)

// ── a emenda. As palavras vêm do áudio de cada clipe (Whisper), no tempo do próprio clipe.
type PalavraNoTempo = { word: string; start: number; end: number; sentenceEnd?: boolean }
export const CRUZAMENTO_2412 = 0.3
const CRUZAMENTO_MIN = 0.04 // abaixo disso não há silêncio a dividir: corte seco, sem cruzar o som [volta do GPT 25/12: a 2ª fala entrava por cima da última palavra da 1ª]
const tres = (n: number): number => Math.round(n * 1000) / 1000
export type EmendaDaFalaLonga2412 = { clipes: [number, number]; cruzamento: number; inicio2: number; total: number }
/** O clipe tem mesmo perto de 15 s? Sem a duração lida no arquivo, não dá para montar: um de 7 s viraria 8 s de tela parada. */
export const duracaoDoTrecho2412 = (s: number | null | undefined): number | null => (typeof s === 'number' && Number.isFinite(s) && s >= SEGUNDOS_DO_TRECHO_2412 - 1 && s <= SEGUNDOS_DO_TRECHO_2412 + 1 ? tres(s) : null)

const letras = (w: string): string => String(w ?? '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, '')
/** A mesma palavra, com um erro pequeno de escuta ("Elias" / "Elyas")? */
function quaseIgual(a: string, b: string): boolean {
  if (a === b) return true
  const teto = Math.min(a.length, b.length) >= 5 ? 2 : Math.min(a.length, b.length) >= 3 ? 1 : 0
  if (!teto || Math.abs(a.length - b.length) > teto) return false
  let antes = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) { const agora = [i]; for (let j = 1; j <= b.length; j++) agora[j] = Math.min(antes[j] + 1, agora[j - 1] + 1, antes[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); antes = agora }
  return antes[b.length] <= teto
}
export type ConferenciaDoTrecho2412 = { nota: number; escritas: number; faltando: number; por_plano: number[]; fim: boolean; segundos: number | null; ok: boolean; motivo: 'mudo' | 'duracao' | 'incompleta' | 'plano_sem_fala' | 'sem_fim' | null }
/** O trecho veio INTEIRO? [volta do GPT 25/12: as 6 primeiras de 12 palavras passavam com nota 0,5, sem o desfecho] Três quartos das palavras, cada plano dito ao menos pela metade, e a última palavra lá. */
export function conferirTrecho2412(ditas: ReadonlyArray<string>, falas: ReadonlyArray<ReadonlyArray<LinhaDeFala2511>>, segundos: number | null | undefined): ConferenciaDoTrecho2412 {
  const achadas = (ate: number): { escritas: number; achou: number; nota: number } => { if (ate === 0) return { escritas: 0, achou: 0, nota: 0 }; const c = conferirFala2511(ditas, falas.slice(0, ate)); return { escritas: c.escritas, achou: c.escritas - c.faltando, nota: c.nota } }
  const marcos = Array.from({ length: falas.length + 1 }, (_, k) => achadas(k)), todo = marcos[falas.length]
  // quanto cada plano ACRESCENTA ao que foi ouvido: palavra repetida de outro plano não conta por este
  const por_plano = falas.map((_, k) => { const n = marcos[k + 1].escritas - marcos[k].escritas; return n ? Math.round(((marcos[k + 1].achou - marcos[k].achou) / n) * 100) / 100 : 1 })
  const ultima = letras(falas.flat().map((l) => l.texto).join(' ').trim().split(/\s+/).pop() ?? ''), fim = !!ultima && ditas.map(letras).filter(Boolean).slice(-3).some((w) => quaseIgual(w, ultima)), d = duracaoDoTrecho2412(segundos)
  const motivo = !ditas.length ? 'mudo' as const : d === null ? 'duracao' as const : todo.nota < 0.75 ? 'incompleta' as const : por_plano.some((n) => n < 0.5) ? 'plano_sem_fala' as const : !fim ? 'sem_fim' as const : null
  return { nota: todo.nota, escritas: todo.escritas, faltando: todo.escritas - todo.achou, por_plano, fim, segundos: d, ok: motivo === null, motivo }
}
/** Quanto os dois trechos se cobrem: até 0,3 s, só dentro do silêncio dos dois. Sem silêncio = corte seco. */
export function emendaDaFalaLonga2412(a: { palavras: readonly [ReadonlyArray<PalavraNoTempo>, ReadonlyArray<PalavraNoTempo>]; segundos: readonly [number, number] }): EmendaDaFalaLonga2412 {
  const [c1, c2] = a.segundos
  const fim1 = a.palavras[0].reduce((m, w) => Math.max(m, w.end), 0), ini2 = a.palavras[1].reduce((m, w) => Math.min(m, w.start), Infinity)
  const folga = tres(Math.min(CRUZAMENTO_2412, c1 - fim1, ini2)), cruzamento = folga >= CRUZAMENTO_MIN ? folga : 0
  const inicio2 = tres(c1 - cruzamento)
  return { clipes: [c1, c2], cruzamento, inicio2, total: tres(inicio2 + c2) }
}
/** As palavras dos dois trechos no relógio do filme. */
export const palavrasDoFilme2412 = <W extends PalavraNoTempo>(palavras: readonly [ReadonlyArray<W>, ReadonlyArray<W>], e: EmendaDaFalaLonga2412): W[] =>
  [...palavras[0], ...palavras[1].map((w) => ({ ...w, start: tres(w.start + e.inicio2), end: tres(w.end + e.inicio2) }))]
