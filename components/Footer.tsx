
import { ADS_VISIVEL, CLIP_VISIVEL, RECREATE_VISIVEL } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-CLIP-RECREATE-3011
import { KineoBrandIcon } from '@/components/KineoBolt'
// KINEO-CONSENTIMENTO-1610 — 'Your privacy choices': abre o painel de consentimento (components/ConsentManager.tsx).
import { PrivacyChoicesLink } from '@/components/ConsentManager'
// Push #116 — global footer for public marketing surfaces (/, /start,
// /pricing, /login, /signup, /terms, /privacy, /not-found). Stays out
// of (dashboard)/* so signed-in surfaces don't pick up duplicated
// chrome — the sidebar there already carries the legal pointers.
//
// ROBO5-UX-2026-06-28 — expanded into an accessible <nav> with internal
// links to the high-intent pages (pricing, the topic→Short landing, the
// cheapest-AI page, the free tools, an alternatives comparison, and the
// free-start CTA). Improves SEO crawl depth (one hop from every public
// page to every money page) and keyboard/screen-reader navigation. Pure
// server component — no 'use client', same default export, styling tokens
// kept inline to match the rest of the marketing chrome.

import Link from 'next/link'
import { createEntryForContentHref, createEntryHref, publicCreateCtaHref } from '@/lib/create/entry'
import ShowcaseLabel from '@/components/showcase/ShowcaseLabel'
import { SHOWCASE_PUBLIC } from '@/lib/showcaseTelemetry'
import { InterfaceLanguageSelect, UiLabel } from '@/components/InterfaceLanguage'
import { FOOTER_PRESENTATION_CSS } from '@/lib/ui/footerPresentation'
import RotuloZero from '@/components/homeZero/Rotulo'
import { MADE_WITH_KINEO_HREF, MADE_WITH_KINEO_LABEL } from '@/lib/homeGaleria'
import { MENU_CARTOON_HREF, MENU_CONNECTOR_HREF, MENU_CONNECTOR_LABEL } from '@/lib/ui/homeRemodela2010'
import { NOMES_DE_PRODUTO } from '@/lib/ui/nomesDeProduto'
import CostCalculatorLink from '@/components/CostCalculatorLink'
import FooterBusinessLink from '@/components/FooterBusinessLink'
import AdvertiserIdentity from '@/components/AdvertiserIdentity' // KINEO-GOOGLE-FAXINA-1011 — quem opera a Kineo (lib/legal/advertiser.ts)
// PROVA-SOCIAL-REAL-2026-07-02 — client badge with real DB counts; self-hides
// when the numbers are low or the stats API fails, so the footer stays honest.
import LiveStatsBadge from '@/components/LiveStatsBadge'
import { swapFreeTierCopy as ft } from '@/lib/freeTierOffer'
import { getFreeTierOffer, CARD_ENTRY_COPY } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { footerBusinessDestinationForHref } from '@/lib/growth/footerBusinessDiscovery'
import { AVATAR_PUBLIC } from '@/lib/engineLaunch' // KINEO-AVATAR-FORA-2026-09-28
// SPRINT16H-B-C-2026-09-27 — as 8 páginas /ads/for/<segmento> (G1, em produção) só tinham
// entrada pelo sitemap e entre si. Este rodapé é a única superfície global que já carrega o
// link de negócios, então a sublista nasce DERIVADA de ADS_SEGMENTS (adsSegmentPath +
// shortName) — nunca uma lista digitada; segmento novo na fonte entra aqui sozinho.
import { ADS_SEGMENTS, adsSegmentPath } from '@/lib/growth/adsSegments'
import { isSiteNovoPublicSeoActive } from '@/lib/siteNovoSeo'
import { SEO_LUZ_FOOTER_CSS } from '@/components/siteNovo/seoLuzStyle'

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
const OFFER = getFreeTierOffer()

const linkStyle: React.CSSProperties = {
  color: 'var(--muted)',
  textDecoration: 'none',
}

// Sublista do link de negócios: um destino por segmento, derivado da fonte (ver import acima).
const ADS_SEGMENT_SUBLIST: { title: string; links: { href: string; label: string }[] } = {
  title: 'Video ads for…',
  links: ADS_SEGMENTS.map((segment) => ({ href: adsSegmentPath(segment.slug), label: segment.shortName })),
}

// Internal navigation grouped for crawl depth + human wayfinding.
// KINEO-FILMS-DIRETO-1311 — engines leave the product menu, while their published guides stay one link away for readers and crawlers.
const ENGINE_GUIDE_SUBLIST = {
  title: 'AI video engine guides',
  links: [
    { href: '/ai-video-generator/for/text-to-video', label: 'Text to video' },
    { href: '/ai-video-generator/kling-4', label: 'Kling 4.0' },
    { href: '/ai-video-generator/for', label: 'All video formats' },
  ],
}

const navGroups: { title: string; links: { href: string; label: string; costCalculator?: boolean; sublist?: typeof ADS_SEGMENT_SUBLIST }[] }[] = [
  {
    title: 'Product',
    // ═══════════════════════════════════════════════════════════════════════
    // KINEO-ORPHAN-REVENUE-2026-08-06 — AUDITORIA DE ÓRFÃS (sprint 16h).
    //
    // Cruzando as 38 entradas do sitemap com os links internos REAIS do
    // repositório (sitemap e rotas /api não contam: nenhum dos dois passa
    // autoridade), TRÊS páginas tinham ZERO link interno — e as três são
    // páginas de RECEITA, o que é o oposto de coincidência:
    //   · /make-money-clipping-with-ai (0.9) — 389 linhas, intenção de dinheiro,
    //     e o destino das DMs de 03/08 para ~6.000 clippers do Whop;
    //   · /ai-avatar (0.8) — o próprio comentário do arquivo se descreve como
    //     "public sales landing for the AI Avatar add-on (revenue page)";
    //   · /facts (0.7) — a página AEO feita para ChatGPT/Perplexity, cujo
    //     comentário diz "Linked from /llms.txt and the sitemap", isto é, foi
    //     desenhada SEM link em HTML. E o canal de answer engine é o de melhor
    //     conversão já medido aqui (docs/growth 23/07: ChatGPT trouxe os DOIS
    //     checkouts da semana; o Google trouxe uma sessão e zero).
    //
    // Estar no sitemap não é ser linkada: sitemap é um convite, link interno é
    // um voto. Página que só recebe convite fica em "Discovered – currently not
    // indexed", que é exatamente o número que o placar diário persegue. A
    // correção é de uma linha por página e não publica NADA de novo — respeita
    // a regra de não lançar página de SEO enquanto houver órfã não rastreada;
    // ela ATACA essa regra pelo lado certo, que é irrigar o que já existe.
    //
    // Efeito medido (não estimado): 0 → 26 links internos para cada uma. 26 é o
    // número de páginas públicas que renderizam este rodapé, não as 54 públicas
    // do app — o Footer não está no layout raiz.
    // ═══════════════════════════════════════════════════════════════════════
    links: [
      ...(ADS_VISIVEL ? [{ href: '/ads', label: 'Videos for businesses', sublist: ADS_SEGMENT_SUBLIST }] : []), // KINEO-ESCONDE-ADS-3011 — dono 30/11 15:30: sai do rodapé com a sublista; /ads e /ads/for/<segmento> seguem no ar e no sitemap · 27/09: porta pública (200 para todos); /ads/new mandava visitante ao /login
      // KINEO-NOITE-2026-08-17 — os produtos novos do dia entram no rodape
      // (26 paginas publicas linkando; nenhuma pagina nasce orfa).
      ...(SHOWCASE_PUBLIC ? [{ href: '/showcase', label: 'Showcase' }] : []),
      { href: '/create/image', label: 'AI image generator — 6 engines' },
      { href: '/made-with-kineo', label: 'Made with Kineo' },
      ...(RECREATE_VISIVEL ? [{ href: '/recreate', label: 'Recreate — put yourself in the clip' }] : []), // KINEO-ESCONDE-CLIP-RECREATE-3011 — dono 30/11: sai do rodapé; a página segue no ar · // KINEO-MENU-RECREATE-1211 — par do topo da home: a grade de todos os modelos
      ...(CLIP_VISIVEL ? [{ href: publicCreateCtaHref('/clips', 'clip'), label: 'AI clips — photo or text to clip' }] : []), // KINEO-ESCONDE-CLIP-RECREATE-3011 · // KINEO-HOME-REMODELA-2010 — saíram do topo com o "More tools" (fundador 20/10): seguem a 1 clique no rodapé
      { href: '/spaces', label: 'Spaces — empty space in, finished space out' }, // KINEO-HOME-REMODELA-2010
      { href: '/ai-video-generator', label: 'AI video engine guides', sublist: ENGINE_GUIDE_SUBLIST }, // KINEO-HOME-REMODELA-2010
      { href: '/audio', label: 'AI voice generator (text to speech)' },
      { href: '/ai-video-upscaler', label: 'AI video upscaler & enhancer' },
      // KINEO-AVATAR-FORA-2026-09-28 — o link sai com o Avatar fora do catálogo (fundador 27/09: "avatar sai por hora");
      // a página continua no ar (noindex) e o link volta sozinho com AVATAR_PUBLIC=true.
      ...(AVATAR_PUBLIC ? [{ href: '/ai-avatar', label: 'AI Avatar video — your face, any script' }] : []),
      // `&` literal, NÃO `&amp;`: isto é uma string JS renderizada como
      // {children}, não texto JSX — a entidade HTML sairia na tela como texto.
      { href: '/facts', label: 'Kineo facts & numbers (citable)' },
      { href: '/free-ai-shorts-generator', label: 'Free AI Shorts generator' },
      { href: '/free-ai-shorts/cartoon', label: 'Cartoon Shorts' },
      { href: '/ai-kids-cartoon-videos', label: 'Cartoon characters and stories' },
      { href: '/faceless-video-generator', label: 'Faceless video generator' },
      // KINEO-VISIBILIDADE-CHATGPT-2026-10-06 — as páginas citáveis (preço por vídeo, data, FAQ) nascem com link de todo rodapé.
      { href: '/faceless-youtube-shorts-generator', label: 'AI faceless YouTube Shorts generator' },
      { href: '/ai-video-generator/for/text-to-video', label: 'Turn a script into a film' },
      { href: '/kineo-vs-kineo-studio', label: 'Kineo vs kineo.studio' },
      // KINEO-INDICE-VIDEO-IA-2026-10-06 — o índice mensal (dado original) entra no mesmo bloco de páginas citáveis.
      { href: '/ai-video-index', label: 'AI Video Index (render time per engine)' },
      { href: '/youtube-shorts-from-topic', label: 'YouTube Shorts from a topic' },
      { href: '/text-to-video-shorts', label: 'Text to video Shorts' },
      // KINEO-CHATGPT-INTENT-2026-08-10 — o rodapé é o que impede a página de
      // nascer órfã (mesma lógica do bloco no topo deste grupo): 26 páginas
      // públicas renderizam este Footer, então a nova entra com 26 links
      // internos em vez de 0. O canal `chatgpt` virou o maior de entrada
      // externa em 09/08 e não havia superfície falando com ele.
      { href: '/chatgpt-to-youtube-shorts', label: 'ChatGPT script to YouTube Short' },
      // KINEO-WORKS-WITH-CLAUDE-2026-09-30 — o conector da Kineo no Claude (/claude-connector), em todo rodapé.
      // KINEO-CLAUDE-1CLIQUE-2026-09-30 — direto no painel de conexão (#connect), com a origem para a medição.
      { href: '/claude-connector?src=footer#connect', label: 'Use Kineo in Claude' },
      { href: '/cheapest-ai-shorts-maker', label: 'Cheapest AI Shorts maker', costCalculator: true },
      { href: '/ai-shorts-without-filming', label: 'Shorts without filming' },
      { href: '/faceless-channel-ideas', label: 'Faceless channel ideas (2026)' },
      { href: '/niche-picker', label: 'Faceless niche picker' },
      { href: '/widget', label: 'Shorts idea widget' },
      { href: '/state-of-ai-shorts-2026', label: 'State of AI Shorts 2026' },
      // KINEO-CASE-STUDY-2026-07-31 — prova viva: canal real no Autopilot, numeros semanais.
      { href: '/youtube-automation-case-study', label: 'Live case study: our channel on Autopilot' },
      { href: '/ai-shorts-for-agencies', label: 'AI Shorts for agencies & client work' },
      // KINEO-AGENCIAS-2026-10-13 — programa de agências (revenda do Business, 30% recorrente): o rodapé é o link global.
      { href: '/agencies', label: 'Agency partner program - resell Kineo' },
      { href: '/trust', label: 'Trust Center — privacy, payments & ownership' },
      { href: '/partners', label: 'Affiliate program - 30% recurring' }, // KINEO-AFILIADO-30-NOVOS-2026-10-13 (era 40%, KINEO-AFILIADOS-40-2026-10-06): espelho de AFFILIATE_COMMISSION_PCT (a chave das 15 traduções em lib/ui é este texto)
      // ═══════════════════════════════════════════════════════════════════════
      // KINEO-AFFILIATE-DEDUPE-2026-07-30 — o segundo link foi REMOVIDO daqui.
      //
      // O que existia: duas linhas consecutivas no rodapé com rótulo praticamente
      // idêntico — 'Affiliate program - 30% recurring' (/partners) e
      // 'Affiliate Program — 30% recurring' (/affiliate). Para quem lê, é um bug
      // de duplicação; a diferença era só o hífen contra o travessão.
      //
      // Por que o de /affiliate saiu, e não o de /partners:
      //   1. /affiliate vive no route group (dashboard), que serve `noindex,
      //      follow` desde 29/07. Link de rodapé para página noindex não constrói
      //      nada — só gasta crawl num domínio onde 21 landing pages REAIS nunca
      //      foram rastreadas.
      //   2. É uma tela logada. O rodapé é lido majoritariamente por visitante
      //      anônimo, que clica e bate num muro de cadastro.
      //   3. /partners é a página pública, indexável, que explica o modelo.
      //
      // MEDIDO em 30/07, história inteira do banco: `affiliate_clicks` = 0 e
      // `affiliate_referrals` = 0. Zero cliques desde sempre, apesar de duas
      // linhas de rodapé, uma página de marketing, uma tela de dashboard e quatro
      // tabelas. Pela regra de morte do prompt diário, o programa de afiliados é
      // uma alavanca morta — está registrado no relatório da sprint.
      //
      // O programa NÃO foi desligado: dormente ele não custa nada, e desligar
      // uma promessa pública de 40% recorrente é decisão do fundador, não minha.
      // O que eu tirei é a duplicação e o link que não podia funcionar.
      //
      // (Contexto do PUSH #95, que adicionou este link: na época /affiliate não
      // tinha nenhum link interno no app. Isso continua verdade e continua certo
      // resolver — mas o lugar é a Sidebar do usuário LOGADO, que já tem um
      // (components/Sidebar.tsx), não o rodapé público.)
      // ═══════════════════════════════════════════════════════════════════════
      { href: '/pricing', label: 'Pricing' },
      { href: publicCreateCtaHref('/signup'), label: CARD_ENTRY_COPY.ctaShort }, // KINEO-VERSAO-B-2026-09-08
    ],
  },
  {
    title: 'Free tools',
    links: [
      { href: '/free-ai-shorts-generator', label: 'Free AI Shorts generator' },
      { href: '/free-ai-shorts', label: 'Free AI Shorts by niche' },
      // KINEO-LINKS-INTERNOS-0612 — irriga a pagina #1 compradora e as 3 portas indexadas (de/fr/es; zero lingua fora do indice).
      { href: '/ai-video-generator/for/story-videos', label: 'AI story video generator' },
      { href: '/free-shorts-generator/de', label: 'KI-Shorts Generator (DE)' },
      { href: '/free-shorts-generator/fr', label: 'Générateur de Shorts IA (FR)' },
      { href: '/generador-de-shorts-gratis', label: 'Generador de Shorts IA (ES)' },
      // KINEO-SCRIPT-LIBRARY-2026-08-03 — the single most valuable link added in
      // this change. /scripts is the parent of 575 previously ORPHAN /v/[id]
      // pages; putting it in the global footer means every public page on the
      // domain is one hop from the library, and the library is one hop from
      // every script. Without this the hub would itself be an orphan.
      { href: '/free-script-generator', label: 'Free script generator' },
      { href: '/comment-to-video', label: 'Comment to Short script' },
      { href: '/product-to-video-script', label: 'Product video ad script' },
      { href: '/business-video-content-plan', label: 'Business video content planner' },
      { href: '/client-video-brief-generator', label: 'Client video brief generator' },
      { href: '/real-estate-video-maker', label: 'Real estate video maker' },
      { href: '/free-hook-generator', label: 'Free hook generator' },
      { href: '/youtube-shorts-title-generator', label: 'Shorts title & hashtag generator' },
      { href: '/youtube-shorts-script-timer', label: 'Shorts script timer' },
      { href: '/viral-score', label: 'Free viral score' },
      { href: '/shorts-money-calculator', label: 'Shorts money calculator' },
    ],
  },
  {
    title: 'Shorts money & growth',
    links: [
      // KINEO-ORPHAN-REVENUE-2026-08-06 — ver o bloco no topo do grupo 'Product'.
      // Esta é a página de intenção de DINHEIRO (prioridade 0.9 no sitemap) e o
      // destino das DMs enviadas em 03/08 para as 3 comunidades de clipping do
      // Whop (~6.000 clippers). Ela estava no sitemap e em NENHUM link interno.
      { href: '/make-money-clipping-with-ai', label: 'Make money clipping with AI' },
      { href: '/how-much-do-youtube-shorts-pay', label: 'How much do Shorts pay?' },
      { href: '/youtube-shorts-rpm-by-niche', label: 'Shorts RPM by niche (2026)' },
      { href: '/best-ai-shorts-generators', label: 'Best AI Shorts generators' },
      { href: '/can-you-monetize-ai-videos', label: 'Can you monetize AI videos?' },
      { href: '/tiktok-vs-youtube-shorts-monetization', label: 'TikTok vs Shorts: which pays more?' },
    ],
  },
  {
    title: 'Compare',
    links: [
      { href: '/alternatives', label: 'All comparisons' },
      { href: '/alternatives/opusclip', label: 'Kineo vs OpusClip' },
      { href: '/alternatives/invideo', label: 'Kineo vs InVideo' },
      { href: '/alternatives/heygen', label: 'Kineo vs HeyGen' },
      { href: '/alternatives/quso', label: 'Vidyo.ai / Quso pricing' },
    ],
  },
]

export default function Footer({ showStats = true, homeCompact = false }: { showStats?: boolean; homeCompact?: boolean }) {
  const footerCss = isSiteNovoPublicSeoActive() ? FOOTER_PRESENTATION_CSS + '\n' + SEO_LUZ_FOOTER_CSS : FOOTER_PRESENTATION_CSS
  const lista = (group: (typeof navGroups)[number]) => (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {group.links.map((link) => {
        const businessDestination = footerBusinessDestinationForHref(link.href)
        return (
          <li key={link.href} style={{ marginBottom: 7 }}>
            {link.costCalculator ? (
              <CostCalculatorLink placement="global_footer" style={linkStyle}>
                <UiLabel>{link.label}</UiLabel>
              </CostCalculatorLink>
            ) : businessDestination ? (
              <FooterBusinessLink
                destination={businessDestination}
                href={link.href}
                style={linkStyle}
              >
                <UiLabel>{link.label}</UiLabel>
              </FooterBusinessLink>
            ) : (
              <Link href={link.href} style={linkStyle}>
                {link.href === '/showcase' ? <ShowcaseLabel /> : <UiLabel>{link.label}</UiLabel>}
              </Link>
            )}
            {link.sublist && (
              <div className="footer-sublist" style={{ margin: '4px 0 0 12px' }}>
                <span style={{ display: 'block', fontSize: 12 }}><UiLabel>{link.sublist.title}</UiLabel></span>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {link.sublist.links.map((item) => (
                    <li key={item.href} style={{ marginBottom: 7 }}>
                      <Link href={item.href} style={linkStyle}>
                        <UiLabel>{item.label}</UiLabel>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
  const legal = (
    <>
        {/* Real live stats — renders nothing when unavailable/low */}
        {showStats && (
          <div style={{ marginBottom: 10 }}>
            <LiveStatsBadge />
          </div>
        )}
        <div style={{ fontWeight: 600 }}><UiLabel>
          © 2026 Kineo · All rights reserved
        </UiLabel></div>
        <div
          style={{
            marginTop: 6,
            display: 'inline-flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '0 14px',
          }}
        >
          <Link href="/terms" style={linkStyle}><UiLabel>
            Terms of Service
          </UiLabel></Link>
          <span aria-hidden style={{ opacity: 0.4 }}>
            ·
          </span>
          <Link href="/privacy" style={linkStyle}><UiLabel>
            Privacy Policy
          </UiLabel></Link>
          <span aria-hidden style={{ opacity: 0.4 }}>
            ·
          </span>
          {/* KINEO-CONSENTIMENTO-1610 — recusar Google Ads/TikTok/Clarity em qualquer região (opt-out dos EUA). */}
          <PrivacyChoicesLink style={linkStyle}><UiLabel>
            Your privacy choices · Do not sell or share
          </UiLabel></PrivacyChoicesLink>
          <span aria-hidden style={{ opacity: 0.4 }}>
            ·
          </span>
          <Link href="/trust" style={linkStyle}><UiLabel>
            Trust Center
          </UiLabel></Link>
          <span aria-hidden style={{ opacity: 0.4 }}>
            ·
          </span>
          {/* KINEO-GOOGLE-FAXINA-1011 — Support e Refunds no rodapé público (o revisor do Google Ads procura os dois). */}
          <Link href="/support" style={linkStyle}><UiLabel>
            Support
          </UiLabel></Link>
          <span aria-hidden style={{ opacity: 0.4 }}>
            ·
          </span>
          <Link href="/refund" style={linkStyle}><UiLabel>
            Refunds
          </UiLabel></Link>
          <span aria-hidden style={{ opacity: 0.4 }}>
            ·
          </span>
          <a href="mailto:support@usekineo.com" style={linkStyle}><UiLabel>
            Contact
          </UiLabel></a>
        </div>
        <AdvertiserIdentity footer style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--muted)' }} />
    </>
  )
  // KINEO-FIM-DA-HOME-2312 — dono 23/12: "essa parte a gente tem que inovar tudo". Na home e no conector o rodapé é curto: marca, seis
  // caminhos, idioma e a linha legal inteira. Os guias, as ferramentas e as comparações continuam no HTML, num bloco só, fechado.
  if (homeCompact) return (
    <footer className="kineo-footer" data-home="">
      <div className="kf-topo">
        <Link href="/" className="kf-marca"><KineoBrandIcon size={34} /> Kineo</Link>
        <nav className="kf-menu" aria-label="Footer">
          <Link href={createEntryHref('film', '/studio', false)}><UiLabel>{NOMES_DE_PRODUTO.film.curto}</UiLabel></Link>
          <Link href={createEntryForContentHref('cartoon', MENU_CARTOON_HREF, '/kids-cartoon', false)}><UiLabel>{NOMES_DE_PRODUTO.cartoon.curto}</UiLabel></Link>
          <Link href={MADE_WITH_KINEO_HREF}>{MADE_WITH_KINEO_LABEL}</Link>
          <Link href={MENU_CONNECTOR_HREF}>{MENU_CONNECTOR_LABEL}</Link>
          <Link href="/pricing"><UiLabel>Pricing</UiLabel></Link>
          <Link href="/partners"><RotuloZero>Affiliates</RotuloZero></Link>
        </nav>
        <InterfaceLanguageSelect />
      </div>
      <details className="kf-guias">
        <summary><RotuloZero>Guides and comparisons</RotuloZero></summary>
        <div>{navGroups.map((group) => <section key={group.title}><h2><UiLabel>{group.title}</UiLabel></h2>{lista(group)}</section>)}</div>
      </details>
      <div className="kf-legal">
        <div>
          {legal}
        </div>
        {/* KINEO-TAAFT-BADGE-2026-07-01 — verification embed. */}
        <div className="kf-selos">
          <a href="https://theresanaiforthat.com/ai/kineo/?ref=featured&v=11418043" target="_blank" rel="nofollow noreferrer">
            <img width={120} height={25} loading="lazy" decoding="async" src="https://media.theresanaiforthat.com/featured-on-taaft.png?width=600" alt="Featured on There's An AI For That" />
          </a>
          <a href="https://fazier.com" target="_blank" rel="noreferrer" style={linkStyle}><UiLabel>Launched on Fazier</UiLabel></a>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: footerCss }} />
    </footer>
  )
  return (
    <footer
      className="kineo-footer"
      style={{
        borderTop: '1px solid rgba(255,255,255,.06)',
        padding: '32px 16px 28px',
        marginTop: 24,
        background: 'transparent',
        color: 'var(--muted)',
        fontSize: 12,
        lineHeight: 1.5,
      }}
    >
      {/* Brand + positioning tagline */}
      <div style={{ textAlign: 'center', marginBottom: 22 }}>
        <Link
          href="/"
          style={{ ...linkStyle, color: 'var(--text)', fontWeight: 800, fontSize: 15 }}
        >
          <KineoBrandIcon size={20} /> Kineo
        </Link>
        <p style={{ margin: '6px auto 0', maxWidth: 460, color: 'var(--muted)' }}><UiLabel>
          Turn one idea into a ready-to-post faceless YouTube Short — script,
          AI voiceover, AI scenes &amp; captions in a few minutes. </UiLabel><UiLabel>{ft(OFFER, 'Create, download and share up to 3 watermarked Fast videos every 24h, no card.', OFFER.copy.headline)}</UiLabel><UiLabel> Paid plans unlock clean MP4s.
        </UiLabel></p>
        <div style={{ marginTop: 16 }}><InterfaceLanguageSelect /></div>
      </div>

      {/* Internal navigation — improves crawl depth + accessibility */}
      <nav
        className="footer-navigation"
        aria-label="Footer"
        // KINEO-FOOTER-ALIGN-2026-08-15 — era flex-wrap com maxWidth 720: as 4
        // colunas nao cabiam, a COMPARE caia pra segunda linha centralizada e o
        // rodape parecia quebrado (print do fundador). Grid de colunas iguais,
        // topo alinhado; auto-fit empilha sozinho no mobile.
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          alignItems: 'start',
          gap: '28px 40px',
          maxWidth: 1060,
          margin: '0 auto 24px',
          textAlign: 'left',
        }}
      >
        {navGroups.map((group) => (
          <details key={group.title} className="footer-group">
            <summary>
            <h2
              style={{
                margin: '0 0 10px',
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--muted)',
              }}
            >
              <UiLabel>{group.title}</UiLabel>
            </h2>
            </summary>
            {lista(group)}
          </details>
        ))}
      </nav>

      {/* Legal + contact (preserved) */}
      <div style={{ textAlign: 'center' }}>
        {legal}
      </div>
      <style dangerouslySetInnerHTML={{ __html: footerCss }} />
    </footer>
  )
}
