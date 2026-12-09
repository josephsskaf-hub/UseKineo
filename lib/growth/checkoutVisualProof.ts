import { BRAND_URL } from '@/lib/brandIdentity'

export const CHECKOUT_VISUAL_PROOF_VERSION = 'checkout_visual_proof_v2' as const

/**
 * A public, brand-owned image that Stripe can fetch for the hosted Checkout.
 * It is the FALLBACK. KINEO-FILME-NO-STRIPE-0912 (dono 09/12): when the buyer
 * has a completed film, the subscription line item shows THEIR OWN film's
 * thumbnail instead (lib/growth/checkoutFilmProof0912.ts) — it is the buyer's
 * own film, shown only to them, from our public renders bucket. Still never a
 * prompt, never a signed URL, never another person's render, never a vendor host.
 */
export const CHECKOUT_VISUAL_PROOF = {
  // Stripe renders this as a small square beside the line item. The previous
  // 1200x630 OG card became an unreadable dark sliver at that size; the
  // canonical 512px app icon remains recognizable without relying on text.
  imageUrl: `${BRAND_URL}/icon-512.png`,
  version: CHECKOUT_VISUAL_PROOF_VERSION,
} as const
