import { menorFilme } from '@/lib/credits/filmeNaCompra2612'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
type Release = 'off' | 'internal' | 'public'
export const SEGUNDO_FILME_0101: Release = 'public'
export const FOTO_SEGUNDO_FILME_0101: Release = 'internal'
export function secondEnabled(internal: boolean, mode: Release = SEGUNDO_FILME_0101) {
  return mode === 'public' || (mode === 'internal' && internal)
}
export type DeviceFilm = 'made' | 'claimed'
export function deviceForFilm(signal: DeviceFilm | undefined, engine: string, seconds: number) {
  return engine === 'seedance' && seconds === 15 ? signal : undefined
}
export const editorRequestKey = (actor: string) => 'kineo:second:0101:' + actor + ':editor'
export function restoreSecondEditor(actor: string): { idea: string; device?: DeviceFilm } | null {
  try {
    const visit = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (visit?.type !== 'reload') return null
    const raw = sessionStorage.getItem(editorRequestKey(actor))
    const saved = raw && JSON.parse(raw)
    if (saved?.path !== location.pathname || !(Date.now() - saved.time < 30 * 60_000) || typeof saved.idea !== 'string') return null
    return { idea: saved.idea, device: saved.device }
  } catch { return null }
}
export const deviceCopy = (signal: DeviceFilm) => signal === 'made'
  ? 'You already made your free film on this device. Film this one with Starter.'
  : 'The free film on this device has already been claimed. Film this one with Starter.'

export type SecondOrder = { id: string; idea: string; title: string; scenes: string[]; device?: DeviceFilm; photo?: string }
export function secondEligible(plan: unknown, paid: unknown, balance: unknown, delivered: boolean, device: boolean, rule: RegraDoCredito) {
  return plan === 'free' && paid === false && typeof balance === 'number' && balance >= 0 &&
    (delivered ? balance < menorFilme(rule) : device)
}
