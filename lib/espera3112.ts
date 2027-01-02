import type { Historia2912 } from './growth/fotosDaEspera2712'
import { RENDER_WAIT_MEASUREMENT } from './renderWaitCopy'

type Release = 'off' | 'internal' | 'public'
export const ESPERA_QUE_PRENDE_3112: Release = 'public'
export const AVISO_DESDE_O_COMECO_0201: Release = 'public'
export const MEIO_DA_ESPERA_3112: Release = 'public'
export const meioAtivo3112 = (internal = false) => esperaAtiva3112(internal, MEIO_DA_ESPERA_3112)
export const esperaAtiva3112 = (internal: boolean, mode: Release = ESPERA_QUE_PRENDE_3112) =>
  mode === 'public' || (mode === 'internal' && internal)

export function motor3112(selected: string, models: string[]) {
  const model = models.find(Boolean) ?? ''
  if (/gemini[-_]omni/.test(model)) return 'omni'
  if (/kling.*v?4/.test(model)) return 'kling4'
  if (/kling.*v?3/.test(model)) return 'kling3'
  if (/seedance.*2[.-]5/.test(model)) return 's25'
  if (/h3-max-turbo/.test(model)) return 'h3_max_turbo'
  if (/seedance/.test(model)) return 'seedance'
  return ({ sora: 'sora', h3: 'h3', h3max: 'h3_max', hollywood: 'kling3', s25: 's25', veo: 'veo31', omni: 'omni', kling: 'kling25' } as Record<string,string>)[selected] ?? 'standard'
}

// A changed provider ID may also be a race. Only the signed retry receipt confirms a second take.
export function retryCount3112(trial: unknown) {
  const motor = (trial as { motor_2912?: { reenvio?: string; reenviosFala?: number; segundaChance?: { estado?: string } } } | null)?.motor_2912
  const accepted = motor?.reenvio === 'aceito' ? Math.max(1, motor.reenviosFala ?? 1) : 0
  return accepted + Number(motor?.segundaChance?.estado === 'aceito')
}
export const repetiu3112 = (trial: unknown) => retryCount3112(trial) > 0

type Sample = readonly Record<string, unknown>[]
function secondsFor(row: Record<string, unknown>, duration: number) {
  const { ate_resposta_ms: end, pedido_ms: start } = row
  if (row.duracao !== duration || typeof end !== 'number' || typeof start !== 'number') return null
  const seconds = (end - start) / 1000
  return start >= 0 && seconds > 0 && seconds <= 86400 ? seconds : null
}

export function normal3112(rows: Sample, motor: string, duration: number) {
  if (motor !== 'standard') return percentil75(rows, motor, duration)
  const counts = new Map<string, number>()
  let total = 0
  for (const row of rows) {
    if (typeof row.motor !== 'string' || secondsFor(row, duration) === null) continue
    total++
    counts.set(row.motor, (counts.get(row.motor) ?? 0) + 1)
  }
  let longest: number | null = null
  for (const [id, count] of counts) {
    if (count * 10 < total) continue
    const value = percentil75(rows, id, duration)
    if (value !== null) longest = Math.max(longest ?? 0, value)
  }
  return longest
}

export function percentil75(rows: Sample, motor: string, duration: number) {
  const times: number[] = []
  for (const row of rows) {
    if (row.motor !== motor) continue
    const seconds = secondsFor(row, duration)
    if (seconds !== null) times.push(seconds)
  }
  if (times.length < 10) return null
  times.sort((a, b) => a - b)
  return Math.ceil(times[Math.ceil(times.length * 0.75) - 1])
}

// Upper end of the existing Standard and unmeasured wait ranges.
export const referencia3112 = (motor: string, duration: number) =>
  ['standard', 'seedance', 'omni', 'h3_max_turbo'].includes(motor) && duration === RENDER_WAIT_MEASUREMENT.durationSec
    ? Math.ceil(RENDER_WAIT_MEASUREMENT.p90Min) * 60 : 10 * 60

export type Clock = {
  elapsed: number; target: number | null; motor?: string; progress?: number; fallback?: boolean
  attempts?: number; switches?: number; rolled?: boolean; notice?: 'switch' | 'retry' | 'estimate'; noticeAt?: number
}

export function tick3112(previous: Clock, elapsed: number, estimate: number | null, retry: boolean | number, motor = 'standard', fallback = false, motion = false): Clock {
  const seconds = Math.max(previous.elapsed, Math.floor(elapsed))
  if (motor === 'standard' && previous.motor && previous.motor !== 'standard') {
    motor = previous.motor
    retry = previous.attempts ?? 0
    estimate = previous.target
    fallback = previous.fallback ?? false
  }
  const attempts = Math.max(previous.attempts ?? 0, Number(retry) || 0)
  const delta = attempts - (previous.attempts ?? 0)
  const changed = previous.motor && previous.motor !== motor
  const switched = changed && (previous.motor !== 'standard' || delta > 0)
  let target = previous.target ?? estimate
  let notice = previous.notice, noticeAt = previous.noticeAt
  if (switched) {
    target = seconds + (estimate ?? 600)
    notice = 'switch'
    noticeAt = seconds
  } else if (delta > 0) {
    target = Math.max(target ?? seconds, seconds) + delta * 120
    notice = 'retry'
    noticeAt = seconds
  } else if (motion && !previous.rolled) {
    // Measured from the first moving take: three in four films are ready within 100 s.
    target = Math.min(target ?? Infinity, seconds + 100)
  } else if (estimate && !attempts && !previous.switches && !previous.rolled && (changed || (previous.fallback && !fallback))) {
    if (estimate > (target ?? Infinity)) {
      notice = 'estimate'
      noticeAt = seconds
    }
    target = estimate
  }
  const progress = Math.max(previous.progress ?? 3, Math.min(97, Math.round(100 * seconds / (target || 600))))
  return { elapsed: seconds, target, progress, motor, fallback, attempts, ...(motion || previous.rolled ? { rolled: true } : {}), switches: (previous.switches ?? 0) + Number(!!switched), notice, noticeAt }
}

export function minutes3112(clock: Clock) {
  return Math.max(1, Math.ceil(((clock.target ?? 600) - clock.elapsed) / 60))
}

export function tempo3112(clock: Clock) {
  const left = (clock.target ?? 600) - clock.elapsed
  if (left <= -15) return 'Taking a little longer.'
  if (left <= 30) return 'Almost there'
  return minutes3112(clock) === 1 ? 'About 1 min left' : 'About # min left'
}

export function retryNotice3112(storage: Pick<Storage, 'getItem' | 'setItem'>, id: string) {
  const key = 'kineo:retry:' + id
  if (storage.getItem(key)) return false
  storage.setItem(key, '1')
  return true
}

export type Moment = 'portrait' | 'line' | 'scene2' | 'scene3' | 'line2' | 'ending' | 'motion'
export function momento3112(second: number, photo: boolean, line: boolean, scene2: boolean, motion: boolean, ready: boolean): Moment | 'ready' | null {
  if (ready) return 'ready'
  if (motion) return 'motion'
  if (second >= 75) return scene2 ? 'scene2' : null
  if (second >= 50) return line ? 'line' : null
  return photo ? 'portrait' : null
}

export type Line = { start: number; end: number; words: Historia2912['palavras'] }
// Fail closed if the transcript has no sentence boundary or a token spans two sentences.
export function primeiraFrase3112(voice: Historia2912): Line | null {
  const words: Line['words'] = []
  const first = voice.palavras[0]
  if (!first || !Number.isFinite(first.start) || first.start < 0) return null
  const limit = Math.min(first.start + 5, voice.cenas[1] ?? Infinity, voice.duracao)
  const punctuation = /[.!?…。！？؟।۔]/u
  let found = false
  let previous = -1
  for (const w of voice.palavras) {
    if (!Number.isFinite(w.start) || !Number.isFinite(w.end) || w.start < previous || w.end < w.start) return null
    previous = w.start
    const boundary = w.word.search(punctuation)
    if (boundary >= 0 && /[\p{L}\p{N}]/u.test(w.word.slice(boundary + 1))) return null
    if (w.end <= limit) words.push(w)
    if (boundary >= 0) { found = true; break }
    if (w.start >= limit && words.length === 0) return null
  }
  if (!words.length || !found) return null
  const end = Math.min(words[words.length - 1].end, voice.palavras[words.length]?.start ?? Infinity, limit)
  if (!(end > first.start) || (end >= voice.duracao && words.length === voice.palavras.length)) return null
  return { start: first.start, end, words }
}

// The dot of Dr. Moss, 5 p.m. or 3.5 does not end a sentence: no safe cut, no button.
export const semCorte3112 = (text: string) =>
  /(?<![\p{L}\p{N}])(?:mr|mrs|ms|dr|prof|sr|sra|jr|st|no|vs|etc|mt|\p{L})\.|\d[.,]\s*\d/iu.test(text)

// Align both boundaries with the signed script before releasing a second cut.
export function segundaFrase3112(voice: Historia2912, script: string): Line | null {
  const sentences = script.trim().match(/^([^.!?…。！？؟।۔]+[.!?…。！？؟।۔])\s*([^.!?…。！？؟।۔]+[.!?…。！？؟।۔])\s*([\s\S]+)/u)
  if (!sentences || !/[\p{L}\p{N}]/u.test(sentences[3])) return null
  if (semCorte3112(sentences[0].slice(0, sentences[0].length - sentences[3].length + 2))) return null
  const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  let start = 0, end = 0
  for (const sentence of sentences.slice(1, 3)) {
    const target = normalize(sentence)
    if (!target) return null
    start = end
    let prefix = ''
    while (prefix !== target) {
      const w = voice.palavras[end++]
      if (!w || !normalize(w.word)) return null
      prefix += normalize(w.word)
      if (!target.startsWith(prefix) || (prefix !== target && /[.!?…。！？؟।۔]/u.test(w.word))) return null
    }
  }
  const words = voice.palavras.slice(start, end)
  const next = voice.palavras[end]
  if (!words.length || !next || voice.palavras[start - 1].end > words[0].start || words[words.length - 1].end > next.start) return null
  const last = words[words.length - 1]
  // The final scene is never spoken during the wait.
  if (voice.cenas.length < 3 || last.end > voice.cenas[voice.cenas.length - 1]) return null
  if (!/[.!?…。！？؟।۔]/u.test(last.word)) words[words.length - 1] = { ...last, word: last.word + sentences[2].slice(-1) }
  return cortarFrase3112(voice, words)
}

export function cortarFrase3112(voice: Historia2912, palavras: Historia2912['palavras']) {
  if (!palavras.length) return null
  const start = palavras[0].start
  const boundary = voice.cenas.find(s => s > start) ?? voice.duracao
  const cut = primeiraFrase3112({ ...voice, palavras, cenas: [start, boundary] })
  return cut && cut.words.length === palavras.length ? cut : null
}
