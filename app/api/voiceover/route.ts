import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
import { NextRequest, NextResponse } from 'next/server'
import { AI_SPEECH_MODELS } from '@/lib/aiModels' // KINEO-MIGRACAO-OPENAI-F1-1410
import { createClient } from '@/lib/supabase/server'
import { openai, OPENAI_TTS_TIMEOUT_MS } from '@/lib/openai'
import { stripScriptMarkers } from '@/lib/scriptParser'
import { DAILY_CAP_MESSAGE, overDailyCap } from '@/lib/usage/dailyCap'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'AI service is not configured.' },
        { status: 500 }
      )
    }

    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
    }

    let body: { script?: string }
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
    }

    // Push #236 — strip script markers/directives so the narrator never reads
    // "[Pexels: ...]" or a "speed:" line aloud. Idempotent on clean input.
    const script = stripScriptMarkers(body.script ?? '')
    if (!script) {
      return NextResponse.json({ error: 'Script is required.' }, { status: 400 })
    }

    // Trim very long inputs (TTS limit ~4096 chars)
    const input = script.length > 3800 ? script.slice(0, 3800) : script

    if (await overDailyCap(user.id, 'voiceover_requested', '/api/voiceover')) { // LIMITES-2812
      return NextResponse.json({ error: DAILY_CAP_MESSAGE }, { status: 429 })
    }

    let speech
    try {
      // KINEO-OPENAI-HANG-2026-08-05 — TTS legitimately runs longer than chat,
      // so it overrides the 20s client default instead of inheriting it.
      speech = await openai.audio.speech.create(
        {
          model: AI_SPEECH_MODELS.ttsLegacy, // KINEO-MIGRACAO-OPENAI-F1-1410 = tts-1
          voice: 'onyx',
          input,
        },
        { timeout: OPENAI_TTS_TIMEOUT_MS, maxRetries: 0 },
      )
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[voiceover] OpenAI TTS error:', msg)
      return NextResponse.json(
        { error: 'Voiceover generation failed. Please try again.' },
        { status: 500 }
      )
    }

    const buffer = Buffer.from(await speech.arrayBuffer())

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'no-store',
      },
    })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[voiceover] unexpected error:', msg)
    return NextResponse.json({ error: 'Something went wrong.' }, { status: 500 })
  }
}
