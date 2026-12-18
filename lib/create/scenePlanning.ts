import type { BrollPlan } from '@/lib/broll/types'

export const PLAN_LIMIT_MS = 120_000

// Only for pre-render JSON. A transport can hang after headers or ignore abort.
// Keep the timeout outside the work, so a late response cannot update the editor.
export class EditorTimeout extends Error {
  constructor() { super('editor_request_timeout') }
}
export async function readEditorJson(
  request: (signal: AbortSignal) => Promise<Response>,
  limitMs: number,
) {
  const controller = new AbortController()
  const until = Date.now() + limitMs
  let timer: ReturnType<typeof setTimeout> | undefined
  const expire = () => {
    controller.abort()
    return new EditorTimeout()
  }
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(expire()), limitMs)
  })
  async function read() {
    const res = await request(controller.signal)
    if (controller.signal.aborted || Date.now() >= until) throw expire()
    const data = await res.json().catch(() => null)
    if (controller.signal.aborted || Date.now() >= until) throw expire()
    return { res, data }
  }
  try {
    return await Promise.race([deadline, read()])
  } catch (error) {
    if (controller.signal.aborted || Date.now() >= until) throw expire()
    throw error
  } finally {
    clearTimeout(timer)
  }
}

type PlanResult =
  | { state: 'ready'; plan: BrollPlan }
  | { state: 'unavailable'; status: number | null }
  | { state: 'expired' | 'cancelled' }

export type ScenePlanning = { result: Promise<PlanResult>; cancel: () => void }

// One budget covers the connection, the existing network retry and the response
// body. Abort releases resources. Settling separately also covers a frozen reader
// or a fetch implementation that ignores abort. There is no render request here.
export function startScenePlanning(
  input: { script: string; niche: string; duration: number; language: string },
  retryNetwork: boolean,
): ScenePlanning {
  const controller = new AbortController()
  const deadline = Date.now() + PLAN_LIMIT_MS
  let settle!: (value: PlanResult) => void
  const result = new Promise<PlanResult>(resolve => { settle = resolve })
  let finished = false
  let retry: ReturnType<typeof setTimeout> | undefined
  const timer = setTimeout(() => finish({ state: 'expired' }), PLAN_LIMIT_MS)
  function finish(outcome: PlanResult) {
    if (finished) return
    finished = true
    clearTimeout(timer)
    clearTimeout(retry)
    if (outcome.state !== 'cancelled' && Date.now() >= deadline) outcome = { state: 'expired' }
    settle(outcome)
    if (outcome.state === 'expired' || outcome.state === 'cancelled') controller.abort()
  }
  async function request(canRetry: boolean) {
    if (finished) return
    if (Date.now() >= deadline) return finish({ state: 'expired' })
    let response: Response
    try {
      response = await fetch('/api/generate-broll-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, tone: 'energetic' }),
        signal: controller.signal,
      })
    } catch {
      if (finished) return
      if (canRetry && Date.now() + 2000 < deadline) {
        retry = setTimeout(() => { void request(false) }, 2000)
        return
      }
      finish(Date.now() + 2000 >= deadline && canRetry
        ? { state: 'expired' } : { state: 'unavailable', status: null })
      return
    }
    if (finished) return
    if (Date.now() >= deadline) return finish({ state: 'expired' })
    if (response.ok) {
      try {
        const plan = await response.json()
        if (plan?.globalStyle && Array.isArray(plan.scenes) && plan.scenes.length &&
            plan.scenes.every((scene: unknown) => scene !== null && typeof scene === 'object' && !Array.isArray(scene)))
          return finish({ state: 'ready', plan })
      } catch { /* retain the existing fallback for malformed responses */ }
    }
    finish({ state: 'unavailable', status: response.status })
  }
  void request(retryNetwork)
  return { result, cancel: () => finish({ state: 'cancelled' }) }
}

const expiredCopy: Record<string, string> = {
  en: 'Scene planning took too long. Your script is here. Review it and try again. This attempt was not sent for rendering.',
  es: 'La planificación de las escenas tardó demasiado. Revisa tu guion aquí y vuelve a intentarlo. No se envió el vídeo a generar.',
  pt: 'O planejamento das cenas demorou demais. Seu roteiro continua aqui. Revise e tente de novo. Esta tentativa não foi enviada para geração.',
  de: 'Die Szenenplanung hat zu lange gedauert. Prüfe dein Skript und versuche es erneut. Die Videogenerierung wurde nicht gestartet.',
  fr: 'La préparation des scènes a pris trop de temps. Vérifiez votre script ici et réessayez. La génération de la vidéo n’a pas démarré.',
  it: 'La preparazione delle scene ha richiesto troppo tempo. Rileggi il copione e riprova. La generazione del video non è iniziata.',
}
export function scenePlanExpiredMessage(locale: string) {
  return expiredCopy[locale.split(/[-_]/)[0].toLowerCase()] ?? expiredCopy.en
}

export function scriptExpiredMessage(locale: string) {
  const copy: Record<string, string> = {
    en: 'The script took too long. Your idea is still here. Try again when you’re ready.',
    pt: 'O roteiro demorou demais. Sua ideia continua aqui. Tente de novo quando quiser.',
    es: 'El guion tardó demasiado. Tu idea sigue aquí. Vuelve a intentarlo cuando quieras.',
    de: 'Das Skript hat zu lange gedauert. Deine Idee ist noch da. Versuche es erneut.',
    fr: 'Le scénario a pris trop de temps. Votre idée est toujours là. Réessayez quand vous voulez.',
    it: 'La scrittura ha richiesto troppo tempo. La tua idea è ancora qui. Riprova quando vuoi.',
  }
  return copy[locale.split(/[-_]/)[0].toLowerCase()] ?? copy.en
}

const checkCopy: Record<string, string> = {
  en: 'We could not check your previous video. Check its status in Library before trying again.',
  pt: 'Não conseguimos verificar o vídeo anterior. Confira o status dele na Biblioteca antes de tentar de novo.',
  es: 'No pudimos comprobar el vídeo anterior. Revisa su estado en la Biblioteca antes de volver a intentarlo.',
  fr: 'Impossible de vérifier la vidéo précédente. Vérifiez son état dans la bibliothèque avant de réessayer.',
  it: 'Impossibile verificare il video precedente. Controlla il suo stato nella Libreria prima di riprovare.',
  de: 'Das vorherige Video konnte nicht geprüft werden. Prüfe seinen Status in der Bibliothek, bevor du es erneut versuchst.',
}
export function renderCheckMessage(locale: string) {
  return checkCopy[locale.split(/[-_]/)[0].toLowerCase()] ?? checkCopy.en
}
