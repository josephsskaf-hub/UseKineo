'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { UiLabel } from '@/components/InterfaceLanguage'
import { KineoBrandIcon } from '@/components/KineoBolt'
import { trackEvent } from '@/lib/analytics'
import { CHATGPT_SCRIPTS_LISTING_URL } from '@/lib/mcp/chatgptInstallGuide0612'
import './home-plugin-entry.css'

// defaultPrompt in the submitted Kineo AI 1.2.0 listing.
export const HOME_PLUGIN_PROMPTS = [
  'Turn my idea into a 30-second AI video script: a lighthouse keeper finds the sea has stopped moving.',
  'Write a short narrated film script about my dog, then save it to Kineo when I approve.',
  'What lengths and frame shapes can I use for a Kineo video?',
] as const

const EXAMPLE_SCRIPT = [
  'At dawn, the lighthouse keeper finds the sea standing still. A wave hangs above the rocks, and a gull is frozen in the air.',
  'Inside a stranded boat, a lantern swings. It is the only thing still moving, and each swing draws the water a little closer.',
  'She shields the flame. The wave falls. From the rocks below, someone knocks three times against the tower door.',
]
const EXAMPLE_STUDIO = '/create/film?' + new URLSearchParams({
  ideia: EXAMPLE_SCRIPT.join('\n\n'),
  script_mode: 'verbatim',
  duration: '35',
  language: 'en',
}).toString()

export default function HomePluginEntry() {
  const [status, setStatus] = useState<{ index: number; copied: boolean } | null>(null)
  const latestCopy = useRef(0)

  useEffect(() => {
    if (!status) return
    const timer = window.setTimeout(() => setStatus(null), 2000)
    return () => window.clearTimeout(timer)
  }, [status])

  async function copyPrompt(prompt: string, index: number) {
    const request = ++latestCopy.current
    let copied = false
    try {
      await navigator.clipboard.writeText(prompt)
      copied = true
    } catch {
      // Keep the prompt visible and selectable if clipboard access was denied.
    }
    if (request === latestCopy.current) setStatus({ index, copied })
  }

  return (
    <section className="wrap home-plugin-entry" aria-labelledby="home-plugin-title">
      <div className="home-plugin-panel">
        <div className="home-plugin-intro">
          <span className="home-plugin-badge"><UiLabel>New in ChatGPT · v1.2</UiLabel></span>
          <h2 id="home-plugin-title"><UiLabel>Kineo inside ChatGPT</UiLabel></h2>
          <p><UiLabel>Write and review a script in ChatGPT, then open the approved script in Kineo Studio.</UiLabel></p>
          <ul className="home-plugin-prompts">
            {HOME_PLUGIN_PROMPTS.map((prompt, index) => (
              <li key={prompt}>
                <button type="button" aria-label={`Copy prompt: ${prompt}`}
                  data-copied={status?.index === index && status.copied ? '' : undefined}
                  onClick={() => void copyPrompt(prompt, index)}>
                  <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="8" y="8" width="12" height="12" rx="2" />
                    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
                  </svg>
                  <span className="home-plugin-prompt-text">{prompt}</span>
                  {status?.index === index && status.copied && <span className="home-plugin-copied" aria-hidden="true"><UiLabel>Copied</UiLabel></span>}
                </button>
              </li>
            ))}
          </ul>
          <span className="home-plugin-status" role="status">
            {status ? <UiLabel>{status.copied ? 'Prompt copied' : 'Clipboard unavailable. Select and copy the prompt text.'}</UiLabel> : null}
          </span>
          <div className="home-plugin-actions">
            <a className="btn btn-w" href={CHATGPT_SCRIPTS_LISTING_URL}
              onClick={() => { void trackEvent('home_chatgpt_plugin_clicked', { surface: 'home', destination: 'plugin_listing' }) }}>
              <UiLabel>Get Kineo in ChatGPT</UiLabel>
            </a>
            <div className="home-plugin-links">
              <Link href="/chatgpt"><UiLabel>Setup guide</UiLabel></Link>
              <Link href="/claude-connector"><UiLabel>Use with Claude</UiLabel></Link>
            </div>
          </div>
        </div>
        <div className="home-plugin-conversation" role="group" aria-labelledby="home-plugin-conversation-title">
          <div className="home-plugin-conversation-header" id="home-plugin-conversation-title"><UiLabel>Example in ChatGPT</UiLabel></div>
          <p className="home-plugin-message">{HOME_PLUGIN_PROMPTS[0]}</p>
          <div className="home-plugin-author"><KineoBrandIcon size={20} /> Kineo AI</div>
          <div className="home-plugin-script">
            <div className="home-plugin-script-title">
              <h3>The sea stood still</h3>
              <span>≈30 s <UiLabel>narration</UiLabel></span>
            </div>
            {EXAMPLE_SCRIPT.map(line => <p key={line}>{line}</p>)}
            <Link className="home-plugin-studio-link" href={EXAMPLE_STUDIO}><UiLabel>Open in Kineo Studio</UiLabel><span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </div>
    </section>
  )
}
