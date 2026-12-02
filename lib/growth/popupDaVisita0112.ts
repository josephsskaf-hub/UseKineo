// ═══ KINEO-FILTROS-2-3-0112 (Filtro 3) [dono 01/12 22:47] — UM pop-up de oferta por visita ═══
// O aviso de saída (components/ExitIntentOffer) e o convite de boas-vindas (components/WelcomeOfferModal) reservam a vaga aqui antes de abrir: o
// primeiro que abrir cala o outro até a página recarregar. Só o /pricing monta os dois; nas outras telas só um deles existe e nada muda. O /pricing
// escuta (ouvirPopupDaVisita0112) para a regra de lib/growth/funil2Pricing0112 (pricingOfertaUnica0112). Sem React, sem rede.
export type PopupDaVisita0112 = 'exit_intent' | 'welcome_modal'
let aberto: PopupDaVisita0112 | null = null
const ouvintes = new Set<() => void>()
/** O pop-up que já abriu nesta visita, se algum. */
export function popupDaVisita0112(): PopupDaVisita0112 | null { return aberto }
/** Reserva a vaga: true = pode abrir (a vaga estava livre ou já era dele); false = outro pop-up de oferta já abriu nesta visita. */
export function reservarPopupDaVisita0112(nome: PopupDaVisita0112): boolean {
  if (aberto !== null && aberto !== nome) return false
  if (aberto === null) { aberto = nome; ouvintes.forEach((f) => { try { f() } catch { /* ouvinte não derruba o pop-up */ } }) }
  return true
}
export function ouvirPopupDaVisita0112(f: () => void): () => void { ouvintes.add(f); return () => { ouvintes.delete(f) } }
