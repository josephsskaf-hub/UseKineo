'use client'

import SiteSettingsMenu from '@/components/SiteSettingsMenu'
import { useAccountMenuScope } from '@/components/AccountMenuScope'
import Link from 'next/link'
import { NOMES_DE_PRODUTO } from '@/lib/ui/nomesDeProduto'
import { MORE_NAV, MORE_TOOLS_NAV, CARTOON_NAV, RECREATE_NAV, WORKSPACE_NAV, FOCUSED_PRODUCT_NAV_2511, FOCUSED_WORKSPACE_NAV, navItemIdFor, workspaceNavActive } from '@/lib/ui/workspaceNavigation'
import { createEntryForLegacyHref } from '@/lib/create/entry' // KINEO-ENTRADAS-TELA-NOVA-1011 [fundador 10/11: "1 sim, todas as telas vão pro modelo novo"] — par do Sidebar
import { UiLabel } from '@/components/InterfaceLanguage'
import { CLIPS_PUBLIC } from '@/lib/clips/clipLaunch'
import { linkVisivel } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-CLIP-RECREATE-3011
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

// Preserve existing destination icons while preparing the five-slot UX lot.
// KINEO-NAV-REDESIGN-2026-07-10 — emoji icons replaced with the same refined
// line-icon set the Sidebar uses (17px, 1.7 stroke, currentColor) so mobile
// matches the professional desktop nav.
// KINEO-NAV-4-ITENS-2026-09-25 — decisao do fundador (24/09): a barra fica com
// Studio, Library, Ads, Pricing + "More" (5 slots), mesmos destinos do Sidebar.
// Home saiu (o logo ja leva a /); Ads ganha o megafone do Sidebar em 19px.
const NAV_ITEMS: { href: string; icon: JSX.Element; label: string; exact: boolean }[] = [
  {
    href: '/studio',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2.5" y="5" width="14" height="14" rx="3" />
        <path d="M16.5 10.5 21.5 7v10l-5-3.5" />
      </svg>
    ),
    label: NOMES_DE_PRODUTO.film.curto, // KINEO-DUAS-PORTAS-2026-10-13 — porta 1 (par do Sidebar e do topo do site)
    exact: false,
  },
  {
    href: '/ads/new',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3l7.5-4.5v14L7 14.5H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
        <path d="m7 14.5 1.3 4.5h2.4M18 9.5a3.5 3.5 0 0 1 0 5" />
      </svg>
    ),
    label: 'Product ads', // KINEO-DUAS-PORTAS-2026-10-13 — porta 2 (par do Sidebar e do topo do site)
    exact: false,
  },
  // KINEO-IMAGES-PROD-2026-08-17 — par do Sidebar: Kineo Images no mobile.
  {
    href: '/images',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <circle cx="9" cy="10" r="1.6" />
        <path d="m3.5 17 5-5 4 4 3-3 5 5" />
      </svg>
    ),
    label: 'Images',
    exact: false,
  },
  // KINEO-ESPACOS-LANCAMENTO-2026-09-30 — par do Sidebar: Espaços no mobile.
  {
    href: '/spaces',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21V9l9-6 9 6v12" />
      <path d="M8 21v-6h8v6M3 21h18" />
      <path d="M8.5 11h2M13.5 11h2" />
    </svg>
    ),
    label: 'Spaces',
    exact: false,
  },
  // KINEO-CLIPES-2026-09-29 — par do Sidebar: Clipes no mobile, logo depois de Images.
  {
    href: '/clips',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="9" width="18" height="11" rx="2.5" />
        <path d="m3.5 9 16-4.5.8 3M8 7.6l2 2.9M13 6.2l2 2.9" />
      </svg>
    ),
    label: 'Clips',
    exact: false,
  },
  // KINEO-AUDIO-2026-08-17 — par do Sidebar: Kineo Audio no mobile.
  {
    href: '/audio',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />
      </svg>
    ),
    label: 'Audio',
    exact: false,
  },
  {
    href: '/viral-now',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3c1 3-3 5-3 8.5a3.5 3.5 0 0 0 7 0c0-1-.4-2-1-2.8.2 2-1 2.6-1 1.3 0-2.5-1-5.5-2-7Z" />
        <path d="M8 14.5A6.5 6.5 0 1 0 18.5 14" />
      </svg>
    ),
    label: 'Viral Now',
    exact: false,
  },
  {
    href: '/library',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M3 9h18M8 4v5M16 4v5" />
      </svg>
    ),
    label: 'Library',
    exact: false,
  },
  {
    href: '/referral',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3.5" y="8" width="17" height="4.5" rx="1.5" />
        <path d="M5 12.5V19a1.8 1.8 0 0 0 1.8 1.8h10.4A1.8 1.8 0 0 0 19 19v-6.5M12 8v12.8M12 8c-1.8 0-3.5-1-3.5-2.6S10.4 3 12 5c1.6-2 3.5-1.2 3.5.4S13.8 8 12 8Z" />
      </svg>
    ),
    label: 'Invite',
    exact: false,
  },
  // PUSH #95 — the affiliate program (40% recurring commission, working
  // dashboard + tracking) had zero internal links anywhere in the app.
  // Matching Sidebar.tsx entry, placed right after "Invite" per the same
  // job-to-be-done. Reuses the "pricing" tag icon (same SVG as the /pricing
  // item below) — closest existing icon for a commission/money concept.
  {
    href: '/affiliate',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 3.5h12l3.5 5.5L12 21 2.5 9 6 3.5Z" />
        <path d="M2.5 9h19M9 9l3 12M15 9l-3 12" />
      </svg>
    ),
    label: 'Affiliate',
    exact: false,
  },
  {
    href: '/pricing',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 3.5h12l3.5 5.5L12 21 2.5 9 6 3.5Z" />
        <path d="M2.5 9h19M9 9l3 12M15 9l-3 12" />
      </svg>
    ),
    label: 'Pricing',
    exact: false,
  },
  { ...CARTOON_NAV, icon: <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9 10v.5M15 10v.5M8.5 14.5c1 1.5 2.2 2.2 3.5 2.2s2.5-.7 3.5-2.2" />
    </svg>, exact: false },
  { ...RECREATE_NAV, icon: <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3.5" width="13" height="19" rx="2.5" />
      <circle cx="9.5" cy="10" r="2.3" />
      <path d="M6 16.5c.8-1.7 2-2.5 3.5-2.5s2.7.8 3.5 2.5" />
      <path d="M19 8.5a4 4 0 0 1 0 7M19 15.5l-1.5-.2M19 15.5l.3-1.5" />
    </svg>, exact: false },
]

// Same destinations as the desktop sidebar; no checkout or generation side effects.
// KINEO-NAV-4-ITENS-2026-09-25 — o grupo Tools (Images/Audio) virou parte do
// "More"; Account continua aqui porque o celular nao tem o bloco de conta do Sidebar.
// KINEO-DUAS-PORTAS-2026-10-13 — Imagem, Clipes e Espaços saíram da barra e ABREM o "More" (mesma ordem da lateral).
// KINEO-TRENDING-2026-10-13 — o "🔥 Trending" da lateral (WORKSPACE_NAV) abre o "More" do celular: a barra fica com as 5 vagas de
// sempre (nada encolhe) e o item novo é o 1º da folha.
// KINEO-JUNTA-TRENDING-3110 — o Trending virou o topo do Made with Kineo (fundador 30/10): o item saiu da folha "More".
const MADE_WITH_KINEO_LINK = WORKSPACE_NAV.find(item => item.href === '/made-with-kineo') // KINEO-GALERIA-HOME-2710 — par da lateral, no "More"
const MORE_LINKS = [
  ...(MADE_WITH_KINEO_LINK ? [{ href: MADE_WITH_KINEO_LINK.href, label: MADE_WITH_KINEO_LINK.label, signedIn: false }] : []), // KINEO-GALERIA-HOME-2710
  ...MORE_TOOLS_NAV.filter(item => item.href !== '/clips' || CLIPS_PUBLIC).map(item => ({ href: item.href, label: item.label, signedIn: false })),
  { href: CARTOON_NAV.href, label: CARTOON_NAV.label, signedIn: false }, // KINEO-CARTOON-NO-MENU-0511 — par da lateral
  { href: RECREATE_NAV.href, label: RECREATE_NAV.label, signedIn: false }, // KINEO-MENU-RECREATE-1211 — par da lateral e do topo da home
  ...MORE_NAV.map(item => ({ ...item, signedIn: false })),
  // KINEO-MENU-ENXUTO-2026-10-09 — par da lateral: Invite & Earn + Affiliate viram "Earn 30%" (era 40% até 13/10).
  { href: '/affiliate', label: 'Earn 30%', signedIn: true }, // KINEO-AFILIADO-30-NOVOS-2026-10-13: taxa de quem entra agora
  { href: '/account', label: 'Account', signedIn: true },
].filter(item => linkVisivel(item.href)) // KINEO-ESCONDE-CLIP-RECREATE-3011 — par da lateral: Clip e Recreate saem do More

function isActive(pathname: string, href: string) {
  return workspaceNavActive(pathname, href)
}

function closeDisclosures(nav: HTMLElement | null) {
  nav?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((details) => {
    details.open = false
  })
}

export default function MobileNav({ isLoggedIn = true }: { isLoggedIn?: boolean }) {
  const unifiedMenu = Boolean(useAccountMenuScope())
  const pathname = usePathname()
  const navRef = useRef<HTMLElement>(null)

  // Next keeps the shell mounted on navigation, so an open sheet must not
  // follow the visitor to another page. Never reset a generator or its input.
  useEffect(() => { closeDisclosures(navRef.current) }, [pathname, isLoggedIn])
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest('dialog[open]')) return
      if (unifiedMenu && event.target instanceof Element && event.target.closest('[data-unified-account]')) return
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) {
        closeDisclosures(navRef.current)
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [unifiedMenu])

  // KINEO-DUAS-PORTAS-2026-10-13 — barra = 2 portas (Make a film · Product ads) + Library + Pricing + More (5 slots).
  const primaryHrefs = FOCUSED_PRODUCT_NAV_2511 ? FOCUSED_WORKSPACE_NAV.map(item => item.href) : ['/studio', '/ads/new', '/library', '/pricing']
  const primary = NAV_ITEMS.filter((item) => primaryHrefs.includes(item.href))
  const groups = [
    { label: 'More', links: MORE_LINKS.filter((item) => (isLoggedIn || !item.signedIn) && (!FOCUSED_PRODUCT_NAV_2511 || !primaryHrefs.includes(item.href))) },
  ]
  const primaryLink = (href: string) => {
    const item = primary.find((entry) => entry.href === href)!
    const active = isActive(pathname, item.href)
    return (
      <Link key={href} href={createEntryForLegacyHref(href, isLoggedIn === true)} className="kineo-mobile-tab" data-nav-item={navItemIdFor(href)}
        aria-current={active ? (pathname === href ? 'page' : 'location') : undefined}
        data-active={active || undefined}>
        {item.icon}<span><UiLabel>{item.label}</UiLabel></span>
      </Link>
    )
  }
  const disclosure = (group: typeof groups[number]) => (
    <details key={group.label} className="kineo-mobile-group"
      onToggle={(event) => {
        const current = event.currentTarget
        if (!current.open) return
        navRef.current?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((other) => {
          if (other !== current) other.open = false
        })
      }}>
      <summary className="kineo-mobile-tab"
        data-active={group.links.some((item) => isActive(pathname, item.href)) || undefined}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" />
        </svg>
        <span><UiLabel>{group.label}</UiLabel></span>
      </summary>
      <div className="kineo-mobile-sheet">
        <div className="kineo-mobile-sheet-heading">
          <strong><UiLabel>{group.label}</UiLabel></strong>
          <button type="button" aria-label={'Close ' + group.label}
            onClick={(event) => {
              const details = event.currentTarget.closest('details')
              if (details) { details.open = false; details.querySelector('summary')?.focus() }
            }}>×</button>
        </div>
        <SiteSettingsMenu signedIn={isLoggedIn} />
        {group.links.filter(item => !unifiedMenu || item.href !== '/account').map((item) => (
          <Link key={item.href} href={createEntryForLegacyHref(item.href, isLoggedIn === true)} data-nav-item={navItemIdFor(item.href)}
            aria-current={isActive(pathname, item.href) ? (pathname === item.href ? 'page' : 'location') : undefined}
            onClick={() => closeDisclosures(navRef.current)}>
            <UiLabel>{item.label}</UiLabel><span aria-hidden="true">↗</span>
          </Link>
        ))}
      </div>
    </details>
  )

  return (
    <nav ref={navRef} aria-label="Mobile navigation" data-nav-surface="mobile" data-nav-area="app"
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden kineo-mobile-nav"
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        if (unifiedMenu && event.target instanceof Element && event.target.closest('[data-unified-account]')) return
        const open = navRef.current?.querySelector<HTMLDetailsElement>('details[open]')
        if (open) { event.preventDefault(); open.open = false; open.querySelector('summary')?.focus() }
      }}
      onBlur={(event) => {
        if (unifiedMenu && event.relatedTarget instanceof Element && event.relatedTarget.closest('[data-unified-account], dialog[open]')) return
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          closeDisclosures(navRef.current)
        }
      }}>
      <div className="kineo-mobile-row">
        {primaryHrefs.map(primaryLink)}
        {disclosure(groups[0])}
      </div>
      {/* Static CSS, never user input. Preserve raw-text selectors in SSR. */}
      <style dangerouslySetInnerHTML={{ __html: `
        .kineo-mobile-nav{background:var(--card);border-top:1px solid var(--border);padding-bottom:max(env(safe-area-inset-bottom),6px)}
        /* Open navigation must clear the install (70) and push (69) banners.
           Closed navigation keeps its existing layer; dialogs stay above it. */
        .kineo-mobile-nav:has(details[open]){z-index:71}
        .kineo-mobile-row{display:flex;align-items:stretch;height:62px}
        .kineo-mobile-nav .kineo-mobile-tab{flex:1;min-width:0;height:62px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;color:var(--muted);text-decoration:none;cursor:pointer;list-style:none;position:relative}
        .kineo-mobile-tab>span{font-size:11px;font-weight:600;white-space:nowrap}
        .kineo-mobile-tab[data-active]{color:var(--accent);background:var(--accent-soft)}
        .kineo-mobile-tab[data-active]:before{content:'';position:absolute;top:0;left:20%;right:20%;height:2px;background:var(--accent)}
        .kineo-mobile-group{flex:1;min-width:0}
        .kineo-mobile-group summary::-webkit-details-marker{display:none}
        .kineo-mobile-group[open] summary{color:var(--text);background:var(--card2)}
        .kineo-mobile-sheet{position:absolute;left:12px;right:12px;bottom:calc(100% + 8px);max-height:50vh;max-height:50dvh;overflow-y:auto;overscroll-behavior:contain;padding:12px;border:1px solid var(--border);border-radius:16px;background:var(--card);box-shadow:0 8px 32px #0009}
        .kineo-mobile-sheet-heading{display:flex;align-items:center;justify-content:space-between;padding-left:12px;color:var(--text)}
        .kineo-mobile-sheet button{min-width:44px;min-height:44px;border:0;background:transparent;color:var(--muted);font-size:24px;cursor:pointer}
        .kineo-mobile-sheet a{display:flex;align-items:center;justify-content:space-between;min-height:44px;padding:8px 12px;color:var(--text2);text-decoration:none;font-size:14px;border-radius:8px}
        .kineo-mobile-sheet a[aria-current],.kineo-mobile-sheet a:hover{background:var(--accent-soft);color:var(--accent)}
        .kineo-mobile-nav a:focus-visible,.kineo-mobile-nav summary:focus-visible,.kineo-mobile-nav button:focus-visible{outline:2px solid var(--accent);outline-offset:-3px;border-radius:8px}
      ` }} />
    </nav>
  )
}
