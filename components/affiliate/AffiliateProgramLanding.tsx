'use client'

// KINEO-AFILIADOS-FABLE-0912 — a entrada do programa em /affiliate (quem ainda não é afiliado, logado ou não).
// Antes era um cartão com um emoji, uma frase e o botão. Medido em 09/12 (banco, só SELECT): 54 afiliados ativos,
// 27 nunca tiveram um clique, 33 nunca fizeram um filme na própria conta, e só 4 trouxeram alguma conta. A entrada
// agora diz o que o programa é de verdade: quem ganha é quem POSTA UM FILME FEITO AQUI com o link ou o cupom falado.
// Nenhum número é digitado: taxa em lib/affiliateCommission.ts, preço e nome de plano em lib/checkoutPricing.ts,
// destinos em lib/affiliateDestinations.ts; o desconto do 1º mês chega do servidor (/api/affiliate/me → offer), que
// lê AFFILIATE_COUPON_PERCENT (lib/affiliateCoupon.ts não entra em bundle de cliente: importa a Stripe).
// O título e o rótulo do botão são os de sempre ("Apply to become an affiliate"): convites e respostas já os citam.

import { useState } from 'react'
import Link from 'next/link'
import {
  AFFILIATE_BONUS_TERMS,
  AFFILIATE_BUSINESS_TERMS,
  AFFILIATE_COMMISSION_PCT,
  AFFILIATE_COMMISSION_RATE,
  AFFILIATE_PAYOUT_TERMS,
} from '@/lib/affiliateCommission'
import { INDIVIDUAL_PLAN_NAMES, TIER_PRICES, type CheckoutTier } from '@/lib/checkoutPricing'
import { AFFILIATE_DESTINATIONS } from '@/lib/affiliateDestinations'
import { FREE_FILM_COUNTRY_CLAUSE } from '@/lib/freeFilmPolicy'

export const AFFILIATE_LANDING_CSS = `
.afl{display:grid;gap:20px}
.afl-hero{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:20px;align-items:stretch}
.afl-panel{background:var(--card);border:1px solid var(--border);border-radius:18px;padding:32px;box-shadow:var(--sh-card)}
.afl-eyebrow{font-size:.66rem;font-weight:650;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);margin-bottom:12px}
.afl h1{font-size:clamp(1.7rem,3.2vw,2.5rem);line-height:1.1;letter-spacing:-.03em;font-weight:650;color:var(--text);margin:0 0 14px;text-wrap:balance}
.afl h2{font-size:1.15rem;letter-spacing:-.02em;font-weight:650;color:var(--text);margin:0 0 4px}
.afl p{color:var(--muted);line-height:1.6;margin:0}
.afl-facts{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
.afl-fact{font-size:.72rem;font-weight:600;color:var(--text);background:var(--card2);border:1px solid var(--border);border-radius:999px;padding:6px 12px}
.afl-cta{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 28px;border-radius:12px;border:none;background:var(--indigo);color:var(--on-accent);font-size:.95rem;font-weight:650;text-decoration:none;box-shadow:var(--sh-cta);cursor:pointer}
.afl-cta:disabled{opacity:.7;cursor:default}
.afl-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:18px}
.afl-cell{background:var(--card2);border:1px solid var(--border);border-radius:14px;padding:18px}
.afl-cell b{display:block;color:var(--text);font-size:.92rem;font-weight:650;margin-bottom:4px}
.afl-cell span{display:block;color:var(--muted);font-size:.8rem;line-height:1.55}
.afl-num{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font-size:.78rem;font-weight:650;margin-bottom:10px}
.afl-path{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:18px}
.afl-path .afl-cell{position:relative}
.afl-pills{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}
.afl-pill{min-height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--border);background:var(--card2);color:var(--text);font-size:.8rem;font-weight:600;cursor:pointer}
.afl-pill[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-soft)}
.afl-big{font-size:clamp(2.2rem,5vw,3.2rem);line-height:1;font-weight:650;letter-spacing:-.03em;color:var(--text);font-variant-numeric:tabular-nums}
.afl-range{width:100%;accent-color:var(--accent);margin:6px 0 2px}
.afl-terms{font-size:.76rem;line-height:1.6;color:var(--muted)}
.afl-terms+.afl-terms{margin-top:8px}
@media(max-width:860px){
 .afl-hero{grid-template-columns:minmax(0,1fr)}
 .afl-panel{padding:22px}
 .afl-grid3,.afl-path{grid-template-columns:minmax(0,1fr)}
 .afl-cta{width:100%}
}
`

const TIERS: readonly CheckoutTier[] = ['starter', 'basic', 'pro']
const usd = (minor: number) => {
  const v = minor / 100
  return '$' + (Number.isInteger(v) ? v.toLocaleString('en-US') : v.toFixed(2))
}

export const AFFILIATE_SIGNUP_HREF =
  '/signup?redirect=%2Faffiliate&utm_source=affiliate_dashboard&utm_medium=organic&utm_campaign=push33_partner_program'

export default function AffiliateProgramLanding({
  signedIn,
  applying,
  onApply,
  firstMonthPercent,
}: {
  signedIn: boolean
  applying: boolean
  onApply: () => void
  /** Desconto do 1º mês para quem chega pelo link; vem do servidor. Ausente = a página não cita desconto. */
  firstMonthPercent: number | null
}) {
  const [tier, setTier] = useState<CheckoutTier>('basic')
  const [customers, setCustomers] = useState(10)
  const planMinor = TIER_PRICES[tier].usd
  const monthlyMinor = Math.round(customers * planMinor * AFFILIATE_COMMISSION_RATE)
  const discountLine =
    firstMonthPercent && firstMonthPercent > 0
      ? `${firstMonthPercent}% off the first month of ${INDIVIDUAL_PLAN_NAMES.basic} or ${INDIVIDUAL_PLAN_NAMES.pro} monthly`
      : null

  const cta = signedIn ? (
    <button type="button" className="afl-cta" onClick={onApply} disabled={applying}>
      {applying ? 'Applying…' : 'Apply to become an affiliate'}
    </button>
  ) : (
    <Link href={AFFILIATE_SIGNUP_HREF} className="afl-cta">
      Create account and continue →
    </Link>
  )

  return (
    <div className="afl" data-testid="affiliate-program-landing">
      <style dangerouslySetInnerHTML={{ __html: AFFILIATE_LANDING_CSS }} />

      <div className="afl-hero">
        <section className="afl-panel">
          <div className="afl-eyebrow">Kineo affiliates</div>
          <h1>
            Become an affiliate — <span style={{ color: 'var(--accent)' }}>earn {AFFILIATE_COMMISSION_PCT} recurring</span>{' '}
            on eligible payments
          </h1>
          <p style={{ maxWidth: 520 }}>
            Post a film you made with Kineo, add your link or say your coupon, and earn {AFFILIATE_COMMISSION_PCT} recurring
            on eligible subscription payments from customers you bring. No review queue: your link is active the second
            you press the button, and starts tracking link visits immediately.
          </p>
          <div style={{ marginTop: 22 }}>{cta}</div>
          {!signedIn ? (
            <p style={{ fontSize: '.78rem', marginTop: 10 }}>
              Your Kineo account owns the affiliate link, dashboard and recurring commission history. Already have an
              account?{' '}
              <Link href="/login?redirect=%2Faffiliate" style={{ color: 'var(--accent)' }}>
                Sign in
              </Link>
            </p>
          ) : null}
          <div className="afl-facts">
            <span className="afl-fact">{AFFILIATE_COMMISSION_PCT} on every eligible payment, no month limit</span>
            <span className="afl-fact">90-day first-touch attribution</span>
            <span className="afl-fact">No follower minimum</span>
            {discountLine ? <span className="afl-fact">Your audience: {discountLine}</span> : null}
          </div>
        </section>

        <section className="afl-panel" aria-labelledby="afl-calc-title">
          <div className="afl-eyebrow">What a post can earn</div>
          <h2 id="afl-calc-title">Customers who stay subscribed</h2>
          <div className="afl-pills" role="group" aria-label="Plan your customers choose">
            {TIERS.map((t) => (
              <button key={t} type="button" className="afl-pill" aria-pressed={t === tier} onClick={() => setTier(t)}>
                {INDIVIDUAL_PLAN_NAMES[t]} · {usd(TIER_PRICES[t].usd)}/mo
              </button>
            ))}
          </div>
          <label htmlFor="afl-customers" style={{ fontSize: '.78rem', color: 'var(--muted)' }}>
            Paying customers from your link: <strong style={{ color: 'var(--text)' }}>{customers}</strong>
          </label>
          <input
            id="afl-customers"
            className="afl-range"
            type="range"
            min={1}
            max={50}
            step={1}
            value={customers}
            onChange={(e) => setCustomers(Number(e.target.value))}
          />
          <div className="afl-big" data-testid="affiliate-calc-result" style={{ marginTop: 14 }}>
            {usd(monthlyMinor)}
            <span style={{ fontSize: '1rem', color: 'var(--muted)', fontWeight: 500 }}> / month</span>
          </div>
          <p style={{ fontSize: '.8rem', marginTop: 8 }}>
            {customers} × {usd(planMinor)} × {AFFILIATE_COMMISSION_PCT}, on each monthly payment while they stay subscribed.
          </p>
          <p style={{ fontSize: '.72rem', marginTop: 10 }}>
            An illustration, not a promise. Commission follows the amount the customer actually pays
            {discountLine ? `, so a discounted first month pays ${AFFILIATE_COMMISSION_PCT} of the discounted price` : ''}.
          </p>
        </section>
      </div>

      <section className="afl-panel">
        <div className="afl-eyebrow">How it works</div>
        <h2>The post that sells is a film made here</h2>
        <p style={{ fontSize: '.86rem' }}>
          A link in a directory brings visits. A film your audience just watched brings customers. So the program is
          built around the films you already make.
        </p>
        <div className="afl-grid3">
          <div className="afl-cell">
            <div className="afl-num">1</div>
            <b>Make a film in Kineo</b>
            <span>Use one from your Library or make a new one on a topic your audience follows.</span>
          </div>
          <div className="afl-cell">
            <div className="afl-num">2</div>
            <b>Post it with your link or coupon</b>
            <span>
              Link in the description and pinned comment. On TikTok and Reels, where links do not click, say your coupon
              out loud.
            </span>
          </div>
          <div className="afl-cell">
            <div className="afl-num">3</div>
            <b>Earn while they stay subscribed</b>
            <span>
              {AFFILIATE_COMMISSION_PCT} of each eligible subscription payment from the customers you brought, every month.
            </span>
          </div>
        </div>
      </section>

      <section className="afl-panel">
        <div className="afl-eyebrow">Ready the second you apply</div>
        <h2>Everything you need to post, already written</h2>
        <div className="afl-grid3">
          <div className="afl-cell">
            <b>Your tracked link</b>
            <span>First touch wins for 90 days. One link per post, so you see which post brought people in.</span>
          </div>
          <div className="afl-cell">
            <b>Your spoken coupon</b>
            <span>
              A code your viewers type at checkout{discountLine ? ` for ${discountLine}` : ''}. Credited to you with no
              link in the video.
            </span>
          </div>
          <div className="afl-cell">
            <b>Caption and speaking script</b>
            <span>A ready-to-post caption and a short script to read on camera, with your link and coupon filled in.</span>
          </div>
          <div className="afl-cell">
            <b>{AFFILIATE_DESTINATIONS.length} landing pages to choose from</b>
            <span>Send each audience to a free page that matches your post instead of a generic homepage.</span>
          </div>
          <div className="afl-cell">
            <b>Numbers that matter, by post</b>
            <span>Visits, signups, people who made a first film, and paid customers. People, not page loads.</span>
          </div>
          <div className="afl-cell">
            <b>An embed for your site</b>
            <span>A daily Shorts-idea widget with your attribution built in, for a blog or resource page.</span>
          </div>
        </div>
      </section>

      <section className="afl-panel">
        <div className="afl-eyebrow">What happens to the people you send</div>
        <h2>From your post to a paying customer</h2>
        <div className="afl-path">
          <div className="afl-cell">
            <div className="afl-num">1</div>
            <b>They click your link</b>
            <span>Or type your coupon at checkout. Either way the customer is credited to you.</span>
          </div>
          <div className="afl-cell">
            <div className="afl-num">2</div>
            <b>They land on a free page</b>
            <span>The page matches what you posted about, with something useful before any signup.</span>
          </div>
          <div className="afl-cell">
            <div className="afl-num">3</div>
            <b>They make a first film</b>
            <span>The first test needs no card{FREE_FILM_COUNTRY_CLAUSE}. This is the step your dashboard counts.</span>
          </div>
          <div className="afl-cell">
            <div className="afl-num">4</div>
            <b>They subscribe</b>
            <span>
              {discountLine ? `With ${discountLine}, applied by your link automatically. ` : ''}You earn{' '}
              {AFFILIATE_COMMISSION_PCT} of each eligible payment.
            </span>
          </div>
        </div>
      </section>

      <section className="afl-panel">
        <div className="afl-eyebrow">The terms, in full</div>
        <p className="afl-terms" data-testid="affiliate-landing-terms">{AFFILIATE_PAYOUT_TERMS}</p>
        <p className="afl-terms">{AFFILIATE_BONUS_TERMS}</p>
        <p className="afl-terms">{AFFILIATE_BUSINESS_TERMS}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', marginTop: 20 }}>
          {cta}
          <Link href="/partners" style={{ color: 'var(--accent)', fontSize: '.82rem', fontWeight: 600 }}>
            Full program details and comparison →
          </Link>
        </div>
      </section>
    </div>
  )
}
