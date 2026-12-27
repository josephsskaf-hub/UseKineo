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
  /** KINEO-FALA-LIMPA-2712 — a fala ainda com os recados que a voz não lê; só existe quando algum saiu. É por ela que se diz se o texto enche o filme: ninguém é recusado por palavra que nós tiramos. */
  comRecado?: string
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

function cleanNarration(raw: string, lenient = false, roteiroDeCinema = true, cenaDeDialogo = contaFalasDePersonagem(raw) >= 2, semRecado2712 = false): string { // KINEO-PARCEIRO-EYEBIBLE-1410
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
  if (roteiroDeCinema && !limpo) return cleanNarration(raw, lenient, false, undefined, semRecado2712)
  if (semRecado2712) return semEstiloNemSom2712(semPapel).texto // KINEO-FALA-LIMPA-2712
  return semPapel // KINEO-ROTULOS-FALADOS-0812
}

// ═══ KINEO-FALA-LIMPA-2712 — a voz não lê o recado para quem monta o filme ═══
// Ouvido em três filmes de dezembro: a frase que só diz o estilo do desenho ("Simple 2D outline animation."), o título da cena no meio da linha ("Ok, Scene 1: The Lost Kite 🪁") e a nota de som no fim
// da frase ("…accompanied by a funny sound effect"). As regras acima só conhecem o rótulo que abre a linha.
// O princípio é o da HISTORIA-INTEIRA-2512: só sai o trecho em que não sobra NENHUMA palavra além das de imagem, de cena ou de som. Palavra que estas listas não conhecem é história, e o trecho inteiro
// fica: "Kids love 3D animation", "Style never dies", "Every button comes with a sound effect". Lista incompleta nunca apaga história: na dúvida a voz lê, como antes.
// Vale para todas as contas, também no "Use my script as is", como os outros rótulos daqui. 'off' = o texto de antes, letra por letra. Guardião: scripts/test-fala-limpa-2712.mjs.
export const FALA_LIMPA_2712: 'off' | 'public' = 'public'
/** Minúscula, sem acento latino, grego ou cirílico. Em texto NFC o tamanho não muda: o que se acha aqui se corta lá. */
const simples2712 = (t: string): string => t.normalize('NFC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[’‘ʼ`´]/g, "'")
/** Lista em regex: o espaço separa, "_" é o espaço dentro do termo, "*" é qualquer pedaço de palavra, "~" é -o, -a, -os, -as. */
const lista2712 = (t: string): string => simples2712(t).trim().split(/\s+/).map((p) => p.replace(/_/g, '[\\s-]+').replace(/\*/g, '[\\p{L}\\p{M}]*').replace(/~/g, '[oa]s?')).join('|')
const solta2712 = (t: string, coladas = '', flags = 'gu'): RegExp => new RegExp(String.raw`(?<![\p{L}\p{M}\p{N}])(?:${lista2712(t)})(?![\p{L}\p{M}\p{N}])` + (coladas ? '|' + coladas : ''), flags)
const inteira2712 = (t: string): RegExp => new RegExp(`^(?:${lista2712(t)})$`, 'u')

// 1 · A FRASE SÓ DE ESTILO. O meio do desenho tem de estar nela ("Soft light. Warm coffee." é anúncio), e tudo o mais tem de dizer como a imagem é.
const MEIO_2712 = solta2712(`*animation animated cartoon anime claymation stop_motion line_art pixel_art cgi zeichentrick* animations* animiert* animação animad~ desenhos?_animados? animación dibujos?_animados? animació dessins?_animés? animée? animazione animat[oaie]
  carton[ei]_animat[oi] animați* desene?_animate? *animatie tekenfilm* animasjon* tegnefilm* tecknad* animasie* animacj* animowan* kreskówk* animac* animovan* animáci* animaatio* rajzfilm* animasyon* çizgi_film* animasi kartun hoạt_hình κινούμεν*_σχέδι* анимаци* мульт* аниме анімаці*
  رسوم_متحركة كرتون* كارتون أنيميشن کارٹون اینیمیشن* कार्टून एनिमेशन एनीमेशन অ্যানিমেশন কার্টুন אנימצי* 애니메이션* 카툰*`, '动画|動畫|卡通|动漫|動漫|アニメーション|アニメ|แอนิเมชั่?น|การ์ตูน')
const MEDIDA_2712 = solta2712('[23]d [23]-d [248]k u?hd ثنائي[ةه]?_(?:ال)?أبعاد ثلاثي[ةه]?_(?:ال)?أبعاد', '[二三][维維]|[23]\\s?มิติ')
const IMAGEM_2712 = inteira2712(`styles? look aesthetics? visuals? colou?rs? palette tones? lines? linework outlines? textures? shading lighting light movements? details? clean crisp smooth soft simple minimal minimalist flat bold thick thin rounded bright vivid vibrant colou?rful pastel warm muted neon dark moody expressive
  exaggerated styli[sz]ed painterly sketchy hand drawn painted watercolou?r low poly blocky cinematic realistic photorealistic detailed modern futuristic
  estilos? visual visua(?:is|les) cor(?:es)? colores tons tonos linhas? líneas? traç* trazos? contornos? luz sombras? movim* detalhes? detalles? limpi?~ suaves? simples minimalistas? plan~ arredondad~ brilhantes? brillantes? viv~ vibrantes? colorid~ escur~ oscur~ sombri~ flu[ií]d~ expresi?s?iv~ estilizad~ desenhad~ dibujad~ pintad~
  mão mano aquarela acuarela cinematográfic~ realistas? detalhad~ detallad~ modern~ net~ línies
  visuels? couleurs? lignes? traits? lumières? mouvements? détails? propres? nette?s? épurée?s? douce?s? doux vifs? vives? colorée?s? sombres? fluides? expressi* stylisée?s? dessinée?s? peinte?s? main aquarelle cinématographiques? réalistes? détaillée?s? modernes?
  stile colori? linee? tratt[oi] luc[ei] moviment[oi] pulit[oaie] morbid[oaie] semplic[ei] piatt[oaie] vivac[ei] vibrant[ei] colorat[oaie] scur[oaie] stilizzat[oaie] disegnat[oaie] dipint[oaie] cinematografic* realistic* dettagliat[oaie]
  stil *stil optik farben? *linien? strich* licht schatten sauber* klar* glatt* flüssig* weich* sanft* einfach* schlicht* flach* hell* bunt* farbenfroh* dunkel* düster* stilisiert* handgezeichnet* gezeichnet* gemalt* filmisch* realistisch* detailliert* modern*
  stijl styl* kleur* *lijn(?:en)? lyn* schone? skoon strakke? vloeiende? zachte? eenvoudige? simpele? heldere? donkere? handgetekende? getekende? filmische? realistische? gedetailleerde?
  färg* farg?ver? farger? farverige? fargerike? linjer? streker? rena rene? rein mjuka? bløde? myke? enkl?[ae]l? klara? klare? levande levende mörka? mørke? handritade? håndtegnede? realistiska? realistiske? filmiska? filmiske?
  tyyli* väri* viiva* puhdas siisti* sulava* pehmeä* yksinkertai* kirkas värikäs tumma* käsin piirretty realisti* elokuvamai* stílus* szín* vonal* tiszta lágy egyszerű élénk színes sötét kézzel rajzolt valósághű filmszerű
  kolor* barw* barev* farb* lini* link* kresk* čár* čiar* črt* crt* czyst* čist* gładk* hladk* glatk* płynn* plynul* miękk* mäkk* jemn* mek* prost(?:y|a|e|ą) jednoduch* jednostavn* preprost* jasn* żyw(?:y|a|e|ą) živ(?:ý|á|é) živahn* pestr* šaren* pisan(?:a|e|i|o) ciemn* tmav* tamn* tem(?:na|ne|en) ręcznie ručn* ročno
  rysowan* kreslen* risan* filmow* filmov* filmsk* realist[yi]czn* realistick* realističn*
  culori? linii? curat* moale simpl[uăe] colorat* întunecat* desenat* mână realist[ăe]* tarz* renk* çizgi* temiz pürüzsüz akıcı yumuşak basit sade parlak canlı karanlık çizim* çizilmiş el sinematik gerçekçi
  gaya warna berwarna garis bersih halus lembut sederhana ringkas cerah gelap sinematik realist?ik dilukis digambar tangan phong cách màu sắc nét sạch sẽ mượt mà mềm mại đơn giản rực rỡ tối điện ảnh chân thực vẽ tay
  στυλ χρώμα* γραμμ* καθαρ[όήάέ]ς? απαλ[όήάέ]ς? απλ[όήάέ]ς? φωτειν* ζωνταν* πολύχρωμ* σκοτειν* κινηματογραφικ* ρεαλιστικ* ζωγραφισμέν* χέρι
  стил[ьяюеі]* цвет(?:а|ов|ами|ове)? кольор* лини* ліні* контур* (?:чист|плавн|мягк|м'як|прост|плоск|толст|тонк|ярк|яскрав|красочн|барвист|цветн|цветист|кольоров|тёмн|темн|мрачн|рисованн|мальован|рисуван|кинематографичн|кінематографічн|реалистичн|реалістичн|современн|сучасн|модерн|глянцев|чітк)(?:[ыиоеаі]й|[ая]я|[оеы]е|ие|[ыиі]х|[ыиі]ми?|[уюо]ю|а|е|і|и|о)
  (?:ب|بال)?(?:أسلوب|ألوان|خطوط) (?:نظيف|ناعم|سلس|بسيط|زاهي|ملون|مظلم|سينمائي|واقعي|مرسوم)[ةه]? انداز اسٹائل رنگ رنگین صاف نرم سادہ سنیماٹک لکیروں शैली स्टाइल रंग रंगीन रेखा लाइन साफ मुलायम सरल चमकीले सिनेमाई শৈলী স্টাইল রঙ রঙিন রেখা লাইন পরিষ্কার নরম সরল উজ্জ্বল সিনেমাটিক
  סגנון צבע* ב?קווים ב?קו נקי* חלק* רך רכה פשוט* בהיר* קולנועי* ריאליסטי* מצויר* ביד 스타일* 색감* 색상* 라인* 선* 깔끔* 부드러* 단순* 심플* 밝은 선명* 화려* 알록달록* 어두* 손* 시네마틱* 사실적*`)
/** O humor do desenho, o elogio e o público também cabem na crítica de um desenho ou no anúncio de um estúdio ("Very funny 3D cartoon."): acompanham o estilo, e sozinhos não provam nada. */
const ELOGIO_2712 = inteira2712(`cute adorable playful cheerful funny cozy magical whimsical dreamy very ultra highly high quality resolution premium polished professional beautiful stunning kids?'? children's? preschool educational family friendly for original fof~ fofinh~ tiern~ lind~ divertid~ alegres? mágic~ muito muy molt alta máxima qualidade
  calidad haute qualité qualità infantil infantis infantiles para profissional profesional magiques? mignonn?e?s? drôles? très beaux? belles? professionnelle? carin[oaie] divertent[ei] molto bell[oa] magisch* niedlich* süß* lustig* fröhlich* sehr schön* hochwertig* schattige? oulike? grappige? vrolijke? zeer heel baie söta? søde? søte? roliga? sjove? morsomme?
  mycket meget veldig svært söpö* hauska* erittäin aranyos vicces nagyon urocz* roztomil* slatk* srčkan* zabawn* vtipn* zabavn* bardzo velmi veľmi vrlo zelo drăguț* amuzant* foarte sevimli şirin eğlenceli komik çok lucu comel imut sangat dễ thương vui nhộn rất χαριτωμέν* αστεί* πολύ (?:мил|забавн|кумедн|весел)(?:[ыиоі]й|ая|ое|ые|а|е|і|и|о)
  очень дуже много لطيف[ةه]? مضحك[ةه]? جدا مزاحیہ پیاری پیارا خوبصورت بہت प्यारा प्यारी मज़ेदार मजेदार सुंदर बहुत মজার সুন্দর খুব חמוד* מצחיק* מאוד 귀여* 재미있* 아주 매우`)
const COLADAS_2712 = /风格|風格|画风|畫風|色彩|颜色|顏色|线条|線條|光影|画面|畫面|干净|乾淨|简洁|簡潔|简约|簡約|流畅|流暢|柔和|明亮|鲜艳|鮮豔|彩色|黑暗|手绘|手繪|水彩|扁平|电影感|電影感|写实|寫實|逼真|细腻|細膩|现代|現代|スタイル|タッチ|線画|ライン|カラフル|シンプル|きれい|綺麗|柔らかい|やわらかい|明るい|暗い|手描き|フラット|なめらか|滑らか|映画的|リアル|สไตล์|สีสัน|ลายเส้น|เส้น|แสง|สะอาด|เรียบง่าย|นุ่มนวล|สดใส|มืด|วาดมือ|สมจริง|ลื่นไหล/gu
const COLADAS_ELOGIO_2712 = /可爱|可愛|搞笑|有趣|精致|精緻|精美|温暖|溫暖|かわいい|可愛い|楽しい|面白い|น่ารัก|ตลก/gu
const ESTILO_2712 = inteira2712(`styles? look aesthetics? estilos? stile stil *stil stijl styl* tyyli* stílus* tarz* gaya cách στυλ стил* (?:ب|بال)?أسلوب انداز اسٹائل शैली स्टाइल শৈলী স্টাইল סגנון 스타일*`)
const LIGACAO_2712 = inteira2712(`and with in of but e com em de do da no na y con en del et avec à au aux und mit im di della met och og med i jest w z s v o ve ile и с в со та з із у و مع في اور کے کی میں और के की में এবং ও dan dengan và với có și cu και με ja és amb และ แบบ 風 มี`)
/** Abre com artigo: frase de história ("A clean 2D cartoon."). */
const ARTIGO_2712 = /^(?:an?|the|um|uma|os?|as?|un|una|unos|unas|el|la|los|las|une|les?|des|ein|eine|einen|il|lo|gli|uno|een|het|de|en|ett|et)\s/u
/** O texto fala de uma imagem, de quem a faz ou de como algo parece ("The game looked harmless. Simple 2D cartoon style."): ali o estilo é da história. */
const ASSUNTO_2712 = solta2712(`project[oe]r* projet* proyector* projektor* proiettor* проектор* cinemas? kinos? theat(?:er|re)s? teatr* videos? wideo видео відео games? movies? films? shows? series episodes? channels? apps? websites? books? comics? posters? murals? pictures? paintings? art artists? screens? tapes? tv studio* logos? brands? designers? animators? look* draw* drew paint* we our us
  jogos? filmes? séries? episódios? canal aplicativos? livros? quadros? arte artistas? telas? estúdios? marcas? nós noss~ parec* desenh* juegos? películas? episodios? libros? cuadros? pantallas? estudios? nosotr~ nuestr~ dibuj* pintur* jeux? jeu séries? livres? tableaux? écrans? nous notre dessin(?:e|er|a|ait|é)? ressembl*
  spiele? spiel filme? serien? bücher bilder bild kunst wir unser* zeichn* aussah aussieht gioc[oh]i? libr[oi] quadr[oi] scherm[oi] noi nostr[oaie] sembr* disegn* игр* фильм* книг* oyun* kitap* لعبة فيلم فيديو ویڈیو गेम खेल फिल्म वीडियो ভিডিও משחק סרט וידאו βίντεο παιχνίδι 비디오 영상 게임 영화`, '视频|影片|視頻|游戏|遊戲|电影(?!感)|電影(?!感)|ビデオ|ゲーム|映画(?!的)|วิดีโอ|เกม', 'u')
/** "Soft 3D cartoon style. That was the last thing she drew.": a frase seguinte fala dela. */
const APONTA_2712 = /^(?:that|this|it|which|isso|isto|ess[ea]|est[ea]|eso|esto|es[ea]|[cç]a|c'est|cela|das|dies\p{L}*|es|quest[oa]|quell[oa])(?!\p{L})/u
const SEM_ESPACO_2712 = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u
const FIM_DE_FRASE_2712 = /(?<=[.!?…؟۔।]["”’»)\]]*)(?=\s)|(?<=[。！？][」』”]*)/u
const palavras2712 = (t: string): string[] => t.split(/[^\p{L}\p{M}\p{N}¤'-]+/u).map((p) => p.replace(/^[-']+|[-']+$/g, '')).filter(Boolean)

/** O que alguém disse, leu ou escreveu na história nunca perde palavra. As aspas todas: “ ”, „ “, « », » «, ‹ ›, 「 」, 『 』, " ", ‘ ’, ‚ ‘ e ' '. A simples só abre fora de palavra ("it's" e "kids'" são apóstrofos) e
 *  fecha antes de abrir outra: na primeira que vem depois de pontuação ("Wait,'"), ou, sem essa, na primeira. A que abre e não fecha protege até o fim; a reta, sem par, é apóstrofo ('90s). */
const ASPAS_2712: Readonly<Record<string, string>> = { '“': '”“', '„': '“”', '«': '»', '»': '«', '‹': '›', '「': '」', '『': '』', '"': '"', '‘': '’', '‚': '‘’', "'": "'" }
const DE_PALAVRA_2712 = /[\p{L}\p{M}\p{N}]/u
export function citados2712(t: string): [number, number][] {
  const trechos: [number, number][] = []
  for (let i = 0; i < t.length; i++) {
    const fecha = ASPAS_2712[t[i]], simples = "‘‚'".includes(t[i])
    if (!fecha || (simples && (DE_PALAVRA_2712.test(t[i - 1] ?? '') || /\s|^$/.test(t[i + 1] ?? '')))) continue
    let fim = -1
    for (let f = i + 1; f < t.length; f++) {
      const antes = t[f - 1], palavraDepois = DE_PALAVRA_2712.test(t[f + 1] ?? '')
      if (simples && t[f] === t[i] && palavraDepois && !DE_PALAVRA_2712.test(antes)) break // outra que abre
      if (!fecha.includes(t[f]) || (simples && (palavraDepois || /\s/.test(antes)))) continue
      if (fim < 0 || !DE_PALAVRA_2712.test(antes)) fim = f
      if (!simples || !DE_PALAVRA_2712.test(antes)) break
    }
    if (fim < 0 && t[i] === "'") continue
    trechos.push([i, fim < 0 ? t.length : fim]); i = fim < 0 ? t.length : fim
  }
  return trechos
}
const citado2712 = (trechos: readonly (readonly [number, number])[], de: number, ate: number): boolean => trechos.some(([a, b]) => de <= b && ate >= a)
/** Esta frase é só o estilo do desenho? Uma palavra desconhecida e ela é história. `resto` = as outras frases do texto. */
function soEstilo2712(frase: string, resto: string): boolean {
  if (/[?؟？!！]/.test(frase) || frase.length > 160) return false // "Bright colorful cartoon!" é alguém contando o que viu
  // "Pixar-style", "estilo Pixar": o nome próprio colado na palavra "style" diz o estilo, seja qual for.
  let t = simples2712(frase.replace(/(?<=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}])(?=[0-9A-Za-z])|(?<=[0-9A-Za-z])(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}])/gu, ' ').replace(/(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{M}]+(?:\s\p{Lu}[\p{L}\p{M}]+)?(?=[\s-](?:[Ss]tyle|Stil|stijl)(?!\p{L}))/gu, (nome) => (simples2712(nome).search(MEIO_2712) < 0 ? 'style' : nome)).replace(/((?:[Ee]stilo|[Ss]tyle|[Ss]tile|[Ss]tyl|стиле) )\p{Lu}[\p{L}\p{M}]+/gu, '$1')).trim()
  if (ARTIGO_2712.test(t)) return false
  let palavras = 0, imagem = 0, tecnica = 0 // palavras de imagem ao todo · as que dizem como ela é · "2D", "style"
  t = t.replace(MEIO_2712, () => { palavras++; return ' ¤ ' })
  if (!palavras) return false
  t = t.replace(MEDIDA_2712, () => { palavras++; tecnica++; return ' ¤ ' })
  if (SEM_ESPACO_2712.test(t)) t = t.replace(COLADAS_2712, (p) => { palavras++; imagem++; if (/风格|風格|画风|畫風|スタイル|สไตล์/u.test(p)) tecnica++; return ' ' }).replace(COLADAS_ELOGIO_2712, () => { palavras++; return ' ' }).replace(/[的之嘅与與和なのでとにも風]/gu, ' ')
  for (const p of palavras2712(t)) {
    if (/^¤(?:-¤)*$/.test(p)) continue
    const partes = p.split('-').filter((x) => x && x !== '¤')
    if (partes.every((x) => IMAGEM_2712.test(x))) { palavras++; imagem++; if (partes.some((x) => ESTILO_2712.test(x))) tecnica++ }
    else if (partes.every((x) => ELOGIO_2712.test(x) || IMAGEM_2712.test(x))) palavras++
    else if (!LIGACAO_2712.test(p)) return false
  }
  // Três palavras de imagem ou mais, com uma que diga como ela é, e a técnica ou outra dessas. "He fell down the stairs. Cartoon style." fica.
  if (!imagem || palavras < 3 || (tecnica < 1 && imagem < 2)) return false
  const fora = simples2712(resto)
  return fora.search(MEIO_2712) < 0 && !ASSUNTO_2712.test(fora)
}

const COM_PONTO_2712 = /[.!?…؟۔।。！？]["”’»)\]]*$/u
/** A mesma frase sem ponto, na linha dela e na ponta do roteiro: juntas as linhas, ela viraria o fim da frase de cima. A linha sai com a pista dela. */
function semLinhaDeEstilo2712(raw: string, conta?: Recados2712): string {
  if (FALA_LIMPA_2712 === 'off' || !raw.includes('\n')) return raw
  const linhas = raw.split('\n'), falas = linhas.map((l) => semRotuloDeEstruturaNaLinha(l.replace(/\[[^\]]*\]/g, ' ').trim().replace(INLINE_STAGE_PREFIX, '')).replace(/[*_`#>]/g, ' ').trim())
  const ditas = falas.flatMap((f, i) => (f ? [i] : [])), citados = citados2712(raw), inicio = (k: number) => linhas.slice(0, k).reduce((n, l) => n + l.length + 1, 0)
  if (ditas.length < 2) return raw
  const sai = [ditas[0], ditas[ditas.length - 1]].filter((k) => !COM_PONTO_2712.test(falas[k]) && !citado2712(citados, inicio(k), inicio(k) + linhas[k].length) && soEstilo2712(falas[k], falas.filter((_, i) => i !== k).join(' ')))
  if (!sai.length || sai.length === ditas.length) return raw
  if (conta) conta.estilo += sai.length
  return linhas.filter((_, i) => !sai.includes(i)).join('\n')
}

// 2 · O TÍTULO DA CENA NO MEIO DA LINHA. O rótulo que abre a linha já saía; faltavam o recado antes dele, na primeira linha ("Yes, Scene 1: The Lost Kite"), e o título depois de uma frase.
const CENA_2712 = String.raw`(?:(?:sc[eè]ne|sc[eé]n[aă]|e?scena|cena|szene|scen|sahne|сцена|adegan|babak|c[aả]nh|σκην[ήη]|kohtaus|toneel|prizor|סצנה|(?:ال)?مشهد|منظر|दृश्य|सीन|দৃশ্য|シーン|場面|场景|場景|장면|씬|ฉาก(?:ที่)?)\s*#?\s*\p{Nd}{1,2}|\p{Nd}{1,2}\.\s*jelenet|第\s*[\p{Nd}一二三四五六七八九十]{1,2}\s*[场場幕])(?:\s*[:：–—]|\s+-(?=\s))\s*`
/** O que se diz à ferramenta antes do rótulo, e a numeração. Nada aqui é frase: "My favorite is Scene 3" fica. Um "ok" ou "yes" tem de estar lá: só "About Scene 2: why did you lie?" é de quem fala. */
const RESPONDE_2712 = String.raw`(?:yea|yeah|yes|yep|ok|okay|sure|alright|right|great|perfect|please|sim|t[áa]|certo|beleza|s[íi]|vale|bueno|claro|oui|bon|ja|gut|va bene|tak|dobrze|evet|tamam|да|хорошо|نعم|حسنا|हाँ|ठीक है|oke|baik|vâng|はい|네|好的|\p{Nd}{1,2}[.)])[\s,.!:，、–—-]*`
const LIGA_2712 = String.raw`(?:so|well|now|and|then|next|about|for|with|here|start|begin|first|let'?s|go|ent[ãa]o|agora|depois|sobre|aqu[ií]|entonces|ahora|luego|alors|maintenant|puis|voici|also|jetzt|dann|hier|allora|ora|poi|ecco|teraz|şimdi|так|теперь|вот|الآن|अब|sekarang|bây giờ|이제|现在)[\s,.!:，、–—-]*`
const ABRE_COM_CENA_2712 = new RegExp(`^(\\s*)(?:${LIGA_2712}){0,2}(?:${RESPONDE_2712})(?:${RESPONDE_2712}|${LIGA_2712}){0,3}${CENA_2712}`, 'iu')
const ROTULO_DE_CENA_2712 = new RegExp(CENA_2712, 'giu')
/** O segundo título seguido, que passou a abrir a fala quando o primeiro saiu. */
const ABRE_SO_COM_CENA_2712 = new RegExp(`^(\\s*)${CENA_2712}`, 'iu')
/** "Ok, Scene 2: why did you lie?": a pergunta fala da cena, e o rótulo é o assunto dela. */
const PERGUNTA_2712 = /^[^.!…\n]*[?？؟]/u
const DEPOIS_DA_FRASE_2712 = new RegExp(`([.!?…؟۔।]["”’»)]?[ \\t]+)${CENA_2712}([^\\n.!?…]{1,80}?)[ \\t]*(?:\\p{Extended_Pictographic}[\\p{Extended_Pictographic}\\uFE0F\\u200D \\t]*|(?=\\r?\\n))`, 'giu')
/** Título, e não história: cada palavra em maiúscula, como em "The Boy and the Sea", ou tudo em maiúsculas. "Tom is sad" fica. */
function ehTitulo2712(t: string): boolean {
  const ps = t.replace(/[\p{Extended_Pictographic}\uFE0F\u200D"“”'’*_]+/gu, ' ').trim().split(/\s+/).filter(Boolean)
  return ps.length > 0 && ps.length <= 8 && !/[.!?…;]/.test(t) && /^\p{Lu}/u.test(ps[0]) && ps.every((p, i) => /^[\p{Lu}\p{N}&(–—-]/u.test(p) || (i > 0 && /^(?:an?|the|of|and|or|in|on|at|to|for|with|by|from|de|da|do|dos|das|e|del|la|el|y|le|les|du|des|et|der|die|das|und|von|di|il|vs)$/u.test(p)))
}
/** Um trecho que sai do texto, e o que fica no lugar dele. */
type Corte2712 = { de: number; ate: number; poe?: string }
/** `jaSaiu` = um recado já saiu daqui, e o rótulo pode ter ficado na frente. */
function titulosDeCena2712(t: string, conta?: Recados2712, jaSaiu = false): Corte2712[] {
  if (FALA_LIMPA_2712 === 'off') return []
  const cortes: Corte2712[] = [], abre = ABRE_COM_CENA_2712.exec(t) ?? (jaSaiu ? ABRE_SO_COM_CENA_2712.exec(t) : null)
  if (abre) {
    const fim = t.indexOf('\n', abre[0].length), linha = fim < 0 ? t.slice(abre[0].length) : t.slice(abre[0].length, fim)
    const colado = /^([^\n.!?…]{1,80}?)\s*\p{Extended_Pictographic}[\p{Extended_Pictographic}\uFE0F\u200D]*(?:\s+(?=\S)|\s*$)/u.exec(linha) // o texto que chegou numa linha só: o desenho fecha o título
    const titulo = fim >= 0 && ehTitulo2712(linha) ? fim + 1 : colado && ehTitulo2712(colado[1]) ? abre[0].length + colado[0].length : null, ate = titulo ?? abre[0].length
    if (t.slice(ate).trim() && (titulo !== null || !PERGUNTA_2712.test(linha))) { cortes.push({ de: abre[1].length, ate }); if (conta) conta.cena++ }
  }
  // No meio do texto, só no roteiro dividido em cenas: "She pointed at the board. Scene 2: The Final Act" é da história
  if ((t.match(ROTULO_DE_CENA_2712)?.length ?? 0) < 2) return cortes
  const citados = citados2712(t), desde = cortes[0]?.ate ?? 0
  for (const m of t.matchAll(DEPOIS_DA_FRASE_2712)) {
    const de = (m.index ?? 0) + m[1].length, ate = (m.index ?? 0) + m[0].length
    if (de < desde || !ehTitulo2712(m[2]) || citado2712(citados, de, ate - 1)) continue
    cortes.push({ de, ate }); if (conta) conta.cena++
  }
  return cortes
}
/** Tira os trechos, de trás para a frente. `lugares` = onde começa e termina cada parte da fala: elas andam junto. */
function tira2712(t: string, cortes: readonly Corte2712[], lugares: readonly (readonly [number, number])[] = []): { t: string; lugares: (readonly [number, number])[] } {
  let onde = [...lugares]
  for (const { de, ate, poe = '' } of [...cortes].reverse()) {
    const anda = (p: number): number => (p < de ? p : p >= ate ? p - (ate - de) + poe.length : de + poe.length)
    t = t.slice(0, de) + poe + t.slice(ate); onde = onde.map(([a, b]) => [anda(a), anda(b)] as const)
  }
  return { t, lugares: onde }
}

// 3 · A NOTA DE SOM NO FIM DA FRASE. Só a oração solta, depois de vírgula, reticências ou travessão, que não diz nada além de "acompanhado de um … efeito sonoro". "The door is accompanied by a sound effect" fica.
const EFEITO_INICIAL_2712 = lista2712(`efeito_sonoro efeito_de_som efecto_de_sonido efecto_sonoro effet_sonore bruitage effetto_sonoro efect_sonor efecte_de_so efecte_sonor [بل]?(?:ال)?مؤثر*_صوتي* [بل]?(?:ال)?تأثير*_صوتي* אפקט*_קולי* אפקט*_סאונד efek_suara efek_bunyi kesan_bunyi hiệu_ứng_âm_thanh`) + '|เสียงเอฟเฟกต์|เสียงเอฟเฟค|ซาวด์เอฟเฟกต์|เสียงประกอบ' // o adjetivo vem depois dele
const EFEITO_FINAL_2712 = lista2712(`sound_effect sfx soundeffekt sound-effekt geräuscheffekt toneffekt klangeffekt geluidseffect efekt*_dźwiękow* звуков*_эффект* звуков*_ефект* ηχητικ*_εφέ zvukov*_efekt* lydeffekt ljudeffekt zvučn*_efek* zvočn*_učink* zvočn*_efekt* klankeffek
  ses_efekt* साउंड_इफेक्ट* साउंड_इफ़ेक्ट* ध्वनि_प्रभाव* ساؤنڈ_ایفیکٹ* সাউন্ড_ইফেক্ট* hangeffekt* hanghatás* ääniefekt* äänitehost*`) + '|音效|声音效果|聲音效果|効果音|サウンドエフェクト|효과음|사운드 이펙트|음향 효과'
const EFEITO_2712 = `${EFEITO_INICIAL_2712}|${EFEITO_FINAL_2712}`
const JUNTO_ANTES_2712 = lista2712(`accompanied_by followed_by acompanhad~_(?:de|por|com|pel[oa]s?) seguid~_(?:de|por) ao_som_de acompañad~_(?:de|por|con) accompagnée?s?_(?:de|d'|par|des) suivie?s?_(?:de|d'|par) begleitet_von gefolgt_von untermalt_von accompagnat[oaie]_d[aei]* seguit[oaie]_d[aei]* vergezeld_(?:van|door) begeleid_door gevolgd_door vergesel_(?:van|deur)
  przy_akompaniamencie w_towarzystwie z_towarzyszeniem в_сопровождении сопровожда*_? под у_супроводі в_супроводі супроводжу*_? під придруж*_(?:от|с|със) съпровод*_(?:от|с|със) diiringi(?:_oleh)? disertai kèm_theo cùng_với însoți*_de acompaniat*_de συνοδευ*_από με_(?:τη_)?συνοδεία doprovázen*_? za_doprovodu sprevádzan*_? za_sprievodu ledsaget_a[fv] akkompagneret_af akkompagnert_av
  etterfulgt_av efterfulgt_af ackompanjer*_av åtfölj*_av följ*_av uz_pratnju popraćen*_? praćen*_? ob_spremljavi spremljan*_? acompanyat*_(?:de|d'|per) מלוו*(?:_ב)? בליווי مصحوب*(?:_ب)? برفقة يرافق*`) + '|伴随着?|伴隨著?|伴着|伴著|配上|配着|พร้อม(?:กับ|ด้วย)?|ตามด้วย'
const JUNTO_DEPOIS_2712 = lista2712("eşliğinde ile_birlikte ile के_साथ کے_ساتھ সহ এর_সাথে সহকারে kíséretében kísérve säestämänä säestyksellä kera saattelemana") + '|とともに|と共に|と一緒に|に合わせて|[와과] 함께'
const SEP_2712 = String.raw`(?:\s*[,;،、，–—]|\s*(?:\.{3}|…)|\s+-)`, SOLTA_2712 = String.raw`(?!(?:and|or|e|ou|y|und|oder|och|og|i|и|или|ve|dan|va|και|si|es|ja|और|اور|এবং)\s)[^\s.,;:!?…।۔؟。！？،、，]+`
const SOM_2712 = new RegExp(EFEITO_2712, 'giu')
const NOTA_DE_SOM_2712 = new RegExp(`(^|${SEP_2712})\\s*(?:(?:and|e|y|et|und|и|و)\\s+)?(?:(?:${JUNTO_ANTES_2712})\\s*(?:${SOLTA_2712}\\s+){0,6}?(?:${SOLTA_2712})??(?:(?:${EFEITO_INICIAL_2712})(?!\\p{Script=Latin})[\\p{L}\\p{M}]{0,12}(?:\\s+(?!(?:que|qui|che|e|y|et|i|dan|yang|và|و)\\s)${SOLTA_2712}){0,2}|(?:${EFEITO_FINAL_2712}))|(?:${SOLTA_2712}\\s+){0,5}?(?:${SOLTA_2712})??(?:${EFEITO_FINAL_2712})[\\p{L}\\p{M}]*\\s*(?:${JUNTO_DEPOIS_2712}))\\s*([.!?…।۔؟。！？]*)\\s*$`, 'iu')

/** O que sai antes de juntar as linhas. */
const semRecadoNasLinhas2712 = (raw: string, conta?: Recados2712): string => semLinhaDeEstilo2712(tira2712(raw, titulosDeCena2712(raw, conta)).t, conta)
/** Quantos recados saíram, por tipo. Só números: é o que o evento grava. */
export interface Recados2712 { estilo: number; cena: number; som: number }
/** A frase só de estilo e a nota de som desta fala. */
function recadosDaFala2712(t: string, conta?: Recados2712): Corte2712[] {
  const todas = t.split(FIM_DE_FRASE_2712).map((f) => f.trim()).filter(Boolean), n = todas.length - 1, citados = citados2712(t), cortes: Corte2712[] = []
  /** Só na ponta da fala, e com frase de verdade ao lado: "Logos. Websites. Cute 3D cartoon animation." é lista de serviços. */
  const pontas = n > 0 ? [0, n].filter((i) => {
    const vizinha = todas[i === 0 ? 1 : n - 1]
    return (palavras2712(vizinha).length >= 4 || SEM_ESPACO_2712.test(vizinha)) && !(i === 0 && APONTA_2712.test(simples2712(vizinha))) && soEstilo2712(todas[i], todas.filter((_, k) => k !== i).join(' '))
  }) : []
  let sons = -1, onde = 0
  for (const pedaco of t.split(FIM_DE_FRASE_2712)) {
    const ini = onde, frase = pedaco.trim(), de = ini + pedaco.length - pedaco.trimStart().length; onde += pedaco.length
    if (!frase) continue
    if (pontas.some((k) => frase === todas[k]) && !citado2712(citados, de, de + frase.length - 1)) { cortes.push({ de: ini, ate: onde }); if (conta) conta.estilo++; continue }
    const s = simples2712(pedaco), m = s.length === pedaco.length ? NOTA_DE_SOM_2712.exec(s) : null
    // Dentro das aspas a nota é fala; fora delas sai, mesmo que a frase tenha uma citação. E o som é o assunto quando o texto fala dele em outro lugar.
    if (!m || (m[1] === '' && todas.length < 2) || citado2712(citados, ini + m.index, ini + pedaco.trimEnd().length - 1)) continue
    if (sons < 0) sons = simples2712(t).match(SOM_2712)?.length ?? 0
    if (sons > 1) continue
    const antes = pedaco.slice(0, m.index).trimEnd(), sep = pedaco.slice(m.index, m.index + m[1].length).trim()
    // "Soft 3D cartoon style, accompanied by a sound effect!": a exclamação era da nota, e o que sobra é só estilo
    const ponto = /[!！]/.test(m[2]) && soEstilo2712(antes, todas.filter((f) => f !== frase).join(' ')) ? '.' : m[2] || '.'
    cortes.push({ de: ini + antes.length, ate: onde, poe: antes ? (/^(?:\.{3}|…)$/.test(sep) ? sep : ponto) : '' }); if (conta) conta.som++
  }
  return cortes
}
/** Tira os recados até nada mais sair: sem a nota de som, "Simple 2D outline animation, accompanied by a funny sound effect." vira só estilo; sem o estilo, o "Ok, Scene 1:" passa a abrir a fala. A montagem limpa o
 *  texto outra vez, e a voz e a legenda têm de ficar iguais. `falas` = as partes desta fala: cada uma devolve o que ficou no lugar dela. */
function semEstiloNemSom2712(original: string, conta?: Recados2712, falas: readonly string[] = []): { texto: string; falas: string[] } {
  let t = original.normalize('NFC'), mudou = false, ate = t.length
  // de trás para a frente: a fala antes da primeira pista não é de parte nenhuma, e pode ter a mesma palavra que uma delas
  let lugares = [...falas].reverse().map((f): readonly [number, number] => { const x = f.normalize('NFC').trim(), i = x && x.length <= ate ? t.lastIndexOf(x, ate - x.length) : -1; if (i < 0) return [-1, -1]; ate = i; return [i, i + x.length] }).reverse()
  const perdida = lugares.map(([a]) => a < 0), tira = (cortes: Corte2712[]): boolean => { if (cortes.length) ({ t, lugares } = tira2712(t, cortes, lugares)); return cortes.length > 0 }
  if (FALA_LIMPA_2712 !== 'off' && t.trim()) for (let volta = 0; volta < 6; volta++) {
    const titulos = tira(titulosDeCena2712(t, conta, mudou)), recados = tira(recadosDaFala2712(t, conta))
    if (!titulos && !recados) break
    mudou = true; tira([{ de: 0, ate: t.length - t.trimStart().length }].filter((c) => c.ate > 0)); t = t.trimEnd()
  }
  return mudou ? { texto: t, falas: falas.map((f, i) => (perdida[i] ? f : t.slice(...lugares[i]).trim())) } : { texto: original, falas: [...falas] }
}
/** Para o evento da rota: o que saiu deste roteiro. Nunca o texto. */
export function recadosNaFala2712(raw: string): Recados2712 {
  const conta: Recados2712 = { estilo: 0, cena: 0, som: 0 }
  semEstiloNemSom2712(cleanNarration(semRecadoNasLinhas2712((raw ?? '').toString(), conta)), conta)
  return conta
}
/** A fala que a IA escreveu cena a cena perde os mesmos recados, e a legenda acompanha. */
export function cenasSemRecado2712<T extends { voiceover: string; caption: string }>(cenas: T[], legenda: (fala: string) => string): void {
  const faladas = cenas.map((c) => c.voiceover ?? ''), limpas = semEstiloNemSom2712(faladas.map((f) => f.trim()).filter(Boolean).join(' '), undefined, faladas).falas
  cenas.forEach((c, i) => { if (limpas[i] !== faladas[i]) { c.voiceover = limpas[i]; c.caption = legenda(limpas[i]) } })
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
  return cleanNarration(semRecadoNasLinhas2712((raw ?? '').toString()), false, true, undefined, true) // KINEO-FALA-LIMPA-2712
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
  return cleanNarration(semRecadoNasLinhas2712((raw ?? '').toString()), true, true, undefined, true) // KINEO-FALA-LIMPA-2712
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
  const text = withoutMarkedBeatLabels(preserveSceneLines === true ? (raw ?? '').toString() : semRecadoNasLinhas2712((raw ?? '').toString())) // KINEO-FALA-LIMPA-2712 — a prévia mostra o texto da pessoa como ela escreveu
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
  let narration = cleanNarration(text)
  const comRecado = FALA_LIMPA_2712 === 'off' || preserveSceneLines === true ? narration : cleanNarration(withoutMarkedBeatLabels((raw ?? '').toString())) // KINEO-FALA-LIMPA-2712
  const limpo2712 = semEstiloNemSom2712(narration, undefined, segments.map((s) => s.voiceover)), limpa2712 = limpo2712.texto
  if (preserveSceneLines !== true && limpa2712 && limpa2712 !== narration) { // as partes perdem o mesmo trecho que o todo; a parte que era só recado sai com a pista dela (nenhum bloco mudo)
    const limpas = segments.map((s, i) => ({ ...s, voiceover: limpo2712.falas[i] })).filter((s, i) => s.voiceover || !segments[i].voiceover)
    if (!hasMarkers || limpas.some((s) => s.voiceover)) { narration = limpa2712; segments.splice(0, segments.length, ...limpas) }
  }

  return { hasMarkers, segments, narration, speed, ...(comRecado && comRecado !== narration ? { comRecado } : {}) }
}
