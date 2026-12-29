import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
import { looksLikeModelRefusal, registrarRecusaDoModelo } from '@/lib/modelRefusal' // KINEO-RECUSA-IA-2011 — a recusa do modelo nunca vira roteiro nem prompt de vídeo
import { writeServerEvent } from '@/lib/serverEvents' // KINEO-RECUSA-IA-2011 VOLTA 4 — o registro da guarda (model_refusal_blocked)
import { NextRequest, NextResponse } from 'next/server'
import { AI_TEXT_MODELS } from '@/lib/aiModels' // KINEO-MIGRACAO-OPENAI-F1-1410
import { createClient } from '@/lib/supabase/server'
import { openai } from '@/lib/openai'
import type { BrollScene, GlobalVisualStyle, ShotType, VisualMood } from '@/lib/broll/types'
import { buildScenePrompt } from '@/lib/broll/prompt-builder'
import { scoreRelevance } from '@/lib/broll/relevance-score'

export const maxDuration = 30

interface RegenerateSceneInput {
  sceneNumber: number
  narration: string
  niche: string
  currentPrompt: string
  globalStyle: GlobalVisualStyle
  instruction?: string
}

const VALID_MOODS: VisualMood[] = [
  'dark', 'energetic', 'luxurious', 'mysterious', 'futuristic', 'emotional', 'tense', 'epic',
]
const VALID_SHOT_TYPES: ShotType[] = [
  'close_up', 'drone', 'tracking', 'handheld', 'pov', 'wide', 'macro', 'cinematic_zoom',
]

function coerceMood(v: unknown, fallback: VisualMood): VisualMood {
  return typeof v === 'string' && VALID_MOODS.includes(v as VisualMood)
    ? (v as VisualMood)
    : fallback
}

function coerceShotType(v: unknown, fallback: ShotType): ShotType {
  return typeof v === 'string' && VALID_SHOT_TYPES.includes(v as ShotType)
    ? (v as ShotType)
    : fallback
}

function asStr(v: unknown, fallback = ''): string {
  return typeof v === 'string' && v.trim().length > 0 ? v.trim() : fallback
}

/**
 * Expand a short instruction keyword into a full director note appended to
 * the brollPrompt. Recognized keywords:
 *   "more cinematic"  → cinematic photo style modifiers
 *   "more realistic"  → documentary/photorealistic modifiers
 *   "more specific"   → tell GPT to use concrete nouns and real locations
 *   anything else     → pass through verbatim as a custom director instruction
 */
function resolveInstruction(instruction: string): {
  promptSuffix: string
  gptInstruction: string
} {
  const lower = instruction.toLowerCase().trim()

  if (lower === 'more cinematic' || lower === 'cinematic') {
    const suffix =
      'cinematic photography, film grain, dramatic lighting, wide angle, shallow depth of field'
    return {
      promptSuffix: suffix,
      gptInstruction: `Make this more cinematic: ${suffix}. Keep the subject, change the visual treatment.`,
    }
  }

  if (lower === 'more realistic' || lower === 'realistic') {
    const suffix =
      'photorealistic, documentary photography, natural lighting, authentic location'
    return {
      promptSuffix: suffix,
      gptInstruction: `Make this more realistic: ${suffix}. Use real-world documentary footage feel.`,
    }
  }

  if (lower === 'more specific' || lower === 'specific') {
    return {
      promptSuffix: '',
      gptInstruction:
        'Use more concrete nouns and real locations. Name the specific place, object, or event. Avoid any generic or abstract visuals.',
    }
  }

  if (lower === 'replace' || lower === 'replace visual') {
    return {
      promptSuffix: '',
      gptInstruction:
        'Generate a completely different visual approach for this narration. Avoid any similarity to the current prompt.',
    }
  }

  // Custom instruction — pass directly
  return {
    promptSuffix: '',
    gptInstruction: instruction,
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      console.error('[regenerate-scene] OPENAI_API_KEY is not configured')
      return NextResponse.json({ error: 'AI service is not configured.' }, { status: 500 })
    }

    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
    }

    let body: Partial<RegenerateSceneInput>
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
    }

    const narration = (body.narration ?? '').trim()
    if (!narration) {
      return NextResponse.json({ error: 'narration is required.' }, { status: 400 })
    }

    const sceneNumber = typeof body.sceneNumber === 'number' ? body.sceneNumber : 1
    const niche = (body.niche ?? 'general').trim()
    const currentPrompt = (body.currentPrompt ?? '').trim()
    const rawInstruction = (body.instruction ?? '').trim()
    const globalStyle = body.globalStyle

    if (!globalStyle) {
      return NextResponse.json({ error: 'globalStyle is required.' }, { status: 400 })
    }

    // Resolve instruction into a GPT directive and optional prompt suffix
    const { promptSuffix, gptInstruction } = rawInstruction
      ? resolveInstruction(rawInstruction)
      : { promptSuffix: '', gptInstruction: 'Regenerate with a more specific, concrete visual that better matches the narration.' }

    const systemPrompt = `You are an expert visual director for YouTube Shorts. Regenerate a B-roll description for one scene.

CRITICAL RULES:
1. NEVER use generic visuals: "city skyline", "people walking", "AI robot", "money falling"
2. ALWAYS use concrete, specific visuals tied to the exact narration meaning
3. The new visual must directly reinforce what is being said

Return JSON only. No explanation.`

    const userMsg = `Scene ${sceneNumber} narration: "${narration}"

Current B-roll prompt: "${currentPrompt}"

Director instruction: "${gptInstruction}"

Global style context:
- Mood: ${globalStyle.mood}
- Lighting: ${globalStyle.lighting}
- Camera style: ${globalStyle.cameraStyle}
- Niche: ${niche}

Return JSON with:
- brollPrompt (150-350 chars, specific and concrete, no generic footage${promptSuffix ? `. Append these modifiers: ${promptSuffix}` : ''})
- pexelsQuery (2-3 concrete nouns, lowercase, for stock footage search)
- visualMood (one of: dark, energetic, luxurious, mysterious, futuristic, emotional, tense, epic)
- shotType (one of: close_up, drone, tracking, handheld, pov, wide, macro, cinematic_zoom)
- visualIntent (1 sentence: what is on screen and why it serves the narration)`

    let result: Partial<BrollScene> = {}
    let newBrollPrompt = ''

    try {
      const completion = await openai.chat.completions.create(
        {
          model: AI_TEXT_MODELS.scenePlannerLight, // KINEO-MIGRACAO-OPENAI-F1-1410 = gpt-4o-mini
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMsg },
          ],
          temperature: 0.7,
          max_tokens: 500,
          response_format: { type: 'json_object' },
        },
        { timeout: 20000, maxRetries: 0 },
      )

      const raw = completion.choices[0]?.message?.content?.trim() ?? ''
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>
        const visualMood = coerceMood(parsed.visualMood, globalStyle.mood)
        const shotType = coerceShotType(parsed.shotType, 'tracking')

        const gptBrollPrompt = asStr(parsed.brollPrompt, '')
        const gptPexelsQuery = asStr(parsed.pexelsQuery, '')

        // Fall back to our prompt builder if GPT returns empty
        const builtFallback = buildScenePrompt(narration, niche, globalStyle, shotType, visualMood)

        if (gptBrollPrompt.length > 20 && looksLikeModelRefusal(gptBrollPrompt)) registrarRecusaDoModelo(writeServerEvent, { guarda: 'refazer_cena', rota: '/api/regenerate-scene', texto: gptBrollPrompt, refunded: null, userId: user.id }) // KINEO-RECUSA-IA-2011 VOLTA 4
        newBrollPrompt = gptBrollPrompt.length > 20 && !looksLikeModelRefusal(gptBrollPrompt) ? gptBrollPrompt : builtFallback.brollPrompt // KINEO-RECUSA-IA-2011 — recusa do modelo = o prompt do construtor, nunca a frase ao motor

        result = {
          brollPrompt: newBrollPrompt,
          pexelsQuery: gptPexelsQuery.length > 2 ? gptPexelsQuery : builtFallback.pexelsQuery,
          negativePrompt: builtFallback.negativePrompt,
          visualMood,
          shotType,
          visualIntent: asStr(parsed.visualIntent, `Regenerated visual for scene ${sceneNumber}`),
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[regenerate-scene] GPT call failed:', msg)

      // Fallback: use our deterministic prompt builder
      const fallbackShot: ShotType = 'tracking'
      const builtFallback = buildScenePrompt(narration, niche, globalStyle, fallbackShot, globalStyle.mood)
      newBrollPrompt = builtFallback.brollPrompt
      result = {
        brollPrompt: newBrollPrompt,
        pexelsQuery: builtFallback.pexelsQuery,
        negativePrompt: builtFallback.negativePrompt,
        visualMood: globalStyle.mood,
        shotType: fallbackShot,
        visualIntent: `Fallback visual for: ${narration.slice(0, 60)}`,
      }
    }

    // Score the new prompt's relevance to the narration.
    //
    // PUSH #94 — was `const relevanceScore = newBrollPrompt ? await scoreRelevance(...) : 75`.
    // Two defects in one line:
    //   1. the `: 75` branch invented a score for a scene that was never scored —
    //      the same fabricated-75 defect PUSH #93 removed from relevance-score.ts;
    //   2. scoreRelevance() now returns `number | null`, so a null could flow
    //      straight into a field typed `number` on BrollScene.
    // Fix matches #93: no invented number. An unscorable scene carries
    // relevanceScore === undefined and relevanceUnscored === true, so downstream
    // can see that the quality gate did not run instead of reading a pass.
    let relevanceScore: number | undefined
    let relevanceUnscored: boolean | undefined

    if (!newBrollPrompt) {
      // PUSH #94 — nothing to score against; the response also has no brollPrompt,
      // so the client rejects it, but we must not label it with a passing score.
      console.error(
        `[regenerate-scene] scene ${sceneNumber}: no brollPrompt was produced — relevance left UNSCORED (was fabricated as 75)`,
      )
      relevanceUnscored = true
    } else {
      const scored = await scoreRelevance(narration, newBrollPrompt)
      if (scored === null) {
        // PUSH #94 — embeddings unavailable. Report the absence, do not guess.
        console.error(
          `[regenerate-scene] scene ${sceneNumber}: scoreRelevance() returned null (embeddings API unavailable) — relevance left UNSCORED`,
        )
        relevanceUnscored = true
      } else {
        relevanceScore = scored
      }
    }

    // PUSH #94 — response shape is unchanged: still a FLAT Partial<BrollScene>.
    // `relevanceScore: undefined` is simply omitted by JSON.stringify, so the
    // merge in GenerateClient (`typeof data.relevanceScore === 'number'`) skips
    // it rather than writing a bogus value. `relevanceUnscored` is additive.
    return NextResponse.json({ sceneNumber, ...result, relevanceScore, relevanceUnscored })
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error('[regenerate-scene] unexpected error:', msg)
    return NextResponse.json({ error: 'Scene regeneration failed. Please try again.' }, { status: 500 })
  }
}
