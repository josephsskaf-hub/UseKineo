import { Mensagem } from '@/components/Maestro2912'
import { createClient } from '@/lib/supabase/server'
import { PortaDaConta } from '@/components/growth/PortaDaConta2912'
import { portaDoFilmeAtiva } from '@/lib/growth/portaDoFilme2912'
import { Take2House } from '@/components/video/Take2'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { Suspense } from 'react'
import { isDryRunAccount } from '@/lib/cinematic/classicDryRun'
import { InternoNaAba3112 } from '@/components/create/InternoNaAba3112'
import DashboardShell from './DashboardShell'
import { readAnnualWelcomeBar } from '@/lib/billing/annualWelcomeBarServer' // KINEO-OFERTA-3H-0411
// Push #423 — mobile users see a one-tap "Install app" banner (Android)
// or the Add-to-Home-Screen hint (iOS). Dashboard only, so the public
// landing/ads funnel stays distraction-free.
import WorkspaceSecondaryNotice from '@/components/WorkspaceSecondaryNotice'
// KINEO-CHATGPT-WELCOME-2026-08-22 — faixa para quem chegou por link do
// ChatGPT (150 pessoas, 0 conversoes; caem direto no /generate e pulam toda
// a narrativa de valor). Ver o cabecalho do componente para a medicao.
import ChatGptWelcomeBanner from '@/components/ChatGptWelcomeBanner'
import TrialPedidoBanner from '@/components/TrialPedidoBanner' // KINEO-TRIAL-A-PEDIDO-0411
import { trialPedidoVisivel } from '@/lib/trialPedido' // KINEO-TRIAL-A-PEDIDO-0411
// Push #427 — push-notification opt-in ("know when your video is ready")
import EnablePushBanner from '@/components/EnablePushBanner'
// Push #443 — referral loop: fires attribute+qualify on any authenticated page
import ReferralAutoTrigger from '@/components/ReferralAutoTrigger'
// #479 — affiliate attribution: finalizes first-touch on any authenticated page
import AffiliateAutoTrigger from '@/components/AffiliateAutoTrigger'
// PUSH #100 — o loop de indicação (#443) está vivo ponta a ponta desde então,
// mas o banner que o anuncia (components/ReferralPromoBanner.tsx, #452) nunca
// foi importado em lugar nenhum: um grep no repo inteiro só encontrava o
// próprio arquivo. Montado aqui ao lado do InstallAppBanner, que é o padrão de
// banner de dashboard. Só para usuário logado — /referral exige sessão, e um
// visitante deslogado clicando em "Get my link" cairia numa parede de login.
import ReferralPromoBanner from '@/components/ReferralPromoBanner'
// KINEO-GLOBAL-RENDER-PILL-2026-08-05 — o render deixou de se perder: uma
// pílula flutuante lê /api/compose/active e leva de volta ao vídeo em
// QUALQUER página do app (o /generate já tinha esse card, o resto não tinha).
// Só para usuário logado: a probe exige sessão e devolveria 401.
import ActiveRenderPill from '@/components/ActiveRenderPill'
import { filmeNaFrente } from '@/lib/create/filmeProntoNaFrente3112'
import { Entrega3112 } from '@/components/video/Entrega3112'
// KINEO-TRIAL-PAYWALL-2026-08-06 (fase 2, item 2b) - modal comparativo de
// downgrade do reverse trial. Montado aqui porque e a unica superficie que
// TODA tela autenticada atravessa, e quem saiu do trial volta pelo dashboard,
// nao necessariamente pelo /generate.
//
// A FLAG E LIDA AQUI, NO SERVIDOR, e nao dentro do componente: com
// KINEO_REVERSE_TRIAL_ENABLED OFF o componente nem chega ao browser, entao o
// custo desta feature no estado atual de producao e exatamente ZERO - nenhum
// fetch a mais por navegacao. O componente ainda pergunta ao servidor quem ele
// pode mostrar (a elegibilidade nunca e decidida no cliente); a flag aqui so
// evita gastar a pergunta quando a resposta e conhecida.
import TrialDowngradeModal from '@/components/TrialDowngradeModal'
// KINEO-TRIAL-ENTRY-VISIBILITY-2026-08-08 — o ANÚNCIO do trial, que nunca
// existiu. Medido em produção 08/08: das 36 pessoas em trial, as ÚNICAS
// superfícies que mencionam o trial são um evento de servidor (invisível), a
// caixa pós-vídeo (13 pessoas, só depois do vídeo pronto) e o e-mail (9
// pessoas, primeiro disparo hoje 16:30Z). Um reverse trial converte por aversão
// à perda, e ninguém teme perder o que não sabe que tem — 0 conversões em 36.
//
// Montado ANTES de `{children}`, em FLUXO NORMAL (sem `position: fixed` e sem
// `z-index`): o rodapé já tem 5 camadas disputando espaço e a revisão do painel
// de download de 07/08 pagou pelo defeito de um resgate que enterrava o CTA de
// compra. Um anúncio não pode cobrir a oferta.
//
// A flag é lida AQUI, no servidor, pelo mesmo motivo do TrialDowngradeModal:
// com KINEO_REVERSE_TRIAL_ENABLED OFF o componente não chega ao browser e o
// custo desta feature é exatamente ZERO — nenhum fetch a mais por navegação.
import TrialActiveBanner from '@/components/TrialActiveBanner'
// KINEO-AVISO-RENOVACAO-RECUSADA-2026-09-18 — assinante com cobrança recusada fica sabendo aqui, não só por e-mail.
import RenewalDeclinedBanner from '@/components/RenewalDeclinedBanner'
// KINEO-TRIAL-ABUSE-PMP-2026-08-07 - O PRIMEIRO MINUTO PAGO. Tres SKUs do
// checkout (topup, bulk e o piloto do Autopilot) redirecionam DIRETO para
// /generate?success=true e /autopilot?success=true, e um grep por `success` em
// todo o (dashboard) nao encontra nenhum leitor: o cartao era cobrado e o app
// nao dizia nada. Este toast le o parametro, confirma o pagamento e repola
// /api/credits por ~20s ate o saldo do webhook chegar, disparando
// `creditsChanged` para o resto da UI se atualizar SEM refresh manual.
// Montado no layout porque os destinos sao telas diferentes; sem `success` na
// URL ele retorna no primeiro efeito (zero fetch, zero render).
import PaymentConfirmedToast from '@/components/PaymentConfirmedToast'
import { REVERSE_TRIAL_ENABLED } from '@/lib/reverseTrial'
import type { Metadata } from 'next'
import CardEntryBanner from '@/components/CardEntryBanner'
import TrialContinueNowBanner from '@/components/TrialContinueNowBanner'
import RegionPaidOnlyBanner from '@/components/RegionPaidOnlyBanner' // KINEO-E4-SAIDA-B-2026-09-29
import { regionFreeClipAvailable, regionPaidOnlyNoticeVisible } from '@/lib/freeFilmPolicy'
import { regionFreeFilmAvailable } from '@/lib/freeFilmPolicy' // KINEO-SAIDA-REGIAO-2026-10-07
import { REGION_FREE_FILM_CREDITS, regionFreeFilmAvailableFor, regionFreeFilmNeedsGrantRead } from '@/lib/freeFilmPolicy' // KINEO-DECISOES-PRECO-3110
import { readRegionFreeFilmGrantOnRecord } from '@/lib/regionFreeFilmGrant' // KINEO-DECISOES-PRECO-3110
import { blockedNeutralNoticeVisible } from '@/lib/freeFilmPolicy' // KINEO-PAIS-SEM-GRATIS-2026-10-13
import BlockedNeutralNotice from '@/components/BlockedNeutralNotice'
import ScenePreviewResumeBanner from '@/components/ScenePreviewResumeBanner' // KINEO-PREVIA-CENAS-2026-10-03
import { trialBannerReserveExpected } from '@/lib/layout/trialBannerReserve' // KINEO-STUDIO-CLS-2026-10-13
import { isSiteNovoExposedForEmail } from '@/lib/siteNovoServer'
import { SiteNovoProvider } from '@/lib/siteNovoContext'
import { RegrasDoCredito } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { regrasNaTela } from '@/lib/credits/regraNaTelaServer2701' // KINEO-CREDITO-POR-SEGUNDO-2612

// KINEO-ACQ-SPRINT-2026-07-29 — KEEP THE APP OUT OF THE SEARCH INDEX.
//
// WHAT WAS MEASURED (Google Search Console, sc-domain:usekineo.com, 29/07):
//   55 pages indexed · 43 NOT indexed · 8 total clicks from web search, ever.
//   26 of the 43 sit in "Discovered/Crawled — currently not indexed", which is
//   Google saying it has already seen those money pages and judged them not
//   worth the index.
//
// Meanwhile a `site:usekineo.com` search returns /avatar, /animate, /affiliate
// and /signup — logged-in app screens — ranking with titles Google cached
// BEFORE the rename: "AI Avatar Studio — ShortsForgeAI", "From $11.90/mo".
// Neither that brand nor that price exists anywhere in this codebase any more.
// So a searcher who finds Kineo today can be shown a dead brand at a price we
// never charged, on a screen they cannot use without an account.
//
// Two costs, both real:
//   1. Crawl budget. On a domain where Google is already declining 26 real
//      landing pages, every crawl spent on an app screen is one not spent on a
//      page built to convert.
//   2. Brand. The stale snippet IS the first impression.
//
// WHY noindex AND NOT robots.txt Disallow — this order matters and getting it
// backwards is a classic own-goal. `Disallow` blocks the CRAWL, and a page
// Google cannot crawl is a page whose `noindex` Google can never read, so an
// already-indexed URL would be frozen in the index with its stale title
// forever. The correct sequence is: serve noindex (here), let Google re-crawl
// and drop them, and only then consider blocking. `follow: true` is deliberate
// — internal links from these pages keep passing signal while they age out.
//
// The public marketing twins are NOT affected: /ai-avatar, /viral-now and the
// rest of the acquisition cluster live outside this route group and keep their
// own metadata.
export const metadata: Metadata = {
  robots: { index: false, follow: true },
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // No redirect — dashboard is public. Auth is enforced at the generate action.
  let profile = null
  let videosCount = 0
  if (user) {
    const { data } = await supabase
      .from('profiles')
      .select('is_pro, email, trial_status, has_paid, plan, video_credits, stripe_subscription_id, trial_ends_at, trial_credits_used, trial_credits_granted') // KINEO-STUDIO-CLS-2026-10-13: + as 3 colunas do trial (reserva do banner)
      .eq('id', user.id)
      .single()
    profile = data

    // PUSH #96 — `generations_used` is a dead column: it's written only by the
    // legacy app/api/generate/route.ts (old /create flow), never by the real
    // video pipeline (generate-video-fast/compose), so it's stuck at 0 for
    // every profile created since 2026-06-01. DashboardShell/Sidebar require a
    // `generationsUsed` number prop but never actually render its value today
    // (verified: Sidebar.tsx doesn't destructure it) — still, if it's ever
    // wired up for display, it should reflect something real. Reusing the
    // same "count rows in `videos`" approach as videos_count in
    // app/api/admin/users/route.ts.
    const { count } = await supabase
      .from('videos')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
    videosCount = count ?? 0
  }
  // KINEO-DECISOES-PRECO-3110 — fundador 31/10 ("1 sim, 2 não"): quem JÁ ganhou o filme de região (evento até o corte) vê "Seu primeiro filme é grátis".
  // Só lê o evento para conta de região sem pagar, sem vídeo e com saldo de 1 filme; conta nova (sem evento) segue no aviso de sempre.
  const regionProfile3110 = profile as { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null; video_credits?: number | null } | null // KINEO-DECISOES-PRECO-3110
  const regionGrant3110: boolean | null = user && videosCount === 0 && (regionProfile3110?.video_credits ?? 0) >= REGION_FREE_FILM_CREDITS && regionFreeFilmNeedsGrantRead(regionProfile3110) ? await readRegionFreeFilmGrantOnRecord(user.id) : false // KINEO-DECISOES-PRECO-3110
  const regionFilmOpen3110 = regionFreeFilmAvailable(regionProfile3110, videosCount) || regionFreeFilmAvailableFor(regionProfile3110, videosCount, regionGrant3110) // KINEO-DECISOES-PRECO-3110
  const siteNovoActive = isSiteNovoExposedForEmail(user?.email)

  return (
    <RegrasDoCredito valor={await regrasNaTela(supabase, user)}>
    <SiteNovoProvider active={siteNovoActive}>
    <DashboardShell
      userEmail={profile?.email ?? user?.email ?? ''}
      isPro={profile?.is_pro ?? false}
      generationsUsed={videosCount}
      isLoggedIn={!!user}
      annualWelcomeBar={await readAnnualWelcomeBar(supabase, user) /* KINEO-OFERTA-3H-0411 — no HTML, para a tela não pular */}
    >
      {/* KINEO-TRIAL-ENTRY-VISIBILITY-2026-08-08 — ANTES de `{children}` de
          propósito: em fluxo normal, no topo do `<main>`, é o único lugar do app
          que toda tela autenticada atravessa e que não cobre nada. `userKey`
          vem do servidor para respeitar dispensas anteriores. */}
      {/* KINEO-STUDIO-CLS-2026-10-13 — `reserve`: o servidor já sabe que a linha do filme grátis abre (teste ativo neste perfil e
          nenhum filme feito); o lugar fica guardado até o fetch voltar, e a tela não pula. */}
      {user && <PaymentConfirmedToast />}
      {user && REVERSE_TRIAL_ENABLED && <TrialActiveBanner userKey={user.id.slice(0, 8)} reserve={videosCount === 0 && trialBannerReserveExpected(profile as Parameters<typeof trialBannerReserveExpected>[0])} />}
      {/* KINEO-AVISO-RENOVACAO-RECUSADA-2026-09-18 — só monta com assinatura Stripe no perfil; o status vem da Stripe viva. */}
      {user && (
        <RenewalDeclinedBanner
          hasStripeSubscription={typeof (profile as { stripe_subscription_id?: string | null } | null)?.stripe_subscription_id === 'string'}
          plan={(profile as { plan?: string | null } | null)?.plan ?? null}
        />
      )}
      {/* KINEO-VERSAO-B-ENTRADA-1-DOLAR-2026-09-08 — quem nasceu card_required vê a
          porta única antes de qualquer outra coisa. Some sozinha quando paga. */}
      {user && (
        <TrialContinueNowBanner
          plan={(profile as { plan?: string | null } | null)?.plan ?? null}
          credits={typeof (profile as { video_credits?: number | null } | null)?.video_credits === 'number' ? (profile as { video_credits?: number | null }).video_credits ?? null : null}
        />
      )}
      {user && (
        <CardEntryBanner
          status={(profile as { trial_status?: string | null } | null)?.trial_status ?? null}
          hasPaid={(profile as { has_paid?: boolean | null } | null)?.has_paid === true}
          credits={typeof (profile as { video_credits?: number | null } | null)?.video_credits === 'number' ? (profile as { video_credits?: number | null }).video_credits ?? null : null}
        />
      )}
      {/* KINEO-E4-SAIDA-B-2026-09-29 — conta que nasceu fora do filme grátis (region_paid_only) lê a verdade
          em pt/en/es com o botão dos planos, nunca um erro seco no clique. Some quando paga. */}
      {/* KINEO-SAIDA-REGIAO-2026-10-07 (a) — com o filme grátis de região disponível (interruptor REGION_FREE_FILM_LIVE, saldo
          de 1 filme e nenhum vídeo ainda), a faixa anuncia o FILME primeiro; o clipe vem depois. Desligado: a linha de baixo,
          a de sempre. */}
      {user && regionFilmOpen3110 /* KINEO-DECISOES-PRECO-3110 */ && <Mensagem tipo="regiao"><RegionPaidOnlyBanner freeFilm freeClip={regionFreeClipAvailable(profile as { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null; video_credits?: number | null } | null)} /></Mensagem>}
      {user && regionPaidOnlyNoticeVisible(profile as { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null } | null) && !regionFilmOpen3110 /* KINEO-DECISOES-PRECO-3110 */ && <Mensagem tipo="regiao"><RegionPaidOnlyBanner freeClip={regionFreeClipAvailable(profile as { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null; video_credits?: number | null } | null)} /></Mensagem>}
      {/* KINEO-PAIS-SEM-GRATIS-2026-10-13 — conta 'blocked' (anti-abuso) lê um aviso neutro, sem oferta de compra. Exclusiva
          com as duas de cima: 'blocked' nunca é 'region_paid_only'. */}
      {user && blockedNeutralNoticeVisible(profile as { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null } | null) && <Mensagem tipo="dinheiro"><BlockedNeutralNotice /></Mensagem>}
      {/* KINEO-PREVIA-CENAS-2026-10-03 — depois de pagar, quem viu a prévia volta ao Studio com o roteiro a 1 clique. Só para
          conta que já pode fazer filme (pagou ou tem plano); o aviso só aparece com a prévia guardada no navegador. */}
      {user && ((profile as { has_paid?: boolean | null } | null)?.has_paid === true || !['free', ''].includes(String((profile as { plan?: string | null } | null)?.plan ?? 'free').toLowerCase())) && <ScenePreviewResumeBanner ownerId={user.id} />}
      {user && trialPedidoVisivel(profile as { trial_status?: string | null; has_paid?: boolean | null; plan?: string | null } | null) && <Mensagem tipo="gratis"><TrialPedidoBanner /></Mensagem>}{/* KINEO-TRIAL-A-PEDIDO-0411 */}
      <Suspense fallback={null}>
        <ChatGptWelcomeBanner />
      </Suspense>
      {user && (filmeNaFrente(user.email)
        ? <Entrega3112 actor={user.id}><ActiveRenderPill /></Entrega3112>
        : <ActiveRenderPill />)}
      {/* A linha de fim do teste fica no fluxo e usa a mesma chave por conta. */}
      {user && REVERSE_TRIAL_ENABLED && <TrialDowngradeModal key={user.id} userKey={user.id.slice(0, 8)} actor={user.id} />}
      {user && isDryRunAccount(user.email) && <Suspense fallback={null}><InternoNaAba3112 dono={user.id} /></Suspense>}
      <PortaDaConta actor={user && portaDoFilmeAtiva(contaDaCasaExata(user.email)) ? user.id : null}><Take2House internal={!!user && contaDaCasaExata(user.email)}>{children}</Take2House></PortaDaConta>
      <WorkspaceSecondaryNotice>
        {user && <ReferralPromoBanner />}
      </WorkspaceSecondaryNotice>
      <EnablePushBanner />
      {user && <ReferralAutoTrigger />}
      {user && <AffiliateAutoTrigger />}
    </DashboardShell>
    </SiteNovoProvider>
    </RegrasDoCredito>
  )
}
