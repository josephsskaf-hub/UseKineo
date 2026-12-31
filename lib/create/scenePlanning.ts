import type { BrollPlan } from '@/lib/broll/types'

export const PLAN_LIMIT_MS = 120_000

// KINEO-FILME-15S-SEM-PLANO-2512 — the automatic 15 s film no longer asks for (or waits for) the stock-footage scene plan: a median of 14 s before every
// first film. On the server each picture is born from its own part of the script. A plan that does arrive there is one the person reviewed.
// Scene review, another engine or length, and the person's own clips keep the plan.
export function automaticFilmSkipsPlan(f: { review: boolean; mode: string; engine: string; seconds: number; clips: number }) {
  return !f.review && f.mode === 'cinematic_ai' && f.engine === 'seedance' && f.seconds === 15 && f.clips === 0
}
// Only an already confirmed Film can use the existing no-plan dispatch.
// Leave interactive planning and the director's retry budget unchanged.
const SUBMITTED_PLAN_LIMIT_MS = 35_000

// A confirmed Film can outlive the editor that submitted it. Keep that
// reservation across client navigation. Only the transport deadline survives
// a reload in this tab. Neither the script nor a resumable request is stored.
const pendingFilms = new Map<string, { until: number }>()
export function reserveFilmSubmission(owner: string | null) {
  if (!owner) return undefined
  const key = 'kineo:film-sending:' + owner
  const storedUntil = () => {
    try { return Number(window.sessionStorage.getItem(key)) || 0 } catch { return 0 }
  }
  const now = Date.now()
  if ((pendingFilms.get(owner)?.until ?? 0) > now || storedUntil() > now) return null
  const ticket = { until: now + PLAN_LIMIT_MS + 10_000 }
  pendingFilms.set(owner, ticket)
  let sent = false
  return {
    markSent(timeoutMs: number) {
      // A suspended document must not supersede a newer submission on restore.
      const other = storedUntil()
      if (pendingFilms.get(owner) !== ticket || (!sent && Date.now() >= ticket.until) ||
          (other > Date.now() && (!sent || other !== ticket.until))) return false
      ticket.until = Date.now() + timeoutMs
      sent = true
      try { window.sessionStorage.setItem(key, String(ticket.until)) } catch { /* in memory only */ }
      return true
    },
    release(detached: boolean) {
      if (pendingFilms.get(owner) !== ticket) return
      // After navigation the old editor cannot persist the active-render
      // snapshot. Keep a bounded guard while the server takes ownership.
      if (sent && detached) return
      pendingFilms.delete(owner)
      if (sent && storedUntil() === ticket.until) {
        try { window.sessionStorage.removeItem(key) } catch { /* expires by itself */ }
      }
    },
  }
}

export function canKeepFilmAlive(body: string) {
  // The browser shares its 64 KiB keepalive budget across in-flight requests.
  // Leave room for telemetry and count encoded bytes, not UTF-16 code units.
  return typeof TextEncoder !== 'undefined' && new TextEncoder().encode(body).byteLength <= 60_000
}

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
  | { state: 'expired' | 'cancelled' | 'left' }

export type ScenePlanning = {
  result: Promise<PlanResult>
  cancel: () => void
  submitFilm: (duration: number) => Promise<PlanResult>
  submitted: () => boolean
}

// One budget covers the connection, the existing network retry and the response
// body. Abort releases resources. Settling separately also covers a frozen reader
// or a fetch implementation that ignores abort. There is no render request here.
export function startScenePlanning(
  input: { script: string; niche: string; duration: number; language: string; como_cliente?: true },
  retryNetwork: boolean,
): ScenePlanning {
  const controller = new AbortController()
  let deadline = Date.now() + PLAN_LIMIT_MS
  let settle!: (value: PlanResult) => void
  const result = new Promise<PlanResult>(resolve => { settle = resolve })
  let finished = false
  let retry: ReturnType<typeof setTimeout> | undefined
  let timer = setTimeout(() => finish({ state: 'expired' }), PLAN_LIMIT_MS)
  let submitted = false
  // Release the one existing waiter, never start a second POST here. Merely
  // switching tabs isn't a reason to discard a nearly finished plan.
  function leave() { finish({ state: 'left' }) }
  function submitFilm(duration: number) {
    if (submitted) return result
    submitted = true
    if (!finished) {
      const now = Date.now()
      if (input.duration === 15 && duration === 15) deadline = Math.min(deadline, now + SUBMITTED_PLAN_LIMIT_MS)
      clearTimeout(timer)
      timer = setTimeout(() => finish({ state: 'expired' }), Math.max(0, deadline - now))
      if (typeof window !== 'undefined') window.addEventListener('pagehide', leave)
      if (typeof document !== 'undefined') document.addEventListener('freeze', leave)
    }
    return result
  }
  function finish(outcome: PlanResult) {
    if (finished) return
    finished = true
    clearTimeout(timer)
    clearTimeout(retry)
    if (submitted) {
      if (typeof window !== 'undefined') window.removeEventListener('pagehide', leave)
      if (typeof document !== 'undefined') document.removeEventListener('freeze', leave)
    }
    if (outcome.state !== 'cancelled' && outcome.state !== 'left' && Date.now() >= deadline) outcome = { state: 'expired' }
    settle(outcome)
    if (outcome.state === 'expired' || outcome.state === 'cancelled' || outcome.state === 'left') controller.abort()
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
  return { result, cancel: () => finish({ state: 'cancelled' }), submitFilm, submitted: () => submitted }
}

const expiredCopy: Record<string, string> = {
  en: 'Scene planning took too long. Your script is here. Review it and try again. This attempt was not sent for rendering.',
  es: 'La planificación de las escenas tardó demasiado. Revisa tu guion aquí y vuelve a intentarlo. No se envió el vídeo a generar.',
  pt: 'O planejamento das cenas demorou demais. Seu roteiro continua aqui. Revise e tente de novo. Esta tentativa não foi enviada para geração.',
  de: 'Die Szenenplanung hat zu lange gedauert. Prüfe dein Skript und versuche es erneut. Die Videogenerierung wurde nicht gestartet.',
  fr: 'La préparation des scènes a pris trop de temps. Vérifiez votre script ici et réessayez. La génération de la vidéo n’a pas démarré.',
  it: 'La preparazione delle scene ha richiesto troppo tempo. Rileggi il copione e riprova. La generazione del video non è iniziata.',
  ru: 'Планирование сцен заняло слишком много времени. Ваш сценарий здесь. Проверьте его и попробуйте снова. Эта попытка не ушла в работу.',
  he: 'תכנון הסצנות לקח יותר מדי זמן. התסריט שלכם עדיין כאן. בדקו אותו ונסו שוב. הניסיון הזה לא נשלח ליצירה.',
  nl: 'Het plannen van de scènes duurde te lang. Je script staat hier nog. Controleer het en probeer het opnieuw. Deze poging is niet gestart.',
  pl: 'Planowanie scen trwało zbyt długo. Twój scenariusz nadal tu jest. Sprawdź go i spróbuj ponownie. Ta próba nie została wysłana do realizacji.',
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
    ru: 'Сценарий писался слишком долго. Ваша идея по-прежнему здесь. Попробуйте снова, когда будете готовы.',
    he: 'כתיבת התסריט לקחה יותר מדי זמן. הרעיון שלכם עדיין כאן. נסו שוב מתי שנוח.',
    nl: 'Het script duurde te lang. Je idee staat hier nog. Probeer het opnieuw wanneer je wilt.',
    pl: 'Pisanie scenariusza trwało zbyt długo. Twój pomysł nadal tu jest. Spróbuj ponownie, kiedy chcesz.',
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
  ru: 'Не удалось проверить предыдущее видео. Посмотрите его статус в Библиотеке, прежде чем пробовать снова.',
  he: 'לא הצלחנו לבדוק את הסרטון הקודם. בדקו את המצב שלו בספרייה לפני ניסיון נוסף.',
  nl: 'We konden je vorige video niet controleren. Bekijk de status in de Bibliotheek voordat je het opnieuw probeert.',
  pl: 'Nie udało się sprawdzić poprzedniego filmu. Zobacz jego status w Bibliotece, zanim spróbujesz ponownie.',
}
export function renderCheckMessage(locale: string) {
  return checkCopy[locale.split(/[-_]/)[0].toLowerCase()] ?? checkCopy.en
}
