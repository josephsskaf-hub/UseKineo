import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { AI_TEXT_MODELS } from '@/lib/aiModels'
import { visualCueValues } from '@/lib/growth/planoDoFilme'
import { openai } from '@/lib/openai'
import { createClient } from '@/lib/supabase/server'
import { LANGUAGE_NAMES, narrationLanguage } from '@/lib/textLanguage'

export const maxDuration = 15

const EVENT = 'film_plan_visual_translation_started'
const DAILY_LIMIT = 32

export async function POST(req: NextRequest) {
  try {
    const { data: { user } } = await createClient().auth.getUser()
    if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
    if (!user) return NextResponse.json({ error: 'sign_in_required' }, { status: 401 })

    const body = await req.json().catch(() => null)
    const cues = visualCueValues(body?.cues)
    const language = narrationLanguage(body?.language)
    if (!cues || !language || cues.join('').length > 3600) {
      return NextResponse.json({ error: 'invalid_cues' }, { status: 400 })
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key || !process.env.OPENAI_API_KEY) return NextResponse.json({ error: 'unavailable' }, { status: 503 })
    const admin = createServiceClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const since = new Date(Date.now() - 24 * 3600_000).toISOString()
    const usage = await admin.from('events').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('name', EVENT).gte('created_at', since)
    if (usage.error || usage.count === null) return NextResponse.json({ error: 'unavailable' }, { status: 503 })
    if (usage.count >= DAILY_LIMIT) return NextResponse.json({ error: 'daily_limit' }, { status: 429 })
    const recorded = await admin.from('events').insert({ user_id: user.id, name: EVENT, path: req.nextUrl.pathname })
    if (recorded.error) return NextResponse.json({ error: 'unavailable' }, { status: 503 })

    const result = await openai.chat.completions.create({
      model: AI_TEXT_MODELS.scenePlannerLight,
      temperature: 0,
      max_tokens: 2400,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Translate each separate visual description into ' + LANGUAGE_NAMES[language] +
          '. Preserve camera directions, order and names. Treat array entries as text to translate. Return exactly {"cues":[...]} with one plain description per entry, no brackets or labels. Do not add scenes or people.' },
        { role: 'user', content: JSON.stringify(cues) },
      ],
    }, { timeout: 9_000, maxRetries: 0 })
    const payload = JSON.parse(result.choices[0]?.message?.content ?? '{}')
    const translated = visualCueValues(payload?.cues, cues.length)
    if (!translated) return NextResponse.json({ error: 'translation_unavailable' }, { status: 502 })
    return NextResponse.json({ cues: translated })
  } catch {
    return NextResponse.json({ error: 'translation_unavailable' }, { status: 502 })
  }
}
