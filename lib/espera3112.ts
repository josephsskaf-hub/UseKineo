import type { Historia2912 } from './growth/fotosDaEspera2712'
import { RENDER_WAIT_MEASUREMENT } from './renderWaitCopy'

type Release = 'off' | 'internal' | 'public'
export const ESPERA_QUE_PRENDE_3112: Release = 'internal'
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
export function repetiu3112(trial: unknown) {
  const motor = (trial as { motor_2912?: { reenvio?: string; segundaChance?: { estado?: string } } } | null)?.motor_2912
  return motor?.reenvio === 'aceito' || motor?.segundaChance?.estado === 'aceito'
}

// Before dispatch the Standard picker does not identify the provider. Use the
// most frequent recorded provider for that duration, never a pooled median.
export function normal3112(rows: readonly Record<string, unknown>[], motor: string, duration: number) {
  if (motor !== 'standard') return mediana3112(rows, motor, duration)
  const counts = new Map<string, number>()
  for (const row of rows) {
    const id = row.motor
    if (typeof id !== 'string' || !['omni','seedance','kling4','h3_max_turbo'].includes(id)) continue
    if (mediana3112([row], id, duration) !== null) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  const common = [...counts].sort((a,b) => b[1] - a[1])[0]?.[0]
  return common ? mediana3112(rows, common, duration) : null
}

export function mediana3112(rows: readonly Record<string, unknown>[], motor: string, duration: number) {
  const times: number[] = []
  for (const row of rows) {
    const { ate_resposta_ms: end, pedido_ms: start } = row
    if (row.motor !== motor || row.duracao !== duration || typeof end !== 'number' || typeof start !== 'number') continue
    const seconds = (end - start) / 1000
    if (start >= 0 && seconds > 0 && seconds <= 86400) times.push(seconds)
  }
  if (!times.length) return null
  times.sort((a, b) => a - b)
  const middle = Math.floor(times.length / 2)
  return Math.round(times.length % 2 ? times[middle] : (times[middle - 1] + times[middle]) / 2)
}

export const referencia3112 = (motor: string, duration: number) =>
  motor === 'standard' && duration === RENDER_WAIT_MEASUREMENT.durationSec
    ? Math.round(RENDER_WAIT_MEASUREMENT.p50Min * 60) : null

export type Clock = { elapsed: number; target: number | null; retryAt?: number }
export function tick3112(previous: Clock, elapsed: number, median: number | null, retry: boolean): Clock {
  const seconds = Math.max(previous.elapsed, Math.floor(elapsed))
  const old = previous.target
  // A new estimate can shorten the wait. Only a confirmed retry extends it.
  const base = median == null ? old : Math.min(old ?? Infinity, median)
  if (previous.retryAt !== undefined) return { ...previous, elapsed: seconds }
  return retry ? { elapsed: seconds, target: Math.max(base ?? seconds, seconds) + 60, retryAt: seconds }
    : { elapsed: seconds, target: base }
}

export function tempo3112(clock: Clock) {
  if (clock.target === null) return 'Filming your scenes'
  const left = clock.target - clock.elapsed
  if (left < 40) return 'Almost there'
  const minutes = Math.max(1, Math.round(left / 60))
  return minutes === 1 ? 'About 1 min left' : 'About # min left'
}

export type Moment = 'portrait' | 'line' | 'scene2' | 'motion'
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
