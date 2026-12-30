'use client'

import { useState } from 'react'
import type { CommissionBalance, CommissionDay } from '@/lib/partnerStatement'
import type { PaidView } from '@/lib/affiliatePaidViews'
import { VIEWS_OFFER_PAYOUT_METHODS } from '@/lib/affiliateViewsOffer'
import './partner-overview.css'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const date = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })
const usd = (amount: number) => money.format(amount / 100)
const shortDate = (day: string) => date.format(new Date(day + 'T00:00:00Z'))
const dayLabel = (day: CommissionDay) => shortDate(day.date)

export function PaidViewsCard({ posts }: { posts?: PaidView[] }) {
  if (!posts?.length) return null
  return (
    <section className="kpartner-funnel kpartner-views" aria-label="Paid views">
      <h2>Paid views</h2>
      {posts.map(post => (
        <article key={post.url}>
          <div className="kpartner-split">
            <a href={post.url} target="_blank" rel="noopener noreferrer" title={post.url}>
              {post.platform} post <span aria-hidden="true">↗</span>
            </a>
            <p>Posted {shortDate(post.postedOn)}</p>
          </div>
          {post.views !== null && post.seenOn && post.amountUsd !== null ? (
            <>
              <div className="kpartner-split">
                <span>{post.views.toLocaleString('en-US')} {post.views === 1 ? 'view' : 'views'} · {shortDate(post.seenOn)}</span>
                <strong>{money.format(post.amountUsd)} of {money.format(post.capUsd)}</strong>
              </div>
              <div className="kpartner-meter" aria-hidden="true">
                <div style={{ width: Math.min(100, post.amountUsd / post.capUsd * 100) + '%' }} />
              </div>
            </>
          ) : <p>Views are counted on {shortDate(post.countOn)}.</p>}
          {post.status === 'paid' && post.paidOn && post.amountUsd !== null ? (
            <strong className="kpartner-settled">Paid {shortDate(post.paidOn)} · {money.format(post.amountUsd)}</strong>
          ) : post.status === 'final' ? (
            <p>Final count confirmed.{post.amountUsd ? ' We pay by ' + VIEWS_OFFER_PAYOUT_METHODS + ' with your commission.' : ''}</p>
          ) : (
            <p>{post.views !== null && <>Final count {shortDate(post.countOn)}. </>}Send us your analytics screenshot that day; we pay by {VIEWS_OFFER_PAYOUT_METHODS} with your commission.</p>
          )}
        </article>
      ))}
    </section>
  )
}

function CommissionCurve({ days }: { days: CommissionDay[] }) {
  const [period, setPeriod] = useState<7 | 30>(30)
  const [selected, setSelected] = useState<number | null>(null)
  const windowDays = days.slice(-period)
  let sum = 0
  const totals = windowDays.map(day => sum += day.cents)
  const min = Math.min(0, ...totals)
  const span = Math.max(1, Math.max(0, ...totals) - min)
  const x = (i: number) => 100 * i / (period - 1)
  const y = (i: number) => 91 - 82 * (totals[i] - min) / span
  const line = totals.map((_, i) => x(i) + ',' + y(i)).join(' ')
  const point = selected ?? (period - 1)
  const current = windowDays[point]
  const summary = dayLabel(current) + ' · ' + usd(current.cents) + ' that day'
  const empty = windowDays.every(d => d.cents === 0)
  return (
    <div className="kpartner-chart">
      <div className="kpartner-split">
        <h2>New commissions</h2>
        <div className="kpartner-period" role="group" aria-label="Commission period">
          {([7, 30] as const).map(n => <button key={n} type="button" aria-label={'Last ' + n + ' days'}
            aria-pressed={period === n} onClick={() => { setPeriod(n); setSelected(null) }}>{n}D</button>)}
        </div>
      </div>
      <div className="kpartner-figure" aria-live="polite">{usd(sum)} <small>USD</small></div>
      {empty ? (
        <p className="kpartner-empty">No new commissions in these {period} days. Use a separate link for each post to see what brings customers in.</p>
      ) : (
        <div className="kpartner-plot" dir="ltr">
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs><linearGradient x1="0" x2="0" y1="0" y2="1" id="kpartner-fill">
              <stop stopColor="currentColor" stopOpacity=".29" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
            </linearGradient></defs>
            <path d="M0 9H100M0 50H100M0 91H100" stroke="currentColor" opacity=".17" vectorEffect="non-scaling-stroke" strokeDasharray="3 4" />
            <polygon points={'0,100 ' + line + ' 100,100'} fill="url(#kpartner-fill)" />
            <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          <span className="kpartner-dot" style={{ left: x(point) + '%', top: y(point) + '%' }} />
          <input type="range" min="0" max={period-1} value={point} aria-label="Cumulative commissions by day"
            aria-valuetext={summary + ', ' + usd(totals[point]) + ' cumulative'}
            onChange={e => setSelected(Number(e.target.value))} />
        </div>
      )}
      <div className="kpartner-split kpartner-caption">
        <span>{dayLabel(windowDays[0])} – {dayLabel(windowDays[period-1])} · UTC</span>
        {!empty && (selected == null ? <span>Drag for daily totals</span> :
          <button type="button" onClick={() => setSelected(null)} aria-label={summary + '. Clear selection'}>{dayLabel(current)} · {usd(current.cents)} ×</button>)}
      </div>
    </div>
  )
}

type Props = {
  rate: string
  days?: CommissionDay[]
  balance?: CommissionBalance
  paid?: number
  copy: () => void
  copied: boolean
  destination: string
  link: string
}

export default function PartnerOverview({ rate, days, balance, paid, copy, copied, destination, link }: Props) {
  return (
    <div className="kpartner-overview">
      <header className="kpartner-split kpartner-intro">
        <div><h1>Affiliate dashboard</h1>
          <p><strong>{rate} recurring</strong> on eligible subscription payments</p>
        </div>
        {link && <div className="kpartner-actions">
          <button type="button" className="kpartner-primary" onClick={copy} aria-live="polite" title={'Copy link to ' + destination}>
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="m10 14 4-4m-6 0-2 2a4.25 4.25 0 0 0 6 6l2-2m2-2 2-2a4.25 4.25 0 0 0-6-6l-2 2" />
            </svg>{copied ? 'Link copied' : 'Copy my link'}
          </button>
          <a href="#affiliate-post-name">Link for a post <span aria-hidden="true">↗</span></a>
        </div>}
      </header>
      {balance && days?.length === 30 ? (
        <section className="kpartner-money" aria-label="Your commissions">
          <CommissionCurve days={days} />
          <div className="kpartner-all">
            <div className="kpartner-split"><h2>All commissions</h2><b>{usd(balance.total)}</b></div>
            <dl>{([['pending','Pending'],['approved','Approved'],['paid','Paid out']] as const).map(([id, label]) => (
              <div key={id}><dt>{label}</dt><dd>{usd(balance[id])}</dd></div>
            ))}</dl>
            <div className="kpartner-split kpartner-foot">
              <span>{paid == null ? 'All time' : paid.toLocaleString('en-US') + (paid === 1 ? ' paid customer' : ' paid customers') + ' · all time'}</span>
              <a href="#affiliate-statement">Statement <span aria-hidden="true">↓</span></a>
            </div>
          </div>
        </section>
      ) : <p className="kpartner-error" role="status">Commission totals unavailable. Refresh to try again.</p>}
    </div>
  )
}
