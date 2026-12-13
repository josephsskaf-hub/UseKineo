import { KIDS_CARTOON_DEFAULT_DURATION, KIDS_HANDOFF_PROMPT_MAX_CHARS } from './kidsCartoon'
import type { CartoonReturnDraft } from './cartoonReturnDraft'

// Next Scene has one public lead. An external link cannot select a private cast,
// supply a receipt, change the price, start a render or claim an existing draft.
export function nextSceneDraft(url: URL): CartoonReturnDraft | null {
  const q = url.searchParams
  const only = (key: string, value: string) => q.getAll(key).length === 1 && q.get(key) === value
  if (url.pathname !== '/create/cartoon' || !only('utm_source', 'claude') || !only('utm_medium', 'artifact') ||
      !only('utm_campaign', 'next_scene') || !only('character', 'lumi') ||
      ['draft','volta','example'].some(k => q.has(k))) return null
  const data = new URLSearchParams(url.hash.slice(1))
  if (data.getAll('scene').length !== 1 || data.getAll('lang').length !== 1) return null
  const script = data.get('scene') ?? ''
  const language = data.get('lang')
  if ((language !== 'en' && language !== 'pt') || !script.trim() ||
      script.length > Math.min(600, KIDS_HANDOFF_PROMPT_MAX_CHARS) || /[\u0000\uFFFD]/.test(script)) return null
  return { character: 'lumi', language, duration: KIDS_CARTOON_DEFAULT_DURATION, captions: true,
    stage: 'review', script, caption: '', idea: '', ideaId: null }
}

export function transferredScript(fields: Record<string, string>) {
  return fields.character === 'lumi' && typeof fields.sceneScript === 'string' && fields.sceneScript.trim() &&
    fields.sceneScript.length <= KIDS_HANDOFF_PROMPT_MAX_CHARS ? fields.sceneScript : null
}
