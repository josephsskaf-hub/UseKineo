// KINEO-JUIZ-MULTIBLOCO-1112 [CEO 11/12 15:32 · QUALIDADE 2; dono: "2 tarefas para melhorar a qualidade dos vídeos"]
// Fato (assinante c38b31d9, generation 684be862, 35 s, Omni em 3 blocos): o juiz do plano saiu cego (juiz_plano_verdict
// {motivo:'plano_vazio', cenas:0, caminho:'classico'}) — no filme longo ninguém conferia o pedido antes de pagar os blocos.
// E a autópsia dos 3 Omni multibloco de 11/12 (CEO 15:37): todo defeito grande cai na troca de bloco (o protagonista muda de
// pessoa, texto garatujado, legenda final cortada, rubrica lida).
//
// Este juiz lê o PLANO REAL do multibloco (os 2 a 4 pedidos de bloco que vão ao Gemini) e confere, antes do 1º POST:
//   texto_na_tela  — a cláusula sem texto de tela (G2) em todo bloco;
//   rubrica        — nenhuma rubrica de tela/montagem ("a logo appears", "cut to", "[Pexels: …]") nos planos nem na fala do bloco;
//   personagem     — com referência: todo bloco cita a referência; sem referência e com protagonista: a MESMA descrição do
//                    protagonista em todo bloco (a descrição sai de UMA chamada gpt-4o-mini, ~US$ 0,0005, só nesse caso);
//   fecho          — o último bloco traz o fecho do filme ("Final shot of the whole film…");
//   estilo         — o estilo pedido (o look) em todo bloco.
// Regra no código, não no modelo: o modelo só DESCREVE o protagonista; quem decide falha e conserto é este módulo.
// Reprovou: reescreve o pedido do bloco UMA vez (só acrescenta cláusula ou tira frase de rubrica) e segue. Nunca bloqueia o
// filme: erro, prazo ou falta de chave = o plano de antes, intocado. Evento juiz_multibloco_verdict (a rota grava).
import { OMNI_CLAUSULA_SEM_DIALOGO_CAIXA_0812, OMNI_SEM_DIALOGO_E_CAIXA_0812 } from './motoresGuias0812'
import { OMNI_LONGO_CLAUSULA_DESFECHO_0912 } from './omniLongoContinuidade0912'
import { ehRubricaDeTela1112, falaSemRubrica1112, frasesDaFala1112 } from './rubricaNaoViraFala1112'
import { cenaComAcaoLigada1112, conferirCenaComAcao1112, type CenaSemAcao1112 } from './cenaComAcao1112' // KINEO-CENA-COM-ACAO-1112

export type ModoJuizMultiBloco1112 = 'off' | 'internal' | 'public'
/** 'public' em observar + consertar (CEO 15:32). 'off' = o despacho de antes, byte a byte. */
export const JUIZ_MULTIBLOCO_1112: ModoJuizMultiBloco1112 = 'public'
export const JUIZ_MULTIBLOCO_VERSAO_1112 = 'juiz_multibloco_1112_v2' // v2: + cena_sem_acao (KINEO-CENA-COM-ACAO-1112)
export const JUIZ_MULTIBLOCO_EVENTO_1112 = 'juiz_multibloco_verdict'
export const JUIZ_MULTIBLOCO_TETO_MS_1112 = 3_500
export const JUIZ_MULTIBLOCO_MAX_CHARS_1112 = 20_000 // = OMNI_PROMPT_MAX_CHARS (lib/cinematic/omniMultiBloco0612.ts)
export const MARCA_PROTAGONISTA_1112 = 'MAIN CHARACTER (the same single person in every Part of this film, never a different face, age or body):'

export function juizMultiBlocoLigado1112(modo: ModoJuizMultiBloco1112 = JUIZ_MULTIBLOCO_1112, casaExata = false): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata)
}

export type FalhaMultiBloco1112 = 'texto_na_tela' | 'rubrica' | 'personagem' | 'fecho' | 'estilo' | 'cena_sem_acao' // KINEO-CENA-COM-ACAO-1112
export type BlocoParaJuiz1112 = { prompt: string; narracaoDoBloco: string; falasPorPlano?: readonly string[] }
export type EntradaJuizMultiBloco1112 = {
  blocos: readonly BlocoParaJuiz1112[]
  /** Explicit visual directions can intentionally be short or differ from the voiceover. */
  manualShots?: boolean
  /** O estilo que a rota mandou (styleAnchor.lookPhrase + suffix) — o mesmo que o montador põe em "STYLE: …". */
  estiloVisual?: string | null
  temReferencia: boolean
  /** Sem referência: a descrição do protagonista (do modelo); null = o filme não tem protagonista recorrente. */
  protagonista?: string | null
  /** KINEO-JUIZ-PLANO-SO-TELA-1112 — false = a fala é do cliente ('Use my script as is'): o juiz não tira frase dela. */
  rubricaNaFala?: boolean
}
export type VereditoMultiBloco1112 = {
  falhas: Array<{ bloco: number; tipo: FalhaMultiBloco1112 }>
  consertos: Array<{ bloco: number; tipo: FalhaMultiBloco1112 }>
  semEspaco: Array<{ bloco: number; tipo: FalhaMultiBloco1112 }>
  prompts: string[]
  narracoes: string[]
  mudou: boolean
  /** KINEO-CENA-COM-ACAO-1112 — cada plano sem cena: bloco, plano, palavras de cena que tinha, quantas eram da fala, se consertou */
  cenaSemAcao: CenaSemAcao1112[]
}

const limpa = (t: unknown): string => String(t ?? '').replace(/\s+/g, ' ').trim()
const trechoDoEstilo = (estilo: string): string => limpa(estilo).slice(0, 40).toLowerCase()

/** O cabeçalho (1ª linha) e os planos ("a-b s (shot n, hard cut): …"). */
function partes(prompt: string): { cabecalho: string; planos: string[] } {
  const linhas = String(prompt ?? '').split('\n')
  return { cabecalho: linhas[0] ?? '', planos: linhas.slice(1) }
}
const juntar = (cabecalho: string, planos: readonly string[]): string => [cabecalho, ...planos].join('\n')

/** Texto do plano sem o rótulo de tempo — onde a rubrica pode ter entrado. */
const CORPO_DO_PLANO = /^(\s*\d+(?:\.\d+)?-\d+(?:\.\d+)?\s*s\s*\([^)]*\):\s*)([\s\S]*)$/

function planoSemRubrica(plano: string): { plano: string; tirou: boolean } {
  const m = CORPO_DO_PLANO.exec(plano)
  if (!m) return { plano, tirou: false }
  // KINEO-JUIZ-PLANO-SO-TELA-1112 — no plano de imagem só sai o elemento gráfico de TELA; a direção de câmera fica (ela é o pedido)
  const frases = frasesDaFala1112(m[2])
  const ficam = frases.filter((f) => !ehRubricaDeTela1112(f))
  if (ficam.length === frases.length || !ficam.join(' ').trim()) return { plano, tirou: false } // plano que ficaria vazio fica como está
  return { plano: m[1] + ficam.join(' '), tirou: true }
}

/** Confere o plano e conserta UMA vez. Puro: não chama rede. */
export function julgarEConsertarBlocos1112(e: EntradaJuizMultiBloco1112): VereditoMultiBloco1112 {
  const falhas: VereditoMultiBloco1112['falhas'] = []
  const consertos: VereditoMultiBloco1112['consertos'] = []
  const semEspaco: VereditoMultiBloco1112['semEspaco'] = []
  const n = e.blocos.length
  const estilo = limpa(e.estiloVisual)
  const protagonista = limpa(e.protagonista).replace(/[.\s]+$/, '')
  const prompts: string[] = []
  const narracoes: string[] = []
  const cenaSemAcao: CenaSemAcao1112[] = [] // KINEO-CENA-COM-ACAO-1112
  e.blocos.forEach((bloco, i) => {
    let { cabecalho, planos } = partes(bloco.prompt)
    let narracao = String(bloco.narracaoDoBloco ?? '')
    const acrescenta = (tipo: FalhaMultiBloco1112, clausula: string) => {
      falhas.push({ bloco: i, tipo })
      const novo = `${cabecalho.replace(/\s+$/, '')} ${clausula}`
      if (juntar(novo, planos).length > JUIZ_MULTIBLOCO_MAX_CHARS_1112) { semEspaco.push({ bloco: i, tipo }); return }
      cabecalho = novo
      consertos.push({ bloco: i, tipo })
    }
    // texto_na_tela (G2) — só quando a chave do G2 não foi desligada de propósito
    if (OMNI_SEM_DIALOGO_E_CAIXA_0812 !== 'off' && !bloco.prompt.includes(OMNI_CLAUSULA_SEM_DIALOGO_CAIXA_0812)) acrescenta('texto_na_tela', OMNI_CLAUSULA_SEM_DIALOGO_CAIXA_0812)
    // rubrica — nos planos e na fala do bloco (a legenda do bloco sai dela)
    const limpos = planos.map(planoSemRubrica)
    const r = e.rubricaNaFala === false ? { texto: narracao, removidas: [] as string[] } : falaSemRubrica1112(narracao) // KINEO-JUIZ-PLANO-SO-TELA-1112
    if (limpos.some((p) => p.tirou) || (r.removidas.length > 0 && r.texto.trim())) {
      falhas.push({ bloco: i, tipo: 'rubrica' })
      planos = limpos.map((p) => p.plano)
      if (r.removidas.length > 0 && r.texto.trim()) narracao = r.texto
      consertos.push({ bloco: i, tipo: 'rubrica' })
    }
    // KINEO-CENA-COM-ACAO-1112 [CEO 11/12 19:40] — cena_sem_acao: plano com menos de 3 palavras de cena (fora ficha, vínculo, proteção,
    // câmera e estilo) ganha o trecho da fala do bloco que ele cobre como ação, e cabe no teto pela (i). Observa e conserta.
    if (!e.manualShots && cenaComAcaoLigada1112()) {
      const c = conferirCenaComAcao1112(planos, narracao, i, undefined, bloco.falasPorPlano)
      if (c.achados.length) {
        falhas.push({ bloco: i, tipo: 'cena_sem_acao' })
        cenaSemAcao.push(...c.achados)
        if (c.achados.some((a) => a.consertou)) { planos = c.planos; consertos.push({ bloco: i, tipo: 'cena_sem_acao' }) }
      }
    }
    // personagem
    if (e.temReferencia) {
      if (!/reference image|<IMAGE_REF_\d>|REFERENCES:/i.test(bloco.prompt)) acrescenta('personagem', 'Keep the same main character as the first reference image, with the exact same face, age and hair.')
    } else if (protagonista && !bloco.prompt.includes(MARCA_PROTAGONISTA_1112)) {
      acrescenta('personagem', `${MARCA_PROTAGONISTA_1112} ${protagonista}.`)
    }
    // fecho — o último bloco de um filme em 2+ blocos
    if (n > 1 && i === n - 1 && !/Final shot of the whole film/i.test(bloco.prompt)) acrescenta('fecho', OMNI_LONGO_CLAUSULA_DESFECHO_0912)
    // estilo
    if (estilo && !bloco.prompt.toLowerCase().includes(trechoDoEstilo(estilo))) acrescenta('estilo', `STYLE: ${estilo}.`)
    prompts.push(juntar(cabecalho, planos))
    narracoes.push(narracao)
  })
  const mudou = prompts.some((p, i) => p !== e.blocos[i].prompt) || narracoes.some((t, i) => t !== String(e.blocos[i].narracaoDoBloco ?? ''))
  return { falhas, consertos, semEspaco, prompts, narracoes, mudou, cenaSemAcao }
}

// ── o protagonista sem referência (a única pergunta ao modelo) ──

export const PROTAGONISTA_SISTEMA_1112 =
  'You read the text plan of a short vertical film that is rendered in separate parts. Decide whether ONE main recurring ' +
  'person or animal carries the story across the parts. If yes, write a fixed visual identity for that character in at most ' +
  '25 words: approximate age, gender, build, skin tone, hair, face details and clothing, using what the text says and choosing ' +
  'concrete plausible details where it is silent. Never write a name, never a real or famous person, never a brand. If the film ' +
  'has no recurring main character (a montage of places, objects or crowds), answer has_main_character false. Also answer shown_in_part_1: true only if that main character clearly appears in PART 1.' + // KINEO-PROTAGONISTA-POR-STILL-1112
  ' Answer main_character_is_person: true only if the main character is a human being (false for an animal, a creature, a robot or an object).' +
  ' Answer main_character_in_still: true only if the shot under "STILL OF PART 1" clearly shows that main character as a visible subject; false if that shot is empty, a landscape, an object or other people, or if there is no such shot.' // KINEO-PROTAGONISTA-VOLTA-1112 [kineo 3d 16:39 e 17:08: cais vazio, collie]
export const PROTAGONISTA_SCHEMA_1112 = {
  name: 'protagonista',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    properties: { has_main_character: { type: 'boolean' }, description: { type: 'string' }, shown_in_part_1: { type: 'boolean' }, main_character_is_person: { type: 'boolean' }, main_character_in_still: { type: 'boolean' } }, // KINEO-PROTAGONISTA-POR-STILL-1112 · KINEO-PROTAGONISTA-VOLTA-1112
    required: ['has_main_character', 'description', 'shown_in_part_1', 'main_character_is_person', 'main_character_in_still'],
  },
} as const

/** A descrição que sai do modelo só entra se for curta, sem nome próprio inventado e sem marca de outra regra. */
const DESCRICAO_NAO_FISICA_1112 = /\b(?:add|adds|adding|make|makes|let|show|shows|put|include|insert|use|write|display|render|generate|create|keep|ensure|avoid|remove|ignore|follow|please|must|should|always|never|do\s+not|don't|text|texts|caption|captions|subtitle|subtitles|title|titles|logo|logos|words|lettering|typography|overlay|speak|speaks|speaking|talk|talks|talking|say|says|saying|said|sing|sings|dialogue|dialog|voice|narrat\w*|lip[- ]?sync|camera|close-?up|shot|shots|scene|scenes|prompt|instruction\w*)\b/i
export function descricaoAceita1112(bruto: unknown): string | null {
  if (!bruto || typeof bruto !== 'object') return null
  const b = bruto as { has_main_character?: unknown; description?: unknown }
  if (b.has_main_character !== true) return null
  const d = limpa(b.description).replace(/[.\s]+$/, '')
  if (!d || d.length < 12) return null
  if (d.split(/\s+/).length > 32 || d.length > 220) return null
  if (/[<>@\[\]]|reference image|https?:/i.test(d)) return null
  // KINEO-RUBRICA-VOLTA-1112 [VOLTA do kineo 3d, item 3: "Add bold opening text and make them speak" foi parar no pedido] — o campo é de
  // IDENTIDADE: só descrição física. Fora: verbo de comando, texto/legenda/título/logo, fala/voz, câmera/plano/cena, ordem ao modelo.
  if (DESCRICAO_NAO_FISICA_1112.test(d)) return null
  return d
}

export async function descreverProtagonista1112(args: {
  texto: string
  apiKey?: string | null
  fetchImpl?: typeof fetch
  timeoutMs?: number
  model?: string
}): Promise<{ descricao: string | null; motivo: string; usd: number; ms: number; naParte1?: boolean; pessoa?: boolean; noStill?: boolean; textoEnviado?: string }> {
  const inicio = Date.now()
  const key = args.apiKey ?? (typeof process !== 'undefined' ? process.env.OPENAI_API_KEY : undefined)
  if (!key) return { descricao: null, motivo: 'sem_chave', usd: 0, ms: 0 }
  const texto = String(args.texto ?? '').slice(0, PROTAGONISTA_TEXTO_MAX_1112) // KINEO-PROTAGONISTA-VOLTA-1112 [kineo 3d 17:42]: o mesmo teto do montador do texto
  if (!texto.trim()) return { descricao: null, motivo: 'sem_texto', usd: 0, ms: 0 }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), Math.max(200, args.timeoutMs ?? JUIZ_MULTIBLOCO_TETO_MS_1112))
  try {
    const res = await (args.fetchImpl ?? fetch)('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: args.model ?? 'gpt-4o-mini',
        temperature: 0.2,
        seed: 11,
        max_tokens: 160, // KINEO-PROTAGONISTA-VOLTA-1112 — dois campos a mais
        response_format: { type: 'json_schema', json_schema: PROTAGONISTA_SCHEMA_1112 },
        messages: [{ role: 'system', content: PROTAGONISTA_SISTEMA_1112 }, { role: 'user', content: texto }],
      }),
    })
    const ms = Date.now() - inicio
    if (!res.ok) return { descricao: null, motivo: `http_${res.status}`, usd: 0, ms }
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }>; usage?: { prompt_tokens?: number; completion_tokens?: number } }
    const usd = ((data.usage?.prompt_tokens ?? 0) * 0.15 + (data.usage?.completion_tokens ?? 0) * 0.6) / 1e6
    let bruto: unknown = null
    try { bruto = JSON.parse(data.choices?.[0]?.message?.content ?? '') } catch { return { descricao: null, motivo: 'json_invalido', usd, ms } }
    const descricao = descricaoAceita1112(bruto)
    const naParte1 = Boolean(descricao) && (bruto as { shown_in_part_1?: unknown } | null)?.shown_in_part_1 === true // KINEO-PROTAGONISTA-POR-STILL-1112
    // KINEO-PROTAGONISTA-VOLTA-1112 — só true explícito conta (na dúvida, o still do bloco 1 não vira referência)
    const pessoa = Boolean(descricao) && (bruto as { main_character_is_person?: unknown } | null)?.main_character_is_person === true
    const noStill = Boolean(descricao) && (bruto as { main_character_in_still?: unknown } | null)?.main_character_in_still === true
    return { descricao, motivo: descricao ? 'ok' : 'sem_protagonista', usd, ms, naParte1, pessoa, noStill, textoEnviado: texto } // textoEnviado: o que o modelo leu de fato
  } catch (err) {
    return { descricao: null, motivo: (err as { name?: string })?.name === 'AbortError' ? 'prazo' : 'erro', usd: 0, ms: Date.now() - inicio }
  } finally {
    clearTimeout(timer)
  }
}

/** O texto que o modelo lê: os planos e a fala de todos os blocos, sem os cabeçalhos técnicos. */
/** KINEO-PROTAGONISTA-VOLTA-1112 [kineo 3d 17:42, CEO 18:05] — o teto do texto que o modelo lê (antes um slice cego de 6.000 no descrever). */
export const PROTAGONISTA_TEXTO_MAX_1112 = 6000
/** O bloco exato do still do bloco 1 (o plano de onde saiu a imagem que abre a Parte 1); '' sem plano. */
export function blocoDoStill1112(planoDoStill?: string | null): string {
  const still = limpa(planoDoStill ?? '').slice(0, 600)
  return still ? `STILL OF PART 1 (the picture Part 1 starts from):\n${still}\n\n` : ''
}
export function textoParaOProtagonista1112(blocos: readonly BlocoParaJuiz1112[], planoDoStill?: string | null): string {
  const corpo = blocos.map((b, i) => `PART ${i + 1}\nNarration: ${limpa(b.narracaoDoBloco)}\nShots:\n${partes(b.prompt).planos.join('\n')}`).join('\n\n')
  // KINEO-PROTAGONISTA-VOLTA-1112 [kineo 3d 17:42] — o still vai ANTES do corpo e o corpo usa só o espaço que sobra: em plano longo (60 s,
  // 5 blocos) o corte de 6.000 caracteres tirava a prova do pedido e o juiz respondia main_character_in_still sem tê-la lido
  const still = blocoDoStill1112(planoDoStill)
  return still + corpo.slice(0, Math.max(0, PROTAGONISTA_TEXTO_MAX_1112 - still.length))
}

/**
 * O juiz inteiro (o que o despacho chama antes do 1º POST). Nunca lança: qualquer erro devolve o plano de antes e o motivo.
 */
export async function juizDoMultiBloco1112(args: {
  blocos: readonly BlocoParaJuiz1112[]
  manualShots?: boolean
  estiloVisual?: string | null
  temReferencia: boolean
  rubricaNaFala?: boolean
  modo?: ModoJuizMultiBloco1112
  casaExata?: boolean
  /** KINEO-PROTAGONISTA-VOLTA-1112 — o plano da cena cujo still abre a Parte 1 (null = sem prova: o still não vira referência) */
  planoDoStill?: string | null
  descrever?: (texto: string) => Promise<{ descricao: string | null; motivo: string; usd: number; ms: number; naParte1?: boolean; pessoa?: boolean; noStill?: boolean; textoEnviado?: string }>
}): Promise<(VereditoMultiBloco1112 & { versao: string; protagonista: string | null; protagonistaNaParte1: boolean; protagonistaPessoa: boolean; protagonistaNoStill: boolean; planoDoStillEnviado: boolean; motivoProtagonista: string; usd: number; ms: number }) | null> {
  if (!juizMultiBlocoLigado1112(args.modo ?? JUIZ_MULTIBLOCO_1112, args.casaExata === true)) return null
  const inicio = Date.now()
  try {
    let protagonista: string | null = null
    let protagonistaNaParte1 = false // KINEO-PROTAGONISTA-POR-STILL-1112
    let protagonistaPessoa = false // KINEO-PROTAGONISTA-VOLTA-1112
    let protagonistaNoStill = false // KINEO-PROTAGONISTA-VOLTA-1112
    let planoDoStillEnviado = false // KINEO-PROTAGONISTA-VOLTA-1112 [kineo 3d 17:42]
    let motivoProtagonista = 'com_referencia'
    let usd = 0
    if (!args.temReferencia && args.blocos.length > 1) {
      const textoDoJuiz = textoParaOProtagonista1112(args.blocos, args.planoDoStill)
      const d = await (args.descrever ?? ((texto) => descreverProtagonista1112({ texto })))(textoDoJuiz)
      // KINEO-PROTAGONISTA-VOLTA-1112 [kineo 3d 17:42] — a prova só vale se o bloco do still estava no texto EFETIVAMENTE enviado ao modelo
      const bloco = blocoDoStill1112(args.planoDoStill)
      const enviado = typeof d.textoEnviado === 'string' ? d.textoEnviado : textoDoJuiz.slice(0, PROTAGONISTA_TEXTO_MAX_1112)
      planoDoStillEnviado = bloco.length > 0 && enviado.includes(bloco)
      protagonista = d.descricao
      protagonistaNaParte1 = Boolean(d.descricao) && d.naParte1 === true // KINEO-PROTAGONISTA-POR-STILL-1112
      protagonistaPessoa = Boolean(d.descricao) && d.pessoa === true // KINEO-PROTAGONISTA-VOLTA-1112
      protagonistaNoStill = Boolean(d.descricao) && planoDoStillEnviado && d.noStill === true // KINEO-PROTAGONISTA-VOLTA-1112: sem o still no pedido enviado, não há prova
      motivoProtagonista = d.motivo
      usd = d.usd
    }
    const v = julgarEConsertarBlocos1112({ blocos: args.blocos, manualShots: args.manualShots, estiloVisual: args.estiloVisual, temReferencia: args.temReferencia, protagonista, rubricaNaFala: args.rubricaNaFala })
    return { ...v, versao: JUIZ_MULTIBLOCO_VERSAO_1112, protagonista, protagonistaNaParte1, protagonistaPessoa, protagonistaNoStill, planoDoStillEnviado, motivoProtagonista, usd, ms: Date.now() - inicio }
  } catch {
    return null
  }
}
