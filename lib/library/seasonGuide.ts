import { creditCostForDuration } from '@/lib/credits/engineCost'
import type { CartoonMemory } from '@/lib/kidsCartoon/cartoonSequel'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612

// A proposed three-part arc, anchored to the film the person is watching.
// Never derive chapter numbers from library size or make a chain from characters.
export function seasonGuide(actor: string | null | undefined, memory: CartoonMemory, part: number, later: boolean, regra?: RegraDoCredito) {
  if (!actor || memory.duration !== 35 || later || (part !== 1 && part !== 2)) return
  const each = creditCostForDuration('cinematic_ai', true, memory.duration, regra)
  if (!Number.isSafeInteger(each) || each <= 0) return
  // One assignment per account, stable across devices. No account data in the event.
  let hash = 5381
  for (const char of 'season-1512/' + actor) hash = Math.imul(hash, 33) ^ char.charCodeAt(0)
  const group = (hash >>> 0) % 2 === 0 ? 'guide' : 'control'
  return { group, part, each, remaining: (3 - part) * each } as const
}
export type SeasonGuide = ReturnType<typeof seasonGuide>
