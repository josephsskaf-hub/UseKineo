'use client'

import { useTelaCoordenada } from '@/components/Maestro2912'

import { useCreateNavigationVisibility } from '@/lib/create/useCreateNavigationVisibility'

import { useState } from 'react'
import Sidebar from '@/components/Sidebar'
import CompraConfirmada from '@/components/billing/CompraConfirmada'
import TopBar from '@/components/TopBar'
import MobileNav from '@/components/MobileNav'
import AvatarLaunchBanner from '@/components/AvatarLaunchBanner'
import { AVATAR_PUBLIC } from '@/lib/engineLaunch' // KINEO-AVATAR-FORA-2026-09-28
import WorkspaceSecondaryNotice from '@/components/WorkspaceSecondaryNotice'
import AffiliateFirstClickNudge from '@/components/AffiliateFirstClickNudge'
// KINEO-REBASE-2026-07-10 — one-time 2:1 credit-rebase notice (self-expires 24/07)
import CreditRebaseBanner from '@/components/CreditRebaseBanner'
import BlackFridayBanner from '@/components/BlackFridayBanner' // KINEO-BLACK-FRIDAY-2026 — a faixa dentro da coluna (o shell é h-screen)
import AnnualWelcomeBar from '@/components/AnnualWelcomeBar' // KINEO-OFERTA-3H-0411
import CaixaDePresente0511 from '@/components/CaixaDePresente0511' // KINEO-CAIXA-PRESENTE-0511
import type { AnnualWelcomeBarInitial } from '@/lib/billing/annualWelcomeOffer' // KINEO-OFERTA-3H-0411
// KINEO-CREATOR30-2026-08-24 — modal da coorte do print (30% Creator, 1ª
// fatura). Auto-contido: elegibilidade vem de /api/me/creator30-offer e o
// componente some sozinho depois de 31/08.
import Creator30OfferModal from '@/components/Creator30OfferModal'
import WelcomeOfferModal from '@/components/WelcomeOfferModal' // KINEO-WELCOME20-2026-08-25
import { usePathname } from 'next/navigation'
import CreateMolduraTopo from '@/components/create/CreateMolduraTopo' // KINEO-LIBRARY-MOLDURA-NOVA-1211
import { abaDaMoldura, superficieDaMoldura, usaMolduraNova } from '@/lib/create/molduraNova' // KINEO-LIBRARY-MOLDURA-NOVA-1211 · KINEO-STUDIO-NOVO-3011
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { CREATE_EDITION_CSS } from '@/components/siteNovo/createEditionStyle'
import { SHELL_EDITION_CSS } from '@/components/siteNovo/libraryShellStyle'
 // KINEO-LIBRARY-MOLDURA-NOVA-1211
 // KINEO-LIBRARY-MOLDURA-NOVA-1211 — as mesmas abas da tela nova · KINEO-CLIP-RECREATE-JUNTOS-1511: era recreateVisible (a aba Recreate some para quem tem a tela única)

interface DashboardShellProps {
  children: React.ReactNode
  userEmail: string
  isPro: boolean
  generationsUsed: number
  isLoggedIn: boolean
  annualWelcomeBar?: AnnualWelcomeBarInitial | null // KINEO-OFERTA-3H-0411
}

const pageTitles: Record<string, string> = {
  '/': 'Home',
  '/dashboard': 'Creator Hub',
  '/create': 'Create Video',
  '/studio': 'Studio',
  '/images': 'Images',
  '/clips': 'Clips',
  '/spaces': 'Spaces',
  '/audio': 'Audio',
  '/library': 'Library',
  // KINEO-SEM-PORTEIRO-2026-09-02 b — o mapa de títulos não conhecia o
  // endereço novo da tela de criar, então ela ficava sem título no shell.
  '/studio/create': 'Studio',
  '/generate': 'Studio',
  '/my-videos': 'Library',
  '/viral-now': 'Viral Now',
  '/avatar': 'AI Avatar Studio',
  '/animate': 'Animate a Photo',
  '/examples': 'Examples',
  '/history': 'Library',
  '/pricing': 'Pricing',
  '/templates': 'Viral Templates',
  '/account': 'Account',
  '/video': 'Video Studio',
  '/channel': 'Channel Builder',
  '/autopilot': 'Autopilot',
  // KINEO-STUDIO-ADS-SELF-SERVE-2026-09-24 — o assistente do Studio Ads (/ads/new) ganha título no shell.
  '/ads': 'Studio Ads',
  '/ads/new': 'Studio Ads',
  '/ads/v2': 'Studio Ads', // KINEO-ADS-V2-VIRADA-2026-09-29 — o montador v2 virou a porta principal (antes: "Dashboard")
  '/kids-cartoon': 'AI Cartoon Videos', // KINEO-CARTOON-TELA-0411 — antes: "Dashboard"
  '/admin/metrics': 'Admin · Metrics',
  '/thumbnail-generator': 'AI Thumbnail Generator',
  '/referral': 'Invite & Earn',
  '/affiliate': 'Affiliate Dashboard',
  '/admin/ceo': 'Admin · CEO',
  '/admin/funnel': 'Admin · Funnel',
  '/admin/users': 'Admin · Users',
  '/admin/affiliates': 'Admin · Affiliates',
  '/v2': 'Create (V2 Beta)',
}

export default function DashboardShell({
  children,
  userEmail,
  isPro,
  generationsUsed,
  isLoggedIn,
  annualWelcomeBar,
}: DashboardShellProps) {
  const navigation = useCreateNavigationVisibility(userEmail)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const siteNovoActive = useSiteNovoActive()
  const pathname = usePathname()
  const coordenada = useTelaCoordenada()
  const title = pageTitles[pathname] ?? 'Dashboard'

  // Admin has its own navigation in both route trees. Do not nest the customer sidebar.
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return <>{children}</>

  // The document scrolls so anchors, scrollIntoView and window.scrollTo agree.
  if (usaMolduraNova(pathname)) return (
    <div data-dashboard-moldura="nova" className={siteNovoActive ? 'edition-palette site-film-edition' : undefined} style={{ background: 'var(--bg)', minHeight: '100svh' }}>
      {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + CREATE_EDITION_CSS }} />}
      <CreateMolduraTopo showRecreate={navigation.showRecreate} showClip={navigation.showClip} surface={superficieDaMoldura(pathname)} active={abaDaMoldura(pathname)} signedIn={isLoggedIn} path={pathname} />{/* KINEO-STUDIO-NOVO-3011 — no /studio a aba Film fica marcada */}
      <AnnualWelcomeBar initial={annualWelcomeBar} placement="app" />
      <BlackFridayBanner placement="app" />
      {!coordenada && isLoggedIn && <Creator30OfferModal />}
      {!coordenada && isLoggedIn && <WelcomeOfferModal surface="dashboard" />}
      <CreditRebaseBanner />
      {AVATAR_PUBLIC && <WorkspaceSecondaryNotice><AvatarLaunchBanner /></WorkspaceSecondaryNotice>}
      <main className="pb-10" style={{ minWidth: 0, paddingBottom: 'max(40px, env(safe-area-inset-bottom))' }}>
        <WorkspaceSecondaryNotice><AffiliateFirstClickNudge pathname={pathname} isLoggedIn={isLoggedIn} /></WorkspaceSecondaryNotice>
        {children}
      </main>
    </div>
  )

  return (
    <div className={siteNovoActive ? 'flex h-screen overflow-hidden edition-palette edition-shell' : 'flex h-screen overflow-hidden'} style={{ background: 'var(--bg)' }}>
      {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + SHELL_EDITION_CSS }} />}
      {/* Glow orbs */}
      {!siteNovoActive && <>
      <div
        className="fixed rounded-full pointer-events-none"
        style={{ width: 600, height: 600, background: '#2997ff', top: -200, right: -150, opacity: 0.07, filter: 'blur(120px)', zIndex: 0 }}
      />
      <div
        className="fixed rounded-full pointer-events-none"
        style={{ width: 500, height: 500, background: '#2997ff', bottom: -150, left: 300, opacity: 0.05, filter: 'blur(110px)', zIndex: 0 }}
      />
      </>}

      {/* Desktop sidebar spacer — must match Sidebar width (248px) */}
      <div className="hidden md:block flex-shrink-0" style={{ width: 248 }} />

      {/* Desktop sidebar (always open).
          Push #052 — wrapped in `hidden md:block` so the fixed 248px aside
          no longer overlays mobile content. The mobile-toggle path below
          inside `md:hidden` is the only one that renders on small screens. */}
      <div className="hidden md:block">
        <Sidebar
          userEmail={userEmail}
          isPro={isPro}
          generationsUsed={generationsUsed}
          isLoggedIn={isLoggedIn}
          isOpen={true}
          onClose={() => {}}
        />
      </div>

      {/* Mobile sidebar overlay (toggle) */}
      {sidebarOpen && (
        <div className="md:hidden">
          <Sidebar
            userEmail={userEmail}
            isPro={isPro}
            generationsUsed={generationsUsed}
            isLoggedIn={isLoggedIn}
            isOpen={true}
            onClose={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col overflow-hidden relative z-10 min-w-0">
        {/* KINEO-OFERTA-3H-0411 — a barra fina das 3 h: vem do servidor no 1º desenho, ou não existe. */}
        <AnnualWelcomeBar initial={annualWelcomeBar} placement="app" />
        {['/images', '/audio', '/clips', '/animate', '/kids-cartoon'].includes(pathname) && <CompraConfirmada />}
        <TopBar
          title={title}
          isPro={isPro}
          isLoggedIn={isLoggedIn}
          onMenuToggle={() => setSidebarOpen((v) => !v)}
          presente={isLoggedIn ? <CaixaDePresente0511 /> : null /* KINEO-CAIXA-PRESENTE-0511 — só conta logada, ao lado do chip de créditos */}
        />
        {/* KINEO-REBASE-2026-07-10 — credit-rebase conversion notice (dismissible,
            localStorage kineo_rebase_seen, hard-stops after 2026-07-24) */}
        <CreditRebaseBanner />
        {/* KINEO-BLACK-FRIDAY-2026 — só de 24/11 a 01/12 (relógio do servidor); a faixa de app/layout se cala nestas rotas. */}
        <BlackFridayBanner placement="app" />
        {!coordenada && isLoggedIn && <Creator30OfferModal />}{/* KINEO-CAIXA-UNICA-0411 — fundador 04/11: sem venda na cara de quem não está logado */}
        {/* KINEO-WELCOME20-2026-08-25 — convite de boas-vindas com nome:
            20% no 1º mês de Creator/Studio, 1×/72h, pagante nunca vê. */}
        {!coordenada && isLoggedIn && <WelcomeOfferModal surface="dashboard" />}
        {/* AI Avatar launch banner — dismissible, links to /generate?avatar=1
            KINEO-AVATAR-FORA-2026-09-28 — "NEW — AI Avatar Video" não se anuncia com o Avatar fora do catálogo
            (fundador 27/09: "avatar sai por hora"). O componente fica; volta com AVATAR_PUBLIC=true. */}
        {AVATAR_PUBLIC && <WorkspaceSecondaryNotice><AvatarLaunchBanner /></WorkspaceSecondaryNotice>}
        {/* KINEO-PRELAUNCH-PATH-2026-08-08 — pb-16 (64px) era MENOR que a barra
            que ele existe para compensar. MobileNav e fixed bottom:0 com uma
            linha de 62px MAIS paddingBottom: max(env(safe-area-inset-bottom),
            6px) — ou seja 68px no pior caso sem notch e ~96px num iPhone com
            home indicator. Os ultimos ~32px de TODA tela do dashboard ficavam
            permanentemente embaixo da nav no celular, inclusive a borda de
            baixo do botao de download e a ultima linha do card de oferta.
            pb-28 (112px) e classe padrao do Tailwind (nao e valor arbitrario,
            entao nao depende do JIT gerar nada novo) e cobre 62+34+6=102px com
            folga. `md:pb-0` inalterado: no desktop a MobileNav e md:hidden e
            nada muda. */}
        <main className="flex-1 overflow-y-auto pb-28 md:pb-0">
          <WorkspaceSecondaryNotice><AffiliateFirstClickNudge pathname={pathname} isLoggedIn={isLoggedIn} /></WorkspaceSecondaryNotice>
          {children}
        </main>
        <MobileNav isLoggedIn={isLoggedIn} />
      </div>
    </div>
  )
}
