import { openai } from '@/lib/openai'
import { AI_TEXT_MODELS } from '@/lib/aiModels'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'
import { moderateTopic } from '@/lib/safety/topicModeration'
import { writeServerEvent } from '@/lib/serverEvents'
import type { ContinuacaoIo, Mensagem } from './continuacaoServer2412'

// The writer usually takes 20 to 30 s. A 30 s ceiling cut one in six right before the answer, and the card lost the rest of the story.
const LIMITE_MS = 52_000, CHAMADA_MS = 46_000, MINIMO_MS = 6_000

export function ioDaContinuacao(userId: string, inicio: number): ContinuacaoIo {
  return {
    inicio,
    now: () => Date.now(),
    write: async (messages: Mensagem[], signal?: AbortSignal) => {
      const sobra = LIMITE_MS - (Date.now() - inicio)
      if (sobra < MINIMO_MS) throw new Error('no_time')
      const r = await openai.chat.completions.create({ model: AI_TEXT_MODELS.storyWriter, reasoning_effort: 'low', max_completion_tokens: 6000, response_format: { type: 'json_object' }, messages }, { timeout: Math.min(CHAMADA_MS, sobra), maxRetries: 0, signal })
      return r.choices[0]?.message?.content?.trim() ?? ''
    },
    allowed: async (text, language) => !decideSexualContentRefusal(text).refuse && (await moderateTopic({ entry: 'generate-script', userId, text, language, meta: { film_complete: 'preview' } })).ok,
    record: async metadata => { await writeServerEvent({ name: 'film15_continuation_written', userId, path: '/api/film-complete/preview', metadata }) },
  }
}
