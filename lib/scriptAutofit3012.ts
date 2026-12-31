export type WordBand = { min: number; max: number }

export type WrittenPlan = WordBand & {
  writerLetters?: boolean
  attempt: string
  script: string
  seconds: number
  engine: string
  language: string
  owner: string
}

export type ConfirmedPlan = WrittenPlan & { cost: number; hd: boolean }
export type PendingFit = {
  plan: ConfirmedPlan
  generation: string
  speech: number
  missing: number
  rate?: number
  started: number
}

// Only resume a rejected submission in the same tab, account and order. Keep its
// successor ID stable until saveFilmReturn takes over at the actual dispatch.
const key = (order: string) => 'kineo:script-fit:' + order
export function savePendingFit(order: string | undefined | null, pending: PendingFit | null) {
  if (!order) return
  try {
    if (pending) sessionStorage.setItem(key(order), JSON.stringify(pending))
    else sessionStorage.removeItem(key(order))
  } catch { /* This tab can still continue in memory. */ }
}

export function readPendingFit(order: string, owner: string, attempt: string): PendingFit | null {
  try {
    const p: PendingFit = JSON.parse(sessionStorage.getItem(key(order)) || 'null')
    if (p?.plan?.owner === owner && p.plan.attempt === attempt && p.plan.seconds > 15 &&
        p.plan.script && p.generation && p.generation !== attempt &&
        p.started <= Date.now() && Date.now() - p.started < 120_000) return p
  } catch { /* No usable confirmation. */ }
  return null
}

export function samePlan(plan: WrittenPlan, now: Omit<WrittenPlan, keyof WordBand> & { mode: string }) {
  return now.mode === 'ai' && plan.seconds > 15 && now.attempt === plan.attempt &&
    now.owner === plan.owner && now.script === plan.script && now.seconds === plan.seconds &&
    now.engine === plan.engine && now.language === plan.language
}

export function fitsConfirmation(plan: ConfirmedPlan, now: {
  cost: number; hd: boolean; words: number; seconds: number; adjusted: boolean; tooLong: boolean
}) {
  return !now.adjusted && !now.tooLong && now.seconds === plan.seconds &&
    Number.isFinite(now.cost) && now.cost === plan.cost && now.hd === plan.hd &&
    Number.isInteger(now.words) && now.words >= plan.min && now.words <= plan.max
}

export function expansionRequest(words: number, seconds: number, band: WordBand): string {
  const target = Math.round((band.min + band.max) / 2)
  return `For this ${seconds}-second film, add about ${Math.max(0, target - words)} spoken words to reach ${target} in total (${band.min}-${band.max}). HARD MAXIMUM: ${band.max} spoken words, excluding headers and cues. Preserve the original sentences, language, characters and ending. Add only concrete, true details to existing beats. Do not invent facts or pad. Count the narration before answering.`
}

export function fitStats(before: number, after: number, band: WordBand, seconds: number, continued: boolean) {
  return { before_words: before, after_words: after, min_words: band.min, max_words: band.max,
    target_seconds: seconds, auto_continued: continued }
}

// A response arriving after the budget is useless even if the SDK ignored its timeout.
export async function withinWriterBudget<T>(ms: number, call: () => Promise<T>): Promise<T> {
  const end = Date.now() + ms
  let timer: ReturnType<typeof setTimeout> | undefined
  const expired = new Error('Script retry timeout')
  try {
    const result = await Promise.race([new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(expired), ms)
    }), call()])
    if (Date.now() >= end) throw expired
    return result
  } finally { clearTimeout(timer) }
}
