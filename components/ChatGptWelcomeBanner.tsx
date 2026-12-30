'use client'

import { useMensagem } from '@/components/Maestro2912'

// ═══ KINEO-CHATGPT-WELCOME-2026-08-22 ══════════════════════════════════════
//
// O PÚBLICO, medido antes de escrever uma linha (22/08):
//   150 pessoas chegaram com utm_source=chatgpt.com. Elas são o DOBRO dos
// outros grupos em todo passo do funil e ZERO pagaram.
//
// KINEO-CHATGPT-QUICKSTART-V5-2026-08-30 — a versão v4 escondia o campo de
// texto até a pessoa classificar o que tinha. Em produção, por pessoa, 11
// viram a v4, 5 colaram/avançaram e as 5 escolheram roteiro completo; nenhuma
// escolheu "só ideia". A v5 remove essa decisão anterior ao trabalho: o campo
// aparece imediatamente, "usar este roteiro" é primário e autoria por IA
// continua explícita como alternativa. Nenhum clique daqui gera ou debita.
// KINEO-CHATGPT-QUICKSTART-V6-2026-09-04 — o campo antigo descartava tudo
// depois do caractere 1.000 no próprio paste e o helper repetia o corte. A v6
// usa o teto canônico do Studio, mostra comprimento/excesso e só encurta após
// o clique explícito da pessoa.
import { useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import styles from './ChatGptWelcomeBanner.module.css'
import { trackEvent } from '@/lib/analytics'
import {
  CHATGPT_QUICKSTART_INPUT_LIMIT,
  CHATGPT_QUICKSTART_VARIANT,
  buildChatGptQuickstartHref,
  type ChatGptQuickstartChoice,
} from '@/lib/growth/chatgptQuickstart'
import {
  decideChatGptWelcome,
  filmBeingMadeOwnsRoute,
  trialFirstDeliveryOwnsRoute,
} from '@/lib/growth/chatgptWelcomeArbitration'
import { formatLimitCounter, promptLimitState, trimPromptToLimit } from '@/lib/studioPromptLimit'
import { CHATGPT_LINK_MESSAGE, ORIGINAL_IDEA_SESSION_KEY, isStandaloneHttpUrl, originalIdeaFromArrival, usableOriginalIdea } from '@/lib/scriptInput' // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22

const DISMISS_KEY = 'kineo_chatgpt_welcome_dismissed'
const SHOWN_EVENT_KEY = `${CHATGPT_QUICKSTART_VARIANT}:shown`

// KINEO-PORTA-QUICKSTART-2026-09-07 — a terceira saida da faixa, so com a caixa
// VAZIA. Medido em producao (7d): 196 sessoes viram a faixa, 95 abriram a caixa
// — 101 sessoes nunca clicaram nela e, para essas, os dois botoes ficam
// `disabled` (exigem texto colado): a unica saida era o "×". A pagina /chatgpt
// (prompt da casa + caixa que recebe o roteiro de volta) teve 2 visualizacoes
// no mesmo periodo — existe e nao tinha porta aqui. O link some assim que a
// pessoa cola qualquer coisa (`limit.length > 0`), para nao canibalizar os 40%
// que ja chegam com o roteiro na mao. Mesmo padrao de <a> + trackEvent da porta
// do aviso de instrucao (lib/growth/instructionPasteNotice.ts).
export const QUICKSTART_NO_SCRIPT_HREF = '/chatgpt?utm_source=quickstart_banner'

function firstTouchIsChatGpt(): boolean {
  try {
    const raw = localStorage.getItem('kineo_src')
    if (raw) {
      const src = JSON.parse(raw) as { utm_source?: string; referrer?: string }
      if ((src.utm_source ?? '').includes('chatgpt')) return true
      if ((src.referrer ?? '').includes('chatgpt')) return true
    }
  } catch { /* cai para o cookie */ }
  try {
    const m = document.cookie.match(/(?:^|;\s*)kineo_src=([^;]+)/)
    if (m) {
      const src = JSON.parse(decodeURIComponent(m[1])) as { utm_source?: string; referrer?: string }
      if ((src.utm_source ?? '').includes('chatgpt')) return true
      if ((src.referrer ?? '').includes('chatgpt')) return true
    }
  } catch { /* sem fonte legível = sem faixa */ }
  try {
    return (new URLSearchParams(window.location.search).get('utm_source') ?? '').includes('chatgpt')
  } catch {
    return false
  }
}

export default function ChatGptWelcomeBanner() {
  const [show, setShow] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const [originalIdea, setOriginalIdea] = useState<string | null>(null) // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
  // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 — keep the idea that arrived through auth available after a mistaken link paste.
  useEffect(() => {
    const arrived = originalIdeaFromArrival(searchParams)
    try {
      if (arrived) sessionStorage.setItem(ORIGINAL_IDEA_SESSION_KEY, arrived)
      setOriginalIdea(arrived ?? usableOriginalIdea(sessionStorage.getItem(ORIGINAL_IDEA_SESSION_KEY)))
    } catch { setOriginalIdea(arrived) }
  }, [searchParams])
  const intentCampaign = searchParams.get('intent_campaign')
  // KINEO-PLUGIN-SEM-PROMO-2026-10-05 — quem chega pelo app do ChatGPT (revisão da OpenAI: sem promoção de compra/upgrade
  // no percurso do plugin) não vê a linha de oferta. As outras portas do ChatGPT seguem iguais.
  const pluginArrival = intentCampaign === 'kineo_chatgpt_plugin'
  const trialOwnsRoute = trialFirstDeliveryOwnsRoute(intentCampaign)
  const pathname = usePathname()
  const filmOwnsRoute = filmBeingMadeOwnsRoute(pathname)

  const visivel = useMensagem('chatgpt', show && !trialOwnsRoute && !filmOwnsRoute && !pluginArrival)
  useEffect(() => {
    let dismissed = false
    let shownAlready = false
    try {
      dismissed = sessionStorage.getItem(DISMISS_KEY) === '1'
      shownAlready = sessionStorage.getItem(SHOWN_EVENT_KEY) === '1'
    } catch { /* sem sessionStorage a faixa reaparece por navegação — chato, não grave */ }

    const decision = decideChatGptWelcome({
      pathname,
      intentCampaign,
      dismissed,
      firstTouchIsChatGpt: firstTouchIsChatGpt(),
      shownAlready,
    })
    setShow(decision.visible)
    if (!visivel || !decision.recordShown) return

    try {
      sessionStorage.setItem(SHOWN_EVENT_KEY, '1')
    } catch { /* analytics best effort */ }
    void trackEvent('chatgpt_welcome_banner_shown', { variant: CHATGPT_QUICKSTART_VARIANT })
  }, [intentCampaign, pathname, visivel])

  // Query-only client navigation can reuse the dashboard layout. Keep this
  // render guard synchronous so the Quickstart never flashes over a reserved
  // first-delivery route while the effect catches up.
  // KINEO-PLUGIN-SEM-PROMO-2026-10-05 — quem chega pelo app do ChatGPT já tem o roteiro no Studio: sem o card de oferta.
  if (trialOwnsRoute || filmOwnsRoute || !show || pluginArrival || !visivel) return null

  return (
    <ChatGptWelcomeCard
      originalIdea={originalIdea /* KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 */}
      onSelect={(choice, input) => {
        if (isStandaloneHttpUrl(input)) return // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 — before classification, tracking and navigation.
        const href = buildChatGptQuickstartHref(choice, input)
        if (!href) return
        try { sessionStorage.setItem(DISMISS_KEY, '1') } catch { /* best effort */ }
        void trackEvent('chatgpt_quickstart_selected', {
          variant: CHATGPT_QUICKSTART_VARIANT,
          input_type: choice,
          input_length: input.trim().length,
          destination: '/studio',
        })
        router.push(href)
      }}
      onDismiss={() => {
        setShow(false)
        try { sessionStorage.setItem(DISMISS_KEY, '1') } catch { /* ok */ }
        void trackEvent('chatgpt_welcome_banner_dismissed', { variant: CHATGPT_QUICKSTART_VARIANT })
      }}
    />
  )
}

export function ChatGptWelcomeCard({
  onSelect,
  onDismiss,
  originalIdea = null, // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
}: {
  onSelect: (choice: ChatGptQuickstartChoice, input: string) => void
  onDismiss: () => void
  originalIdea?: string | null // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
}) {
  const [input, setInput] = useState('')
  const [trimNotice, setTrimNotice] = useState<string | null>(null)
  const inputOpenedTracked = useRef(false)
  const limit = useMemo(
    () => promptLimitState(input, CHATGPT_QUICKSTART_INPUT_LIMIT),
    [input],
  )
  const linkOnlyInput = isStandaloneHttpUrl(input) // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
  const fallbackIdea = usableOriginalIdea(originalIdea) // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
  const ready = limit.length > 0 && !limit.over && !linkOnlyInput // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22

  const trimToFit = () => {
    const result = trimPromptToLimit(input, CHATGPT_QUICKSTART_INPUT_LIMIT)
    setInput(result.text)
    setTrimNotice(`${result.removed.toLocaleString('en-US')} characters removed. Review the ending before continuing.`)
  }

  const trackInputOpened = () => {
    if (inputOpenedTracked.current) return
    inputOpenedTracked.current = true
    void trackEvent('chatgpt_quickstart_input_opened', {
      variant: CHATGPT_QUICKSTART_VARIANT,
      input_type: 'unclassified',
    })
  }

  return (
    <section role="region" aria-label="ChatGPT quick start" className={styles.quickstart}>
      <div className={styles.copy}>
        <div className={styles.eyebrow}>Continue from ChatGPT</div>
        <h2>Paste the answer. Make the Short.</h2>
        <p>
          Paste the complete answer with the labels intact. This box accepts up to{' '}
          {CHATGPT_QUICKSTART_INPUT_LIMIT.toLocaleString('en-US')} characters and shows any excess before you choose
          whether to trim. If the script contains at least two Voiceover: or Narration: labels, Kineo reads only those
          speech blocks; recognized Visual:, Camera:, scene headers and timecodes stay out of narration. Have only an
          idea? Kineo can write the hook, scenes and payoff instead.
        </p>
      </div>
      <div className={styles.editor}>
        <label htmlFor="chatgpt-quickstart-input">Paste the answer from ChatGPT</label>
        <textarea
          id="chatgpt-quickstart-input"
          value={input}
          rows={3}
          placeholder="Paste the script, outline or idea here…"
          onFocus={trackInputOpened}
          onChange={(event) => {
            setInput(event.target.value)
            setTrimNotice(null)
          }}
        />
        {/* KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 — a link stays editable; no selection or server request happens. */}
        {linkOnlyInput && (
          <div role="status" className={styles.trimNotice} data-kineo="script-link-blocked">
            <p>{CHATGPT_LINK_MESSAGE}</p>
            {fallbackIdea && <button type="button" className={styles.ideaButton} onClick={() => { setInput(fallbackIdea); setTrimNotice(null) }}>Use my original idea</button>}
          </div>
        )}
        <div className={styles.limitRow}>
          <span
            className={`${styles.counter}${limit.over ? ` ${styles.counterOver}` : ''}`}
            aria-live="polite"
          >
            {formatLimitCounter(limit)}
          </span>
          {limit.over ? (
            <button type="button" className={styles.trimButton} onClick={trimToFit}>
              ✂ Trim to fit ({limit.excess.toLocaleString('en-US')} chars)
            </button>
          ) : null}
        </div>
        {limit.over ? (
          <p className={styles.limitMessage} role="alert">
            Nothing was removed. Trim here or edit the text before continuing.
          </p>
        ) : trimNotice ? (
          <p className={styles.trimNotice} role="status">{trimNotice}</p>
        ) : null}
        <div className={styles.editorActions}>
          <button
            type="button"
            className={styles.continueButton}
            disabled={!ready}
            onClick={() => onSelect('finished_script', input)}
          >
            Use this script →
          </button>
          <button
            type="button"
            className={styles.ideaButton}
            disabled={!ready}
            onClick={() => onSelect('idea', input)}
          >
            I only have an idea — write the script
          </button>
        </div>
        {/* KINEO-PORTA-QUICKSTART-2026-09-07 — so aparece com a caixa VAZIA;
            quem ja colou texto tem os dois botoes acima e nao ve esta porta. */}
        {limit.length === 0 ? (
          <a
            href={QUICKSTART_NO_SCRIPT_HREF}
            className={styles.noScript}
            onClick={() => {
              void trackEvent('chatgpt_quickstart_no_script_clicked', { variant: CHATGPT_QUICKSTART_VARIANT })
            }}
          >
            No script yet? Get the prompt that makes ChatGPT write one →
          </a>
        ) : null}
        <span>Your text stays editable in Studio before anything is generated.</span>
      </div>
      {/* KINEO-PLUGIN-SEM-PROMO-2026-10-05 — a promessa de todos os motores liberados era falsa (conta grátis não usa Kling/Veo sem plano). */}
      <p className={styles.proof}>
        {/* KINEO-PRIMEIRA-TELA-0511 — regra de 02/11: sem preço antes do 1º filme. E a frase antiga prometia créditos grátis também a quem não tem (35 pessoas de país sem teste em 7 dias). */}
        Narration, scenes, captions and music included.
      </p>
      <button type="button" aria-label="Dismiss" className={styles.dismiss} onClick={onDismiss}>
        ×
      </button>
    </section>
  )
}
