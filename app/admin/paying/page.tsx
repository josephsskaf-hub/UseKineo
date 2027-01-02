// KINEO-ADMIN-CEO-2026-08-03 — /admin/paying: who actually pays us.
//
// The founder asked for "uma página onde mostra os usuários pagos e que tipo
// de plano eles têm". This is that page, and it is deliberately a server
// component: the list is 5 rows, it needs zero interactivity, and rendering it
// on the server means the service-role client never gets anywhere near the
// browser bundle.
//
// PRICES COME FROM lib/pricing VIA app/api/admin/_shared/mrr — never typed by
// hand here. Stored plan → product name → price:
//   starter → Starter $9.90 · basic → Creator $24.90 · pro → Studio $37.90 ·
//   autopilot → Autopilot $299 · autopilot_pilot → $0 (one-off $99, not MRR).
//
// INTERNAL ACCOUNTS (founder + family + test, lib/internalAccounts) are shown
// with an "internal" badge and are EXCLUDED from the MRR totals — they are 2 of
// the 5 non-free plans in prod, so counting them would roughly triple the
// headline number.

import Link from 'next/link'
import type { CSSProperties } from 'react'
import { createClient } from '@/lib/supabase/server'
import { INTERNAL_ACCOUNTS_LABEL, isInternalEmail } from '@/lib/internalAccounts'
import { fetchAllRows, isAdminEmail, serviceClient } from '@/app/api/admin/_shared/db'
// KINEO-CORTESIA-2026-10-03 — cortesia do admin não é pagante nem trial de $1: entra com o plano real (free).
import { maskCourtesyPlans } from '@/lib/courtesy'
import { loadActiveCourtesyGrants } from '@/lib/courtesyStore'
import { PessoaLink } from '@/components/admin/PessoaLink' // KINEO-ADMIN-PESSOA-1910 — o e-mail abre a tela da pessoa
import {
  formatUsd,
  isPaidPlan,
  isTrialPlan,
  mrrForPlan,
  planAccent,
  planBase,
  planLabel,
  type PlanBase,
  // KINEO-MRR-PRECO-PAGO-2026-09-28 — cada linha vale a última fatura PAGA; tabela só sem valor conhecido.
  MRR_PAID_EVENT_NAMES,
  paidMonthlyUsdByUser,
  paidMrrSourceLabel,
  subscriberMrr,
  type MrrSource,
  type PaidAmountEvent,
} from '@/app/api/admin/_shared/mrr'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const CARD: CSSProperties = { background: 'var(--card)', border: '1px solid #1F2530', borderRadius: 20 }

// ── data ────────────────────────────────────────────────────────────────────

interface ProfileRow {
  id: string
  email: string | null
  name: string | null
  plan: string | null
  created_at: string | null
  plan_expires_at: string | null
  signup_country: string | null
  video_credits: number | null
  stripe_subscription_id: string | null
  billing_provider: string | null
}

interface PayingRow {
  email: string
  name: string | null
  plan: string
  planLabelText: string
  accent: string
  trial: boolean
  priceUsd: number
  /** KINEO-MRR-PRECO-PAGO-2026-09-28 — de onde veio o valor da linha: fatura, checkout ou tabela (sem valor pago). */
  priceSource: MrrSource
  createdAt: string | null
  paidAt: string | null
  country: string | null
  videos: number
  lastVideoAt: string | null
  credits: number | null
  active: boolean
  expiresAt: string | null
  provider: string | null
  internal: boolean
}

interface PayingData {
  rows: PayingRow[]
  mrrUsd: number
  /** KINEO-MRR-PRECO-PAGO-2026-09-28 — o mesmo grupo no preço de tabela de hoje, e o rótulo de origem. */
  mrrTableUsd: number
  mrrSourceLabel: string
  payingActive: number
  internalCount: number
  byPlan: Array<{ base: PlanBase; label: string; count: number; priceUsd: number; mrrUsd: number; accent: string }>
}

async function loadPaying(): Promise<PayingData | null> {
  const admin = serviceClient()
  if (!admin) return null

  const [profilesRaw, videos, payEvents, courtesy] = await Promise.all([
    fetchAllRows<ProfileRow>(admin, 'profiles', 'id, email, name, plan, created_at, plan_expires_at, signup_country, video_credits, stripe_subscription_id, billing_provider', undefined, '/admin/paying'
    ),
    fetchAllRows<{ user_id: string | null; created_at: string | null }>(admin, 'videos', 'user_id, created_at', undefined, '/admin/paying'),
    // events.payment_success is the only per-user payment timestamp we store;
    // Stripe would need one API call per customer to beat it.
    // KINEO-MRR-PRECO-PAGO-2026-09-28 — e a metadata (amount/currency/tier) das faturas e do
    // checkout é o que diz quanto cada um PAGA; a tabela de hoje não sabe responder isso.
    fetchAllRows<PaidAmountEvent & { created_at: string | null }>(admin, 'events', 'id, user_id, name, created_at, metadata', { column: 'name', values: [...MRR_PAID_EVENT_NAMES] }, '/admin/paying'
    ),
    loadActiveCourtesyGrants(admin, '/admin/paying'),
  ])
  const profiles = maskCourtesyPlans(profilesRaw, courtesy)
  const paidByUser = paidMonthlyUsdByUser(payEvents)

  const videoCount = new Map<string, number>()
  const lastVideo = new Map<string, string>()
  for (const v of videos) {
    if (!v.user_id) continue
    videoCount.set(v.user_id, (videoCount.get(v.user_id) ?? 0) + 1)
    const prev = lastVideo.get(v.user_id)
    if (v.created_at && (!prev || v.created_at > prev)) lastVideo.set(v.user_id, v.created_at)
  }

  const firstPayment = new Map<string, string>()
  for (const e of payEvents) {
    if (e.name !== 'payment_success') continue
    if (!e.user_id || !e.created_at) continue
    const prev = firstPayment.get(e.user_id)
    if (!prev || e.created_at < prev) firstPayment.set(e.user_id, e.created_at)
  }

  const now = Date.now()
  const rows: PayingRow[] = profiles
    .filter((p) => isPaidPlan(p.plan))
    .map((p) => {
      const expires = p.plan_expires_at
      const active = !expires || new Date(expires).getTime() > now
      // KINEO-MRR-PRECO-PAGO-2026-09-28 — pagante vale a última fatura paga (tabela só sem valor
      // conhecido); trial de $1 segue mostrando a tabela, que é o que VIRA no dia 8.
      const paid = isTrialPlan(p.plan) ? null : subscriberMrr(p.plan, paidByUser.get(p.id))
      return {
        email: p.email ?? '(no email)',
        name: p.name,
        plan: (p.plan ?? '').toLowerCase(),
        planLabelText: planLabel(p.plan),
        accent: planAccent(p.plan),
        trial: isTrialPlan(p.plan),
        priceUsd: paid ? paid.usd : mrrForPlan(p.plan),
        priceSource: paid ? paid.source : 'table',
        createdAt: p.created_at,
        paidAt: firstPayment.get(p.id) ?? null,
        country: p.signup_country,
        videos: videoCount.get(p.id) ?? 0,
        lastVideoAt: lastVideo.get(p.id) ?? null,
        credits: p.video_credits,
        active,
        expiresAt: expires,
        provider: p.billing_provider ?? (p.stripe_subscription_id ? 'stripe' : null),
        internal: isInternalEmail(p.email),
      }
    })
    .sort((a, b) => {
      if (a.internal !== b.internal) return a.internal ? 1 : -1
      return (b.paidAt ?? b.createdAt ?? '').localeCompare(a.paidAt ?? a.createdAt ?? '')
    })

  const byPlanMap = new Map<PlanBase, PayingData['byPlan'][number]>()
  let mrrUsd = 0
  let mrrTableUsd = 0
  const mrrSources = { counted: 0, fromInvoice: 0, fromCheckout: 0, fromTable: 0 }
  let payingActive = 0
  for (const r of rows) {
    if (r.internal || !r.active) continue
    if (r.trial || mrrForPlan(r.plan) <= 0) continue
    payingActive += 1
    mrrUsd += r.priceUsd
    mrrTableUsd += mrrForPlan(r.plan)
    // KINEO-MRR-PRECO-PAGO-2026-09-28 — o rótulo conta de onde veio cada pagante (trial não entra).
    if (!r.trial && mrrForPlan(r.plan) > 0) {
      mrrSources.counted += 1
      if (r.priceSource === 'invoice') mrrSources.fromInvoice += 1
      else if (r.priceSource === 'checkout') mrrSources.fromCheckout += 1
      else mrrSources.fromTable += 1
    }
    const base = planBase(r.plan)
    const existing = byPlanMap.get(base)
    if (existing) {
      existing.count += 1
      existing.mrrUsd += r.priceUsd
    } else {
      byPlanMap.set(base, {
        base,
        label: r.planLabelText.replace(' · trial', '').replace(' · pilot', ''),
        count: 1,
        priceUsd: mrrForPlan(r.plan),
        mrrUsd: r.priceUsd,
        accent: r.accent,
      })
    }
  }

  return {
    rows,
    mrrUsd: Math.round(mrrUsd * 100) / 100,
    mrrTableUsd: Math.round(mrrTableUsd * 100) / 100,
    mrrSourceLabel: paidMrrSourceLabel(mrrSources),
    payingActive,
    internalCount: rows.filter((r) => r.internal).length,
    byPlan: [...byPlanMap.values()].sort((a, b) => b.mrrUsd - a.mrrUsd),
  }
}

// ── formatting ──────────────────────────────────────────────────────────────

function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function flagEmoji(cc: string | null): string {
  if (!cc || cc.length !== 2) return ''
  const A = 0x1f1e6
  return String.fromCodePoint(...[...cc.toUpperCase()].map((c) => A + c.charCodeAt(0) - 65))
}

// ── page ────────────────────────────────────────────────────────────────────

async function DelayedCopies() {
  const db = serviceClient()
  if (!db) return null
  const { data } = await db.from('events').select('id,user_id,session_id,metadata')
    .eq('name','copia_limpa_fila_0101').neq('metadata->>phase','stored')
    .not('metadata->>delayed','is',null).order('created_at').limit(100)
  if (!data?.length) return null
  return <section className="mb-6 rounded-xl border border-amber-500 p-4">
    <h2 className="font-bold">Delayed watermark-free films</h2>
    {data.map(r => <p key={r.id} className="mt-2 break-all text-sm">
      Account {r.user_id} · Film {r.metadata.video || r.session_id} · {r.metadata.phase} · {r.metadata.attempts} attempts
    </p>)}
  </section>
}

async function PayPalReviews() {
  const db = serviceClient()
  if (!db) return null
  const { eachPage, pending } = await import('@/lib/payments/paypalConflict0101')
  const rows: { id: string; created_at: string; user_id: string | null; metadata: Record<string, unknown> }[] = []
  try { await eachPage(() => pending(db), async row => { rows.push(row) }) }
  catch { return <p role="alert">Could not load PayPal reviews.</p> }
  if (!rows.length) return null
  return <section style={CARD} className="p-4 mb-6">
    <h2 className="font-bold">PayPal reviews ({rows.length})</h2>
    <p className="text-sm">Check payment and delivery first. Marking a review resolved only stops reminders.</p>
    {rows.map(row => <form key={row.id} id={row.id} method="post" action="/api/admin/payment-rails" className="my-4">
      <input type="hidden" name="reason" value={String(row.metadata.reason)} />
      <input type="hidden" name="version" value={String(row.metadata.changed_at ?? row.created_at)} />
      <strong>{String(row.metadata.reason)} · {row.user_id ?? 'Account unknown'}</strong>
      <pre className="whitespace-pre-wrap break-all text-xs my-2">{JSON.stringify(row.metadata, null, 2)}</pre>
      <button className="rounded border px-3 py-2" name="review" value={row.id}>Mark resolved</button>
    </form>)}
  </section>
}

export default async function AdminPayingPage() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user || !isAdminEmail(user.email)) {
    return (
      <Shell>
        <div className="rounded-2xl p-8 text-center" style={CARD}>
          <div className="text-5xl mb-3">🔒</div>
          <h1 className="text-xl font-black mb-2" style={{ color: '#F2F4F7' }}>Access denied.</h1>
          <p className="text-sm" style={{ color: '#9AA3B2' }}>Admin only.</p>
        </div>
      </Shell>
    )
  }

  const data = await loadPaying()
  if (!data) {
    return (
      <Shell>
        <div className="rounded-2xl p-8 text-center text-sm" style={{ ...CARD, color: '#9AA3B2' }}>
          Service role not configured on this environment.
        </div>
      </Shell>
    )
  }

  return (
    <Shell>
      <DelayedCopies />
      <PayPalReviews />
      <header className="mb-6">
        <div className="font-black uppercase tracking-widest mb-1" style={{ fontSize: '0.62rem', color: '#5FD4A4' }}>
          Admin · Paying customers
        </div>
        <h1 className="font-black tracking-tight" style={{ fontSize: '1.6rem', color: '#F2F4F7' }}>
          Who pays us
        </h1>
        <p className="text-xs mt-1" style={{ color: '#9AA3B2' }}>
          Active paid plan is the official goal metric (docs/METAS.md). Each row is what that customer
          actually pays (last paid invoice or subscription checkout; BRL at the house rate); the list
          price from lib/pricing appears only when no paid amount is known, marked “tabela”.
          MRR excludes internal accounts ({INTERNAL_ACCOUNTS_LABEL}: {data.internalCount} shown below,
          badged).
        </p>
        <nav className="adm-legacy-nav flex gap-1 mt-4 flex-wrap">
          {[
            { label: '← CEO', href: '/admin' },
            { label: 'Leads', href: '/admin/leads' },
            { label: 'Users', href: '/admin/users' },
            { label: 'Funnel', href: '/admin/funnel' },
            { label: 'Overview', href: '/admin/overview' },
          ].map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="px-3 py-1.5 rounded-lg text-xs font-bold"
              style={{ color: '#9AA3B2' }}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </header>

      {/* MRR per plan */}
      <section className="mb-6 grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
        <div className="rounded-xl p-5" style={{ ...CARD, border: '1px solid rgba(52,211,153,.4)', gridColumn: 'span 2' }}>
          <div className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: '#5FD4A4' }}>
            MRR estimado · planos ativos
          </div>
          <div className="font-black" style={{ fontSize: '2.4rem', lineHeight: 1.1, color: '#5FD4A4' }}>
            {formatUsd(data.mrrUsd)}
          </div>
          <p className="text-xs mt-1" style={{ color: '#9AA3B2' }}>
            {data.payingActive} paying customer{data.payingActive === 1 ? '' : 's'} ·{' '}
            {data.payingActive > 0 ? `ARPU ${formatUsd(data.mrrUsd / data.payingActive)}` : 'no ARPU yet'}
          </p>
          {/* KINEO-MRR-PRECO-PAGO-2026-09-28 — o número é o que cada um paga; a tabela nova fica ao lado, rotulada. */}
          <p className="text-[11px] mt-1" style={{ color: '#9AA3B2' }}>
            Histórico · {data.mrrSourceLabel} · tabela nova {formatUsd(data.mrrTableUsd)}
          </p>
        </div>
        {data.byPlan.length === 0 ? (
          <div className="rounded-xl p-4" style={CARD}>
            <div className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: '#9AA3B2' }}>
              No active plan
            </div>
          </div>
        ) : (
          data.byPlan.map((p) => (
            <div key={p.base} className="rounded-xl p-4" style={{ ...CARD, border: `1px solid ${p.accent}44` }}>
              <div className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: p.accent }}>
                {p.label}
              </div>
              <div className="font-black" style={{ fontSize: '1.7rem', lineHeight: 1.1, color: '#F2F4F7' }}>
                {p.count}
              </div>
              <p className="text-[11px] mt-1.5" style={{ color: '#9AA3B2' }}>
                tabela {formatUsd(p.priceUsd)}/mo → pago {formatUsd(p.mrrUsd)}
              </p>
            </div>
          ))
        )}
      </section>

      {/* Table */}
      <section className="rounded-2xl overflow-x-auto" style={CARD}>
        <table className="w-full text-sm" style={{ borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'var(--card2)' }}>
              {['Customer', 'Plan', 'MRR', 'Signed up', 'Paid on', 'Country', 'Videos', 'Last video', 'Status'].map((h) => (
                <th
                  key={h}
                  className="font-black uppercase tracking-widest"
                  style={{ fontSize: '0.62rem', color: '#9AA3B2', textAlign: 'left', padding: '10px 14px', whiteSpace: 'nowrap' }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 && (
              <tr>
                <td colSpan={9} className="px-5 py-10 text-center text-sm" style={{ color: '#9AA3B2' }}>
                  No paying customers yet.
                </td>
              </tr>
            )}
            {data.rows.map((r) => (
              <tr key={r.email} style={{ borderTop: '1px solid #1F2530', opacity: r.internal ? 0.55 : 1 }}>
                <Td>
                  <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '0.82rem' }}>
                    <PessoaLink email={r.email}>{r.email}</PessoaLink>
                    {r.internal && (
                      <span
                        className="ml-2 rounded px-1.5 py-0.5 text-[10px] font-black uppercase"
                        style={{ background: 'rgba(134,134,139,.15)', color: '#9AA3B2', border: '1px solid #2E3644' }}
                      >
                        internal
                      </span>
                    )}
                  </div>
                  {r.name && <div className="text-[11px]" style={{ color: '#9AA3B2' }}>{r.name}</div>}
                </Td>
                <Td>
                  <span
                    className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold"
                    style={{ background: `${r.accent}1f`, color: r.accent, border: `1px solid ${r.accent}59` }}
                  >
                    {r.planLabelText}
                  </span>
                </Td>
                <Td>
                  <span style={{ color: r.internal || !r.active ? '#9AA3B2' : '#5FD4A4', fontWeight: 700 }}>
                    {r.internal ? `(${formatUsd(r.priceUsd)})` : formatUsd(r.priceUsd)}
                  </span>
                  {/* KINEO-MRR-PRECO-PAGO-2026-09-28 — pagante sem valor pago conhecido mostra a tabela, e diz isso. */}
                  {!r.trial && r.priceSource === 'table' && r.priceUsd > 0 && (
                    <span className="ml-1 text-[10px]" style={{ color: '#FFBF58' }} title="sem fatura nem checkout com valor: mostrando o preço de tabela">
                      tabela
                    </span>
                  )}
                </Td>
                <Td>{fmtDate(r.createdAt)}</Td>
                <Td>{fmtDate(r.paidAt)}</Td>
                <Td>
                  {r.country ? `${flagEmoji(r.country)} ${r.country}` : '—'}
                </Td>
                <Td>{r.videos}</Td>
                <Td>{fmtDate(r.lastVideoAt)}</Td>
                <Td>
                  <span
                    className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold"
                    style={
                      r.active
                        ? { background: 'rgba(52,211,153,.12)', color: '#5FD4A4', border: '1px solid rgba(52,211,153,.35)' }
                        : { background: 'rgba(248,113,113,.12)', color: '#FF8787', border: '1px solid rgba(248,113,113,.35)' }
                    }
                  >
                    {r.active ? 'active' : `expired ${fmtDate(r.expiresAt)}`}
                  </span>
                  {r.trial && (
                    <span className="ml-2 text-[10.5px]" style={{ color: '#9AA3B2' }}>
                      trial · card on file
                    </span>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="text-[11px] mt-3" style={{ color: '#8A93A3' }}>
        &quot;Paid on&quot; is the first events.payment_success for that account — blank means the plan was
        set by a webhook we did not log an event for (older rows). Trials and one-off pilots are excluded from the monthly total.
      </p>
    </Shell>
  )
}

function Td({ children }: { children: React.ReactNode }) {
  return (
    <td style={{ padding: '10px 14px', color: '#F2F4F7', whiteSpace: 'nowrap' }}>{children}</td>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>
      <div className="px-4 sm:px-6 py-7 pb-20 max-w-[1400px] mx-auto">{children}</div>
    </div>
  )
}
