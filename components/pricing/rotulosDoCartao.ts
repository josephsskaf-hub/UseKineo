export type PlanValueTier = 'starter' | 'basic' | 'pro'

export const PLAN_VALUE_PALETTES = ['porcelana', 'cobalto', 'ambar', 'tinta'] as const
export type PlanValuePalette = (typeof PLAN_VALUE_PALETTES)[number]
export const isPlanValuePalette = (x: unknown): x is PlanValuePalette =>
  typeof x === 'string' && (PLAN_VALUE_PALETTES as readonly string[]).includes(x)

export const PLAN_VALUE_TAGLINES: Record<PlanValueTier, string> = {
  starter: 'For your first AI videos',
  basic: 'For creators who post every week',
  pro: 'For brands, agencies and daily posting',
}

export function partesDoPreco(amount: string): { simbolo: string; valor: string } | null {
  const m = /^([^\d\s]+)\s*(\d.*)$/.exec(amount.trim())
  return m ? { simbolo: m[1], valor: m[2] } : null
}
