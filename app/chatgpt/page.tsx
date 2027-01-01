import { BuyerLead2011, BuyerDecision2011, BuyerFaq2011 } from '@/components/seo/BuyerDecision2011'
import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import Link from 'next/link'
import Footer from '@/components/Footer'
import { activeFreeFirstFilmOfferSentence, swapFreeTierCopy as ft, TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { getFreeTierOffer } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import {
  ASSISTANT_PASTE_PROMPT,
  DEFAULT_DURATION,
  DURATIONS, LONG_SCRIPT_GUIDANCE, pasteWordBudget,
  HANDOFF_TTL_DAYS,
  PASTE_ASSISTANTS,
  SCRIPT_MAX_CHARS,
  type PasteAssistant,
} from '@/lib/gptHandoff'
import ChatgptPastePanel from './ChatgptPastePanel'
import { HOME_CARD_TRAILERS_0411 } from '@/lib/ui/homeCardsTrailer0411'
import ChatgptPluginGuide from './ChatgptPluginGuide'
import HouseVideoSchema from '@/components/seo/HouseVideoSchema'
import { CHATGPT_INSTALL_GUIDE_ENABLED, CHATGPT_PLUGIN_NAME, CHATGPT_PLUGIN_SUMMARY } from '@/lib/mcp/chatgptInstallGuide0612'
import { CLAUDE_STUDIO_CONNECT_ANCHOR } from '@/lib/claudeConnect'
import { PaginaClaraCards, PaginaClaraTopo } from '@/components/seo/PaginaClara' // KINEO-PAGINAS-IA-CLARAS-2110 — o menu do topo e os 4 cards da home
import { PAGINA_CLARA_CLASSE, PAGINA_CLARA_FUNDO } from '@/lib/seo/paginasIaClaras2110' // KINEO-PAGINAS-IA-CLARAS-2110

// [KINEO-TRIAL-SWAP-2026-08-07] — oferta do free tier (flag OFF = copy atual).
const OFFER = getFreeTierOffer()

export const dynamic = 'force-static'

const BASE = 'https://www.usekineo.com'
/** K1 — a etiqueta do canal, a MESMA de CHANNEL_TAGS.paste_page.utmSource. */
const PRICING_HREF = '/pricing?utm_source=paste_page'

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: 'ChatGPT Script to Video — Make a Film in ChatGPT | Kineo',
  description: CHATGPT_PLUGIN_SUMMARY,
  alternates: { canonical: `${BASE}/chatgpt` },
  openGraph: {
    title: `${CHATGPT_PLUGIN_NAME} in ChatGPT`,
    description: CHATGPT_PLUGIN_SUMMARY,
    url: `${BASE}/chatgpt`,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${CHATGPT_PLUGIN_NAME} in ChatGPT`,
    description: CHATGPT_PLUGIN_SUMMARY,
  },
}

const ACCENT = '#0A5CFF'
const MUTED = '#5A5F67'
const CARD: CSSProperties = { background: '#FFFFFF', border: '1px solid #E4E4E0', borderRadius: 14 }

/** Rótulos humanos dos ids de PASTE_ASSISTANTS (a lista é da lib; o rótulo é UI). */
const ASSISTANT_LABELS: Readonly<Record<PasteAssistant, string>> = {
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  gemini: 'Gemini',
  perplexity: 'Perplexity',
  other: 'Another AI',
}

/** Só links, nada mais: abrem em aba nova, sem opener. */
const ASSISTANT_LINKS: readonly { label: string; href: string }[] = [
  { label: 'Open ChatGPT', href: 'https://chatgpt.com/' },
  { label: 'Open Claude', href: 'https://claude.ai/' },
  { label: 'Open Gemini', href: 'https://gemini.google.com/' },
]

export default function ChatgptPastePage() {
  const PasteHeading = CHATGPT_INSTALL_GUIDE_ENABLED ? 'h2' : 'h1'
  const h2: CSSProperties = { fontSize: 'clamp(1.35rem, 3.5vw, 1.8rem)', fontWeight: 650, margin: '46px 0 12px' }
  const p: CSSProperties = { fontSize: '1rem', color: '#2A2F37', lineHeight: 1.7, margin: '0 0 14px' }
  const small: CSSProperties = { fontSize: '0.9rem', color: MUTED, lineHeight: 1.6, margin: '0 0 14px' }
  const link: CSSProperties = { color: ACCENT, textDecoration: 'none' }
  const step: CSSProperties = {
    display: 'inline-block',
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: ACCENT,
    border: '1px solid rgba(10,92,255,0.35)',
    background: '#E8EFFF',
    borderRadius: 999,
    padding: '6px 12px',
  }

  return (
    <main
      className={PAGINA_CLARA_CLASSE}
      style={{
        minHeight: '100vh',
        background: PAGINA_CLARA_FUNDO,
        color: '#0E1116',
        fontFamily: 'var(--font-sans), Arial, sans-serif',
      }}
    >
      <PaginaClaraTopo />{/* KINEO-PAGINAS-IA-CLARAS-2110 */}
      {HOME_CARD_TRAILERS_0411.films?.[0] && <link rel="preload" as="image" href={HOME_CARD_TRAILERS_0411.films[0].poster} fetchPriority="high" />}
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '40px 20px 88px' }}>
        <nav aria-label="Breadcrumb" style={{ margin: '0 0 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>
            <Link href="/" style={{ color: MUTED, textDecoration: 'none', fontSize: '0.85rem' }}>Home</Link>
            <span style={{ color: MUTED, fontSize: '0.85rem' }}> / </span>
            <span style={{ color: '#2A2F37', fontSize: '0.85rem' }}>ChatGPT script to video</span>
          </span>
          {/* K1 — "See plans" visível, etiquetado com o canal. */}
          <Link href={PRICING_HREF} style={{ color: MUTED, fontSize: '0.9rem', textDecoration: 'none' }}>
            See plans →
          </Link>
        </nav>

        {CHATGPT_INSTALL_GUIDE_ENABLED && <ChatgptPluginGuide />}
        <PasteHeading style={{ fontSize: 'clamp(2rem, 5vw, 2.9rem)', fontWeight: 650, lineHeight: 1.1, margin: '18px 0 0' }}>
          You write the script with ChatGPT. Kineo turns it into the film.
        </PasteHeading>
        <BuyerLead2011 kind="script" />
        <p style={{ fontSize: '1.08rem', color: '#2A2F37', lineHeight: 1.65, margin: '16px 0 0', maxWidth: 780 }}>
          Prefer to work on the website? Copy the prompt below into ChatGPT, Claude or Gemini and let it
          write the narration. Paste what it wrote into the box, and Kineo Studio opens with your script, length and engine
          already filled in. Nothing is generated until you press Generate there.
        </p>
        <PaginaClaraCards />{/* KINEO-PAGINAS-IA-CLARAS-2110 — os 4 cards da home logo abaixo do título e da 1ª frase (a resposta citável continua sendo o 1º parágrafo depois do H1) */}
        <HouseVideoSchema src={HOME_CARD_TRAILERS_0411.films?.[0]?.src} />
        <p style={{ fontSize: 13, color: ACCENT, fontWeight: 700, margin: '12px 0 0' }}>
          {ft(OFFER, 'Up to 3 watermarked Fast videos / 24h', OFFER.copy.chip)} ·{' '}
          <Link href={PRICING_HREF} style={link}>See plans</Link>
        </p>

        {/* ── Passo 1 ── */}
        <div style={{ marginTop: 48 }}>
          <span style={step}>Copy the prompt</span>
        </div>
        <h2 style={{ ...h2, margin: '14px 0 8px' }}>Copy this into your AI</h2>
        <p style={p}>
          One copy-and-paste prompt asks your AI for a narration sized to the length you pick, written to be read aloud.
          The AI will ask you one question — how long the video should be — then write the script.
        </p>
        <ChatgptPastePanel
          prompt={ASSISTANT_PASTE_PROMPT}
          durations={DURATIONS}
          maxWords={pasteWordBudget(DEFAULT_DURATION).max}
          longScriptGuidance={LONG_SCRIPT_GUIDANCE}
          defaultDuration={DEFAULT_DURATION}
          trialDuration={activeFreeFirstFilmOfferSentence(OFFER) ? TRIAL_FREE_FILM_SECONDS : undefined}
          scriptMaxChars={SCRIPT_MAX_CHARS}
          assistants={PASTE_ASSISTANTS.map((id) => ({ id, label: ASSISTANT_LABELS[id] }))}
          cardStyle={CARD}
          accent={ACCENT}
          muted={MUTED}
        />
        <p style={{ ...small, margin: '12px 0 0' }}>
          {ASSISTANT_LINKS.map((a, i) => (
            <span key={a.href}>
              {i > 0 && <span style={{ color: MUTED }}> · </span>}
              <a href={a.href} target="_blank" rel="noopener noreferrer" style={link}>
                {a.label} ↗
              </a>
            </span>
          ))}
        </p>

        {/* ── Passo 2 (a caixa está dentro do painel acima; aqui fica o texto) ── */}
        <h2 style={h2}>What happens after you paste</h2>
        <p style={p}>
          Kineo checks the length against the word budget, saves the script under a private link, and opens the Studio
          with it loaded exactly as written (&ldquo;Use my script as is&rdquo;). If you do not have an account yet, you
          create one and come straight back to the script. The link stays open for {HANDOFF_TTL_DAYS} days.
        </p>
        <p style={small}>
          Scripts up to {SCRIPT_MAX_CHARS.toLocaleString('en-US')} characters. Kineo never stretches a short script —
          if the AI came in under the budget, ask it for one more beat before pasting. Prefer to skip the prompting?{' '}
          <Link href="/free-script-generator" style={link}>The free script generator</Link> returns the same shape from
          a topic, and <Link href="/chatgpt-to-youtube-shorts" style={link}>the workflow guide</Link> explains how
          to turn the script into a Short.
        </p>
        <BuyerDecision2011 kind="script" />
        <BuyerFaq2011 kind="script" />
        <p style={{ ...small, marginTop: 32 }}>Prefer your own connection? <Link href={`/claude-connector#${CLAUDE_STUDIO_CONNECT_ANCHOR}`} style={link}>Use the Kineo Studio connector with OAuth</Link>.</p>
      </div>
      <Footer />
    </main>
  )
}
