'use client'

// KINEO-SOURCE-TRACK-2026-07-06 — Block 3.3 acquisition source tracking.
//
// Tiny render-nothing client component mounted once in the root layout so the
// first-touch source capture runs on EVERY landing, regardless of which page
// component renders. This matters because the live homepage (app/page.tsx →
// KineoLanding) is a server component with no client capture of its own — the
// legacy captureUtmsOnce() call lives in app/HomePageClient.tsx, which is no
// longer the homepage. Mounting here guarantees capture fires for directory /
// UTM / social landings on any route.
//
// captureSourceOnce() is first-touch (never overwrites), SSR-safe, and never
// throws — it can never block or break page render.

import { useEffect } from 'react'
import { captureSourceOnce, trackEvent } from '@/lib/analytics'
import { INTERFACE_LANGUAGE_KEY, landingLanguages } from '@/lib/ui/interfaceLanguage'
import { deviceClass } from '@/lib/deviceClass'
import { captureRefOnce } from '@/lib/referral'
import { paidClickCookieWrite } from '@/lib/growth/paidClickAttribution' // KINEO-ANUNCIO-MOTOR-2026-10-07
import {
  acquisitionSource,
  hasTextFragmentDirective,
  inferAiAssistantLikely,
  internalSurfaceLabel,
  sanitizeAcquisitionReferrer,
} from '@/lib/acquisitionSource'
import { shouldRecordLandingSession } from '@/lib/growth/landingSessionEligibility'
import {
  allowedLandingUtmCampaign,
  allowedLandingUtmMedium,
  CHATGPT_BUSINESS_AGENT_SOURCE,
  isChatgptBusinessAgentLanding,
} from '@/lib/growth/landingUtmAllowlist'

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-ACQ-LANDING-SOURCE-2026-09-06 — O EVENTO DE POUSO SABIA A FONTE E NÃO
// A GRAVAVA.
// ═══════════════════════════════════════════════════════════════════════════
// MEDIDO EM 06/09, 14 dias: `landing_session_started` registrou 3.600 sessões e
// **2.948 delas (82%) saíram com `referrer_host` nulo** — enquanto os perfis
// nascidos dessas mesmas sessões sabiam perfeitamente de onde vinham: 188 com
// `signup_utm_source='chatgpt'`, dos quais **108 SEM referrer nenhum**.
//
// A causa é mecânica, não misteriosa: o ChatGPT (app e in-browser) suprime o
// cabeçalho `Referer`, e cita os nossos links **com o nosso próprio
// `?utm_source=chatgpt` colado**. O evento de pouso lia `document.referrer` e
// mais nada; o `utm_source` estava a três linhas de distância, na barra de
// endereços, e era descartado.
//
// O QUE ISSO CUSTA, em uma frase: só dá para medir por página quem **fez conta**
// (o perfil guarda a fonte). O visitante anônimo — o denominador inteiro, que é
// o número que o fundador pediu — é cego em 82% das sessões. Não dá para dizer
// "esta página recebe 100 do ChatGPT e converte 3" porque as 100 não têm rótulo.
//
// A REGRA QUE ESTA CORREÇÃO NÃO PODE QUEBRAR (lib/acquisitionSource.ts, 12/08):
// `utm_source=homepage` e `utm_source=sticky_cta` são **rótulos de superfície
// interna** — a pessoa já estava aqui e clicou num CTA nosso. Gravá-los como
// ORIGEM inventa uma origem e apaga a verdadeira. Por isso o `utm_source` passa
// por `internalSurfaceLabel()` — o mesmo ponto de estrangulamento que a captura
// de first-touch já usa — antes de poder virar fonte. Superfície interna vai
// para o seu próprio campo e a fonte fica honestamente nula.
//
// PRECEDÊNCIA: `referrer_host` vence o `utm_source`. O referrer é o que o
// navegador atesta; o utm é o que alguém escreveu no link e pode ser colado por
// terceiros. Quando os dois existem, o atestado ganha.

/** Normaliza um `utm_source` de URL para rótulo curto e comparável. */
function normalizedUtmSource(raw: string | null): string | null {
  const token = (raw ?? '').trim().toLowerCase().slice(0, 80)
  return token || null
}

export default function SourceCapture() {
  useEffect(() => {
    captureSourceOnce()
    // Referral links can land on a public video page (/v/[id]), not only the
    // homepage. Capture ?ref= globally so the code survives signup/OAuth and
    // ReferralAutoTrigger can attribute the new account after authentication.
    captureRefOnce()

    // KINEO-ANUNCIO-MOTOR-2026-10-07 — o ÚLTIMO clique pago (gclid/gbraid/wbraid/msclkid ou utm_medium pago) vai para um cookie
    // de 90 dias que a rota de checkout copia para os eventos de checkout e o webhook para o payment_success — inclusive
    // na compra sem login. Sem sinal pago na URL nada é escrito: visita orgânica nunca apaga o clique (ver o módulo).
    try {
      const paidClickWrite = paidClickCookieWrite(window.location.search, Date.now(), window.location.protocol === 'https:')
      if (paidClickWrite) document.cookie = paidClickWrite
    } catch {
      // Atribuição nunca pode quebrar a página.
    }

    // One anonymous landing anchor per browser tab. The shared session_id in
    // trackEvent connects this entry route to later signup/generation/checkout
    // events without storing email, prompt or the full query string.
    try {
      const marker = 'kineo_landing_session_recorded'
      if (shouldRecordLandingSession(window.location.pathname) && !sessionStorage.getItem(marker)) {
        sessionStorage.setItem(marker, '1')
        let referrerHost: string | null = null
        try {
          const referrer = sanitizeAcquisitionReferrer(document.referrer, window.location.hostname)
          if (referrer) referrerHost = acquisitionSource({ referrer }).slice(0, 120)
        } catch {
          // Referrer is optional.
        }

        // KINEO-ACQ-LANDING-SOURCE-2026-09-06 — ver bloco acima.
        // LANDING-UTM-CAMPAIGN-1012 — grava também `utm_medium` e `utm_campaign` sanitizados
        // para separar DM Manychat (`dm` / `ponte_1012`) de bio (`social` / `bio`) nas sessões anônimas.
        let utmSource: string | null = null
        let utmMedium: string | null = null
        let utmCampaign: string | null = null
        let surface: string | null = null
        try {
          const rawUtm = new URLSearchParams(window.location.search).get('utm_source')
          const sp = new URLSearchParams(window.location.search)
          surface = internalSurfaceLabel(rawUtm)
          // Rótulo interno NUNCA vira origem: ou é superfície, ou é utm externo.
          // `utm_medium` e `utm_campaign` passam pela lista fechada aprovada (sem PII).
          utmSource = surface ? null : normalizedUtmSource(rawUtm)
          utmMedium = surface ? null : allowedLandingUtmMedium(sp.get('utm_medium'))
          utmCampaign = surface ? null : allowedLandingUtmCampaign(sp.get('utm_campaign'))
        } catch {
          // Query string é opcional.
        }

        // KINEO-ORIGEM-IA-LOJAS-1610 — sem NENHUMA pista (referrer cru vazio, sem utm/click-id) e pousando direto numa
        // página de conteúdo → 'ai_assistant_likely' (ESTIMATIVA: o ChatGPT abre nossos links sem utm e sem referrer
        // desde ~09/10). Só preenche o vazio: origem conhecida nunca é trocada. Home sem referrer continua "direto".
        let inferredSource: string | null = null
        if (referrerHost === null && utmSource === null && surface === null) {
          try {
            inferredSource = inferAiAssistantLikely({
              path: window.location.pathname,
              rawReferrer: document.referrer,
              search: window.location.search,
            })
          } catch {
            // Estimativa é opcional.
          }
        }
        // Referrer atestado pelo navegador vence o utm escrito no link; a estimativa só preenche o vazio.
        const source = isChatgptBusinessAgentLanding(utmSource, utmCampaign)
          ? CHATGPT_BUSINESS_AGENT_SOURCE
          : referrerHost ?? (utmSource === CHATGPT_BUSINESS_AGENT_SOURCE ? null : utmSource) ?? inferredSource

        // KINEO-ORIGEM-GEMINI-1012 — sinal booleano auxiliar para Scroll-to-Text Fragment (#:~:text=),
        // comum em Google AI Overviews, Featured Snippets e citações do Gemini web. Nunca substitui `source`.
        let hasTextFragment = false
        try {
          const nav = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined
          hasTextFragment = hasTextFragmentDirective(nav?.name ?? window.location.href, window.location.hash)
        } catch {
          // Sinal auxiliar nunca pode quebrar o pouso.
        }

        let savedUi: string | null = null
        try { savedUi = localStorage.getItem(INTERFACE_LANGUAGE_KEY) } catch { /* optional */ }
        void trackEvent('landing_session_started', {
          ...landingLanguages(navigator.language, savedUi),
          device: deviceClass(), // KINEO-APARELHO-VISITA-0411
          referrer_host: referrerHost,
          utm_source: utmSource,
          utm_medium: utmMedium,
          utm_campaign: utmCampaign,
          surface,
          source,
          // O campo que torna o denominador legível: quantas sessões pousaram
          // sem NENHUMA pista de origem, separado das que tinham uma e a
          // perdíamos por não olhar. A estimativa NÃO conta como conhecida.
          source_known: source !== null && inferredSource === null,
          // KINEO-ORIGEM-IA-LOJAS-1610 — `source` é inferência (estimativa), não atestado.
          source_inferred: inferredSource !== null,
          has_text_fragment: hasTextFragment,
        })
      }
    } catch {
      // Storage or analytics failures must never affect page rendering.
    }
  }, [])
  return null
}
