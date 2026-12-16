// Read model for the signed-in partner. Amounts are integer cents, never a payout instruction.
export type CommissionEntry = {
  created_at: string | null
  commission_amount: number | null
  currency: string | null
  status: string | null
}
export type CommissionDay = { date: string; cents: number }
export type CommissionBalance = { pending: number; approved: number; paid: number; total: number }

const DAY = 86400000
const MAX_CLOCK_SKEW_MS = 5000

export function partnerStatement(rows: CommissionEntry[], brlPerDollar: number, now = Date.now()) {
  if (!Number.isFinite(brlPerDollar) || brlPerDollar <= 0) return null
  const start = (Math.floor(now / DAY) - 29) * DAY
  const days: CommissionDay[] = Array.from({ length: 30 }, (_, i) => ({
    date: new Date(start + i * DAY).toISOString().slice(0, 10),
    cents: 0,
  }))
  const earnings: CommissionBalance = { pending: 0, approved: 0, paid: 0, total: 0 }
  for (const row of rows) {
    const { status, commission_amount: amount } = row
    if (status === 'void' || status === 'clawed_back') continue
    if (status !== 'pending' && status !== 'approved' && status !== 'paid') return null
    const currency = (row.currency ?? 'usd').toLowerCase()
    if (currency !== 'usd' && currency !== 'brl') return null
    if (amount === null || !Number.isSafeInteger(amount)) return null
    const time = Date.parse(row.created_at ?? '')
    // Allow a small DB/app clock difference, never a credit dated tomorrow in UTC.
    if (!Number.isFinite(time) || time > now + MAX_CLOCK_SKEW_MS || time >= start + days.length * DAY) return null
    // Same per-entry conversion as the original dashboard. Never sum mixed currencies.
    const cents = currency === 'brl' ? Math.round(amount / brlPerDollar) : amount
    earnings[status] += cents
    earnings.total += cents
    if (time >= start) days[Math.floor((time - start) / DAY)].cents += cents
  }
  return { days, earnings }
}
