'use client'

// Affiliate self-serve page. Fetches /api/affiliate/me and renders one of four
// states: not-an-affiliate (apply CTA), pending, active (link + KPIs + recent
// commissions), or suspended. Presentation follows the active site theme.
// Amounts arrive in CENTS and are divided by 100 for display.
//
// PUSH #101 — two changes:
// 1. TELEMETRY. Applying was a completely blind funnel step on the client.
//    app/api/affiliate/apply/route.ts:88-93,117-122 writes
//    `affiliate_application_submitted` server-side, but ONLY when the request
//    reaches the handler AND succeeds — a click that 401s, network-fails or
//    500s left no trace anywhere, so "how many people press Apply and don't
//    end up with a link" was unanswerable. The client events below close that.
// 2. THE MOMENT AFTER APPLY. Since apply/route.ts:110 creates the row as
//    'active', the click that used to buy a "we'll review it" wait now buys a
//    working link. That is peak intent and it was being spent on a KPI grid of
//    zeros. `justApplied` turns it into one concrete next action: send the
//    link to one person, right now, with one tap.

import { useEffect, useRef, useState } from 'react'
import { AFFILIATE_BONUS_TERMS, AFFILIATE_BUSINESS_TERMS, AFFILIATE_COMMISSION_PCT, AFFILIATE_PAYOUT_TERMS } from '@/lib/affiliateCommission' // KINEO-BUSINESS-84-2026-10-09
import Link from 'next/link'
import { AFFILIATE_PRESENTATION_CSS } from '@/lib/ui/affiliatePresentation'
import { trackEvent } from '@/lib/analytics'
import {
  AFFILIATE_DESTINATIONS,
  RECOMMENDED_AFFILIATE_DESTINATION,
  AFFILIATE_POST_TAG_MAX,
  buildAffiliatePostShareLink,
  buildAffiliateShareLink,
  getAffiliateDestination,
  slugifyAffiliatePostName,
  type AffiliateDestinationKey,
  type AffiliateTrafficOrigin,
} from '@/lib/affiliateDestinations'
import {
  buildAffiliateWidgetEmbedUrl,
  buildAffiliateWidgetSnippet,
} from '@/lib/growth/affiliateWidget'
import { resolveAffiliateNextMission } from '@/lib/growth/affiliateNextMission'
// KINEO-AFILIADOS-FABLE-0912 — a entrada do programa (quem ainda não é afiliado) virou uma página de verdade.
import AffiliateProgramLanding from '@/components/affiliate/AffiliateProgramLanding'

// KINEO-ORFAOS-CLIQUE-2026-08-14 — este helper era `fetch('/api/events')` cru,
// sem `session_id`, e os quatro helpers desta família nasceram um do outro por
// cópia (o de AutopilotClient diz, no próprio comentário, "mesmo padrão de
// app/(dashboard)/affiliate/page.tsx"). O efeito é o mesmo de 25/07 no
// PostVideoPaywall e o mesmo que as 11h de hoje acharam em /examples: TODO
// funil da operação agrupa por sessão, então estes eventos existem no banco e
// não existem em nenhuma leitura — a superfície aparece como morta e é
// despriorizada. Medido: 22 eventos e 8 pessoas em /affiliate, 100% órfãos, o
// último hoje 18:55Z. `trackEvent` anexa `session_id` (o MESMO id que o route
// handler lê do cookie) mais UTMs de first-touch. Nenhum nome de evento muda.
function trackAffiliateEvent(name: string, metadata?: Record<string, unknown>): void {
  try {
    void trackEvent(name, { source: 'affiliate_dashboard', ...(metadata ?? {}) })
  } catch {
    // ignore — tracking must never throw into the affiliate dashboard
  }
}

interface Commission {
  created_at: string | null
  type: string | null
  amount_gross: number
  commission_amount: number
  currency: string | null
  status: string | null
}

interface AffiliateMe {
  isAffiliate: boolean
  // KINEO-AFILIADOS-FABLE-0912 — desconto do 1º mês (fonte: AFFILIATE_COUPON_PERCENT, no servidor) e filmes prontos na conta do próprio afiliado.
  offer?: { first_month_percent?: number }
  own_films?: number | null
  affiliate?: {
    code: string
    status: string
    commission_rate: number
    coupon_code: string | null
  }
  link?: string
  stats?: { clicks: number; signups: number; paid: number }
  earnings?: { pending: number; approved: number; paid: number; total: number }
  recent?: Commission[]
  // KINEO-AFILIADO-POR-POST-1610 — "Your links": por post (`&p=`) e origem, 30 dias, só contagens.
  links?: AffiliateLinks | { available: false }
  // KINEO-PARTNERS-PACOTE-2026-10-03 — pacote de demonstração (cortesia em 2 etapas).
  partner_pack?: {
    available: boolean
    live?: boolean
    stage?: 0 | 1 | 2
    post_status?: 'none' | 'pending' | 'approved' | 'rejected'
    post_url?: string | null
    courtesy_ends_at?: string | null
    stage1_credits?: number
    stage2_credits?: number
    days?: number
  }
}

interface LinkCounts {
  clicks: number
  signups: number
  first_film: number
  paid: number
}

interface AffiliateLinks {
  available: true
  window_days: number
  rows: Array<LinkCounts & { post: string | null; origin: AffiliateTrafficOrigin }>
  others: LinkCounts | null
  untracked: LinkCounts
  totals: LinkCounts
  robots_excluded: number
}

const ORIGIN_LABEL: Record<AffiliateTrafficOrigin, string> = {
  tiktok: 'TikTok',
  youtube: 'YouTube',
  instagram: 'Instagram',
  x: 'X',
  other: 'Other / direct',
}

const CYAN = 'var(--accent)'
const TEXT = 'var(--text)'
const MUTED = 'var(--muted)'
const GREEN = 'var(--accent)'
const CARD = 'var(--card)'
const BORDER = '1px solid var(--border)'
function dollars(cents: number, currency = 'usd'): string {
  const sym = currency && currency.toLowerCase() !== 'usd' ? '' : '$'
  const amount = (cents / 100).toFixed(2)
  return sym ? `${sym}${amount}` : `${amount} ${currency?.toUpperCase()}`
}

function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return iso
  }
}

const STATUS_BADGE: Record<string, { bg: string; color: string }> = {
  pending: { bg: 'color-mix(in srgb,var(--warning) 10%,var(--card))', color: 'var(--warning)' },
  approved: { bg: 'var(--accent-soft)', color: GREEN },
  paid: { bg: 'var(--accent-soft)', color: CYAN },
  clawed_back: { bg: 'color-mix(in srgb,var(--danger) 10%,var(--card))', color: 'var(--danger)' },
}

function StatusBadge({ status }: { status: string | null }) {
  const s = (status ?? '').toLowerCase()
  const style = STATUS_BADGE[s] ?? { bg: 'var(--card2)', color: MUTED }
  return (
    <span
      className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full"
      style={{ background: style.bg, color: style.color }}
    >
      {status ?? '—'}
    </span>
  )
}

// KINEO-PARTNERS-PACOTE-2026-10-03 — o cartão do pacote de demonstração. Só aparece quando o parceiro já recebeu a
// etapa 1 (o admin dá, ou a entrada dá com PARTNER_PACK_LIVE). Etapa 2 = registrar 1 post público com o link/cupom;
// o admin confere e aprova. Sem promessa de ganho: o texto fala do que ele cria, não do que ele vai receber.
function PartnerPackCard({ pack, onSaved }: { pack: NonNullable<AffiliateMe['partner_pack']>; onSaved: () => void }) {
  const [url, setUrl] = useState(pack.post_url ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!pack.available || !pack.stage) return null
  const stage2 = pack.stage2_credits ?? 0
  const save = async () => {
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      const r = await fetch('/api/affiliate/partner-post', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) })
      const j = (await r.json().catch(() => ({}))) as { error?: string }
      if (!r.ok) setError(j.error ?? 'Could not save the link.')
      else onSaved()
    } finally {
      setSaving(false)
    }
  }
  return (
    <div data-testid="partner-pack-card" className="rounded-2xl p-5 mb-6" style={{ background: CARD, border: BORDER }}>
      <div className="font-black uppercase tracking-widest mb-1" style={{ fontSize: '0.62rem', color: CYAN }}>Kineo Partners · demo pack {pack.stage}/2</div>
      <p className="text-sm" style={{ color: TEXT, lineHeight: 1.5 }}>
        {pack.stage === 2
          ? 'Both stages of your demo pack are in your account. Keep creating and posting with your link or coupon.'
          : `Your demo credits are in your account${pack.courtesy_ends_at ? ` until ${fmtDate(pack.courtesy_ends_at)}` : ''}, with the Creator engines unlocked. Post one public video made with Kineo that shows your link or coupon, paste the post link here, and after a quick review you get ${stage2} more credits.`}
      </p>
      {pack.stage === 1 && (
        pack.post_status === 'pending' ? (
          <p className="text-xs mt-3" style={{ color: MUTED }}>Post received — waiting for review: <a href={pack.post_url ?? '#'} target="_blank" rel="noreferrer noopener" style={{ color: CYAN }}>{pack.post_url}</a></p>
        ) : (
          <div className="flex gap-2 mt-3 flex-wrap">
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.tiktok.com/@you/video/…" className="flex-1 rounded-xl px-3 py-2 text-sm" style={{ minWidth: 220, background: 'var(--card2)', border: BORDER, color: TEXT }} />
            <button type="button" onClick={() => void save()} disabled={saving || !url.trim()} className="rounded-xl px-4 py-2 text-sm font-black" style={{ background: CYAN, color: '#0b0b0d', opacity: saving || !url.trim() ? 0.5 : 1 }}>
              {saving ? 'Saving…' : 'Send post link'}
            </button>
          </div>
        )
      )}
      {pack.post_status === 'rejected' && pack.stage === 1 && <p className="text-xs mt-2" style={{ color: 'var(--warning)' }}>The last link could not be approved (it must be public and show your link or coupon). You can send another one.</p>}
      {error && <p className="text-xs mt-2" style={{ color: 'var(--warning)' }}>{error}</p>}
    </div>
  )
}

// KINEO-AFILIADO-POR-POST-1610 — gerador do link por post: o parceiro dá um nome curto ("tiktok 1"), a página monta
// o link do destino escolhido + `&p=tiktok-1` e copia. O nome vira só [a-z0-9-], até 24 caracteres (o servidor
// descarta qualquer outra forma), e é por ele que a tabela "Your links" separa cada post.
function PostLinkGenerator({
  baseLink,
  destinationKey,
  destinationLabel,
}: {
  baseLink: string
  destinationKey: AffiliateDestinationKey
  destinationLabel: string
}) {
  const [name, setName] = useState('')
  const [copied, setCopied] = useState(false)
  const tag = slugifyAffiliatePostName(name)
  const link = tag ? buildAffiliatePostShareLink(baseLink, destinationKey, tag) : ''
  async function copy() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      trackAffiliateEvent('affiliate_post_link_copied', { destination: destinationKey, post_tag_length: tag?.length ?? 0 })
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // O campo continua selecionável à mão quando o navegador bloqueia a área de transferência.
    }
  }
  return (
    <div data-testid="affiliate-post-link-generator" className="rounded-xl p-4 mt-4" style={{ background: 'var(--card2)', border: BORDER }}>
      <label htmlFor="affiliate-post-name" className="block text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: CYAN }}>
        One link per post
      </label>
      <p className="text-xs mb-3" style={{ color: MUTED, lineHeight: 1.5 }}>
        Name this post and use its own link, so &ldquo;Your links&rdquo; below shows which post brought people in. Same
        page ({destinationLabel}), same 90-day attribution.
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          id="affiliate-post-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setCopied(false)
          }}
          placeholder="Name this post — e.g. tiktok 1"
          maxLength={60}
          className="sm:w-56 rounded-xl px-3 py-2.5 text-xs"
          style={{ background: CARD, border: BORDER, color: TEXT, outline: 'none', fontFamily: 'inherit' }}
        />
        <input
          readOnly
          aria-label="Link for this post"
          value={link || 'Type a name to build the link'}
          onFocus={(e) => e.currentTarget.select()}
          className="flex-1 rounded-xl px-3 py-2.5 text-xs"
          style={{ background: CARD, border: BORDER, color: link ? TEXT : MUTED, outline: 'none', fontFamily: 'inherit', minWidth: 0 }}
        />
        <button
          type="button"
          onClick={() => void copy()}
          disabled={!link}
          aria-live="polite"
          className="rounded-xl px-5 py-2.5 text-xs font-black"
          style={{ background: 'var(--indigo)', color: 'var(--on-accent)', border: 'none', whiteSpace: 'nowrap', cursor: link ? 'pointer' : 'default', opacity: link ? 1 : 0.5 }}
        >
          {copied ? '✓ Copied!' : 'Copy post link'}
        </button>
      </div>
      <p className="text-[10px] mt-2 mb-0" style={{ color: MUTED, lineHeight: 1.5 }}>
        {tag ? <>Post name in the link: <strong style={{ color: TEXT }}>{tag}</strong>. </> : null}
        Letters, numbers and dashes only, up to {AFFILIATE_POST_TAG_MAX} characters.
      </p>
    </div>
  )
}

// KINEO-AFILIADO-POR-POST-1610 — "Your links": por post e origem, só contagens (nunca quem se cadastrou).
function YourLinksTable({ links }: { links: AffiliateMe['links'] }) {
  if (!links) return null
  // No celular (< sm) a coluna "From" dobra para baixo do nome do post: as 4 contagens cabem em 390px sem rolar.
  const cell = 'px-2 sm:px-3 py-2 text-right tabular-nums'
  const first = 'px-2 sm:px-3 py-2'
  const fromCol = 'hidden sm:table-cell px-3 py-2'
  const n = (v: number) => v.toLocaleString('en-US')
  if (!links.available) {
    return (
      <section data-testid="affiliate-your-links" className="mb-6">
        <h2 className="font-black tracking-tight mb-3" style={{ fontSize: '0.85rem', color: MUTED, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Your links
        </h2>
        <p className="text-xs rounded-2xl p-4" style={{ background: CARD, border: BORDER, color: MUTED }}>
          Per-post numbers are temporarily unavailable. Your totals above are not affected — try again in a few minutes.
        </p>
      </section>
    )
  }
  const extraRows: Array<{ key: string; label: string; origin: string; counts: LinkCounts }> = []
  if (links.others) extraRows.push({ key: 'others', label: 'All other posts', origin: '—', counts: links.others })
  if (links.untracked.signups > 0) {
    extraRows.push({ key: 'untracked', label: 'Not linked to a post', origin: '—', counts: links.untracked })
  }
  const empty = links.rows.length === 0 && extraRows.length === 0
  return (
    <section data-testid="affiliate-your-links" className="mb-6">
      <h2 className="font-black tracking-tight mb-1" style={{ fontSize: '0.85rem', color: MUTED, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        Your links · last {links.window_days} days
      </h2>
      <p className="text-xs mb-3" style={{ color: MUTED, lineHeight: 1.5 }}>
        Where your visitors came from: each post you named and the site that sent them.
      </p>
      <div className="rounded-2xl overflow-x-auto" style={{ background: CARD, border: BORDER }}>
        <table className="w-full text-left text-xs">
          <thead>
            <tr style={{ color: MUTED }}>
              <th className={`${first} font-bold`}>Post</th>
              <th className={`${fromCol} font-bold`}>From</th>
              <th className={`${cell} font-bold`}>Visits</th>
              <th className={`${cell} font-bold`}>Signups</th>
              <th className={`${cell} font-bold`}>
                <span className="hidden sm:inline">Made a 1st film</span>
                <span className="sm:hidden">1st film</span>
              </th>
              <th className={`${cell} font-bold`}>Paid</th>
            </tr>
          </thead>
          <tbody>
            {links.rows.map((r) => (
              <tr key={`${r.post ?? ''}|${r.origin}`} style={{ borderTop: BORDER, color: TEXT }}>
                <td className={`${first} font-bold`} style={{ color: r.post ? TEXT : MUTED, wordBreak: 'break-all' }}>
                  {r.post ?? '(no post name)'}
                  <span className="sm:hidden block font-normal text-[10px]" style={{ color: MUTED }}>{ORIGIN_LABEL[r.origin] ?? ORIGIN_LABEL.other}</span>
                </td>
                <td className={fromCol}>{ORIGIN_LABEL[r.origin] ?? ORIGIN_LABEL.other}</td>
                <td className={cell}>{n(r.clicks)}</td>
                <td className={cell}>{n(r.signups)}</td>
                <td className={cell}>{n(r.first_film)}</td>
                <td className={`${cell} font-black`} style={{ color: r.paid > 0 ? GREEN : TEXT }}>{n(r.paid)}</td>
              </tr>
            ))}
            {extraRows.map((r) => (
              <tr key={r.key} style={{ borderTop: BORDER, color: MUTED }}>
                <td className={`${first} italic`}>{r.label}</td>
                <td className={fromCol}>{r.origin}</td>
                <td className={cell}>{n(r.counts.clicks)}</td>
                <td className={cell}>{n(r.counts.signups)}</td>
                <td className={cell}>{n(r.counts.first_film)}</td>
                <td className={cell}>{n(r.counts.paid)}</td>
              </tr>
            ))}
            {empty ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center" style={{ color: MUTED }}>
                  No visits in the last {links.window_days} days yet — name your next post above and share its link.
                </td>
              </tr>
            ) : (
              <tr style={{ borderTop: BORDER, color: TEXT }}>
                <td className={`${first} font-black`}>Total</td>
                <td className={fromCol} />
                <td className={`${cell} font-black`}>{n(links.totals.clicks)}</td>
                <td className={`${cell} font-black`}>{n(links.totals.signups)}</td>
                <td className={`${cell} font-black`}>{n(links.totals.first_film)}</td>
                <td className={`${cell} font-black`}>{n(links.totals.paid)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p data-testid="affiliate-your-links-footnote" className="text-[11px] mt-2 mb-0" style={{ color: MUTED, lineHeight: 1.55 }}>
        Visits are people, not page loads: robots and link previews are excluded
        {links.robots_excluded > 0 ? ` (${n(links.robots_excluded)} removed)` : ''}, and reopening the link in the same
        browser counts once. A signup belongs to the first partner link the person clicked, for 90 days. Links shared
        without a name show as &ldquo;(no post name)&rdquo;; signups through your coupon, or from before per-post
        tracking, show as &ldquo;Not linked to a post&rdquo;. Only counts are shown here — never who signed up.
      </p>
    </section>
  )
}

// KINEO-AFILIADOS-FABLE-0912 — a régua do programa no topo do painel: gente que FEZ FILME e gente que PAGOU, não clique.
// Lê os mesmos totais de 30 dias de "Your links" (readAffiliateLinkStats); sem eles, o bloco não aparece (nada inventado).
function FunnelStrip({ links }: { links: AffiliateMe['links'] }) {
  if (!links || !links.available) return null
  const t = links.totals
  const n = (v: number) => v.toLocaleString('en-US')
  const rate = (part: number, whole: number, of: string) => (whole > 0 ? `${Math.round((part / whole) * 100)}% of ${of}` : '—')
  const steps = [
    { label: 'Visits', value: t.clicks, note: 'people who opened your link', strong: false },
    { label: 'Signups', value: t.signups, note: rate(t.signups, t.clicks, 'visits'), strong: false },
    { label: 'Made a 1st film', value: t.first_film, note: rate(t.first_film, t.signups, 'signups'), strong: true },
    { label: 'Paid', value: t.paid, note: rate(t.paid, t.signups, 'signups'), strong: true },
  ]
  return (
    <section data-testid="affiliate-funnel-strip" className="rounded-2xl p-5 mb-4" style={{ background: CARD, border: BORDER }} aria-label="From your posts to paying customers">
      <div className="text-[10px] font-black uppercase tracking-[.16em] mb-3" style={{ color: CYAN }}>
        From your posts to paying customers · last {links.window_days} days
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {steps.map((s) => (
          <div key={s.label} className="rounded-xl px-3 py-3" style={{ background: s.strong ? 'var(--accent-soft)' : 'var(--card2)', border: BORDER }}>
            <div className="text-[10px] font-black uppercase tracking-wider" style={{ color: s.strong ? CYAN : MUTED }}>{s.label}</div>
            <div className="font-black tabular-nums" style={{ fontSize: '1.7rem', lineHeight: 1.15, color: TEXT }}>{n(s.value)}</div>
            <div className="text-[11px]" style={{ color: MUTED }}>{s.note}</div>
          </div>
        ))}
      </div>
      <p className="text-xs mt-3 mb-0" style={{ color: MUTED, lineHeight: 1.5 }}>
        The two highlighted numbers are the ones that pay: a person who makes a first film is the one who subscribes.
      </p>
    </section>
  )
}

// KINEO-AFILIADOS-FABLE-0912 — o post que vende mostra um filme feito aqui. `own_films` vem de /api/affiliate/me
// (contagem de vídeos `completed` da própria conta); nulo = não deu para contar, e o cartão não aparece.
function OwnFilmCard({ ownFilms }: { ownFilms: number | null | undefined }) {
  if (typeof ownFilms !== 'number') return null
  const none = ownFilms === 0
  return (
    <section data-testid="affiliate-own-film-card" className="rounded-2xl p-5 mb-4 flex flex-col sm:flex-row sm:items-center gap-4" style={{ background: CARD, border: BORDER }}>
      <div className="flex-1">
        <div className="text-[10px] font-black uppercase tracking-[.16em] mb-1" style={{ color: CYAN }}>
          {none ? 'Step one · make the film you will post' : `Your films · ${ownFilms.toLocaleString('en-US')} ready`}
        </div>
        <p className="text-sm" style={{ color: TEXT, lineHeight: 1.5, margin: 0 }}>
          {none
            ? 'A bare link brings visits. A film your audience just watched brings customers. Make one on a topic they already follow, then post it with your link or coupon.'
            : 'Post one of the films you already made, with your link in the description or your coupon said out loud. A film your audience just watched sells better than a bare link.'}
        </p>
      </div>
      <Link
        href={none ? '/generate' : '/library'}
        onClick={() => trackAffiliateEvent('affiliate_own_film_cta_clicked', { own_films: ownFilms })}
        className="rounded-xl px-5 py-2.5 text-sm font-black text-center"
        style={{ background: none ? 'var(--indigo)' : 'var(--accent-soft)', color: none ? 'var(--on-accent)' : CYAN, border: BORDER, textDecoration: 'none', whiteSpace: 'nowrap' }}
      >
        {none ? 'Make your first film' : 'Open your Library'}
      </Link>
    </section>
  )
}

function Kpi({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: CARD, border: BORDER }}>
      <div className="text-[10px] font-black uppercase tracking-[.14em] mb-2" style={{ color: accent ?? MUTED }}>
        {label}
      </div>
      <div className="font-black" style={{ fontSize: '1.6rem', lineHeight: 1.1, color: accent ?? TEXT }}>
        {value}
      </div>
    </div>
  )
}

export default function AffiliatePage() {
  const [data, setData] = useState<AffiliateMe | null>(null)
  const [loading, setLoading] = useState(true)
  const [authRequired, setAuthRequired] = useState(false)
  const [applying, setApplying] = useState(false)
  const [copied, setCopied] = useState(false)
  const [couponCopied, setCouponCopied] = useState(false)
  const [copiedAsset, setCopiedAsset] = useState<'caption' | 'spoken' | 'widget' | null>(null)
  const [missionCopied, setMissionCopied] = useState(false)
  const [selectedDestinationKey, setSelectedDestinationKey] =
    useState<AffiliateDestinationKey>(RECOMMENDED_AFFILIATE_DESTINATION)
  // PUSH #101 — true only for the render right after a successful apply in
  // THIS session, so the "your link is live, use it now" block is a moment and
  // not permanent dashboard furniture.
  const [justApplied, setJustApplied] = useState(false)
  const firstClickMissionTracked = useRef(false)
  const nextMissionTracked = useRef<string | null>(null)
  const nextMission = resolveAffiliateNextMission(data?.stats)

  async function load() {
    try {
      const res = await fetch('/api/affiliate/me', { cache: 'no-store' })
      if (res.ok) {
        const json = (await res.json()) as AffiliateMe
        setData(json)
        setAuthRequired(false)
      } else if (res.status === 401) {
        // KINEO-AFILIADOS-FABLE-0912 — o 401 traz só a oferta pública (desconto do 1º mês) para a entrada deslogada.
        const json = (await res.json().catch(() => null)) as Pick<AffiliateMe, 'offer'> | null
        if (json?.offer) setData({ isAffiliate: false, offer: json.offer })
        setAuthRequired(true)
      }
    } catch {
      /* silent */
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const active = data?.affiliate?.status?.toLowerCase() === 'active'
    const zeroClicks = data?.stats?.clicks === 0
    if (!active || !zeroClicks || firstClickMissionTracked.current) return
    firstClickMissionTracked.current = true
    trackAffiliateEvent('affiliate_first_click_mission_viewed', {
      link_visits: 0,
      just_applied: justApplied,
    })
  }, [data, justApplied])

  useEffect(() => {
    const active = data?.affiliate?.status?.toLowerCase() === 'active'
    if (!active || !nextMission || nextMissionTracked.current === nextMission.stage) return
    nextMissionTracked.current = nextMission.stage
    trackAffiliateEvent('affiliate_next_mission_viewed', {
      stage: nextMission.stage,
      action: nextMission.action,
      destination: nextMission.destination,
      link_visits: data?.stats?.clicks ?? null,
      attributed_signups: data?.stats?.signups ?? null,
      paid_customers: data?.stats?.paid ?? null,
    })
  }, [data, nextMission])

  async function apply() {
    setApplying(true)
    trackAffiliateEvent('affiliate_apply_clicked')
    try {
      const response = await fetch('/api/affiliate/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (response.status === 401) {
        trackAffiliateEvent('affiliate_apply_failed', { reason: 'unauthenticated', http_status: 401 })
        setAuthRequired(true)
        return
      }
      if (!response.ok) {
        trackAffiliateEvent('affiliate_apply_failed', { reason: 'http_error', http_status: response.status })
        return
      }
      const json = (await response.json().catch(() => null)) as { status?: string } | null
      trackAffiliateEvent('affiliate_apply_succeeded', { status: json?.status ?? null })
      setJustApplied(true)
      await load()
    } catch {
      trackAffiliateEvent('affiliate_apply_failed', { reason: 'network_error' })
    } finally {
      setApplying(false)
    }
  }

  async function copyLink() {
    const link = buildAffiliateShareLink(data?.link ?? '', selectedDestinationKey)
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      trackAffiliateEvent('affiliate_link_copied', {
        just_applied: justApplied,
        destination: selectedDestinationKey,
        first_click_mission: data?.stats?.clicks === 0,
      })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked — ignore */
    }
  }

  const wrap = 'affiliate-workspace px-4 sm:px-6 py-7 pb-28 md:pb-20 mx-auto'

  if (loading) {
    return (
      <div className={wrap}>
        <style dangerouslySetInnerHTML={{ __html: AFFILIATE_PRESENTATION_CSS }} />
        <div className="rounded-2xl" style={{ background: CARD, border: BORDER, height: 180 }} />
      </div>
    )
  }

  // ── Not signed in, or signed in and not an affiliate yet → the program page ──
  // KINEO-AFILIADOS-FABLE-0912 — as duas entradas eram um cartão com emoji; agora são a mesma página do programa,
  // com o botão certo para cada caso (criar conta, ou "Apply to become an affiliate").
  if (authRequired || !data || !data.isAffiliate) {
    const pct = data?.offer?.first_month_percent
    return (
      <div className={wrap}>
        <style dangerouslySetInnerHTML={{ __html: AFFILIATE_PRESENTATION_CSS }} />
        <AffiliateProgramLanding
          signedIn={!authRequired}
          applying={applying}
          onApply={apply}
          firstMonthPercent={typeof pct === 'number' && pct > 0 && pct < 100 ? pct : null}
        />
      </div>
    )
  }

  const a = data.affiliate!
  const status = (a.status ?? '').toLowerCase()

  // ── Pending ──────────────────────────────────────────────────────────────
  // PUSH #101 — LEGACY ONLY. New rows are created 'active'
  // (app/api/affiliate/apply/route.ts:110), so this branch is now only
  // reachable by affiliates who applied before that change and were never
  // approved in /admin/affiliates. The copy stays accurate FOR THEM (their
  // link genuinely is dead until an admin flips the status —
  // app/a/[code]/route.ts:38), so it is deliberately left as-is rather than
  // deleted. Delete this branch only after backfilling those rows to 'active'.
  if (status === 'pending') {
    return (
      <div className={wrap}>
      <style dangerouslySetInnerHTML={{ __html: AFFILIATE_PRESENTATION_CSS }} />
        <div className="rounded-2xl p-8 text-center" style={{ background: CARD, border: BORDER }}>
          <div className="text-5xl mb-4">⏳</div>
          <h1 className="font-black tracking-tight mb-2" style={{ fontSize: '1.5rem', color: TEXT }}>
            Application received — pending approval.
          </h1>
          <p className="text-sm mx-auto" style={{ color: MUTED, maxWidth: 420, lineHeight: 1.6 }}>
            We&apos;re reviewing your application. You&apos;ll get your share link and dashboard here as soon
            as you&apos;re approved.
          </p>
        </div>
      </div>
    )
  }

  // ── Suspended ────────────────────────────────────────────────────────────
  if (status === 'suspended') {
    return (
      <div className={wrap}>
        <style dangerouslySetInnerHTML={{ __html: AFFILIATE_PRESENTATION_CSS }} />
        <div
          className="rounded-2xl p-8 text-center"
          style={{ background: CARD, border: '1px solid var(--danger)' }}
        >
          <div className="text-5xl mb-4">🚫</div>
          <h1 className="font-black tracking-tight mb-2" style={{ fontSize: '1.5rem', color: TEXT }}>
            Your affiliate account is suspended.
          </h1>
          <p className="text-sm mx-auto" style={{ color: MUTED, maxWidth: 420, lineHeight: 1.6 }}>
            Your link is paused and no new commissions are being tracked. Reach out to support if you
            think this is a mistake.
          </p>
        </div>
      </div>
    )
  }

  // ── Active ───────────────────────────────────────────────────────────────
  const stats = data.stats ?? { clicks: 0, signups: 0, paid: 0 }
  const earnings = data.earnings ?? { pending: 0, approved: 0, paid: 0, total: 0 }
  const recent = data.recent ?? []
  const ratePct = `${Math.round((a.commission_rate ?? 0) * 100)}%`
  const needsFirstClick = stats.clicks === 0

  // PUSH #101 — one-tap first share. Copy-to-clipboard alone still leaves the
  // affiliate to go find somewhere to paste it; these hand them a pre-written
  // message. Plain links, no SDKs, no keys. The pitch only claims things the
  // product actually does (free Fast tier, no card — lib/comparisons.ts:305).
  const selectedDestination =
    getAffiliateDestination(selectedDestinationKey) ?? AFFILIATE_DESTINATIONS[0]
  const link = buildAffiliateShareLink(data.link ?? '', selectedDestinationKey)
  const sharePitch = selectedDestination.sharePitch
  const couponLine = a.coupon_code
    ? ` Use code ${a.coupon_code} for 50% off the first month of Creator or Studio monthly. Full monthly price from month two; cannot be combined with another discount.`
    : ''
  const readyCaption = `${sharePitch} ${link}${couponLine}`.trim()
  const spokenScript = `${selectedDestination.spokenPitch}${couponLine}`.trim()
  const widgetEmbedUrl = buildAffiliateWidgetEmbedUrl(data.link ?? '')
  const widgetSnippet = buildAffiliateWidgetSnippet(data.link ?? '')
  const missionDestination = nextMission
    ? getAffiliateDestination(nextMission.destination)
    : null
  const missionLink = nextMission
    ? buildAffiliateShareLink(data.link ?? '', nextMission.destination)
    : ''
  const missionCaption = missionDestination
    ? `${missionDestination.sharePitch} ${missionLink}${couponLine}`.trim()
    : ''
  const shareTargets = link
    ? [
        {
          label: 'Share on X',
          href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(sharePitch)}&url=${encodeURIComponent(link)}`,
        },
        {
          label: 'WhatsApp',
          href: `https://wa.me/?text=${encodeURIComponent(`${sharePitch} ${link}`)}`,
        },
        {
          label: 'Email',
          href: `mailto:?subject=${encodeURIComponent(selectedDestination.emailSubject)}&body=${encodeURIComponent(`${sharePitch} ${link}`)}`,
        },
      ]
    : []

  async function copyCampaignAsset(asset: 'caption' | 'spoken' | 'widget', value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedAsset(asset)
      trackAffiliateEvent('affiliate_campaign_asset_copied', {
        asset,
        destination: selectedDestinationKey,
        coupon_attached: Boolean(a.coupon_code),
        first_click_mission: needsFirstClick,
      })
      setTimeout(() => setCopiedAsset(null), 1800)
    } catch {
      // The readonly text stays selectable when clipboard access is blocked.
    }
  }

  async function copyNextMissionAsset() {
    if (!nextMission) return
    const value = nextMission.action === 'widget' ? widgetSnippet : missionCaption
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setSelectedDestinationKey(nextMission.destination)
      setMissionCopied(true)
      trackAffiliateEvent('affiliate_next_mission_copied', {
        stage: nextMission.stage,
        action: nextMission.action,
        destination: nextMission.destination,
        coupon_attached: Boolean(a.coupon_code),
      })
      setTimeout(() => setMissionCopied(false), 1800)
    } catch {
      // The complete asset remains available in the campaign kit below.
    }
  }

  return (
    <div className={wrap}>
        <style dangerouslySetInnerHTML={{ __html: AFFILIATE_PRESENTATION_CSS }} />
      <header className="mb-6">
        <div className="font-black uppercase tracking-[.18em] mb-2" style={{ fontSize: '0.62rem', color: CYAN }}>
          Affiliate
        </div>
        <h1 className="font-black tracking-tight mb-1" style={{ fontSize: 'clamp(1.6rem, 4vw, 2rem)', color: TEXT }}>
          Your affiliate dashboard
        </h1>
        <p className="text-sm" style={{ color: MUTED }}>
          Earning <span style={{ color: GREEN, fontWeight: 800 }}>{ratePct}</span> recurring on eligible
          referred subscription payments.
        </p>
      </header>

      {/* Growth funnel mission. The same lifetime counters already loaded by
          /api/affiliate/me now choose exactly one next move: distribution,
          signup conversion, first paid customer or durable scale. */}
      {nextMission ? (
        <div
          className="rounded-2xl p-5 mb-4"
          style={{ background: 'var(--card2)', border: '1px solid var(--border)' }}
        >
          <div className="text-[10px] font-black uppercase tracking-[.16em] mb-2" style={{ color: CYAN }}>
            {nextMission.eyebrow}
          </div>
          <div className="font-black mb-1" style={{ fontSize: '1.05rem', color: TEXT }}>
            {justApplied && nextMission.stage === 'first_click'
              ? 'You\'re in — your link is already live.'
              : nextMission.title}
          </div>
          <p className="text-sm" style={{ color: MUTED, lineHeight: 1.6, margin: 0 }}>
            {nextMission.description}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-4 text-xs font-bold">
            <div className="rounded-lg px-3 py-2" style={{ color: 'var(--success)', background: 'color-mix(in srgb,var(--success) 10%,var(--card))' }}>✓ {nextMission.steps[0]}</div>
            <div className="rounded-lg px-3 py-2" style={{ color: CYAN, background: 'var(--accent-soft)' }}>2 · {nextMission.steps[1]}</div>
            <div className="rounded-lg px-3 py-2" style={{ color: MUTED, background: 'var(--card2)' }}>3 · {nextMission.steps[2]}</div>
          </div>
          <button
            type="button"
            onClick={() => void copyNextMissionAsset()}
            aria-live="polite"
            className="w-full sm:w-auto rounded-xl px-5 py-2.5 mt-4 text-xs font-black"
            style={{ background: 'var(--indigo)', border: 'none', color: 'var(--on-accent)', cursor: 'pointer' }}
          >
            {missionCopied ? '✓ Copied — publish it where your audience already is' : nextMission.cta}
          </button>
        </div>
      ) : null}

      <FunnelStrip links={data.links} />
      <OwnFilmCard ownFilms={data.own_films} />

      {/* Campaign selector. Competitor programs hand partners generic brand
          assets; this keeps attribution first-party and gives each audience a
          useful pre-signup destination instead. */}
      <div
        id="partner-campaign-kit"
        className="rounded-2xl p-5 mb-5"
        style={{ background: CARD, border: '1px solid var(--border)', boxShadow: 'var(--sh-card)' }}
      >
        <div className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: CYAN }}>
          Partner campaign kit
        </div>
        <h2 className="font-black tracking-tight mb-1" style={{ color: TEXT, fontSize: '1.08rem' }}>
          Choose who you are sending
        </h2>
        <p className="text-xs mb-4" style={{ color: MUTED, lineHeight: 1.55 }}>
          Every option keeps your 90-day first-touch attribution. Only the useful page and the ready-made message change.
        </p>
        <div
          role="group"
          aria-label="Affiliate campaign audience"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-5"
        >
          {AFFILIATE_DESTINATIONS.map((destination) => {
            const selected = destination.key === selectedDestinationKey
            return (
              <button
                key={destination.key}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setSelectedDestinationKey(destination.key)
                  setCopied(false)
                  setCopiedAsset(null)
                  trackAffiliateEvent('affiliate_campaign_selected', {
                    destination: destination.key,
                  })
                }}
                className="rounded-xl p-3 text-left"
                style={{
                  background: selected ? 'var(--accent-soft)' : 'var(--card2)',
                  border: selected ? '1px solid var(--accent)' : BORDER,
                  color: TEXT,
                  cursor: 'pointer',
                }}
              >
                <span className="block text-xs font-black mb-1">{destination.label}</span>
                <span className="block text-[10px] leading-relaxed" style={{ color: MUTED }}>
                  {destination.audience}
                </span>
              </button>
            )
          })}
        </div>
        <label
          htmlFor="affiliate-campaign-share-link"
          className="block text-[10px] font-black uppercase tracking-widest mb-2"
          style={{ color: MUTED }}
        >
          Your {selectedDestination.label.toLowerCase()} link
        </label>
        <div
          className="inline-block rounded-full px-2.5 py-1 mb-2 text-[9px] font-black uppercase tracking-widest"
          style={{ color: CYAN, background: 'var(--accent-soft)', border: '1px solid var(--border)' }}
        >
          Free value before signup
        </div>
        <div className="text-xs mb-3" style={{ color: MUTED, lineHeight: 1.5 }}>
          <strong style={{ color: TEXT }}>{selectedDestination.label}.</strong>{' '}
          Visitors land on a free page that matches your post instead of the generic homepage.{' '}
          {selectedDestination.description}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="affiliate-campaign-share-link"
            readOnly
            value={link}
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 rounded-xl px-3 py-2.5 text-xs"
            style={{
              background: 'var(--card2)',
              border: '1px solid var(--border)',
              color: TEXT,
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
          <button
            type="button"
            onClick={copyLink}
            aria-live="polite"
            className="rounded-xl px-5 py-2.5 text-sm font-black"
            style={{
              background: 'var(--indigo)',
              color: 'var(--on-accent)',
              boxShadow: 'var(--sh-cta)',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              border: 'none',
            }}
          >
            {copied ? '✓ Copied!' : 'Copy link'}
          </button>
        </div>
        <PostLinkGenerator
          baseLink={data.link ?? ''}
          destinationKey={selectedDestinationKey}
          destinationLabel={selectedDestination.label}
        />
        {shareTargets.length ? (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: MUTED }}>
              Send it now
            </span>
            {shareTargets.map((t) => (
              <a
                key={t.label}
                href={t.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackAffiliateEvent('affiliate_share_clicked', {
                    channel: t.label,
                    just_applied: justApplied,
                    destination: selectedDestinationKey,
                    first_click_mission: needsFirstClick,
                  })
                }
                className="rounded-lg px-3 py-1.5 text-xs font-extrabold"
                style={{
                  background: 'var(--accent-soft)',
                  border: '1px solid var(--border)',
                  color: CYAN,
                  textDecoration: 'none',
                }}
              >
                {t.label}
              </a>
            ))}
          </div>
        ) : null}
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5" aria-label="Ready-made affiliate promotion copy">
        {[
          { key: 'caption' as const, eyebrow: 'Ready-to-post caption', value: readyCaption },
          { key: 'spoken' as const, eyebrow: 'Short speaking script', value: spokenScript },
        ].map((asset) => (
          <div key={asset.key} className="rounded-2xl p-4" style={{ background: CARD, border: BORDER }}>
            <label
              htmlFor={`affiliate-${asset.key}-copy`}
              className="block text-[10px] font-black uppercase tracking-widest mb-2"
              style={{ color: MUTED }}
            >
              {asset.eyebrow}
            </label>
            <textarea
              id={`affiliate-${asset.key}-copy`}
              readOnly
              value={asset.value}
              onFocus={(event) => event.currentTarget.select()}
              rows={5}
              className="w-full rounded-xl p-3 text-xs leading-relaxed resize-none"
              style={{ background: 'var(--card2)', border: BORDER, color: TEXT, outline: 'none' }}
            />
            <button
              type="button"
              onClick={() => void copyCampaignAsset(asset.key, asset.value)}
              aria-live="polite"
              className="w-full rounded-xl px-4 py-2.5 mt-2 text-xs font-black"
              style={{ background: 'var(--accent-soft)', border: '1px solid var(--border)', color: CYAN }}
            >
              {copiedAsset === asset.key ? '✓ Copied' : `Copy ${asset.key === 'caption' ? 'caption' : 'speaking script'}`}
            </button>
          </div>
        ))}
      </section>

      {widgetSnippet ? (
        <section
          className="rounded-2xl p-5 mb-5"
          aria-labelledby="affiliate-widget-heading"
          style={{ background: CARD, border: '1px solid var(--border)', boxShadow: 'var(--sh-card)' }}
        >
          <div className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: CYAN }}>
            Website traffic that keeps working
          </div>
          <h2 id="affiliate-widget-heading" className="font-black tracking-tight mb-1" style={{ color: TEXT, fontSize: '1.08rem' }}>
            Put your affiliate link inside a daily Shorts idea
          </h2>
          <p className="text-xs mb-4" style={{ color: MUTED, lineHeight: 1.55 }}>
            Paste this once into a blog, resource page or creator site. The idea rotates daily; when a reader clicks Kineo,
            your existing partner attribution sends them to the free AI Shorts generator.
          </p>
          <div
            className="rounded-xl p-3 mb-3 flex justify-center"
            style={{ background: 'var(--card2)', border: BORDER }}
          >
            <iframe
              src={widgetEmbedUrl}
              width={360}
              height={200}
              title="Your attributed Shorts Idea of the Day widget"
              style={{ border: 0, borderRadius: 10, maxWidth: '100%' }}
            />
          </div>
          <label
            htmlFor="affiliate-widget-snippet"
            className="block text-[10px] font-black uppercase tracking-widest mb-2"
            style={{ color: MUTED }}
          >
            Your attributed embed code
          </label>
          <textarea
            id="affiliate-widget-snippet"
            readOnly
            value={widgetSnippet}
            onFocus={(event) => event.currentTarget.select()}
            rows={4}
            className="w-full rounded-xl p-3 text-xs leading-relaxed resize-none"
            style={{ background: 'var(--card2)', border: BORDER, color: TEXT, outline: 'none' }}
          />
          <button
            type="button"
            onClick={() => void copyCampaignAsset('widget', widgetSnippet)}
            aria-live="polite"
            className="w-full rounded-xl px-4 py-2.5 mt-2 text-xs font-black"
            style={{ background: 'var(--accent-soft)', border: '1px solid var(--border)', color: CYAN }}
          >
            {copiedAsset === 'widget' ? '✓ Embed code copied' : 'Copy attributed widget'}
          </button>
          <p className="text-[10px] mt-3 mb-0" style={{ color: MUTED, lineHeight: 1.5 }}>
            No secret is included. The public partner code already used by your share links is the only identifier in the snippet.
          </p>
        </section>
      ) : null}

      {/* KINEO-CUPOM-AFILIADO-2026-08-21 — o cupom deixa de ser rodapé.
          Num vídeo de TikTok/Reels/Shorts não existe link clicável: o criador
          FALA o código e a pessoa digita no checkout. Para quem divulga em
          vídeo — que é exatamente quem queremos — este bloco é a ferramenta
          principal, não o link. Por isso ganha o mesmo destaque visual. */}
      {a.coupon_code ? (
        <div
          className="rounded-2xl p-5 mb-5"
          style={{ background: CARD, border: '1px solid var(--border)', boxShadow: 'var(--sh-card)' }}
        >
          <div className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: MUTED }}>
            Your coupon — for video, where links don&apos;t work
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              readOnly
              value={a.coupon_code}
              onFocus={(e) => e.currentTarget.select()}
              className="flex-1 rounded-xl px-3 py-2.5 text-lg font-black tracking-widest"
              style={{
                background: 'var(--card2)',
                border: '1px solid var(--border)',
                color: GREEN,
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(a.coupon_code ?? '')
                  setCouponCopied(true)
                  trackAffiliateEvent('affiliate_coupon_copied', { code: a.coupon_code })
                  setTimeout(() => setCouponCopied(false), 1800)
                } catch {
                  /* clipboard bloqueado: o input já está selecionável à mão */
                }
              }}
              className="rounded-xl px-5 py-2.5 text-sm font-black"
              style={{
                background: 'var(--indigo)',
                boxShadow: 'var(--sh-cta)',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                border: 'none',
                color: 'var(--on-accent)',
              }}
            >
              {couponCopied ? '✓ Copied!' : 'Copy coupon'}
            </button>
          </div>
          <p className="text-xs mt-3 leading-relaxed" style={{ color: MUTED }}>
            Say it out loud in your video:{' '}
            <span style={{ color: TEXT, fontWeight: 800 }}>
              &ldquo;use code {a.coupon_code} for 50% off your first month&rdquo;
            </span>
            . An eligible new customer types it at checkout and gets 50% off their first month of Creator or Studio monthly.
            The link applies it automatically too. The full monthly price applies from month two; discounts do not stack. When
            that customer is attributed through your code, eligible subscription payments are credited
            to you while they remain subscribed — no link in the video required.
          </p>
        </div>
      ) : null}

      {data.partner_pack ? <PartnerPackCard pack={data.partner_pack} onSaved={() => void load()} /> : null}

      {/* KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
        <Kpi label="Link visits" value={stats.clicks.toLocaleString('en-US')} accent={CYAN} />
        <Kpi label="Signups" value={stats.signups.toLocaleString('en-US')} accent={CYAN} />
        <Kpi label="Paid customers" value={stats.paid.toLocaleString('en-US')} accent={GREEN} />
        <Kpi label="Pending $" value={dollars(earnings.pending)} accent="var(--warning)" />
        <Kpi label="Approved $" value={dollars(earnings.approved)} accent={GREEN} />
        <Kpi label="Paid out $" value={dollars(earnings.paid)} accent={GREEN} />
        <Kpi label="Total earned" value={dollars(earnings.total)} accent={CYAN} />
      </div>
      {/* KINEO-AFILIADO-TERMOS-2026-09-09 — os termos de repasse ao lado dos números, da fonte única. */}
      <p data-testid="affiliate-payout-terms" className="text-xs mb-6" style={{ color: 'var(--muted)', lineHeight: 1.5 }}>
        {AFFILIATE_PAYOUT_TERMS} {AFFILIATE_BONUS_TERMS} {AFFILIATE_BUSINESS_TERMS}
      </p>

      <YourLinksTable links={data.links} />

      {/* Recent commissions */}
      <section>
        <h2
          className="font-black tracking-tight mb-3"
          style={{ fontSize: '0.85rem', color: MUTED, textTransform: 'uppercase', letterSpacing: '0.08em' }}
        >
          Recent commissions
        </h2>
        <div className="rounded-2xl overflow-x-auto" style={{ background: CARD, border: BORDER }}>
          <table className="w-full text-left text-xs" style={{ minWidth: 520 }}>
            <thead>
              <tr style={{ color: MUTED }}>
                <th className="px-3 py-2 font-bold">Date</th>
                <th className="px-3 py-2 font-bold">Type</th>
                <th className="px-3 py-2 font-bold">Gross</th>
                <th className="px-3 py-2 font-bold">Commission</th>
                <th className="px-3 py-2 font-bold">Status</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((c, i) => (
                <tr key={(c.created_at ?? '') + i} style={{ borderTop: BORDER, color: TEXT }}>
                  <td className="px-3 py-2" style={{ color: MUTED }}>{fmtDate(c.created_at)}</td>
                  <td className="px-3 py-2">{c.type ?? '—'}</td>
                  <td className="px-3 py-2">{dollars(c.amount_gross, c.currency ?? 'usd')}</td>
                  <td className="px-3 py-2 font-black" style={{ color: GREEN }}>
                    {dollars(c.commission_amount, c.currency ?? 'usd')}
                  </td>
                  <td className="px-3 py-2"><StatusBadge status={c.status} /></td>
                </tr>
              ))}
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center" style={{ color: MUTED }}>
                    No commissions yet — share your link to start earning.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
