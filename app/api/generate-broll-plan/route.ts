import { isDryRunAccount } from '@/lib/cinematic/classicDryRun'
import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
import { NextRequest, NextResponse } from 'next/server'
import { AI_TEXT_MODELS } from '@/lib/aiModels' // KINEO-MIGRACAO-OPENAI-F1-1410
import { createClient } from '@/lib/supabase/server'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { separarTela2812 } from '@/lib/telaDoFim2812'
import { openai } from '@/lib/openai'
import { automaticBrollRequest, brollEngine, BROLL_ACTION_DIRECTION, directBrollDraft } from '@/lib/broll/broll-engine'
import { scoreAllScenes } from '@/lib/broll/relevance-score'
import { assignSources } from '@/lib/broll/hybrid-source'
import type { BrollEngineInput, BrollScene, GlobalVisualStyle } from '@/lib/broll/types'

// #359 Camera A — headroom for the slower GPT call + scoring + regen.
// Push #489: 90 → 120 (account is Vercel Pro; the fast route already runs at
// 120). A 21-scene plan hit exactly 90s live on 03/07 — the scene cap in
// broll-engine plus this headroom kills the 504.
export const maxDuration = 120

const VISUAL_DIRECTOR_SYSTEM_PROMPT = `You are an expert visual director for YouTube Shorts with deep knowledge of viral video retention.
Your job: given a narration segment, generate a highly specific, concrete B-roll description.

CRITICAL RULES:
1. NEVER use generic visuals: "city skyline", "people walking", "AI robot", "money falling", "business meeting", "generic office", "abstract technology"
2. ALWAYS use concrete, specific visuals: "underground NYC train platform 1903", "Dubai gold ATM machine", "ancient parchment manuscript", "Wall Street trading floor 1987 crash"
3. Be more specific and concrete, avoid generic visuals
4. Every visual MUST directly reinforce the exact meaning of the narration
5. CINEMATIC QUALITY (Push #436): prefer high-production framing — aerial/drone, slow motion, macro close-ups, shallow depth of field, golden-hour or low-key lighting. Stock libraries tag the best clips this way, so a production cue raises the visual quality bar toward an AI-generated look.
6. pexelsQuery = 2-3 concrete nouns, lowercase. When it fits naturally, include ONE production cue that stock libraries index heavily ("aerial", "macro", "slow motion", or "cinematic") — e.g. "aerial city night", "macro gold coins", "slow motion ocean". Never stuff more than one cue; the nouns must stay searchable.

Return JSON only. No explanation.`

/**
 * Attempt to regenerate a single low-relevance scene using GPT.
 * Returns the updated scene if successful, otherwise the original.
 */
async function regenerateLowRelevanceScene(
  scene: BrollScene,
  niche: string,
  globalStyle: GlobalVisualStyle,
  attempt: number,
  automaticDraft: boolean,
): Promise<BrollScene> {
  const userMsg = `Scene ${scene.sceneNumber} narration: "${scene.narration}"

Current B-roll prompt (relevance score: ${scene.relevanceScore ?? '?'}/100 — too generic):
"${scene.brollPrompt}"

Instruction: be more specific and concrete, avoid generic visuals. Use real locations, named objects, or specific events tied directly to what is being said.

Niche: ${niche}
Mood: ${globalStyle.mood}
Lighting: ${globalStyle.lighting}

Return JSON with:
- brollPrompt (150-350 chars, highly specific and concrete)
- pexelsQuery (2-3 concrete nouns, lowercase)
- visualIntent (1 sentence: what is on screen and why)`

  try {
    const completion = await openai.chat.completions.create(
      {
        model: AI_TEXT_MODELS.scenePlannerLight, // KINEO-MIGRACAO-OPENAI-F1-1410 = gpt-4o-mini
        messages: [
          { role: 'system', content: automaticDraft ? VISUAL_DIRECTOR_SYSTEM_PROMPT + '\n' + BROLL_ACTION_DIRECTION : VISUAL_DIRECTOR_SYSTEM_PROMPT },
          { role: 'user', content: userMsg },
        ],
        temperature: 0.7 + attempt * 0.05, // slightly increase temperature each retry
        max_tokens: 400,
        response_format: { type: 'json_object' },
      },
      { timeout: 20000, maxRetries: 0 },
    )

    const raw = completion.choices[0]?.message?.content?.trim() ?? ''
    if (!raw) return scene

    const parsed = JSON.parse(raw) as Record<string, unknown>
    const newBrollPrompt =
      typeof parsed.brollPrompt === 'string' && parsed.brollPrompt.trim().length > 20
        ? parsed.brollPrompt.trim()
        : scene.brollPrompt
    const newPexelsQuery =
      typeof parsed.pexelsQuery === 'string' && parsed.pexelsQuery.trim().length > 2
        ? parsed.pexelsQuery.trim()
        : scene.pexelsQuery
    const newVisualIntent =
      typeof parsed.visualIntent === 'string' && parsed.visualIntent.trim().length > 5
        ? parsed.visualIntent.trim()
        : scene.visualIntent

    // #349 — keep pexelsQueries in sync. The regenerated (more specific) query
    // must lead the multi-query list, otherwise generate-video-fast (which now
    // prefers pexelsQueries over the single pexelsQuery) would still search the
    // old low-relevance terms. Put the new query first, keep the prior ones as
    // broader fallbacks, deduped.
    const priorQueries = scene.pexelsQueries ?? [scene.pexelsQuery]
    const newPexelsQueries = [
      newPexelsQuery,
      ...priorQueries.filter((q) => q && q.toLowerCase() !== newPexelsQuery.toLowerCase()),
    ]

    return {
      ...scene,
      brollPrompt: newBrollPrompt,
      pexelsQuery: newPexelsQuery,
      pexelsQueries: newPexelsQueries,
      visualIntent: newVisualIntent,
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`[generate-broll-plan] auto-regenerate scene ${scene.sceneNumber} attempt ${attempt + 1} failed:`, msg)
    return scene
  }
}

export async function POST(req: NextRequest) {
  // Push #489 — request-start timestamp for the regen time budget below.
  const routeStart = Date.now()
  try {
    if (!process.env.OPENAI_API_KEY) {
      console.error('[generate-broll-plan] OPENAI_API_KEY is not configured')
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

    let body: Partial<BrollEngineInput> & { como_cliente?: unknown }
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
    }

    const script = separarTela2812((body.script ?? '').trim(), contaDaCasaExata(user.email) && !(body.como_cliente === true && isDryRunAccount(user.email))).pedido
    if (!script) {
      return NextResponse.json({ error: 'script is required.' }, { status: 400 })
    }

    const niche = (body.niche ?? 'general').trim()
    const tone = (body.tone ?? 'cinematic').trim()
    const duration = typeof body.duration === 'number' && body.duration > 0 ? body.duration : 45
    const language = (body.language ?? 'en').trim()

    const input: BrollEngineInput = {
      script,
      niche,
      tone,
      duration,
      language,
      globalStyle: body.globalStyle,
    }

    // Step 1: Generate the initial plan
    const automaticDraft = automaticBrollRequest(body)
    const plan = await brollEngine(input, automaticDraft)
    const direct = automaticDraft && !plan.degraded

    // Step 2: Score all scenes with embeddings-based relevance
    if (direct) plan.scenes = directBrollDraft(plan.scenes, script)
    plan.scenes = await scoreAllScenes(plan.scenes)

    // Step 3: Auto-regenerate any scene with relevanceScore < 70 (max 2 retries each)
    const MAX_RETRIES = 2
    const REGEN_THRESHOLD = 70

    // Push #489 — time budget: regeneration is a quality bonus, not worth a
    // 504. If plan + scoring already burned most of the window, skip further
    // regen attempts and return the plan we have (relevance gates downstream
    // still apply). 75s leaves ~45s of the 120s maxDuration for the remaining
    // scoring + response.
    const REGEN_TIME_BUDGET_MS = 75_000

    // PUSH #93 — regeneration outcome, surfaced on the response below. Without
    // this a scene that stayed below REGEN_THRESHOLD after every retry (or was
    // never regenerated because the budget ran out) was returned looking
    // exactly like a scene that passed.
    let regenBudgetExhausted = false

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      if (Date.now() - routeStart > REGEN_TIME_BUDGET_MS) {
        console.warn('[generate-broll-plan] regen time budget exhausted — returning plan as-is')
        regenBudgetExhausted = true
        break
      }
      // PUSH #93 — `?? 100` now means "scene could not be scored" (relevance-score
      // returns null on embedding failure instead of a fake 75). Unscored scenes
      // are deliberately NOT regenerated: the re-score would fail too, so a total
      // embedding outage would burn MAX_RETRIES x N GPT calls for nothing and
      // risk the 504 this budget exists to prevent. They are reported instead,
      // via scoringDegraded/unscoredScenes below.
      const lowSceneIndexes = plan.scenes
        .map((s, i) => ({ scene: s, i }))
        .filter(({ scene }) => (scene.relevanceScore ?? 100) < REGEN_THRESHOLD)

      if (lowSceneIndexes.length === 0) break

      // Regenerate all low-score scenes in parallel
      const regenerated = await Promise.all(
        lowSceneIndexes.map(({ scene }) =>
          regenerateLowRelevanceScene(scene, niche, plan.globalStyle, attempt, automaticDraft),
        ),
      )

      if (direct) {
        const draft = plan.scenes.slice()
        lowSceneIndexes.forEach(({ i }, j) => { draft[i] = regenerated[j] })
        const corrected = directBrollDraft(draft, script)
        lowSceneIndexes.forEach(({ i }, j) => { regenerated[j] = corrected[i] })
      }
      // Re-score the regenerated scenes
      const rescored = await Promise.all(
        regenerated.map((scene, idx) => {
          const original = lowSceneIndexes[idx].scene
          // Only re-score if the prompt actually changed
          if (scene.brollPrompt === original.brollPrompt) {
            return Promise.resolve(scene)
          }
          return scoreAllScenes([scene]).then((arr) => arr[0])
        }),
      )

      // Splice back into plan.scenes
      for (let j = 0; j < lowSceneIndexes.length; j++) {
        plan.scenes[lowSceneIndexes[j].i] = rescored[j]
      }
    }

    // Step 4: Assign source (pexels vs ai) per scene
    plan.scenes = assignSources(plan.scenes)

    // PUSH #93 — report the quality outcome instead of silently returning
    // low-scoring / unscored scenes as if the gate had passed.
    // NOTE: `plan.degraded` is intentionally left untouched — GenerateClient
    // discards the whole plan when degraded === true, and a partial relevance
    // problem is not a reason to throw away a real GPT plan. These are new,
    // additive fields; no field the client already reads changes shape.
    const lowRelevanceScenes = plan.scenes
      .filter((s) => typeof s.relevanceScore === 'number' && s.relevanceScore < REGEN_THRESHOLD)
      .map((s) => s.sceneNumber)
    const unscoredScenes = plan.scenes
      .filter((s) => s.relevanceUnscored === true)
      .map((s) => s.sceneNumber)
    const regenFailed = lowRelevanceScenes.length > 0
    const scoringDegraded = unscoredScenes.length > 0

    if (regenFailed) {
      console.warn(
        `[generate-broll-plan] regeneration did not clear the threshold for scenes ${lowRelevanceScenes.join(', ')} (< ${REGEN_THRESHOLD} after ${MAX_RETRIES} retries${regenBudgetExhausted ? ', time budget exhausted' : ''})`,
      )
    }
    if (scoringDegraded) {
      console.warn(
        `[generate-broll-plan] relevance scoring unavailable for scenes ${unscoredScenes.join(', ')} — quality gate did not run for them`,
      )
    }

    return NextResponse.json({
      ...plan,
      regenFailed,
      lowRelevanceScenes,
      scoringDegraded,
      unscoredScenes,
      regenBudgetExhausted,
    })
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error('[generate-broll-plan] unexpected error:', msg)
    return NextResponse.json({ error: 'B-roll plan generation failed. Please try again.' }, { status: 500 })
  }
}
