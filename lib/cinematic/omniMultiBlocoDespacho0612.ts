import { comTextoDaCamera2612 } from './planoDoGemini2612' // KINEO-PLANO-DO-GEMINI-2612
import type { ForaDoPlano2912 } from './quemNoPlanoCurto2912' // QUEM-NO-PLANO-CURTO-2912
import { comHoraNosPlanos2712 } from '@/lib/cinematic/horaDoDia2712' // KINEO-HORA-DO-DIA-2712
import { blocosEmTodaCena2512, semBlocosEmTodaCena2512 } from '@/lib/cinematic/estiloBlocos2412' // KINEO-BLOCOS-EM-TODA-CENA-2512
import { comFolhaDoObjeto2612, comObjeto2512, semObjeto2512, type ObjetoDaHistoria2512 } from './objetoDaHistoria2512' // KINEO-OBJETO-DA-HISTORIA-2512 · KINEO-FOTOS-QUE-COMBINAM-2612: a folha dele
import { comFotosDasCenas2512, semFotosDasCenas2512 } from './fotosDasCenas2512' // KINEO-FOTOS-DAS-CENAS-2512
import { custoEm1080_2412, entradaEm1080_2412 } from '@/lib/cinematic/hd1080Omni2412' // KINEO-HD1080-2412
import { directRiverFilm } from './continuityPilot1412'
import { falaSemRubrica1112 } from './rubricaNaoViraFala1112'
import { independentBeats, repeatedMiddleBeat, visualClaims } from './shotFidelity'
import { eixoCurtoKling4 } from './cenaKling4'
import { explicitTransfer } from './propPlacement'
import { directSceneSequence, portraitFirst, shotCast } from './propContinuity'
import { inspectFinalShots, inspectSceneSequence, sumShotAudits, type SceneCheck } from './finalShotAudit'
import { pairShot } from '@/lib/kidsCartoon/pair1312'
// KINEO-OMNI-MULTIBLOCO-DESPACHO-0612 [Item 11 · SEM-H3-TOTAL-0612 · TESTE-LONGOS-SEM-H3-0612]:
// Despacho real em paralelo (2..5 blocos <= 15 s) do Gemini Omni Flash v1.2 para filmes Standard de 16..60 s,
// atrás de OMNI_MULTIBLOCO_0612 = 'internal' (OFF ou cliente externo = null, origin/main byte a byte).
//
// Regras invioláveis:
//   · Reutiliza a folha FLUX aprovada (até 2 personagens) em TODOS os blocos com limpeza de nome famoso/IP.
//   · Dispara 1 POST por bloco via submit injetado (submitGeminiTrialVideo), sem retry cego em 5xx/timeout.
//   · Se 1 bloco ref2v receber recusa 4xx (http 400..499 exceto 408), tenta 1× fallback do MESMO bloco sem image_urls
//     no próprio Gemini Omni (i2v com stillUrl aprovado, ou t2v) — NUNCA cai em MiniMax H3!
//   · Se qualquer bloco falhar definitivamente, devolve { ok: false } para a rota cancelar/estornar 100% dos créditos
//     (sem nunca chamar submitAllScenes H3).
//   · Módulo PURO (sem banco, sem rede direta): 100% testável offline com mock submit.
import {
  OMNI_MULTIBLOCO_0612,
  OMNI_PROMPT_MAX_CHARS,
  OMNI_SHOT_MAX_CODEPOINTS,
  OMNI_MULTIBLOCO_0612_VERSAO,
  omniMultiBlocoLigado,
  montarBlocosOmni0612,
  type CenaParaBlocoOmni0612,
  type ModoOmniMultiBloco0612,
  type PlanoOmniMultiBloco0612,
  type ReferenciaOmni0612,
  type CartoonCast,
} from '@/lib/cinematic/omniMultiBloco0612'
import { GEMINI_OMNI_REF_MODEL_0212, GEMINI_OMNI_I2V_MODEL, GEMINI_OMNI_T2V_MODEL } from '@/lib/cinematic/trialOmni0212'
import { blocosComStillDoProtagonista1112 } from '@/lib/cinematic/protagonistaPorStill1112' // KINEO-PROTAGONISTA-POR-STILL-1112
import { escritaEmObjetoNoBloco1112, contagemVazia1112, somaContagem1112 } from '@/lib/cinematic/escritaEmObjeto1112' // KINEO-ESCRITA-EM-OBJETO-1112
import type { VozMedidaDoLongo2612 } from '@/lib/cinematic/corteNaFalaLongo2612' // CORTE-NA-FALA-LONGO-2612

export const OMNI_MULTIBLOCO_DESPACHO_VERSAO = 'omni_multibloco_despacho_0612_v1'

export interface ReferenciaBrutaMultiBloco0612 {
  nome?: string | null
  url?: string | null
}

/**
 * Extrai até 2 folhas FLUX válidas, exclui reprovadas pelo juiz da folha e aplica limpeza de nome famoso/IP
 * antes de injetar no cabeçalho de todos os blocos Omni.
 */
export function extrairReferenciasMultiBloco0612(args: {
  characterReferences?: ReadonlyArray<ReferenciaBrutaMultiBloco0612> | null
  folhasReprovadas?: ReadonlySet<string> | null
  limparNome?: (nome: string) => string
}): ReferenciaOmni0612[] {
  const lista = Array.isArray(args.characterReferences) ? args.characterReferences : []
  const reprovadas = args.folhasReprovadas ?? null
  const out: ReferenciaOmni0612[] = []
  const vistas = new Set<string>()
  for (const item of lista) {
    const url = typeof item?.url === 'string' ? item.url.trim() : ''
    const nomeBruto = typeof item?.nome === 'string' ? item.nome.trim() : ''
    if (!url || !/^https:\/\/\S+$/.test(url)) continue
    if (nomeBruto && reprovadas?.has(nomeBruto)) continue
    if (vistas.has(url)) continue
    vistas.add(url)
    const nomeLimpo = nomeBruto && args.limparNome ? String(args.limparNome(nomeBruto) ?? '').trim() : nomeBruto
    out.push({ url, ...(nomeLimpo ? { descricao: nomeLimpo } : {}) })
    if (out.length >= 2) break
  }
  return out
}

export type SubmitBlocoOmni0612 = (
  entrada: Record<string, unknown>,
  model: string,
) => Promise<{ requestId: string; model: string; submittedAt: string }>

export type DespachoOmniMultiBlocoResultado0612 =
  | {
      ok: true
      versao: string
      ids: string[]
      models: string[]
      clipSeconds: number[]
      inputs: Record<string, unknown>[]
      vidu3112?: import('./reservaVidu3112').MarcaVidu[]
      reservas3112?: (import('./longoNaoCai3112').Pedido3112 | null)[]
      prompts: string[]
      descricoes: string[]
      legendas: string[]
      narracoes: string[]
      blocosQtd: number
      custoEstUsd: number
      posts: number
      fallbacksSemRef: number
      shotAudit?: ReturnType<typeof inspectFinalShots>
      untimedSceneChecks?: SceneCheck[]
      /** KINEO-PROTAGONISTA-POR-STILL-1112 — blocos 2+ que passaram a usar o still do bloco 1 como referência (0 = o de antes) */
      stillComoReferencia1112?: number
      /** KINEO-ESCRITA-EM-OBJETO-1112 — o que a regra da escrita fez no pedido (planejador + texto do juiz). */
      escritaEmObjeto1112?: { planosComObjeto: number; textosTirados: number; textosPedidosLegiveis: number; textoPedidoLongo: number }
      /** KINEO-FALA-X-IMAGEM-BLOCOS-0912 — versão do planejador pela fala quando ele montou os blocos; null/ausente = o de antes */
      /** KINEO-HD1080-2412 — só quando os blocos foram pedidos em 1080p. */
      resolucao?: '1080p'
      falaXImagem0912?: { versao: string; palavrasPorSegundo: number; falaTotalSegundos: number; imagemSegundos: number } | null
      /** CORTE-NA-FALA-LONGO-2612 — só quando a voz medida montou os blocos. */
      corteNaFala2612?: PlanoOmniMultiBloco0612['corteNaFala2612']
      partesDoAutor2612?: PlanoOmniMultiBloco0612['partesDoAutor2612'] // PARTE-DO-AUTOR-2612
    }
  | {
      ok: false
      versao: string
      motivo: string
      posts: number
      idsAceitos: string[]
      blocosFalhos: number[]
      /** KINEO-ENVIO-INCERTO-2612 — algum bloco ficou sem recibo e sem recusa: o motor pode ter recebido. Quem chama não reenvia e não troca de motor. */
      incerto?: true
    }

function erroHttp4xx(err: unknown): number | null {
  if (!err || typeof err !== 'object') return null
  const h = (err as { http?: unknown }).http
  if (typeof h === 'number' && h >= 400 && h < 500 && h !== 408) return h
  return null
}

/** KINEO-ENVIO-INCERTO-2612 — sem recusa explícita (4xx) e com o POST feito, o motor pode ter recebido o bloco. O que parou antes do POST é certeza de que não. */
const semRecusa2612 = (err: unknown): boolean => erroHttp4xx(err) === null && !/^gemini_(?:indisponivel|modelo_fora_da_lista)$/.test(String((err as { message?: unknown } | null)?.message ?? ''))

type PlannedBlock = PlanoOmniMultiBloco0612['blocos'][number]

// Supplementary SCRIPT comparisons for shots excluded from the timed pass.
// Never add these counts to the timed totals. No media, offsets or free text.
export function untimedAuditSummary(checks?: readonly SceneCheck[]) {
  if (!checks?.length || checks.length > 24) return {}
  const counts = { aligned: 0, conflict: 0, unresolved: 0 }
  const seen = new Set<number>()
  for (const shot of checks) {
    if (!shot || !Number.isInteger(shot.index) || shot.index < 0 || shot.index >= 24 || seen.has(shot.index)) return {}
    seen.add(shot.index)
    if (shot.evidence === 'aligned') counts.aligned++
    else if (shot.evidence === 'conflict') counts.conflict++
    else if (shot.evidence === 'unresolved') counts.unresolved++
    else return {}
  }
  return { comparacao_roteiro_sem_tempo_v1: counts }
}

// The voice track can run into the next sentence before the visual cut.
// Give the local reviewer only a complete, uniquely placed scene for an
// automatic repair. A blank entry means the shot cannot safely borrow speech.
function reviewLines(plan: PlanoOmniMultiBloco0612, scenes: readonly CenaParaBlocoOmni0612[]) {
  const clean = (s: string) => s.replace(/\s+/g,' ').trim()
  const lines = scenes.filter(c => c && clean(c.prompt)).map(c => clean(c.voiceover ?? ''))
  const claims = visualClaims(lines)
  const voice = plan.costura.narracaoCompleta
  const aligned = lines.every(Boolean) && lines.join(' ') === voice &&
    clean(plan.blocos.map(b => b.narracaoDoBloco).join(' ')) === voice
  const counts = lines.map(() => 0)
  for (const block of plan.blocos) for (const p of block.planosCurtos) counts[p.cenaIndice]++
  let word = 0
  const spans = lines.map(line => {
    const start = word
    word += line.split(' ').length
    return { start, end: word }
  })
  word = 0
  return plan.blocos.map(block => {
    const start = word
    word += clean(block.narracaoDoBloco).split(' ').filter(Boolean).length
    return block.planosCurtos.map(({ cenaIndice: i }) => {
      const span = spans[i]
      if (!aligned || counts[i] !== 1 || !span || span.start < start || span.end > word) return ''
      if ((i > 0 && !/[.!?]$/.test(lines[i-1])) || (i < lines.length-1 && !/[.!?]$/.test(lines[i]))) return ''
      return falaSemRubrica1112(claims[i]).texto
    })
  })
}

// When a sentence straddles a cut we may still identify its intended visual.
// Keep this separate from timed evidence, prompts, billing and official grades.
// Require one original shot per sentence in order, with a verified full script.
function untimedChecks(plan: PlanoOmniMultiBloco0612, scenes: readonly CenaParaBlocoOmni0612[],
  timed: string[][] | undefined, prompts: readonly unknown[], confirms?: (lines: readonly string[])=>boolean) {
  try {
    if (!timed || !confirms || !timed.some(group=>group.includes('')) || scenes.length > 24) return
    const clean = (s:string) => s.trim().replace(/\s+/g,' ')
    const script = scenes.map(s=>clean(s.voiceover ?? ''))
    const shots = plan.blocos.flatMap(b=>b.planosCurtos)
    if (shots.length !== scenes.length || shots.some((shot,i) =>
        shot.cenaIndice !== i || !script[i] || !clean(scenes[i].prompt))) return
    if (script.join(' ') !== clean(plan.costura.narracaoCompleta) ||
        script.join(' ') !== clean(plan.blocos.map(b=>b.narracaoDoBloco).join(' ')) ||
        !confirms(script) || (!independentBeats(script) && !explicitTransfer(script))) return
    // A corrected middle shot can differ from the original planner input.
    // Accept only an exact replay of that one edit. Compare the submitted
    // prompt independently, and keep the result outside timed counters.
    const changed = shots.filter((shot,i) => clean(shot.prompt) !== clean(scenes[i].prompt) &&
      portraitFirst(shot.prompt) !== scenes[i].prompt)
    if (changed.length) {
      if (changed.length !== 1) return
      const edit = repeatedMiddleBeat(scenes.map(s => s.prompt), script, eixoCurtoKling4)
      if (!edit || edit.index !== changed[0].cenaIndice || edit.text !== changed[0].prompt) return
    }
    const claims = visualClaims(script)
    const checks: SceneCheck[] = []
    let offset = 0
    for (const [b,block] of plan.blocos.entries()) {
      if (timed[b].length !== block.planosCurtos.length) return
      if (timed[b].includes('')) {
        const lines = block.planosCurtos.map(({cenaIndice:i})=>claims[i] === script[i] ? script[i] : '')
        const result = inspectSceneSequence(prompts[b],lines,block.duration)
        if (!result) return
        for (const shot of result) if (!timed[b][shot.index] && lines[shot.index]) {
          checks.push({...shot, index:block.planosCurtos[shot.index].cenaIndice,
            start:offset+shot.start, end:offset+shot.end})
        }
      }
      offset += block.duration
    }
    return checks.length ? checks : undefined
  } catch { return undefined }
}

// An independent request for the next block cannot see a shot number in
// the previous block. Require complete visual and spoken evidence in order,
// without borrowing from split scenes or adding cross-block references.
function verifiedSequence(plan: PlanoOmniMultiBloco0612, scenes: readonly CenaParaBlocoOmni0612[],
  confirms: (lines: readonly string[]) => boolean) {
  const shots = plan.blocos.flatMap(b => b.planosCurtos)
  if (shots.length !== scenes.length || shots.length > 24 ||
      shots.some((shot,i) => shot.cenaIndice !== i ||
        (shot.prompt !== scenes[i].prompt && portraitFirst(shot.prompt) !== scenes[i].prompt))) return
  const lines = reviewLines(plan,scenes).flat()
  if (!lines.every(Boolean) || !independentBeats(lines) || !confirms(lines)) return
  return lines
}

function protectPropSequence(plan: PlanoOmniMultiBloco0612, lines: readonly string[]) {
  const parts = plan.blocos.flatMap(b=>b.planosCurtos.map(s=>s.prompt))
  const sequence = directSceneSequence(parts,lines,null,true)
  if (!sequence) return
  const cast = shotCast(parts)
  const anchors = new Set<number>()
  const updates: string[] = []
  for (const block of plan.blocos) {
    const rows = String(block.input.prompt).split('\n')
    if (rows.length !== block.planosCurtos.length+1) return
    for (const [i,shot] of block.planosCurtos.entries()) {
      const next = sequence[shot.cenaIndice]
      if (next === shot.prompt) continue
      const binding = cast.at(shot.cenaIndice,lines[shot.cenaIndice])
      if (binding?.missing && binding.first !== undefined) anchors.add(binding.first)
      if (!rows[i+1].endsWith('hard cut): '+shot.prompt) ||
          Array.from(next).length > OMNI_SHOT_MAX_CODEPOINTS) return
      rows[i+1] = rows[i+1].slice(0,-shot.prompt.length)+next
    }
    const prompt = rows.join('\n')
    if (prompt.length > OMNI_PROMPT_MAX_CHARS) return
    updates.push(prompt)
  }
  // Protect both the restored shot and the original card it came from.
  for (const [i,block] of plan.blocos.entries()) {
    block.input.prompt = updates[i]
    for (const shot of block.planosCurtos) {
      const next = sequence[shot.cenaIndice]
      if (next !== shot.prompt || anchors.has(shot.cenaIndice)) {
        shot.prompt = next
        shot.confirmedSequenceBeat = true
      }
    }
  }
}

// A proposed visual correction may not delete, add, reorder or retime shots.
// Fall back to this block's existing plan, without another submission.
function reviewedPrompt(block: PlannedBlock, revision: string, verified?: readonly string[]): string {
  const original = String(block.input.prompt)
  if (revision === original || revision.length > OMNI_PROMPT_MAX_CHARS) return original
  const before = original.split('\n'), after = revision.split('\n')
  if (before.length < 2 || before.length !== after.length || !after[0].trim()) return original
  // Only undo an explicit contradiction introduced by the review itself.
  // Keep all unrelated edits. Never infer a fix from incomplete narration.
  const lines = verified && block.planosCurtos.map(p=>verified[p.cenaIndice])
  const baseline = lines && inspectSceneSequence(original,lines,block.duration)
  const proposal = baseline && inspectSceneSequence(revision,lines,block.duration)
  for (let i = 1; i < before.length; i++) {
    const timing = /^\d+-\d+ s \(shot \d+, hard cut\): /.exec(before[i])?.[0]
    if (!timing || !after[i].startsWith(timing) || !after[i].slice(timing.length).trim()) return original
    // Preserve the proven gesture even if the proposed revision flips the
    // action at the same timestamp. Other shots can still be improved.
    const shot = block.planosCurtos[i - 1]
    const reversal = baseline?.[i-1]?.evidence === 'aligned' && proposal?.[i-1]?.evidence === 'conflict'
    if (shot?.confirmedAction || shot?.confirmedSequenceBeat || reversal) after[i] = before[i]
  }
  // The film reviewer can append approved style and continuity instructions.
  // Preserve the original heading if it lost part, style or reference data.
  if (block.cartoon || !after[0].startsWith(before[0])) after[0] = before[0]
  const restored = after.join('\n')
  return restored.length <= OMNI_PROMPT_MAX_CHARS ? restored : original
}

function cartoonWithoutImages(prompt: string, cast: NonNullable<PlannedBlock['cartoon']>): string {
  const names = ['first', 'second'].map((order, i) => {
    const name = cast.names[i]
    return name && /^[\p{L}\p{M} '’-]{1,36}$/u.test(name) ? name : 'the ' + order + ' character'
  })
  // Remove only the image binding, keeping the identity, ending and no-dialogue rules.
  return prompt.replace(cast.references, '')
    .replace(/the (?:person|animal|character) in the (first|second) reference image/gi,
      (_, order: string) => names[order.toLowerCase() === 'first' ? 0 : 1])
    .replace(/<IMAGE_REF_([01])>|@Image([12])\b/g,
      (_, zero, one) => names[zero === undefined ? Number(one) - 1 : Number(zero)])
    .trim()
}

/** Constrói fallback sem image_urls no próprio Gemini Omni (i2v com stillUrl aprovado, ou t2v) — NUNCA H3. */
function fallbackBlocoSemRef0612(
  bloco: PlanoOmniMultiBloco0612['blocos'][number],
  stillUrl: string | null,
): { model: string; input: Record<string, unknown> } {
  const prompt = String(bloco.input.prompt ?? '')
  const promptLimpo = bloco.cartoon ? cartoonWithoutImages(prompt, bloco.cartoon) : prompt
    .replace(/\s*REFERENCES:[^\n]*/g, '')
    .replace(/\s*CHARACTER CONTINUITY:[^\n]*/g, '')
    // A rejected group of photos leaves no usable image index. Keep the names
    // in generated foreground notes. Never collapse two different roles into one.
    .replace(/ \((?:<IMAGE_REF_[01]>|@Image[12]|the (?:person|animal|character) in the (?:first|second) reference image)\)(?= (?:and |clearly visible ))/gi, '')
    .replace(/the (person|animal|character) in the (first|second) reference image/gi, 'the $2 $1')
    .replace(/<IMAGE_REF_0>|@Image1\b/gi, 'the first character')
    .replace(/<IMAGE_REF_1>|@Image2\b/gi, 'the second character')
    .trim()
  if (stillUrl && /^https:\/\/\S+$/.test(stillUrl)) {
    return {
      model: GEMINI_OMNI_I2V_MODEL,
      input: {
        prompt: promptLimpo,
        image_url: stillUrl,
        duration: bloco.duration,
        resolution: '720p',
        aspect_ratio: bloco.aspectRatio,
      },
    }
  }
  return {
    model: GEMINI_OMNI_T2V_MODEL,
    input: {
      prompt: promptLimpo,
      duration: bloco.duration,
      resolution: '720p',
      aspect_ratio: bloco.aspectRatio,
    },
  }
}

/**
 * Monta e despacha todos os blocos Gemini Omni (2..5 blocos <= 15 s) em paralelo.
 * Retorna null quando a chave está 'off', fora da casa exata ou fora do escopo (16..60 s, Standard).
 * Quando ativa e falha, devolve { ok: false } para estorno limpo (NUNCA cai em H3).
 */
export async function despacharOmniMultiBloco0612(args: {
  modo?: ModoOmniMultiBloco0612
  casaExata: boolean
  ehStandard: boolean
  estrelaAtiva: boolean
  forcar3112?: (index: number, entrada: Record<string, unknown>, reserva: import('./longoNaoCai3112').Pedido3112) =>
    Promise<{ job: Awaited<ReturnType<SubmitBlocoOmni0612>>; inputUsado: Record<string, unknown>; marca: import('./reservaVidu3112').MarcaVidu }>
  aberturaEpisodio3112?: (indice: number, plano: string) => Promise<string | null>
  reservar3112?: typeof import('./reservaLongo3112').reservaLongo3112
  segundosAlvo: number
  aspecto?: string | null
  cenas: readonly CenaParaBlocoOmni0612[]
  narracaoCompleta: string
  estiloVisual?: string | null
  referencias?: readonly ReferenciaOmni0612[]
  cartoon?: CartoonCast
  manualShots?: boolean
  confirmsSequence?: (lines: readonly string[], scope?: 'motion') => boolean
  openingStillOnly?: boolean
  guias0812?: boolean
  /** KINEO-FALA-X-IMAGEM-BLOCOS-0912 — a régua da voz do filme (pal/s); só a casa usa (chave 'internal') */
  palavrasPorSegundo?: number | null
  /** CORTE-NA-FALA-LONGO-2612 — a voz do filme, medida antes do vídeo: cada plano começa quando ela começa a frase dele. Ausente = os blocos de antes. */
  vozMedida?: VozMedidaDoLongo2612 | null
  privatePair?: string
  /** KINEO-HD1080-2412 — imagem em 1080p; quem decide é a rota (lib/create/hd1080Filme2412.ts). Ausente = 720p, como hoje. */
  hd1080?: boolean
  /** KINEO-OBJETO-DA-HISTORIA-2512 — a ficha do objeto que carrega a história. Ausente = o pedido de hoje. */
  objetoDaHistoria?: ObjetoDaHistoria2512 | null
  /** KINEO-FICHA-FIEL-2612 — a última conferência de cada plano (quem está nele). Vale no envio, no reenvio sem a referência, na conferência e no registro. Ausente = o pedido de hoje. */
  conferirPlanos?: (prompt: string, /** QUEM-NO-PLANO-CURTO-2912 — quem a leitura tirou, um por linha de plano */ leituras?: readonly (ForaDoPlano2912 | null)[]) => string
  /** KINEO-FOTOS-DAS-CENAS-2512 — a foto aprovada de cada cena vai ao motor junto da folha do personagem. */
  fotosDasCenas?: boolean
  /** Ausente quando o bloco não usa a ficha. Sem URL, mantém a foto comum do plano. */
  editarAbertura3012?: (bloco: PlanoOmniMultiBloco0612['blocos'][number]) => Promise<{ url: string | null } | null>
  /** KINEO-FOTOS-QUE-COMBINAM-2612 — a foto do objeto da história sozinho: vai nos blocos que o mostram, depois das pessoas e antes das fotos das cenas. Ausente = o pedido de antes. */
  folhaDoObjeto?: string | null
  objetoSemElenco2912?: boolean
  /** KINEO-FOTOS-QUE-COMBINAM-2612 — em que cenas o objeto está (0 = a primeira). 'outro' = a foto da cena mostra outro, e não vai ao motor. */
  objetoNasCenas?: ReadonlyMap<number, 'ele' | 'outro'> | null
  submit: SubmitBlocoOmni0612
  primeiroEnvio3112?: (index: number) => void
  onPost?: () => void
  /** KINEO-JUIZ-MULTIBLOCO-1112 — confere e conserta UMA vez o pedido de cada bloco antes do 1º POST; null/erro = o plano de antes. */
  revisarBlocos1112?: (e: { blocos: Array<{ prompt: string; narracaoDoBloco: string; falasPorPlano?: string[] }>; manualShots?: boolean; estiloVisual: string | null; temReferencia: boolean; planoDoStill?: string | null }) => Promise<{ prompts: string[]; narracoes: string[]; protagonista?: { descricao: string | null; naParte1: boolean; pessoa?: boolean; noStill?: boolean } | null } | null>
}): Promise<DespachoOmniMultiBlocoResultado0612 | null> {
  const modo = args.modo ?? OMNI_MULTIBLOCO_0612
  if (!omniMultiBlocoLigado(modo, args.casaExata)) return null
  if (!args.ehStandard || args.estrelaAtiva) return null
  const plano = montarBlocosOmni0612({
    modo,
    casaExata: args.casaExata,
    segundosAlvo: args.segundosAlvo,
    aspecto: args.aspecto,
    cenas: args.cenas,
    narracaoCompleta: args.narracaoCompleta,
    estiloVisual: args.estiloVisual,
    referencias: args.referencias,
    cartoon: args.cartoon,
    manualShots: args.manualShots,
    confirmsSequence: args.confirmsSequence,
    privatePair: !!args.privatePair,
    openingStillOnly: args.openingStillOnly,
    guias0812: args.guias0812 === true,
    palavrasPorSegundo: args.palavrasPorSegundo ?? null, // KINEO-FALA-X-IMAGEM-BLOCOS-0912
    vozMedida: args.vozMedida ?? null, // CORTE-NA-FALA-LONGO-2612
  })
  if (!plano || plano.blocos.length < 2) return null
  let verified: string[] | undefined
  if (args.manualShots === false && args.confirmsSequence && !args.privatePair && !args.referencias?.length &&
      !args.cartoon?.editor && !args.cenas.some(c=>c?.stillUrl)) {
    verified = verifiedSequence(plano,args.cenas,args.confirmsSequence)
    if (verified) protectPropSequence(plano,verified)
  }
  let escritaAposJuiz1112 = contagemVazia1112() // KINEO-ESCRITA-EM-OBJETO-1112 — o que a regra ainda tirou do texto do juiz
  let stillComoReferencia1112 = 0 // KINEO-PROTAGONISTA-POR-STILL-1112 — quantos blocos passaram a usar o still do bloco 1 como referência
  let originaisDoStill1112: Record<number, { model: string; input: Record<string, unknown> }> = {} // KINEO-PROTAGONISTA-VOLTA-1112 (c) — o pedido de antes da troca, por bloco
  // A visual review can paraphrase a line or repeat a future action. Use the
  // original voice windows for the private pair, never the rewritten captions.
  const voiceWindows = args.privatePair && args.casaExata && args.segundosAlvo === 35
    ? plano.blocos.map(b => b.narracaoDoBloco) : null
  if (args.revisarBlocos1112) { // KINEO-JUIZ-MULTIBLOCO-1112 [CEO 11/12 15:32] — o juiz lê o plano REAL (os pedidos de bloco) antes de pagar; nunca bloqueia
    try {
      const temReferencia = plano.blocos.some((b) => Array.isArray((b.input as { image_urls?: unknown }).image_urls) && ((b.input as { image_urls: unknown[] }).image_urls.length > 0))
      // KINEO-PROTAGONISTA-VOLTA-1112 (a) — o plano da cena de onde saiu o still que abre o bloco 1 (pela URL, não por cenasIndices[0]: o planejador
      // por fala pode ter escolhido outro still inicial). Sem a cena, sem prova: o juiz não confirma e o still não vira referência.
      const stillDoBloco1 = typeof plano.blocos[0]?.input?.image_url === 'string' ? String(plano.blocos[0].input.image_url) : ''
      const cenaDoStill = stillDoBloco1 ? args.cenas.find((c) => typeof c.stillUrl === 'string' && c.stillUrl === stillDoBloco1) : undefined
      const bound = args.manualShots === false ? reviewLines(plano,args.cenas) : undefined
      const rev = await args.revisarBlocos1112({
        blocos: plano.blocos.map((b,i) => ({
          prompt: String(b.input.prompt ?? ''), narracaoDoBloco: b.narracaoDoBloco,
          ...(bound ? { falasPorPlano: bound[i] } : {}),
        })),
        manualShots: args.manualShots, estiloVisual: args.estiloVisual ?? null, temReferencia,
        planoDoStill: cenaDoStill ? String(cenaDoStill.prompt ?? '') : null,
      })
      if (rev && rev.prompts.length === plano.blocos.length && rev.prompts.every((p) => typeof p === 'string' && p.trim().length > 0)) {
        // KINEO-ESCRITA-EM-OBJETO-1112 — o juiz reescreve o pedido: a regra da escrita passa de novo no texto dele (idempotente), antes do protagonista guardar os originais
        const escritaDoJuiz1112 = rev.prompts.map((p) => escritaEmObjetoNoBloco1112(p, plano.costura.narracaoCompleta, { casaExata: args.casaExata }))
        escritaDoJuiz1112.forEach((r) => { escritaAposJuiz1112 = somaContagem1112(escritaAposJuiz1112, r.contagem) })
        plano.blocos.forEach((b, i) => {
          b.input = { ...b.input, prompt: reviewedPrompt(b, escritaDoJuiz1112[i].prompt, verified) }
          // The review can remove a known stage direction. It cannot replace
          // narration or change word boundaries used to align audio and clips.
          const line = rev.narracoes?.[i]
          if (typeof line === 'string' && line.trim() && line !== b.narracaoDoBloco &&
              line === falaSemRubrica1112(b.narracaoDoBloco).texto) b.narracaoDoBloco = line
        })
      }
      // KINEO-PROTAGONISTA-POR-STILL-1112 [CEO 11/12 16:01] — sem referência e com protagonista na Parte 1: o still do bloco 1 vira a referência dos blocos 2+
      const porStill = rev?.protagonista ? blocosComStillDoProtagonista1112(plano.blocos.map((b) => ({ model: b.model, input: b.input })), rev.protagonista, { casaExata: args.casaExata }) : null
      if (porStill) { plano.blocos.forEach((b, i) => { b.model = porStill.blocos[i].model; b.input = porStill.blocos[i].input }); stillComoReferencia1112 = porStill.trocados.length; originaisDoStill1112 = porStill.originais }
    } catch { /* o juiz nunca derruba o despacho */ }
  }

  let posts = 0
  let fallbacksSemRef = 0
  // KINEO-PROTAGONISTA-VOLTA-1112 (c) [kineo 3d 17:08] — cenasIndices contam as cenas VÁLIDAS do planejador (prompt não vazio); ler args.cenas
  // direto deslocava o still do fallback depois de qualquer cena vazia (o 3º bloco caía no still da cena anterior). A mesma régua do planejador:
  const cenasDoPlano1112 = args.cenas.filter((c) => c && String(c.prompt ?? '').replace(/\s+/g, ' ').trim().length > 0).map((c) => { const objeto = args.objetoNasCenas?.get(args.cenas.indexOf(c)); return objeto ? { ...c, temObjeto: true, fotoDeFora: objeto === 'outro' } : c }) // KINEO-FOTOS-QUE-COMBINAM-2612: as marcas; a foto continua valendo na volta sem referência
  const pair = args.privatePair && voiceWindows
    ? plano.blocos.map((b, index) => pairShot(b.input, args.privatePair!, {
        story: plano.costura.narracaoCompleta,
        before: voiceWindows.slice(0, index).join(' '),
        current: voiceWindows[index],
        last: index === plano.blocos.length - 1,
      })) : null
  const directed = !pair && args.aspecto === '9:16' && directRiverFilm(args.casaExata, args.segundosAlvo, args.narracaoCompleta, plano.blocos.map(b=>b.duration))
  if (directed) plano.blocos.forEach((b,i)=>{ b.input = { ...b.input, prompt: directed[i] } })
  // Rebind after review. A split sentence or shifted narration is not evidence.
  let auditLines: ReturnType<typeof reviewLines> | undefined
  if (!pair && !directed && args.manualShots === false) {
    try { auditLines = reviewLines(plano, args.cenas) } catch { /* diagnostic only */ }
  }
  const hd = args.hd1080 === true // KINEO-HD1080-2412
  const comBlocos2512 = (input: Record<string, unknown>): Record<string, unknown> => { // KINEO-BLOCOS-EM-TODA-CENA-2512
    const prompt = typeof input.prompt === 'string' ? comObjeto2512(blocosEmTodaCena2512(input.prompt, args.estiloVisual), args.objetoDaHistoria) : input.prompt // KINEO-OBJETO-DA-HISTORIA-2512 — a ficha do objeto entra depois do juiz, no pedido que vai de verdade
    return prompt === input.prompt ? input : { ...input, prompt }
  }
  const conferido2612 = <T,>(prompt: T, bloco: PlanoOmniMultiBloco0612['blocos'][number]): T => (typeof prompt === 'string' && args.conferirPlanos ? args.conferirPlanos(prompt, bloco.planosCurtos.map((p) => p.leitura2912 ?? null)) as T & string : prompt) // KINEO-FICHA-FIEL-2612 · QUEM-NO-PLANO-CURTO-2912
  // KINEO-PLANO-DO-GEMINI-2612 — o último passo: a linha que saiu do montador e que ninguém corrigiu ganha a ação inteira
  const naCamera2612 = (input: Record<string, unknown>, bloco: PlanoOmniMultiBloco0612['blocos'][number]): Record<string, unknown> => { const comCamera = typeof input.prompt === 'string' && bloco.trocas2612 ? { ...input, prompt: comTextoDaCamera2612(input.prompt, bloco.trocas2612) } : input, fiel = conferido2612(comCamera.prompt, bloco); return fiel === comCamera.prompt ? comCamera : { ...comCamera, prompt: fiel } }
  // KINEO-HORA-DO-DIA-2712 — bloco com mais de uma hora: a de cada plano entra no fim da linha, depois da câmera. A conferência lê o pedido sem ela
  const naHora2712 = (input: Record<string, unknown>, bloco: PlanoOmniMultiBloco0612['blocos'][number]): Record<string, unknown> => (typeof input.prompt === 'string' && bloco.etiquetasDaHora2712 ? { ...input, prompt: comHoraNosPlanos2712(input.prompt, bloco.etiquetasDaHora2712) } : input)
  // KINEO-FOTOS-DAS-CENAS-2512 — recusada a referência, o bloco volta ao pedido de antes, sem as fotos
  // Uma abertura pertence ao corte final do bloco. Duas partes da mesma cena podem abrir blocos diferentes.
  const aberturas = new Map<PlanoOmniMultiBloco0612['blocos'][number], string | null>()
  const episodio3112 = new Set<PlanoOmniMultiBloco0612['blocos'][number]>()
  if (args.aberturaEpisodio3112 && !pair) await Promise.all(plano.blocos.map(async bloco => {
    const p = bloco.planosCurtos[0]
    if (!p) return
    const foto = await args.aberturaEpisodio3112!(p.cenaIndice, p.prompt).catch(() => null)
    if (!foto) return
    episodio3112.add(bloco)
    if (Array.isArray(bloco.input.image_urls)) {
      bloco.input = { ...bloco.input, image_urls: [foto], prompt: String(bloco.input.prompt).replace(/@Image\d+/gi, '@Image1') }
    } else {
      bloco.input = { ...bloco.input, image_url: foto }
      bloco.model = GEMINI_OMNI_I2V_MODEL
    }
  }))
  if (args.editarAbertura3012) await Promise.all(plano.blocos.map(async bloco => {
    if (episodio3112.has(bloco) || !Array.isArray(bloco.input.image_urls) || !bloco.input.image_urls.length || !bloco.planosCurtos.length) return
    const abertura = await args.editarAbertura3012!(bloco).catch(() => ({ url: null }))
    if (abertura) aberturas.set(bloco, abertura.url)
  }))
  const comFotos2512 = (input: Record<string, unknown>, bloco: PlanoOmniMultiBloco0612['blocos'][number]) => {
    if (!aberturas.has(bloco)) return args.fotosDasCenas === true ? comFotosDasCenas2512(input, bloco.planosCurtos, cenasDoPlano1112) : input
    const editada = aberturas.get(bloco)
    const fotos = editada ? [...cenasDoPlano1112, { stillUrl: editada }] : cenasDoPlano1112
    const planos = args.fotosDasCenas ? bloco.planosCurtos.slice() : bloco.planosCurtos.slice(0, 1)
    if (editada) planos[0] = { ...planos[0], cenaIndice: fotos.length - 1, foraDaFoto: undefined }
    return comFotosDasCenas2512(input, planos, fotos)
  }
  const comReferencias2612 = (input: Record<string, unknown>, bloco: PlanoOmniMultiBloco0612['blocos'][number]) => comFotos2512(comFolhaDoObjeto2612(input, args.objetoDaHistoria, args.folhaDoObjeto, bloco.planosCurtos.some((p) => (cenasDoPlano1112[p.cenaIndice] as { temObjeto?: boolean } | undefined)?.temObjeto === true), undefined, args.objetoSemElenco2912), bloco) // KINEO-FOTOS-QUE-COMBINAM-2612 — a ordem: as pessoas, a folha do objeto, as fotos das cenas
  const resultados = await Promise.all(
    plano.blocos.map(async (bloco, index) => {
      const primeiraCena = cenasDoPlano1112[bloco.cenasIndices[0]]
      const stillFallback = typeof primeiraCena?.stillUrl === 'string' && !bloco.planosCurtos[0]?.foraDaFoto /* PARTE-DO-AUTOR-2612 */ ? primeiraCena.stillUrl : null
      const deHoje2512 = () => entradaEm1080_2412(comBlocos2512(naHora2712(naCamera2612(bloco.input as unknown as Record<string, unknown>, bloco), bloco)), bloco.model, hd)
      try {
        posts++
        args.primeiroEnvio3112?.(index)
        args.onPost?.()
        if (pair) {
          const { request, receipt, model } = pair[index]
          const job = await args.submit(entradaEm1080_2412(request, model, hd), model)
          return { ok: true as const, bloco, job, inputUsado: entradaEm1080_2412(receipt, model, hd) }
        }
        const audit = inspectFinalShots(naCamera2612(bloco.input as unknown as Record<string, unknown>, bloco).prompt /* KINEO-FICHA-FIEL-2612: a conferência lê o plano com a ação já restaurada, o mesmo que vai */, auditLines?.[index], bloco.duration)
        const enviado = episodio3112.has(bloco) ? deHoje2512() : comReferencias2612(deHoje2512(), bloco)
        // O pedido sem pessoas pode ter nascido de texto ou da foto de abertura. Na recusa, deHoje2512 repõe o pedido e o modelo originais.
        const soObjeto = args.objetoSemElenco2912 && !Array.isArray(bloco.input.image_urls) && Array.isArray(enviado.image_urls)
        if (args.forcar3112 && args.reservar3112) {
          const reserva = args.reservar3112(bloco, enviado, episodio3112.has(bloco) ? [] : cenasDoPlano1112)
          if (!reserva) throw new Error('sem_reserva_do_bloco')
          const r = await args.forcar3112(index, enviado, reserva)
          return { ok: true as const, bloco, audit, ...r, reserva }
        }
        const job = await args.submit(enviado, soObjeto ? GEMINI_OMNI_REF_MODEL_0212 : bloco.model)
        return { ok: true as const, bloco, audit, job, inputUsado: enviado }
      } catch (err) {
        if (args.forcar3112) return { ok: false as const, indice: bloco.indice, incerto: semRecusa2612(err), erro: 'reserva' }
        let http4xx = erroHttp4xx(err)
        // KINEO-FOTOS-DAS-CENAS-2512 — recusado com as fotos das cenas: o mesmo bloco vai de novo sem elas, com o rosto de sempre. Só a recusa do conteúdo (400 e 422); saldo, chave e limite seguem como antes
        if (!pair && ((args.fotosDasCenas === true || aberturas.has(bloco)) && (http4xx === 400 || http4xx === 422) || !!args.folhaDoObjeto && [400, 422].includes(http4xx ?? 0) /* KINEO-FOTOS-QUE-COMBINAM-2612: a folha do objeto sai junto */)) {
          const semFotos = deHoje2512()
          if (comReferencias2612(semFotos, bloco) !== semFotos) {
            try {
              posts++
              args.onPost?.()
              const audit = inspectFinalShots(naCamera2612(bloco.input as unknown as Record<string, unknown>, bloco).prompt, auditLines?.[index], bloco.duration)
              const job = await args.submit(semFotos, bloco.model)
              return { ok: true as const, bloco, audit, job, inputUsado: semFotos }
            } catch (err1) {
              err = err1
              http4xx = erroHttp4xx(err1)
            }
          }
        }
        const temRef = !pair && Array.isArray((bloco.input as { image_urls?: unknown }).image_urls)
        if (http4xx !== null && temRef && !directed) {
          // KINEO-PROTAGONISTA-VOLTA-1112 (c) [kineo 3d 17:08: o 3º bloco caiu na scene-3 e o despacho sem troca usava a scene-4] — bloco que o still
          // do protagonista trocou volta ao pedido ORIGINAL dele (modelo, still inicial do planejador e texto sem a cláusula), nunca a cenasIndices[0]
          const original1112 = originaisDoStill1112[plano.blocos.indexOf(bloco)]
          const alt = original1112 ? { model: original1112.model, input: original1112.input } : fallbackBlocoSemRef0612(bloco, stillFallback)
          // KINEO-PLANO-DO-GEMINI-2612 — a volta sem as fotos também leva a ação inteira: a linha é trocada antes de sair o nome da foto
          const lidoPelaCamera2612 = naCamera2612(original1112 ? alt.input : bloco.input, bloco), auditado2512 = (original1112 ? lidoPelaCamera2612 : fallbackBlocoSemRef0612({ ...bloco, input: lidoPelaCamera2612 }, stillFallback).input).prompt // KINEO-BLOCOS-EM-TODA-CENA-2512 — a conferência lê o plano sem a marca · KINEO-FICHA-FIEL-2612: e com a ação já restaurada
          alt.input = comBlocos2512(naHora2712(original1112 ? naCamera2612(alt.input, bloco) : fallbackBlocoSemRef0612({ ...bloco, input: naCamera2612(bloco.input, bloco) }, stillFallback).input, bloco))
          try {
            posts++
            fallbacksSemRef++
            args.onPost?.()
            const audit = inspectFinalShots(auditado2512, auditLines?.[index], bloco.duration)
            const enviado = entradaEm1080_2412(alt.input, alt.model, hd)
            const jobAlt = await args.submit(enviado, alt.model)
            return { ok: true as const, bloco, audit, job: jobAlt, inputUsado: enviado }
          } catch (err2) {
            return { ok: false as const, indice: bloco.indice, erro: String(err2 instanceof Error ? err2.message : err2), incerto: semRecusa2612(err2) }
          }
        }
        return { ok: false as const, indice: bloco.indice, erro: String(err instanceof Error ? err.message : err), incerto: semRecusa2612(err) }
      }
    }),
  )

  const falhos = resultados.filter((r): r is Extract<typeof r, { ok: false }> => !r.ok)
  if (falhos.length > 0) {
    const idsAceitos = resultados.flatMap((r) => (r.ok ? [r.job.requestId] : []))
    return {
      ok: false,
      versao: OMNI_MULTIBLOCO_DESPACHO_VERSAO,
      motivo: `${falhos.some((f) => f.incerto) ? 'omni_multibloco_envio_incerto' : 'omni_multibloco_bloco_falhou'}:${falhos.map((f) => f.indice).join(',')}`,
      ...(falhos.some((f) => f.incerto) ? { incerto: true as const } : {}), // KINEO-ENVIO-INCERTO-2612
      posts,
      idsAceitos,
      blocosFalhos: falhos.map((f) => f.indice),
    }
  }

  const aceitos = resultados as Array<Extract<(typeof resultados)[number], { ok: true }>>
  const additional = !args.cartoon?.editor && untimedChecks(plano,args.cenas,auditLines,
    aceitos.map(r=>typeof r.inputUsado.prompt === 'string' ? comTextoDaCamera2612(comHoraNosPlanos2712(semObjeto2512(semBlocosEmTodaCena2512(semFotosDasCenas2512(r.inputUsado.prompt)), args.objetoDaHistoria), r.bloco.etiquetasDaHora2712, true), r.bloco.trocas2612, true) /* KINEO-PLANO-DO-GEMINI-2612: a conferência lê o plano de sempre */ : r.inputUsado.prompt),args.confirmsSequence)
  return {
    ok: true,
    versao: OMNI_MULTIBLOCO_DESPACHO_VERSAO,
    shotAudit: sumShotAudits(aceitos.map(r => 'audit' in r ? r.audit : undefined)),
    ...(additional ? {untimedSceneChecks:additional} : {}),
    ids: aceitos.map((r) => r.job.requestId),
    models: aceitos.map((r) => r.job.model),
    clipSeconds: aceitos.map((r) => r.bloco.duration),
    inputs: aceitos.map((r) => r.inputUsado),
    ...(args.forcar3112 && { vidu3112: aceitos.flatMap(r => 'marca' in r ? [r.marca] : []) }),
    ...(args.reservar3112 && { reservas3112: aceitos.map(r => {
      if ('reserva' in r) return r.reserva
      try { return args.reservar3112!(r.bloco, r.inputUsado, episodio3112.has(r.bloco) ? [] : cenasDoPlano1112) }
      catch { return null } // Sem reserva válida, só o Omni. Nunca perca o recibo já aceito.
    }) }),
    prompts: aceitos.map((r) => String(r.inputUsado.prompt ?? '')),
    descricoes: aceitos.map((r) => `Block ${r.bloco.indice}/${plano.blocos.length} (${r.bloco.duration}s)`),
    legendas: aceitos.map((r) => r.bloco.narracaoDoBloco.slice(0, 120)),
    narracoes: aceitos.map((r) => r.bloco.narracaoDoBloco),
    blocosQtd: aceitos.length,
    custoEstUsd: custoEm1080_2412(plano.custo.totalUsd, plano.custo.totalSegundos, hd),
    ...(hd && { resolucao: '1080p' as const }), // KINEO-HD1080-2412
    posts,
    fallbacksSemRef,
    falaXImagem0912: plano.falaXImagem0912 ?? null, // KINEO-FALA-X-IMAGEM-BLOCOS-0912
    ...(plano.corteNaFala2612 ? { corteNaFala2612: plano.corteNaFala2612 } : {}), // CORTE-NA-FALA-LONGO-2612
    ...(plano.partesDoAutor2612 ? { partesDoAutor2612: plano.partesDoAutor2612 } : {}), // PARTE-DO-AUTOR-2612
    stillComoReferencia1112, // KINEO-PROTAGONISTA-POR-STILL-1112
    escritaEmObjeto1112: somaContagem1112(plano.escritaEmObjeto1112 ?? contagemVazia1112(), escritaAposJuiz1112), // KINEO-ESCRITA-EM-OBJETO-1112
  }
}

/** Os segundos que um bloco pode ter no registro assinado. BLOCO-NA-TROCA-DE-CENA-2812 — o bloco de 3 s, que o motor sempre aceitou, também: fora da lista, a montagem perdia o tamanho de todos. */
export const OMNI_MULTIBLOCO_SIGNED_STEPS: readonly number[] = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]

/**
 * Reconhece exclusivamente claims nascidos no despacho Gemini Omni Multi-Bloco
 * (`omni_multibloco_0612` presente e `fal_model` em `google/gemini-omni-flash/`).
 * Qualquer outro claim devolve false (montagem de hoje intacta byte a byte).
 */
export function ehClaimOmniMultiBloco0612(response: Record<string, unknown> | null | undefined): boolean {
  if (!response || typeof response !== 'object') return false
  const marker = response.omni_multibloco_0612
  if (!marker || typeof marker !== 'object') return false
  const fm = response.fal_model
  return typeof fm === 'string' && (fm.startsWith('google/gemini-omni-flash/') || Array.isArray(response.vidu_blocos_3112) && /^(fal-ai\/vidu\/q4|kling\/v4)\//.test(fm))
}

export { OMNI_MULTIBLOCO_0612, OMNI_MULTIBLOCO_0612_VERSAO }
