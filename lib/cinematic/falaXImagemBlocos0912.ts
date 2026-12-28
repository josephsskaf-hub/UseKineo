// KINEO-FALA-X-IMAGEM-BLOCOS-0912 [CEO 09/12 · defeito FALA_X_IMAGEM no filme longo do Gemini em blocos, rodada da casa ~10:45]
//
// O filme Standard de 16..60 s vai ao Gemini Omni em blocos de até 15 s e é montado no caminho clássico com UMA faixa de narração.
// Na montagem (lib/compose planCappedClipTimeline) a soma dos tetos dos blocos (15 − 0,10 de trim − 0,06 de sobreposição = 14,84 s)
// é o filme inteiro, então cada bloco ocupa uma janela FIXA da linha do tempo: 0–14,84, 14,84–29,68, 29,68–44,52, ...
// O planejador de hoje (omniMultiBloco0612) não sabe disso:
//   1. reparte CENAS inteiras entre os blocos pela contagem de palavras (distribuirCenas), e a soma pode passar dos 15 s: no
//      45 s 72a7e9f2 o bloco 1 levou 54 palavras (~17 s de fala a ~3,1–3,3 pal/s) para 14,84 s de imagem; no 60 s f764a4c7, 55.
//      A fala que sobra empurra a voz do bloco seguinte ~2 s para depois da imagem;
//   2. dentro do bloco, marca o segundo de cada plano por peso de palavras com piso de 3 s e arredondamento para baixo,
//      supondo que a fala do bloco começa no segundo 0 e enche os 15 s: ignora a fala que veio do bloco anterior e o ritmo real.
//      Resultado: imagem uma frase ADIANTADA (45 s, bloco 2) ou meia frase fora (60 s, 30 s).
// Conserto (só a casa, chave 'internal'): a linha do tempo da FALA manda. Cada palavra ganha um instante estimado pela régua do
// filme (reguaDoMultiBloco0912: 3,1 × persona × roteiro, com uma pausa de fim de frase), cada bloco leva as palavras faladas na
// SUA janela da montagem (o corte cai na palavra, não na cena) e cada plano do bloco começa no segundo em que a SUA frase começa
// a ser dita. Frase que atravessa o corte de bloco continua no bloco seguinte ("continuação"), se sobrar pelo menos 2 s dela.
// Módulo PURO (sem banco, sem rede): o guardião o executa isolado.

import { duracaoUtilFilmagemOmni0612 } from '@/lib/cinematic/omniMultiBlocoFim0612'
import { cortesDeMenorErro2612 } from '@/lib/cinematic/corteNaFala2612' // CORTE-NA-FALA-LONGO-2612
import { CORTE_NA_FALA_LONGO_2612_VERSAO, instantesDasPalavras2612, type VozMedidaDoLongo2612 } from '@/lib/cinematic/corteNaFalaLongo2612' // CORTE-NA-FALA-LONGO-2612

export type ModoFalaXImagem0912 = 'off' | 'internal' | 'public'
/** 'off' = o planejador de antes, byte a byte · 'internal' = só a conta da casa exata · 'public' = todos (decisão da CEO). */
export const FALA_X_IMAGEM_BLOCOS_0912: ModoFalaXImagem0912 = 'internal'
export const FALA_X_IMAGEM_BLOCOS_0912_VERSAO = 'fala_x_imagem_blocos_0912_v1'

/** Plano mais curto que o Gemini consegue mostrar com sentido (s). Pedaço de frase menor que isto vira parte do vizinho. */
export const FALA_X_IMAGEM_PLANO_MIN_S = 2
/** Teto de planos por bloco de 15 s (acima disso o Gemini comprime e a ordem se perde). */
export const FALA_X_IMAGEM_MAX_PLANOS = 5
/** Pausa de fim de frase da voz clássica, em "palavras" (~0,3 s a 3,1 pal/s). O total segue a régua: só redistribui. */
export const FALA_X_IMAGEM_PAUSA_FRASE_PAL = 1
/** Mesmos números da montagem (lib/compose CLIP_TRIM_START e CLIP_GAP_OVERLAP; lib/cinematic/omniMultiBlocoFim0612). */
export const FALA_X_IMAGEM_TRIM_S = 0.1
export const FALA_X_IMAGEM_OVERLAP_S = 0.06
/** CORTE-NA-FALA-LONGO-2612 — com a voz medida, a frase que soa pelo menos isto num bloco ganha plano nele: nenhuma imagem fica mais de 1 s longe da voz na virada. */
export const FALA_X_IMAGEM_ENCOSTA_S_2612 = 1
/** CORTE-NA-FALA-LONGO-2612 — no bloco cheio, a continuação que dura até isto dá a vez a uma ação nova; a mais longa fica, senão a imagem seguinte entraria muito antes da fala. */
export const FALA_X_IMAGEM_CONTINUA_CURTA_S_2612 = 1.5

export function falaXImagemLigada0912(modo: ModoFalaXImagem0912 = FALA_X_IMAGEM_BLOCOS_0912, casaExata = false): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata === true)
}

const limpa = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim()
const palavrasDe = (s: string) => limpa(s).split(/\s+/u).filter(Boolean)
const r3 = (v: number) => Math.round(v * 1000) / 1000

export interface FraseDaCena0912 {
  /** índice da cena (na lista recebida) */
  cena: number
  /** texto da frase como está no roteiro */
  frase: string
  /** quantas frases a cena tem (1 = o plano da cena serve; 2+ = um plano por frase) */
  frasesNaCena: number
}

export interface PlanoFalado0912 extends FraseDaCena0912 {
  /** a frase começou no bloco anterior: este plano é a continuação dela */
  continuacao: boolean
  /** segundo inteiro, no relógio do bloco (0 = 1º quadro), em que o plano começa e termina */
  start: number
  end: number
  /** instante estimado (relógio do filme) em que a fala da frase começa e termina — rastro para o guardião e a CEO */
  falaInicio: number
  falaFim: number
  /** CORTE-NA-FALA-LONGO-2612 — só com a voz medida: qual frase (ou parte) da cena é esta */
  ordem?: number
}

export interface BlocoFalado0912 {
  indice: number
  duracao: number
  /** onde o bloco cai na linha do tempo da montagem (s) */
  janelaInicio: number
  janelaFim: number
  /** as palavras faladas na janela do bloco (o compose ancora o corte na 1ª delas: clip_word_starts) */
  narracao: string
  planos: PlanoFalado0912[]
}

export interface PlanoDaFala0912 {
  versao: string
  palavrasPorSegundo: number
  falaTotalSegundos: number
  /** imagem útil na montagem (soma das janelas). falaTotalSegundos acima disto = a voz é cortada no fim do filme (rastro para a CEO) */
  imagemSegundos: number
  blocos: BlocoFalado0912[]
  /** CORTE-NA-FALA-LONGO-2612 — só com a voz medida: quantas frases dividem o plano com a vizinha da mesma cena, porque o bloco já estava cheio */
  juntas?: number
  /** BLOCO-NA-TROCA-DE-CENA-2812 — só quando os blocos mudaram de tamanho para a virada cair na troca de cena: os de antes e quantas cenas eles cortavam. */
  naTroca?: { blocosDeAntes: number[]; cortadasAntes: number; cortadas: number }
}

/**
 * Reparte a narração (palavras e frases) pelos blocos segundo a linha do tempo da fala.
 * `frasesDaCena(voiceover)` é o mesmo divisor de frases do planejador (frasesDeAcaoDaCena0612), injetado para o módulo seguir puro.
 * Devolve null quando não dá para confiar no mapa (falas das cenas não somam a narração, régua inválida, bloco sem fala):
 * o chamador segue no planejador de antes.
 */
export function planejarFalaPorBloco0912(args: {
  cenas: ReadonlyArray<{ voiceover: string }>
  narracaoCompleta: string
  duracoes: readonly number[]
  palavrasPorSegundo: number | null | undefined
  frasesDaCena: (voiceover: string, cena: number) => string[]
  trim?: number
  overlap?: number
  /** CORTE-NA-FALA-LONGO-2612 — a voz gravada antes do vídeo: os instantes são os dela, e a régua não entra. Ausente = como antes. */
  voz?: VozMedidaDoLongo2612 | null
  /** CORTE-NA-FALA-LONGO-2612 — quando o bloco enche, o texto do plano que duas frases vizinhas da mesma cena dividem; null = estas não dividem (roteiro marcado, ou cada uma na sua época). */
  juntar?: (cena: number, a: string, z: string) => string | null
  /** PARTE-DO-AUTOR-2612 — quantos planos cabem num bloco, quando o autor escreveu mais partes que o teto da casa. Ausente = o teto da casa. O piso de 2 s por plano vale sempre. */
  teto?: number
}): PlanoDaFala0912 | null {
  const regua = args.palavrasPorSegundo
  if (!args.voz && (typeof regua !== 'number' || !Number.isFinite(regua) || regua < 1 || regua > 6)) return null
  const duracoes = args.duracoes
  if (!Array.isArray(duracoes) || duracoes.length < 2) return null
  const trim = args.trim ?? FALA_X_IMAGEM_TRIM_S
  const overlap = args.overlap ?? FALA_X_IMAGEM_OVERLAP_S
  const narr = palavrasDe(args.narracaoCompleta)
  const N = narr.length
  if (N === 0) return null

  // 1. Frases com o intervalo de palavras [a, b) na narração; as falas das cenas têm de cobrir a narração palavra por palavra.
  const frases: Array<FraseDaCena0912 & { a: number; b: number; ordem?: number }> = []
  let cursor = 0
  for (let c = 0; c < args.cenas.length; c++) {
    const vo = limpa(args.cenas[c]?.voiceover)
    if (!vo) return null
    const fs = args.frasesDaCena(vo, c).map(limpa).filter(Boolean)
    if (fs.length === 0 || fs.join(' ') !== vo) return null
    for (const [ordem, f] of fs.entries()) {
      const n = palavrasDe(f).length
      if (narr.slice(cursor, cursor + n).join(' ') !== f) return null
      frases.push({ cena: c, frase: f, frasesNaCena: fs.length, a: cursor, b: cursor + n, ...(args.voz ? { ordem } : {}) })
      cursor += n
    }
  }
  if (cursor !== N) return null

  // 2. Instante de cada palavra: palavras + pausa de fim de frase, no total da régua (N / pps).
  const medidos = args.voz ? instantesDasPalavras2612(frases.map((f) => f.frase), args.voz, duracoes) : null // CORTE-NA-FALA-LONGO-2612
  if (args.voz && (!medidos || medidos.palavras.length !== N)) return null // a voz e o texto não batem: quem chamou segue como antes
  const pps = medidos ? N / medidos.fim : (regua as number)
  const P = FALA_X_IMAGEM_PAUSA_FRASE_PAL
  const unidadesTotais = N + P * (frases.length - 1)
  const falaTotal = N / pps
  const segPorUnidade = falaTotal / unidadesTotais
  // fimDeFraseAntes[i] = quantas frases terminaram antes da palavra i (cada fim de frase interno soma uma pausa)
  const fimDeFraseAntes = new Array<number>(N + 1).fill(0)
  for (const f of frases) if (f.b < N) fimDeFraseAntes[f.b] += 1
  for (let i = 1; i <= N; i++) fimDeFraseAntes[i] += fimDeFraseAntes[i - 1]
  const T = (i: number) => (medidos ? medidos.palavras[i] ?? medidos.fim : (i + P * fimDeFraseAntes[Math.min(N, Math.max(0, i))]) * segPorUnidade)

  // 3. A janela de cada bloco na montagem (o teto de cada clipe: duração − trim − sobreposição).
  const janelas: Array<{ ini: number; fim: number }> = []
  let g = 0
  for (const d of duracoes) {
    const util = duracaoUtilFilmagemOmni0612([d], trim, overlap)
    if (util == null || !(util > 0)) return null
    janelas.push({ ini: r3(g), fim: r3(g + util) })
    g += util
  }

  // 3b. O bloco "de casa" de cada frase: onde ela soa por mais tempo. Frase que atravessa o corte com menos de 2 s de cada lado
  // ainda ganha plano ali (senão sumiria do filme); fora de casa, pedaço < 2 s fica com o vizinho.
  const fimDaFrase = (k: number) => (k + 1 < frases.length ? T(frases[k + 1].a) : falaTotal)
  const casaDaFrase = frases.map((f, k) => {
    let melhor = -1
    let melhorOv = 0
    for (let b = 0; b < janelas.length; b++) {
      const ov = Math.min(fimDaFrase(k), janelas[b].fim) - Math.max(T(f.a), janelas[b].ini)
      if (ov > melhorOv + 1e-9) { melhorOv = ov; melhor = b }
    }
    return { bloco: melhor, ov: melhorOv }
  })

  // 4. Palavras de cada bloco: as que começam a ser ditas dentro da janela (o que passar do fim do filme fica no último).
  const blocos: BlocoFalado0912[] = []
  let w = 0, juntas = 0
  const comImagem = new Set<number>() // CORTE-NA-FALA-LONGO-2612
  let mostradasNoAnterior = new Set<number>() // frases que já viraram plano no bloco anterior (só elas têm "continuação")
  for (let b = 0; b < duracoes.length; b++) {
    const ultimo = b === duracoes.length - 1
    const ini = w
    while (w < N && (ultimo || T(w) < janelas[b].fim)) w++
    if (w === ini) return null // bloco sem fala: o mapa não serve (voz muito mais curta que a imagem)
    const narracao = narr.slice(ini, w).join(' ')

    // 5. Planos do bloco: cada frase que soa dentro da janela, a partir do segundo em que começa a ser dita.
    const jIni = janelas[b].ini
    // a imagem acaba no fim da janela: fala além do último bloco não ganha plano (a montagem termina na imagem e corta a voz ali)
    const jFim = janelas[b].fim
    type Peca = PlanoFalado0912 & { ini: number; k: number; com?: number[] /* CORTE-NA-FALA-LONGO-2612 — as frases que dividem este plano */ }
    let pecas: Peca[] = []
    for (let k = 0; k < frases.length; k++) {
      const f = frases[k]
      const fIni = T(f.a)
      const fFim = k + 1 < frases.length ? T(frases[k + 1].a) : falaTotal
      const ov = Math.min(fFim, jFim) - Math.max(fIni, jIni)
      if (!(ov > 0)) continue
      const continuacao = fIni < jIni - 1e-6 && mostradasNoAnterior.has(k)
      // pedaço curto demais para virar plano: fica com o vizinho (frase cortada no fim do bloco anterior ou começando no fim deste)
      const emCasa = casaDaFrase[k].bloco === b && ov >= FALA_X_IMAGEM_PLANO_MIN_S / 2
      // a continuação de uma frase que já está na tela segue nela no começo do bloco (até 1,5 s de fala já basta)
      // CORTE-NA-FALA-LONGO-2612 — com a voz medida a frase tem plano no bloco onde mais soa, por curta que seja, e no outro quando soa 1 s ou mais nele
      if (medidos) { if (ov < FALA_X_IMAGEM_ENCOSTA_S_2612 && casaDaFrase[k].bloco !== b) continue } else
      if (ov < FALA_X_IMAGEM_PLANO_MIN_S && !emCasa && !(continuacao && ov >= 1.5)) continue
      pecas.push({ k, cena: f.cena, frase: f.frase, frasesNaCena: f.frasesNaCena, continuacao, start: 0, end: 0, falaInicio: r3(fIni), falaFim: r3(fFim), ...(medidos ? { ordem: f.ordem } : {}), ini: Math.max(0, fIni - jIni) + trim })
    }
    if (pecas.length === 0) {
      // janela inteira dentro de uma frase só que não chegou a 2 s em nenhum lado: a frase de maior presença
      let melhor = -1
      let melhorOv = 0
      for (let k = 0; k < frases.length; k++) {
        const fIni = T(frases[k].a)
        const fFim = k + 1 < frases.length ? T(frases[k + 1].a) : falaTotal
        const ov = Math.min(fFim, jFim) - Math.max(fIni, jIni)
        if (ov > melhorOv) { melhorOv = ov; melhor = k }
      }
      if (melhor < 0) return null
      const f = frases[melhor]
      pecas = [{ k: melhor, cena: f.cena, frase: f.frase, frasesNaCena: f.frasesNaCena, continuacao: T(f.a) < jIni - 1e-6 && mostradasNoAnterior.has(melhor), start: 0, end: 0, falaInicio: r3(T(f.a)), falaFim: r3(melhor + 1 < frases.length ? T(frases[melhor + 1].a) : falaTotal), ...(medidos ? { ordem: f.ordem } : {}), ini: 0 }]
    }
    // teto de planos: sai o mais curto (o tempo dele vai para o anterior); o 1º nunca sai
    const duracaoDoBloco = duracoes[b]
    const tamanho = (lista: Peca[], i: number) => (i + 1 < lista.length ? lista[i + 1].ini : duracaoDoBloco) - lista[i].ini
    while (pecas.length > (args.teto ?? FALA_X_IMAGEM_MAX_PLANOS) || (medidos && pecas.length > 1 && pecas.length * FALA_X_IMAGEM_PLANO_MIN_S > duracaoDoBloco)) {
      // CORTE-NA-FALA-LONGO-2612 — com a voz medida nenhuma ação perde a vez: sai a continuação curta, que já foi vista no bloco anterior; senão, as duas frases vizinhas da mesma cena que duram
      // menos dividem um plano, e o texto das duas vai nele, como no planejador de antes. A última frase do filme nunca divide: o plano final é só dela. Sem o que juntar: os blocos de antes
      if (medidos) {
        const continua = pecas[0].continuacao
        if (continua && pecas[1].ini - trim <= FALA_X_IMAGEM_CONTINUA_CURTA_S_2612) { pecas.shift(); continue }
        let par = -1, junto = ''
        for (let i = continua ? 1 : 0; i + 1 < pecas.length; i++) {
          if (pecas[i].cena !== pecas[i + 1].cena || pecas[i + 1].k === frases.length - 1 || (par >= 0 && tamanho(pecas, i) + tamanho(pecas, i + 1) >= tamanho(pecas, par) + tamanho(pecas, par + 1))) continue
          const texto = args.juntar?.(pecas[i].cena, pecas[i].frase, pecas[i + 1].frase)
          if (texto) { par = i; junto = texto }
        }
        if (par < 0) return null
        const [a, z] = [pecas[par], pecas[par + 1]]
        pecas.splice(par, 2, { ...a, frase: junto, falaFim: z.falaFim, com: [...(a.com ?? []), z.k, ...(z.com ?? [])] })
        juntas++
        continue
      }
      let menor = 1
      for (let i = 2; i < pecas.length; i++) if (tamanho(pecas, i) < tamanho(pecas, menor)) menor = i
      pecas.splice(menor, 1)
    }
    // 6. Segundos inteiros (o formato que o prompt do bloco já usa): o 1º começa no 0, o último vai até o fim, nenhum < 2 s.
    pecas[0].ini = 0
    const cortes = pecas.map((p) => Math.round(p.ini))
    for (let i = 1; i < cortes.length; i++) cortes[i] = Math.max(cortes[i], cortes[i - 1] + FALA_X_IMAGEM_PLANO_MIN_S)
    for (let i = cortes.length - 1; i >= 1; i--) cortes[i] = Math.min(cortes[i], (i + 1 < cortes.length ? cortes[i + 1] : duracaoDoBloco) - FALA_X_IMAGEM_PLANO_MIN_S)
    // CORTE-NA-FALA-LONGO-2612 — com a voz medida valem os cortes de menor erro: o piso de 2 s em fila empurrava as frases curtas para depois da fala
    const daVoz = medidos ? cortesDeMenorErro2612(pecas.map((p) => p.ini), duracaoDoBloco, FALA_X_IMAGEM_PLANO_MIN_S) : null
    if (daVoz) cortes.splice(0, cortes.length, ...daVoz)
    const planos: PlanoFalado0912[] = []
    const mostradasAgora = new Set<number>()
    for (let i = 0; i < pecas.length; i++) {
      const start = i === 0 ? 0 : cortes[i]
      const end = i + 1 < pecas.length ? cortes[i + 1] : duracaoDoBloco
      if (end - start < 1) continue // bloco curto demais para tantos planos: o vizinho fica com o tempo
      const { ini: _ini, k: _k, com, ...resto } = pecas[i]
      void _ini
      void _k
      planos.push({ ...resto, start, end })
      for (const k of [pecas[i].k, ...(com ?? [])]) { mostradasAgora.add(k); comImagem.add(k) }
    }
    mostradasNoAnterior = mostradasAgora
    for (let i = 0; i < planos.length; i++) {
      if (i === 0) planos[i].start = 0
      planos[i].end = i + 1 < planos.length ? planos[i + 1].start : duracaoDoBloco
    }
    blocos.push({ indice: b, duracao: duracaoDoBloco, janelaInicio: jIni, janelaFim: r3(janelas[b].fim), narracao, planos })
  }
  if (medidos && comImagem.size < frases.length) return null // CORTE-NA-FALA-LONGO-2612 — a voz passa do fim da imagem e uma frase ficaria sem plano: os blocos de antes
  return { versao: medidos ? CORTE_NA_FALA_LONGO_2612_VERSAO : FALA_X_IMAGEM_BLOCOS_0912_VERSAO, palavrasPorSegundo: medidos ? r3(pps) : pps, falaTotalSegundos: r3(falaTotal), imagemSegundos: r3(g), blocos, ...(medidos ? { juntas } : {}) }
}
