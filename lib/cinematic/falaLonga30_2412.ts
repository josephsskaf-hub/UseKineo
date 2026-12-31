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
import { textoDoCenario2612, type Cenario2612 } from '@/lib/cinematic/cenarioDoFalado2612' // KINEO-CENARIO-DO-FALADO-2612
import { elencoDoDialogo2412, type MotivoDoFilmeFalado2412, type SecaoFalada2412 } from '@/lib/cinematic/dialogoVira2412'
import { CAUDA_DA_BOCA_2511, PALAVRAS_POR_SEGUNDO_2511, PISO_DO_PLANO_FALADO_2511, FIM_COM_FOLGA_2512, geminiFaladoDoKling4, lerFalas2511, nomesDaFala2511, vozDaFicha2511,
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
export const vozesDaFalaLonga2412 = (elenco: ReadonlyArray<FichaDePersonagem>, estilizado: boolean, herdadas?: ReadonlyMap<string, string>): string[] =>
  elenco.map((f, k) => herdadas?.get(f.nome.normalize('NFC').toLowerCase()) ?? `${vozDaFicha2511(f, estilizado, f.tipo !== 'humano')}, ${TIMBRE[k] ?? TIMBRE[0]}`)

/** O fecho dos dois pedidos. Igual nos dois, letra por letra, fora a 1ª frase (a metade). */
const METADE = ['This clip is the first half of one continuous 30-second scene.', 'This clip is the second half of one continuous 30-second scene and goes on from the first half without a new introduction.'] as const
const CONTINUIDADE = 'Both halves share the same place, the same light, the same time of day, the same clothes and the same voices. ' +
  'SOUND: the natural ambient sound of the place stays soft and even from the first frame to the last; no music, no sound effect at the start or at the end. ' +
  'TIMING: the first word starts just after the clip opens; the last word ends one second before the clip ends, and that last second has only the ambient sound, with every mouth closed. ' +
  'No subtitles, no captions and no text on the image.'

/** Os dois pedidos ao motor, prontos para o envio. `fotos[k]` = a imagem de `elenco[k]`. */
export function pedidosDaFalaLonga2412(a: { vozesDoEpisodio?: ReadonlyMap<string, string>; plano: PlanoDaFalaLonga2412; elenco: ReadonlyArray<FichaDePersonagem>; fotos: ReadonlyArray<string>; look: string; estilizado: boolean; /** KINEO-CENARIO-DO-FALADO-2612 — o lugar e os objetos, iguais nas duas metades, e a foto do lugar vazio */ cenario?: Cenario2612 | null; fotoDoLugar?: string | null }): { pedidos: [EntradaFaladaDoGemini, EntradaFaladaDoGemini] } | { motivo: string } {
  const vozes = vozesDaFalaLonga2412(a.elenco, a.estilizado, a.vozesDoEpisodio), nomes = a.elenco.map((f) => f.nome)
  const cita = (cue: string, nome: string): boolean => new RegExp(`(?<![\\p{L}\\p{N}])${nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(cue)
  const lugar = a.plano.trechos[0].planos[0].cue, look = a.look.replace(/\s+/g, ' ').trim()
  const fotoDoLugar = a.cenario?.lugar && a.fotoDoLugar ? a.fotoDoLugar : null, cenario = textoDoCenario2612(a.cenario, fotoDoLugar ? a.fotos.length : null) // KINEO-CENARIO-DO-FALADO-2612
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
    prontos.push({ ...g.entrada, ...(fotoDoLugar ? { image_urls: [...g.entrada.image_urls, fotoDoLugar] } : {}), prompt: [g.entrada.prompt.replace(` ${FIM_COM_FOLGA_2512}`, '') /* o fecho abaixo já diz quando a fala acaba, nas duas metades */, `STYLE: ${look}.`, ...(cenario ? [cenario] : []), `${METADE[k]} The scene opened with: ${lugar}. ${CONTINUIDADE}`].join('\n') })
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
export function ensaioDaFalaLonga2412(plano: PlanoDaFalaLonga2412, elenco: ReadonlyArray<FichaDePersonagem>, look: string, estilizado: boolean, cenario: Cenario2612 | null = null, vozesDoEpisodio?: ReadonlyMap<string, string>): Record<string, unknown> {
  const fotos = elenco.map((_, k) => `https://imagem.invalid/quem-fala-${k + 1}`)
  const p = pedidosDaFalaLonga2412({ vozesDoEpisodio, plano, elenco, fotos, look, estilizado, cenario, fotoDoLugar: cenario?.lugar ? 'https://imagem.invalid/lugar-vazio' : null })
  return {
    versao: FALA_LONGA_30_2412_VERSAO, veredito: 'motivo' in p ? 'FAIL' : 'PASS', ...('motivo' in p ? { motivo: p.motivo } : {}),
    quem_fala: elenco.map((f) => ({ nome: f.nome, ficha: f.canonica, tipo: f.tipo })), vozes: vozesDaFalaLonga2412(elenco, estilizado, vozesDoEpisodio),
    cenario: cenario ?? 'não lido: os dois pedidos levam só a frase que abre a história', // KINEO-CENARIO-DO-FALADO-2612
    trechos: plano.trechos.map((t, k) => ({ trecho: k + 1, segundos: SEGUNDOS_DO_TRECHO_2412, palavras: t.palavras,
      planos: t.planos.map((x) => ({ segundos: x.segundos, imagem: x.cue, falas: x.falas.map((l) => `${l.nome}: ${l.texto}`) })), ...('pedidos' in p ? { pedido: p.pedidos[k].prompt } : {}) })),
    motor: GEMINI_OMNI_REF_MODEL, custo_previsto: custoDaFalaLonga2412(elenco.length + (cenario?.lugar ? 1 : 0) /* a foto do lugar custa o mesmo que um retrato */),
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

const NUMEROS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
const DEZENAS = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' '), ORDINAIS = ' first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ')
/** O algarismo como se fala, até 9999; 1100 a 1999 e 2010 a 2099 como ano ("nineteen ninety nine"). [volta do GPT 26/12, e a sonda: a transcrição escreve "45", "$20", "1999", e o fim da fala não batia] */
function porExtenso(d: string): string[] {
  const n = Number(d)
  if (/^0+$/.test(d) && d.length > 1) return [] // "7:00"
  if (!Number.isInteger(n) || d.length > 4) return [d]
  if (n <= 20) return [NUMEROS[n]]
  if (n < 100) return [DEZENAS[Math.floor(n / 10)], ...(n % 10 ? [NUMEROS[n % 10]] : [])]
  const resto = (r: number): string[] => (r ? porExtenso(String(r)) : [])
  if (n < 1000) return [NUMEROS[Math.floor(n / 100)], 'hundred', ...resto(n % 100)]
  if ((n >= 1100 && n < 2000) || (n >= 2010 && n < 2100)) return [...porExtenso(String(Math.floor(n / 100))), ...(n % 100 === 0 ? ['hundred'] : n % 100 < 10 ? ['oh', NUMEROS[n % 100]] : porExtenso(String(n % 100)))]
  return [...porExtenso(String(Math.floor(n / 1000))), 'thousand', ...resto(n % 1000)]
}
/** Formas escritas da mesma fala. À esquerda a que a transcrição usa; à direita a que se compara. */
const MESMA_FALA: ReadonlyArray<readonly [RegExp, string]> = [[/(?<=\d),(?=\d{3}(?!\d))/gu, ''], [/[$](\d+(?:\.\d+)?)/gu, '$1 dollars'], [/£(\d+)/gu, '$1 pounds'], [/€(\d+)/gu, '$1 euros'], [/(\d)\s*%/gu, '$1 percent'], [/\bper cent\b/gu, 'percent'], [/\bmr\b\.?/gu, 'mister'], [/\bdr\b\.?/gu, 'doctor'], [/\bmrs\b\.?/gu, 'missus'],
  [/\bgonna\b/gu, 'going to'], [/\bwanna\b/gu, 'want to'], [/\bgotta\b/gu, 'got to'], [/\bgimme\b/gu, 'give me'], [/\blemme\b/gu, 'let me'], [/'cause\b|\bcuz\b/gu, 'because'], [/\beveryday\b/gu, 'every day'], [/\ba(?:l|ll)right\b/gu, 'all right'], [/\bgoodnight\b/gu, 'good night'], [/\bgood-bye\b|\bgood bye\b/gu, 'goodbye'], [/\banymore\b/gu, 'any more'], [/\bsomeday\b/gu, 'some day'], [/\ba (?=hundred\b|thousand\b)/gu, 'one '], [/(?<=\bhundred|\bthousand) and\b/gu, '']]
/** Inglês britânico e americano: "cancelled" / "canceled", "theatre" / "theater", "analyse" / "analyze", "defence" / "defense". */
const BRITANICO: ReadonlyArray<readonly [RegExp, string]> = [[/^((?:un)?(?:cancel|travel|model|label|signal|fuel|duel|counsel|quarrel|level|marvel|panel|pedal|shovel|tunnel|channel|total|rival|equal|dial|initial|jewel|bevel|chisel|funnel|grovel|libel|snivel|swivel|towel|unravel|ravel))l(?=(?:ed|ing|er|ers|or|ors|ery)$)/u, '$1'], [/(?<=\p{L}{2})our(?=s$|$|ed$|ing$|ite$|ites$|ful$|less$|able$|hood$)/u, 'or'], [/is(?=(?:e|es|ed|ing|er|ers|ation|ations)$)/u, 'iz'], [/lys(?=(?:e|es|ed|ing)$)/u, 'lyz'],
  [/^(cent|theat|met|lit|fib|meag|somb|spect|lust|calib|sab)re(?=s?$)/u, '$1er'], [/^(defen|offen|licen|preten)c(?=es?$)/u, '$1s'], [/^(catalog|dialog|analog|monolog|epilog|prolog)ue(?=s?$)/u, '$1'], [/^(program)me(?=s?$)/u, '$1'], [/^(enrol|fulfil|instil|distil)(?=s?$)/u, '$1l'], [/^(skil|wil)ful/u, '$1lful'], [/^(m)ou(ld|lt)/u, '$1o$2'], [/^plough/u, 'plow'], [/^cheque/u, 'check'], [/^tyre/u, 'tire'], [/^kerb/u, 'curb'], [/^aeroplane/u, 'airplane'], [/^moustache/u, 'mustache'], [/^pyjama/u, 'pajama'], [/^storey/u, 'story'], [/^sceptic/u, 'skeptic'], [/^judgement/u, 'judgment'], [/^acknowledgement/u, 'acknowledgment'], [/^ageing$/u, 'aging'], [/^whiskey/u, 'whisky'], [/^cosy/u, 'cozy'], [/^(learn|burn|spoil|dream|lean|spell?|smell?|leap)t$/u, '$1ed'], [/^woollen/u, 'woolen'], [/^draught/u, 'draft'], [/^sulph/u, 'sulf'], [/^manoeuvre/u, 'maneuver'], [/^grey/u, 'gray']]
const umaEscrita = (w: string): string => { const x = MESMO_SOM.get(w) ?? BRITANICO.reduce((p, [de, para]) => p.replace(de, para), w); return MESMO_SOM.get(x) ?? x }
/** Palavras de som igual ou de grafia dupla: a transcrição escolhe uma, e as duas são a mesma fala [volta do Gemini 26/12: "grey" / "gray", "here" / "hear"]. "no" e "know" ficam de fora: negação não se troca. */
const MESMO_SOM = new Map('here hear|there their theyre|to too two|your youre|its itis|by buy bye|sea see|son sun|one won|for four|ate eight|new knew|night knight|whole hole|wait weight|week weak|piece peace|meet meat|right write|grey gray|theater theatre|center centre|okay ok|mom mum|toward towards|hour our|wood would|road rode|threw through|wear where ware|flower flour|tale tail|made maid|blue blew'.split('|').flatMap((g) => { const p = g.split(' '); return p.slice(1).map((w): [string, string] => [w, p[0]]) }))
/** Ênfase que a escuta come ou acrescenta sem mudar o que foi dito. Lista curta de propósito [volta do GPT 26/12]: "not just", "not really", "not quite" e "not well" mudam o sentido, então ali a palavra conta. */
const ENFASE = /^(?:really|even|actually|oh|ah|uh|um)$/
const contaNoSentido = (w: string, anterior: string | undefined): boolean => !ENFASE.test(w) || (w === 'really' && NEGACAO.test(anterior ?? ''))
const semEnfase = (l: ReadonlyArray<string>): string[] => l.filter((w, n) => contaNoSentido(w, l[n - 1]))
/** As palavras como se ouvem: "don't" = "do not", "I'm" = "i am", "12" = "twelve". A transcrição escolhe uma das formas; a conferência não pode depender disso. */
const cruas2412 = (t: string): string[] => MESMA_FALA.reduce((p, [de, para]) => p.replace(de, para), String(t ?? '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’‘]/gu, "'"))
  .replace(/\bwon't\b/gu, 'will not').replace(/\bcan't\b|\bcannot\b/gu, 'can not').replace(/\bshan't\b/gu, 'shall not').replace(/n't\b/gu, ' not').replace(/\blet's\b/gu, 'let us').replace(/\b(it|he|she|that|there|what|who|here|where|how|this)'s\b/gu, '$1 is').replace(/\bi'm\b/gu, 'i am').replace(/'re\b/gu, ' are').replace(/'ll\b/gu, ' will').replace(/'ve\b/gu, ' have')
  .split(/[^\p{L}\p{N}']+/u).map((w) => w.replace(/'/gu, '')).filter(Boolean).flatMap((w) => (/^\d+$/.test(w) ? porExtenso(w) : /^\d{1,2}(?:st|nd|rd|th)$/.test(w) ? [...(Number.parseInt(w) > 20 && Number.parseInt(w) % 10 ? [DEZENAS[Math.floor(Number.parseInt(w) / 10)], ORDINAIS[Number.parseInt(w) % 10]] : [ORDINAIS[Number.parseInt(w)] ?? w])] : [w]))
export const ouvidas2412 = (t: string): string[] => cruas2412(t).map(umaEscrita)
/** Palavra solta com maiúscula que não é nome: "Listen!", "Wait." */
const CHAMADO = /^(?:listen|wait|stop|look|please|help|hurry|careful|quiet|never|always|maybe|really|what|where|when|hello|goodbye|sorry|thanks|silence|enough|open|close|leave|stay|come|good|great|right|fine|okay|then|this|that|there|here)$/iu
/** Palavra de ligação que abre frase: não é nome. */
const ABRE_FRASE = /^(?:the|and|but|she|they|you|his|her|our|your|their|its|these|those|every|each|some|all|any|one|two|three|when|while|after|before|because|since|until|once|now|today|tonight|tomorrow|yesterday|maybe|still|just|even|only|not|who|why|how|which|did|does|has|have|had|can|could|will|would|should|must|are|was|were|let|yes|for|from|with|without|into|under|over|there|nobody|nothing|somebody|someone|everyone|everybody|something|everything)$/iu
const NEGACAO = /^(?:not|no|never|nobody|nothing|none|nor|neither|nowhere|without)$/
/** A mesma palavra? Igual, ou a mesma com terminação de tempo ou plural ("open" / "opens"). Nome próprio também aceita um erro pequeno de escuta ("Elias" / "Elyas"). Letra parecida não basta:
 *  "locked" e "unlocked" têm duas letras de diferença e dizem o contrário [volta do GPT 25/12]. */
type NomesDoFilme = ReadonlySet<string> & { doFilme?: ReadonlySet<string>; /** palavra com maiúscula no começo da frase: pode ser nome ("Mara saved Mira"). Só proíbe troca, nunca dá folga. */ noComeco?: ReadonlySet<string> }
function mesmaPalavra(e: string, d: string, nomes: ReadonlySet<string>): boolean {
  if (e === d) return true
  // "Luca" e "Lucas" são duas pessoas, não o plural de uma: entre nomes do filme, nem a terminação tem folga [ressalva do GPT 26/12]
  const filme = nomes as NomesDoFilme, nomeDoFilme = (w: string): boolean => nomes.has(w) || filme.noComeco?.has(w) === true
  if (nomeDoFilme(e) && nomeDoFilme(d)) return false
  const [c, l] = e.length <= d.length ? [e, d] : [d, e]
  if (c.length >= 3 && l.startsWith(c) && /^(?:s|es|d|ed|ing)$/.test(l.slice(c.length))) return true
  const som = (w: string): string => w.replace(/^ph/, 'f').replace(/^[ckq]/, 'k').replace(/^[sz]/, 's').replace(/^[gj]/, 'j')[0] ?? ''
  // palavra que o roteiro do FILME escreve é ela mesma, não uma grafia torta de outra: "Mara" e "Mira" são duas pessoas, mesmo quando uma só aparece no começo da frase ou na outra metade [voltas do GPT 26/12]
  if ((nomes as NomesDoFilme).doFilme?.has(d)) return false
  if (!nomes.has(e) || c.length < 3 || som(e) !== som(d) || l.length - c.length > 2) return false
  let antes = Array.from({ length: d.length + 1 }, (_, k) => k)
  for (let k = 1; k <= e.length; k++) { const agora = [k]; for (let m = 1; m <= d.length; m++) agora[m] = Math.min(antes[m] + 1, agora[m - 1] + 1, antes[m - 1] + (e[k - 1] === d[m - 1] ? 0 : 1)); antes = agora }
  return antes[d.length] <= (c.length >= 5 ? 2 : 1)
}
const OPOSTOS = 'open close|opened closed|on off|in out|up down|alive dead|true false|always never|everybody nobody|everyone nobody|before after|left right|win lose|won lost|love hate|safe dangerous|yes no|friend enemy|first last|more less|with without|stay leave|start stop|come go|buy sell|bought sold|here there|live die|lived died|lives dies|remember forget|remembered forgot|accept refuse|trust doubt|right wrong|good bad|better worse|best worst|give take|gave took|full empty|light dark|hot cold|strong weak|old new|old young|big small|early late|above below|inside outside|push pull|day night|find lose|found lost|save kill|saved killed|help hurt|truth lie|guilty innocent|rich poor|many few|everything nothing|everywhere nowhere|now later|today tomorrow|today yesterday'.split('|').map((p) => p.split(' ').map(umaEscrita)) // na mesma grafia em que a fala é lida: "buy" vira "by"
/** Uma palavra diz o contrário da outra? Prefixo de negação ("unlocked", "impossible", "disagree"), "-ful" e "-less", ou um par da lista. */
const contrario = (a: string, b: string): boolean => {
  const [c, l] = a.length <= b.length ? [a, b] : [b, a]
  return (c.length >= 3 && l.endsWith(c) && /^(?:un|in|im|il|ir|dis|non|mis)$/.test(l.slice(0, l.length - c.length))) || (/(?:ful|less)$/.test(a) && /(?:ful|less)$/.test(b) && a !== b && a.replace(/(?:ful|less)$/, '') === b.replace(/(?:ful|less)$/, '')) || OPOSTOS.some(([x, y]) => (a === x && b === y) || (a === y && b === x))
}
/** Troca de escuta defensável em palavra curta: a mesma 1ª letra, e uma letra de diferença ("run" / "ran") ou uma dentro da outra ("go" / "glow"). */
function soaParecido(a: string, b: string): boolean {
  if (!a || a[0] !== b[0] || Math.abs(a.length - b.length) > 2) return false
  const [c, l] = a.length <= b.length ? [a, b] : [b, a]; let k = 0
  for (const x of l) if (x === c[k]) k++
  return k === c.length || (a.length === b.length && [...a].filter((x, n) => x !== b[n]).length === 1)
}
/** Quantas palavras escritas foram achadas NA ORDEM, uma por vez, para cada começo do texto: [0 palavras, a 1ª, as 2 primeiras, …]. */
function achadasNaOrdem(escritas: ReadonlyArray<string>, ditas: ReadonlyArray<string>, nomes: ReadonlySet<string>): number[] {
  let antes = new Array<number>(ditas.length + 1).fill(0)
  const por = [0]
  for (const e of escritas) {
    const agora = [0]
    for (let k = 1; k <= ditas.length; k++) agora[k] = mesmaPalavra(e, ditas[k - 1], nomes) ? Math.max(antes[k - 1] + 1, antes[k], agora[k - 1]) : Math.max(antes[k], agora[k - 1])
    antes = agora; por.push(antes[ditas.length])
  }
  return por
}
/** Quantas palavras separam o escrito do ouvido (a mais, a menos ou trocadas)? */
function distanciaDaFala(escrito: ReadonlyArray<string>, ouvido: ReadonlyArray<string>, nomes: ReadonlySet<string>): number {
  let antes = Array.from({ length: ouvido.length + 1 }, (_, k) => k)
  for (let k = 1; k <= escrito.length; k++) { const agora = [k]; for (let m = 1; m <= ouvido.length; m++) agora[m] = Math.min(antes[m] + 1, agora[m - 1] + 1, antes[m - 1] + (mesmaPalavra(escrito[k - 1], ouvido[m - 1], nomes) || soaParecido(escrito[k - 1], ouvido[m - 1]) ? 0 : 1)); antes = agora }
  return antes[ouvido.length]
}
/** Com negação no texto, o trecho inteiro é alinhado: cada frase com negação ouvida INTEIRA, palavra por palavra, e o que há ANTES, ENTRE e DEPOIS delas ouvido no mesmo lugar, com uma palavra de folga a cada três.
 *  [voltas do GPT 26/12: o "not" que muda de verbo; "I will not save him. I will save her." trocado; "I will not go back there. I will go back there." em ordem invertida] E nenhuma negação a mais. */
function negacaoNoLugar(frases: ReadonlyArray<ReadonlyArray<string>>, noAudio: ReadonlyArray<string>, nomes: ReadonlySet<string>): boolean {
  const quantas = (l: ReadonlyArray<string>): number => l.filter((w) => NEGACAO.test(w)).length, total = frases.reduce((n, f) => n + quantas(f), 0)
  if (!total) return true
  const ditas = semEnfase(noAudio), bate = (e: ReadonlyArray<string>, de: number, ate: number): boolean => distanciaDaFala(e, ditas.slice(de, ate), nomes) <= Math.floor(e.length / 3)
  // a palavra anterior é a do trecho inteiro, também no começo da frase: o áudio não tem ponto [volta do GPT 26/12: "…he said no. Really?" ouvido igual voltava]
  let de = 0, entre: string[] = [], anterior: string | undefined
  for (const crua of frases) {
    const f: string[] = []; for (const w of crua) { if (contaNoSentido(w, anterior)) f.push(w); anterior = w }
    if (!quantas(f)) { entre.push(...f); continue }
    let k = de
    while (k + f.length <= ditas.length && !(bate(entre, de, k) && f.every((w, n) => mesmaPalavra(w, ditas[k + n], nomes) || (n === f.length - 1 && w.length <= 3 && soaParecido(w, ditas[k + n]))))) k++
    if (k + f.length > ditas.length) return false
    de = k + f.length; entre = []
  }
  return bate(entre, de, ditas.length)
}
/** UMA regra para o que decide o sentido [conselho da CEO e voltas do GPT 26/12]: as palavras escritas e as ouvidas são alinhadas do jeito mais barato, e esse alinhamento não pode tocar em NÚMERO nem em NEGAÇÃO (a mais, a menos
 *  ou trocado), nem trocar uma palavra pela CONTRÁRIA ou um NOME por outro. Se só dá para poupar essas palavras pagando mais caro, a fala dita é outra: "$2" por "$4" com um "to" por perto, "Open the door. Close the window."
 *  invertido, "Mara saved Elias" ao contrário. Só depois disso vale a folga de palavra. Som igual é a mesma palavra ("two" / "to"), mas no lugar dela. */
const UNIDADE = new Set('hundred thousand million billion dollar dollars euro euros pound pounds cent cents percent second seconds minute minutes hour hours day days week weeks month months year years mile miles meter meters foot feet people men women child children times'.split(' '))
const NUMERO = new Set([...NUMEROS, ...DEZENAS, ...ORDINAIS, 'hundred', 'thousand', 'million', 'billion', 'dozen', 'half', 'double', 'twice'].filter((w) => w && w !== 'one' && w !== 'second'))
function sentidoAlinhado(escrito: string, ouvido: string, nomes: ReadonlySet<string>): boolean {
  type Palavra = { w: string; fixa: boolean }
  const ler = (t: string): Palavra[] => { const l = cruas2412(t); return l.map((w, n) => ({ w: umaEscrita(w), fixa: NEGACAO.test(w) || NUMERO.has(w) || /^\d+$/.test(w) || (w === 'one' && (UNIDADE.has(l[n + 1] ?? '') || DEZENAS.includes(l[n - 1] ?? '-'))) })) }
  const e = ler(escrito), d = ler(ouvido), lista = [...nomes], nome = (w: string): string | null => lista.find((n) => n === w) ?? lista.find((n) => mesmaPalavra(n, w, nomes)) ?? ((nomes as NomesDoFilme).noComeco?.has(w) ? w : null)
  const proibida = (a: Palavra, b: Palavra): boolean => { if (a.fixa || b.fixa || contrario(a.w, b.w)) return true; const x = nome(a.w), y = nome(b.w); return x !== null && y !== null && x !== y }
  // [custo livre, custo sem tocar no que é fixo]
  const soma = (c: readonly [number, number], livre: number, preso: number): [number, number] => [c[0] + livre, c[1] + preso], menor = (...l: ReadonlyArray<readonly [number, number]>): [number, number] => [Math.min(...l.map((c) => c[0])), Math.min(...l.map((c) => c[1]))]
  let linha: Array<[number, number]> = [[0, 0]]
  for (const y of d) linha.push(soma(linha[linha.length - 1], 1, y.fixa ? Infinity : 1))
  for (const x of e) {
    const nova: Array<[number, number]> = [soma(linha[0], 1, x.fixa ? Infinity : 1)]
    d.forEach((y, k) => { const igual = mesmaPalavra(x.w, y.w, nomes); nova.push(menor(soma(linha[k], igual ? 0 : 1, igual ? 0 : proibida(x, y) ? Infinity : 1), soma(linha[k + 1], 1, x.fixa ? Infinity : 1), soma(nova[k], 1, y.fixa ? Infinity : 1))) })
    linha = nova
  }
  const [livre, preso] = linha[d.length]
  return preso <= livre
}
/** "I trust you" por "you trust I", "He lost…, she found…" trocados: os mesmos pronomes em outra ordem. Um só trocado ("he" / "she") a escuta confunde, e segue com a folga. */
const PRONOME = new Set('i you he she we they me him her us them my your his our their mine yours hers ours theirs'.split(' ').map(umaEscrita))
const pronomesNaOrdem = (escritas: ReadonlyArray<string>, ditas: ReadonlyArray<string>): boolean => { const [e, d] = [escritas, ditas].map((l) => l.filter((w) => PRONOME.has(w))); return e.join(' ') === d.join(' ') || [...e].sort().join(' ') !== [...d].sort().join(' ') }
export type ConferenciaDoTrecho2412 = { nota: number; escritas: number; faltando: number; por_plano: number[]; fim: boolean; negacao: boolean; segundos: number | null; ok: boolean; motivo: 'mudo' | 'duracao' | 'incompleta' | 'plano_sem_fala' | 'sem_fim' | 'negacao' | null }
/** O trecho veio INTEIRO? Três quartos das palavras; cada plano dito ao menos pela metade; a ÚLTIMA FRASE achada em ordem depois de tudo o que vem antes, com a última palavra dela; e as mesmas negações, nem uma
 *  a menos nem a mais. [voltas do GPT 25/12: 6 de 12 palavras passavam; e "I told you to run. Do not run!" cortado no 1º "run" passava dizendo o contrário] */
export function conferirTrecho2412(ditasNoAudio: ReadonlyArray<string>, falas: ReadonlyArray<ReadonlyArray<LinhaDeFala2511>>, segundos: number | null | undefined, /** as falas do filme inteiro, com a outra metade */ filme: ReadonlyArray<LinhaDeFala2511> = []): ConferenciaDoTrecho2412 {
  const ditas = ouvidas2412(ditasNoAudio.join(' ')), planos = falas.map((p) => ouvidas2412(p.map((l) => l.texto).join(' '))), escritas = planos.flat()
  // nome próprio: quem fala, e a palavra com maiúscula no meio da frase
  const textos = falas.flat(), nomes = new Set(textos.flatMap((l) => [...ouvidas2412(l.nome), ...[...l.texto.matchAll(/(?<![.!?…]["'”’)]*\s*)(?<=\S\s+)\p{Lu}\p{L}+|\p{Lu}\p{L}+(?=,)|(?<![^.!?…\s]\s*)\p{Lu}\p{L}{3,}(?=[.!?])/gu)].map((m) => m[0]).filter((x) => !CHAMADO.test(x)).flatMap((x) => ouvidas2412(x))]))
  Object.assign(nomes, { doFilme: new Set([...escritas, ...filme.flatMap((l) => ouvidas2412(`${l.nome}. ${l.texto}`)), ...textos.flatMap((l) => ouvidas2412(l.nome))]),
    noComeco: new Set([...textos, ...filme].flatMap((l) => [...l.texto.matchAll(/(?:^|[.!?…]['"”’)]*\s+)['"“‘(]*(\p{Lu}\p{L}{2,})/gu)].map((m) => m[1]).filter((w) => !CHAMADO.test(w) && !ABRE_FRASE.test(w)).flatMap((w) => ouvidas2412(w)))) })
  const por = achadasNaOrdem(escritas, ditas, nomes), achou = por[escritas.length], nota = escritas.length ? Math.round((achou / escritas.length) * 1000) / 1000 : 0
  // quanto cada plano ACRESCENTA ao que foi ouvido: a palavra repetida que já contou por outro plano não conta de novo
  let em = 0; const por_plano = planos.map((p) => { const de = em; em += p.length; return p.length ? Math.round(((por[em] - por[de]) / p.length) * 100) / 100 : 1 })
  const frases = textos.map((l) => l.texto).join(' ').trim().split(/(?<=[.!?…]["'”’)]*)\s+/u), final = ouvidas2412(frases[frases.length - 1] ?? ''), n = escritas.length
  // O FIM bate até a última palavra OUVIDA: as últimas palavras escritas contra as últimas ouvidas, e tirar a última ouvida tem de fazer falta. "Do not run! Run!" e "Do not run! Okay." não passam
  const cauda = escritas.slice(-Math.max(final.length, 6)), ouvida = ditas.slice(-(cauda.length + 1)), ultima = final[final.length - 1] ?? ''
  const daCauda = achadasNaOrdem(cauda, ouvida, nomes), naCauda = (d: ReadonlyArray<string>): number => achadasNaOrdem(cauda, d, nomes)[cauda.length], comTudo = daCauda[cauda.length], semUltima = naCauda(ouvida.slice(0, -1)), daFinal = por[n] - por[n - final.length]
  const folga = (l: number): number => (l >= 5 ? 1 : 0)
  // palavra final de até 3 letras ("go") a escuta troca fácil ("glow"): vale se TODO o resto foi achado em ordem e a palavra no lugar dela SOA parecido. "Do not run" ouvido "Do not stop" não
  const curtaTrocada = final.length >= 3 && ultima.length <= 3 && soaParecido(ultima, ditas[ditas.length - 1] ?? '') && comTudo === semUltima && semUltima === cauda.length - 1 && daFinal === final.length - 1
  const fim = final.length > 0 && (curtaTrocada || comTudo === semUltima + 1 && comTudo === daCauda[cauda.length - 1] + 1 && comTudo >= cauda.length - folga(cauda.length) && daFinal >= final.length - folga(final.length))
  const negacao = negacaoNoLugar(frases.map(ouvidas2412), ditas, nomes) && sentidoAlinhado(textos.map((l) => l.texto).join(' '), ditasNoAudio.join(' '), nomes) && pronomesNaOrdem(escritas, ditas) /* "$20" ouvido "$90": um valor trocado não tem folga [volta do GPT 26/12] */, d = duracaoDoTrecho2412(segundos)
  const motivo = !ditas.length ? 'mudo' as const : d === null ? 'duracao' as const : nota < 0.75 ? 'incompleta' as const : por_plano.some((x) => x < 0.5) ? 'plano_sem_fala' as const : !fim ? 'sem_fim' as const : !negacao ? 'negacao' as const : null
  return { nota, escritas: n, faltando: n - achou, por_plano, fim, negacao, segundos: d, ok: motivo === null, motivo }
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
