export const CAMINHO_DA_COMPRA_0312: 'off' | 'on' = 'off'
export const HOME_PLANS_HREF = '/pricing?from=home_plans'

export const planAction = (name: string) => `Get ${name}`

/** Count plan decisions on this pricing visit, including the final Get. Never use this for billing. */
export function checkoutTaps(raw: string | null, release: string = CAMINHO_DA_COMPRA_0312): number | null {
  if (release !== 'on' || !raw || !/^[1-9]\d{0,2}$/.test(raw)) return null
  return Number(raw)
}
