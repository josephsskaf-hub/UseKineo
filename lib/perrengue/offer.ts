import { PERRENGUE_BRL_MINOR } from '@/lib/checkoutPricing'

export const PERRENGUE_OFERTA_0101: 'internal' | 'off' | 'public' = 'internal'
export const DODO_PRODUCT_BR: string = ''
export const partner = 'perfil parceiro'
export const SKU = 'br_film_15_0101'
export const seconds = 15
export const price = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(PERRENGUE_BRL_MINOR / 100)

// Valores da maquete. A abertura pública requer a confirmação das regras.
export const rules = { daily: 1000, picks: 3, through: '2027-01-10', confirmed: false }
export const deadline = rules.through.split('-').reverse().slice(0, 2).join('/')
export const day = (date = new Date()) => date.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
export const available = (country: string | null, internal: boolean, mode: string = PERRENGUE_OFERTA_0101) =>
  country === 'BR' && (mode === 'internal' ? internal : mode === 'public' && rules.confirmed)

export function validate(text: unknown, name?: unknown, permission?: unknown) {
  if (typeof text !== 'string' || !text.trim() || Array.from(text).length > 300) return 'Conte o que aconteceu em até 300 caracteres.'
  if (name === undefined) return ''
  if (typeof name !== 'string' || !name.trim() || Array.from(name).length > 48 || /[\r\n]/.test(name)) return 'Preencha seu nome ou @ em até 48 caracteres.'
  return permission === true ? '' : 'Para enviar, autorize o uso no perfil do parceiro.'
}
