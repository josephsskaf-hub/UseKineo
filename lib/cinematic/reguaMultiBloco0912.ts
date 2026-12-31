// KINEO-REGUA-MULTIBLOCO-0912 [CEO 09/12, "Sim" do dono 09/12 para "conserto a conta de palavras que deixa o filme curto"]
//
// O filme longo Standard que vai ao Gemini Omni em blocos (omni_multibloco_0612: casa e, desde a decisão A de 09/12, o
// assinante de 17..60 s) é narrado pela voz clássica da casa numa faixa só. A régua por voz (lib/speechRate
// CLASSIC_VOICE_WORDS_PER_SECOND, medida em 15/09 em filmes de muitas cenas) dá alloy × 0,9 e onyx × 0,92 = 2,3 pal/s;
// medido nos filmes multibloco entregues (render_delivered_measured, palavras ÷ segundos do MP4):
//   · alloy × 0,90: 2,78 (45 s, 114 pal, 41,0 s) · 2,81 (35 s, 97 pal, 34,5 s, duas vezes) · 2,75 (35 s, 84 pal, 30,5 s)
//   · onyx × 0,92: 2,88 (60 s, 171 pal, 59,4 s, duas vezes) · 2,75 (60 s, 163 pal, 59,4 s)
//   · nova × 0,97: 2,85 (35 s, 114 pal, 40,0 s)
// → 2,94 a 3,13 pal/s na velocidade 1,0. A régua antiga errava ~20 % para baixo, e isso tinha três efeitos:
//   1. o ensaio de US$ 0 esperava 103 palavras para 45 s e aprovava um roteiro que sai com 41 s (91 %);
//   2. o portão do roteiro literal (95 % do alvo) deixava passar roteiro que entrega ~82 % do tempo;
//   3. a montagem (escalador, lib/compose) CORTAVA a narração da IA para 2,3 × segundos (140 → 103 palavras em 45 s:
//      um quarto da história fora, e o filme ainda saía curto).
// Conserto: nesse caminho, e só em inglês (a língua medida), a régua passa a 3,1 × velocidade da persona × velocidade
// do roteiro — a ponta de cima do medido, a mesma base 3,1 do escritor do Standard (lib/scriptWriterRate). Errar para
// cima deixa o filme um pouco MAIS longo que o alvo ("passar do alvo é bom; ficar abaixo é defeito", dono 02/09).
// Chave 'off' = a régua de sempre, byte a byte (a função devolve null e ninguém muda nada).
//
// KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 [CEO 09/12, rodada 1 da casa: o FIM DA NARRAÇÃO CORTADO] — último quadro de cada filme:
//   30 s (29,7 s) parou em "in both hands" (faltaram 7 palavras) · 45 s (44,5 s) em "on a nail" (19) · 60 s (59,4 s) em "to the rain
//   return" (25). Fala real medida com a alloy: 86/29,5 · 126/44,3 · 170/59,2 = 2,84 a 2,92 pal/s. Somada às medidas de cima (alloy
//   × 0,90: 2,75–2,81; onyx × 0,92: 2,75–2,88; nova × 0,97: 2,85), toda persona medida, de 0,90 a 0,97, fala ~2,85 pal/s: a velocidade
//   da persona NÃO separa essas vozes (3,1 × persona dava 3,0 para a nova, que falou 2,85; 2,85 × persona ÷ 0,9 dava 3,07, e o filme
//   de 35 s dela cortaria ~3 s de fim). Duas causas do corte:
//   1. o alvo era segundos × régua, mas a imagem do filme em blocos é Σ(bloco − 0,16 s) (trim + sobreposição da montagem) e a voz
//      tem de acabar antes dela; a montagem termina na imagem e corta a voz ali (omniMultiBlocoFim0612);
//   2. o ensaio aprovava até +25 % (a faixa do escalador), o escritor até +10 % e o escalador só condensava acima de +25 % — no
//      filme em blocos, todo excesso é fim cortado.
// Conserto (para todos, é defeito; não é chave 'internal'): taxa = 2,85 × fator da persona × velocidade do roteiro, com fator 1 nas
// personas medidas (até 0,97) e persona ÷ 0,97 nas mais rápidas, sem medida própria (fable 1,03/1,10, alloy 1,04, onyx 1,00), na
// proporção da persona como a régua de sempre;
// palavras-alvo = (imagem útil − 1,2 s) × taxa; teto = (imagem útil − 0,5 s) × taxa. Toda conta mora aqui: a rota (escritor, ensaio,
// recusa do roteiro literal longo) e a montagem (escalador) chamam estas funções.

import { duracoesDosBlocosOmni0612 } from '@/lib/cinematic/duracoesDosBlocos0612'

export type ModoReguaMultiBloco0912 = 'public' | 'off'
export const REGUA_MULTIBLOCO_0912: ModoReguaMultiBloco0912 = 'public'
export const REGUA_MULTIBLOCO_0912_VERSAO = 'regua_multibloco_0912_v2_calibrada'
/** KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 — pal/s medidos da voz clássica nos filmes em blocos (alloy 0,90 · onyx 0,92 · nova 0,97: ~2,85). */
export const MULTIBLOCO_PAL_S_MEDIDO_0912 = 2.85
/** Persona mais rápida entre as medidas: até ela o fator é 1; acima, persona ÷ este número. */
export const MULTIBLOCO_PERSONA_TETO_DA_MEDIDA_0912 = 0.97
/** O que a montagem tira de cada bloco: trim 0,10 + sobreposição 0,06 (lib/compose; omniMultiBlocoFim0612). */
export const MULTIBLOCO_PERDA_POR_BLOCO_S_0912 = 0.16
/** Folga do fim para o escritor e o escalador: a voz mira acabar 1,2 s antes da imagem. */
export const MULTIBLOCO_FOLGA_DO_FIM_S_0912 = 1.2
/** Teto duro (ensaio, recusa do roteiro literal, escalador): a fala estimada não passa da imagem menos 0,5 s. */
export const MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912 = 0.5
/** Línguas com medida. Fora delas, a régua de sempre. */
export const MULTIBLOCO_LINGUAS_MEDIDAS_0912: ReadonlySet<string> = new Set(['en'])

const faixa = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(2, Math.max(0.5, v)) : 1 // a mesma faixa de lib/speechRate

/**
 * A régua (pal/s) do filme multibloco narrado pela voz clássica, ou null quando não se aplica (chave off, não é
 * multibloco, família hollywood, língua sem medida). null = o chamador fica com a régua que já tinha.
 */
export function reguaDoMultiBloco0912(a: {
  modo?: ModoReguaMultiBloco0912
  ehMultiBloco: boolean
  family: 'classic' | 'hollywood'
  personaSpeed?: number | null
  speed?: number | null
  language?: string | null
}): number | null {
  const modo = a.modo ?? REGUA_MULTIBLOCO_0912
  if (modo !== 'public') return null
  if (a.ehMultiBloco !== true || a.family !== 'classic') return null
  const lingua = String(a.language ?? 'en').trim().toLowerCase().slice(0, 2)
  if (!MULTIBLOCO_LINGUAS_MEDIDAS_0912.has(lingua)) return null
  return Math.round(MULTIBLOCO_PAL_S_MEDIDO_0912 * fatorDaPersona0912(a.personaSpeed) * faixa(a.speed) * 100) / 100
}

/** Persona medida (até 0,97) ou ausente = 1; mais rápida que o medido = persona ÷ 0,97. */
function fatorDaPersona0912(persona: number | null | undefined): number {
  if (typeof persona !== 'number' || !Number.isFinite(persona) || persona <= 0) return 1
  return Math.max(1, faixa(persona) / MULTIBLOCO_PERSONA_TETO_DA_MEDIDA_0912)
}

/** Os blocos do filme: os do claim assinado quando válidos (a montagem), senão os da duração pedida. */
export function blocosDe0912(a: { segundos?: number | null; blocos?: ReadonlyArray<number> | null }): number[] | null {
  if (Array.isArray(a.blocos) && a.blocos.length > 0 && a.blocos.every((d) => typeof d === 'number' && Number.isFinite(d) && d > MULTIBLOCO_PERDA_POR_BLOCO_S_0912)) return [...a.blocos]
  return typeof a.segundos === 'number' ? duracoesDosBlocosOmni0612(a.segundos) : null
}

/** Imagem útil do filme em blocos na montagem: Σ(bloco − 0,16 s). null fora de 16..60 s. */
export function imagemUtilDoMultiBloco0912(a: { segundos?: number | null; blocos?: ReadonlyArray<number> | null }): number | null {
  const blocos = blocosDe0912(a)
  if (!blocos) return null
  return Math.round(blocos.reduce((s, d) => s + d - MULTIBLOCO_PERDA_POR_BLOCO_S_0912, 0) * 1000) / 1000
}

type ArgsDaConta0912 = { segundos?: number | null; blocos?: ReadonlyArray<number> | null; palavrasPorSegundo: number | null | undefined }

function palavrasAte0912(a: ArgsDaConta0912, antesDoFim: number): number | null {
  const util = imagemUtilDoMultiBloco0912(a)
  const pps = a.palavrasPorSegundo
  if (util == null || typeof pps !== 'number' || !Number.isFinite(pps) || pps <= 0) return null
  return Math.max(0, Math.floor((util - antesDoFim) * pps + 1e-9))
}

/** KINEO-ENSAIO-PISO-BLOCOS-0912 — a régua da casa: o filme com 95 % da duração ou mais (o mesmo piso do ensaio em blocos). */
export const MULTIBLOCO_PISO_DO_FILME_0912 = 0.95

/** Palavras que levam a fala a 95 % da duração do filme: ceil(0,95 × s × taxa). s = a duração pedida, ou Σ blocos do claim. */
export function palavrasDoPisoDoFilme0912(a: ArgsDaConta0912): number | null {
  const blocos = blocosDe0912(a)
  const pps = a.palavrasPorSegundo
  if (!blocos || typeof pps !== 'number' || !Number.isFinite(pps) || pps <= 0) return null
  const s = typeof a.segundos === 'number' && Number.isFinite(a.segundos) && a.segundos > 0 ? a.segundos : blocos.reduce((x, d) => x + d, 0)
  return Math.ceil(s * MULTIBLOCO_PISO_DO_FILME_0912 * pps - 1e-9)
}

/**
 * Palavras que o escritor e o escalador miram: (imagem útil − 1,2 s) × taxa, subido até o piso do filme (95 % da duração) e nunca acima do
 * teto. [CEO 09/12, rodada 2] Sem a subida, o alvo de 30 s (81 = 28,4 s) e o de 35 s (94 = 33,0 s) ficavam 1 palavra abaixo do piso do ensaio.
 * Onde o piso passa do teto (16 s e, em algumas taxas, 20 s: imagem curta demais para 95 %), o alvo é o teto e o ensaio usa o teto como piso.
 */
export function palavrasAlvoDoMultiBloco0912(a: ArgsDaConta0912): number | null {
  const alvoDaFala = palavrasAte0912(a, MULTIBLOCO_FOLGA_DO_FIM_S_0912)
  const teto = palavrasAte0912(a, MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912)
  const piso = palavrasDoPisoDoFilme0912(a)
  if (alvoDaFala == null || teto == null || piso == null) return alvoDaFala
  return Math.min(teto, Math.max(alvoDaFala, piso))
}

/** Teto de palavras: (imagem útil − 0,5 s) × taxa. Acima disto a voz passa da imagem e o fim da narração é cortado. */
export function maxPalavrasDoMultiBloco0912(a: ArgsDaConta0912): number | null {
  return palavrasAte0912(a, MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912)
}

/** A faixa de palavras por cena do escritor no filme em blocos: Σ fica entre o alvo e o teto (nunca acima do teto). */
export function faixaDoEscritorMultiBloco0912(a: ArgsDaConta0912 & { cenas: number }): readonly [number, number] | null {
  const alvo = palavrasAlvoDoMultiBloco0912(a)
  const teto = maxPalavrasDoMultiBloco0912(a)
  if (alvo == null || teto == null) return null
  const cenas = Math.max(1, Math.floor(a.cenas))
  const lo = Math.max(1, Math.min(Math.ceil(alvo / cenas), Math.floor(teto / cenas))) // o alvo inteiro quando cabe no teto; senão o maior piso que cabe
  return [lo, Math.max(lo, Math.floor(teto / cenas))] as const
}

/** Reparte `total` em `cenas` inteiros, o resto nas primeiras cenas (Σ = total exato). */
function repartir0912(total: number, cenas: number): number[] {
  const base = Math.floor(total / cenas)
  const resto = total - base * cenas
  return Array.from({ length: cenas }, (_, i) => base + (i < resto ? 1 : 0))
}

/**
 * KINEO-ENSAIO-PISO-BLOCOS-0912 [CEO 09/12] — a faixa de CADA cena do escritor clássico da rota no filme em blocos, em ordem: os pisos somam o
 * alvo (o piso de 95 % do filme) e os tetos somam o teto, o resto das palavras nas primeiras cenas. Com a mesma faixa inteira em toda cena
 * (faixaDoEscritorMultiBloco0912), 45 s em 6 cenas só chegava a 120 palavras (alvo 122 a 2,847) e 60 s em 6 cenas a 162 (alvo 163).
 */
export function faixasPorCenaMultiBloco0912(a: ArgsDaConta0912 & { cenas: number }): ReadonlyArray<readonly [number, number]> | null {
  const alvo = palavrasAlvoDoMultiBloco0912(a)
  const teto = maxPalavrasDoMultiBloco0912(a)
  if (alvo == null || teto == null || !Number.isFinite(a.cenas) || a.cenas < 1) return null
  const cenas = Math.floor(a.cenas)
  const pisos = repartir0912(alvo, cenas)
  const tetos = repartir0912(Math.max(alvo, teto), cenas)
  return pisos.map((p, i) => [p, Math.max(p, tetos[i])] as const)
}

export interface CabeNoMultiBloco0912 {
  cabe: boolean
  palavras: number
  falaSegundos: number
  imagemSegundos: number
  tetoSegundos: number
  maxPalavras: number
  /** a próxima duração oferecida (só as que vão em blocos) em que o texto cabe; null = só encurtando */
  sugestao: number | null
}

/** O roteiro cabe na imagem do filme em blocos? Cabe = fala estimada ≤ imagem útil − 0,5 s. null fora do multibloco. */
export function cabeNoMultiBloco0912(a: ArgsDaConta0912 & { palavras: number; duracoesOferecidas?: ReadonlyArray<number> }): CabeNoMultiBloco0912 | null {
  const util = imagemUtilDoMultiBloco0912(a)
  const max = maxPalavrasDoMultiBloco0912(a)
  const pps = a.palavrasPorSegundo
  if (util == null || max == null || typeof pps !== 'number' || !(pps > 0)) return null
  const palavras = Math.max(0, Math.floor(a.palavras))
  const cabe = palavras <= max
  let sugestao: number | null = null
  if (!cabe) {
    const atual = typeof a.segundos === 'number' ? a.segundos : util
    for (const d of [...(a.duracoesOferecidas ?? [])].filter((x) => x > atual).sort((x, y) => x - y)) {
      const m = maxPalavrasDoMultiBloco0912({ segundos: d, palavrasPorSegundo: pps })
      if (m != null && palavras <= m) { sugestao = d; break }
    }
  }
  return {
    cabe,
    palavras,
    falaSegundos: Math.round((palavras / pps) * 10) / 10,
    imagemSegundos: util,
    tetoSegundos: Math.round((util - MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912) * 1000) / 1000,
    maxPalavras: max,
    sugestao,
  }
}

/** A recusa honesta do roteiro literal longo demais (antes da fal; os créditos voltam). O mesmo tom das recusas de roteiro longo de hoje. */
export function mensagemRoteiroLongoMultiBloco0912(c: CabeNoMultiBloco0912, segundos: number, custoDaSugestao?: number | null, estornoConfirmado: boolean = true): string {
  const custo = typeof custoDaSugestao === 'number' && Number.isFinite(custoDaSugestao) && custoDaSugestao > 0 ? ` (${custoDaSugestao} credits)` : ''
  const saida = c.sugestao != null
    ? `Shorten it to about ${c.maxPalavras} words to keep the ${segundos}-second price, or pick ${c.sugestao} s${custo}.`
    : `Shorten it to about ${c.maxPalavras} words.`
  return `This script reads for about ${Math.round(c.falaSegundos)} seconds — too long for a ${segundos}-second film, and the end of the narration would be cut off. ${saida} No video was submitted${estornoConfirmado ? ' and your credits are back.' : '. Your automatic credit refund is still being confirmed.'}`
}

// ═══ KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 (revisor 09/12, defeitos 1 e 3) ═══════════════════════════════════════════════════
/** Acelerar a voz do filme em blocos: até ×1,10 é natural (o mesmo teto da FALA-CABE do compose hollywood). */
export const MULTIBLOCO_ACELERA_NATURAL_0912 = 1.1
/** Teto de sanidade da voz acelerada (acima do natural ainda se acelera, com evento; acima disto a voz soaria corrida). */
export const MULTIBLOCO_ACELERA_MAX_0912 = 1.25

/** A faixa de palavras do escritor de roteiro (/api/generate-script) quando a duração vai em blocos: [alvo, teto]. null fora. */
export function faixaDoRoteiroEmBlocos0912(a: ArgsDaConta0912): { min: number; max: number } | null {
  const alvo = palavrasAlvoDoMultiBloco0912(a)
  const teto = maxPalavrasDoMultiBloco0912(a)
  if (alvo == null || teto == null || alvo <= 0) return null
  return { min: alvo, max: Math.max(alvo, teto) }
}

/**
 * KINEO-ENSAIO-PISO-BLOCOS-0912 [revisor 09/12, volta 4] — a régua do ESCRITOR de roteiro em blocos (/api/generate-script): o Studio não manda a persona
 * nem a voz ao escritor (só a duração, o motor e o modo de voz; a persona sai depois, do texto escrito), então ele mede sem persona (personaSpeed null,
 * speed null = 2,85 pal/s em inglês). A rota mede a persona escolhida (storyteller 1,03, finance-authority 1,00, energetic-facts 1,10, futuristic-ai 1,04:
 * 2,94 a 3,23 pal/s) e o ensaio pedia mais palavras do que o teto do escritor (30 s, finance-authority: 84 contra 83).
 */
export function reguaDoEscritorEmBlocos0912(language?: string | null): number | null {
  return reguaDoMultiBloco0912({ ehMultiBloco: true, family: 'classic', personaSpeed: null, speed: null, language })
}

/** O piso do escritor de roteiro em blocos (faixaDoRoteiroEmBlocos0912(...).min na régua dele): o ensaio nunca pede mais que isto. */
export function pisoDoEscritorEmBlocos0912(a: { segundos?: number | null; blocos?: ReadonlyArray<number> | null; language?: string | null }): number | null {
  const pps = reguaDoEscritorEmBlocos0912(a.language)
  if (pps == null) return null
  return faixaDoRoteiroEmBlocos0912({ segundos: a.segundos, blocos: a.blocos, palavrasPorSegundo: pps })?.min ?? null
}

/**
 * Rede (a) da montagem: o texto que sai do escalador ainda passa do teto (o GPT devolve "about N ±10 %", ou o escalador falhou e
 * voltou o texto cru)? Uma chamada a mais ao escalador, com o alvo reduzido pelo excesso. Nunca piora: só troca se encurtou.
 */
export async function garantirTetoNoEscalador0912(a: {
  texto: string
  alvo: number
  teto: number
  contar: (t: string) => number
  escalar: (texto: string, alvo: number, teto: number) => Promise<string>
}): Promise<{ texto: string; antes: number; depois: number; chamou: boolean; erro: string | null }> {
  const antes = a.contar(a.texto)
  if (!(antes > a.teto)) return { texto: a.texto, antes, depois: antes, chamou: false, erro: null }
  const novoAlvo = Math.max(1, Math.floor(a.alvo - (antes - a.teto)))
  try {
    const r = await a.escalar(a.texto, novoAlvo, a.teto)
    const depois = r ? a.contar(r) : antes
    return r && depois < antes ? { texto: r, antes, depois, chamou: true, erro: null } : { texto: a.texto, antes, depois: antes, chamou: true, erro: null }
  } catch (e) {
    return { texto: a.texto, antes, depois: antes, chamou: true, erro: e && typeof e === 'object' && typeof (e as { message?: unknown }).message === 'string' ? (e as { message: string }).message : String(e) }
  }
}

export type RelatoDoTetoNoEscritor0912 = {
  antes: number
  depois: number
  condensada: number | null
  piso: number
  teto: number
  chamou: boolean
  adotada: boolean
  motivo: 'cabe' | 'sem_tempo' | 'condensada_cabe' | 'melhor_ainda_longa' | 'abaixo_do_piso' | 'acima_do_teto' | 'nome_ou_numero_novo' | 'nao_serviu' | 'erro'
  letras?: { antes: number; depois: number; teto: number; piso: number }
  novos?: string[]
}

/**
 * [revisor 09/12, guarda barata] Nomes próprios (palavra com maiúscula fora do início de frase) e números da condensada que NÃO estão no original.
 * Rótulos de seção ("MICRO REWARD 1:") e deixas [Pexels: …] não contam. A apara só apaga e encurta: qualquer nome ou número novo é invenção.
 */
export function nomesENumerosNovos0912(original: string, condensada: string): string[] {
  const limpo = (t: string) => String(t ?? '').replace(/\[[^\]]*\]/g, ' ').replace(/^\s*[A-Z][A-Z0-9 ]*(\([^)]*\))?\s*:/gm, ' ')
  const palavra = (w: string) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
  const numeros = (t: string) => (t.match(/\d[\d.,]*/g) ?? []).map((n) => n.replace(/\D/g, '')).filter(Boolean)
  const doOriginal = new Set(limpo(original).split(/\s+/).map(palavra).filter(Boolean).map((w) => w.toLowerCase()))
  const numerosDoOriginal = new Set(numeros(limpo(original)))
  const novos: string[] = []
  for (const frase of limpo(condensada).split(/(?<=[.!?…])\s+|\n+/)) {
    frase.split(/\s+/).map(palavra).filter(Boolean).forEach((w, i) => {
      if (i > 0 && w !== 'I' && /^\p{Lu}/u.test(w) && !doOriginal.has(w.toLowerCase())) novos.push(w)
    })
  }
  for (const n of numeros(limpo(condensada))) if (!numerosDoOriginal.has(n)) novos.push(n)
  return [...new Set(novos)]
}

/**
 * [CEO 09/12, defeito 3 do revisor, fechamento] O escritor (/api/generate-script) na duração em blocos: o prompt só PEDE o teto, e no banco
 * (45 dias, 30–60 s) o roteiro sai 1,17× o pedido na mediana e 1,34× no p90. O roteiro marcado vai como literal (claimVerbatim) e a montagem
 * não escala: sobra a voz acelerada, que passa de ×1,25 em ~1 de 10. Aqui: conta depois do GPT; acima do teto, UMA condensação (a apara que
 * já existe, só apaga e encurta) e conta de novo. [revisor 09/12] A condensada só fica se couber em [piso, teto] (abaixo do piso o portão de
 * narração curta recusa e o filme desce de duração), se for íntegra e se não trouxer nome próprio nem número que o original não tinha.
 * Senão, a de antes. `contarPiso` conta como o portão conta (o menor), `contar` como o teto (o maior).
 */
export async function condensarAoTetoNoEscritor0912(a: {
  script: string
  piso: number
  teto: number
  contar: (t: string) => number
  contarPiso?: (t: string) => number
  letras?: { contar: (t: string) => number; teto: number; limiteApara: number; piso: number }
  prazoMs: () => number | null
  condensar: (script: string, palavras: number, prazoMs: number) => Promise<string>
  integra: (condensada: string) => boolean
}): Promise<{ script: string; relato: RelatoDoTetoNoEscritor0912 }> {
  const antes = a.contar(a.script)
  const relato = (r: Partial<RelatoDoTetoNoEscritor0912> & Pick<RelatoDoTetoNoEscritor0912, 'motivo'>): RelatoDoTetoNoEscritor0912 => ({ antes, depois: antes, condensada: null, piso: a.piso, teto: a.teto, chamou: false, adotada: false, ...r })
  const l = a.letras
  const caracteres = l?.contar(a.script) ?? 0
  if (!l || caracteres <= l.limiteApara) {
    if (!(antes > a.teto)) return { script: a.script, relato: relato({ motivo: 'cabe' }) }
  }
  const prazo = a.prazoMs()
  if (prazo == null) return { script: a.script, relato: relato({ motivo: 'sem_tempo' }) }
  let texto = ''
  try {
    texto = String((await a.condensar(a.script, antes, prazo)) ?? '').trim()
  } catch {
    return { script: a.script, relato: relato({ chamou: true, motivo: 'erro' }) }
  }
  if (!texto) return { script: a.script, relato: relato({ chamou: true, motivo: 'nao_serviu' }) }
  const depois = a.contar(texto)
  const fica = (motivo: RelatoDoTetoNoEscritor0912['motivo'], extra: Partial<RelatoDoTetoNoEscritor0912> = {}) => ({ script: a.script, relato: relato({ chamou: true, condensada: depois, motivo, ...extra }) })
  const restantes = l?.contar(texto) ?? 0
  const longa = l && (restantes > l.teto || depois > a.teto)
  if (longa) {
    // Uma única tentativa. Nunca piorar um teto que já era respeitado.
    if (depois > Math.max(antes, a.teto) || restantes > Math.max(caracteres, l.teto) ||
        Math.max(depois / a.teto, restantes / l.teto) >= Math.max(antes / a.teto, caracteres / l.teto))
      return fica('acima_do_teto')
  } else {
    if (depois > a.teto) return fica('acima_do_teto')
  }
  if (!l || restantes < l.piso) {
    if ((a.contarPiso ?? a.contar)(texto) < a.piso) return fica('abaixo_do_piso')
  }
  const novos = nomesENumerosNovos0912(a.script, texto)
  if (novos.length > 0) return fica('nome_ou_numero_novo', { novos: novos.slice(0, 8) })
  if (!a.integra(texto)) return fica('nao_serviu')
  return { script: texto, relato: relato({ chamou: true, depois, condensada: depois, adotada: true, motivo: longa ? 'melhor_ainda_longa' : 'condensada_cabe' }) }
}

/**
 * Rede (b) da montagem, último recurso: a voz MEDIDA passa da imagem útil do filme em blocos? Então a voz é re-sintetizada mais rápida
 * (texto idêntico), mirando acabar 0,5 s antes da imagem. Até ×1,10 é natural; acima, `acimaDoNatural` (evento) e a voz sai um pouco
 * mais rápida mesmo assim — nunca o fim cortado.
 */
export function aceleracaoDaVozNoMultiBloco0912(a: { vozSegundos: number; imagemUtilSegundos: number | null | undefined }): { precisa: boolean; fator: number; acimaDoNatural: boolean; cobreTudo: boolean } {
  const util = a.imagemUtilSegundos
  const voz = a.vozSegundos
  if (typeof util !== 'number' || !(util > MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912) || !(voz > 0) || voz <= util) return { precisa: false, fator: 1, acimaDoNatural: false, cobreTudo: true }
  const necessario = Math.ceil((voz / (util - MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912)) * 1000) / 1000
  const fator = Math.min(necessario, MULTIBLOCO_ACELERA_MAX_0912)
  return { precisa: true, fator, acimaDoNatural: fator > MULTIBLOCO_ACELERA_NATURAL_0912, cobreTudo: necessario <= MULTIBLOCO_ACELERA_MAX_0912 }
}

/**
 * [revisor 09/12, defeito 1] A previsão da rota: o filme VAI em blocos? A porta (resolverViaMultiBloco0612) devolve ativa para
 * toda conta da casa, mas o despacho ainda exige Standard, sem estrela, 16..60 s, aspecto 9:16|16:9 e nenhum Kling 4 grátis
 * no lugar (omniMultiBlocoDespacho0612 + montarBlocosOmni0612). Sem estas travas, a casa planejaria Kling/Veo/90 s na régua errada.
 */
export function vaiEmBlocos0912(a: {
  viaAtiva: boolean
  hollywoodPath: boolean
  ehStandard: boolean
  estrelaAtiva: boolean
  segundos: number
  aspecto: string | null | undefined
  kling4Candidato: boolean
}): boolean {
  if (a.viaAtiva !== true || a.hollywoodPath || a.ehStandard !== true || a.estrelaAtiva || a.kling4Candidato) return false
  if (a.aspecto && a.aspecto !== '9:16' && a.aspecto !== '16:9') return false
  return duracoesDosBlocosOmni0612(a.segundos) != null
}

/** O claim assinado do nascimento diz se o filme foi despachado em blocos ao Gemini (a montagem lê isto). */
export function claimEhMultiBloco0912(response: unknown): boolean {
  if (!response || typeof response !== 'object') return false
  const mb = (response as Record<string, unknown>).omni_multibloco_0612
  return !!mb && typeof mb === 'object'
}
