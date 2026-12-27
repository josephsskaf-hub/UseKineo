// Push #235 — User-script parser for Fast Mode.
//
// Root problem this fixes: when a user pastes a fully-authored script that
// already specifies the exact stock footage per beat with `[Pexels: QUERY]`
// markers (and optionally a `speed: 1.05` directive), the old pipeline threw
// all of it away — it truncated the prompt to 400 chars and let GPT invent its
// own scenes, voiceover, and Pexels queries. The result was footage that had
// nothing to do with what the user asked for (e.g. a candle for a rocket
// topic) and narration the user never wrote.
//
// This module extracts the user's intent verbatim so the rest of the Fast Mode
// pipeline can honor it instead of re-generating from scratch.
//
//   parseUserScript(raw) → {
//     hasMarkers,   // true when at least one [Pexels: ...] marker was found
//     segments,     // ordered { voiceover, pexelsQuery } — one per marker
//     narration,    // full spoken text, markers + directives stripped
//     speed,        // parsed "speed: X" directive, or null
//   }

export interface ParsedSegment {
  /** The narration the TTS should speak for this segment (markers stripped). */
  voiceover: string
  /** The exact Pexels search query the user specified for this segment. */
  pexelsQuery: string
}

export interface ParsedScript {
  hasMarkers: boolean
  segments: ParsedSegment[]
  /** Full narration with all markers/directives removed, whitespace collapsed. */
  narration: string
  /** Explicit playback speed from a `speed:` directive (0.7–1.3), or null. */
  speed: number | null
}

// Matches [Pexels: query], [pexels - query], [PEXELS: query], etc. The label is
// case-insensitive and a ':' or '-' separator is optional. Captured group 1 is
// the raw query text.
const PEXELS_MARKER = /\[\s*pexels\s*[:\-–]?\s*([^\]]+?)\s*\]/gi

// Matches a standalone speed directive anywhere in the text:
//   "speed: 1.05", "speed = 1.1", "Speed 0.95"
const SPEED_DIRECTIVE = /\bspeed\s*[:=]?\s*(\d+(?:\.\d+)?)/i

// Lines that are configuration/stage directions, never narration. Dropped from
// the spoken text so the narrator doesn't read "duration 45 seconds" out loud.
// Push #238 adds platform/resolution/orientation and the multi-word "aspect
// ratio" label so a leading metadata header block is stripped line-by-line.
const DIRECTIVE_LINE = /^\s*(speed|duration|voice|music|format|aspect\s*ratio|aspect|ratio|resolution|platform|orientation|style|tone|language|idioma|velocidade)\s*[:=]/i

// Push #238 — video-format spec lines that leak from a user's header block and
// are NEVER narration, e.g. "YouTube Short format, 9:16, 1 legend only",
// "Format: 9:16 vertical", "1 subtitle only". Matches when the line:
//   - contains a 9:16 aspect ratio anywhere ("9:16", "9 : 16") — always a spec,
//   - mentions a "YouTube Short(s) format" directive, or
//   - ends with "<n> legend(s) only" / "subtitle(s) only".
// Kept deliberately narrow so ordinary narration that merely says "YouTube" or
// "format" survives.
const FORMAT_SPEC_LINE = /\b9\s*:\s*16\b|youtube\s+shorts?\s+format|\b(legends?|subtitles?)\s+only\s*[.!]?$/i

// A line that's nothing but dash/em-dash/en-dash decoration ("———", "-----").
const DASH_ONLY_LINE = /^[\s—–-]+$/
// Markdown header line ("## HOOK", "# Introduction").
const MARKDOWN_HEADER_LINE = /^\s*#{1,6}\s+\S/
// Strips an em-dash/en-dash/hyphen fence from both ends ("— HOOK —" → "HOOK").
const FENCED_LINE = /^[—–-]{1,3}\s*([\s\S]*?)\s*[—–-]{1,3}$/
/** "TITLE:", "VIDEO SETTINGS:", "EDITING:" — caixa alta, dois-pontos, linha vazia depois. */
const UPPERCASE_SECTION_LINE = /^([A-Z][A-Z0-9 /&()-]{2,40}):\s*$/
// Push #240 — an editing bullet point ("- Total length: ~52s", "- ZERO black
// frames"). Hyphen + space + text. Never narration. Note: section headers that
// use a hyphen fence ("- HOOK -") are detected as headers BEFORE this rule runs
// in cleanNarration, so this never swallows a header.
const BULLET_LINE = /^\s*-\s+\S/

// Push #240 — section-aware parsing.
//
// A user's full template is divided into named sections fenced like "— HOOK —"
// or "— VOICE (ElevenLabs) —". Some sections are NARRATION (their body text is
// spoken) and some are METADATA (their body is production notes that must never
// be spoken or captioned). The old line-by-line filter missed the metadata
// section bodies because the headers carry mixed-case parentheticals ("VOICE
// (ElevenLabs)", "EDITING (CapCut)") that defeat the ALL-CAPS heuristic, so the
// header AND its content leaked into the narration.
//
// These are the metadata-only section names (normalized: lowercased, dashes →
// spaces, parentheticals and digits stripped). When the parser enters one of
// these sections it drops every line until the next named section header.
const NON_NARRATION_SECTION_KEYWORDS = new Set([
  'on screen legend',
  'legend',
  'voice',
  'editing',
  // KINEO-BRIEF-DO-CHATGPT-2026-09-13 — o formato do fundador (H3, 13/09 22:34):
  // "TITLE:", "VIDEO SETTINGS:", "EDITING:" como cabeçalhos em caixa alta com
  // dois-pontos; o dry-run mostrou a voz lendo o título e o bloco de edição.
  'title',
  'settings',
  'video settings',
  'thumbnail',
  'description',
  'hashtags',
  'tags',
  'chapters',
  'chapter text',
  'on screen text',
  'graphics',
  'music',
  'sound',
  'format',
  'style',
  'post production',
  'b roll',
  'capcut',
  'elevenlabs',
  'notes',
  'instructions',
])

/**
 * Normalize a section header body for keyword matching: lowercase, strip
 * parentheticals ("(1 only)", "(ElevenLabs)"), strip digits ("MICRO
 * RECOMPENSA 1" → "micro recompensa"), turn dashes into spaces ("ON-SCREEN" →
 * "on screen"), and collapse whitespace.
 */
function normalizeSectionName(body: string): string {
  return body
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[0-9]+/g, ' ')
    .replace(/[—–-]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

/**
 * If `line` is a named section header ("— HOOK —", "## VOICE", "- CTA -"),
 * return its normalized name; otherwise null. Pure dash decoration ("———") is
 * NOT a named header — it returns null so it can't reset the section mode.
 */
function sectionHeaderName(line: string): string | null {
  const t = line.trim()
  if (!t) return null
  if (DASH_ONLY_LINE.test(t)) return null
  let body: string | null = null
  const fenced = FENCED_LINE.exec(t)
  if (fenced) {
    body = fenced[1]
  } else if (MARKDOWN_HEADER_LINE.test(t)) {
    body = t.replace(/^#{1,6}\s*/, '')
  } else {
    // KINEO-BRIEF-DO-CHATGPT-2026-09-13 — cabeçalho em caixa alta com dois-pontos
    // e NADA depois ("TITLE:", "VIDEO SETTINGS:", "EDITING:") é seção nomeada.
    // Com conteúdo na mesma linha ("STYLE: Bright") continua sendo rótulo de
    // produção (STAGE_LABEL_LINE), não seção.
    const upper = UPPERCASE_SECTION_LINE.exec(t)
    if (upper) body = upper[1]
  }
  if (body === null) return null
  return normalizeSectionName(body)
}

/**
 * True when a (normalized) section name is a metadata-only section whose body
 * must be dropped. Matches an exact keyword, a multi-word keyword as a
 * substring, or a single-word keyword as a whole word (so compound headers like
 * "voiceover notes" still match "notes" without "legend" matching "legendary").
 */
function isNonNarrationSection(name: string): boolean {
  if (!name) return false
  if (NON_NARRATION_SECTION_KEYWORDS.has(name)) return true
  const words = name.split(' ')
  for (const kw of NON_NARRATION_SECTION_KEYWORDS) {
    if (kw.includes(' ')) {
      if (name.includes(kw)) return true
    } else if (words.includes(kw)) {
      return true
    }
  }
  return false
}

/**
 * Push #237 — true when a line is a section header / stage direction rather than
 * narration, so it must be dropped before the text is spoken or captioned.
 * Catches:
 *   - directive lines      (speed:/duration:/voice:/format:/platform:/...)  [DIRECTIVE_LINE]
 *   - format spec lines    ("YouTube Short format, 9:16, 1 legend only")    [FORMAT_SPEC_LINE]
 *   - markdown headers     ("## HOOK", "# Introduction")
 *   - dash-only separators ("———", "-----")
 *   - em-dash headers      ("— MICRO RECOMPENSA —", "— CTA —", "- HOOK -")
 *   - ALL-CAPS stage cues  ("HOOK", "CTA", "BEAT 1", "SCENE 1", "BEAT 1:")
 *
 * An ALL-CAPS cue is detected as: after stripping any surrounding dash fence and
 * leading markdown hashes, the remainder has an uppercase letter and NO lowercase
 * letter — so normal sentence-case narration is never removed. Handles both the
 * em-dash "—" and regular hyphen "-" fence variants.
 */
function isDroppableLine(line: string): boolean {
  if (DIRECTIVE_LINE.test(line)) return true
  if (FORMAT_SPEC_LINE.test(line)) return true
  const t = line.trim()
  if (!t) return false
  if (DASH_ONLY_LINE.test(t)) return true
  if (BULLET_LINE.test(t)) return true
  if (MARKDOWN_HEADER_LINE.test(t)) return true
  const fenced = FENCED_LINE.exec(t)
  const body = (fenced ? fenced[1] : t).replace(/^#{1,6}\s*/, '').trim()
  if (!body) return Boolean(fenced)
  // KINEO-ROTEIRO-LIMPO-0312 — escrita sem caixa (CJK, árabe, hebraico, tailandês, devanágari…) não tem minúscula: "我用AI做了…" e
  // "精緻3D Q版動畫…" (vídeo d8040f98, narração zerada) passavam por rótulo em MAIÚSCULAS e a linha inteira sumia. Com letra \p{Lo}
  // a linha é fala; rótulo de verdade ("HOOK", "SCENE 2", "CTA") não tem nenhuma.
  // Revisão do Gemini (03/12, achado 3): cirílico e grego TÊM caixa (\p{Ll}) — "Маленький котёнок играет с AI…" sumia com o
  // !/[a-z]/ só ASCII. Rótulo em MAIÚSCULAS = letra latina maiúscula e NENHUMA minúscula de escrita alguma nem letra sem caixa.
  return /[A-Z]/.test(body) && !/[\p{Ll}\p{Lo}]/u.test(body)
}

/**
 * Strip residual bracketed directions (e.g. [HOOK], [Scene 2], leftover
 * markers), directive / section-header / stage-direction lines, metadata
 * section bodies, and collapse whitespace. Turns a raw narration chunk into
 * clean spoken text.
 *
 * Push #240 — section-aware. Walks the lines tracking whether we're inside a
 * metadata-only section ("— VOICE —", "— EDITING —", "— ON-SCREEN LEGEND —").
 * A named section header always drops the header line itself and either enters
 * (metadata) or exits (narration) metadata mode; while in metadata mode EVERY
 * line is dropped until the next named header. Dash-only decoration does not
 * change the mode. This handles mixed-case headers like "VOICE (ElevenLabs)"
 * that the ALL-CAPS line heuristic could not catch.
 */
// Fix 13/06 — INLINE stage prefixes. Lines like "HOOK: [Pexels: x] Five..."
// or "MICRO REWARD 1: Habit one..." contain lowercase narration, so the
// ALL-CAPS line heuristic never dropped them and the TTS spoke "micro reward
// one" aloud (Joseph's gift-video render). This strips an UPPERCASE-ONLY
// stage prefix (EN + PT variants, optional number/parenthetical, ending in
// a colon/dash) from the head of a narration line. Uppercase-only on purpose:
// real narration like "Fact one: octopuses..." is mixed-case and untouched.
const INLINE_STAGE_PREFIX =
  /^\s*(?:HOOK|GANCHO|INTRO|OUTRO|CTA|PAYOFF|PAGAMENTO|ESCALATION|ESCALADA|RHYTHM|RITMO|MICRO\s+(?:REWARD|RECOMPENSA)(?:\s*\d+)?|BEAT(?:\s*\d+)?|SCENE(?:\s*\d+)?|CENA(?:\s*\d+)?|FACT(?:\s*\d+)?|FATO(?:\s*\d+)?|PART(?:\s*\d+)?|STEP(?:\s*\d+)?)\s*(?:\([^)]*\))?\s*[:\-–—]\s*/

// ═══ KINEO-ROTEIRO-LIMPO-0312 — rótulo de estrutura nunca é fala ═══
// CASO (filme 0212-1726-93bfb28c, 02/12, Omni 15 s, nota 4): o escritor ("Let AI structure") devolveu
// "**HOOK** [Pexels: …] What happens…\n\n**PAYOFF** [Pexels: …] After exploring…". O INLINE_STAGE_PREFIX exige
// dois-pontos/traço logo depois do rótulo e começo de linha SEM decoração; o "**" desarmava a regra, o `[*_]` virava
// espaço no fim e o compose (stripScriptMarkers) entregou "HOOK What happens… PAYOFF After…" à voz e à legenda.
// Regras (determinísticas, nenhuma chamada de modelo), na CABEÇA da linha:
//   1. rótulo EMBRULHADO ("**HOOK**", "**Hook:**", "__CTA__", "[HOOK]", "(Intro)") sai em qualquer caixa;
//   2. rótulo + dois-pontos ("Hook:", "Gancho:", "Desfecho:", "Accroche :", "Scene 2:") sai em qualquer caixa;
//   3. rótulo em MAIÚSCULAS seguido de fala ("HOOK What happens") sai — só em maiúsculas.
// E no MEIO do texto já juntado, só depois de fim de frase ("…space? PAYOFF After…"): rótulo em MAIÚSCULAS, ou rótulo
// com dois-pontos em qualquer caixa. Palavra legítima no meio da frase ("the hook of the song", "a big payoff",
// "click the CTA button") nunca casa: minúscula sem dois-pontos, ou maiúscula sem fim de frase antes.
// KINEO-ROTULOS-FALADOS-0812 — filme de 08/12 (00:03–00:04): "HOOK: X. BODY: Y. PAYOFF: Z." → a voz disse "Body" e a legenda
// mostrou "BODY". O rótulo do MEIO (body/corpo/middle/desenvolvimento/desarrollo/cuerpo) entra só nas formas com separador,
// embrulhadas ou sozinhas na linha. Fica FORA da lista em maiúsculas sem separador ("MIDDLE EAST", "BODY COUNT" são fala).
const ROTULO_MEIO_0812 = String.raw`body|corpo|middle|desenvolvimento|desarrollo|cuerpo`
const ROTULO_ESTRUTURA_0312 = String.raw`hook|payoff|cta|call\s+to\s+action|intro|outro|micro[\s-]+(?:reward|recompensa)(?:\s*\d+)?|beat\s*\d+|scene\s*\d+|cena\s*\d+|escena\s*\d+|sc[èe]ne\s*\d+|szene\s*\d+|gancho|desfecho|desenlace|accroche|d[ée]nouement|aufh[äa]nger|aufl[öo]sung|${ROTULO_MEIO_0812}`
const ROTULO_ESTRUTURA_MAIUSCULO_0312 = String.raw`HOOK|PAYOFF|CTA|INTRO|OUTRO|MICRO[\s-]+(?:REWARD|RECOMPENSA)(?:\s*\d+)?|BEAT\s*\d+|SCENE\s*\d+|CENA\s*\d+|ESCENA\s*\d+|GANCHO|DESFECHO|DESENLACE|ACCROCHE|D[ÉE]NOUEMENT|AUFH[ÄA]NGER|AUFL[ÖO]SUNG`
const DECORACAO_0312 = String.raw`[\s>#•·\-–—]*`
const ROTULO_EMBRULHADO_0312 = new RegExp(String.raw`^${DECORACAO_0312}(?:\*{1,2}|_{1,2}|\[|\()\s*(?:${ROTULO_ESTRUTURA_0312})(?![\p{L}])\s*(?:\([^)]{0,40}\))?\s*[:：.\-–—]?\s*(?:\*{1,2}|_{1,2}|\]|\))\s*[:：\-–—]?\s*`, 'iu')
// Separador em qualquer caixa: dois-pontos, traço com espaço antes ("Hook - …", "Scene 1 - …") ou travessão ("Payoff— …").
// Hífen colado ("Hook-up") nunca é separador. [revisão do Gemini 03/12, achado 2]
const SEPARADOR_MISTO_0312 = String.raw`(?:\s*[:：]|\s+[\-–—]|\s*[–—])`
const ROTULO_DOIS_PONTOS_0312 = new RegExp(String.raw`^${DECORACAO_0312}[*_]{0,2}\s*(?:${ROTULO_ESTRUTURA_0312})(?![\p{L}])\s*(?:\([^)]{0,40}\))?\s*[*_]{0,2}${SEPARADOR_MISTO_0312}\s*[*_]{0,2}\s*`, 'iu')
// Linha que é SÓ o rótulo, em qualquer caixa ("Payoff", "Hook:", "**Intro**", "Scene 1 -"): sai também no modo estrito.
const ROTULO_SOZINHO_0312 = new RegExp(String.raw`^${DECORACAO_0312}[*_\[(]{0,2}\s*(?:${ROTULO_ESTRUTURA_0312})(?![\p{L}])\s*(?:\([^)]{0,40}\))?\s*[*_\])]{0,2}\s*[:：.\-–—]?\s*[*_]{0,2}\s*$`, 'iu')
const SEPARADOR_0312 = String.raw`(?:\s*[:：\-–—]\s*|\s+)(?=\S)` // CJK não põe espaço depois do "：" ("HOOK：年輕男性…")
const ROTULO_MAIUSCULO_SOLTO_0312 = new RegExp(String.raw`^${DECORACAO_0312}(?:${ROTULO_ESTRUTURA_MAIUSCULO_0312})(?![\p{L}\p{N}])${SEPARADOR_0312}`, 'u')
const FIM_DE_FRASE_0312 = String.raw`(^|[.!?…]["”’»)]?\s+|[。！？]["”’»)」]?\s*)`
const ROTULO_MAIUSCULO_NO_MEIO_0312 = new RegExp(String.raw`${FIM_DE_FRASE_0312}(?:${ROTULO_ESTRUTURA_MAIUSCULO_0312})(?![\p{L}\p{N}])${SEPARADOR_0312}`, 'gu')
const ROTULO_DOIS_PONTOS_NO_MEIO_0312 = new RegExp(String.raw`${FIM_DE_FRASE_0312}(?:${ROTULO_ESTRUTURA_0312})(?![\p{L}])${SEPARADOR_MISTO_0312}\s*(?=\S)`, 'giu')

/** KINEO-ROTEIRO-LIMPO-0312 — a linha inteira é só um rótulo de estrutura ("Payoff", "Hook:", "**Intro**", "Scene 1 -"). */
export function soRotuloDeEstrutura(line: string): boolean {
  return ROTULO_SOZINHO_0312.test((line ?? '').toString().trim())
}

/** KINEO-ROTEIRO-LIMPO-0312 — tira da CABEÇA da linha o rótulo de estrutura (HOOK, PAYOFF, CTA, Gancho:, **HOOK**…). */
export function semRotuloDeEstruturaNaLinha(line: string): string {
  let t = (line ?? '').toString()
  for (let i = 0; i < 3; i++) {
    const antes = t
    t = t.replace(ROTULO_EMBRULHADO_0312, '').replace(ROTULO_DOIS_PONTOS_0312, '').replace(ROTULO_MAIUSCULO_SOLTO_0312, '')
    if (t === antes) break
  }
  return t
}

/** KINEO-ROTEIRO-LIMPO-0312 — o título do vídeo nascido do TEMA (compose/status persistCompletedVideo): a 1ª linha que, sem
 *  [marcadores] e sem rótulo de estrutura, ainda tem texto. "**HOOK**  What happens…" → "What happens…"; "**HOOK**\nWhat…",
 *  "HOOK:\nWhat…" e "[HOOK]\nWhat…" pulam para a linha da fala. Tema sem rótulo: o título de antes (1ª linha, sem [ ], trim, 120).
 *  Nenhuma linha com texto: a 1ª linha bruta sem [ ] (o de antes), ou null. [revisão do Gemini 03/12, achado 4] */
export function tituloDoTema(tema: string): string | null {
  const linhas = (tema ?? '').toString().split('\n').map((l) => l.trim()).filter((l) => l.length > 0)
  for (const l of linhas) {
    const semMarcador = l.replace(/\[[^\]]*\]/g, '').trim()
    if (!semMarcador || soRotuloDeEstrutura(semMarcador)) continue
    const limpo = semRotuloDeEstruturaNaLinha(semMarcador).trim()
    if (limpo) return limpo.slice(0, 120)
  }
  const bruta = (linhas[0] ?? (tema ?? '').toString()).replace(/\[[^\]]*\]/g, '').trim()
  return bruta.slice(0, 120) || null
}

/** KINEO-ROTEIRO-LIMPO-0312 — o mesmo no texto já juntado: rótulo logo depois de fim de frase (ou no começo). */
export function semRotuloDeEstrutura(texto: string): string {
  let t = semRotuloDeEstruturaNaLinha((texto ?? '').toString())
  for (let i = 0; i < 2; i++) {
    const antes = t
    t = t.replace(ROTULO_MAIUSCULO_NO_MEIO_0312, '$1').replace(ROTULO_DOIS_PONTOS_NO_MEIO_0312, '$1')
    if (t === antes) break
  }
  return t
}

// ═══ KINEO-ROTULOS-FALADOS-0812 — rótulo de quem fala, em qualquer idioma, nunca é lido ═══
// CASO (filme de 07/12, 00:00–00:10, turco): "ANLATICI: … BABA: … ELİF: … EFE: …" — o narrador leu "Baba", "Elif", "Efe" em voz
// alta. O dialogueSpeech só tira o papel quando a fala tem aspas, "!"/"?" ou pronome en/pt/es; fora do inglês a voz é uma só
// (a rota não divide por personagem) e o rótulo ia inteiro para a voz e a legenda.
// Regra (determinística): no começo da linha ou logo depois de fim de frase, um papel em MAIÚSCULAS de qualquer escrita latina,
// cirílica ou grega (İ, Ç, Ş, Ğ, Ö, Ü, Ñ, Ã…), com 2+ letras, sem minúscula e sem dígito, até 3 palavras, parêntese opcional,
// e dois-pontos SEGUIDO DE ESPAÇO ("BABA: …", "ELİF: …", "YOUNG SOLDIER (whispering): …"). Sai o rótulo; a fala fica.
// Fica intacto: "Note: …" (minúscula), "10:30" (sem letra), "TIP 1: …" (número = listicle), "https://…" (sem espaço depois).
const PAPEL_MAIUSCULO_0812 = String.raw`\p{Lu}[\p{Lu}\p{M}'’.\-]{0,24}(?:\s+\p{Lu}[\p{Lu}\p{M}'’.\-]{0,24}){0,2}`
const DOIS_PONTOS_DE_PAPEL_0812 = String.raw`\s*(?:\([^)\n]{1,40}\))?\s*(?:[:]\s+|：\s*)(?=\S)`
const ROTULO_DE_PAPEL_NA_CABECA_0812 = new RegExp(String.raw`^(${DECORACAO_0312}[*_]{0,2}\s*)(${PAPEL_MAIUSCULO_0812})[*_]{0,2}${DOIS_PONTOS_DE_PAPEL_0812}`, 'u')
const ROTULO_DE_PAPEL_NO_MEIO_0812 = new RegExp(String.raw`${FIM_DE_FRASE_0312}(${PAPEL_MAIUSCULO_0812})${DOIS_PONTOS_DE_PAPEL_0812}`, 'gu')
const ehPapel0812 = (papel: string) => (papel.match(/\p{Lu}/gu) ?? []).length >= 2

// NOME-DE-QUEM-FALA-2612 — "… las hojas. 🎙️ Narrador: De pronto…": o ChatGPT desenha um microfone antes de cada nome, e com ele no meio nenhuma regra via o rótulo.
// Sai só o desenho de fala que vem colado num nome seguido de dois-pontos; o resto do texto fica.
const MICROFONE_ANTES_DO_NOME_2612 = /(?:🎙\uFE0F?|🎤|🗣\uFE0F?|🔊|🎧|📢|💬)\s*(?=[*_]{0,2}\p{Lu}[^\n:.!?]{0,40}[:：])/gu

/** KINEO-ROTULOS-FALADOS-0812 — tira o rótulo de quem fala ("BABA:", "ELİF:", "NARRATOR:") da cabeça e de cada começo de frase. */
export function semRotuloDePapel(texto: string): string {
  let t = (texto ?? '').toString().replace(MICROFONE_ANTES_DO_NOME_2612, '')
  for (let i = 0; i < 3; i++) {
    const antes = t
    t = t.replace(ROTULO_DE_PAPEL_NA_CABECA_0812, (tudo: string, deco: string, papel: string) => (ehPapel0812(papel) ? deco.replace(/[*_]+\s*$/, '') : tudo))
      .replace(ROTULO_DE_PAPEL_NO_MEIO_0812, (tudo: string, fim: string, papel: string) => (ehPapel0812(papel) ? fim : tudo))
    if (t === antes) break
  }
  return semRotuloDeNarrador1012(t) // KINEO-LEGENDA-NARRADOR-1012
}

// ═══ KINEO-LEGENDA-NARRADOR-1012 — "Narrator:" em caixa mista nunca vai à legenda nem à voz ═══
// CASO (filme 408f6c20, 08/12, Omni 15 s, nota 7,0): o roteiro tinha "[Pexels: …] Narrator: …"; o texto juntado começava com
// "Narrator:" e o semRotuloDePapel só tirava papel TODO em maiúsculas. A legenda (compose põe em maiúsculas) mostrou "NARRATOR:"
// nas 3 trocas de plano. Regra (determinística): no começo do texto/linha ou logo depois de fim de frase, a lista FECHADA de
// rótulos de narrador — Narrator, Narrador(a), Voiceover, Voice-over, Voice over, VO, V.O. — em QUALQUER caixa, parêntese
// opcional e dois-pontos seguido de espaço, sai; a fala fica. "the narrator: …" no meio da frase fica (sem fim de frase antes).
// O caso todo em maiúsculas já saía pelo KINEO-ROTULOS-FALADOS-0812 antes deste passe: o resultado dele não muda.
// KINEO-NARRADOR-AMPLO-1112 [CEO 11/12 06:35, dono ~06:30 "olha os filmes, conserta os efeitos"] — a lista fechada ganha Narration, Narrateur,
// Erzähler e Erzählerin (qualquer caixa; "ä" composto ou decomposto). Mesma posição (cabeça do texto/linha ou depois de fim de frase) e o mesmo
// dois-pontos seguido de espaço: "the narration: …" no meio da frase fica. Chave de dois estados (o parser não sabe a conta, como a regra de
// 10/12, que já vale para todos): 'off' = a lista de 10/12 byte a byte. Guardião: scripts/test-narrador-amplo-1112.mjs.
export const NARRADOR_AMPLO_1112: 'off' | 'on' = 'on'
const NARRADOR_AMPLO_1112_RE = NARRADOR_AMPLO_1112 === 'on' ? String.raw`|narration|narrateur|erz(?:ä|a\u0308)hler(?:in)?` : ''
const NARRADOR_1012 = String.raw`(?:narrat(?:or|rice)|narrador(?:a)?|voice[\s-]?over|v\.o\.|vo${NARRADOR_AMPLO_1112_RE})(?![\p{L}\p{N}])`
const NARRADOR_NA_CABECA_1012 = new RegExp(String.raw`^(${DECORACAO_0312}[*_]{0,2}\s*)${NARRADOR_1012}[*_]{0,2}${DOIS_PONTOS_DE_PAPEL_0812}`, 'iu')
const NARRADOR_NO_MEIO_1012 = new RegExp(String.raw`${FIM_DE_FRASE_0312}${NARRADOR_1012}[*_]{0,2}${DOIS_PONTOS_DE_PAPEL_0812}`, 'giu')

/** KINEO-LEGENDA-NARRADOR-1012 — tira "Narrator:", "Narrador:", "Voiceover:", "VO:", "V.O.:" (qualquer caixa) da cabeça e de
 *  cada começo de frase. Chamado no fim do semRotuloDePapel: vale para cada linha e para o texto juntado do cleanNarration, de onde
 *  saem a voz (stripScriptMarkers no compose, parseUserScript.narration) e a legenda (o compose e o scene_captions via
 *  shortCaptionFromVoiceover(seg.voiceover), com seg.voiceover = cleanNarration do trecho). */
export function semRotuloDeNarrador1012(texto: string): string {
  let t = (texto ?? '').toString()
  for (let i = 0; i < 3; i++) {
    const antes = t
    t = t.replace(NARRADOR_NA_CABECA_1012, (_tudo: string, deco: string) => deco.replace(/[*_]+\s*$/, ''))
      .replace(NARRADOR_NO_MEIO_1012, (_tudo: string, fim: string) => fim)
    if (t === antes) break
  }
  return t
}

// KINEO-VOICEOVER-SALVAGE-2026-08-13 — as três regras que NUNCA são fala,
// contra as regras que são apenas FORMATAÇÃO. `isDroppableLine` mistura as
// duas: `speed: 1.1` nunca é narração, mas `- The ocean is deeper than you
// think` é narração com um traço na frente. No modo tolerante só estas três
// derrubam a linha inteira; o resto é DESEMBRULHADO, não apagado.
function isNeverSpeechLine(line: string): boolean {
  if (DIRECTIVE_LINE.test(line)) return true
  if (FORMAT_SPEC_LINE.test(line)) return true
  return DASH_ONLY_LINE.test(line.trim())
}

// Uma linha que é SÓ o rótulo do beat ("HOOK", "— CTA —", "SCENE 2"). No modo
// tolerante ela continua saindo: salvar palavras não pode virar o TTS lendo
// "hook" em voz alta. É o mesmo vocabulário do INLINE_STAGE_PREFIX, ancorado
// na linha inteira em vez do início dela.
const BARE_STAGE_LINE =
  /^(?:HOOK|GANCHO|INTRO|OUTRO|CTA|PAYOFF|PAGAMENTO|ESCALATION|ESCALADA|RHYTHM|RITMO|MICRO\s+(?:REWARD|RECOMPENSA)(?:\s*\d+)?|BEAT(?:\s*\d+)?|SCENE(?:\s*\d+)?|CENA(?:\s*\d+)?|FACT(?:\s*\d+)?|FATO(?:\s*\d+)?|PART(?:\s*\d+)?|STEP(?:\s*\d+)?)\s*[:.\-–—]?$/i

/** Tira a decoração da linha e devolve as PALAVRAS: "## Hook" → "Hook",
 *  "— CTA —" → "CTA", "- Fact one" → "Fact one", "* Fact one" → "Fact one". */
function unwrapLineDecoration(line: string): string {
  let t = line.trim()
  t = t.replace(/^#{1,6}\s*/, '')
  const fenced = FENCED_LINE.exec(t)
  if (fenced) t = fenced[1].trim()
  t = t.replace(/^[-*•]\s+/, '')
  return t
}


// ═══ KINEO-ROTEIRO-DE-CINEMA-2026-09-03 (sprint-assinaturas #3 / B2) ═══════
//
// O DEFEITO, medido no banco em 03/09 (contas externas, 60 dias):
// 22 pessoas colaram no Studio um ROTEIRO DE CINEMA do ChatGPT — o formato
// padrão que ele devolve quando se pede um Short:
//
//     ### Scene 1 — One Earth | 0–7 sec
//     **Visual:** Earth slowly rotating in space, sunrise across continents.
//     **Voice-over:**
//     “Across this beautiful Earth, people speak different languages…”
//     **On-screen text:**
//
// O parser de hoje derruba `## header`, `speed:` e linha em MAIÚSCULAS — e
// deixa passar TODO o resto. Resultado: o narrador lê em voz alta
// "Visual: Earth slowly rotating in space, sunrise appearing across different
// continents. Voice-over. Across this beautiful Earth…". A pessoa escreveu a
// fala entre aspas, numa linha marcada com o rótulo `Voice-over:`, e o filme
// dela saiu com a direção de arte narrada.
//
// POR QUE ESSAS 22 PESSOAS IMPORTAM MAIS QUE O NÚMERO SUGERE: elas fazem
// 2,45 filmes cada, contra 1,53 do resto da base (mesma janela de 60 dias).
// São o cliente de MAIOR esforço que existe aqui — quem escreve um roteiro
// inteiro no ChatGPT e vem colar. Elas tentam de novo porque o primeiro saiu
// errado. O ChatGPT é o único canal que converte (3 dos 3 últimos assinantes).
//
// A CAUSA MECÂNICA: todo filtro deste arquivo ancora em `^\s*` — e o ChatGPT
// escreve `**Visual:**`, `### 🎬 Scene 1`, `> “fala”`. O asterisco, a cerquilha
// e o emoji na frente do rótulo desarmam sozinhos o DIRECTIVE_LINE inteiro.
// Por isso `style:` era filtrado desde o Push #237 e `**Style:**` nunca foi.
//
// AS QUATRO REGRAS NOVAS (determinísticas, nenhuma chamada de modelo):
//  1. RÓTULO DE PRODUÇÃO nunca é fala: `Visual:`, `Camera:`, `On-screen text:`,
//     `SFX:`, `Prompt:`, `Título:`, `Personagens:` … — depois de DESEMBRULHAR
//     a decoração (`**`, `#`, `>`, `-`, emoji) do começo da linha.
//  2. LINHA DE TEMPO nunca é fala: `0:00–0:04`, `0–8 sec`, `8–18 sec — THE
//     PROBLEM`.
//  3. CABEÇALHO DE CENA nunca é fala: `Scene 1 — …`, `Cena 2:`, `Clip 3`,
//     `ESCENA 1 — EL GANCHO` (o filtro de MAIÚSCULAS só pegava o último).
//  4. PREÂMBULO DE ASSISTENTE nunca é fala, e só no topo do texto:
//     "Absolutely. Below is a **complete content package**…" (1 caso real,
//     30/08). Exige verbo de entrega E substantivo de entregável, para não
//     comer uma narração que comece com "Sure, he said".
//
// E A REGRA QUE DEVOLVE O FILME CERTO (a que vale dinheiro):
//  5. Quando o texto tem DOIS OU MAIS rótulos de FALA (`Voiceover:`,
//     `Narration:`, `Narrador:`, `Diálogo:`…), ele É um roteiro de cinema — a
//     pessoa já nos disse, linha por linha, o que é para falar. Nesse caso a
//     narração passa a ser SÓ o que está sob esses rótulos, e tudo antes do
//     primeiro deles (preâmbulo, lista de personagens, ficha técnica) morre.
//     Dois é o piso de propósito: um rótulo sozinho pode ser a ficha de voz
//     ("Narration: natural male American English voice"), não um roteiro.
//
// TRAVA DE SEGURANÇA: se as regras novas esvaziarem uma narração que o parser
// antigo teria salvo, o resultado ANTIGO volta inteiro. Nenhum roteiro que
// funcionava hoje pode virar string vazia por causa desta mudança — esse é
// exatamente o erro de 13/08 (`voiceover_script is required` na cara do
// usuário, depois de todo o custo) que a salvaguarda tolerante existe para
// impedir.
//
// INTERAÇÃO COM O #1 (degrau de narração, mesmo dia): a régua mede
// `parseUserScript().narration`. Com as regras novas ela passa a medir a FALA
// DE VERDADE, não a direção de arte. Um roteiro de cinema de 60s cuja fala
// real dá 22s agora DESCE para 20s e sai como filme curto e correto, em vez
// de sair com 60s de narrador lendo "Visual dois pontos".

/** Tira a decoração do INÍCIO da linha (markdown, citação, bullet, emoji) sem
 *  tocar no resto — é o que faz `**Visual:**` ser reconhecido como `Visual:`. */
function unwrapLabelHead(line: string): string {
  let t = (line ?? '').toString()
  // Duas passadas: emoji costuma vir DEPOIS do markdown ("### 🎬 Scene 1").
  for (let i = 0; i < 2; i++) {
    t = t.replace(/^[\s>*_`~#•·\-–—]+/, '')
    t = t.replace(/^(?:[←-⯿☀-➿️‍\uD800-\uDFFF]+\s*)+/, '')
  }
  return t.trim()
}

/** Rótulo de produção: a linha descreve imagem, som, texto na tela, ficha
 *  técnica ou instrução — nunca a fala. Casa também "Title/Hook:". */
const STAGE_LABEL_LINE =
  /^(konu|g[öo]rsel(?:ler)?|kamera|m[üu]zik|altyaz[ıi](?:lar)?|s[üu]re|ses|efekt(?:ler)?|stil|objetivo|goal|regras?|rules?|instru[çc][õo]es|instructions|cen[áa]rio|escenario|ambiente|design|visual description|descri[çc][ãa]o visual|main character|personagem principal|vozes|voices|voice|visuals?|visual style|imagem|imagen|camera|c[âa]mera|c[áa]mara|action|acci[óo]n|a[çc][ãa]o|movement|body movement|posture|motion|expression|gesture|shot|angle|lighting|luz|on-?screen(?:\s+text)?|onscreen|text on screen|texto (?:en pantalla|em tela|na tela)|screen|tela|caption|captions|subtitle|subtitles|legend|legenda|sfx|vfx|sound|audio|music|m[úu]sica|bgm|b-?roll|footage|(?:\w+\s+)?prompt|title|t[íi]tulo|theme|tema|length|duration|duraci[óo]n|dura[çc][ãa]o|genre|g[ée]nero|target(?:\s+(?:length|duration|audience|age|group|platform|market|viewer|viewers|format))?|audience|p[úu]blico|style|estilo|tone|tom|mood|character|characters|personagens|personajes|cast|transition|cut|note|notes|nota|notas|hashtags|disclaimer|end suspense|setting|location|props|wardrobe|overlay|logo|graphics?|effects?|voice style|pacing|ritmo|aspect|platform|format|formato|resolution|orientation|output|deliverable|editing|edits?|edi[çc][ãa]o|edici[óo]n|montagem|montaje|post[- ]?production|p[óo]s[- ]?produ[çc][ãa]o|transitions|cuts|thumbnail|description|descri[çc][ãa]o|descripci[óo]n|call to action|sound design|colou?r(?:\s+grad(?:e|ing))?|text overlays?|overlays|end (?:screen|card))(\s*[\/|]\s*[\w\s]{1,20})?\s*[:：]/i

/** Linha que é só marcação de tempo, com ou sem título colado
 *  ("0:00–0:04", "0–8 sec", "8–18 sec — THE PROBLEM", "(0-5 s)"). */
const TIMECODE_LINE =
  /^\(?\d{1,2}\s*[:.]\s*\d{2}\s*[–—\-~aà]{1,3}\s*\d{1,2}\s*[:.]\s*\d{2}|^\(?\d{1,3}\s*[–—\-~]\s*\d{1,3}\s*(?:sec(?:ond)?s?|s\b|seg(?:undo)?s?|сек|min(?:ute)?s?)/i

/** Cabeçalho de cena em qualquer caixa e em 4 idiomas. */
const SCENE_HEADER_LINE =
  /^(scene|cena|escena|sc[èe]ne|clip|beat|act|ato|acto|episode|epis[óo]dio|episodio|part|parte|step|passo|paso)\s*#?\s*\d+\b/i

/** Rótulo de FALA: a pessoa marcou explicitamente o que é para narrar. */
const SPEECH_LABEL_LINE =
  /^(voice\s?-?\s?over|voiceover|vo|narration|narrator|narrador|narradora|narra[çc][ãa]o|narraci[óo]n|dialogue|di[áa]logo|dialogo|fala|falas|speech|spoken(?:\s+text)?|line|lines|voz|voz em off|locu[çc][ãa]o|locutor|locutora|texto falado|seslendirme|anlat[ıi]m|anlat[ıi]c[ıi]|(?:use|read|narrate)\s+(?:the\s+following|this|the)\s+(?:voice\s?-?\s?over|voiceover|narration|script)|voice\s?-?\s?over\s+(?:text|script)|narration\s+(?:text|script))\s*(?:\([^)]{0,60}\))?\s*[:：]/i

// KINEO-BRIEF-DO-CHATGPT-2026-09-13 — "Voiceover: Natural American English,
// energetic and conversational." é FICHA DE VOZ (produção), não fala: o rótulo
// de fala com um resto curto de vocabulário de voz vira rótulo de produção.
// Sem isto, o roteiro do fundador (13/09) tinha DOIS rótulos de fala e a regra
// 5 narrava a ficha de voz como se fosse a primeira frase.
const VOICE_SPEC_VOCAB =
  /\b(natural|male|female|man|woman|american|british|australian|neutral|energetic|conversational|calm|serious|warm|deep|soft|accent|tone|narrator|voice|years?\s+old|\d0s|adult|young|elderly|child|kid|pt-br|es-419|english|portuguese|spanish)\b/i
const NARRATIVE_SENTENCE_CUE = /\b(was|were|had|did|said|never|became|remained|gone|died|lost|vanished|disappeared)\b/i // KINEO-PARSER-VOICE-1510 — verbo de narrativa: ficha de voz não tem ("deep male, calm"); frase falada tem ("Her voice was gone.")
export function isVoiceSpecLine(line: string): boolean {
  const u = unwrapLabelHead(line)
  if (!u || !SPEECH_LABEL_LINE.test(u)) return false
  const resto = u.replace(SPEECH_LABEL_LINE, '').trim()
  if (!resto || /^["“'‘]/.test(resto)) return false
  const palavras = resto.split(/\s+/).filter(Boolean).length
  if (NARRATIVE_SENTENCE_CUE.test(resto)) return false // KINEO-PARSER-VOICE-1510 — "Narration: Her voice was gone." é FALA com a palavra voice, não ficha de voz
  return palavras <= 16 && VOICE_SPEC_VOCAB.test(resto)
}

/** Preâmbulo de assistente: só vale nas primeiras linhas e exige verbo de
 *  entrega + substantivo de entregável, para nunca comer narração real. */
const ASSISTANT_PREAMBLE_LINE =
  /^(absolutely|sure|certainly|of course|got it|understood|here'?s|here is|below is|here you go|use this as|great choice|perfect|awesome|no problem|happy to help|claro|com certeza|aqu[íi] est[áa]|segue|abaixo est[áa])\b[^\n]{0,240}\b(script|roteiro|guion|gui[óo]n|package|pacote|prompt|video|v[íi]deo|short|shorts|reel|concept|conceito|scene|scenes|version|vers[ãa]o|breakdown|outline|storyboard|copy|ideia|idea)\b/i

/** Índice do entregável, o irmão do preâmbulo: "Each concept includes:
 *  hook, 10 scenes with timing, lyrics…". Só vale na janela do topo, e só
 *  quando o verbo de listagem vem acompanhado de um substantivo de
 *  entregável — assim "The tomb contains gold" continua sendo narração. */
const DELIVERABLE_INDEX_LINE =
  /^(each|every|this|these|the)\b[^\n]{0,60}\b(includes?|contains?|consists of|comes with|is designed for|are designed for)\b[^\n]{0,200}\b(hook|hooks|scene|scenes|script|scripts|roteiro|lyrics|timing|hashtag|hashtags|title|titles|prompt|prompts|concept|concepts|direction|breakdown|caption|captions|voiceover|narration)\b/i

// ═══ KINEO-BRIEF-NAO-E-FALA-2026-09-12 ═══════════════════════════════════
// Dois filmes de 12/09 leram INSTRUÇÃO em voz alta: 8738c753 (turco — a voz
// narrou "prepare um Short de 30 s…" e a moldura, em vez da fala entre aspas
// sob "Seslendirme:") e 9bac0a81 (a voz leu a FICHA "Lumi: pequena criatura
// azul… Voz infantil feminina"). Três regras novas, todas com a trava de
// segurança do cleanNarration (se comerem tudo, volta o parser antigo):
//   · linha de INSTRUÇÃO ao modelo (verbo imperativo + entregável) sai;
//   · linha de FICHA DE PERSONAGEM ("Nome: descrição com voz/olhos/design") sai;
//   · UM rótulo de fala seguido de fala ENTRE ASPAS (≥12 palavras), num texto
//     que também tem instrução ou rótulo de produção, devolve só a fala entre
//     aspas (a regra 5 continua exigindo dois rótulos — contrato de 03/09).
const INSTRUCTION_VERB =
  /^(crie|criar|fa[çc]a|fazer|gere|gerar|prepare|preparar|monte|montar|escreva|escrever|produza|produzir|quero|preciso|gostaria|create|make|generate|write|produce|prepare|build|give me|i want|i need|i'd like|please|crea|genera|prepara|escribe|produce|quiero|necesito|haz|hazla|haz[ıi]rla|olu[şs]tur|yap|yaz|üret)\b/i
// KINEO-PEDIDO-DE-IDIOMAS-2011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — revisor 20/11 (DE, 1º filme,
// Kling 4 grátis, nota 3): "Erstelle mir ein youtube short in dem … gezeigt werden" foi lido inteiro como roteiro. O verbo de
// PEDIDO do looksLikeBrief só conhecia pt/en/es/tr: alemão, francês e italiano escapavam (e "vidéo" nem contava como entregável).
// Só o looksLikeBrief usa esta regra (isInstructionLine, que o parser usa para TIRAR linha da fala, fica como estava).
// Volta 2 (revisão adversarial): "verbo + vídeo em qualquer lugar" dava alarme falso em narração ("Macht euch bereit für das
// krasseste Video", "Fais-moi confiance : cette vidéo…", "Voglio raccontarti in questo video…"). Agora a forma é a de um PEDIDO:
// verbo no início, pronoun opcional (mir/uns/Sie, moi/nous, mi), ARTIGO indefinido e o entregável a até 2 palavras do artigo.
// "Macht" (também "poder") saiu; "tom"/"ses"/"story" não entram. Fronteira Unicode: "génère", "möchte" passam por acento.
const PEDIDO_DE_FR_IT = new RegExp( // KINEO-PEDIDO-DE-IDIOMAS-2011 (volta 2)
  '^(?:erstell(?:e|en)?|mach(?:e)?|generier(?:e|en)?|schreib(?:e|en)?|produzier(?:e|en)?|ich (?:m[öo]chte|will|brauche|h[äa]tte gern(?:e)?)' +
  '|cr[ée](?:e|er|ez)|fais|faites|g[ée]n[èe]re(?:r|z)?|[ée]cri(?:s|vez|re)|produis|r[ée]alise(?:r|z)?|je veux|je voudrais|j[\'’]aimerais' +
  '|crea|creami|fammi|fai|genera|scrivi|produci|realizza|voglio|vorrei)' +
  '(?:(?:\\s+|-)(?:mir|uns|sie|moi|nous|mi))?' +
  '\\s+(?:(?:ein|eine|einen|un|une|uno|una)\\s+|un[\'’]\\s*)' +
  '(?:[\\p{L}\\p{N}\'’-]+\\s+){0,2}' +
  '[\\p{L}-]*(?:video|vid[ée]o|short|clip|reel|animation|animazione)s?(?![\\p{L}\\p{N}])', 'iu')
// Volta 3: "film" saiu do entregável (é o "filme na cabeça" da narração: "Fais-moi un film dans ta tête", "Ich will einen Film
// drehen…"); o pedido de filme em de/fr/it vem como Video/vidéo/short.
/** Abertura de cortesia antes do pedido ("please", "Bitte", "S'il te plaît", "Per favore"). */
const CORTESIA_INICIAL = /^(?:please|por favor|bitte|s['’]il (?:te|vous) pla[iî]t|per favore)[,\s]+/i // KINEO-PEDIDO-DE-IDIOMAS-2011 (volta 2)
const DELIVERABLE_NOUN =
  /\b(v[íi]deos?|videos?|shorts?|reels?|clips?|clipes?|anima[çc][ãa]o|animation|animasyon|cenas?|scenes?|sahne|hist[óo]ria|historinha|story|cuento|roteiro|script|senaryo|narra[çc][ãa]o|narration|seslendirme|voz|voice|ses|legendas?|subtitles?|altyaz[ıi]|personagens?|characters?|karakter|formato|format|estilo|style|tom|tone|dura[çc][ãa]o|duration|segundos?|seconds?|saniye|stil|g[öo]rsel)\b/i
// Turco põe o verbo no FIM ("…YouTube Shorts hazırla.", "…görsel stil kullan.")
// e o rótulo pode vir no meio da linha ("… hazırla. Konu: …").
const INSTRUCTION_VERB_ANYWHERE = /\b(haz[ıi]rla(?:y[ıi]n)?|olu[şs]tur(?:un)?|üret(?:in)?|kullan(?:[ıi]n)?|olsun|yap[ıi]n|yaz[ıi]n|ekle(?:yin)?)\b/i
const MIDLINE_STAGE_LABEL = /(?:^|[.!?]\s+)(konu|tema|stil|g[öo]rsel|kamera|m[üu]zik|altyaz[ıi](?:lar)?|s[üu]re|format|formato|estilo|style|visual|camera|music|m[úu]sica)\s*[:：]/i
export function isInstructionLine(line: string): boolean {
  const u = unwrapLabelHead(line)
  if (!u || u.length > 400) return false
  if (MIDLINE_STAGE_LABEL.test(u)) return true
  return DELIVERABLE_NOUN.test(u) && (INSTRUCTION_VERB.test(u) || INSTRUCTION_VERB_ANYWHERE.test(u))
}
const SHEET_VOCAB =
  /\b(voz|voice|vozes|voices|design|criatura|creature|olhos|eyes|anteninhas|antenas|antennae|orelhas|ears|mochila|backpack|roupa|roupas|wearing|outfit|cabelo|hair|express[ãa]o|expression|personalidade|personality|cor|cores|color|colour|anos de idade|years old|altura|tall|sotaque|accent|timbre|ton de voz|tone of voice|aparência|appearance|traços|features)\b/i
const SHEET_NAME_HEAD = /^\p{Lu}[\p{L}'’-]{1,24}(?:\s\p{Lu}[\p{L}'’-]{1,24})?\s*[:：]\s*(.{12,})$/u
const BEAT_LABEL_HEAD = /^(?:HOOK|GANCHO|INTRO|OUTRO|CTA|PAYOFF|PAGAMENTO|ESCALATION|ESCALADA|RHYTHM|RITMO|MICRO\s+(?:REWARD|RECOMPENSA)(?:\s*\d+)?|BEAT(?:\s*\d+)?|SCENE(?:\s*\d+)?|CENA(?:\s*\d+)?|FACT(?:\s*\d+)?|FATO(?:\s*\d+)?|PART(?:\s*\d+)?|STEP(?:\s*\d+)?)\s*(?:\([^)]*\))?\s*[:：]/i // KINEO-PARSER-VOICE-1510 — o mesmo vocabulário do INLINE_STAGE_PREFIX: rótulo de beat nunca é nome de personagem
const BEAT_MEIO_0812 = /^(?:BODY|CORPO|MIDDLE|DESENVOLVIMENTO|DESARROLLO|CUERPO)\s*(?:\([^)]*\))?\s*[:：]/ // KINEO-ROTULOS-FALADOS-0812 — só em MAIÚSCULAS: "Body: tall, blue eyes" segue ficha
const AMBIGUOUS_DELIVERABLE_NOUN =/\b(voz|voice|ses|cenas?|scenes?|sahne)\b/gi // KINEO-PARSER-VOICE-1510 — palavras que a NARRAÇÃO usa ("Make no mistake, this voice…"); sozinhas não fazem a linha virar instrução
/** KINEO-PARSER-VOICE-1510 — a linha só é "instrução" porque fala de voz/cena: sem essas palavras, nenhum entregável sobra. */
function instructionOnlyByAmbiguousNoun(line: string): boolean { // KINEO-PARSER-VOICE-1510
  const u = unwrapLabelHead(line) // KINEO-PARSER-VOICE-1510
  if (!u || MIDLINE_STAGE_LABEL.test(u)) return false // KINEO-PARSER-VOICE-1510
  return !DELIVERABLE_NOUN.test(u.replace(AMBIGUOUS_DELIVERABLE_NOUN, ' ')) // KINEO-PARSER-VOICE-1510
} // KINEO-PARSER-VOICE-1510
export function isCharacterSheetLine(line: string): boolean {
  const u = unwrapLabelHead(line)
  if (!u) return false
  if (SPEECH_LABEL_LINE.test(u) || STAGE_LABEL_LINE.test(u)) return false
  if (BEAT_LABEL_HEAD.test(u)) return false // KINEO-PARSER-VOICE-1510 — "PAYOFF: [Pexels: x] Her voice was gone." é rótulo de BEAT + fala, não "Nome: ficha"
  if (BEAT_MEIO_0812.test(u)) return false // KINEO-ROTULOS-FALADOS-0812 — "BODY: Her eyes were closed." é o meio do roteiro, não ficha: a seção inteira sumia
  const m = u.match(SHEET_NAME_HEAD)
  if (!m) return false
  const body = m[1]
  // fala de personagem tem aspas ou é curta; ficha é descrição com vocabulário de ficha
  if (/^["“'‘]/.test(body)) return false
  if (DIALOGUE_SPEECH_CUE.test(body)) return false // KINEO-PARCEIRO-EYEBIBLE-1410 — "Captain: Look at his eyes!" é FALA (exclamação/eu/você), não ficha: nunca apagar
  return SHEET_VOCAB.test(body)
}
// ═══ KINEO-PARCEIRO-EYEBIBLE-1410 — FALA DE PERSONAGEM EM ROTEIRO ("CAPTAIN: “Help me carry him.”") ═══
// Robert (EyeBible, Seedance 60 s, 14/10): o narrador leu "Young soldier… Captain…" em voz alta — o rótulo do personagem [KINEO-PARCEIRO-EYEBIBLE-1410]
// passava inteiro para a voz. Convenção de roteiro: nome do papel em CAIXA ALTA + dois-pontos + a fala. Lemos a FALA, [KINEO-PARCEIRO-EYEBIBLE-1410]
// sem o nome (a voz é uma só; um narrador dizendo "Capitão:" antes de cada fala não é personagem, é leitura de ficha). [KINEO-PARCEIRO-EYEBIBLE-1410]
// Ficha ("LUMI: a small robot with big eyes… childlike voice") NÃO é fala: sem aspas, sem exclamação/pergunta e sem eu/você [KINEO-PARCEIRO-EYEBIBLE-1410]
// ela continua saindo pelo isCharacterSheetLine. Papel com número ("TIP 1:") só com aspas — listicle não perde a numeração. [KINEO-PARCEIRO-EYEBIBLE-1410]
const DIALOGUE_ROLE_HEAD = /^(\p{Lu}[\p{L}\p{N}'’.-]{0,24}(?:\s+(?:#?\d{1,2}|\p{Lu}[\p{L}\p{N}'’.-]{0,24})){0,3})\s*(?:\([^)]{1,40}\))?\s*[:：]\s*(\S.*)$/u // KINEO-PARCEIRO-EYEBIBLE-1410
const DIALOGUE_QUOTE_OPEN = /^["“„«‘']/ // KINEO-PARCEIRO-EYEBIBLE-1410
const DIALOGUE_SPEECH_CUE = /[!?]["”»’']?\s*$|(?<![\p{L}\p{N}'’])(?:i|me|my|we|us|our|you|your|let|eu|nós|você|vocês|yo|nosotros|usted)(?![\p{L}\p{N}])/iu // KINEO-PARCEIRO-EYEBIBLE-1410
function dialogueParts(line: string): { role: string; fala: string; caixaAlta: boolean } | null { // KINEO-PARCEIRO-EYEBIBLE-1410
  const u = unwrapLabelHead(line) // KINEO-PARCEIRO-EYEBIBLE-1410
  if (!u || u.length > 600) return null // KINEO-PARCEIRO-EYEBIBLE-1410
  if (SPEECH_LABEL_LINE.test(u) || STAGE_LABEL_LINE.test(u) || BEAT_LABEL_HEAD.test(u) || SCENE_HEADER_LINE.test(u) || TIMECODE_LINE.test(u) || DIRECTIVE_LINE.test(u)) return null // KINEO-PARCEIRO-EYEBIBLE-1410
  const m = u.match(DIALOGUE_ROLE_HEAD) // KINEO-PARCEIRO-EYEBIBLE-1410
  if (!m) return null // KINEO-PARCEIRO-EYEBIBLE-1410
  const role = m[1].trim() // KINEO-PARCEIRO-EYEBIBLE-1410
  return { role, fala: m[2].trim(), caixaAlta: !/\p{Ll}/u.test(role) && (role.match(/\p{Lu}/gu) ?? []).length >= 2 } // KINEO-PARCEIRO-EYEBIBLE-1410
} // KINEO-PARCEIRO-EYEBIBLE-1410
/** KINEO-PARCEIRO-EYEBIBLE-1410 — a fala sem o nome do papel, ou null quando a linha não é fala de personagem. */
export function dialogueSpeech(line: string, cenaDeDialogo: boolean): string | null { // KINEO-PARCEIRO-EYEBIBLE-1410
  const d = dialogueParts(line) // KINEO-PARCEIRO-EYEBIBLE-1410
  if (!d || !d.caixaAlta) return null // KINEO-PARCEIRO-EYEBIBLE-1410 — papel em caixa mista ("Einstein: “…”") segue como sempre: atribuição é conteúdo
  if (DIALOGUE_QUOTE_OPEN.test(d.fala)) return d.fala // KINEO-PARCEIRO-EYEBIBLE-1410 — CAIXA ALTA + fala entre aspas: convenção de roteiro
  if (/\d/.test(d.role) || !cenaDeDialogo) return null // KINEO-PARCEIRO-EYEBIBLE-1410
  if (!DIALOGUE_SPEECH_CUE.test(d.fala) || isInstructionLine(d.fala)) return null // KINEO-PARCEIRO-EYEBIBLE-1410 — sem ato de fala, pode ser ficha: não mexe
  return d.fala // KINEO-PARCEIRO-EYEBIBLE-1410
} // KINEO-PARCEIRO-EYEBIBLE-1410
/** KINEO-PARCEIRO-EYEBIBLE-1410 — quantas linhas do texto são fala de personagem com papel em CAIXA ALTA (aspas ou ato de fala). */
export function contaFalasDePersonagem(raw: string): number { // KINEO-PARCEIRO-EYEBIBLE-1410
  return (raw ?? '').toString().split(/\r?\n/).filter((l) => dialogueSpeech(l, true) !== null).length // KINEO-PARCEIRO-EYEBIBLE-1410
} // KINEO-PARCEIRO-EYEBIBLE-1410
/** KINEO-PARCEIRO-EYEBIBLE-2-1410 — os papéis que FALAM no roteiro (a mesma regra da voz: CAIXA ALTA + fala), na ordem da 1ª fala, sem repetir. */ // KINEO-PARCEIRO-EYEBIBLE-2-1410
export function papeisQueFalam(raw: string): string[] { // KINEO-PARCEIRO-EYEBIBLE-2-1410
  const cenaDeDialogo = contaFalasDePersonagem(raw) >= 2 // KINEO-PARCEIRO-EYEBIBLE-2-1410
  const papeis: string[] = [] // KINEO-PARCEIRO-EYEBIBLE-2-1410
  for (const linha of (raw ?? '').toString().split(/\r?\n/)) { // KINEO-PARCEIRO-EYEBIBLE-2-1410
    if (dialogueSpeech(linha, cenaDeDialogo) === null) continue // KINEO-PARCEIRO-EYEBIBLE-2-1410
    const papel = dialogueParts(linha)?.role.replace(/\s+/g, ' ').trim() // KINEO-PARCEIRO-EYEBIBLE-2-1410
    if (papel && !papeis.includes(papel)) papeis.push(papel) // KINEO-PARCEIRO-EYEBIBLE-2-1410
  } // KINEO-PARCEIRO-EYEBIBLE-2-1410
  return papeis // KINEO-PARCEIRO-EYEBIBLE-2-1410
} // KINEO-PARCEIRO-EYEBIBLE-2-1410
/** Pedido de produção, numa linha ou ficha/instruções, sem fala literal isolada com segurança. */
export function looksLikeBrief(raw: string): boolean {
  const lines = (raw ?? '').toString().split(/\r?\n/).map((l) => unwrapLabelHead(l)).filter(Boolean)
  // PEDIDO-FIEL-2610: labels protect actual speech, not a production request
  // that still survives at the start of the parser's narration.
  const hasExplicitSpeech = lines.some((u) => (SPEECH_LABEL_LINE.test(u) && !isVoiceSpecLine(u)) || BEAT_LABEL_HEAD.test(u) || dialogueSpeech(u, true) !== null || /\[Pexels\s*:/i.test(u))
  const opening = (lines[0] ?? '').split(/[.!?]\s+/)[0].replace(CORTESIA_INICIAL, '') // KINEO-PEDIDO-DE-IDIOMAS-2011 (volta 2): + Bitte / S'il te plaît / Per favore
  const creation = /^(?:crie|criar|fa[çc]a|gere|prepare|monte|escreva|produza|quero|preciso|create|make|generate|write|produce|prepare|build|give me|i want|i need|crea|genera|prepara|escribe|quiero|necesito|haz)\b/i
  const habitualAdvice = /\b(?:every day|each day|a day|por dia|diariamente|cada d[ií]a|t[äa]glich|jeden tag|pro tag|chaque jour|par jour|ogni giorno|al giorno)\b/i.test(opening) // KINEO-PEDIDO-DE-IDIOMAS-2011 (volta 3): conselho diário em de/fr/it é fala
  const startsWithRequest = !habitualAdvice && ((creation.test(opening) && isInstructionLine(opening.slice(0, 400)) && /\b(v[íi]deo|videos?|shorts?|reels?|filme|film|movie|clip|clipe|anima[çc][ãa]o|animation|animasyon)\b/i.test(opening))
    || PEDIDO_DE_FR_IT.test(opening.slice(0, 400))) // KINEO-PEDIDO-DE-IDIOMAS-2011 (volta 2): pedido em de/fr/it com a forma verbo + artigo + entregável
  if (hasExplicitSpeech) {
    if (!startsWithRequest) return false
    // Parsing is pure and does not call looksLikeBrief. Keep legitimate
    // labelled/quoted speech when the existing parser isolated it correctly.
    const spokenOpening = parseUserScript(raw).narration.replace(CORTESIA_INICIAL, '') // KINEO-PEDIDO-DE-IDIOMAS-2011 (volta 2)
    const spokenRequest = spokenOpening.split(/[.!?]\s+/)[0]
    return (creation.test(spokenRequest) && isInstructionLine(spokenRequest.slice(0, 400)) && /\b(v[íi]deo|videos?|shorts?|reels?|filme|film|movie|clip|clipe|anima[çc][ãa]o|animation|animasyon)\b/i.test(spokenRequest))
      || PEDIDO_DE_FR_IT.test(spokenRequest.slice(0, 400)) // KINEO-PEDIDO-DE-IDIOMAS-2011 (volta 2)
  }
  if (startsWithRequest) return true
  let ficha = 0
  let instrucao = 0
  let producao = 0
  for (const u of lines) {
    if (isCharacterSheetLine(u)) ficha++
    else if (isInstructionLine(u)) instrucao++
    else if (STAGE_LABEL_LINE.test(u)) producao++
  }
  // Resposta de chatbot com rótulos de produção (STYLE:, Visual:) NÃO é brief —
  // é o ramo `labeled_script` de 02/09. Brief exige ficha de personagem ou
  // duas instruções ao modelo.
  if (ficha >= 1 && ficha + instrucao + producao >= 2) return true
  return instrucao >= 2
}

/** Caso 8738c753 (turco, 12/09): "Seslendirme:" + fala entre aspas + moldura de
 *  produção. Devolve a fala entre aspas quando há exatamente UM rótulo de fala,
 *  a fala vem entre aspas (≥12 palavras) e o texto tem instrução/produção. */
export function quotedSpeechUnderLabel(raw: string): string | null {
  const text = (raw ?? '').toString()
  const lines = text.split(/\r?\n/)
  const rotulos = lines.filter((l) => { const u = unwrapLabelHead(l); return Boolean(u) && SPEECH_LABEL_LINE.test(u) && !isVoiceSpecLine(u) }).length
  if (rotulos !== 1) return null
  const moldura = lines.some((l) => isStageDirectionLine(l) || isInstructionLine(l))
  if (!moldura) return null
  const idx = lines.findIndex((l) => { const u = unwrapLabelHead(l); return Boolean(u) && SPEECH_LABEL_LINE.test(u) && !isVoiceSpecLine(u) })
  const depois = [unwrapLabelHead(lines[idx]).replace(SPEECH_LABEL_LINE, ''), ...lines.slice(idx + 1)].join('\n').trim()
  const m = depois.match(/^["“„«]([\s\S]{20,}?)["”«»]/)
  if (!m) return null
  const fala = m[1].replace(/\s+/g, ' ').trim()
  return fala.split(' ').filter(Boolean).length >= 12 ? fala : null
}

/** Uma das três classes que nunca são fala, já desembrulhada. */
function isStageDirectionLine(line: string): boolean {
  const u = unwrapLabelHead(line)
  if (!u) return false
  if (isVoiceSpecLine(u)) return true // KINEO-BRIEF-DO-CHATGPT — ficha de voz é produção
  if (SPEECH_LABEL_LINE.test(u)) return false
  return STAGE_LABEL_LINE.test(u) || TIMECODE_LINE.test(u) || SCENE_HEADER_LINE.test(u)
}

/** Tira o preâmbulo de assistente do TOPO (no máximo 3 linhas com texto). */
export function stripAssistantPreamble(raw: string): string {
  const lines = (raw ?? '').toString().split(/\r?\n/)
  let i = 0
  let vistas = 0
  while (i < lines.length && vistas < 3) {
    const u = unwrapLabelHead(lines[i])
    if (!u) { i++; continue }
    if (!ASSISTANT_PREAMBLE_LINE.test(u) && !DELIVERABLE_INDEX_LINE.test(u)) break
    vistas++
    i++
  }
  return vistas === 0 ? (raw ?? '').toString() : lines.slice(i).join('\n')
}

/**
 * Regra 5. Devolve SÓ a fala rotulada quando o texto é um roteiro de cinema
 * (dois ou mais rótulos de fala); `null` quando não é — e aí nada muda.
 *
 * Um bloco de fala começa no rótulo (o que vier depois dos dois pontos conta)
 * e vai até a próxima linha rotulada, cabeçalho, cena ou marcação de tempo.
 * Tudo que vem ANTES do primeiro rótulo de fala é ficha técnica e sai.
 */
export function screenplaySpeechOnly(raw: string): string | null {
  const lines = (raw ?? '').toString().split(/\r?\n/)
  const rotulos = lines.filter((l) => {
    const u = unwrapLabelHead(l)
    return Boolean(u) && SPEECH_LABEL_LINE.test(u) && !isVoiceSpecLine(u)
  }).length
  if (rotulos < 2) return null
  const cenaDeDialogo = contaFalasDePersonagem(raw) >= 2 // KINEO-PARCEIRO-EYEBIBLE-1410

  const guardadas: string[] = []
  let dentro = false
  for (const line of lines) {
    const u = unwrapLabelHead(line)
    if (!u) continue
    if (SPEECH_LABEL_LINE.test(u) && !isVoiceSpecLine(u)) {
      dentro = true
      const resto = u.replace(SPEECH_LABEL_LINE, '').trim()
      if (resto) guardadas.push(resto)
      continue
    }
    if (dialogueSpeech(u, cenaDeDialogo) !== null) { guardadas.push(u); continue } // KINEO-PARCEIRO-EYEBIBLE-1410 — fala de personagem nunca cai fora do roteiro de cinema
    if (isStageDirectionLine(line) || sectionHeaderName(line) !== null) {
      dentro = false
      continue
    }
    if (dentro) guardadas.push(u)
  }
  const junto = guardadas.join('\n').trim()
  return junto ? junto : null
}

// An English beat label attached to a visual cue belongs to that cue. Remove
// it before splitting, so it never becomes speech at the end of the prior shot.
// Keep the raw source and marker offsets intact for the script editor.
function withoutMarkedBeatLabels(text: string): string {
  return text.replace(/^[ \t]*(?:\*\*(?:Story|Final)[ \t]*:\*\*|\*\*(?:Story|Final)\*\*[ \t]*:|(?:Story|Final)[ \t]*:)[ \t]*(?=\[[ \t]*pexels[ \t]*[:–-][ \t]*[^\s\]\r\n][^\]\r\n]*\])/gim, '')
}

function cleanNarration(raw: string, lenient = false, roteiroDeCinema = true, cenaDeDialogo = contaFalasDePersonagem(raw) >= 2): string { // KINEO-PARCEIRO-EYEBIBLE-1410
  raw = withoutMarkedBeatLabels(raw)
  // KINEO-ROTEIRO-DE-CINEMA-2026-09-03: regra 5 primeiro (fala rotulada manda
  // em tudo); sem rotulo de fala, so o preambulo do assistente sai do topo.
  const base = roteiroDeCinema
    ? (screenplaySpeechOnly(raw) ?? quotedSpeechUnderLabel(raw) ?? stripAssistantPreamble(raw))
    : raw
  const kept: string[] = []
  let inMetadataSection = false
  for (const line of base.split(/\r?\n/)) {
    const section = sectionHeaderName(line)
    if (section !== null) {
      // Named header: drop the header line, switch mode based on its kind.
      // Vale nos DOIS modos: "— VOICE (ElevenLabs) —" é nota de produção, e
      // salvar palavras nunca pode virar o TTS lendo instrução de edição.
      inMetadataSection = isNonNarrationSection(section)
      continue
    }
    // KINEO-BRIEF-DO-CHATGPT-2026-09-13 — um rótulo de FALA ("Use the following
    // voiceover:", "Narration:") reabre a narração depois de uma seção de
    // produção ("VIDEO SETTINGS:"); sem isto a fala inteira era engolida.
    const cabecaFala = unwrapLabelHead(line)
    const rotuloDeFala = Boolean(cabecaFala) && SPEECH_LABEL_LINE.test(cabecaFala) && !isVoiceSpecLine(line)
    if (inMetadataSection && rotuloDeFala) inMetadataSection = false
    if (inMetadataSection) continue
    // rótulo de fala sem nada depois ("Use the following voiceover:") é só a placa — não se lê.
    if (rotuloDeFala && !cabecaFala.replace(SPEECH_LABEL_LINE, '').trim()) continue
    // KINEO-ROTULO-INLINE-2026-09-14 — "Use the following voiceover: On July 9…"
    // com a fala na MESMA linha: o narrador do Seedance 2.5 leu o rótulo no
    // dry-run de 14/09. O rótulo sai; a fala fica.
    const linha = rotuloDeFala ? line.replace(/^[\s\-—–*#>•]+/, '').replace(SPEECH_LABEL_LINE, '').trim() : line
    // Regras 1-3: rotulo de producao, marcacao de tempo e cabecalho de cena
    // nunca sao fala - nem no modo tolerante, onde salvar palavras jamais
    // pode virar o narrador lendo "Visual dois pontos".
    const falaDePersonagem = roteiroDeCinema ? dialogueSpeech(linha, cenaDeDialogo) : null // KINEO-PARCEIRO-EYEBIBLE-1410
    if (falaDePersonagem) { kept.push(falaDePersonagem); continue } // KINEO-PARCEIRO-EYEBIBLE-1410 — "CAPTAIN: “Hold!”" → a voz lê "“Hold!”"
    if (roteiroDeCinema && isStageDirectionLine(linha)) continue
    // KINEO-BRIEF-NAO-E-FALA-2026-09-12 — instrução ao modelo e ficha de personagem nunca são fala.
    if (roteiroDeCinema && ((isInstructionLine(linha) && !instructionOnlyByAmbiguousNoun(linha)) || isCharacterSheetLine(linha))) continue // KINEO-PARSER-VOICE-1510
    if (lenient ? isNeverSpeechLine(linha) : isDroppableLine(linha)) continue
    // Inline stage prefix ("HOOK: ...") — strip the label, keep the speech.
    if (soRotuloDeEstrutura(lenient ? unwrapLineDecoration(linha) : linha)) continue // KINEO-ROTEIRO-LIMPO-0312 — "Payoff" sozinho na linha (achado 2 do Gemini)
    const semEstrutura = semRotuloDeEstruturaNaLinha((lenient ? unwrapLineDecoration(linha) : linha).replace(INLINE_STAGE_PREFIX, '')) // KINEO-ROTEIRO-LIMPO-0312 — "**HOOK** …", "Hook: …", "HOOK What…"
    const stripped = semRotuloDePapel(semEstrutura) // KINEO-ROTULOS-FALADOS-0812 — "BABA: …", "ELİF: …": o papel sai, a fala fica
    if (!stripped.trim()) continue
    if (lenient && BARE_STAGE_LINE.test(stripped.trim())) continue
    kept.push(stripped)
  }
  const limpo = semRotuloDeEstrutura(kept // KINEO-ROTEIRO-LIMPO-0312 — "…space? PAYOFF After…": rótulo que sobrou depois de fim de frase
    .join(' ')
    // Remove any remaining bracketed stage directions / markers.
    .replace(/\[[^\]]*\]/g, ' ')
    // Drop markdown emphasis the TTS would otherwise vocalize oddly.
    .replace(/[*_`#>]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim())
    .replace(/\s{2,}/g, ' ')
    .trim()
  const semPapel = semRotuloDePapel(limpo).replace(/\s{2,}/g, ' ').trim() // KINEO-ROTULOS-FALADOS-0812 — "…çocuklar. ELİF: Harika…": papel depois de fim de frase
  // TRAVA DE SEGURANCA (KINEO-ROTEIRO-DE-CINEMA-2026-09-03): se as regras
  // novas comeram tudo, devolve exatamente o que o parser antigo devolveria.
  // Nenhum roteiro que funcionava pode virar string vazia por causa delas.
  if (roteiroDeCinema && !limpo) return cleanNarration(raw, lenient, false)
  return semPapel // KINEO-ROTULOS-FALADOS-0812
}

/**
 * Push #236 — public, idempotent sanitizer for the TTS / caption boundary.
 *
 * Strips every bracketed marker ([Pexels: ...], [Scene 2], [HOOK], [Beat], ...),
 * drops standalone directive lines (speed:/duration:/voice:/music:/...), and
 * removes markdown emphasis so the narrator can never vocalize a stage
 * direction. This is the single function every narration path should pass
 * through before it is spoken or rendered as a caption.
 *
 * Why this exists: in some fall-back paths the RAW user prompt (markers and
 * all) reached OpenAI TTS, so the voice read "[Pexels: rocket launch]" aloud.
 * Running this at each TTS call site guarantees clean speech regardless of how
 * the script was assembled. Safe to call on already-clean text — idempotent.
 */
export function stripScriptMarkers(raw: string): string {
  return cleanNarration((raw ?? '').toString())
}

/**
 * KINEO-VOICEOVER-SALVAGE-2026-08-13 — resgate para o caso em que o
 * saneamento come 100% de um roteiro que TINHA texto.
 *
 * O DEFEITO, medido em produção (13/08, usuário vindo de `chatgpt.com`,
 * 3min40 entre o cadastro e o erro): o cliente garante que `voiceover_script`
 * chega NÃO-VAZIO (KINEO-VOICEOVER-FALLBACK-2026-06-30, três níveis de
 * fallback), e o servidor decide o 400 DEPOIS de sanear. Entre as duas coisas
 * está `cleanNarration`, que derruba a LINHA INTEIRA em `- bullet`, `## header`
 * e linha toda em MAIÚSCULAS. Ou seja: o formato padrão de saída do ChatGPT —
 * cabeçalho markdown + bullets — é apagado por completo, sobra string vazia, e
 * `/api/compose` responde `voiceover_script is required.` na cara do usuário,
 * no estágio `clips_ready`: depois do roteiro, depois do B-roll, depois de todo
 * o custo. Justamente no único canal de aquisição que não decai, e para o qual
 * a casa publicou uma landing page convidando essas pessoas.
 *
 * A correção NÃO afrouxa o saneamento: `stripScriptMarkers` continua idêntica e
 * é sempre tentada primeiro, então todo roteiro que já funcionava segue byte a
 * byte igual. O modo tolerante só existe para o caso "sobrou zero":
 *   - continua derrubando o que NUNCA é fala (`speed:`/`duration:`/`9:16`,
 *     separadores) e as seções de metadados (VOICE/EDITING/NOTES/LEGEND);
 *   - continua derrubando a linha que é só o rótulo do beat ("HOOK", "CTA");
 *   - mas DESEMBRULHA `-`, `*`, `#` e cercas de travessão em vez de apagar a
 *     linha, e mantém as palavras.
 *
 * Devolve '' quando realmente não sobrou nada — aí o chamador decide (o
 * `/api/compose` cai no `topic` do usuário antes de negar).
 */
export function salvageScriptNarration(raw: string): string {
  return cleanNarration((raw ?? '').toString(), true)
}

/**
 * Parse a clamped speed value from the raw script, or null when absent.
 * Clamped to the same 0.7–1.3 band generateTTS() accepts so an out-of-range
 * directive can't push the voice into unnatural territory.
 */
export function parseSpeed(raw: string): number | null {
  const m = (raw ?? '').match(SPEED_DIRECTIVE)
  if (!m) return null
  const n = Number(m[1])
  if (!Number.isFinite(n) || n <= 0) return null
  return Math.max(0.7, Math.min(1.3, n))
}

export function scriptVisualMarkers(text: string): Array<{ start: number; end: number; query: string }> {
  return Array.from(text.matchAll(PEXELS_MARKER), match => ({
    start: match.index,
    end: match.index + match[0].length,
    query: match[1].replace(/\s{2,}/g, ' ').trim(),
  }))
}

export function parseUserScript(raw: string, preserveSceneLines = false): ParsedScript {
  const text = withoutMarkedBeatLabels((raw ?? '').toString())
  const speed = parseSpeed(text)

  // Push #241 — pair each marker with the narration that FOLLOWS it.
  //
  // The channel's template puts the visual cue at the START of every beat line:
  //   "[Pexels: <query>] <narration for this beat>"
  // The earlier logic paired each marker with the text that PRECEDED it, which
  // is correct only for the inverted "<narration> [Pexels]" layout. On the real
  // marker-first scripts that off-by-one shifted every clip one beat out of sync
  // with its narration: the first marker captured the (empty) metadata header,
  // the hook line attached to the second clip's query, and so on down the whole
  // script. Forward-pairing fixes it so segment N carries BOTH query N and
  // narration N.
  //
  // Each marker owns the text from the end of its bracket up to the next marker
  // (or the end of the script). Anything before the first marker is the metadata
  // header block and is intentionally dropped from the per-segment narration —
  // the full `narration` field below still re-derives the complete spoken text.
  const markers = scriptVisualMarkers(text)

  const segments: ParsedSegment[] = []
  for (let i = 0; i < markers.length; i++) {
    const { end, query } = markers[i]
    if (!query) continue
    const followEnd = i + 1 < markers.length ? markers[i + 1].start : text.length
    if (preserveSceneLines === true) {
      // A prévia do plano usa a mesma separação de cenas, mas mantém nomes e quebras.
      const nextLine = text.lastIndexOf('\n', followEnd - 1) + 1
      const nextHeader = text.slice(nextLine, followEnd).trim()
      const displayEnd = i + 1 < markers.length && nextLine >= end && /^[^\r\n[\]]{1,90}:$/.test(nextHeader) ? nextLine : followEnd
      segments.push({ voiceover: text.slice(end, displayEnd).trim(), pexelsQuery: query })
    } else {
      const voiceover = cleanNarration(text.slice(end, followEnd), false, true, contaFalasDePersonagem(text) >= 2) // KINEO-PARCEIRO-EYEBIBLE-1410 — o trecho herda o contexto de diálogo do roteiro inteiro
      segments.push({ voiceover, pexelsQuery: query })
    }
  }

  const hasMarkers = segments.length > 0
  const narration = cleanNarration(text)

  return { hasMarkers, segments, narration, speed }
}
