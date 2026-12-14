import { SHOT_DIRECTION } from '@/lib/cinematic/shotFidelity'
import { narrationWordCount, narrationTokens, joinNarrationTokens } from '@/lib/textLanguage' // KINEO-IDIOMAS-FORMATOS-2410
import { openai } from '@/lib/openai'
import { LANGUAGE_NAMES, type NarrationLanguage } from '@/lib/textLanguage'
import { detectVisualCategory } from '@/lib/visualAssetCategories'
import { aspectSpec } from '@/lib/aspect'
import { classicVisualNegativePrompt, isStylizedLook, visualDescriptionDirection, type VisualPromptPolicy } from '@/lib/cinematic/visualPromptPolicy'
import { NO_TEXT_OBJECT_DIRECTION } from '@/lib/cinematic/sceneStyle'

const RUNWAY_BASE = 'https://api.dev.runwayml.com/v1'
const RUNWAY_VERSION = '2024-11-06'

export interface RunwayTaskHandle {
  id: string
  promptText: string
}

export type RunwayTaskStatus = 'PENDING' | 'THROTTLED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED'

export interface RunwayTaskState {
  id: string
  status: RunwayTaskStatus
  progress: number | null
  videoUrl: string | null
  failure: string | null
}

// ─── Validation helpers ───────────────────────────────────────────────────────

// Runway model. The team's account is on Gen-4.5 — reverting to gen4_turbo
// will get the request rejected. Keep this in sync with the model the API
// key actually has access to.
const VALID_MODELS = ['gen4.5'] as const
const VALID_DURATIONS = [5, 10] as const
const VALID_RATIOS = ['720:1280', '1280:720', '960:960'] as const

type ValidModel = (typeof VALID_MODELS)[number]
type ValidDuration = (typeof VALID_DURATIONS)[number]
type ValidRatio = (typeof VALID_RATIOS)[number]

interface RunwayTextToVideoPayload {
  model: ValidModel
  promptText: string
  ratio: ValidRatio
  duration: ValidDuration
}

/**
 * Map platform name → Runway pixel-based ratio.
 * Runway does NOT accept "9:16" — must use pixel dimensions.
 * Push #021 added snake_case identifiers from the platform selector
 * ("youtube_shorts", "tiktok", "instagram_reels") alongside the legacy
 * display labels — keep both forms so future client renames don't silently
 * fall back to the default vertical ratio.
 */
export function mapPlatformToRatio(platform: string): ValidRatio {
  switch ((platform ?? '').toLowerCase().trim()) {
    case 'youtube shorts':
    case 'youtube_shorts':
    case 'tiktok':
    case 'instagram reels':
    case 'instagram_reels':
      return '720:1280'
    case 'youtube':
    case 'landscape youtube':
      return '1280:720'
    case 'square':
      return '960:960'
    default:
      return '720:1280' // safe default: vertical 9:16
  }
}

// Runway's text_to_video endpoint hard-rejects promptText over 500 chars.
// Every visual prompt that touches the provider MUST go through
// clampToProviderLimit() before the API call — this is the single source
// of truth for that limit.
export const PROVIDER_PROMPT_MAX = 500

/**
 * Hard-clamp a string to `max` chars, preferring sentence / comma / word
 * boundaries when there's a clean break in the back half of the window.
 * Whitespace is collapsed first so the count is honest. Push #041
 * centralized this here so /api/generate-video and any future caller
 * share one well-tested clamp.
 */
export function clampToProviderLimit(raw: string, max: number = PROVIDER_PROMPT_MAX): string {
  const trimmed = (raw ?? '').replace(/\s+/g, ' ').trim()
  if (!trimmed) return ''
  if (trimmed.length <= max) return trimmed
  const window = trimmed.slice(0, max)
  // Sentence boundary (anywhere in the back 40% of the window).
  const lastSentence = Math.max(
    window.lastIndexOf('. '),
    window.lastIndexOf('! '),
    window.lastIndexOf('? '),
  )
  if (lastSentence > max * 0.6) return window.slice(0, lastSentence + 1).trim()
  const lastComma = window.lastIndexOf(', ')
  if (lastComma > max * 0.6) return window.slice(0, lastComma).trim()
  const lastSpace = window.lastIndexOf(' ')
  if (lastSpace > max * 0.6) return window.slice(0, lastSpace).trim()
  return window.trim()
}

/**
 * Sanitize a raw user / AI-generated prompt for Runway.
 * Strips hashtags, platform instructions, URLs, CTAs — leaves only
 * the cinematic visual description that Runway expects.
 */
export function sanitizePromptForRunway(raw: string): string {
  const cleaned = raw
    .split('\n')
    .filter((line) => {
      const t = line.trim()
      if (!t) return false
      // Drop pure-hashtag lines
      if (t.startsWith('#')) return false
      // Drop CTA / platform-instruction lines
      if (/\b(subscribe|follow|like|comment|share|youtube|tiktok|instagram|shorts|www\.)\b/i.test(t)) return false
      // Drop lines that are mostly hashtags (3+ tags)
      if ((t.match(/#\w+/g) ?? []).length >= 3) return false
      return true
    })
    .join(' ')
    // Remove inline hashtags
    .replace(/#\w+/g, '')
    // Remove URLs
    .replace(/https?:\/\/\S+/g, '')
    // Collapse whitespace
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 500)

  return cleaned
}

/**
 * Build a strictly-typed Runway text-to-video payload and validate every field.
 * Throws a descriptive error if any field would fail Runway validation.
 *
 * `quality` controls the prompt enhancement:
 *  - 'basic': sanitized prompt only, standard settings.
 *  - 'pro':   appends a cinematic-quality enhancer so Runway leans into
 *             depth, lighting, and film-grade composition. This is the
 *             paid differentiator for the Pro tier.
 */
export type Quality = 'basic' | 'pro'

const PRO_ENHANCER =
  'cinematic film grade, 35mm motion picture lighting, shallow depth of field, ' +
  'volumetric atmosphere, ultra-detailed textures, smooth gimbal camera motion, ' +
  'high dynamic range, vertical 9:16 framing'

export function buildRunwayPayload(
  rawPrompt: string,
  platform = 'YouTube Shorts',
  durationSeconds = 10,
  quality: Quality = 'basic'
): RunwayTextToVideoPayload {
  const sanitized = sanitizePromptForRunway(rawPrompt)
  if (!sanitized) throw new Error('promptText is empty after sanitization — cannot send to Runway.')

  // For Pro, fold in the cinematic enhancer but never overflow the 500-char cap.
  // We keep ~4 chars of breathing room for the " — " separator.
  let promptText = sanitized
  if (quality === 'pro') {
    const budget = PROVIDER_PROMPT_MAX - PRO_ENHANCER.length - 4
    const base = sanitized.length > budget ? sanitized.slice(0, budget).trim() : sanitized
    promptText = `${base} — ${PRO_ENHANCER}`
  }

  // Final safety clamp — sentence-aware, hard cap at PROVIDER_PROMPT_MAX.
  promptText = clampToProviderLimit(promptText)
  console.log(`[provider_prompt] length: ${promptText.length}`)
  console.log(`[provider_prompt] preview: ${promptText.slice(0, 120)}`)

  const model: ValidModel = 'gen4.5'
  const ratio = mapPlatformToRatio(platform)

  // Runway only accepts 5 or 10 — clamp
  const duration: ValidDuration = durationSeconds <= 5 ? 5 : 10

  return { model, promptText, ratio, duration }
}

function authHeaders() {
  const key = process.env.RUNWAY_API_KEY
  if (!key) throw new Error('RUNWAY_API_KEY is not configured.')
  return {
    Authorization: `Bearer ${key}`,
    'X-Runway-Version': RUNWAY_VERSION,
    'Content-Type': 'application/json',
  }
}

/**
 * Extract the most human-readable error detail from a Runway error response.
 * Runway returns: { error, docUrl, issues: [{ path, message }] }
 */
function extractRunwayError(data: Record<string, unknown>, rawText: string, httpStatus: number): string {
  // Log full structure for server-side debugging
  console.error('[runway] full error body:', JSON.stringify(data).slice(0, 1200))

  // Try issues[] first — most specific
  if (Array.isArray(data.issues) && data.issues.length > 0) {
    const firstIssue = data.issues[0] as Record<string, unknown>
    const path = Array.isArray(firstIssue.path) ? firstIssue.path.join('.') : String(firstIssue.path ?? '')
    const message = typeof firstIssue.message === 'string' ? firstIssue.message : ''
    if (path && message) return `${path}: ${message}`
    if (message) return message
  }

  // Fall back to top-level error / message
  if (typeof data.error === 'string' && data.error) return data.error
  if (typeof data.message === 'string' && data.message) return data.message

  return rawText.slice(0, 300) || `HTTP ${httpStatus}`
}

// Push #128 — Scene carries cinematic description + explicit Pexels keywords.
// Push #132 — Scene carries per-scene voiceover + caption from the same source.
// Push #211 — Creative Director upgrade: 8-field schema with stockSearchQuery,
// negativeVisualPrompt, scenePurpose, and visualIntent.
// Push #212 — visualCategory added. Maps to lib/visualAssetCategories.ts for
// verified whitelist-based stock footage selection (no toy rockets, etc.).
export interface Scene {
  description: string          // cinematic prose for Runway image/video AI
  searchKeywords: string       // 2-4 concrete nouns for Pexels (legacy compat)
  stockSearchQuery: string     // full optimised Pexels search query (premium)
  negativeVisualPrompt: string // comma-separated list of visual elements to avoid
  scenePurpose: string         // HOOK | ESCALATION | DISCOVERY | EXPLANATION | PAYOFF | FINAL_LINE
  visualIntent: string         // documentary aesthetic directive for the visual engine
  visualCategory: string       // maps to VISUAL_CATEGORIES in visualAssetCategories.ts
  voiceover: string            // narration line TTS will speak for this scene
  caption: string              // ≤8-word on-screen caption derived from voiceover
}

// Trim a narration line down to a punchy ≤maxWords caption. Strips
// markdown asterisks, collapses whitespace, drops trailing punctuation.
// The on-screen caption format is fragment-style — no period, no quote.
export function shortCaptionFromVoiceover(text: string, maxWords = 8): string {
  const cleaned = (text ?? '')
    .replace(/[*"_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return ''
  const words = narrationTokens(cleaned) // KINEO-IDIOMAS-FORMATOS-2410
  const sliced = words.length <= maxWords ? words : words.slice(0, maxWords)
  return joinNarrationTokens(sliced).replace(/[.!?,;:。！？]+$/, '') // KINEO-IDIOMAS-FORMATOS-2410
}

// ═══ KINEO-VIGIA-PALAVRAS-POR-CENA-2026-09-11 ═══════════════════════════════
// O escritor de cenas pedia "one narration line (10-22 words)" por cena, sem
// saber a duração do filme. Medido em 14 dias de Kineo 1 externo: 60 s saía
// com ~85-120 palavras (6 cenas × ~14) e 90 s com ~100 (9 × ~13) — 37 s de
// fala para um filme de 89 s (render 59e1c0ce, 11/09 21:44 UTC). Quem
// "enchia" o filme era o escalador do /api/compose (scaleVoiceoverScript →
// 3,1 pal/s × duração), REESCREVENDO o corpo da narração com gpt-4o-mini
// DEPOIS de o footage ter sido escolhido para as frases originais. Resultado:
// 17 clipes escolhidos para 114 palavras tocando sob 279 palavras que ninguém
// planejou. O chamador que sabe a duração passa a dizer quantas palavras cada
// cena precisa; sem `wordsPerScene`, o texto do prompt é BYTE-IDÊNTICO ao de
// antes (os outros chamadores não mudam de comportamento).
export interface SceneWriterOptions {
  /** Faixa [min, max] de palavras faladas por cena. Ausente = "10-22". */
  wordsPerScene?: readonly [number, number]
  /** KINEO-IDIOMA-DO-TEXTO-2026-09-12 — língua da narração. Ausente/'en' = texto do prompt inalterado. */
  language?: NarrationLanguage
  /**
   * KINEO-KLING25-PLANOS-5S-2026-09-28 — teto de tokens e prazo do escritor. Só o Kling 2.5 manda (acima de 9 cenas: 12
   * cenas × 9 campos ≈ 150 tokens cada não cabem em 1.800 e o JSON sairia cortado). Ausentes = 1.800 tokens e 35 s.
   */
  maxTokens?: number
  timeoutMs?: number
  /** KINEO-KLING25-PLANOS-5S-2026-09-28 — segundos do plano que a fala enche (Kling 2.5: 5). Ausente = "~10-second scene", o texto de sempre. */
  sceneSeconds?: number
  /** KINEO-ESCRITOR-MONUMENTO-2026-10-13 — frase extra da regra da fala quando o pedido é um lugar real (lib/cinematic/escritorNoLugar.ts). Ausente = texto de sempre. */
  placeRule?: string // KINEO-ESCRITOR-MONUMENTO-2026-10-13
  /**
   * KINEO-ENSAIO-PISO-BLOCOS-0912 — filme em blocos: a faixa [piso, teto] de CADA cena, em ordem (o resto das palavras vai nas primeiras cenas),
   * com Σ pisos = o alvo do filme e Σ tetos = o teto. Com a mesma faixa inteira em toda cena, 45 s em 6 cenas só chegava a 120 (alvo 122).
   * Só vale quando o tamanho bate com as cenas pedidas ao modelo; ausente = texto e expansão de sempre.
   */
  wordsPerSceneList?: ReadonlyArray<readonly [number, number]>
}

export async function generateScenes(prompt: string, count = 4, visualPolicy?: VisualPromptPolicy, writerOptions?: SceneWriterOptions): Promise<Scene[]> {
  // KINEO-VEO-COBRE-A-FALA-2026-09-15 — teto 9 → 12: o Veo a 90 s pede 12 clipes desde 14/09 e este teto devolvia 9 (72 s para 90).
  const safeCount = Math.max(1, Math.min(12, Math.floor(count)))
  // A regra vive DENTRO da função de propósito: o guardião do Codex
  // (test-visual-contract) executa generateScenes isolada por nome e não
  // conhece helpers irmãos. Sem faixa, o texto é o literal antigo.
  const wps = writerOptions?.wordsPerScene
  const wpsLo = wps ? Math.max(6, Math.floor(wps[0])) : 0
  // KINEO-ENSAIO-PISO-BLOCOS-0912 — a faixa por cena do filme em blocos (só com `wordsPerScene` e só se o tamanho bate com as cenas pedidas)
  const listaDeFaixas0912 = wps && Array.isArray(writerOptions?.wordsPerSceneList) && writerOptions.wordsPerSceneList.length === Math.min(safeCount, 7) ? writerOptions.wordsPerSceneList : null
  const regraDaLista0912 = listaDeFaixas0912
    ? `. Word budget per scene, in this order: ${listaDeFaixas0912.map(([a, b], i) => `scene ${i + 1}: ${a === b ? a : `${a}-${b}`}`).join('; ')}. The whole narration must total at least ${listaDeFaixas0912.reduce((s, [a]) => s + a, 0)} and at most ${listaDeFaixas0912.reduce((s, [, b]) => s + b, 0)} words`
    : ''
  const voiceoverRule = wps
    ? `${wpsLo}-${Math.max(wpsLo, Math.ceil(wps[1]))} words — this line alone must fill its ~${typeof writerOptions?.sceneSeconds === 'number' && writerOptions.sceneSeconds > 0 ? Math.round(writerOptions.sceneSeconds) : 10}-second scene when spoken; two sentences are fine. Every event, place, clock time, date, name and number in this line must come from the idea text: never invent a character name, a time of day, a date or a statistic, and describe people exactly as the idea describes them${typeof writerOptions?.placeRule === 'string' ? writerOptions.placeRule : ''}${regraDaLista0912}` // KINEO-ESCRITOR-R2-2026-09-15 · placeRule: KINEO-ESCRITOR-MONUMENTO-2026-10-13 (ausente = texto byte a byte): ensaio do Veo inventou "Dr. Emily Carter" e "4:17 AM"
    : '10-22 words'
  // KINEO-IDIOMA-DO-TEXTO-2026-09-12 — só entra no texto quando a língua não é
  // inglês (sem opção o prompt continua byte-idêntico: golden hash do Codex).
  const languageRule = writerOptions?.language && writerOptions.language !== 'en' ? ` Write this narration line in ${LANGUAGE_NAMES[writerOptions.language]}. Every OTHER field except "caption" (description, searchKeywords, stockSearchQuery, negativeVisualPrompt, visualIntent) MUST be written in ENGLISH — the image and video models read English; never translate them into the narration language.` : '' // KINEO-VISUAL-INGLES-2610 — fundador 26/10: "precisa reconhecer todas as línguas, temos vídeos de todos os países"; o visual em inglês serve às 37 línguas (o teste 6b454f92 veio com a cena em português e a folha de personagem não achou ninguém)
  const defaultNegative = visualPolicy
    ? classicVisualNegativePrompt(visualPolicy.mode, isStylizedLook(visualPolicy.style))
    : 'cartoon, animation, clipart, toy'
  const defaultVisualIntent = visualPolicy ? visualDescriptionDirection(visualPolicy) : 'Documentary style, cinematic and grounded'
  // KINEO-CENAS-FIEIS-2610 — números não são requisito de uma ficção; a fala
  // continua com a mesma faixa/língua e usa só os dados do pedido.
  const specificityRule = visualPolicy || wps
    ? 'Use only the specific subjects, events and facts supplied by the idea. Include a number, name, date, amount or comparison only when the input supplies it; when it does not, be concrete through the requested action. Fiction stays fiction: never manufacture a historical fact or statistic.'
    : 'MUST include at least one SPECIFIC number, name, date, dollar amount, or comparison — no vague claims.'

  // Push #211 — Creative Director Engine. gpt-4o with 9-field scene schema.
  // Push #212 — Added visualCategory field for verified whitelist selection.
  const systemPrompt = `${visualPolicy
    ? 'You are a Creative Director for the approved visual format. Preserve its characters, setting and art style without unrelated filler visuals.'
    : 'You are a Creative Director for premium faceless YouTube Shorts. You plan scenes that feel like mini-documentaries — stunning real footage, no filler visuals.'}

Your job is to return a JSON array of scene objects. Each scene object must include EXACTLY these 9 fields:
1. "description" — cinematic shot description (~15-25 words), ${writerOptions?.wordsPerScene ? SHOT_DIRECTION : 'visual + specific + subject + setting + lighting + camera motion + mood.'} ${visualPolicy ? aspectSpec(visualPolicy.aspect).promptFraming : '9:16 vertical framing'}.
2. "searchKeywords" — 2-4 concrete nouns for Pexels stock search (legacy compat). NEVER abstract words.
3. "stockSearchQuery" — optimized Pexels search phrase (5-10 words). PREPEND a shot type to every query: "aerial drone", "close-up macro", "wide establishing", "medium shot", "low angle", or "POV". Vary across scenes. Example: "aerial drone Falcon 9 rocket launch night", "close-up macro gold coins pile", "wide establishing Great Pyramid Giza desert". The shot type narrows the search to the right camera angle AND signals visual variety to the viewer.
4. "negativeVisualPrompt" — comma-separated list of visual elements NOT to show for this topic. Be specific.
5. "scenePurpose" — exactly one of: HOOK | ESCALATION | DISCOVERY | EXPLANATION | PAYOFF | FINAL_LINE
6. "visualIntent" — ${visualPolicy ? 'approved visual style' : 'documentary aesthetic'} directive in 1 sentence. How should the shot FEEL?
7. "visualCategory" — pick the SINGLE best matching category from this list:
   rocket_launch, booster_landing, mission_control, earth_orbit, spacecraft,
   pyramids, ancient_egypt, deep_ocean, underwater_science, underground_city,
   ancient_engineering, ancient_city, desert_ruins, dna_lab, mystery_document,
   library_archive, forensic_case,
   billionaire_wealth, money_finance,
   psychology_mindset, technology_ai, historical_war, nature_geography,
   health_body, crime_mystery, animal_wildlife,
   general_science, general_documentary
   Pick the most specific category that matches the scene content.
8. "voiceover" — one narration line (${voiceoverRule}). ${specificityRule} Exact TTS text. No filler like "imagine…", "what if…", or "most people don't know…".${languageRule}
9. "caption" — ≤8-word on-screen caption paraphrasing the voiceover. Punchy fragment. No period.

You always respond with a valid JSON array ONLY — no markdown, no code fences, no commentary.`

  // KINEO-ESCRITOR-R2-2026-09-15 — ensaios de 15/09: pedidas 7 e 9 cenas, o gpt-4o devolveu 6 (uma por propósito) e o
  // resto nascia de divisão. Com 7+ cenas o pedido diz que os propósitos se repetem e que menos é falha. (Só entra
  // no texto acima de 6 — os chamadores legados e seus golden hashes seguem byte-idênticos.)
  // KINEO-CENAS-DISTINTAS-2026-09-15 — filme Veo cf8cbce5 (9 clipes): obrigado a devolver 9 cenas, o gpt-4o INVENTOU visuais
  // fora da história para as sobras ("paperback novel at a bustling café", "hands typing on a laptop"). Uma história curta
  // tem ~6-7 momentos: no caminho clássico da casa (com faixa) o modelo planeja no máximo 7 cenas DISTINTAS e os clipes
  // restantes nascem da divisão abaixo — o mesmo momento com outro enquadramento, nunca um assunto inventado.
  const pedidas = wps ? Math.min(safeCount, 7) : safeCount
  const contagemRule = pedidas >= 7 ? `\nYou MUST return exactly ${pedidas} scene objects. With this many scenes the purposes ESCALATION, DISCOVERY and EXPLANATION are each used several times; returning fewer than ${pedidas} objects is a failure.\n` : ''
  const userPrompt = `Plan ${pedidas} scenes for this YouTube Short idea:
${contagemRule}
"${prompt}"

TOPIC FIDELITY — the most important rule (read first):
- Every single scene must be specifically and literally about "${prompt}". Do NOT drift to a broader category, a different but related subject, or generic stock filler.
- Each scene's "voiceover" must state a concrete, verifiable fact about THIS exact topic — not about the genre in general.
- Each scene's "stockSearchQuery" MUST be derived from the LITERAL CONTENT of THAT SCENE'S OWN voiceover line. Read the voiceover sentence, identify the most visual noun phrase or action in it, and build the stockSearchQuery from those exact words. The footage shown on screen must match what is BEING SAID at that moment — not just the general topic.
  - voiceover "He crossed the Sahara with 60,000 soldiers" → stockSearchQuery "sahara desert caravan camel crossing" ✓ (NOT "ancient african king")
  - voiceover "K2 has a 29% fatality rate" → stockSearchQuery "k2 mountain summit steep dangerous" ✓ (NOT just "mountain climbing")
  - voiceover "The stock market lost 89% in 3 years" → stockSearchQuery "stock market crash graph falling 1929" ✓ (NOT "wall street general")
  - voiceover "Bezos earns $4,000 every second" → stockSearchQuery "dollar bills cash stacks wealth" ✓ (NOT "amazon logo")
- The examples below are FORMAT references only. Copy their structure and specificity, never their subject — unless the user's topic actually is rockets, pyramids, etc.

TOPIC-SPECIFIC VISUAL RULES — read carefully before writing stockSearchQuery, negativeVisualPrompt, and visualCategory:

ROCKETS / SPACE / ELON MUSK / SPACEX / NASA / STARSHIP / FALCON 9:
  stockSearchQuery MUST use real rocket/space nouns: "Falcon 9 rocket launch fire night", "rocket launchpad smoke", "rocket booster landing ocean", "Earth from space orbit", "rocket engine exhaust"
  negativeVisualPrompt MUST include: "toy rocket, cartoon rocket, model rocket, music studio, random office, lifestyle people, animation, children playground"
  visualCategory: use rocket_launch (for launch scenes), booster_landing (landing), mission_control (control room), earth_orbit (space view), spacecraft (orbiting vehicle)

ANCIENT HISTORY / PYRAMIDS / CIVILIZATIONS / ARCHAEOLOGY:
  stockSearchQuery: "Great Pyramid Giza aerial desert", "ancient Egypt hieroglyphics temple wall", "Roman Colosseum ancient ruins stone"
  negativeVisualPrompt: "modern buildings, CGI reconstruction, cartoon, animation, actors in costume"
  visualCategory: pyramids, ancient_egypt, ancient_city, ancient_engineering, desert_ruins

DEEP OCEAN / MARINE BIOLOGY / UNDERWATER:
  stockSearchQuery: "deep ocean submarine lights dark", "bioluminescent jellyfish dark water", "ocean floor dark footage"
  negativeVisualPrompt: "swimming pool, aquarium tank glass, snorkeling holiday, cartoon fish, animation, beach holiday"
  visualCategory: deep_ocean, underwater_science

MONEY / FINANCE / WEALTH / BITCOIN / INVESTING / STOCK MARKET:
  stockSearchQuery: "dollar bills cash hands counting close", "gold coins pile wealth", "stock market graph chart laptop", "wall street trading floor monitors", "bitcoin cryptocurrency coin gold shiny"
  negativeVisualPrompt: "cartoon money, clipart, piggy bank toy, abstract digital rain, green matrix code, portrait, headshot, smiling businessman, generic office handshake"
  visualCategory: money_finance

BILLIONAIRES / ENTREPRENEURS (Elon Musk, Jeff Bezos, Mark Zuckerberg, Warren Buffett, etc.):
  stockSearchQuery: AVOID portrait/face queries. Use cinematic location/object queries: "wall street trading floor screens", "gold bars vault bank luxury", "luxury penthouse interior city view night", "sports car driving city night", "private jet interior cabin luxury", "dollar bills cash stacks money close", "skyscraper aerial city skyline night"
  negativeVisualPrompt: "cartoon character, clipart, portrait, headshot, selfie, smiling man, businessman portrait, face close-up, beard man, generic office handshake, team meeting"
  visualCategory: billionaire_wealth
  NOTE: voiceover MUST name the specific person and cite a real dollar amount, year, or fact

COUNTRIES / PLACES / GEOGRAPHY / MOUNTAINS / CITIES:
  stockSearchQuery: use the EXACT place name: "Mount Everest Himalaya snow summit aerial", "Amazon river jungle aerial drone", "Tokyo city skyline night neon", "Dubai skyscraper aerial desert"
  negativeVisualPrompt: "cartoon map, animation, tourist selfie, generic city skyline, fake aerial render"
  visualCategory: general_documentary or desert_ruins (for historical sites)
  NOTE: each scene should show a DIFFERENT visual aspect of the place (aerial, street level, landmark, nature)

MYSTERIES / CONSPIRACIES / PARANORMAL / DISAPPEARANCES / UNSOLVED CASES:
  stockSearchQuery: "dark forest night fog", "abandoned building interior dark", "old newspaper archive", "classified document paper", "detective crime scene tape"
  negativeVisualPrompt: "cartoon alien, UFO clipart, cheap horror movie, animation, comedy sketch, daylight happy scene"
  visualCategory: mystery_document or library_archive or general_documentary

HISTORICAL EVENTS / WARS / EMPIRES / ANCIENT CIVILIZATIONS:
  stockSearchQuery: use specific historical nouns: "World War 2 vintage footage", "Roman Colosseum ruins stone", "medieval castle stone wall", "ancient manuscript parchment close-up"
  negativeVisualPrompt: "modern cartoon, CGI reconstruction, video game graphics, actors in bad costumes"
  visualCategory: ancient_city or ancient_engineering or library_archive or general_documentary

TECH / AI / SILICON VALLEY / COMPUTERS / ALGORITHMS:
  stockSearchQuery: "computer chip circuit board macro", "data center server racks dark glow", "code terminal dark screen", "neural network visualization digital"
  negativeVisualPrompt: "clipart robot, cartoon AI, generic office, people smiling at laptop, stock handshake, animation"
  visualCategory: technology_ai

PSYCHOLOGY / MINDSET / BEHAVIOR / HABITS / BRAIN SCIENCE:
  stockSearchQuery: "human brain neuron dark close", "mind silhouette shadow dramatic", "psychology experiment laboratory"
  negativeVisualPrompt: "portrait, headshot, smiling person, generic office, cartoon brain, clipart"
  visualCategory: psychology_mindset
  NOTE: voiceover MUST cite a specific study, percentage, or named psychological effect

HISTORICAL WARS / BATTLES / MILITARY SECRETS / WEAPONS:
  stockSearchQuery: "vintage war archive footage historical", "war memorial monument stone", "old military equipment museum"
  negativeVisualPrompt: "video game, cartoon, CGI, actors in bad costume, modern soldier movie"
  visualCategory: historical_war

GEOGRAPHY / MOUNTAINS / NATURE / LANDSCAPES:
  stockSearchQuery: use EXACT place name — "Mount Everest summit aerial drone", "Amazon jungle aerial", "volcano eruption lava night"
  negativeVisualPrompt: "tourist selfie, cartoon map, animation, holiday-people"
  visualCategory: nature_geography

ANIMALS / WILDLIFE / NATURE DOCUMENTARY:
  stockSearchQuery: use specific animal + behavior — "lion hunting savanna cinematic", "eagle flying aerial slow motion", "shark deep ocean dark"
  negativeVisualPrompt: "cartoon, animation, zoo-enclosure glass, pet playing, kids"
  visualCategory: animal_wildlife

HEALTH / HUMAN BODY / BIOLOGY / MEDICINE:
  stockSearchQuery: "human body anatomy organ dark", "medical brain scan x-ray", "microscope bacteria cell dark"
  negativeVisualPrompt: "smiling nurse commercial, cartoon body, clipart, happy doctor"
  visualCategory: health_body

TRUE CRIME / MYSTERIES / CONSPIRACIES / DARK HISTORY:
  stockSearchQuery: "crime scene tape dark night", "detective folder documents dark", "dark forest fog abandoned"
  negativeVisualPrompt: "cartoon alien, comedy, bright happy scene, UFO clipart, kids show"
  visualCategory: crime_mystery

SCENE PURPOSE FLOW for ${pedidas} scenes: Start with HOOK (scene 1), build through ESCALATION and DISCOVERY, use EXPLANATION for core facts, PAYOFF for the climax, FINAL_LINE for the mic-drop ending.

SHOT TYPE VARIETY RULE: Across all ${pedidas} scenes, use a DIFFERENT shot type prefix in each stockSearchQuery. Never use the same shot type twice in a row. The ideal sequence mixes scale (aerial → close-up → wide → medium → POV) to create the cinematic variety viewers expect from professional Shorts.

Return ONLY a valid JSON array of exactly ${pedidas} objects with all 9 fields.

Example PERFECT scene (rockets topic):
{
  "description": "Falcon 9 rocket ascending through dark night sky, twin engine plumes blazing white-orange, slow-motion vertical climb above launch pad",
  "searchKeywords": "rocket launch fire night",
  "stockSearchQuery": "Falcon 9 rocket launch fire night slow motion",
  "negativeVisualPrompt": "toy rocket, cartoon rocket, music studio, random office, animation",
  "scenePurpose": "HOOK",
  "visualIntent": "IMAX-scale awe — viewer feels raw thrust power in the first 3 seconds",
  "visualCategory": "rocket_launch",
  "voiceover": "SpaceX's Falcon 9 generates more thrust than 18 Boeing 747 engines at full power.",
  "caption": "More thrust than 18 jumbo jets"
}

Example PERFECT scene (pyramids topic):
{
  "description": "Aerial drone shot pulling back from Great Pyramid apex, revealing full Giza plateau at golden hour, warm desert haze, cinematic wide",
  "searchKeywords": "pyramid egypt desert aerial",
  "stockSearchQuery": "Great Pyramid Giza aerial desert golden hour drone",
  "negativeVisualPrompt": "modern buildings, CGI reconstruction, cartoon, actors in costume",
  "scenePurpose": "DISCOVERY",
  "visualIntent": "Planetary-scale perspective — ancient stone structure dwarfs everything, triggering awe",
  "visualCategory": "pyramids",
  "voiceover": "The Great Pyramid was the tallest structure on Earth for 3,800 years — until a cathedral surpassed it in 1311.",
  "caption": "Tallest building for 3,800 years"
}`

  // Cinematic caller only. The stock/real-footage examples above deliberately
  // remain byte-identical for Fast and legacy callers without visualPolicy.
  // Reusing them for anime/story supplied mutually exclusive visual commands.
  const cinematicUserPrompt = visualPolicy ? `Plan ${safeCount} scenes for this idea:

"${prompt}"

APPROVED VISUAL CONTRACT:
${visualDescriptionDirection(visualPolicy)}
- Every description must depict its own narration's literal subject, action, place and era. Preserve the requested characters and context, not a generic stock landscape.
- Keep the same approved art style and character design throughout. Do not add visual prohibitions against the requested people or animation.
- negativeVisualPrompt excludes only elements incompatible with this approved scene. No blanket people/face prohibition for character or presenter scenes, and no cartoon/anime prohibition for an animated request.
- Scene 1 is the HOOK: show its subject/event clearly in the first frame, without an unrelated establishing shot or slow fade. Do not invent a new event just to make an opening dramatic.
- Build each stockSearchQuery from that scene's concrete visual nouns, not from a broader topic.
- ${NO_TEXT_OBJECT_DIRECTION}
- Follow HOOK, ESCALATION, DISCOVERY, EXPLANATION, PAYOFF and FINAL_LINE as appropriate. Vary camera distance and motion across scenes, while preserving subject continuity.
- ${safeCount <= 3 ? 'SHORT STORY: use the existing scenes for opening action, its development, and the input\'s ending. The last scene must show the stated resolution or final state, never a generic teaser or extra CTA. Do not spend the first scene just introducing or posing the cast.' : 'CONNECTED STORY: keep the input\'s events in order and reserve the last scene for its stated ending and final state, never a generic teaser or extra CTA.'} If the source leaves a mystery unresolved, preserve that uncertainty instead of inventing a solution. Do not add scenes or lengthen the film to fit more events.
- Return ONLY a valid JSON array of exactly ${safeCount} objects with all 9 fields from the system schema.` : ''

  const completion = await openai.chat.completions.create(
    {
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: visualPolicy ? cinematicUserPrompt : userPrompt },
      ],
      temperature: 0.4,
      max_tokens: typeof writerOptions?.maxTokens === 'number' && writerOptions.maxTokens > 0 ? Math.round(writerOptions.maxTokens) : 1800, // KINEO-KLING25-PLANOS-5S-2026-09-28
    },
    { timeout: typeof writerOptions?.timeoutMs === 'number' && writerOptions.timeoutMs > 0 ? writerOptions.timeoutMs : 35000 }
  )

  const raw = completion.choices[0]?.message?.content?.trim() ?? ''
  if (!raw) throw new Error('OpenAI returned no scenes.')

  let cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim()
  const m = cleaned.match(/\[[\s\S]*\]/)
  if (m) cleaned = m[0]

  let parsed: unknown
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    throw new Error('Failed to parse scenes JSON from OpenAI.')
  }

  if (!Array.isArray(parsed)) throw new Error('Scenes response was not an array.')

  const scenes: Scene[] = parsed
    .map((item: unknown): Scene | null => {
      if (typeof item === 'string') {
        // Legacy fallback: plain string → use as description with safe defaults
        const description = item.trim()
        const voiceover = description
        const autoCategory = detectVisualCategory(prompt, voiceover) ?? 'general_documentary'
        return {
          description,
          searchKeywords: prompt.slice(0, 40),
          stockSearchQuery: prompt.slice(0, 60),
          negativeVisualPrompt: defaultNegative,
          scenePurpose: 'EXPLANATION',
          visualIntent: defaultVisualIntent,
          visualCategory: autoCategory,
          voiceover,
          caption: shortCaptionFromVoiceover(voiceover),
        }
      }
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>
        const description = (typeof obj.description === 'string' ? obj.description : '').trim()
        const searchKeywords = (typeof obj.searchKeywords === 'string' ? obj.searchKeywords : '').trim()
        const stockSearchQuery = (typeof obj.stockSearchQuery === 'string' ? obj.stockSearchQuery : '').trim()
        const negativeVisualPrompt = (typeof obj.negativeVisualPrompt === 'string' ? obj.negativeVisualPrompt : '').trim()
        const scenePurpose = (typeof obj.scenePurpose === 'string' ? obj.scenePurpose : '').trim()
        const visualIntent = (typeof obj.visualIntent === 'string' ? obj.visualIntent : '').trim()
        const rawVisualCategory = (typeof obj.visualCategory === 'string' ? obj.visualCategory : '').trim()
        const rawVoiceover = (typeof obj.voiceover === 'string' ? obj.voiceover : '').trim()
        const rawCaption = (typeof obj.caption === 'string' ? obj.caption : '').trim()
        if (description) {
          const voiceover = rawVoiceover || description
          const caption = shortCaptionFromVoiceover(rawCaption || voiceover)
          const sqFinal = stockSearchQuery || searchKeywords || prompt.slice(0, 60)
          // Prefer GPT-assigned visualCategory; fall back to auto-detection from content
          const visualCategory =
            rawVisualCategory ||
            detectVisualCategory(sqFinal, voiceover) ||
            'general_documentary'
          console.log(`[scene] purpose=${scenePurpose || 'EXPLANATION'} category=${visualCategory} query="${sqFinal.slice(0, 60)}"`)
          return {
            description,
            searchKeywords: searchKeywords || prompt.slice(0, 40),
            stockSearchQuery: sqFinal,
            negativeVisualPrompt: visualPolicy ? defaultNegative : negativeVisualPrompt || defaultNegative,
            scenePurpose: scenePurpose || 'EXPLANATION',
            visualIntent: visualIntent || defaultVisualIntent,
            visualCategory,
            voiceover,
            caption,
          }
        }
      }
      return null
    })
    .filter((s): s is Scene => s !== null)
    .slice(0, safeCount)

  // ═══ KINEO-SEM-ENCHIMENTO-2026-09-15 — a cena que falta NUNCA vira "Here is something
  // most people do not know about <o pedido inteiro>" ═══
  // Ensaios de $0 de 15/09 (Seedance faroleiro e Kling 2.5 trem, modo ideia): o modelo
  // devolveu 6 cenas para 7 e a 7ª recebia este enchimento com o PEDIDO INTEIRO (206
  // palavras, +70 % de fala): o compose reescreveria a narração e repetiria cena — o
  // caminho clássico (Seedance 1.5, Kling 2.5, Veo) não filtra o FILLER_LINE_RE como o
  // hollywood. Agora a cena que falta nasce de uma DIVISÃO da cena mais longa em
  // fronteira de frase (as mesmas palavras, na mesma ordem, sem inventar texto); só
  // quando nenhuma cena tem duas frases, a cena mais longa é dividida numa vírgula/ponto e
  // vírgula/travessão (≥ 12 palavras; a TTS já pausa ali); só sem isso entra um enchimento
  // CURTO, com no máximo 12 palavras de tema e sem a instrução ("Create a 60-second…").
  // Nenhuma chamada nova. (Ensaio do Kling 2.5 às 22:50: 6 cenas de UMA frase para 7 — a
  // 7ª saía "Here is something most people do not know about A night train…" numa ficção.)
  const temaCurto = (() => {
    const semInstrucao = prompt
      .replace(/^\s*(create|make|write|produce|generate)\b[^.\n]*[.\n]\s*/i, '')
      .replace(/^\s*(story|facts to cover[^:\n]*|topic)\s*:\s*/i, '')
      .trim()
    const primeira = (semInstrucao || prompt).split(/(?<=[.!?])\s+|\n+/)[0] ?? prompt
    return primeira.replace(/[.!?…]+$/, '').split(/\s+/).filter(Boolean).slice(0, 12).join(' ')
  })()
  // KINEO-ESCRITOR-R2-2026-09-15 — ensaio do Veo: "The geologist, Dr. Emily Carter, watched…" virou duas cenas ("The
  // geologist, Dr." com 3 palavras). Abreviação, inicial, a.m./p.m. e decimal não são fim de frase.
  const ABREV_RE = /(?:^|\s)(?:Dr|Mr|Mrs|Ms|St|No|vs|Jr|Sr|Prof|Gen|Col|Lt|Capt|Mt|Ft|Inc|Ltd|Sra|Dra)\.$/i
  const INICIAL_RE = /(?:^|\s)[A-Z]\.$/
  const AMPM_RE = /\b[ap]\.m\.$/i
  const frasesDe = (t: string) => {
    const brutas = (t.match(/[^.!?…]+[.!?…]+["”']?|[^.!?…]+$/g) ?? []).map((s) => s.trim()).filter(Boolean)
    const out: string[] = []
    for (const f of brutas) {
      const ant = out[out.length - 1]
      if (ant && (ABREV_RE.test(ant) || INICIAL_RE.test(ant) || AMPM_RE.test(ant) || (/\d\.$/.test(ant) && /^\d/.test(f)))) out[out.length - 1] = `${ant} ${f}`
      else out.push(f)
    }
    return out
  }
  // A metade nova mostra o MESMO assunto com outro enquadramento: duas cenas idênticas viram dois clipes pagos iguais
  // (a "repetição artificial" que o fundador mandou caçar no Veo). A consulta de banco troca só o prefixo de plano.
  const SEM_PLANO_RE = /^(?:(?:extreme |tight )?close-up(?: macro)?|wide(?: establishing)?(?: shot)?|medium(?: shot)?|low[- ]angle(?: shot)?|high[- ]angle(?: shot)?|aerial(?: drone)?(?: shot)?|drone shot|pov|tracking shot|handheld shot|slow[- ]motion shot|macro shot)\s*(?:of\s+|shot of\s+|:\s*)?/i
  const outroPlano = (d: string) => { const t = d.trim(); const semPlano = t.replace(SEM_PLANO_RE, ''); return /^(?:extreme |tight )?close-up/i.test(t) ? `Wide establishing shot of the same moment: ${semPlano}` : `Close-up detail of the same moment: ${semPlano}` }
  const outraConsulta = (q: string) => { const semPrefixo = q.replace(/^(?:aerial drone|close-up macro|wide establishing|medium shot|low angle|POV)\s+/i, ''); return /^close-up/i.test(q.trim()) ? `wide establishing ${semPrefixo}` : `close-up macro ${semPrefixo}` }
  let guardaDivisao = 40
  while (scenes.length < safeCount && guardaDivisao-- > 0) {
    let alvo = -1
    let maior = 0
    scenes.forEach((s, i) => {
      const fala = s.voiceover ?? ''
      const w = narrationWordCount(fala)
      if (frasesDe(fala).length >= 2 && w > maior) { maior = w; alvo = i }
    })
    if (alvo >= 0) {
      const frases = frasesDe(scenes[alvo].voiceover ?? '')
      const corte = Math.ceil(frases.length / 2)
      const cabeca = frases.slice(0, corte).join(' ')
      const cauda = frases.slice(corte).join(' ')
      const base = scenes[alvo]
      scenes[alvo] = { ...base, voiceover: cabeca, caption: shortCaptionFromVoiceover(cabeca) }
      scenes.splice(alvo + 1, 0, { ...base, description: outroPlano(base.description), stockSearchQuery: outraConsulta(base.stockSearchQuery), voiceover: cauda, caption: shortCaptionFromVoiceover(cauda), scenePurpose: 'EXPLANATION' })
      continue
    }
    // segunda opção: a cena mais longa (≥ 12 palavras) dividida na vírgula mais próxima do meio
    let alvoV = -1
    let maiorV = 0
    scenes.forEach((s, i) => {
      const fala = s.voiceover ?? ''
      const w = narrationWordCount(fala)
      if (w >= 12 && /[,;—–]\s/.test(fala) && !/^Here is something most people do not know about/i.test(fala) && w > maiorV) { maiorV = w; alvoV = i } // o enchimento curto nunca é dividido
    })
    if (alvoV >= 0) {
      const fala = (scenes[alvoV].voiceover ?? '').trim()
      const meio = fala.length / 2
      let melhor = -1
      const re = /[,;—–]\s/g
      let m: RegExpExecArray | null
      while ((m = re.exec(fala)) !== null) { if (melhor < 0 || Math.abs(m.index - meio) < Math.abs(melhor - meio)) melhor = m.index }
      if (melhor > 0) {
        const cabeca = fala.slice(0, melhor).trim().replace(/[,;—–]$/, '') + '.'
        const cauda = fala.slice(melhor + 1).trim()
        const caudaFinal = cauda.charAt(0).toUpperCase() + cauda.slice(1)
        const base = scenes[alvoV]
        scenes[alvoV] = { ...base, voiceover: cabeca, caption: shortCaptionFromVoiceover(cabeca) }
        scenes.splice(alvoV + 1, 0, { ...base, description: outroPlano(base.description), stockSearchQuery: outraConsulta(base.stockSearchQuery), voiceover: caudaFinal, caption: shortCaptionFromVoiceover(caudaFinal), scenePurpose: 'EXPLANATION' })
        continue
      }
    }    const description = visualPolicy
      ? `${aspectSpec(visualPolicy.aspect).promptFraming}, ${visualPolicy.style.lookPhrase}, shot of the described subject: ${temaCurto}`
      : `Cinematic vertical 9:16 shot inspired by: ${temaCurto}`
    const voiceover = `Here is something most people do not know about ${temaCurto}.`
    const autoCategory = detectVisualCategory(temaCurto, voiceover) ?? 'general_documentary'
    scenes.push({
      description,
      searchKeywords: temaCurto.slice(0, 40),
      stockSearchQuery: temaCurto.slice(0, 60),
      negativeVisualPrompt: defaultNegative,
      scenePurpose: 'EXPLANATION',
      visualIntent: defaultVisualIntent,
      visualCategory: autoCategory,
      voiceover,
      caption: shortCaptionFromVoiceover(voiceover),
    })
  }
  // ═══ KINEO-ESCRITOR-ENTREGA-A-FAIXA-2026-09-12 — o pente fino de $0 pediu
  // 27-35 palavras por cena e o gpt-4o entregou 15-20 (105 palavras para 60 s
  // = 34 s de fala): o modelo lê a faixa como sugestão. Abaixo de 85% do piso,
  // uma segunda passada reescreve SÓ as cenas curtas para o tamanho pedido,
  // mantendo fatos, nomes e língua. Fail-open. Sem `wordsPerScene`, nada muda.
  if (wps) {
    try {
      return await expandShortVoiceovers(scenes, wpsLo, Math.max(wpsLo, Math.ceil(wps[1])), writerOptions?.language, listaDeFaixas0912 && scenes.length === listaDeFaixas0912.length ? listaDeFaixas0912.map(([a]) => a) : undefined) // KINEO-ENSAIO-PISO-BLOCOS-0912 — o piso de cada cena da lista
    } catch (e) {
      console.warn('[scene] voiceover expansion skipped:', e instanceof Error ? e.message : String(e))
    }
  }
  return scenes
}

/** Reescreve as falas abaixo de `lo` palavras para a faixa [lo, hi]; devolve as cenas como vieram se a soma já cobre 85% do piso ou se a resposta não bate. */
export async function expandShortVoiceovers(scenes: Scene[], lo: number, hi: number, language?: NarrationLanguage, pisos?: ReadonlyArray<number>): Promise<Scene[]> {
  const wordsOf = (t: string) => narrationWordCount(t ?? '')
  const total0 = scenes.reduce((a, s) => a + wordsOf(s.voiceover), 0)
  // KINEO-ENSAIO-PISO-BLOCOS-0912 — com o piso de cada cena (filme em blocos), a soma a alcançar é Σ pisos e cada cena curta é a que fica
  // abaixo do PRÓPRIO piso; o pedido de reescrita mira o maior piso. Sem `pisos`, tudo como antes (texto byte a byte).
  const pisos0912 = Array.isArray(pisos) && pisos.length === scenes.length && pisos.every((p) => Number.isFinite(p) && p > 0) ? pisos : null
  const pisoDe = (i: number) => (pisos0912 ? Math.max(lo, pisos0912[i]) : lo)
  const somaAlvo = pisos0912 ? pisos0912.reduce((a, _p, i) => a + pisoDe(i), 0) : scenes.length * lo
  const loTexto = pisos0912 ? Math.max(lo, ...pisos0912.map((_p, i) => pisoDe(i))) : lo
  // KINEO-ANALISE-MOTORES-2026-09-13 — o piso era 85% de (cenas × lo) e o Seedance
  // em modo IA parou em 147 palavras para 60 s (47 s de fala; a faixa pedia
  // 161-210): 147 ≥ 137 e a 2ª passada nunca rodava. "Ficar ABAIXO é defeito"
  // (fundador 02/09): a passada roda sempre que a soma não chega ao piso cheio.
  if (scenes.length === 0 || total0 >= somaAlvo) return scenes
  const langName = LANGUAGE_NAMES[language ?? 'en']
  const mid = Math.round((loTexto + hi) / 2)
  const out = scenes.map((s) => ({ ...s }))
  let replaced = 0
  // Até 2 rodadas: o gpt-4o-mini também lê a faixa como sugestão (pente fino
  // de 12/09: pediu 23-30 e devolveu 19-24). A 2ª rodada só recebe o que
  // ainda ficou curto; cada rodada só substitui se a fala CRESCEU.
  for (let round = 0; round < 2; round++) {
    const short = out.map((s, i) => ({ i, words: wordsOf(s.voiceover) })).filter((x) => x.words < pisoDe(x.i))
    if (short.length === 0) break
    const completion = await openai.chat.completions.create(
      {
        model: 'gpt-4o-mini',
        messages: [
          // KINEO-ESCRITOR-R2-2026-09-15 — ensaio do Veo: "0 rewrites, 90 → 90" com 9 linhas curtas; a resposta vinha como
          // array de strings e qualquer fusão/omissão do modelo mudava o tamanho e descartava TUDO em silêncio. Agora cada
          // linha vai e volta com o seu índice, a faixa pedida tem folga (piso+5) e o motivo de não aplicar fica no log.
          { role: 'system', content: `You expand narration lines of a short documentary video. Rewrite each line so it has AT LEAST ${loTexto} and at most ${Math.max(hi, loTexto + 5)} words when spoken aloud — aim for ${Math.max(mid, loTexto + 2)} words; count the words before answering. Write in ${langName}. Keep every fact, name, number and the exact meaning; add concrete, specific detail — never filler like "imagine", "what if" or "most people don't know"; never invent names, dates, times or statistics. Return ONLY a JSON array of objects {"i": <the same i you received>, "text": "<the rewritten line>"}, one object per input object, in the same order.` },
          { role: 'user', content: JSON.stringify(short.map((x) => ({ i: x.i, text: out[x.i].voiceover }))) },
        ],
        temperature: 0.4,
        max_tokens: 1400,
      },
      { timeout: 25000 },
    )
    const raw = completion.choices[0]?.message?.content?.trim() ?? ''
    const m = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').match(/\[[\s\S]*\]/)
    if (!m) { console.warn(`[scene] voiceover expansion: round ${round + 1} answered without a JSON array (${raw.slice(0, 80)})`); break }
    let arr: unknown
    try { arr = JSON.parse(m[0]) } catch { console.warn(`[scene] voiceover expansion: round ${round + 1} answered invalid JSON`); break }
    if (!Array.isArray(arr)) break
    // resposta indexada ({i, text}); um array de strings do mesmo tamanho ainda é aceito (compatibilidade)
    const porIndice = new Map<number, string>()
    arr.forEach((item, k) => {
      if (item && typeof item === 'object' && typeof (item as { text?: unknown }).text === 'string') {
        const i = Number((item as { i?: unknown }).i)
        if (Number.isInteger(i)) porIndice.set(i, ((item as { text: string }).text).trim())
      } else if (typeof item === 'string' && arr.length === short.length) porIndice.set(short[k].i, item.trim())
    })
    let aplicadas = 0
    short.forEach((x) => {
      const v = porIndice.get(x.i) ?? ''
      if (v && wordsOf(v) > x.words) { out[x.i].voiceover = v; out[x.i].caption = shortCaptionFromVoiceover(v); replaced++; aplicadas++ }
    })
    if (aplicadas === 0) console.warn(`[scene] voiceover expansion: round ${round + 1} returned ${porIndice.size} line(s) for ${short.length}, none longer than the original`)
  }
  const total1 = out.reduce((a, s) => a + wordsOf(s.voiceover), 0)
  console.log(`[scene] voiceover expansion: ${replaced} rewrites, ${total0} → ${total1} words (range ${lo}-${hi} per scene)`)
  return out
}

/**
 * Start a Runway text-to-video task.
 * @param rawPromptText  Raw scene description (will be sanitized before sending).
 * @param platform       Platform name for ratio mapping (default: "YouTube Shorts").
 * @param durationSeconds  Desired duration — only 5 or 10 will be sent to Runway.
 * @param quality        'basic' (default) or 'pro' (appends cinematic enhancer).
 */
export async function startRunwayTask(
  rawPromptText: string,
  platform = 'YouTube Shorts',
  durationSeconds = 10,
  quality: Quality = 'basic'
): Promise<RunwayTaskHandle> {
  // Build and validate payload BEFORE calling Runway (no credits charged yet)
  const payload = buildRunwayPayload(rawPromptText, platform, durationSeconds, quality)

  const bodyStr = JSON.stringify(payload)
  console.log(`[runway] sending to /text_to_video — model=${payload.model} ratio=${payload.ratio} duration=${payload.duration} promptText="${payload.promptText.slice(0, 120)}..."`)

  let res: Response
  try {
    res = await fetch(`${RUNWAY_BASE}/text_to_video`, {
      method: 'POST',
      headers: authHeaders(),
      body: bodyStr,
    })
  } catch (fetchErr) {
    const msg = fetchErr instanceof Error ? fetchErr.message : String(fetchErr)
    console.error('[runway] network error:', msg)
    throw new Error(`Runway network error: ${msg}`)
  }

  const rawText = await res.text()
  console.log(`[runway] response status=${res.status} body=${rawText.slice(0, 600)}`)

  let data: Record<string, unknown> = {}
  try { data = JSON.parse(rawText) } catch { /* non-JSON response */ }

  if (!res.ok) {
    const detail = extractRunwayError(data, rawText, res.status)
    throw new Error(`Runway rejected the request: ${detail}`)
  }

  const id =
    (typeof data.id === 'string' ? data.id : null) ||
    (typeof data.taskId === 'string' ? data.taskId : null)

  if (!id) throw new Error(`Runway returned no task id. Response: ${rawText.slice(0, 200)}`)

  return { id, promptText: payload.promptText }
}

export async function getRunwayTask(id: string): Promise<RunwayTaskState> {
  const res = await fetch(`${RUNWAY_BASE}/tasks/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: authHeaders(),
    cache: 'no-store',
  })

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>

  if (!res.ok) {
    const detail =
      (typeof data.error === 'string' ? data.error : null) ||
      (typeof data.message === 'string' ? data.message : null) ||
      `Runway task lookup failed (${res.status})`
    throw new Error(detail)
  }

  const status = (typeof data.status === 'string' ? data.status : 'PENDING') as RunwayTaskStatus
  const progress = typeof data.progress === 'number' ? data.progress : null

  let videoUrl: string | null = null
  const output = data.output
  if (Array.isArray(output) && output.length > 0) {
    const first = output[0]
    if (typeof first === 'string') videoUrl = first
    else if (first && typeof first === 'object' && typeof (first as { url?: unknown }).url === 'string') {
      videoUrl = (first as { url: string }).url
    }
  } else if (typeof output === 'string') {
    videoUrl = output
  } else if (output && typeof output === 'object' && typeof (output as { url?: unknown }).url === 'string') {
    videoUrl = (output as { url: string }).url
  }

  const failure =
    typeof data.failure === 'string'
      ? data.failure
      : typeof (data as { failureCode?: unknown }).failureCode === 'string'
      ? ((data as { failureCode: string }).failureCode)
      : null

  return { id, status, progress, videoUrl, failure }
}

// ═══ KINEO-ENCHE-SILENCIO-2026-09-13 ═════════════════════════════════════
// Análise de $0 dos 7 motores (13/09 23:30): Kling 3, H3 e Omni em modo IA
// ("Let AI structure") saíam com 113-116 palavras para 60-64 s de cenas —
// 16 palavras por cena de 10 s — e reprovavam na régua de silêncio (10-13 s
// mudos). O Omni ainda abria com o enchimento "Here is something most people
// do not know about…". O planejador dirige bem a câmera e escreve pouco:
// cada cena curta ganha uma reescrita para o alvo de palavras dos seus
// segundos (2,3 pal/s), numa chamada só, mantendo fatos e língua.
export const FILLER_LINE_RE = /^(here is something most people do not know about|imagine|what if|most people don'?t know)/i
export interface VoiceoverTarget { text: string; targetWords: number; maxWords?: number }
/** Janela aceita: de alvo−2 até `max` (padrão alvo+1; a rota passa o teto da cena, porque os segundos seguem a fala). */
export const fitsVoiceoverTarget = (words: number, target: number, max = target + 1): boolean => words >= target - 2 && words <= max
/** Reescreve cada item para o alvo de palavras (janela alvo−2..alvo+1), em até `rounds` rodadas; devolve os textos na ordem. Fail-open: item que não melhora volta como estava. */
export async function expandVoiceoversToTargets(items: VoiceoverTarget[], language: NarrationLanguage | undefined, topic: string, rounds = 2): Promise<string[]> {
  const wordsOf = (t: string) => narrationWordCount(t ?? '')
  if (items.length === 0) return []
  const langName = LANGUAGE_NAMES[language ?? 'en']
  // 14/09 00:30 — a 1ª versão aceitava ≥80% do alvo e sem teto: o Omni voltou
  // com 27 palavras para 10 s (preflight recusa) e o Kling 3 ficou em 14/18.
  // Agora: janela [alvo−2, alvo+1]; quem fica fora vai a uma 2ª rodada.
  const out = items.map((it) => it.text)
  const maxOf = (it: VoiceoverTarget) => it.maxWords ?? it.targetWords + 1
  const pendentes = items.map((_, i) => i).filter((i) => !fitsVoiceoverTarget(wordsOf(items[i].text), items[i].targetWords, maxOf(items[i])) || FILLER_LINE_RE.test(items[i].text))
  for (let round = 0; round < rounds && pendentes.length > 0; round++) {
    const lote = pendentes.map((i) => ({ words: items[i].targetWords, line: out[i] }))
    let arr: unknown = null
    try {
      arr = await pedirReescrita(lote, langName, topic)
    } catch {
      break
    }
    if (!Array.isArray(arr) || arr.length !== lote.length) continue
    for (let k = pendentes.length - 1; k >= 0; k--) {
      const i = pendentes[k]
      const v = typeof arr[k] === 'string' ? (arr[k] as string).trim() : ''
      if (v) {
        const w = wordsOf(v)
        const melhorou = Math.abs(w - items[i].targetWords) < Math.abs(wordsOf(out[i]) - items[i].targetWords) || FILLER_LINE_RE.test(out[i])
        if (w <= maxOf(items[i]) && melhorou) out[i] = v
      }
      if (fitsVoiceoverTarget(wordsOf(out[i]), items[i].targetWords, maxOf(items[i])) && !FILLER_LINE_RE.test(out[i])) pendentes.splice(k, 1)
    }
  }
  return out
}
// ═══ KINEO-H3-PALAVRAS-2026-09-15 — continuação, não reescrita ═══════════
// H3 Lituya 41d9bb10 (15/09 04:31Z): a reescrita "com EXATAMENTE N palavras"
// rende ~85% do pedido (103 → 117 palavras em 7 cenas) e o filme morreu na
// régua de silêncio por ~21 palavras. Acrescentar ao FIM é monotônico: a linha
// já aceita fica intacta e o total só sobe. Só texto do planejador (modo IA).
export interface AppendTarget { text: string; addWords: number; maxWords: number }
/** Junta a continuação à linha: fecha a frase da base se preciso; nunca perde uma palavra da base. */
export function juntarContinuacao(base: string, continuacao: string): string {
  const b = (base ?? '').trim()
  const c = (continuacao ?? '').trim().replace(/^["“]+|["”]+$/g, '').trim()
  if (!c) return b
  return `${b}${/[.!?…]$/.test(b) ? '' : '.'} ${c}`.replace(/\s{2,}/g, ' ').trim()
}
export async function appendNarrationToTargets(items: AppendTarget[], language: NarrationLanguage | undefined, topic: string, rounds = 2): Promise<string[]> {
  const wordsOf = (t: string) => narrationWordCount(t ?? '')
  if (items.length === 0) return []
  const langName = LANGUAGE_NAMES[language ?? 'en']
  const out = items.map((it) => it.text)
  let pendentes = items.map((_, i) => i).filter((i) => items[i].addWords >= 3)
  for (let round = 0; round < rounds && pendentes.length > 0; round++) {
    // KINEO-ESCRITOR-R2-2026-09-15 — ensaio do S25: 2 cenas pedidas, "+0 palavras", sem motivo em lugar nenhum. Cada
    // linha vai e volta com o seu índice (resposta com tamanho diferente não descarta tudo) e toda recusa é logada.
    const lote = pendentes.map((i) => ({ i, add_words: Math.max(3, items[i].addWords - (wordsOf(out[i]) - wordsOf(items[i].text))), line: out[i] }))
    let arr: unknown = null
    try {
      arr = await pedirContinuacao(lote, langName, topic)
    } catch (e) {
      console.warn(`[scene] narration append: round ${round + 1} failed (${e instanceof Error ? e.message : String(e)})`)
      break
    }
    if (!Array.isArray(arr)) { console.warn(`[scene] narration append: round ${round + 1} answered without a JSON array`); continue }
    const porIndice = new Map<number, string>()
    arr.forEach((item, k) => {
      if (item && typeof item === 'object' && typeof (item as { text?: unknown }).text === 'string') {
        const i = Number((item as { i?: unknown }).i)
        if (Number.isInteger(i)) porIndice.set(i, ((item as { text: string }).text).trim())
      } else if (typeof item === 'string' && arr.length === lote.length) porIndice.set(lote[k].i, item.trim())
    })
    const proximos: number[] = []
    pendentes.forEach((i) => {
      let v = porIndice.get(i) ?? ''
      if (!v) console.warn(`[scene] narration append: line ${i} had no continuation in the answer`)
      else if (FILLER_LINE_RE.test(v)) console.warn(`[scene] narration append: line ${i} refused (filler): ${v.slice(0, 60)}`)
      else {
        // KINEO-CONTINUACAO-CABE-2026-09-15 — render S25 4207c019 (barrado a $0 pela régua): pedidas 3-5 palavras, o
        // gpt-4o-mini devolveu 13-19 ("one or two new sentences") e a linha foi recusada 2× (39 > max 26) — +0 palavras,
        // filme morto. Quando a continuação não cabe, fica só a PRIMEIRA frase dela, se couber; recusa só se nem ela cabe.
        const sobra = items[i].maxWords - wordsOf(out[i])
        if (wordsOf(v) > sobra) {
          const primeira = (v.match(/[^.!?…]+[.!?…]+/) ?? [v])[0].trim()
          if (primeira && wordsOf(primeira) <= sobra && wordsOf(primeira) < wordsOf(v)) { console.warn(`[scene] narration append: line ${i} trimmed to its first sentence (${wordsOf(v)} → ${wordsOf(primeira)} words, room ${sobra})`); v = primeira }
          else if (sobra >= 4) {
            // R13 (ensaios do Omni): nem a primeira frase cabia (8-13 palavras para 6-9 de sobra). Fica a primeira ORAÇÃO
            // que caiba (até a última vírgula/ponto e vírgula dentro da sobra), fechada com ponto; só então recusa.
            const ate = joinNarrationTokens(narrationTokens(primeira).slice(0, sobra))
            const corte = Math.max(ate.lastIndexOf(','), ate.lastIndexOf(';'))
            const oracao = corte > 0 ? ate.slice(0, corte).trim() : ''
            if (oracao && wordsOf(oracao) >= 4) { console.warn(`[scene] narration append: line ${i} trimmed to its first clause (${wordsOf(v)} → ${wordsOf(oracao)} words, room ${sobra})`); v = oracao.replace(/[,;:]+$/, '') + '.' }
          }
        }
        const candidata = juntarContinuacao(out[i], v)
        if (wordsOf(candidata) <= wordsOf(out[i])) console.warn(`[scene] narration append: line ${i} did not grow`)
        else if (wordsOf(candidata) > items[i].maxWords) console.warn(`[scene] narration append: line ${i} refused (${wordsOf(candidata)} > max ${items[i].maxWords} words)`)
        else if (!candidata.startsWith(out[i].trim().replace(/[.!?…]$/, ''))) console.warn(`[scene] narration append: line ${i} refused (rewrote the base line)`)
        else out[i] = candidata
      }
      if (wordsOf(out[i]) - wordsOf(items[i].text) < items[i].addWords - 2) proximos.push(i)
    })
    pendentes = proximos
  }
  return out
}
// KINEO-CONTINUACAO-FICCAO-2026-09-16 — ensaio 4 do Omni: numa história de ficção (cartógrafa num deserto de sal sem nome) a
// continuação "documental" trouxe "Spanning over 10,000 square kilometers, the world's largest salt flat, in Bolivia, Salar de
// Uyuni" e saltou no enredo ("The ring unlocks a hidden chamber" na cena 2). Pedido de ficção/história pede detalhe do MESMO
// momento, sem lugar real, sem número, sem pular para o que ainda vai acontecer.
export function pedidoDeFiccao(topic: string): boolean { return /\b(fiction(?:al)?|story|tale|short film|screenplay)\b/i.test(topic || '') }
const REGRA_FICCAO = 'This is FICTION: add a concrete detail of the SAME moment (what is seen, felt or happening right then); never add real-world places, statistics, trivia or historical facts; never jump ahead to events that come later in the story.'
async function pedirContinuacao(items: { i: number; add_words: number; line: string }[], langName: string, topic: string): Promise<unknown> {
  const ficcao = pedidoDeFiccao(topic)
  const completion = await openai.chat.completions.create(
    {
      model: 'gpt-4o' /* KINEO-OMNI-PLANEJADOR-4O-2026-09-15: continuação no tamanho pedido */,
      messages: [
        { role: 'system', content: `You continue narration lines for a short documentary video about: ${topic.slice(0, 300)}. For each input, write ONLY the continuation: ONE short new sentence of about the requested number of words (add_words) — never more than add_words + 3 words — in ${langName}, ${ficcao ? REGRA_FICCAO : 'adding specific, true detail (facts, numbers, places, consequences) that follows naturally after the given line.'} Do not repeat or rephrase the given line. No filler like "imagine", "what if" or "most people don't know"; no questions; no quotes; no first person; never invent names, dates, years, clock times or statistics that are not in the topic. Return ONLY a JSON array of objects {"i": <the same i you received>, "text": "<the continuation only>"}, one object per input object, in the same order.` },
        { role: 'user', content: JSON.stringify(items) },
      ],
      temperature: 0.4,
      max_tokens: 1600,
    },
    { timeout: 25000 },
  )
  const raw = completion.choices[0]?.message?.content?.trim() ?? ''
  const m = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').match(/\[[\s\S]*\]/)
  if (!m) return null
  return JSON.parse(m[0]) as unknown
}
async function pedirReescrita(items: { words: number; line: string }[], langName: string, topic: string): Promise<unknown> {
  const ficcao = pedidoDeFiccao(topic)
  const completion = await openai.chat.completions.create(
    {
      model: 'gpt-4o' /* KINEO-OMNI-PLANEJADOR-4O-2026-09-15: reescrita no tamanho pedido */,
      messages: [
        { role: 'system', content: `You write narration lines for a short documentary video about: ${topic.slice(0, 300)}. For each input line, return a rewritten line with EXACTLY the requested number of words — never more than requested, at most 2 fewer — in ${langName}, that keeps every fact, name and number of the input and ${ficcao ? REGRA_FICCAO : 'adds specific, true detail'} — never invent names, dates, years, clock times or statistics that are not in the topic. If an input line is generic filler (for example "Here is something most people do not know about…"), replace it with a specific, true opening line about the topic. Never use filler like "imagine", "what if" or "most people don't know". Count the words before answering. Return ONLY a JSON array of strings, same order and same length as the input.` },
        { role: 'user', content: JSON.stringify(items) },
      ],
      temperature: 0.4,
      max_tokens: 1600,
    },
    { timeout: 25000 },
  )
  const raw = completion.choices[0]?.message?.content?.trim() ?? ''
  const m = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').match(/\[[\s\S]*\]/)
  if (!m) return null
  return JSON.parse(m[0]) as unknown
}
