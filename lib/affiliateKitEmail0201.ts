import { createHash } from 'node:crypto'
import { effectiveAffiliateCommissionRate } from '@/lib/affiliateCommission'
import { normalizeAffiliateCode } from '@/lib/affiliateCode'
import { isInternalEmail } from '@/lib/internalAccounts'

export const KIT_START = 'affiliate_kit_started_0201'
export const KIT_CLAIM = 'affiliate_kit_claimed_0201'
export const KIT_WEEK = 7 * 24 * 60 * 60 * 1000

export type Partner = {
  id: string; user_id: string; email: string | null; code: string; status: string
  commission_rate: number; created_at: string
}
export type Profile = { id: string; email: string | null; email_opted_out: boolean | null }
export type Recipient = Partner & { email: string }
export type Groups = { now: string[]; later: string[] }

export function kitId(key: string) {
  const hex = createHash('sha256').update('affiliate-kit-0201:' + key).digest('hex')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32)].join('-')
}

// Sort opaque person IDs once, so even a small odd cohort differs by just one.
export function splitKit(people: Recipient[]): Groups {
  const ids = people.map(p => kitId(p.user_id)).sort()
  const half = Math.ceil(ids.length / 2)
  return { now: ids.slice(0, half), later: ids.slice(half) }
}

export const normalizedEmail = (email?: string | null) => email?.trim().toLowerCase() ?? ''

export function kitRecipients(partners: Partner[], profiles: Profile[], referred: Set<string>, blocked: Set<string>) {
  const owners = new Map(profiles.map(p => [p.id, p]))
  const excluded = new Set(profiles.filter(p => p.email_opted_out !== false || blocked.has(p.id))
    .map(p => normalizedEmail(p.email)))
  const users = new Set<string>()
  for (const p of partners) {
    if (referred.has(p.id)) {
      users.add(p.user_id)
      excluded.add(normalizedEmail(p.email))
    }
  }
  const result: Recipient[] = []
  for (const p of partners) {
    const owner = owners.get(p.user_id)
    const email = normalizedEmail(owner?.email)
    if (!owner || !p.user_id || users.has(p.user_id) || excluded.has(email) ||
        p.status !== 'active' || !normalizeAffiliateCode(p.code) || email !== normalizedEmail(p.email) ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || isInternalEmail(email) ||
        ['den.higgins', 'noelrss21', 'emiliomontinari', 'akajitin'].some(part => email.includes(part))) continue
    users.add(p.user_id)
    excluded.add(email)
    result.push({ ...p, email })
  }
  return result
}

const kitUrl = 'https://www.usekineo.com/affiliate?kit=1'

export function kitEmail(name: unknown, person: Pick<Partner, 'commission_rate' | 'created_at'>) {
  const first = typeof name === 'string' ? name.trim().split(/\s+/)[0] : ''
  const greeting = /^[\p{L}\p{M}'’-]{1,40}$/u.test(first) ? first : 'there'
  const rate = effectiveAffiliateCommissionRate(person.commission_rate, person.created_at)
  const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2 }).format(rate)
  return {
    subject: 'Your first Kineo post is ready',
    text: `Hi ${greeting},

Would your audience save room for pie? We made a short AI cartoon about three bears who ate too much.

Pick one film, download it, and share it with the caption and your link. Everything is here: ${kitUrl}

Your recurring commission stays at ${percent} on eligible Creator and Studio payments. You can check referrals in your Kineo dashboard.

No need to reply. This is a one-time note.

Joseph from Kineo`,
  }
}

// Same light, inline template as send-affiliate-wakeup-1usd. Keep one source for both bodies.
export function kitEmailHtml(letter: ReturnType<typeof kitEmail>) {
  const button = `<a href="${kitUrl}" style="display:inline-block;background:#e9973d;color:#16181c;text-decoration:none;font-weight:700;border-radius:7px;padding:10px 17px">Open my films</a>`
  const paragraphs = letter.text.replace(/[&<>]/g, c => c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;')
    .replace(' ' + kitUrl, '\n\n' + button).split('\n\n')
  return `<div style="max-width:480px;margin:0 auto;padding:20px;background:#fff;color:#16181c;font:16px/1.5 'Segoe UI',Arial,sans-serif">
    ${paragraphs.map(p => `<p style="margin:0 0 14px">${p}</p>`).join('')}
  </div>`
}
