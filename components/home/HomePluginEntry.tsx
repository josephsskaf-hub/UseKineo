'use client'

import { useState } from 'react'
import Link from 'next/link'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { CHATGPT_SCRIPTS_LISTING_URL } from '@/lib/mcp/chatgptInstallGuide0612'
import './home-plugin-entry.css'

// defaultPrompt in the submitted Kineo AI 1.2.0 listing.
export const HOME_PLUGIN_PROMPTS = [
  'Turn my idea into a 30-second AI video script: a lighthouse keeper finds the sea has stopped moving.',
  'Write a short narrated film script about my dog, then save it to Kineo when I approve.',
  'What lengths and frame shapes can I use for a Kineo video?',
] as const

export default function HomePluginEntry() {
  const [status, setStatus] = useState<{ index: number; copied: boolean } | null>(null)

  async function copyPrompt(prompt: string, index: number) {
    try {
      await navigator.clipboard.writeText(prompt)
      setStatus({ index, copied: true })
    } catch {
      setStatus({ index, copied: false })
    }
  }

  return (
    <section className="wrap home-plugin-entry" aria-labelledby="home-plugin-title">
      <div className="home-plugin-intro">
        <div>
          <h2 id="home-plugin-title"><UiLabel>Kineo inside ChatGPT</UiLabel></h2>
          <p><UiLabel>Write and review a script in ChatGPT, then open the approved script in Kineo Studio.</UiLabel></p>
        </div>
        <a className="btn btn-w" href={CHATGPT_SCRIPTS_LISTING_URL}
          onClick={() => { void trackEvent('home_chatgpt_plugin_clicked', { surface: 'home', destination: 'plugin_listing' }) }}>
          <UiLabel>Get Kineo in ChatGPT</UiLabel>
        </a>
      </div>
      <ul className="home-plugin-prompts">
        {HOME_PLUGIN_PROMPTS.map((prompt, index) => (
          <li key={prompt}>
            <p>{prompt}</p>
            <button type="button" onClick={() => void copyPrompt(prompt, index)}>
              <UiLabel>{status?.index === index && status.copied ? 'Copied' : 'Copy prompt'}</UiLabel>
            </button>
          </li>
        ))}
      </ul>
      <span className="home-plugin-status" aria-live="polite" role="status">
        {status ? <UiLabel>{status.copied ? 'Prompt copied' : 'Select and copy the prompt text.'}</UiLabel> : null}
      </span>
      <div className="home-plugin-links">
        <Link href="/chatgpt"><UiLabel>ChatGPT setup guide</UiLabel></Link>
        <Link href="/claude-connector"><UiLabel>Use Kineo with Claude</UiLabel></Link>
      </div>
    </section>
  )
}
